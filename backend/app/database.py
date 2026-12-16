import os
from typing import Optional

from fastapi import HTTPException, status
from pymongo import MongoClient
from pymongo.errors import PyMongoError

from backend.app.env_loader import load_backend_env

load_backend_env()

MONGODB_URL = os.getenv("MONGODB_URL", "").strip()
DATABASE_NAME = os.getenv("DATABASE_NAME", "swarpay_db").strip() or "swarpay_db"

client: Optional[MongoClient] = None
db = None
users_collection = None
bank_accounts_collection = None
transactions_collection = None


def _init_mongo_client() -> None:
    global client, db, users_collection, bank_accounts_collection, transactions_collection
    if not MONGODB_URL:
        return
    try:
        client = MongoClient(MONGODB_URL, serverSelectionTimeoutMS=5000)
        db = client[DATABASE_NAME]
        users_collection = db["users"]
        bank_accounts_collection = db["bank_accounts"]
        transactions_collection = db["transactions"]
    except (PyMongoError, Exception):
        client = None
        db = None
        users_collection = None
        bank_accounts_collection = None
        transactions_collection = None


_init_mongo_client()


def get_db():
    if db is None or client is None:
        _init_mongo_client()
    if db is None or client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable.",
        )
    return db


def get_mongo_client() -> Optional[MongoClient]:
    if client is None:
        _init_mongo_client()
    return client


def ensure_indexes() -> None:
    if db is None:
        _init_mongo_client()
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
        pass


def test_connection() -> bool:
    if client is None:
        _init_mongo_client()
    if client is None:
        return False
    try:
        client.admin.command("ping")
        return True
    except PyMongoError:
        return False
