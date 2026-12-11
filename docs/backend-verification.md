# SwarPay Backend Verification Report

**Branch Inspected:** `origin/feature/backend-setup` (commit `1468fcc58e5a768d76df259d1a69edc2cdc6df9c`)  
**Inspection Method:** Static code review of all files under `backend/`, `requirements.txt`, and `migrate_balances.py`.  
**Runtime Testing Status:** **Blocked** — `.env` is not present in the repository, `MONGODB_URL` and `JWT_SECRET_KEY` environment variables are not configured, MongoDB Atlas credentials are unavailable, and several packages in `requirements.txt` (`pymongo`, `PyJWT`, `pwdlib`, `python-dotenv`, `email-validator`) are not installed in the local Python 3.12 environment.

---

## 1. Feature Verification Summary

Status definitions:
- **Completed:** Implemented and verified.
- **Partial:** Some implementation exists, but required functionality is missing or not verified.
- **Missing:** No implementation found.
- **Blocked:** Cannot verify because required credentials or environment are unavailable.

| Feature | Status | File/Endpoint | Remarks |
|---|---|---|---|
| Registration | Partial | `backend/app/routes/user_routes.py` (`POST /users/register`) | Implemented in code, but uses `email` + `password` (min 8 chars) instead of agreed `mobile number` + `PIN`. Case-sensitive duplicate check (`user.email` vs `.lower()`), no unique index on `users.email` or `users.phone`, and runtime testing is blocked. |
| Login | Partial | `backend/app/routes/user_routes.py` (`POST /users/login`) | Implemented in code, but requires `email`, `password`, and `account_type` instead of agreed `mobile number` + `PIN`. Runtime testing is blocked. |
| PIN verification | Missing | `backend/app/security.py` | Only Argon2 password hashing (`hash_password`, `verify_password`) for 8–128 char passwords exists. No UPI PIN field, PIN hashing, or PIN verification endpoint exists. |
| JWT authentication | Blocked | `backend/app/auth.py` | `PyJWT` (`HS256`, 30-min expiry) and `HTTPBearer` (`get_current_user`) are implemented and wired to protected routes, but runtime testing is blocked without `JWT_SECRET_KEY` and MongoDB. Missing header returns `403` (FastAPI `HTTPBearer` default) instead of `401`. |
| Bank accounts | Missing | — | No routes, schemas, models, or MongoDB collection exist for adding, listing, or managing bank accounts with explicit Personal/Business selection. |
| Balance enquiry | Missing | — | No dedicated balance enquiry endpoint exists. `GET /users/me` includes `balance`, but fails to serialize `Decimal128`. `GET /transactions/business/summary` exposes `current_balance` for business accounts only. |
| Send money | Partial | `backend/app/routes/transaction_routes.py` (`POST /transactions/send`) | Implemented with MongoDB ACID session, atomic `$gte` balance check, and `idempotency_key`. However, it identifies recipients only by `receiver_email` (not phone/UPI/QR), has no balance top-up path (users start at `0.00`), and runtime testing is blocked. |
| Transaction history | Partial | `backend/app/routes/transaction_routes.py` (`GET /transactions/history`, `GET /transactions/{transaction_id}`) | Implemented with pagination (`skip`, `limit`), descending `created_at` sort, and `Decimal128` string conversion. Lacks phone/name/direction fields; runtime testing is blocked. |
| Business summary | Partial | `backend/app/routes/transaction_routes.py` (`GET /transactions/business/summary`) | Restricted to `account_type == "business"`. Computes **all-time** totals (`total_income`, `total_expenses`) instead of **today's** daily income and expenses. Runtime testing is blocked. |
| QR payment support | Missing | — | No QR payload parsing, merchant/recipient resolution endpoint, or phone/UPI ID transfer support in `TransactionCreate`. |

---

## 2. Detailed Checklist (Part 2A & Part 2B)

### Part 2A – Backend Features Check

