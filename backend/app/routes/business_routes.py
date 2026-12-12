from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Set, Tuple

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.app.database import get_db
from backend.app.utils import (
    IST,
    SUCCESS_STATUSES,
    find_doc_by_id,
    format_money,
    resolve_owned_bank_account,
    serialize_transaction,
    to_decimal,
    to_utc_datetime,
)

router = APIRouter(prefix="/business", tags=["Business"])

_bearer_scheme = HTTPBearer(auto_error=False)


def get_business_db(db: Any = Depends(get_db)):
    """Database dependency alias compatible with both get_db and business route tests."""
    return db


def require_business_auth(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> dict:
    """
    Protect business endpoints using the shared JWT authentication helper.
    Checks missing Bearer token before opening a database dependency so
    unauthenticated requests always fail cleanly with 401.
    """
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is required",
        )
    from backend.app.auth import get_current_user

    db_override = (
        request.app.dependency_overrides.get(get_business_db)
        or request.app.dependency_overrides.get(get_db)
    )
    resolved_db = db_override() if db_override is not None else get_db()
    return get_current_user(credentials, resolved_db)


def _parse_target_ist_date(date_param: Optional[str]) -> date:
    if date_param is None or not date_param.strip():
        return datetime.now(IST).date()
    try:
        return date.fromisoformat(date_param.strip())
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD.",
        )


def _resolve_business_account(
    db: Any, current_user: dict, account_id: Optional[str]
) -> dict:
    """
    Resolve owned bank account and check account_type == 'business'.
    Supports another-user check cleanly so cross-user access returns 403.
    """
    if account_id is not None and account_id.strip():
        clean_id = account_id.strip()
        # Check users collection only if account_id doesn't exist in bank_accounts
        if (
            not find_doc_by_id(db["bank_accounts"], clean_id)
            and clean_id == str(current_user["_id"])
        ):
            if str(current_user.get("account_type", "personal")).lower() != "business":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Only business accounts can access this summary",
                )
            return {
                "_id": current_user["_id"],
                "display_name": current_user.get("full_name", "Business"),
                "account_type": "business",
                "balance": current_user.get("balance", "0.00"),
                "_is_user_level": True,
            }

        if (
            not find_doc_by_id(db["bank_accounts"], clean_id)
            and ObjectId.is_valid(clean_id)
            and find_doc_by_id(db["users"], clean_id)
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this bank account.",
            )

    account_doc = resolve_owned_bank_account(db, current_user["_id"], account_id)
    if str(account_doc.get("account_type", "")).lower() != "business":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only business accounts can access this summary",
        )
    return account_doc


def _classify_account_direction(
    tx: dict,
    target_account_id: str,
    current_user_id: str,
    is_user_level: bool,
) -> Optional[str]:
    receiver_account_id = tx.get("receiver_account_id")
    sender_account_id = tx.get("sender_account_id")
    explicit_account_id = tx.get("account_id")

    has_account_scope = (
        explicit_account_id is not None
        or sender_account_id is not None
        or receiver_account_id is not None
    )

    if has_account_scope:
        if explicit_account_id is not None and str(explicit_account_id) != target_account_id:
            return None
        if receiver_account_id is not None and str(receiver_account_id) == target_account_id:
            return "incoming"
        if sender_account_id is not None and str(sender_account_id) == target_account_id:
            return "outgoing"
        if explicit_account_id is not None and str(explicit_account_id) == target_account_id:
            explicit_dir = str(tx.get("direction", "")).lower()
            if explicit_dir in {"incoming", "outgoing"}:
                return explicit_dir
        return None

    if not is_user_level:
        return None

    if str(tx.get("receiver_id", "")) == current_user_id:
        return "incoming"
    if str(tx.get("sender_id", "")) == current_user_id:
        return "outgoing"
    return None


