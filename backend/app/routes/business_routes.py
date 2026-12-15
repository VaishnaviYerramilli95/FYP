from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Set, Tuple

from fastapi import APIRouter, Depends, HTTPException, Query, status

from backend.app.auth import get_current_user
from backend.app.database import get_db
from backend.app.utils import (
    IST,
    SUCCESS_STATUSES,
    format_money,
    resolve_owned_bank_account,
    serialize_transaction,
    to_decimal,
    to_utc_datetime,
)

router = APIRouter(prefix="/business", tags=["Business"])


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


def _classify_account_direction(
    tx: dict,
    target_account_id: str,
) -> Optional[str]:
    receiver_account_id = tx.get("receiver_account_id")
    sender_account_id = tx.get("sender_account_id")
    explicit_account_id = tx.get("account_id")

    if explicit_account_id is not None and str(explicit_account_id) != target_account_id:
        return None
    if receiver_account_id is not None and str(receiver_account_id) == target_account_id:
        return "incoming"
    if sender_account_id is not None and str(sender_account_id) == target_account_id:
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

        direction = _classify_account_direction(tx, target_account_id)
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
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    target_date = _parse_target_ist_date(date_param)
    account_doc = resolve_owned_bank_account(db, current_user["_id"], account_id)

    if str(account_doc.get("account_type", "")).lower() != "business":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only business accounts can access this summary",
        )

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
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    target_date = _parse_target_ist_date(date_param)
    account_doc = resolve_owned_bank_account(db, current_user["_id"], account_id)

    if str(account_doc.get("account_type", "")).lower() != "business":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only business accounts can access business transactions",
        )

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
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    """
    Safely check whether a scanned UPI ID belongs ONLY to the authenticated
    user's own linked accounts without exposing any other user's data.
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

    return {
        "matched": False,
        "account_type": None,
        "account_id": None,
        "display_name": None,
    }
