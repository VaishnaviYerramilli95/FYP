# Backend API Contract – Voice-First UPI Assistant for Illiterate and Low-Literacy Users

**Branch:** `feature/backend-setup`  
**Stack:** Python, FastAPI, MongoDB Atlas (`pymongo`), PyJWT (`HS256`), Argon2 (`pwdlib`)

> All transactions are simulated within MongoDB (`bank_accounts` & `transactions`). No real NPCI or banking network is connected.

---

## 1. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URL` | Yes | MongoDB Atlas SRV connection string (replica-set required for multi-document ACID transfers) |
| `DATABASE_NAME` | No (default `swarpay_db`) | Target MongoDB database |
| `JWT_SECRET_KEY` | Yes | HMAC-SHA256 secret used to sign JWT tokens |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No (default `60`) | JWT expiration window in minutes |
| `CORS_ALLOW_ORIGINS` | No | Comma-separated Expo web/device origins |

---

## 2. Finalized Endpoint Reference

### Authentication & Profile (`/users`)

- **`POST /users/register`** (`201 Created`, Auth: None)
  - Request: `{ full_name, phone, pin, confirm_pin?, initial_account?: { display_name, account_type ("personal"|"business"), account_number, upi_id? } }`
  - Response: `{ id, full_name, email, phone, account_type, message }`
  - Security: `pin` hashed with Argon2; never stores plaintext PIN or `confirm_pin`. Creates user + initial `bank_accounts` record.
- **`POST /users/login`** (`200 OK`, Auth: None)
  - Request: `{ phone, pin }`
  - Response: `{ message, access_token, token_type: "bearer", account_type, full_name, phone, id }`
- **`POST /users/verify-pin`** (`200 OK`, Auth: Bearer JWT)
  - Request: `{ pin }`
  - Response: `{ verified: boolean, message: string }` (returns `200 verified: false` on mistyped PIN so Axios does not treat a wrong transaction PIN as an expired JWT `401`).
- **`GET /users/me`** (`200 OK`, Auth: Bearer JWT)
  - Response: `{ message, user: { id, full_name, email, phone, account_type, balance } }` (`Decimal128` converted safely to JSON string).

### Linked Bank Accounts & Balance (`/bank-accounts`, `/accounts`)

- **`GET /bank-accounts`** (`200 OK`, Auth: Bearer JWT) -> `{ accounts: [...], active_account_id }`
- **`POST /bank-accounts`** (`201 Created`, Auth: Bearer JWT) -> Request `{ display_name, account_type, account_number, upi_id? }` -> Response `BackendBankAccount`
- **`PATCH /bank-accounts/{account_id}/select`** (`200 OK`, Auth: Bearer JWT) -> Switches active account (`403` on non-owner)
- **`DELETE /bank-accounts/{account_id}`** (`200 OK`, Auth: Bearer JWT) -> Removes owned account (`403` on non-owner)
- **`POST /accounts/balance`** (`200 OK`, Auth: Bearer JWT) -> Request `{ account_id?, pin }` -> Verifies PIN (`403` on wrong PIN) and ownership (`403` on non-owner), returns `{ balance, account_id, account_type, currency: "INR" }`.

### Simulated Transfers & History (`/transactions`)

- **`POST /transactions/lookup`** (`200 OK`, Auth: Bearer JWT) -> Request `{ phone?, upi_id?, email? }` -> `{ found: true, full_name, phone, upi_id, email }` or `404`.
- **`POST /transactions/send`** (`200 OK`, Auth: Bearer JWT) -> Request `{ receiver_phone?, receiver_upi_id?, receiver_email?, account_id?, amount, description?, idempotency_key, pin? }` -> Atomic replica-set debit/credit + idempotency protection (`400` insufficient balance/self-transfer, `404` missing recipient, `409` idempotency conflict).
- **`GET /transactions/history`** (`200 OK`, Auth: Bearer JWT) -> Query `skip`, `limit`, `account_id?` -> Newest-first paginated list scoped to user (or owned `account_id`).
- **`GET /transactions/{transaction_id}`** (`200 OK`, Auth: Bearer JWT) -> Participant-only detail lookup.
- **`GET /transactions/business/summary`** (`200 OK`, Auth: Bearer JWT) -> Query `period=today|all_time`, `account_id?` -> Enforces `account_type == "business"`.

### QR & Business Account Endpoints (`/business`)

- **`GET /business/summary/daily`** (`200 OK`, Auth: Bearer JWT) -> Query `account_id?`, `date? (YYYY-MM-DD)` -> IST (`UTC+05:30`) daily income, expenses, net balance, transaction count, and recent transactions for Business account (`403` for Personal or non-owner).
- **`GET /business/transactions`** (`200 OK`, Auth: Bearer JWT) -> Query `account_id?`, `date?`, `limit?` -> IST-filtered recent Business transactions.
- **`GET /business/qr/own-account-match`** (`200 OK`, Auth: Bearer JWT) -> Query `upi_id` -> Matches ONLY against authenticated user's own `bank_accounts`.
