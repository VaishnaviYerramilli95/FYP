from datetime import datetime, timedelta, timezone
from decimal import Decimal
import os
from typing import Any, Dict, List
import uuid

from bson import ObjectId
from bson.decimal128 import Decimal128
from fastapi.testclient import TestClient
import pytest

os.environ.setdefault("JWT_SECRET_KEY", "test-only-jwt-secret-key-at-least-32-chars")

from backend.app.database import get_db, get_mongo_client
from backend.app.main import app

class FakeUpdateResult:
    def __init__(self, modified_count: int):
        self.modified_count = modified_count

class FakeInsertResult:
    def __init__(self, inserted_id: ObjectId):
        self.inserted_id = inserted_id

class FakeDeleteResult:
    def __init__(self, deleted_count: int):
        self.deleted_count = deleted_count

class FakeCollection:
    def __init__(self, initial_docs: List[Dict[str, Any]] | None = None):
        self.docs: List[Dict[str, Any]] = initial_docs or []

    def find_one(self, query: Dict[str, Any], **_kwargs):
        for doc in self.docs:
            if self._matches(doc, query):
                return doc
        return None

    def find(self, query: Dict[str, Any], **_kwargs):
        return [doc for doc in self.docs if self._matches(doc, query)]

    def insert_one(self, doc: Dict[str, Any], **_kwargs):
        new_doc = dict(doc)
        if "_id" not in new_doc:
            new_doc["_id"] = ObjectId()
        self.docs.append(new_doc)
        return FakeInsertResult(new_doc["_id"])

    def update_one(self, query: Dict[str, Any], update: Dict[str, Any], **_kwargs):
        for doc in self.docs:
            if self._matches(doc, query):
                self._apply_update(doc, update)
                return FakeUpdateResult(1)
        return FakeUpdateResult(0)

    def update_many(self, query: Dict[str, Any], update: Dict[str, Any], **_kwargs):
        modified = 0
        for doc in self.docs:
            if self._matches(doc, query):
                self._apply_update(doc, update)
                modified += 1
        return FakeUpdateResult(modified)

    def delete_one(self, query: Dict[str, Any], **_kwargs):
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, query):
                del self.docs[idx]
                return FakeDeleteResult(1)
        return FakeDeleteResult(0)

    @staticmethod
    def _to_comparable(val: Any):
        if isinstance(val, Decimal128):
            return val.to_decimal()
        return val

    @classmethod
    def _normalize_dt(cls, val: Any):
        if not isinstance(val, datetime):
            return None
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc)
        return val.astimezone(timezone.utc)

    def _matches(self, doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
        for key, expected in query.items():
            if key == "$or":
                if not any(self._matches(doc, sub) for sub in expected):
                    return False
                continue

            val = doc.get(key)
            if isinstance(expected, dict):
                if "$gte" in expected and "$lt" not in expected:
                    cmp_val = self._to_comparable(val)
                    cmp_exp = self._to_comparable(expected["$gte"])
                    if cmp_val is None:
                        return False
                    if isinstance(cmp_val, datetime) or isinstance(cmp_exp, datetime):
                        if self._normalize_dt(cmp_val) < self._normalize_dt(cmp_exp):
                            return False
                    elif cmp_val < cmp_exp:
                        return False
                    continue

                if "$gte" in expected or "$lt" in expected:
                    val_dt = self._normalize_dt(val)
                    if val_dt is None:
                        return False
                    if "$gte" in expected and val_dt < self._normalize_dt(expected["$gte"]):
                        return False
                    if "$lt" in expected and val_dt >= self._normalize_dt(expected["$lt"]):
                        return False
                    continue

            if val != expected:
                return False
        return True

    @staticmethod
    def _apply_update(doc: Dict[str, Any], update: Dict[str, Any]):
        if "$set" in update:
            for k, v in update["$set"].items():
                doc[k] = v
        if "$inc" in update:
            for k, delta in update["$inc"].items():
                current = doc.get(k, Decimal128("0.00"))
                curr_dec = (
                    current.to_decimal()
                    if isinstance(current, Decimal128)
                    else Decimal(str(current))
                )
                delta_dec = (
                    delta.to_decimal()
                    if isinstance(delta, Decimal128)
                    else Decimal(str(delta))
                )
                doc[k] = Decimal128(str(curr_dec + delta_dec))

class FakeDb:
    def __init__(self):
        self._collections = {
            "users": FakeCollection(),
            "bank_accounts": FakeCollection(),
            "transactions": FakeCollection(),
        }

    def __getitem__(self, name: str):
        return self._collections[name]

class FakeTransaction:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

class FakeSession:
    def start_transaction(self):
        return FakeTransaction()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

class FakeMongoClient:
    def start_session(self):
        return FakeSession()

@pytest.fixture()
def api_env():
    fake_db = FakeDb()
    fake_client = FakeMongoClient()
    app.dependency_overrides[get_db] = lambda: fake_db
    app.dependency_overrides[get_mongo_client] = lambda: fake_client
    client = TestClient(app)
    try:
        yield client, fake_db
    finally:
        app.dependency_overrides.clear()

def _register_and_login(
    client: TestClient,
    *,
    full_name: str,
    phone: str,
    pin: str,
    account_type: str = "personal",
    display_name: str = "Primary Account",
    account_number: str = "990011001234",
    upi_id: str | None = None,
):
    reg_resp = client.post(
        "/users/register",
        json={
            "full_name": full_name,
            "phone": phone,
            "pin": pin,
            "confirm_pin": pin,
            "initial_account": {
                "display_name": display_name,
                "account_type": account_type,
                "account_number": account_number,
                "upi_id": upi_id or f"{phone}@swarpay",
            },
        },
    )
    assert reg_resp.status_code == 201, reg_resp.text

    login_resp = client.post("/users/login", json={"phone": phone, "pin": pin})
    assert login_resp.status_code == 200, login_resp.text
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    return reg_resp.json(), login_resp.json(), headers

def test_health_endpoints(api_env):
    client, _ = api_env
    root = client.get("/").json()
    health = client.get("/health").json()
    assert root["project"] == "Voice-First UPI Assistant for Illiterate and Low-Literacy Users"
    assert health["project"] == "Voice-First UPI Assistant for Illiterate and Low-Literacy Users"
    assert health["status"] == "Healthy"

def test_protected_endpoints_require_token(api_env):
    client, _ = api_env
    assert client.get("/users/me").status_code == 401
    assert client.get("/bank-accounts").status_code == 401
    assert client.post("/accounts/balance", json={"pin": "1234"}).status_code == 401
    assert client.get("/transactions/history").status_code == 401
    assert client.get("/business/summary/daily").status_code == 401

def test_registration_login_and_pin_security(api_env):
    client, fake_db = api_env

    mismatch = client.post(
        "/users/register",
        json={"full_name": "Vaishnavi", "phone": "9876543210", "pin": "1234", "confirm_pin": "5678"},
    )
    assert mismatch.status_code == 422

    reg_data, login_data, headers = _register_and_login(
        client,
        full_name="Vaishnavi",
        phone="9876543210",
        pin="1234",
        account_type="savings",
        upi_id="vaishnavi@swarpay",
    )
    assert reg_data["phone"] == "9876543210"
    assert reg_data["account_type"] == "savings"
    assert "email" not in reg_data
    assert login_data["token_type"] == "bearer"

    stored_user = fake_db["users"].find_one({"phone": "9876543210"})
    assert stored_user is not None
    assert "pin" not in stored_user
    assert "confirm_pin" not in stored_user
    assert stored_user["pin_hash"].startswith("$argon2")

    dup_resp = client.post(
        "/users/register",
        json={"full_name": "Another Name", "phone": "9876543210", "pin": "1234"},
    )
    assert dup_resp.status_code == 409

    bad_login = client.post(
        "/users/login", json={"phone": "9876543210", "pin": "9999"}
    )
    assert bad_login.status_code == 401

    me_resp = client.get("/users/me", headers=headers)
    assert me_resp.status_code == 200
    assert "balance" not in me_resp.json()["user"]
    assert "email" not in me_resp.json()["user"]

    assert (
        client.post("/users/verify-pin", json={"pin": "1234"}, headers=headers).json()["verified"]
        is True
    )
    assert (
        client.post("/users/verify-pin", json={"pin": "0000"}, headers=headers).json()["verified"]
        is False
    )

def test_multi_account_crud_and_ownership(api_env):
    client, _ = api_env

    _, _, headers_u1 = _register_and_login(
        client,
        full_name="Ramesh",
        phone="9876500001",
        pin="1234",
        account_type="savings",
        display_name="State Bank of India",
        account_number="111122223333",
        upi_id="ramesh@swarpay",
    )
    _, _, headers_u2 = _register_and_login(
        client,
        full_name="Sita",
        phone="9876500002",
        pin="5678",
        account_type="current",
        display_name="HDFC Bank",
        account_number="444455556666",
        upi_id="sita@swarpay",
    )

    add_biz = client.post(
        "/bank-accounts",
        json={
            "display_name": "ICICI Current",
            "bank_id": "icici",
            "bank_name": "ICICI Bank",
            "account_holder_name": "Ramesh Trade",
            "account_type": "current",
            "account_number": "777788889999",
            "upi_id": "kirana@swarpay",
        },
        headers=headers_u1,
    )
    assert add_biz.status_code == 201
    biz_acc = add_biz.json()
    assert biz_acc["account_type"] == "current"
    assert biz_acc["bank_id"] == "icici"
    assert biz_acc["bank_name"] == "ICICI Bank"
    assert biz_acc["account_holder_name"] == "Ramesh Trade"
    assert "balance" not in biz_acc
    assert biz_acc["masked_account_number"] == "•••• 9999"
    assert biz_acc["is_active"] is True

    accs = client.get("/bank-accounts", headers=headers_u1).json()["accounts"]
    assert len(accs) == 2
    personal_acc = next(a for a in accs if a["account_type"] == "savings")
    assert "balance" not in personal_acc

    sel = client.patch(f"/bank-accounts/{personal_acc['id']}/select", headers=headers_u1)
    assert sel.status_code == 200
    assert sel.json()["is_active"] is True

    assert client.patch(f"/bank-accounts/{biz_acc['id']}/select", headers=headers_u2).status_code == 403
    assert client.delete(f"/bank-accounts/{biz_acc['id']}", headers=headers_u2).status_code == 403

    del_resp = client.delete(f"/bank-accounts/{personal_acc['id']}", headers=headers_u1)
    assert del_resp.status_code == 200
    after_del = client.get("/bank-accounts", headers=headers_u1).json()
    assert len(after_del["accounts"]) == 1
    assert after_del["active_account_id"] == biz_acc["id"]

def test_balance_enquiry_pin_and_ownership(api_env):
    client, fake_db = api_env

    _, _, headers_u1 = _register_and_login(
        client,
        full_name="Lakshmi",
        phone="9876533333",
        pin="1234",
        account_type="personal",
        upi_id="lakshmi@swarpay",
    )
    _, _, headers_u2 = _register_and_login(
        client,
        full_name="Other",
        phone="9876544444",
        pin="5678",
        account_type="personal",
        upi_id="otheruser@swarpay",
    )

    acc_id = client.get("/bank-accounts", headers=headers_u1).json()["accounts"][0]["id"]
    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(acc_id)},
        {"$set": {"balance": Decimal128("4200.50")}},
    )

    ok = client.post(
        "/accounts/balance", json={"account_id": acc_id, "pin": "1234"}, headers=headers_u1
    )
    assert ok.status_code == 200
    assert ok.json()["balance"] == "4200.50"
    assert ok.json()["currency"] == "INR"

    assert (
        client.post(
            "/accounts/balance", json={"account_id": acc_id, "pin": "9999"}, headers=headers_u1
        ).status_code
        == 403
    )

    assert (
        client.post(
            "/accounts/balance", json={"account_id": acc_id, "pin": "5678"}, headers=headers_u2
        ).status_code
        == 403
    )

