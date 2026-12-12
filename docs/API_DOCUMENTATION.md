# API Documentation — SwarPay Backend

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners  
**Base URL:** Configured in `frontend/.env` via `EXPO_PUBLIC_API_BASE_URL`  
**Swagger UI:** `http://<host>:8000/docs`

---

## 1. Authentication & User Profile (`/users`)

| Endpoint | Method | Auth | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `/` | `GET` | None | — | `{ project, app, message, status }` |
| `/health` | `GET` | None | — | `{ project, app, backend, status }` |
| `/database-health` | `GET` | None | — | `{ database, status: "Connected" \| "Disconnected" }` |
| `/users/register` | `POST` | None | `{ full_name, phone, pin, confirm_pin?, email?, initial_account?: { display_name, account_type, account_number, upi_id? } }` | `201`: `{ id, full_name, email, phone, account_type, message }` |
| `/users/login` | `POST` | None | `{ phone, pin }` | `200`: `{ message, access_token, token_type, account_type, full_name, phone, id }` |
| `/users/verify-pin` | `POST` | Bearer JWT | `{ pin }` | `200`: `{ verified: boolean, message }` (`verified: false` avoids `401` logout interceptor) |
| `/users/me` | `GET` | Bearer JWT | — | `200`: `{ message, user: { id, full_name, email, phone, account_type, balance } }` |

---

## 2. Linked Bank Accounts & Balance (`/bank-accounts`, `/accounts`)

| Endpoint | Method | Auth | Request Body / Params | Response (`2xx`) |
|---|---|---|---|---|
| `/bank-accounts` | `GET` | Bearer JWT | — | `200`: `{ accounts: BackendBankAccount[], active_account_id }` |
| `/bank-accounts` | `POST` | Bearer JWT | `{ display_name, account_type ("personal"\|"business"), account_number, upi_id? }` | `201`: `BackendBankAccount` (masks account number, activates new account) |
| `/bank-accounts/{account_id}/select` | `PATCH` | Bearer JWT | Path: `account_id` | `200`: updated active `BackendBankAccount` (`403` on non-owner) |
| `/bank-accounts/{account_id}` | `DELETE` | Bearer JWT | Path: `account_id` | `200`: `{ message: "Account removed" }` (promotes next remaining account if active) |
| `/accounts/balance` | `POST` | Bearer JWT | `{ account_id?, pin }` | `200`: `{ balance, account_id, account_type, currency: "INR" }` (`403` on wrong PIN or non-owner) |

---

## 3. Recipient Lookup, Simulated Transfers & History (`/transactions`)

| Endpoint | Method | Auth | Request / Query | Response (`2xx`) |
|---|---|---|---|---|
| `/transactions/lookup` | `POST` | Bearer JWT | `{ phone?, upi_id?, email? }` | `200`: `{ found: true, full_name, phone, upi_id, email }` or `404` |
| `/transactions/send` | `POST` | Bearer JWT | `{ receiver_phone?, receiver_upi_id?, receiver_email?, account_id?, amount, description?, idempotency_key, pin }` (`pin` mandatory 4 or 6 numeric digits) | `200`: `{ message, transaction_id, amount, receiver_email, receiver_phone, receiver_upi_id, status }` (`403` on wrong PIN) |
| `/transactions/history` | `GET` | Bearer JWT | Query: `skip=0`, `limit=20`, `account_id?` | `200`: `{ total, skip, limit, transactions: TransactionItem[] }` |
| `/transactions/business/summary` | `GET` | Bearer JWT | Query: `period=today\|all_time`, `account_id?` | `200`: Business summary metrics (`403` if active/selected account is Personal) |
| `/transactions/{transaction_id}` | `GET` | Bearer JWT | Path: `transaction_id` | `200`: Single `TransactionItem` (participant-only access) |

> **Atomicity & Idempotency:** `POST /transactions/send` executes inside a MongoDB multi-document session (`client.start_session()` -> `session.start_transaction()`) with atomic `$gte` balance deduction and `(sender_id, idempotency_key)` deduplication (`409` if an existing key is reused with different transfer details).

---

## 4. Business Dashboard & QR Match (`/business`)

| Endpoint | Method | Auth | Query Params | Response (`2xx`) |
|---|---|---|---|---|
| `/business/summary/daily` | `GET` | Bearer JWT | `account_id?`, `date? (YYYY-MM-DD IST)` | `200`: `{ account_id, business_name, date, summary_date, timezone: "Asia/Kolkata", period: "today", currency: "INR", total_income, total_expenses, today_income, today_expenses, net_balance, income_transactions, expense_transactions, transaction_count, current_balance, recent_transactions }` |
| `/business/transactions` | `GET` | Bearer JWT | `account_id?`, `date?`, `limit=20` | `200`: `{ account_id, date, timezone, transactions }` |
| `/business/qr/own-account-match` | `GET` | Bearer JWT | `upi_id` | `200`: `{ matched, account_type, account_id, display_name }` (strictly checks only `current_user`'s own linked accounts) |

---

## 5. Speech Recognition Proxy (`/voice`)

| Endpoint | Method | Auth | Request / Response |
|---|---|---|---|
| `/voice/status` | `GET` | None | `200`: `{ configured: boolean, provider: "bhashini", requires_auth: true, supported_languages: ["te", "en"], max_audio_bytes, rate_limit }` |
| `/voice/asr` | `POST` | Bearer JWT | Request `{ audio_base64, language ("te"\|"en"), audio_format, sampling_rate }` -> `200`: `{ transcript, language, provider }` or `503` when BHASHINI keys are missing |
