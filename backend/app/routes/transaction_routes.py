from contextlib import nullcontext
from datetime import datetime, timezone
from decimal import Decimal
import logging
from typing import Any, Optional

from bson import ObjectId
from bson.decimal128 import Decimal128
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError, PyMongoError

from backend.app.auth import get_current_user
from backend.app.database import get_db, get_mongo_client
from backend.app.schemas.transaction import (
    RecipientLookupRequest,
    RecipientLookupResponse,
    TransactionCreate,
)
from backend.app.security import verify_pin
from backend.app.utils import (
    IST,
    SUCCESS_STATUSES,
    find_doc_by_id,
    format_money,
    get_active_or_first_account,
    normalize_account_type,
    resolve_owned_bank_account,
    serialize_transaction,
    to_decimal,
    to_utc_datetime,
)

router = APIRouter(prefix="/transactions", tags=["Transactions"])
logger = logging.getLogger("swarpay.transactions")

def _transaction_response(
    record: dict,
    message: str = "Money transferred successfully",
    already_processed: bool = False,
) -> dict:
    return {
        "message": message,
        "already_processed": already_processed,
        "transaction_id": str(record["_id"]),
        "amount": format_money(record["amount"]),
        "sender_name": record.get("sender_name"),
        "receiver_name": record.get("receiver_name"),
        "receiver_phone": record.get("receiver_phone"),
        "receiver_upi_id": record.get("receiver_upi_id"),
        "is_external_upi": bool(record.get("is_external_upi", False)),
        "status": record["status"],
    }

def _resolve_recipient(
    db: Any,
    *,
    receiver_upi_id: Optional[str] = None,
    receiver_phone: Optional[str] = None,
    receiver_email: Optional[str] = None,
):
    users_coll = db["users"]
    bank_accounts_coll = db["bank_accounts"]

    if receiver_upi_id:
        normalized_upi = receiver_upi_id.strip().lower()
        acc = bank_accounts_coll.find_one({"upi_id": normalized_upi})
        if not acc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="We could not verify this recipient in SwarPay. External UPI transfers cannot be completed in this academic prototype.",
            )
        user = find_doc_by_id(users_coll, acc.get("user_id"))
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="We could not verify this recipient. Please check the UPI ID.",
            )
        return user, acc

    user = None
    if receiver_phone:
        user = users_coll.find_one({"phone": receiver_phone.strip()})
    elif receiver_email:
        user = users_coll.find_one({"email": receiver_email.strip().lower()})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="We could not verify this recipient. Please check the details and try again.",
        )

    acc = get_active_or_first_account(db, user["_id"])
    if not acc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="We could not verify a linked SwarPay account for this recipient.",
        )
    return user, acc

def _check_existing_transaction(
    existing: dict,
    transaction: TransactionCreate,
    receiver_account_id: Any,
) -> dict:
    same_receiver_account = (
        str(existing.get("receiver_account_id") or "") == str(receiver_account_id or "")
    )
    same_receiver_upi = (
        (existing.get("receiver_upi_id") or "").strip().lower()
        == (transaction.receiver_upi_id or "").strip().lower()
    )
    same_request = (
        same_receiver_account
        and (same_receiver_upi if receiver_account_id is None else True)
        and to_decimal(existing.get("amount")) == transaction.amount
        and existing.get("description") == transaction.description
    )
    if not same_request:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment reference was already used for a different transfer.",
        )
    return _transaction_response(
        existing,
        message="This transaction was already processed earlier. No duplicate transfer was made.",
        already_processed=True,
    )

