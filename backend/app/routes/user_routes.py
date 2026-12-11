
from fastapi import APIRouter, HTTPException, status
from pymongo.errors import DuplicateKeyError

from backend.app.database import db
from backend.app.schemas.user import UserRegister, UserResponse
from backend.app.security import hash_password
from backend.app.schemas.user import UserLogin
from backend.app.security import verify_password
from backend.app.auth import create_access_token
from fastapi import Depends
from backend.app.auth import get_current_user
from typing import Literal
from bson.decimal128 import Decimal128


router = APIRouter(prefix="/users", tags=["Users"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(user: UserRegister):

    # Check whether email already exists
    existing_user = db.users.find_one({
        "email": user.email
    })

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    # Prepare user document
    user_document = {
    "full_name": user.full_name,
    "email": str(user.email).lower(),
    "phone": user.phone,
    "password_hash": hash_password(user.password),
    "account_type": user.account_type,
    "balance": Decimal128("0.00")
}

    try:
        result = db.users.insert_one(user_document)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    return {
        "id": str(result.inserted_id),
        "full_name": user.full_name,
        "email": str(user.email).lower(),
        "phone": user.phone,
        "message": "User registered successfully"
    }


@router.post("/login")
def login_user(user: UserLogin):

    # Find user by email
    existing_user = db.users.find_one({
        "email": str(user.email).lower()
    })

    if not existing_user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Verify password
    if not verify_password(
        user.password,
        existing_user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )
    # Verify account type
    if existing_user.get("account_type", "personal") != user.account_type:
        raise HTTPException(
        status_code=401,
        detail="Incorrect account type"
    )

    # Generate JWT token
    access_token = create_access_token(
        str(existing_user["_id"])
    )

    return {
    "message": "Login successful",
    "access_token": access_token,
    "token_type": "bearer",
    "account_type": existing_user.get("account_type", "personal"),
    "full_name": existing_user["full_name"]
}

@router.get("/me")
def get_my_profile(current_user: dict = Depends(get_current_user)):
    return {
        "message": "Authenticated user profile",
        "user": {
            "id": str(current_user["_id"]),
            "full_name": current_user["full_name"],
            "email": current_user["email"],
            "phone": current_user["phone"],
            "account_type": current_user.get("account_type", "personal"),
            "balance": current_user.get("balance", 0.0)
        }
    }
