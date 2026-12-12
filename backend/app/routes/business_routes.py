from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Optional, Set, Tuple

from bson import ObjectId
from bson.decimal128 import Decimal128
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

router = APIRouter(prefix="/business", tags=["Business"])

IST = timezone(timedelta(hours=5, minutes=30))
SUCCESS_STATUSES = {"completed", "success"}

_bearer_scheme = HTTPBearer(auto_error=False)


def require_business_auth(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> dict:
    """Protect business endpoints using the project's existing JWT authentication."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to access business resources.",
        )
    from backend.app.auth import get_current_user

    return get_current_user(credentials)


def get_business_db():
    """Lazy MongoDB accessor reusing backend/app/database.py."""
    from backend.app.database import db

    return db


def _to_decimal(value: Any) -> Decimal:
    if value is None:
        return Decimal("0.00")
    if isinstance(value, Decimal128):
        return value.to_decimal()
    if isinstance(value, Decimal):
        return value
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        return Decimal("0.00")


def _to_utc_datetime(value: Any) -> Optional[datetime]:
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return None
        if text.endswith("Z"):
            text = text[:-1] + "+00:00"
        try:
            parsed = datetime.fromisoformat(text)
            if parsed.tzinfo is None:
                return parsed.replace(tzinfo=timezone.utc)
            return parsed.astimezone(timezone.utc)
        except ValueError:
            return None
    return None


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


def _find_by_id(collection: Any, target_id: str) -> Optional[dict]:
    if collection is None:
        return None
    candidates: List[Any] = [target_id]
    if ObjectId.is_valid(target_id):
        candidates.insert(0, ObjectId(target_id))

    for candidate in candidates:
        doc = collection.find_one({"_id": candidate})
        if doc:
            return doc

    doc = collection.find_one({"id": target_id})
    return doc


def _resolve_authorized_business_account(
    db: Any,
    current_user: dict,
    account_id: Optional[str],
) -> Dict[str, Any]:
    current_user_id = str(current_user["_id"])
    bank_accounts_coll = db["bank_accounts"]
    users_coll = db["users"]

    if account_id is None or not account_id.strip():
        # Check if user has explicit bank_accounts records first.
        active_acc = bank_accounts_coll.find_one(
            {"user_id": current_user["_id"], "is_active": True}
        )
        if not active_acc and current_user_id != str(current_user["_id"]):
            active_acc = None
        if not active_acc:
            active_acc = bank_accounts_coll.find_one(
                {"user_id": current_user_id, "is_active": True}
            )

        if active_acc:
            if str(active_acc.get("account_type", "")).lower() != "business":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Only business accounts can access this summary",
                )
            return {
                "account_id": str(active_acc.get("_id") or active_acc.get("id")),
                "business_name": active_acc.get("display_name")
                or current_user.get("full_name", "Business"),
                "balance": _to_decimal(
                    active_acc.get("balance", current_user.get("balance"))
                ),
                "is_user_level": False,
            }

        if str(current_user.get("account_type", "personal")).lower() != "business":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only business accounts can access this summary",
            )
        return {
            "account_id": current_user_id,
            "business_name": current_user.get("full_name", "Business"),
            "balance": _to_decimal(current_user.get("balance")),
            "is_user_level": True,
        }

    requested_id = account_id.strip()

    # 1. Look up in dedicated bank_accounts collection if present.
    bank_doc = _find_by_id(bank_accounts_coll, requested_id)
    if bank_doc:
        owner_id = str(bank_doc.get("user_id", ""))
        if owner_id != current_user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this bank account",
            )
        if str(bank_doc.get("account_type", "")).lower() != "business":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only business accounts can access this summary",
            )
        return {
            "account_id": str(bank_doc.get("_id") or bank_doc.get("id") or requested_id),
            "business_name": bank_doc.get("display_name")
            or current_user.get("full_name", "Business"),
            "balance": _to_decimal(
                bank_doc.get("balance", current_user.get("balance"))
            ),
            "is_user_level": False,
        }

    # 2. Match user-level account ID (Member 2 current schema).
    if requested_id == current_user_id:
        if str(current_user.get("account_type", "personal")).lower() != "business":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only business accounts can access this summary",
            )
        return {
            "account_id": current_user_id,
            "business_name": current_user.get("full_name", "Business"),
            "balance": _to_decimal(current_user.get("balance")),
            "is_user_level": True,
        }

    # 3. Check if requested_id belongs to another user in users collection.
    other_user = _find_by_id(users_coll, requested_id)
    if other_user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this bank account",
        )

    if ObjectId.is_valid(requested_id):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Business account not found",
        )

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid account ID",
    )


def _classify_account_direction(
    tx: dict,
    current_user_id: str,
    target_account_id: str,
    is_user_level: bool,
) -> Optional[str]:
    explicit_account_id = tx.get("account_id")
    sender_account_id = tx.get("sender_account_id")
    receiver_account_id = tx.get("receiver_account_id")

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
            if str(tx.get("receiver_id", "")) == current_user_id:
                return "incoming"
            if str(tx.get("sender_id", "")) == current_user_id:
                return "outgoing"
        return None

    # Legacy user-level schema fallback (Member 2 transaction_routes.py)
    if not is_user_level and target_account_id != current_user_id:
        return None

    tx_acc_type = tx.get("account_type")
    if tx_acc_type is not None and str(tx_acc_type).lower() != "business":
        return None

    if str(tx.get("receiver_id", "")) == current_user_id:
        return "incoming"
    if str(tx.get("sender_id", "")) == current_user_id:
        return "outgoing"
    return None


def _collect_daily_business_data(
    db: Any,
    current_user: dict,
    account_ctx: Dict[str, Any],
    target_date: date,
    limit: int = 25,
) -> Tuple[Decimal, Decimal, int, int, List[Dict[str, Any]]]:
    current_user_id = str(current_user["_id"])
    target_account_id = account_ctx["account_id"]
    is_user_level = bool(account_ctx["is_user_level"])

    tx_coll = db["transactions"]

    ist_start = datetime(
        target_date.year, target_date.month, target_date.day, 0, 0, 0, tzinfo=IST
    )
    ist_end = ist_start + timedelta(days=1)
    utc_start = ist_start.astimezone(timezone.utc)
    utc_end = ist_end.astimezone(timezone.utc)

    # Query candidate records matching the user or target account within UTC bounds
    # when supported by pymongo, falling back cleanly if a test store inspects filters.
    raw_cursor = tx_coll.find(
        {
            "$or": [
                {"sender_id": current_user["_id"]},
                {"receiver_id": current_user["_id"]},
                {"sender_id": current_user_id},
                {"receiver_id": current_user_id},
                {"account_id": target_account_id},
                {"sender_account_id": target_account_id},
                {"receiver_account_id": target_account_id},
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

        created_utc = _to_utc_datetime(tx.get("created_at"))
        if created_utc is None:
            continue

        created_ist = created_utc.astimezone(IST)
        if created_ist.date() != target_date:
            continue

        direction = _classify_account_direction(
            tx, current_user_id, target_account_id, is_user_level
        )
        if direction is None:
            continue

        seen_ids.add(tx_id)

        tx_status = str(tx.get("status", "")).strip().lower()
        amount_dec = _to_decimal(tx.get("amount"))

        # Exclude failed, pending, or negative amounts from financial totals.
        if tx_status in SUCCESS_STATUSES and amount_dec > Decimal("0.00"):
            if direction == "incoming":
                total_income += amount_dec
                income_count += 1
            else:
                total_expenses += amount_dec
                expense_count += 1

        formatted_tx = {
            "transaction_id": tx_id,
            "transaction_type": tx.get("transaction_type", "transfer"),
            "direction": direction,
            "amount": f"{amount_dec:.2f}",
            "sender_email": tx.get("sender_email"),
            "receiver_email": tx.get("receiver_email"),
            "sender_name": tx.get("sender_name"),
            "receiver_name": tx.get("receiver_name"),
            "receiver_upi_id": tx.get("receiver_upi_id"),
            "description": tx.get("description") or None,
            "status": tx.get("status", "unknown"),
            "created_at": created_utc.isoformat(),
            "created_at_ist": created_ist.isoformat(),
        }
        daily_transactions.append((created_utc, formatted_tx))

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
    account_ctx = _resolve_authorized_business_account(db, current_user, account_id)

    total_income, total_expenses, income_count, expense_count, recent = (
        _collect_daily_business_data(db, current_user, account_ctx, target_date)
    )
    net_balance = total_income - total_expenses
    tx_count = income_count + expense_count

    return {
        "account_id": account_ctx["account_id"],
        "business_name": account_ctx["business_name"],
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
        "transaction_count": tx_count,
        "current_balance": f"{account_ctx['balance']:.2f}",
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
    account_ctx = _resolve_authorized_business_account(db, current_user, account_id)

    _, _, _, _, recent = _collect_daily_business_data(
        db, current_user, account_ctx, target_date, limit=limit
    )

    return {
        "account_id": account_ctx["account_id"],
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

    current_user_id = current_user["_id"]
    bank_accounts_coll = db["bank_accounts"]
    matched_account = None

    for acc in bank_accounts_coll.find(
        {
            "$or": [
                {"user_id": current_user_id},
                {"user_id": str(current_user_id)},
            ]
        }
    ):
        acc_upi = (acc.get("upi_id") or "").strip().lower()
        if acc_upi and acc_upi == normalized:
            matched_account = acc
            break

    if matched_account:
        return {
            "matched": True,
            "account_type": matched_account.get("account_type", "personal"),
            "account_id": str(matched_account.get("_id") or matched_account.get("id")),
            "display_name": matched_account.get("display_name"),
        }

    own_user_upi = (current_user.get("upi_id") or "").strip().lower()
    if own_user_upi and own_user_upi == normalized:
        return {
            "matched": True,
            "account_type": current_user.get("account_type", "personal"),
            "account_id": str(current_user_id),
            "display_name": current_user.get("full_name"),
        }

    return {
        "matched": False,
        "account_type": None,
        "account_id": None,
        "display_name": None,
    }