def test_transfers_lookup_idempotency_and_history(api_env):
    client, fake_db = api_env

    _, _, headers_sender = _register_and_login(
        client,
        full_name="Sender",
        phone="9876511111",
        pin="1234",
        account_type="personal",
        upi_id="sender@swarpay",
    )
    _, _, headers_receiver = _register_and_login(
        client,
        full_name="Receiver",
        phone="9876522222",
        pin="4321",
        account_type="business",
        display_name="Receiver Shop",
        upi_id="receiver@swarpay",
    )
    _, _, headers_third = _register_and_login(
        client,
        full_name="Third Party",
        phone="9876599999",
        pin="1111",
        account_type="personal",
        upi_id="third@swarpay",
    )

    sender_acc_id = client.get("/bank-accounts", headers=headers_sender).json()["accounts"][0]["id"]
    recv_acc_id = client.get("/bank-accounts", headers=headers_receiver).json()["accounts"][0]["id"]
    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(sender_acc_id)},
        {"$set": {"balance": Decimal128("5000.00")}},
    )

    assert (
        client.post(
            "/transactions/lookup", json={"phone": "9876522222"}, headers=headers_sender
        ).json()["found"]
        is True
    )
    assert (
        client.post(
            "/transactions/lookup", json={"upi_id": "receiver@swarpay"}, headers=headers_sender
        ).json()["full_name"]
        == "Receiver"
    )
    ext_lookup = client.post(
        "/transactions/lookup", json={"upi_id": "missing@ybl"}, headers=headers_sender
    )
    assert ext_lookup.status_code == 200
    assert ext_lookup.json()["found"] is False
    assert ext_lookup.json()["recipient_type"] == "external_upi"
    assert ext_lookup.json()["upi_id"] == "missing@ybl"
    assert (
        client.post(
            "/transactions/lookup", json={"phone": "9999988888"}, headers=headers_sender
        ).status_code
        == 404
    )

    assert (
        client.post(
            "/transactions/send",
            json={
                "receiver_phone": "9876522222",
                "account_id": sender_acc_id,
                "amount": "0.00",
                "idempotency_key": str(uuid.uuid4()),
                "pin": "1234",
            },
            headers=headers_sender,
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/transactions/send",
            json={
                "receiver_phone": "9999988888",
                "account_id": sender_acc_id,
                "amount": "100.00",
                "idempotency_key": str(uuid.uuid4()),
                "pin": "1234",
            },
            headers=headers_sender,
        ).status_code
        == 404
    )
    ext_idem = str(uuid.uuid4())
    ext_tx = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "friend@ybl",
            "receiver_name": "Friend PhonePe",
            "account_id": sender_acc_id,
            "amount": "100.00",
            "description": "External QR Demo",
            "idempotency_key": ext_idem,
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert ext_tx.status_code == 200
    ext_body = ext_tx.json()
    assert ext_body["status"] == "recorded"
    assert ext_body["is_external_upi"] is True
    assert ext_body["receiver_name"] == "Friend PhonePe"
    assert ext_body["receiver_upi_id"] == "friend@ybl"
    assert ext_body["sender_name"] == "Sender"
    assert ext_body["already_processed"] is False
    assert ext_body["message"] == "Transaction recorded in SwarPay ledger"
    assert "utr" not in ext_body

    ext_replay = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "friend@ybl",
            "receiver_name": "Friend PhonePe",
            "account_id": sender_acc_id,
            "amount": "100.00",
            "description": "External QR Demo",
            "idempotency_key": ext_idem,
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert ext_replay.status_code == 200
    assert ext_replay.json()["already_processed"] is True
    assert ext_replay.json()["transaction_id"] == ext_body["transaction_id"]
    assert ext_replay.json()["message"] == "This payment has already been processed."

    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": sender_acc_id, "pin": "1234"},
            headers=headers_sender,
        ).json()["balance"]
        == "4900.00"
    )
    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(sender_acc_id)},
        {"$set": {"balance": Decimal128("5000.00")}},
    )
    assert (
        client.post(
            "/transactions/send",
            json={
                "receiver_upi_id": "receiver@swarpay",
                "account_id": sender_acc_id,
                "amount": "9999.00",
                "idempotency_key": str(uuid.uuid4()),
                "pin": "1234",
            },
            headers=headers_sender,
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/transactions/send",
            json={
                "receiver_upi_id": "sender@swarpay",
                "account_id": sender_acc_id,
                "amount": "50.00",
                "idempotency_key": str(uuid.uuid4()),
                "pin": "1234",
            },
            headers=headers_sender,
        ).status_code
        == 400
    )

    idem_1 = str(uuid.uuid4())
    t1 = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "receiver@swarpay",
            "account_id": sender_acc_id,
            "amount": "1000.00",
            "description": "Groceries",
            "idempotency_key": idem_1,
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert t1.status_code == 200
    assert t1.json()["already_processed"] is False
    assert t1.json()["sender_name"] == "Sender"
    assert t1.json()["receiver_name"] == "Receiver"
    tx1_id = t1.json()["transaction_id"]

    replay = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "receiver@swarpay",
            "account_id": sender_acc_id,
            "amount": "1000.00",
            "description": "Groceries",
            "idempotency_key": idem_1,
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert replay.status_code == 200
    assert replay.json()["transaction_id"] == tx1_id
    assert replay.json()["already_processed"] is True

    conflict = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "receiver@swarpay",
            "account_id": sender_acc_id,
            "amount": "250.00",
            "description": "Groceries",
            "idempotency_key": idem_1,
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert conflict.status_code == 409

    t2 = client.post(
        "/transactions/send",
        json={
            "receiver_phone": "9876522222",
            "account_id": sender_acc_id,
            "amount": "500.00",
            "description": "Milk",
            "idempotency_key": str(uuid.uuid4()),
            "pin": "1234",
        },
        headers=headers_sender,
    )
    assert t2.status_code == 200

    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": sender_acc_id, "pin": "1234"},
            headers=headers_sender,
        ).json()["balance"]
        == "3500.00"
    )
    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": recv_acc_id, "pin": "4321"},
            headers=headers_receiver,
        ).json()["balance"]
        == "51500.00"
    )

    hist = client.get("/transactions/history", headers=headers_sender).json()
    assert hist["total"] == 3
    assert hist["transactions"][0]["amount"] == "500.00"
    assert hist["transactions"][0]["sender_name"] == "Sender"
    assert hist["transactions"][0]["receiver_name"] == "Receiver"
    assert hist["transactions"][0]["direction"] == "outgoing"
    assert hist["transactions"][1]["amount"] == "1000.00"
    assert hist["transactions"][2]["amount"] == "100.00"
    assert hist["transactions"][2]["status"] == "recorded"
    assert hist["transactions"][2]["receiver_name"] == "Friend PhonePe"
    assert hist["transactions"][2]["receiver_upi_id"] == "friend@ybl"
    assert "sender_email" not in hist["transactions"][0]
    assert "receiver_email" not in hist["transactions"][0]

    recv_hist = client.get(
        f"/transactions/history?account_id={recv_acc_id}", headers=headers_receiver
    ).json()
    assert recv_hist["transactions"][0]["direction"] == "incoming"
    assert recv_hist["transactions"][0]["sender_name"] == "Sender"
    assert recv_hist["transactions"][0]["receiver_name"] == "Receiver"

    assert client.get(f"/transactions/{tx1_id}", headers=headers_receiver).status_code == 200
    assert client.get(f"/transactions/{tx1_id}", headers=headers_third).status_code == 404

