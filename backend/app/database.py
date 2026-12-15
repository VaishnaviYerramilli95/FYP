import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import HTTPException, status
from pymongo import MongoClient
from pymongo.errors import PyMongoError

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "").strip()
DATABASE_NAME = os.getenv("DATABASE_NAME", "swarpay_db").strip() or "swarpay_db"

client: Optional[MongoClient] = (
    MongoClient(MONGODB_URL, serverSelectionTimeoutMS=5000) if MONGODB_URL else None
)
db = client[DATABASE_NAME] if client is not None else None

users_collection = db["users"] if db is not None else None
bank_accounts_collection = db["bank_accounts"] if db is not None else None
transactions_collection = db["transactions"] if db is not None else None


def get_db():
    """FastAPI dependency returning the configured MongoDB database instance."""
    if db is None or client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is not configured. Set MONGODB_URL in backend .env.",
        )
    return db


def get_mongo_client() -> Optional[MongoClient]:
    """FastAPI dependency returning the MongoClient for ACID transactions."""
    return client


def ensure_indexes() -> None:
    """
    Create required MongoDB indexes without crashing app startup if Atlas
    is temporarily unreachable.
    """
    if db is None:
        return

    try:
        users = db["users"]
        users.create_index("phone", unique=True, sparse=True)
        users.create_index("email", unique=True, sparse=True)

        bank_accounts = db["bank_accounts"]
        bank_accounts.create_index("user_id")
        bank_accounts.create_index("upi_id", unique=True, sparse=True)

        transactions = db["transactions"]
        transactions.create_index("sender_id")
        transactions.create_index("receiver_id")
        transactions.create_index("sender_account_id")
        transactions.create_index("receiver_account_id")
        transactions.create_index("created_at")
        transactions.create_index(
            [("sender_id", 1), ("idempotency_key", 1)],
            unique=True,
        )
    except PyMongoError:
        # Non-fatal during startup so /health and /database-health stay reachable.
        pass


def test_connection() -> bool:
    if client is None:
        return False
    try:
        client.admin.command("ping")
        return True
    except Exception:
        return False
