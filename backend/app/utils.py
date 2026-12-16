from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Optional

from bson import ObjectId
from bson.decimal128 import Decimal128
from fastapi import HTTPException, status

IST = timezone(timedelta(hours=5, minutes=30))
SUCCESS_STATUSES = {"completed", "success", "recorded"}
SAVINGS_OPENING_BALANCE = Decimal128("25000.00")
CURRENT_OPENING_BALANCE = Decimal128("50000.00")

def normalize_account_type(value: Any) -> str:
    raw = str(value or "savings").strip().lower()
    if raw in ("current", "business"):
        return "current"
    return "savings"

def opening_balance_for_account_type(account_type: Any) -> Decimal128:
    if normalize_account_type(account_type) == "current":
        return CURRENT_OPENING_BALANCE
    return SAVINGS_OPENING_BALANCE

def to_decimal(value: Any) -> Decimal:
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

def format_money(value: Any) -> str:
    return f"{to_decimal(value):.2f}"

def to_utc_datetime(value: Any) -> Optional[datetime]:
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

def find_doc_by_id(collection: Any, target_id: Any) -> Optional[dict]:
    if collection is None or target_id is None:
        return None
    raw = str(target_id).strip()
    if not raw:
        return None
    if ObjectId.is_valid(raw):
        doc = collection.find_one({"_id": ObjectId(raw)})
        if doc:
            return doc
    doc = collection.find_one({"_id": raw})
    if doc:
        return doc
    return collection.find_one({"id": raw})

def get_user_bank_accounts(db: Any, user_id: Any) -> list:
    bank_accounts_coll = db["bank_accounts"]
    accounts = list(
        bank_accounts_coll.find(
            {"$or": [{"user_id": user_id}, {"user_id": str(user_id)}]}
        )
    )
    accounts.sort(
        key=lambda item: str(item.get("created_at") or ""),
    )
    return accounts

def get_active_or_first_account(db: Any, user_id: Any) -> Optional[dict]:
    accounts = get_user_bank_accounts(db, user_id)
    if not accounts:
        return None
    for acc in accounts:
        if acc.get("is_active") is True:
            return acc
    return accounts[0]

def resolve_owned_bank_account(
    db: Any,
    user_id: Any,
    account_id: Optional[str],
) -> dict:
    if account_id is None or not str(account_id).strip():
        active = get_active_or_first_account(db, user_id)
        if not active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No linked bank account found for this user.",
            )
        return active

    clean_id = str(account_id).strip()
    bank_accounts_coll = db["bank_accounts"]
    doc = find_doc_by_id(bank_accounts_coll, clean_id)
    if not doc:
        if not ObjectId.is_valid(clean_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank account ID.",
            )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bank account not found.",
        )

    if str(doc.get("user_id", "")) != str(user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this bank account.",
        )
    return doc

def serialize_bank_account(doc: dict, include_balance: bool = False) -> dict:
    created_at = doc.get("created_at")
    if isinstance(created_at, datetime):
        created_iso = to_utc_datetime(created_at).isoformat()
    else:
        created_iso = str(created_at or datetime.now(timezone.utc).isoformat())

    bank_name = doc.get("bank_name") or doc.get("display_name") or "Account"
    payload = {
        "id": str(doc.get("_id") or doc.get("id")),
        "display_name": doc.get("display_name") or bank_name,
        "account_type": normalize_account_type(doc.get("account_type")),
        "bank_id": doc.get("bank_id"),
        "bank_name": bank_name,
        "account_holder_name": doc.get("account_holder_name"),
        "masked_account_number": doc.get("masked_account_number", "•••• 0000"),
        "upi_id": doc.get("upi_id"),
        "is_active": bool(doc.get("is_active", False)),
        "created_at": created_iso,
    }
    if include_balance:
        payload["balance"] = format_money(doc.get("balance"))
    return payload

def serialize_transaction(
    record: dict,
    viewer_user_id: Optional[Any] = None,
    viewer_account_id: Optional[Any] = None,
) -> dict:
    created_utc = to_utc_datetime(record.get("created_at"))
    created_iso = (
        created_utc.isoformat()
        if created_utc is not None
        else str(record.get("created_at") or "")
    )
    created_ist_iso = (
        created_utc.astimezone(IST).isoformat() if created_utc is not None else created_iso
    )

    direction = record.get("direction")
    if direction not in ("incoming", "outgoing"):
        if viewer_account_id is not None:
            if str(record.get("receiver_account_id", "")) == str(viewer_account_id):
                direction = "incoming"
            elif str(record.get("sender_account_id", "")) == str(viewer_account_id):
                direction = "outgoing"
        if direction not in ("incoming", "outgoing") and viewer_user_id is not None:
            if str(record.get("sender_id", "")) == str(viewer_user_id):
                direction = "outgoing"
            elif str(record.get("receiver_id", "")) == str(viewer_user_id):
                direction = "incoming"

    return {
        "transaction_id": str(record.get("_id") or record.get("transaction_id")),
        "transaction_type": record.get("transaction_type", "transfer"),
        "amount": format_money(record.get("amount")),
        "sender_name": record.get("sender_name"),
        "sender_phone": record.get("sender_phone"),
        "receiver_name": record.get("receiver_name"),
        "receiver_phone": record.get("receiver_phone"),
        "receiver_upi_id": record.get("receiver_upi_id"),
        "sender_account_id": (
            str(record["sender_account_id"])
            if record.get("sender_account_id") is not None
            else None
        ),
        "receiver_account_id": (
            str(record["receiver_account_id"])
            if record.get("receiver_account_id") is not None
            else None
        ),
        "sender_account_name": record.get("sender_account_name"),
        "sender_bank_id": record.get("sender_bank_id"),
        "sender_bank_name": record.get("sender_bank_name"),
        "receiver_account_name": record.get("receiver_account_name"),
        "receiver_bank_id": record.get("receiver_bank_id"),
        "receiver_bank_name": record.get("receiver_bank_name"),
        "direction": direction,
        "is_external_upi": bool(record.get("is_external_upi", False)),
        "description": record.get("description"),
        "status": record.get("status", "completed"),
        "created_at": created_iso,
        "created_at_ist": created_ist_iso,
    }