def test_send_money_mandatory_pin_security(api_env):
    client, fake_db = api_env

    _, _, headers_sender = _register_and_login(
        client,
        full_name="Pin Sender",
        phone="9876544441",
        pin="1234",
        account_type="personal",
        upi_id="pinsender@swarpay",
    )
    _, _, headers_sender_6 = _register_and_login(
        client,
        full_name="Pin Six User",
        phone="9876544442",
        pin="654321",
        account_type="personal",
        upi_id="pinsix@swarpay",
    )
    _, _, headers_receiver = _register_and_login(
        client,
        full_name="Pin Receiver",
        phone="9876544443",
        pin="4321",
        account_type="personal",
        upi_id="pinreceiver@swarpay",
    )

    sender_acc_id = client.get("/bank-accounts", headers=headers_sender).json()["accounts"][0]["id"]
    sender6_acc_id = client.get("/bank-accounts", headers=headers_sender_6).json()["accounts"][0]["id"]
    recv_acc_id = client.get("/bank-accounts", headers=headers_receiver).json()["accounts"][0]["id"]

    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(sender_acc_id)},
        {"$set": {"balance": Decimal128("5000.00")}},
    )
    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(sender6_acc_id)},
        {"$set": {"balance": Decimal128("2000.00")}},
    )

    base_payload = {
        "receiver_upi_id": "pinreceiver@swarpay",
        "account_id": sender_acc_id,
        "amount": "150.00",
        "description": "PIN Check",
    }

    missing_pin_resp = client.post(
        "/transactions/send",
        json={**base_payload, "idempotency_key": str(uuid.uuid4())},
        headers=headers_sender,
    )
    assert missing_pin_resp.status_code == 422

    null_pin_resp = client.post(
        "/transactions/send",
        json={**base_payload, "idempotency_key": str(uuid.uuid4()), "pin": None},
        headers=headers_sender,
    )
    assert null_pin_resp.status_code == 422

    for bad_pin in ["", "    ", "123", "12345", "1234567", "12ab", "12#4", "12 4", " 1234 "]:
        bad_resp = client.post(
            "/transactions/send",
            json={**base_payload, "idempotency_key": str(uuid.uuid4()), "pin": bad_pin},
            headers=headers_sender,
        )
        assert bad_resp.status_code == 422

    wrong_pin_resp = client.post(
        "/transactions/send",
        json={**base_payload, "idempotency_key": str(uuid.uuid4()), "pin": "9999"},
        headers=headers_sender,
    )
    assert wrong_pin_resp.status_code == 403
    assert "9999" not in wrong_pin_resp.text

    sender_acc_after_fail = fake_db["bank_accounts"].find_one({"_id": ObjectId(sender_acc_id)})
    recv_acc_after_fail = fake_db["bank_accounts"].find_one({"_id": ObjectId(recv_acc_id)})
    assert str(sender_acc_after_fail["balance"]) == "5000.00"
    assert str(recv_acc_after_fail["balance"]) == "25000.00"
    assert len(fake_db["transactions"].docs) == 0

    sender_user = fake_db["users"].find_one({"phone": "9876544441"})
    saved_pin_hash = sender_user["pin_hash"]
    fake_db["users"].update_one(
        {"_id": sender_user["_id"]},
        {"$set": {"pin_hash": None, "password_hash": saved_pin_hash}},
    )
    no_fallback_resp = client.post(
        "/transactions/send",
        json={**base_payload, "idempotency_key": str(uuid.uuid4()), "pin": "1234"},
        headers=headers_sender,
    )
    assert no_fallback_resp.status_code == 403
    assert len(fake_db["transactions"].docs) == 0

    fake_db["users"].update_one(
        {"_id": sender_user["_id"]},
        {"$set": {"pin_hash": saved_pin_hash}},
    )

    ok_4 = client.post(
        "/transactions/send",
        json={**base_payload, "idempotency_key": str(uuid.uuid4()), "pin": "1234"},
        headers=headers_sender,
    )
    assert ok_4.status_code == 200
    assert ok_4.json()["status"] == "completed"

    ok_6 = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "pinreceiver@swarpay",
            "account_id": sender6_acc_id,
            "amount": "250.00",
            "description": "Six digit PIN",
            "idempotency_key": str(uuid.uuid4()),
            "pin": "654321",
        },
        headers=headers_sender_6,
    )
    assert ok_6.status_code == 200
    assert ok_6.json()["status"] == "completed"

    assert len(fake_db["transactions"].docs) == 2
    for tx_doc in fake_db["transactions"].docs:
        assert "pin" not in tx_doc
        assert "pin_hash" not in tx_doc
        serialized = str(tx_doc)
        assert "1234" not in serialized
        assert "654321" not in serialized

    assert str(fake_db["bank_accounts"].find_one({"_id": ObjectId(sender_acc_id)})["balance"]) == "4850.00"
    assert str(fake_db["bank_accounts"].find_one({"_id": ObjectId(sender6_acc_id)})["balance"]) == "1750.00"
    assert str(fake_db["bank_accounts"].find_one({"_id": ObjectId(recv_acc_id)})["balance"]) == "25400.00"
    assert client.get("/transactions/bad_id", headers=headers_sender).status_code == 400

