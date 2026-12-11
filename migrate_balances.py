from backend.app.database import users_collection
from bson.decimal128 import Decimal128

# Find users whose balance is stored as a float
users = users_collection.find({
    "balance": {"$type": "double"}
})

migrated = 0

for user in users:
    old_balance = user["balance"]

    new_balance = Decimal128(str(old_balance))

    users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"balance": new_balance}}
    )

    migrated += 1

print("Users migrated:", migrated)