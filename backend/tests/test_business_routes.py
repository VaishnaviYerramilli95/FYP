from datetime import datetime, timezone
from typing import Any, Dict, List

from bson import ObjectId
from bson.decimal128 import Decimal128
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.routes.business_routes import (
    get_business_db,
    require_business_auth,
    router as business_router,
)

test_app = FastAPI()
test_app.include_router(business_router)


class FakeCollection:
    def __init__(self, docs: List[Dict[str, Any]]):
        self.docs = docs

    def find_one(self, query: Dict[str, Any]):
        for doc in self.docs:
            if self._matches(doc, query):
                return doc
        return None

    def find(self, query: Dict[str, Any]):
        return [doc for doc in self.docs if self._matches(doc, query)]

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for key, expected in query.items():
            if key == "$or":
                if not any(self._matches(doc, sub) for sub in expected):
                    return False
                continue

            val = doc.get(key)
            if isinstance(expected, dict):
                if "$gte" in expected or "$lt" in expected:
                    val_dt = self._normalize_dt(val)
                    if val_dt is None:
                        return False
                    if "$gte" in expected and val_dt < expected["$gte"]:
                        return False
                    if "$lt" in expected and val_dt >= expected["$lt"]:
                        return False
                continue

            if val != expected:
                return False
        return True

    @staticmethod
    def _normalize_dt(val: Any):
        if not isinstance(val, datetime):
            return None
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc)
        return val.astimezone(timezone.utc)


class FakeDb:
    def __init__(self, users, bank_accounts, transactions):
        self._collections = {
            "users": FakeCollection(users),
            "bank_accounts": FakeCollection(bank_accounts),
            "transactions": FakeCollection(transactions),
        }

    def __getitem__(self, name: str):
        return self._collections[name]