1. **MongoDB Atlas connection (`backend/app/database.py`, `backend/app/main.py`):**
   - **Status:** Blocked (Runtime) / Partial (Code).
   - Reads `MONGODB_URL` and `DATABASE_NAME` (default `swarpay_db`) via `python-dotenv`. Raises `ValueError` at import time if `MONGODB_URL` is missing.
   - `GET /database-health` calls `test_connection()` (`client.admin.command("ping")`).
   - **Bug:** `transactions_collection.create_index(...)` runs at module import time (lines 30–37). If MongoDB is unreachable on startup, the FastAPI app crashes before serving `/health` or `/database-health`.
2. **User registration (`POST /users/register`):**
   - **Status:** Partial. Stores `full_name`, `email` (lowercased), `phone`, `password_hash`, `account_type` (`"personal"` | `"business"`), and `balance: Decimal128("0.00")`.
3. **Duplicate user prevention (`backend/app/routes/user_routes.py`, `backend/app/database.py`):**
   - **Status:** Partial.
   - Line 29 checks `db.users.find_one({"email": user.email})` without `.lower()`, whereas line 41 stores `str(user.email).lower()`. Mixed-case emails bypass the pre-check.
   - Line 50 catches `DuplicateKeyError`, **but no unique index is created on `users_collection`** (`email` or `phone`) in `database.py`. Duplicate `phone` numbers are never checked.
4. **User login (`POST /users/login`):**
   - **Status:** Partial. Authenticates via `email` + `password` + `account_type`.
5. **Secure PIN/password hashing (`backend/app/security.py`):**
   - **Status:** Partial. Uses `pwdlib.PasswordHash.recommended()` (Argon2) for `password` (`min_length=8`), not a 4/6-digit UPI PIN.
6. **JWT token generation (`backend/app/auth.py`):**
   - **Status:** Blocked (Runtime). `create_access_token(user_id)` signs HS256 JWT with `sub` and 30-minute `exp`. Raises `RuntimeError` at import time if `JWT_SECRET_KEY` is missing.
7. **JWT authentication for protected routes (`backend/app/auth.py`):**
   - **Status:** Blocked (Runtime). `get_current_user` decodes JWT, validates `ObjectId(user_id)`, and loads the user from `users_collection`.
8. **User profile retrieval (`GET /users/me`):**
   - **Status:** Partial (Critical Bug). Protected by `get_current_user`, but returns raw `current_user.get("balance", 0.0)`, which is a `bson.decimal128.Decimal128` object and cannot be JSON-serialized by FastAPI (`500 Internal Server Error`).
9. **Add bank account:** **Status:** Missing.
10. **View/manage bank accounts:** **Status:** Missing.
11. **Explicit Personal/Business account selection:**
    - **Status:** Partial. Currently modeled on the user account (`UserRegister.account_type` and `UserLogin.account_type`) rather than per bank account.
12. **Balance enquiry:** **Status:** Missing.
13. **Simulated send-money transaction (`POST /transactions/send`):**
    - **Status:** Partial. Uses MongoDB multi-document transaction (`client.start_session()`, `session.start_transaction()`) and idempotency key. Requires replica set/Atlas deployment.
14. **Insufficient balance validation (`POST /transactions/send`):**
    - **Status:** Partial (Code looks correct, runtime blocked). Atomic query `{"_id": sender_id, "balance": {"$gte": amount}}` with `$inc` prevents negative balance and race conditions.
15. **Transaction history (`GET /transactions/history`, `GET /transactions/{transaction_id}`):**
    - **Status:** Partial (Runtime blocked). Pagination (`skip`, `limit`) and participant-scoped detail lookup exist.
16. **Business income and expense summary (`GET /transactions/business/summary`):**
    - **Status:** Partial. Restricted to `account_type == "business"` (`403` for personal accounts).
17. **Daily business summary:**
    - **Status:** Missing. `GET /transactions/business/summary` sums all historical `completed` transactions with no date filter (`created_at` today).
18. **QR payment recipient identification support:**
    - **Status:** Missing. `TransactionCreate` only accepts `receiver_email: EmailStr`.