@router.post("/lookup", response_model=RecipientLookupResponse)
def lookup_recipient(
    payload: RecipientLookupRequest,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    del current_user
    if payload.upi_id:
        normalized_upi = payload.upi_id.strip().lower()
        acc = db["bank_accounts"].find_one({"upi_id": normalized_upi})
        if not acc:
            return {
                "found": False,
                "recipient_type": "external_upi",
                "full_name": None,
                "phone": None,
                "upi_id": normalized_upi,
                "message": "This UPI ID belongs to an external UPI provider outside SwarPay.",
            }
        user = find_doc_by_id(db["users"], acc.get("user_id"))
        if not user:
            return {
                "found": False,
                "recipient_type": "external_upi",
                "full_name": None,
                "phone": None,
                "upi_id": normalized_upi,
                "message": "This UPI ID could not be matched to a SwarPay account.",
            }
        return {
            "found": True,
            "recipient_type": "swarpay_registered",
            "full_name": user.get("full_name", "SwarPay User"),
            "phone": user.get("phone"),
            "upi_id": acc.get("upi_id"),
            "message": None,
        }

    receiver_user, receiver_account = _resolve_recipient(
        db,
        receiver_upi_id=payload.upi_id,
        receiver_phone=payload.phone,
        receiver_email=str(payload.email) if payload.email else None,
    )
    return {
        "found": True,
        "recipient_type": "swarpay_registered",
        "full_name": receiver_user.get("full_name", "SwarPay User"),
        "phone": receiver_user.get("phone"),
        "upi_id": receiver_account.get("upi_id"),
        "message": None,
    }

@router.post("/send")
def send_money(
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
    client: Any = Depends(get_mongo_client),
):
    bank_accounts_coll = db["bank_accounts"]
    transactions_coll = db["transactions"]
    users_coll = db["users"]

    if transaction.auth_method == "biometric":
        if not current_user.get("biometric_enabled"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Biometric authorization is not enabled for this account.",
            )
        biometric_hash = current_user.get("biometric_token_hash")
        if not biometric_hash or not verify_pin(
            transaction.biometric_token or "", biometric_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Biometric authorization failed. Use UPI PIN instead.",
            )
    else:
        stored_hash = current_user.get("pin_hash")
        if not stored_hash or not verify_pin(transaction.pin or "", stored_hash):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid PIN",
            )

    sender_id = current_user["_id"]
    sender_account = resolve_owned_bank_account(db, sender_id, transaction.account_id)

    is_external_upi = False
    receiver_user = None
    receiver_account = None

    if transaction.receiver_upi_id:
        normalized_upi = transaction.receiver_upi_id.strip().lower()
        acc = bank_accounts_coll.find_one({"upi_id": normalized_upi})
        if acc:
            user = find_doc_by_id(users_coll, acc.get("user_id"))
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="We could not verify this recipient. Please check the UPI ID.",
                )
            receiver_user = user
            receiver_account = acc
        else:
            is_external_upi = True
    else:
        receiver_user, receiver_account = _resolve_recipient(
            db,
            receiver_upi_id=None,
            receiver_phone=transaction.receiver_phone,
            receiver_email=str(transaction.receiver_email)
            if transaction.receiver_email
            else None,
        )

    idempotency_key = str(transaction.idempotency_key)

    existing = transactions_coll.find_one(
        {"sender_id": sender_id, "idempotency_key": idempotency_key}
    )
    if existing:
        return _check_existing_transaction(
            existing,
            transaction,
            receiver_account["_id"] if receiver_account else None,
        )

    if receiver_account and str(sender_account["_id"]) == str(receiver_account["_id"]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot transfer money to the same account",
        )

    if (
        is_external_upi
        and (sender_account.get("upi_id") or "").strip().lower()
        == (transaction.receiver_upi_id or "").strip().lower()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot transfer money to the same account",
        )

    if (
        receiver_user is not None
        and str(sender_id) == str(receiver_user["_id"])
        and not transaction.receiver_upi_id
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot transfer money to yourself",
        )

    amount_decimal = transaction.amount
    amount_dec128 = Decimal128(str(amount_decimal))
    debit_dec128 = Decimal128(str(-amount_decimal))

    now_utc = datetime.now(timezone.utc)
    if is_external_upi:
        clean_ext_name = (transaction.receiver_name or "").strip() or None
        transaction_document = {
            "sender_id": sender_id,
            "sender_account_id": sender_account["_id"],
            "sender_account_name": sender_account.get("display_name"),
            "sender_bank_id": sender_account.get("bank_id"),
            "sender_bank_name": sender_account.get("bank_name")
            or sender_account.get("display_name"),
            "sender_name": current_user.get("full_name"),
            "sender_phone": current_user.get("phone"),
            "sender_email": current_user.get("email") or "",
            "receiver_id": None,
            "receiver_account_id": None,
            "receiver_account_name": None,
            "receiver_bank_id": None,
            "receiver_bank_name": None,
            "receiver_name": clean_ext_name,
            "receiver_phone": None,
            "receiver_upi_id": (transaction.receiver_upi_id or "").strip().lower(),
            "receiver_email": "",
            "amount": amount_dec128,
            "transaction_type": "demo_external_upi",
            "is_external_upi": True,
            "status": "recorded",
            "description": transaction.description,
            "idempotency_key": idempotency_key,
            "created_at": now_utc,
        }
    else:
        assert receiver_user is not None and receiver_account is not None
        transaction_document = {
            "sender_id": sender_id,
            "sender_account_id": sender_account["_id"],
            "sender_account_name": sender_account.get("display_name"),
            "sender_bank_id": sender_account.get("bank_id"),
            "sender_bank_name": sender_account.get("bank_name")
            or sender_account.get("display_name"),
            "sender_name": current_user.get("full_name"),
            "sender_phone": current_user.get("phone"),
            "sender_email": current_user.get("email") or "",
            "receiver_id": receiver_user["_id"],
            "receiver_account_id": receiver_account["_id"],
            "receiver_account_name": receiver_account.get("display_name"),
            "receiver_bank_id": receiver_account.get("bank_id"),
            "receiver_bank_name": receiver_account.get("bank_name")
            or receiver_account.get("display_name"),
            "receiver_name": receiver_user.get("full_name"),
            "receiver_phone": receiver_user.get("phone"),
            "receiver_upi_id": receiver_account.get("upi_id"),
            "receiver_email": receiver_user.get("email") or "",
            "amount": amount_dec128,
            "transaction_type": "transfer",
            "is_external_upi": False,
            "status": "completed",
            "description": transaction.description,
            "idempotency_key": idempotency_key,
            "created_at": now_utc,
        }

    session_ctx = client.start_session() if client is not None else nullcontext(None)

    try:
        with session_ctx as session:
            tx_ctx = (
                session.start_transaction()
                if session is not None
                else nullcontext(None)
            )
            with tx_ctx:
                session_kwargs = {"session": session} if session is not None else {}

                sender_update = bank_accounts_coll.update_one(
                    {
                        "_id": sender_account["_id"],
                        "balance": {"$gte": amount_dec128},
                    },
                    {"$inc": {"balance": debit_dec128}},
                    **session_kwargs,
                )

                if sender_update.modified_count != 1:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Insufficient balance",
                    )

                if receiver_account is not None and receiver_user is not None:
                    receiver_update = bank_accounts_coll.update_one(
                        {"_id": receiver_account["_id"]},
                        {"$inc": {"balance": amount_dec128}},
                        **session_kwargs,
                    )

                    if receiver_update.modified_count != 1:
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Receiver balance update failed",
                        )

                    users_coll.update_one(
                        {"_id": receiver_user["_id"]},
                        {"$inc": {"balance": amount_dec128}},
                        **session_kwargs,
                    )

                users_coll.update_one(
                    {"_id": sender_id},
                    {"$inc": {"balance": debit_dec128}},
                    **session_kwargs,
                )

                result = transactions_coll.insert_one(
                    transaction_document,
                    **session_kwargs,
                )
                transaction_document["_id"] = result.inserted_id

    except HTTPException:
        raise
    except DuplicateKeyError:
        existing = transactions_coll.find_one(
            {"sender_id": sender_id, "idempotency_key": idempotency_key}
        )
        if existing:
            return _check_existing_transaction(
                existing,
                transaction,
                receiver_account["_id"] if receiver_account else None,
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate transaction request. Please retry.",
        )
    except PyMongoError:
        logger.exception("Database error while processing simulated transfer")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to complete your transfer right now. Please check Transaction History before trying again.",
        )

    if is_external_upi:
        return _transaction_response(
            transaction_document,
            message="Demo transaction recorded in SwarPay ledger",
        )
    return _transaction_response(transaction_document)