def run_all_business_http_tests():
    client = TestClient(test_app)

    owner_id = ObjectId("675a10000000000000000001")
    other_user_id = ObjectId("675a10000000000000000002")

    biz_acc_id = ObjectId("675a20000000000000000011")
    personal_acc_id = ObjectId("675a20000000000000000012")
    other_biz_acc_id = ObjectId("675a20000000000000000013")

    users = [
        {
            "_id": owner_id,
            "full_name": "Vaishnavi Business",
            "account_type": "business",
            "balance": Decimal128("15000.00"),
            "upi_id": "vaishnavi@swarpay",
        },
        {
            "_id": other_user_id,
            "full_name": "Other User",
            "account_type": "business",
            "balance": Decimal128("9000.00"),
            "upi_id": "other@swarpay",
        },
    ]

    bank_accounts = [
        {
            "_id": biz_acc_id,
            "user_id": owner_id,
            "display_name": "Kirana Shop",
            "account_type": "business",
            "upi_id": "kiranashop@swarpay",
            "is_active": True,
            "balance": Decimal128("12000.00"),
        },
        {
            "_id": personal_acc_id,
            "user_id": owner_id,
            "display_name": "Personal Savings",
            "account_type": "personal",
            "upi_id": "vaishnavi@axl",
            "is_active": False,
            "balance": Decimal128("3000.00"),
        },
        {
            "_id": other_biz_acc_id,
            "user_id": other_user_id,
            "display_name": "Other Shop",
            "account_type": "business",
            "upi_id": "othershop@swarpay",
            "is_active": True,
            "balance": Decimal128("9000.00"),
        },
    ]

    # Target IST date: 2026-12-12 (00:00 IST == 2026-12-11T18:30:00Z .. 2026-12-12T18:30:00Z)
    tx_same_1 = ObjectId("675a30000000000000000101")
    tx_expense_1 = ObjectId("675a30000000000000000102")
    tx_expense_2 = ObjectId("675a30000000000000000103")
    tx_failed = ObjectId("675a30000000000000000104")
    tx_personal_same_user = ObjectId("675a30000000000000000105")
    tx_ist_boundary_in = ObjectId("675a30000000000000000106")
    tx_ist_boundary_next_day = ObjectId("675a30000000000000000107")
    tx_other_user = ObjectId("675a30000000000000000108")

    transactions = [
        # Income 1: ₹3000 completed
        {
            "_id": tx_same_1,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(biz_acc_id),
            "amount": Decimal128("3000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Morning sales",
            "created_at": datetime(2026, 12, 12, 5, 0, tzinfo=timezone.utc),  # 10:30 IST
        },
        # Income 2 (naive UTC at 23:59 IST on 2026-12-12 -> included!)
        {
            "_id": tx_ist_boundary_in,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(biz_acc_id),
            "amount": Decimal128("2000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": None,
            "created_at": datetime(2026, 12, 12, 18, 29),  # naive UTC -> 23:59 IST
        },
        # Duplicate reference for tx_same_1 -> must NOT double-count!
        {
            "_id": tx_same_1,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(biz_acc_id),
            "amount": Decimal128("3000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Morning sales duplicate",
            "created_at": datetime(2026, 12, 12, 5, 0, tzinfo=timezone.utc),
        },
        # Expense 1: ₹500 completed
        {
            "_id": tx_expense_1,
            "sender_id": owner_id,
            "sender_account_id": str(biz_acc_id),
            "receiver_id": other_user_id,
            "amount": Decimal128("500.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Packaging",
            "created_at": datetime(2026, 12, 12, 8, 0, tzinfo=timezone.utc),
        },
        # Expense 2: ₹1000 completed
        {
            "_id": tx_expense_2,
            "sender_id": owner_id,
            "sender_account_id": str(biz_acc_id),
            "receiver_id": other_user_id,
            "amount": Decimal128("1000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Wholesale stock",
            "created_at": datetime(2026, 12, 12, 9, 30, tzinfo=timezone.utc),
        },
        # Failed incoming tx -> excluded from totals!
        {
            "_id": tx_failed,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(biz_acc_id),
            "amount": Decimal128("9999.00"),
            "transaction_type": "transfer",
            "status": "failed",
            "description": "Failed UPI",
            "created_at": datetime(2026, 12, 12, 10, 0, tzinfo=timezone.utc),
        },
        # Same user's PERSONAL account tx -> must NOT mix into business account!
        {
            "_id": tx_personal_same_user,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(personal_acc_id),
            "amount": Decimal128("4000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Personal gift",
            "created_at": datetime(2026, 12, 12, 11, 0, tzinfo=timezone.utc),
        },
        # Next IST day boundary (2026-12-12 18:31Z == 2026-12-13 00:01 IST) -> excluded on 12th!
        {
            "_id": tx_ist_boundary_next_day,
            "sender_id": other_user_id,
            "receiver_id": owner_id,
            "receiver_account_id": str(biz_acc_id),
            "amount": Decimal128("750.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Midnight next day",
            "created_at": datetime(2026, 12, 12, 18, 31, tzinfo=timezone.utc),
        },
        # Other user's transaction -> excluded!
        {
            "_id": tx_other_user,
            "sender_id": other_user_id,
            "receiver_id": other_user_id,
            "receiver_account_id": str(other_biz_acc_id),
            "amount": Decimal128("6000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Other shop",
            "created_at": datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc),
        },
    ]

    fake_db = FakeDb(users, bank_accounts, transactions)

    # 10. Authentication required -> 401
    assert (
        client.get(f"/business/summary/daily?account_id={biz_acc_id}").status_code
        == 401
    )
    assert client.get("/business/transactions").status_code == 401
    assert client.get("/business/qr/own-account-match?upi_id=a@b").status_code == 401

    test_app.dependency_overrides[get_business_db] = lambda: fake_db
    test_app.dependency_overrides[require_business_auth] = lambda: users[0]

    try:
        # 1..4, 6, 8, 9, 12: Authorized Business Account daily summary for 2026-12-12 IST
        resp = client.get(
            f"/business/summary/daily?account_id={biz_acc_id}&date=2026-12-12"
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["account_id"] == str(biz_acc_id)
        assert body["business_name"] == "Kirana Shop"
        assert body["date"] == "2026-12-12"
        assert body["timezone"] == "Asia/Kolkata"
        assert body["currency"] == "INR"
        assert body["total_income"] == "5000.00"
        assert body["total_expenses"] == "1500.00"
        assert body["net_balance"] == "3500.00"
        assert body["income_transactions"] == 2
        assert body["expense_transactions"] == 2
        assert body["transaction_count"] == 4
        assert body["current_balance"] == "12000.00"
        # Recent list contains only Kirana Shop tx on 2026-12-12 (no personal, no other user, no next day)
        recent_ids = {item["transaction_id"] for item in body["recent_transactions"]}
        assert str(tx_personal_same_user) not in recent_ids
        assert str(tx_other_user) not in recent_ids
        assert str(tx_ist_boundary_next_day) not in recent_ids
        assert str(tx_ist_boundary_in) in recent_ids

        # Verify IST next day (2026-12-13) picks up 2026-12-12T18:31:00Z!
        next_day_resp = client.get(
            f"/business/summary/daily?account_id={biz_acc_id}&date=2026-12-13"
        )
        assert next_day_resp.status_code == 200
        next_body = next_day_resp.json()
        assert next_body["total_income"] == "750.00"
        assert next_body["total_expenses"] == "0.00"
        assert next_body["net_balance"] == "750.00"
        assert next_body["transaction_count"] == 1

        # 5. Empty transaction list for a date with no activity returns zero totals
        empty_resp = client.get(
            f"/business/summary/daily?account_id={biz_acc_id}&date=2026-12-01"
        )
        assert empty_resp.status_code == 200
        empty_body = empty_resp.json()
        assert empty_body["total_income"] == "0.00"
        assert empty_body["total_expenses"] == "0.00"
        assert empty_body["net_balance"] == "0.00"
        assert empty_body["transaction_count"] == 0
        assert empty_body["recent_transactions"] == []

        # 7. Personal account access rejected -> 403
        personal_resp = client.get(
            f"/business/summary/daily?account_id={personal_acc_id}&date=2026-12-12"
        )
        assert personal_resp.status_code == 403

        # 11. Ownership check: another user's Business account rejected -> 403
        other_acc_resp = client.get(
            f"/business/summary/daily?account_id={other_biz_acc_id}&date=2026-12-12"
        )
        assert other_acc_resp.status_code == 403

        # Invalid account_id -> 400, valid nonexistent ObjectId -> 404, invalid date -> 400
        assert (
            client.get("/business/summary/daily?account_id=not_an_id").status_code
            == 400
        )
        assert (
            client.get(
                f"/business/summary/daily?account_id={ObjectId('675a20000000000000000999')}"
            ).status_code
            == 404
        )
        assert (
            client.get(
                f"/business/summary/daily?account_id={biz_acc_id}&date=12-12-2026"
            ).status_code
            == 400
        )

        # GET /business/transactions endpoint
        tx_resp = client.get(
            f"/business/transactions?account_id={biz_acc_id}&date=2026-12-12"
        )
        assert tx_resp.status_code == 200
        assert tx_resp.json()["account_id"] == str(biz_acc_id)
        assert len(tx_resp.json()["transactions"]) >= 4

        # Safe own-account QR matching: matches own accounts ONLY, never leaks others
        own_match = client.get(
            "/business/qr/own-account-match?upi_id=vaishnavi@axl"
        )
        assert own_match.status_code == 200
        assert own_match.json()["matched"] is True
        assert own_match.json()["account_type"] == "personal"

        own_biz_match = client.get(
            "/business/qr/own-account-match?upi_id=kiranashop@swarpay"
        )
        assert own_biz_match.status_code == 200
        assert own_biz_match.json()["matched"] is True
        assert own_biz_match.json()["account_type"] == "business"

        other_user_upi = client.get(
            "/business/qr/own-account-match?upi_id=othershop@swarpay"
        )
        assert other_user_upi.status_code == 200
        assert other_user_upi.json()["matched"] is False
        assert other_user_upi.json()["account_type"] is None
    finally:
        test_app.dependency_overrides.clear()

    print("ALL_FASTAPI_HTTP_BUSINESS_TESTS_PASSED")


if __name__ == "__main__":
    run_all_business_http_tests()
