from decimal import Decimal
from typing import Any, Optional

from backend.app.env_loader import load_backend_env
from backend.app.utils import (
    normalize_account_type,
    opening_balance_for_account_type,
    to_decimal,
)


def initialize_zero_balance_accounts(database: Optional[Any] = None) -> int:
    load_backend_env()
    if database is None:
        from backend.app.database import db

        database = db

    if database is None:
        raise RuntimeError(
            "Database is unavailable; set MONGODB_URL in backend/.env."
        )

    bank_accounts_coll = database["bank_accounts"]
    updated_count = 0

    for acc in bank_accounts_coll.find({}):
        current_balance = to_decimal(acc.get("balance"))
        if current_balance > Decimal("0.00"):
            continue

        normalized_type = normalize_account_type(acc.get("account_type"))
        opening_balance = opening_balance_for_account_type(normalized_type)
        bank_accounts_coll.update_one(
            {"_id": acc["_id"]},
            {
                "$set": {
                    "account_type": normalized_type,
                    "balance": opening_balance,
                }
            },
        )
        updated_count += 1

    return updated_count


if __name__ == "__main__":
    count = initialize_zero_balance_accounts()
    print(f"Initialized zero-balance accounts: {count}")