def _collect_daily_business_data(
    db: Any,
    current_user: dict,
    account_doc: dict,
    target_date: date,
    limit: int = 25,
) -> Tuple[Decimal, Decimal, int, int, List[Dict[str, Any]]]:
    target_account_id = str(account_doc["_id"])
    current_user_id = str(current_user["_id"])
    is_user_level = bool(account_doc.get("_is_user_level", False))
    transactions_coll = db["transactions"]

    ist_start = datetime(
        target_date.year, target_date.month, target_date.day, 0, 0, 0, tzinfo=IST
    )
    ist_end = ist_start + timedelta(days=1)
    utc_start = ist_start.astimezone(timezone.utc)
    utc_end = ist_end.astimezone(timezone.utc)

    raw_cursor = transactions_coll.find(
        {
            "$or": [
                {"sender_account_id": account_doc["_id"]},
                {"receiver_account_id": account_doc["_id"]},
                {"sender_account_id": target_account_id},
                {"receiver_account_id": target_account_id},
                {"account_id": target_account_id},
                {"sender_id": current_user["_id"]},
                {"receiver_id": current_user["_id"]},
            ],
            "created_at": {"$gte": utc_start, "$lt": utc_end},
        }
    )

    seen_ids: Set[str] = set()
    total_income = Decimal("0.00")
    total_expenses = Decimal("0.00")
    income_count = 0
    expense_count = 0
    daily_transactions: List[Tuple[datetime, Dict[str, Any]]] = []

    for tx in raw_cursor:
        tx_id = str(tx.get("_id") or tx.get("transaction_id") or "")
        if not tx_id or tx_id in seen_ids:
            continue

        created_utc = to_utc_datetime(tx.get("created_at"))
        if created_utc is None or created_utc.astimezone(IST).date() != target_date:
            continue

        direction = _classify_account_direction(
            tx, target_account_id, current_user_id, is_user_level
        )
        if direction is None:
            continue

        seen_ids.add(tx_id)

        tx_status = str(tx.get("status", "")).strip().lower()
        amount_dec = to_decimal(tx.get("amount"))

        if tx_status in SUCCESS_STATUSES and amount_dec > Decimal("0.00"):
            if direction == "incoming":
                total_income += amount_dec
                income_count += 1
            else:
                total_expenses += amount_dec
                expense_count += 1

        serialized = serialize_transaction(tx, viewer_user_id=current_user["_id"])
        serialized["direction"] = direction
        daily_transactions.append((created_utc, serialized))

    daily_transactions.sort(key=lambda pair: pair[0], reverse=True)
    recent = [item for _, item in daily_transactions[:limit]]

    return total_income, total_expenses, income_count, expense_count, recent


@router.get("/summary/daily")
def get_daily_business_summary(
    account_id: Optional[str] = Query(default=None),
    date_param: Optional[str] = Query(default=None, alias="date"),
    current_user: dict = Depends(require_business_auth),
    db: Any = Depends(get_business_db),
):
    target_date = _parse_target_ist_date(date_param)
    account_doc = _resolve_business_account(db, current_user, account_id)

    total_income, total_expenses, income_count, expense_count, recent = (
        _collect_daily_business_data(db, current_user, account_doc, target_date)
    )
    net_balance = total_income - total_expenses

    return {
        "account_id": str(account_doc["_id"]),
        "business_name": account_doc.get("display_name")
        or current_user.get("full_name", "Business"),
        "date": target_date.isoformat(),
        "summary_date": target_date.isoformat(),
        "timezone": "Asia/Kolkata",
        "period": "today",
        "currency": "INR",
        "total_income": f"{total_income:.2f}",
        "total_expenses": f"{total_expenses:.2f}",
        "today_income": f"{total_income:.2f}",
        "today_expenses": f"{total_expenses:.2f}",
        "net_balance": f"{net_balance:.2f}",
        "income_transactions": income_count,
        "expense_transactions": expense_count,
        "transaction_count": income_count + expense_count,
        "current_balance": format_money(account_doc.get("balance")),
        "recent_transactions": recent,
    }


@router.get("/transactions")
def get_daily_business_transactions(
    account_id: Optional[str] = Query(default=None),
    date_param: Optional[str] = Query(default=None, alias="date"),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(require_business_auth),
    db: Any = Depends(get_business_db),
):
    target_date = _parse_target_ist_date(date_param)
    account_doc = _resolve_business_account(db, current_user, account_id)

    _, _, _, _, recent = _collect_daily_business_data(
        db, current_user, account_doc, target_date, limit=limit
    )

    return {
        "account_id": str(account_doc["_id"]),
        "date": target_date.isoformat(),
        "timezone": "Asia/Kolkata",
        "transactions": recent,
    }


@router.get("/qr/own-account-match")
def match_own_qr_account(
    upi_id: str = Query(..., min_length=3, max_length=100),
    current_user: dict = Depends(require_business_auth),
    db: Any = Depends(get_business_db),
):
    """
    Safely checks whether a scanned UPI ID belongs ONLY to the authenticated
    user's own registered SwarPay accounts. Never leaks information about other users.
    """
    normalized = upi_id.strip().lower()
    if not normalized or "@" not in normalized:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid UPI ID.",
        )

    bank_accounts_coll = db["bank_accounts"]
    matched = None
    for acc in bank_accounts_coll.find(
        {
            "$or": [
                {"user_id": current_user["_id"]},
                {"user_id": str(current_user["_id"])},
            ]
        }
    ):
        acc_upi = (acc.get("upi_id") or "").strip().lower()
        if acc_upi and acc_upi == normalized:
            matched = acc
            break

    if matched:
        return {
            "matched": True,
            "account_type": matched.get("account_type", "personal"),
            "account_id": str(matched.get("_id") or matched.get("id")),
            "display_name": matched.get("display_name"),
        }

    own_user_upi = (current_user.get("upi_id") or "").strip().lower()
    if own_user_upi and own_user_upi == normalized:
        return {
            "matched": True,
            "account_type": current_user.get("account_type", "personal"),
            "account_id": str(current_user["_id"]),
            "display_name": current_user.get("full_name"),
        }

    return {
        "matched": False,
        "account_type": None,
        "account_id": None,
        "display_name": None,
    }