def test_qr_own_match_and_business_summary(api_env):
    client, fake_db = api_env

    _, _, headers_owner = _register_and_login(
        client,
        full_name="Owner",
        phone="9876555555",
        pin="1234",
        account_type="savings",
        display_name="Owner Savings",
        upi_id="owner.personal@axl",
    )
    _, _, headers_customer = _register_and_login(
        client,
        full_name="Customer",
        phone="9876566666",
        pin="4321",
        account_type="savings",
        upi_id="customer@ybl",
    )

    biz_acc = client.post(
        "/bank-accounts",
        json={
            "display_name": "Owner Medical Store",
            "account_type": "current",
            "account_number": "888877776666",
            "upi_id": "medical@swarpay",
        },
        headers=headers_owner,
    ).json()
    biz_acc_id = biz_acc["id"]
    accs_owner = client.get("/bank-accounts", headers=headers_owner).json()["accounts"]
    personal_acc_id = next(a["id"] for a in accs_owner if a["account_type"] == "savings")

    m_personal = client.get(
        "/business/qr/own-account-match?upi_id=owner.personal@axl", headers=headers_owner
    )
    assert m_personal.status_code == 200
    assert m_personal.json()["matched"] is True
    assert m_personal.json()["account_type"] == "savings"

    m_biz = client.get(
        "/business/qr/own-account-match?upi_id=medical@swarpay", headers=headers_owner
    )
    assert m_biz.status_code == 200
    assert m_biz.json()["matched"] is True
    assert m_biz.json()["account_type"] == "current"

    m_foreign = client.get(
        "/business/qr/own-account-match?upi_id=customer@ybl", headers=headers_owner
    )
    assert m_foreign.status_code == 200
    assert m_foreign.json()["matched"] is False

    assert (
        client.get(
            f"/business/summary/daily?account_id={personal_acc_id}", headers=headers_owner
        ).status_code
        == 403
    )

    ist = timezone(timedelta(hours=5, minutes=30))
    now_ist_date = datetime(2026, 12, 12, tzinfo=ist).date().isoformat()
    fake_db["transactions"].insert_one(
        {
            "sender_account_id": ObjectId(),
            "receiver_account_id": ObjectId(biz_acc_id),
            "amount": Decimal128("3000.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Counter Sales",
            "created_at": datetime(2026, 12, 12, 6, 0, tzinfo=timezone.utc),
        }
    )
    fake_db["transactions"].insert_one(
        {
            "sender_account_id": ObjectId(biz_acc_id),
            "receiver_account_id": ObjectId(),
            "amount": Decimal128("800.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Supplies",
            "created_at": datetime(2026, 12, 12, 9, 0, tzinfo=timezone.utc),
        }
    )
    fake_db["transactions"].insert_one(
        {
            "sender_account_id": ObjectId(),
            "receiver_account_id": ObjectId(biz_acc_id),
            "amount": Decimal128("5000.00"),
            "transaction_type": "transfer",
            "status": "failed",
            "description": "Failed Payment",
            "created_at": datetime(2026, 12, 12, 10, 0, tzinfo=timezone.utc),
        }
    )
    fake_db["transactions"].insert_one(
        {
            "sender_account_id": ObjectId(),
            "receiver_account_id": ObjectId(biz_acc_id),
            "amount": Decimal128("900.00"),
            "transaction_type": "transfer",
            "status": "completed",
            "description": "Next IST Day",
            "created_at": datetime(2026, 12, 12, 18, 31, tzinfo=timezone.utc),
        }
    )

    daily = client.get(
        f"/business/summary/daily?account_id={biz_acc_id}&date={now_ist_date}",
        headers=headers_owner,
    )
    assert daily.status_code == 200
    body = daily.json()
    assert body["total_income"] == "3000.00"
    assert body["total_expenses"] == "800.00"
    assert body["net_balance"] == "2200.00"
    assert body["transaction_count"] == 2
    assert len(body["recent_transactions"]) == 3

    assert (
        client.get(
            f"/business/summary/daily?account_id={biz_acc_id}&date={now_ist_date}",
            headers=headers_customer,
        ).status_code
        == 403
    )

    legacy_compat = client.get(
        f"/transactions/business/summary?period=all_time&account_id={biz_acc_id}",
        headers=headers_owner,
    )
    assert legacy_compat.status_code == 200
    assert legacy_compat.json()["total_income"] == "3900.00"
    assert legacy_compat.json()["total_expenses"] == "800.00"

def test_end_to_end_integrated_flow_with_voice_route(api_env):
    client, fake_db = api_env

    _, _, merch_headers = _register_and_login(
        client,
        full_name="SwarPay Merchant",
        phone="9876577777",
        pin="2468",
        account_type="business",
        display_name="SwarPay Kirana",
        upi_id="merch@swarpay",
    )
    _, _, cust_headers = _register_and_login(
        client,
        full_name="SwarPay Customer",
        phone="9876588888",
        pin="1357",
        account_type="personal",
        display_name="Personal Wallet",
        upi_id="cust@swarpay",
    )

    cust_accounts = client.get("/bank-accounts", headers=cust_headers).json()["accounts"]
    merch_accounts = client.get("/bank-accounts", headers=merch_headers).json()["accounts"]
    cust_acc_id = cust_accounts[0]["id"]
    merch_acc_id = merch_accounts[0]["id"]

    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(cust_acc_id)},
        {"$set": {"balance": Decimal128("2000.00")}},
    )

    qr_check = client.get(
        "/business/qr/own-account-match?upi_id=merch@swarpay",
        headers=cust_headers,
    )
    assert qr_check.status_code == 200
    assert qr_check.json()["matched"] is False

    lookup = client.post(
        "/transactions/lookup",
        json={"upi_id": "merch@swarpay"},
        headers=cust_headers,
    )
    assert lookup.status_code == 200
    assert lookup.json()["full_name"] == "SwarPay Merchant"

    assert (
        client.post(
            "/users/verify-pin", json={"pin": "1357"}, headers=cust_headers
        ).json()["verified"]
        is True
    )
    pay = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "merch@swarpay",
            "account_id": cust_acc_id,
            "amount": "450.00",
            "description": "Vegetables",
            "idempotency_key": str(uuid.uuid4()),
            "pin": "1357",
        },
        headers=cust_headers,
    )
    assert pay.status_code == 200
    assert pay.json()["status"] == "completed"

    cust_bal = client.post(
        "/accounts/balance",
        json={"account_id": cust_acc_id, "pin": "1357"},
        headers=cust_headers,
    )
    assert cust_bal.json()["balance"] == "1550.00"

    biz_daily = client.get(
        f"/business/summary/daily?account_id={merch_acc_id}",
        headers=merch_headers,
    )
    assert biz_daily.status_code == 200
    assert biz_daily.json()["total_income"] == "450.00"
    assert biz_daily.json()["transaction_count"] == 1

    v_status = client.get("/voice/status")
    assert v_status.status_code == 200
    assert v_status.json()["requires_auth"] is True

    v_asr_unauth = client.post(
        "/voice/asr",
        json={"audio_base64": "QUFBQUFBQUFBQUFBQUFBQQ==", "language": "te", "audio_format": "m4a"},
    )
    assert v_asr_unauth.status_code == 401

    for env_key in (
        "BHASHINI_USER_ID",
        "BHASHINI_API_KEY",
        "BHASHINI_ULCA_API_KEY",
        "BHASHINI_INFERENCE_API_KEY",
        "BHASHINI_PIPELINE_ID",
    ):
        os.environ.pop(env_key, None)

    import base64
    sample_audio_b64 = base64.b64encode(b"A" * 128).decode("ascii")
    v_asr_auth = client.post(
        "/voice/asr",
        json={"audio_base64": sample_audio_b64, "language": "te", "audio_format": "m4a"},
        headers=cust_headers,
    )
    assert v_asr_auth.status_code == 503

