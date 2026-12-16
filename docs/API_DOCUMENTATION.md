# API Documentation — SwarPay Backend

**Official Project Title:** Voice-First UPI Assistant for Illiterate and Low-Literacy Users  
**Base URL:** Configured in `frontend/.env` via `EXPO_PUBLIC_API_BASE_URL`  
**Swagger UI:** `http://<host>:8000/docs`

---

## 1. Authentication & User Profile (`/users`)

| Endpoint | Method | Auth | Request Body | Response (`2xx`) |
|---|---|---|---|---|
| `/` | `GET` | None | — | `{ project, app, message, status }` |
| `/health` | `GET` | None | — | `{ project, app, backend, status }` |
| `/database-health` | `GET` | None | — | `{ database, status: "Connected" \| "Disconnected" }` |
| `/users/register` | `POST` | None | `{ full_name, phone, pin, confirm_pin?, initial_account?: { display_name, bank_id?, bank_name?, account_holder_name?, account_type ("savings"\|"current"), account_number, upi_id? } }` | `201`: `{ id, full_name, phone, account_type, message }` |
| `/users/login` | `POST` | None | `{ phone, pin }` | `200`: `{ message, access_token, token_type, account_type, full_name, phone, biometric_enabled, id }` |
| `/users/verify-pin` | `POST` | Bearer JWT | `{ pin }` | `200`: `{ verified: boolean, message }` (`verified: false` avoids `401` logout interceptor) |
| `/users/biometric/enroll` | `POST` | Bearer JWT | `{ pin }` | `200`: `{ enabled: true, biometric_token, message }` (`403` on wrong PIN; backend stores Argon2 hash only) |
| `/users/biometric/disable` | `POST` | Bearer JWT | — | `200`: `{ enabled: false, message }` |
| `/users/biometric-login` | `POST` | None | `{ phone, biometric_token }` | `200`: `{ message, access_token, token_type, account_type, full_name, phone, biometric_enabled, id }` |
| `/users/me` | `GET` | Bearer JWT | — | `200`: `{ message, user: { id, full_name, phone, account_type, biometric_enabled } }` (balance omitted for privacy) |

---

## 2. Linked Bank Accounts & Balance (`/bank-accounts`, `/accounts`)

| Endpoint | Method | Auth | Request Body / Params | Response (`2xx`) |
|---|---|---|---|---|
| `/bank-accounts` | `GET` | Bearer JWT | — | `200`: `{ accounts: BackendBankAccount[], active_account_id }` |
| `/bank-accounts` | `POST` | Bearer JWT | `{ display_name?, bank_id?, bank_name?, account_holder_name?, account_type ("savings"\|"current"), account_number, upi_id? }` | `201`: `BackendBankAccount` (initializes `₹25,000.00` for Savings or `₹50,000.00` for Current; activates new account) |
| `/bank-accounts/{account_id}/select` | `PATCH` | Bearer JWT | Path: `account_id` | `200`: updated active `BackendBankAccount` (`403` on non-owner) |
| `/bank-accounts/{account_id}` | `DELETE` | Bearer JWT | Path: `account_id` | `200`: `{ message: "Account removed" }` (promotes next remaining account if active) |
| `/accounts/balance` | `POST` | Bearer JWT | `{ account_id?, auth_method ("pin"\|"biometric"), pin?, biometric_token? }` | `200`: `{ balance, account_id, account_type, currency: "INR" }` (`403` on wrong PIN/biometric or non-owner) |

---

## 3. Recipient Lookup, Simulated Transfers & History (`/transactions`)

| Endpoint | Method | Auth | Request / Query | Response (`2xx`) |
|---|---|---|---|---|
| `/transactions/lookup` | `POST` | Bearer JWT | `{ phone?, upi_id? }` | `200`: `{ found, recipient_type ("swarpay_registered"\|"external_upi"), full_name?, phone?, upi_id?, message? }` or friendly `404` on unknown mobile |
| `/transactions/send` | `POST` | Bearer JWT | `{ receiver_phone?, receiver_upi_id?, receiver_name?, account_id?, amount, description?, idempotency_key, auth_method ("pin"\|"biometric"), pin?, biometric_token? }` | `200`: `{ message, already_processed, transaction_id, amount, sender_name, receiver_name, receiver_phone, receiver_upi_id, is_external_upi, status ("completed"\|"recorded") }` (`403` on invalid PIN or biometric token) |
| `/transactions/history` | `GET` | Bearer JWT | Query: `skip=0`, `limit=20`, `account_id?` | `200`: `{ total, skip, limit, transactions: TransactionItem[] }` |
| `/transactions/business/summary` | `GET` | Bearer JWT | Query: `period=today\|all_time`, `account_id?` | `200`: Business summary metrics (`403` if active/selected account is Savings) |
| `/transactions/{transaction_id}` | `GET` | Bearer JWT | Path: `transaction_id` | `200`: Single `TransactionItem` (participant-only access) |

> **Atomicity & Idempotency:** `POST /transactions/send` executes inside a MongoDB multi-document session (`client.start_session()` -> `session.start_transaction()`) with atomic `$gte` balance deduction and `(sender_id, idempotency_key)` deduplication (`409` if an existing key is reused with different transfer details).

---

## 4. Business Dashboard & QR Match (`/business`)

| Endpoint | Method | Auth | Query Params | Response (`2xx`) |
|---|---|---|---|---|
| `/business/summary/daily` | `GET` | Bearer JWT | `account_id?`, `date? (YYYY-MM-DD IST)` | `200`: `{ account_id, business_name, date, summary_date, timezone: "Asia/Kolkata", period: "today", currency: "INR", total_income, total_expenses, today_income, today_expenses, net_balance, income_transactions, expense_transactions, transaction_count, recent_transactions }` |
| `/business/transactions` | `GET` | Bearer JWT | `account_id?`, `date?`, `limit=20` | `200`: `{ account_id, date, timezone, transactions }` |
| `/business/qr/own-account-match` | `GET` | Bearer JWT | `upi_id` | `200`: `{ matched, account_type, account_id, display_name }` (strictly checks only `current_user`'s own linked accounts) |

---

## 5. Speech Recognition Proxy (`/voice`)

| Endpoint | Method | Auth | Request / Response |
|---|---|---|---|
| `/voice/status` | `GET` | None | `200`: `{ configured: boolean, provider: "bhashini", requires_auth: true, supported_languages: ["te", "en"], max_audio_bytes, rate_limit }` |
| `/voice/asr` | `POST` | Bearer JWT | Request `{ audio_base64, language ("te"\|"en"), audio_format, sampling_rate }` -> `200`: `{ transcript, language, provider }` or `503` when BHASHINI keys are missing |