19. **Proper error handling:**
    - **Status:** Partial. Endpoints raise `HTTPException` (`400`, `401`, `403`, `404`, `409`, `500`), but `GET /users/me` has a `Decimal128` serialization bug, `database.py` lacks startup error handling, and `main.py` lacks `CORSMiddleware` for web clients.
20. **Safe JSON serialization of MongoDB Decimal128 values:**
    - **Status:** Partial. Handled via `str(...to_decimal())` in `transaction_routes.py`, but **missing** in `user_routes.py` (`GET /users/me`).

### Part 2B – Previously Identified Issues Re-Check

| Previous Issue | Current Code Status |
|---|---|
| Email + password instead of mobile number + PIN | **Unfixed.** `UserRegister` and `UserLogin` still use `email` + `password` (+ `account_type` on login). |
| No dedicated bank account APIs | **Unfixed.** No bank account routes or models exist. |
| No dedicated balance enquiry API | **Unfixed.** No balance enquiry endpoint exists. |
| Business summary calculates all-time totals instead of today's | **Unfixed.** `GET /transactions/business/summary` has no date filter. |
| Transfer API uses email instead of QR recipient identifier | **Unfixed.** `TransactionCreate` requires `receiver_email: EmailStr`. |
| Decimal128 JSON-safe conversion | **Partially fixed.** Fixed in `transaction_routes.py`, **still broken** in `user_routes.py` (`GET /users/me`). |
| Unique indexes on user identifiers | **Unfixed.** Indexes exist only on `transactions_collection` (`sender_id`, `receiver_id`, `created_at`, `(sender_id, idempotency_key)`), NOT on `users_collection`. |
| MongoDB transactions support | **Code uses `session.start_transaction()`.** Requires MongoDB Atlas / replica set (fails on standalone `mongod`). |
| Error handling & HTTP status codes | **Partially handled.** Standard `HTTPException` codes used, but no global handler, `HTTPBearer` returns 403 on missing header, and no CORS middleware for Expo Web. |

---

## 3. Discovered Backend Endpoints Reference

### Health & Root (`backend/app/main.py`)

- **`GET /`** (Auth: None)
  - Response `200`: `{ "message": "Welcome to SwarPay Backend!", "status": "Running" }`
- **`GET /health`** (Auth: None)
  - Response `200`: `{ "project": "SwarPay", "backend": "FastAPI", "status": "Healthy" }`
- **`GET /database-health`** (Auth: None)
  - Response `200`: `{ "database": "MongoDB Atlas", "status": "Connected" | "Disconnected" }`

### Users (`backend/app/routes/user_routes.py`, prefix `/users`)

- **`POST /users/register`** (Auth: None)
  - Request JSON (`UserRegister`):
    - `full_name`: `string` (3–50 chars, required)
    - `email`: `EmailStr` (required)
    - `phone`: `string` (10–15 chars, required)
    - `password`: `string` (8–128 chars, required)
    - `account_type`: `"personal" | "business"` (optional, default `"personal"`)
  - Response `201` (`UserResponse`):
    - `{ "id": string, "full_name": string, "email": string, "phone": string, "message": "User registered successfully" }`
  - Errors: `409` (`"Email already registered"`), `422` (Pydantic validation error)

- **`POST /users/login`** (Auth: None)
  - Request JSON (`UserLogin`):
    - `email`: `EmailStr` (required)
    - `password`: `string` (required)
    - `account_type`: `"personal" | "business"` (required)
  - Response `200`:
    - `{ "message": "Login successful", "access_token": string, "token_type": "bearer", "account_type": "personal" | "business", "full_name": string }`
  - Errors: `401` (`"Invalid email or password"` or `"Incorrect account type"`), `422`

- **`GET /users/me`** (Auth: `Authorization: Bearer <token>`)
  - Response `200` (intended):
    - `{ "message": "Authenticated user profile", "user": { "id": string, "full_name": string, "email": string, "phone": string, "account_type": string, "balance": Decimal128_BUG } }`
  - Errors: `401`, `403` (missing `Authorization` header), `500` (fails to JSON-serialize `Decimal128` `balance`)