@router.get("/history")
def transaction_history(
    skip: int = 0,
    limit: int = 20,
    account_id: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    if skip < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Skip cannot be negative",
        )
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Limit must be between 1 and 100",
        )

    user_id = current_user["_id"]
    transactions_coll = db["transactions"]

    viewer_account_id = None
    if account_id is not None and account_id.strip():
        target_account = resolve_owned_bank_account(db, user_id, account_id)
        acc_id = target_account["_id"]
        viewer_account_id = acc_id
        query = {
            "$or": [
                {"sender_account_id": acc_id},
                {"receiver_account_id": acc_id},
                {"sender_account_id": str(acc_id)},
                {"receiver_account_id": str(acc_id)},
            ]
        }
    else:
        query = {
            "$or": [
                {"sender_id": user_id},
                {"receiver_id": user_id},
            ]
        }

    matched = list(transactions_coll.find(query))
    matched.sort(
        key=lambda item: to_utc_datetime(item.get("created_at"))
        or to_utc_datetime("1970-01-01T00:00:00Z"),
        reverse=True,
    )

    sliced = matched[skip : skip + limit]
    history = [
        serialize_transaction(
            item,
            viewer_user_id=user_id,
            viewer_account_id=viewer_account_id,
        )
        for item in sliced
    ]

    return {
        "total": len(matched),
        "skip": skip,
        "limit": limit,
        "transactions": history,
    }

