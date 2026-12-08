

from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
from decimal import Decimal

from bson import ObjectId
from bson.errors import InvalidId
from bson.decimal128 import Decimal128

from pymongo.errors import PyMongoError, DuplicateKeyError

from backend.app.database import (
    users_collection,
    transactions_collection,
    client
)

from backend.app.auth import get_current_user
from backend.app.schemas.transaction import TransactionCreate


router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"]
)


# --------------------------------------------------
# Helper: Format transaction response
# --------------------------------------------------

def transaction_response(
    record,
    message="Money transferred successfully"
):
    return {
        "message": message,
        "transaction_id": str(record["_id"]),
        "amount": str(record["amount"].to_decimal()),
        "receiver_email": record["receiver_email"],
        "status": record["status"]
    }


# --------------------------------------------------
# Helper: Check duplicate transaction request
# --------------------------------------------------

def check_existing_transaction(
    existing,
    transaction,
    receiver_email
):
    same_request = (
        existing["receiver_email"] == receiver_email
        and existing["amount"].to_decimal() == transaction.amount
        and existing.get("description") == transaction.description
    )

    if not same_request:
        raise HTTPException(
            status_code=409,
            detail="This idempotency key was already used for a different request"
        )

    return transaction_response(
        existing,
        message="This transaction was already processed"
    )


# --------------------------------------------------
# 1. Send Money API
# --------------------------------------------------

@router.post("/send")
def send_money(
    transaction: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):

    sender_id = current_user["_id"]
    sender_email = current_user["email"]

    receiver_email = str(transaction.receiver_email).lower()
    idempotency_key = str(transaction.idempotency_key)

    amount_decimal = transaction.amount
    amount = Decimal128(str(amount_decimal))

    # Check whether request was already processed
    existing = transactions_collection.find_one({
        "sender_id": sender_id,
        "idempotency_key": idempotency_key
    })

    if existing:
        return check_existing_transaction(
            existing,
            transaction,
            receiver_email
        )

    # Find receiver
    receiver = users_collection.find_one({
        "email": receiver_email
    })

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="Receiver not found"
        )

    # Prevent self-transfer
    if sender_id == receiver["_id"]:
        raise HTTPException(
            status_code=400,
            detail="Cannot transfer money to yourself"
        )

    transaction_document = {
        "sender_id": sender_id,
        "sender_email": sender_email,
        "receiver_id": receiver["_id"],
        "receiver_email": receiver_email,
        "amount": amount,
        "transaction_type": "transfer",
        "status": "completed",
        "description": transaction.description,
        "idempotency_key": idempotency_key,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        with client.start_session() as session:
            with session.start_transaction():

                # Deduct money from sender
                sender_update = users_collection.update_one(
                    {
                        "_id": sender_id,
                        "balance": {"$gte": amount}
                    },
                    {
                        "$inc": {
                            "balance": Decimal128(
                                str(-amount_decimal)
                            )
                        }
                    },
                    session=session
                )

                if sender_update.modified_count != 1:
                    raise HTTPException(
                        status_code=400,
                        detail="Insufficient balance"
                    )

                # Add money to receiver
                receiver_update = users_collection.update_one(
                    {"_id": receiver["_id"]},
                    {
                        "$inc": {
                            "balance": amount
                        }
                    },
                    session=session
                )

                if receiver_update.modified_count != 1:
                    raise HTTPException(
                        status_code=400,
                        detail="Receiver balance update failed"
                    )

                # Save transaction
                result = transactions_collection.insert_one(
                    transaction_document,
                    session=session
                )

                transaction_document["_id"] = result.inserted_id

    except HTTPException:
        raise

    except DuplicateKeyError:
        existing = transactions_collection.find_one({
            "sender_id": sender_id,
            "idempotency_key": idempotency_key
        })

        if existing:
            return check_existing_transaction(
                existing,
                transaction,
                receiver_email
            )

        raise HTTPException(
            status_code=409,
            detail="Duplicate transaction request. Please retry."
        )

    except PyMongoError:
        raise HTTPException(
            status_code=500,
            detail="Transaction failed. Check transaction status before retrying."
        )

    return transaction_response(transaction_document)


# --------------------------------------------------
# 2. Transaction History API
# --------------------------------------------------

@router.get("/history")
def transaction_history(
    skip: int = 0,
    limit: int = 20,
    current_user: dict = Depends(get_current_user)
):

    if skip < 0:
        raise HTTPException(
            status_code=400,
            detail="Skip cannot be negative"
        )

    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 100"
        )

    user_id = current_user["_id"]

    query = {
        "$or": [
            {"sender_id": user_id},
            {"receiver_id": user_id}
        ]
    }

    transactions = (
        transactions_collection.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    history = []

    for item in transactions:
        history.append({
            "transaction_id": str(item["_id"]),
            "transaction_type": item["transaction_type"],
            "amount": str(item["amount"].to_decimal()),
            "sender_email": item["sender_email"],
            "receiver_email": item["receiver_email"],
            "description": item.get("description"),
            "status": item["status"],
            "created_at": item["created_at"].isoformat()
        })

    return {
        "total": transactions_collection.count_documents(query),
        "skip": skip,
        "limit": limit,
        "transactions": history
    }


# --------------------------------------------------
# 3. Business Income and Expense Summary API
# IMPORTANT: Keep this route above /{transaction_id}
# --------------------------------------------------

@router.get("/business/summary")
def get_business_summary(
    current_user: dict = Depends(get_current_user)
):

    # Allow only business accounts
    if current_user.get("account_type") != "business":
        raise HTTPException(
            status_code=403,
            detail="Only business accounts can access this summary"
        )

    user_id = current_user["_id"]

    # Find completed incoming transactions
    incoming = transactions_collection.find({
        "receiver_id": user_id,
        "status": "completed"
    })

    # Find completed outgoing transactions
    outgoing = transactions_collection.find({
        "sender_id": user_id,
        "status": "completed"
    })

    total_income = Decimal("0.00")
    total_expenses = Decimal("0.00")

    income_count = 0
    expense_count = 0

    # Calculate total income
    for transaction in incoming:
        total_income += transaction["amount"].to_decimal()
        income_count += 1

    # Calculate total expenses
    for transaction in outgoing:
        total_expenses += transaction["amount"].to_decimal()
        expense_count += 1

    return {
        "business_name": current_user["full_name"],
        "total_income": str(total_income),
        "total_expenses": str(total_expenses),
        "income_transactions": income_count,
        "expense_transactions": expense_count,
        "current_balance": str(
            current_user["balance"].to_decimal()
        )
    }


# --------------------------------------------------
# 4. Transaction Details API
# --------------------------------------------------

@router.get("/{transaction_id}")
def get_transaction_details(
    transaction_id: str,
    current_user: dict = Depends(get_current_user)
):

    user_id = current_user["_id"]

    # Validate MongoDB transaction ID
    try:
        object_id = ObjectId(transaction_id)

    except InvalidId:
        raise HTTPException(
            status_code=400,
            detail="Invalid transaction ID"
        )

    # Allow access only to transaction participants
    transaction = transactions_collection.find_one({
        "_id": object_id,
        "$or": [
            {"sender_id": user_id},
            {"receiver_id": user_id}
        ]
    })

    if not transaction:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    return {
        "transaction_id": str(transaction["_id"]),
        "transaction_type": transaction["transaction_type"],
        "amount": str(transaction["amount"].to_decimal()),
        "sender_email": transaction["sender_email"],
        "receiver_email": transaction["receiver_email"],
        "description": transaction.get("description"),
        "status": transaction["status"],
        "created_at": transaction["created_at"].isoformat()
    }
