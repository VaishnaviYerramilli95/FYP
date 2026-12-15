import os
from decimal import Decimal, InvalidOperation
from bson.decimal128 import Decimal128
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
    TestDepositRequest,
)
from backend.app.security import mask_account_number, verify_pin
from backend.app.utils import (
    format_money,
    get_user_bank_accounts,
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

    # Mark existing user accounts inactive so the newly added account becomes active.
    bank_accounts_coll.update_many(
        {"$or": [{"user_id": current_user["_id"]}, {"user_id": str(current_user["_id"])}]},
        {"$set": {"is_active": False}},
    )

    now = datetime.now(timezone.utc)
    doc = {
        "user_id": current_user["_id"],
        "display_name": payload.display_name,
        "account_type": payload.account_type,
        "masked_account_number": mask_account_number(payload.account_number),
        "upi_id": payload.upi_id,
        "balance": Decimal128("0.00"),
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
        {"$set": {"account_type": payload.account_type}},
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
        {"$set": {"account_type": target.get("account_type", "personal")}},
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
                {"$set": {"account_type": next_acc.get("account_type", "personal")}},
            )

    return {"message": "Account removed"}


@accounts_router.post("/balance", response_model=BalanceEnquiryResponse)
def get_account_balance(
    payload: BalanceEnquiryRequest,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    """PIN-protected balance enquiry for a specific owned simulated bank account."""
    stored_hash = current_user.get("pin_hash") or current_user.get("password_hash")
    if not verify_pin(payload.pin, stored_hash or ""):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid PIN",
        )

    target = resolve_owned_bank_account(db, current_user["_id"], payload.account_id)

    return {
        "balance": format_money(target.get("balance")),
        "account_id": str(target.get("_id") or target.get("id")),
        "account_type": target.get("account_type", "personal"),
        "currency": "INR",
    }

@accounts_router.post("/test-deposit")
def test_deposit(
    payload: TestDepositRequest,
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    """Development-only simulated deposit for testing SwarPay."""

    if os.getenv("SWARPAY_ENABLE_TEST_DEPOSITS", "").lower() != "true":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Test deposits are disabled.",
        )

    stored_hash = current_user.get("pin_hash") or current_user.get("password_hash")
    if not verify_pin(payload.pin, stored_hash or ""):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid PIN",
        )

    account = resolve_owned_bank_account(
        db, current_user["_id"], payload.account_id
    )

    amount = payload.amount
    if not amount.is_finite() or amount <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid deposit amount.",
        )

    if amount.as_tuple().exponent < -2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum two decimal places allowed.",
        )

    result = db["bank_accounts"].update_one(
        {"_id": account["_id"], "user_id": current_user["_id"]},
        {"$inc": {"balance": Decimal128(str(amount))}},
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Account balance was not updated.",
        )

    updated = db["bank_accounts"].find_one({"_id": account["_id"]})

    return {
        "message": "Simulated deposit successful.",
        "account_id": str(account["_id"]),
        "deposited_amount": format_money(Decimal128(str(amount))),
        "balance": format_money(updated.get("balance")),
        "currency": "INR",
        "test_mode": True,
    }