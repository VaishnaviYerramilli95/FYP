from bson.decimal128 import Decimal128

from backend.app.env_loader import load_backend_env

load_backend_env()

from backend.app.database import users_collection


def migrate() -> int:
    if users_collection is None:
        raise RuntimeError("Database is unavailable; set MONGODB_URL in backend/.env.")

    users = users_collection.find({"balance": {"$type": "double"}})
    migrated = 0
    for user in users:
        old_balance = user["balance"]
        new_balance = Decimal128(str(old_balance))
        users_collection.update_one(
            {"_id": user["_id"]},
            {"$set": {"balance": new_balance}},
        )
        migrated += 1
    print("Users migrated:", migrated)
    return migrated


if __name__ == "__main__":
    migrate()
