from datetime import datetime, timezone
from typing import Any

from bson.decimal128 import Decimal128
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from backend.app.auth import create_access_token, get_current_user
from backend.app.database import get_db
from backend.app.schemas.user import (
    UserLogin,
    UserRegister,
    UserResponse,
    VerifyPinRequest,
    VerifyPinResponse,
)
from backend.app.security import (
    hash_pin,
    mask_account_number,
    verify_pin,
)
from backend.app.utils import format_money, get_active_or_first_account

router = APIRouter(prefix="/users", tags=["Users"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(user: UserRegister, db: Any = Depends(get_db)):
    users_coll = db["users"]
    bank_accounts_coll = db["bank_accounts"]

    phone = user.phone
    synthetic_email = (
        str(user.email).lower() if user.email else f"{phone}@swarpay.local"
    )

    if users_coll.find_one({"phone": phone}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Mobile number is already registered",
        )

    if users_coll.find_one({"email": synthetic_email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    initial_cfg = user.initial_account
    acc_display_name = (
        initial_cfg.display_name.strip()
        if initial_cfg
        else (user.display_name.strip() if user.display_name else "Primary Account")
    )
    acc_type = initial_cfg.account_type if initial_cfg else user.account_type
    raw_acc_num = (
        initial_cfg.account_number
        if initial_cfg
        else (user.account_number or f"9900{phone[-6:]}")
    )
    upi_id = initial_cfg.upi_id if initial_cfg else f"{phone}@swarpay"
    if upi_id:
        upi_id = upi_id.strip().lower()
        if bank_accounts_coll.find_one({"upi_id": upi_id}):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="UPI ID is already linked to another account",
            )

    now = datetime.now(timezone.utc)
    user_document = {
        "full_name": user.full_name,
        "phone": phone,
        "email": synthetic_email,
        "pin_hash": hash_pin(user.pin),
        "account_type": acc_type,
        "balance": Decimal128("0.00"),
        "created_at": now,
    }

    try:
        user_result = users_coll.insert_one(user_document)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Mobile number or email already registered",
        )

    account_document = {
        "user_id": user_result.inserted_id,
        "display_name": acc_display_name,
        "account_type": acc_type,
        "masked_account_number": mask_account_number(raw_acc_num),
        "upi_id": upi_id,
        "balance": Decimal128("0.00"),
        "is_active": True,
        "created_at": now,
    }
    try:
        bank_accounts_coll.insert_one(account_document)
    except DuplicateKeyError:
        users_coll.delete_one({"_id": user_result.inserted_id})
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="UPI ID is already linked to another account",
        )

    return {
        "id": str(user_result.inserted_id),
        "full_name": user.full_name,
        "email": synthetic_email,
        "phone": phone,
        "account_type": acc_type,
        "message": "User registered successfully",
    }


@router.post("/login")
def login_user(user: UserLogin, db: Any = Depends(get_db)):
    users_coll = db["users"]
    existing_user = users_coll.find_one({"phone": user.phone})

    if not existing_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid mobile number or PIN",
        )

    stored_hash = existing_user.get("pin_hash") or existing_user.get("password_hash")
    if not verify_pin(user.pin, stored_hash or ""):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid mobile number or PIN",
        )

    active_account = get_active_or_first_account(db, existing_user["_id"])
    active_account_type = (
        active_account.get("account_type")
        if active_account
        else existing_user.get("account_type", "personal")
    )

    access_token = create_access_token(str(existing_user["_id"]))

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer",
        "account_type": active_account_type,
        "full_name": existing_user["full_name"],
        "phone": existing_user.get("phone"),
        "id": str(existing_user["_id"]),
    }


@router.post("/verify-pin", response_model=VerifyPinResponse)
def verify_user_pin(
    payload: VerifyPinRequest,
    current_user: dict = Depends(get_current_user),
):
    """
    Verify PIN without mutating state and without returning HTTP 401
    (which frontend intercepts as an expired JWT session).
    """
    stored_hash = current_user.get("pin_hash") or current_user.get("password_hash")
    if not verify_pin(payload.pin, stored_hash or ""):
        return {"verified": False, "message": "Invalid PIN"}

    return {"verified": True, "message": "PIN verified"}


@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user),
    db: Any = Depends(get_db),
):
    active_account = get_active_or_first_account(db, current_user["_id"])
    effective_type = (
        active_account.get("account_type")
        if active_account
        else current_user.get("account_type", "personal")
    )
    effective_balance = (
        active_account.get("balance")
        if active_account is not None
        else current_user.get("balance", "0.00")
    )

    return {
        "message": "Authenticated user profile",
        "user": {
            "id": str(current_user["_id"]),
            "full_name": current_user["full_name"],
            "email": current_user.get("email") or "",
            "phone": current_user.get("phone") or "",
            "account_type": effective_type,
            "balance": format_money(effective_balance),
        },
    }