def test_opening_balances_and_persistence(api_env):
    client, fake_db = api_env
    from backend.app.init_dev_balances import initialize_zero_balance_accounts

    _, _, headers = _register_and_login(
        client,
        full_name="Bal User",
        phone="9876591111",
        pin="1234",
        account_type="savings",
        display_name="SBI Savings",
        upi_id="balu@swarpay",
    )
    add_cur = client.post(
        "/bank-accounts",
        json={
            "bank_id": "hdfc",
            "bank_name": "HDFC Bank",
            "account_holder_name": "Bal User Enterprises",
            "account_type": "current",
            "account_number": "555566667777",
            "upi_id": "balucurrent@swarpay",
        },
        headers=headers,
    )
    assert add_cur.status_code == 201
    assert "balance" not in add_cur.json()

    accs = client.get("/bank-accounts", headers=headers).json()["accounts"]
    sav_acc = next(a for a in accs if a["account_type"] == "savings")
    cur_acc = next(a for a in accs if a["account_type"] == "current")
    assert "balance" not in sav_acc
    assert "balance" not in cur_acc
    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": sav_acc["id"], "pin": "1234"},
            headers=headers,
        ).json()["balance"]
        == "25000.00"
    )
    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": cur_acc["id"], "pin": "1234"},
            headers=headers,
        ).json()["balance"]
        == "50000.00"
    )

    fake_db["bank_accounts"].update_one(
        {"_id": ObjectId(sav_acc["id"])},
        {"$set": {"balance": Decimal128("12345.67")}},
    )
    relogin = client.post("/users/login", json={"phone": "9876591111", "pin": "1234"})
    assert relogin.status_code == 200
    client.patch(f"/bank-accounts/{sav_acc['id']}/select", headers=headers)
    bal_after = client.post(
        "/accounts/balance",
        json={"account_id": sav_acc["id"], "pin": "1234"},
        headers=headers,
    ).json()
    assert bal_after["balance"] == "12345.67"

    fake_db["bank_accounts"].insert_one(
        {
            "_id": ObjectId(),
            "user_id": ObjectId(),
            "display_name": "Legacy Zero",
            "account_type": "business",
            "balance": Decimal128("0.00"),
            "is_active": False,
        }
    )
    updated = initialize_zero_balance_accounts(fake_db)
    assert updated == 1
    assert (
        client.post(
            "/accounts/balance",
            json={"account_id": sav_acc["id"], "pin": "1234"},
            headers=headers,
        ).json()["balance"]
        == "12345.67"
    )
    legacy_doc = fake_db["bank_accounts"].find_one({"display_name": "Legacy Zero"})
    assert legacy_doc["account_type"] == "current"
    assert str(legacy_doc["balance"]) == "50000.00"

