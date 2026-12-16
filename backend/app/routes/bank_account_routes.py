from datetime import datetime, timezone
from typing import Any

from bson.decimal128 import Decimal128
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from backend.app.auth import get_current_user
from backend.app.database import get_db
from backend.app.schemas.bank_account import (
    BalanceEnquiryRequest,
    BalanceEnquiryResponse,
    BankAccountCreate,
    BankAccountOut,
    BankAccountsListResponse,
)
from backend.app.security import mask_account_number, verify_pin
from backend.app.utils import (
    format_money,
    get_user_bank_accounts,
    normalize_account_type,
    opening_balance_for_account_type,
    resolve_owned_bank_account,
    serialize_bank_account,
)

bank_accounts_router = APIRouter(prefix="/bank-accounts", tags=["Bank Accounts"])
accounts_router = APIRouter(prefix="/accounts", tags=["Accounts"])

@bank_accounts_router.get("", response_model=BankAccountsListResponse)
def list_bank_accounts(
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    raw_accounts = get_user_bank_accounts(db, current_user["_id"])
    serialized = [serialize_bank_account(acc) for acc in raw_accounts]
    active = next((acc["id"] for acc in serialized if acc["is_active"]), None)
    if not active and serialized:
        active = serialized[0]["id"]

    return {
        "accounts": serialized,
        "active_account_id": active,
    }

@bank_accounts_router.post(
    "",
    response_model=BankAccountOut,
    status_code=status.HTTP_201_CREATED,
)
def create_bank_account(
    payload: BankAccountCreate,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    bank_accounts_coll = db["bank_accounts"]
    users_coll = db["users"]

    if payload.upi_id:
        existing_upi = bank_accounts_coll.find_one({"upi_id": payload.upi_id})
        if existing_upi:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This UPI ID is already linked to an account.",
            )

    bank_accounts_coll.update_many(
        {"$or": [{"user_id": current_user["_id"]}, {"user_id": str(current_user["_id"])}]},
        {"$set": {"is_active": False}},
    )

    now = datetime.now(timezone.utc)
    acc_type = normalize_account_type(payload.account_type)
    opening_balance = opening_balance_for_account_type(acc_type)
    bank_name = payload.bank_name or payload.display_name
    doc = {
        "user_id": current_user["_id"],
        "display_name": payload.display_name or bank_name,
        "bank_id": payload.bank_id,
        "bank_name": bank_name,
        "account_holder_name": payload.account_holder_name or current_user.get("full_name"),
        "account_type": acc_type,
        "masked_account_number": mask_account_number(payload.account_number),
        "upi_id": payload.upi_id,
        "balance": opening_balance,
        "is_active": True,
        "created_at": now,
    }

    try:
        result = bank_accounts_coll.insert_one(doc)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This UPI ID is already linked to an account.",
        )

    doc["_id"] = result.inserted_id
    users_coll.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"account_type": acc_type}},
    )

    return serialize_bank_account(doc)

@bank_accounts_router.patch("/{account_id}/select", response_model=BankAccountOut)
def select_active_bank_account(
    account_id: str,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    bank_accounts_coll = db["bank_accounts"]
    users_coll = db["users"]

    target = resolve_owned_bank_account(db, current_user["_id"], account_id)

    bank_accounts_coll.update_many(
        {"$or": [{"user_id": current_user["_id"]}, {"user_id": str(current_user["_id"])}]},
        {"$set": {"is_active": False}},
    )
    bank_accounts_coll.update_one(
        {"_id": target["_id"]},
        {"$set": {"is_active": True}},
    )
    users_coll.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"account_type": normalize_account_type(target.get("account_type"))}},
    )

    target["is_active"] = True
    return serialize_bank_account(target)

@bank_accounts_router.delete("/{account_id}")
def delete_bank_account(
    account_id: str,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    bank_accounts_coll = db["bank_accounts"]
    users_coll = db["users"]

    target = resolve_owned_bank_account(db, current_user["_id"], account_id)
    was_active = bool(target.get("is_active", False))

    bank_accounts_coll.delete_one({"_id": target["_id"]})

    if was_active:
        remaining = get_user_bank_accounts(db, current_user["_id"])
        if remaining:
            next_acc = remaining[0]
            bank_accounts_coll.update_one(
                {"_id": next_acc["_id"]},
                {"$set": {"is_active": True}},
            )
            users_coll.update_one(
                {"_id": current_user["_id"]},
                {"$set": {"account_type": normalize_account_type(next_acc.get("account_type"))}},
            )

    return {"message": "Account removed"}

@accounts_router.post("/balance", response_model=BalanceEnquiryResponse)
def get_account_balance(
    payload: BalanceEnquiryRequest,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    if payload.auth_method == "biometric":
        if not current_user.get("biometric_enabled"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Biometric authentication is not enabled for this account.",
            )
        biometric_hash = current_user.get("biometric_token_hash")
        if not biometric_hash or not verify_pin(
            payload.biometric_token or "", biometric_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Biometric verification failed. Please use your UPI PIN.",
            )
    else:
        stored_hash = current_user.get("pin_hash")
        if not stored_hash or not verify_pin(payload.pin or "", stored_hash):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid PIN",
            )

    target = resolve_owned_bank_account(db, current_user["_id"], payload.account_id)

    return {
        "balance": format_money(target.get("balance")),
        "account_id": str(target.get("_id") or target.get("id")),
        "account_type": normalize_account_type(target.get("account_type")),
        "currency": "INR",
    }