@router.get("/business/summary")
def get_business_summary(
    period: str = Query(default="today"),
    account_id: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    target_account = resolve_owned_bank_account(db, current_user["_id"], account_id)
    if normalize_account_type(target_account.get("account_type")) != "current":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Current accounts can access this summary",
        )

    acc_id = target_account["_id"]
    transactions_coll = db["transactions"]
    target_ist_date = datetime.now(IST).date()

    candidates = list(
        transactions_coll.find(
            {
                "$or": [
                    {"sender_account_id": acc_id},
                    {"receiver_account_id": acc_id},
                    {"sender_account_id": str(acc_id)},
                    {"receiver_account_id": str(acc_id)},
                ]
            }
        )
    )

    total_income = Decimal("0.00")
    total_expenses = Decimal("0.00")
    income_count = 0
    expense_count = 0
    seen_ids = set()

    for tx in candidates:
        tx_id = str(tx.get("_id") or "")
        if not tx_id or tx_id in seen_ids:
            continue
        if str(tx.get("status", "")).lower() not in SUCCESS_STATUSES:
            continue

        created_utc = to_utc_datetime(tx.get("created_at"))
        if period == "today":
            if created_utc is None or created_utc.astimezone(IST).date() != target_ist_date:
                continue

        seen_ids.add(tx_id)
        amount_dec = to_decimal(tx.get("amount"))
        if str(tx.get("receiver_account_id", "")) == str(acc_id):
            total_income += amount_dec
            income_count += 1
        elif str(tx.get("sender_account_id", "")) == str(acc_id):
            total_expenses += amount_dec
            expense_count += 1

    net_balance = total_income - total_expenses
    tx_count = income_count + expense_count

    return {
        "account_id": str(acc_id),
        "business_name": target_account.get("display_name")
        or current_user.get("full_name", "Business"),
        "period": "today" if period == "today" else "all_time",
        "summary_date": target_ist_date.isoformat() if period == "today" else None,
        "date": target_ist_date.isoformat() if period == "today" else None,
        "currency": "INR",
        "total_income": f"{total_income:.2f}",
        "total_expenses": f"{total_expenses:.2f}",
        "today_income": f"{total_income:.2f}" if period == "today" else None,
        "today_expenses": f"{total_expenses:.2f}" if period == "today" else None,
        "net_balance": f"{net_balance:.2f}",
        "income_transactions": income_count,
        "expense_transactions": expense_count,
        "transaction_count": tx_count,
    }

@router.get("/{transaction_id}")
def get_transaction_details(
    transaction_id: str,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    user_id = current_user["_id"]
    transactions_coll = db["transactions"]

    if ObjectId.is_valid(transaction_id):
        try:
            lookup_id: Any = ObjectId(transaction_id)
        except InvalidId:
            lookup_id = transaction_id
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid transaction ID",
        )

    transaction = transactions_coll.find_one(
        {
            "_id": lookup_id,
            "$or": [
                {"sender_id": user_id},
                {"receiver_id": user_id},
            ],
        }
    )

    if not transaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found",
        )

    return serialize_transaction(transaction, viewer_user_id=user_id)