def test_biometric_enrollment_login_and_payment_authorization(api_env):
    client, fake_db = api_env

    _, _, sender_headers = _register_and_login(
        client,
        full_name="Bio Sender",
        phone="9876592221",
        pin="2468",
        account_type="savings",
        upi_id="biosender@swarpay",
    )
    _, _, recv_headers = _register_and_login(
        client,
        full_name="Bio Receiver",
        phone="9876592222",
        pin="1357",
        account_type="savings",
        upi_id="bioreceiver@swarpay",
    )

    bad_enroll = client.post(
        "/users/biometric/enroll",
        json={"pin": "9999"},
        headers=sender_headers,
    )
    assert bad_enroll.status_code == 403

    enroll = client.post(
        "/users/biometric/enroll",
        json={"pin": "2468"},
        headers=sender_headers,
    )
    assert enroll.status_code == 200
    bio_token = enroll.json()["biometric_token"]
    assert len(bio_token) >= 16

    stored_bio_user = fake_db["users"].find_one({"phone": "9876592221"})
    assert stored_bio_user["biometric_enabled"] is True
    assert bio_token not in str(stored_bio_user)

    bad_bio_login = client.post(
        "/users/biometric-login",
        json={"phone": "9876592221", "biometric_token": "invalid_token_value_12345"},
    )
    assert bad_bio_login.status_code == 401

    good_bio_login = client.post(
        "/users/biometric-login",
        json={"phone": "9876592221", "biometric_token": bio_token},
    )
    assert good_bio_login.status_code == 200
    bio_jwt = good_bio_login.json()["access_token"]
    bio_headers = {"Authorization": f"Bearer {bio_jwt}"}

    bad_pay = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "bioreceiver@swarpay",
            "amount": "500.00",
            "description": "Bio Pay Fail",
            "idempotency_key": str(uuid.uuid4()),
            "auth_method": "biometric",
            "biometric_token": "wrong_biometric_secret_token",
        },
        headers=bio_headers,
    )
    assert bad_pay.status_code == 403

    good_pay = client.post(
        "/transactions/send",
        json={
            "receiver_upi_id": "bioreceiver@swarpay",
            "amount": "500.00",
            "description": "Bio Pay OK",
            "idempotency_key": str(uuid.uuid4()),
            "auth_method": "biometric",
            "biometric_token": bio_token,
        },
        headers=bio_headers,
    )
    assert good_pay.status_code == 200
    assert good_pay.json()["status"] == "completed"

    bad_bio_bal = client.post(
        "/accounts/balance",
        json={"auth_method": "biometric", "biometric_token": "wrong_biometric_secret_token"},
        headers=bio_headers,
    )
    assert bad_bio_bal.status_code == 403

    good_bio_bal = client.post(
        "/accounts/balance",
        json={"auth_method": "biometric", "biometric_token": bio_token},
        headers=bio_headers,
    )
    assert good_bio_bal.status_code == 200
    assert good_bio_bal.json()["balance"] == "24500.00"

    recv_bal = client.post(
        "/accounts/balance",
        json={"pin": "1357"},
        headers=recv_headers,
    ).json()["balance"]
    assert recv_bal == "25500.00"

    disable = client.post("/users/biometric/disable", headers=bio_headers)
    assert disable.status_code == 200
    assert disable.json()["enabled"] is False
    assert (
        client.post(
            "/users/biometric-login",
            json={"phone": "9876592221", "biometric_token": bio_token},
        ).status_code
        == 401
    )


