
from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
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


def transaction_response(record, message="Money transferred successfully"):
    return {
        "message": message,
        "transaction_id": str(record["_id"]),
        "amount": str(record["amount"].to_decimal()),
        "receiver_email": record["receiver_email"],
        "status": record["status"]
    }


def check_existing_transaction(existing, transaction, receiver_email):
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

    # Check whether this request was already processed.
    existing = transactions_collection.find_one({
        "sender_id": sender_id,
        "idempotency_key": idempotency_key
    })

    if existing:
        return check_existing_transaction(
            existing, transaction, receiver_email
        )

    # Find receiver.
    receiver = users_collection.find_one({
        "email": receiver_email
    })

    if not receiver:
        raise HTTPException(
            status_code=404,
            detail="Receiver not found"
        )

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

                # Deduct only if the sender has sufficient balance.
                sender_update = users_collection.update_one(
                    {
                        "_id": sender_id,
                        "balance": {"$gte": amount}
                    },
                    {
                        "$inc": {
                            "balance": Decimal128(str(-amount_decimal))
                        }
                    },
                    session=session
                )

                if sender_update.modified_count != 1:
                    raise HTTPException(
                        status_code=400,
                        detail="Insufficient balance"
                    )

                # Credit receiver.
                receiver_update = users_collection.update_one(
                    {"_id": receiver["_id"]},
                    {"$inc": {"balance": amount}},
                    session=session
                )

                if receiver_update.modified_count != 1:
                    raise HTTPException(
                        status_code=400,
                        detail="Receiver balance update failed"
                    )

                # Save transaction in the same database transaction.
                result = transactions_collection.insert_one(
                    transaction_document,
                    session=session
                )

                transaction_document["_id"] = result.inserted_id

    except HTTPException:
        raise

    except DuplicateKeyError:
        # Another identical request may have completed concurrently.
        existing = transactions_collection.find_one({
            "sender_id": sender_id,
            "idempotency_key": idempotency_key
        })

        if existing:
            return check_existing_transaction(
                existing, transaction, receiver_email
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

from bson import ObjectId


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

    transactions = transactions_collection.find({
        "$or": [
            {"sender_id": user_id},
            {"receiver_id": user_id}
        ]
    }).sort("created_at", -1).skip(skip).limit(limit)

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
        "total": transactions_collection.count_documents({
            "$or": [
                {"sender_id": user_id},
                {"receiver_id": user_id}
            ]
        }),
        "skip": skip,
        "limit": limit,
        "transactions": history
    }