### Transactions (`backend/app/routes/transaction_routes.py`, prefix `/transactions`)

- **`POST /transactions/send`** (Auth: `Authorization: Bearer <token>`)
  - Request JSON (`TransactionCreate`):
    - `receiver_email`: `EmailStr` (required)
    - `amount`: `Decimal` (`> 0`, `max_digits=12`, `decimal_places=2`, required)
    - `description`: `string | null` (optional, default `"Payment"`)
    - `idempotency_key`: `UUID` (required)
  - Response `200`:
    - `{ "message": "Money transferred successfully" | "This transaction was already processed", "transaction_id": string, "amount": string, "receiver_email": string, "status": "completed" }`
  - Errors: `400` (`"Cannot transfer money to yourself"`, `"Insufficient balance"`, `"Receiver balance update failed"`), `401`, `403`, `404` (`"Receiver not found"`), `409` (idempotency conflict / duplicate key), `500`

- **`GET /transactions/history`** (Auth: `Authorization: Bearer <token>`)
  - Query params: `skip` (`int`, default `0`, `>= 0`), `limit` (`int`, default `20`, `1..100`)
  - Response `200`:
    - `{ "total": int, "skip": int, "limit": int, "transactions": [{ "transaction_id": string, "transaction_type": string, "amount": string, "sender_email": string, "receiver_email": string, "description": string | null, "status": string, "created_at": string }] }`
  - Errors: `400`, `401`, `403`

- **`GET /transactions/business/summary`** (Auth: `Authorization: Bearer <token>`, `account_type == "business"`)
  - Response `200`:
    - `{ "business_name": string, "total_income": string, "total_expenses": string, "income_transactions": int, "expense_transactions": int, "current_balance": string }`
  - Errors: `401`, `403` (`"Only business accounts can access this summary"` or missing token)

- **`GET /transactions/{transaction_id}`** (Auth: `Authorization: Bearer <token>`)
  - Path param: `transaction_id` (MongoDB `ObjectId` string)
  - Response `200`:
    - `{ "transaction_id": string, "transaction_type": string, "amount": string, "sender_email": string, "receiver_email": string, "description": string | null, "status": string, "created_at": string }`
  - Errors: `400` (`"Invalid transaction ID"`), `401`, `403`, `404` (`"Transaction not found"`)

---

## 4. Issues Member 2 Must Fix

1. **Align Authentication to Mobile Number + PIN:** Update `UserRegister`, `UserLogin`, and `security.py` to support `phone` + 4/6-digit `pin` (hashed with Argon2), and remove mandatory `account_type` from user login.
2. **Fix `Decimal128` Serialization in `GET /users/me`:** Convert `current_user.get("balance")` with `str(balance.to_decimal())` before returning JSON.
3. **Add Unique Indexes & Fix Duplicate User Check:** Create unique indexes on `users_collection` (`phone` and `email`), lowercase `user.email` before `find_one`, and check duplicate `phone`.
4. **Implement Bank Account APIs:** Add endpoints to add, list, and select bank accounts with explicit `personal` / `business` account type.
5. **Implement Balance Enquiry & PIN Verification APIs:** Add a dedicated balance check endpoint and PIN verification for sensitive actions.
6. **Add Daily Filter to Business Summary:** Update `GET /transactions/business/summary` (or add a daily summary endpoint) to filter by today's UTC/IST date range rather than returning only all-time totals.
7. **Support Phone / UPI ID / QR Recipient Lookup in Transfers:** Update `POST /transactions/send` (and add a recipient lookup endpoint) so Member 4's QR flow can resolve recipients by UPI ID, merchant ID, or phone number instead of email only.
8. **Add `CORSMiddleware` & Safe Startup Index Creation:** Configure `CORSMiddleware` in `main.py` and move `create_index` calls out of top-level `database.py` import into a lifespan/startup hook.
9. **Provide Account Top-Up / Initial Demo Balance Mechanism:** Since simulated UPI accounts start at `0.00`, provide a simulated add-money / initial-deposit endpoint (or bank account linking with initial simulated balance) for demo and testing.
