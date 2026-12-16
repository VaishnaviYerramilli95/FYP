# Project Architecture — Voice-First UPI Assistant for Illiterate and Low-Literacy Users

**Application Name:** SwarPay

---

## 1. High-Level System Architecture

```text
+-------------------------------------------------------------------+
| Expo React Native Client (frontend/)                              |
|  - Welcome, Register, Login (Mobile+PIN & Biometrics), Home, Profile  |
|  - ManageAccounts (Searchable BankPicker, Savings / Current)        |
|  - Balance (PIN-protected), SendMoney (Biometric OR UPI PIN auth)  |
|  - TransactionHistory + Detail modal with bank logo & spoken sum   |
|  - ScanQR (expo-camera CameraView + gallery scan) & QrDetails     |
|  - BusinessSummary (IST daily KPIs + recent list + voice query)   |
|  - VoiceAssistant + VoiceActionButton (expo-av + expo-speech)     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + Bearer JWT
                                  v
+-------------------------------------------------------------------+
| FastAPI Application (backend/app/main.py + env_loader.py)          |
|  - user_routes.py         (/users/register, /login, /verify-pin,  |
|                            /biometric/enroll, /biometric-login)  |
|  - bank_account_routes.py (/bank-accounts/*, /accounts/balance)   |
|  - transaction_routes.py  (/transactions/lookup, /send, /history, |
|                            /business/summary, /{transaction_id})  |
|  - business_routes.py     (/business/summary/daily, /transactions,|
|                            /qr/own-account-match)                 |
|  - voice_routes.py        (/voice/status, /voice/asr proxy)       |
+-----------------+-------------------------------+-----------------+
                  | PyMongo / ACID Sessions       | HTTPS (Optional)
                  v                               v
+---------------------------------+   +-----------------------------+
| MongoDB Atlas (swarpay_db)      |   | BHASHINI ULCA / Dhruva ASR  |
|  - users                        |   | (te-IN / en-IN Speech-to-   |
|  - bank_accounts                |   |  Text when keys configured) |
|  - transactions                 |   +-----------------------------+
+---------------------------------+
```

---

## 2. Database Collections & Key Fields

### `users`
- `_id`: `ObjectId`
- `full_name`: `string` (3–50 chars)
- `phone`: `string` (10-digit Indian mobile, unique sparse index)
- `email`: `string` (optional or synthetic `phone@swarpay.local`, unique sparse index)
- `pin_hash`: `string` (Argon2 hash via `pwdlib` — plaintext PIN is never stored)
- `biometric_enabled`: `boolean`
- `biometric_token_hash`: `string | null` (Argon2-hashed per-device token)
- `account_type`: `"savings" | "current"` (synced with active bank account; `"personal"`/`"business"` coerced for legacy input compatibility)
- `balance`: `Decimal128` (converted to JSON string via `format_money`)
- `created_at`: UTC `datetime`

### `bank_accounts`
- `_id`: `ObjectId`
- `user_id`: `ObjectId` (indexed)
- `display_name`: `string`
- `bank_id`: `string | null` (matches `frontend/src/constants/banks.ts` logo registry)
- `bank_name`: `string | null`
- `account_holder_name`: `string | null`
- `account_type`: `"savings" | "current"` (**explicitly chosen by user; zero ML/RF guessing**)
- `masked_account_number`: `string` (e.g., `•••• 1234`)
- `upi_id`: `string | null` (unique sparse index, lowercased)
- `balance`: `Decimal128` (initialized once at account creation: `₹25,000.00` for `savings`, `₹50,000.00` for `current`; never overwritten on login)
- `is_active`: `boolean`
- `created_at`: UTC `datetime`

### `transactions`
- `_id`: `ObjectId`
- `sender_id`, `receiver_id`: `ObjectId` (indexed)
- `sender_account_id`, `receiver_account_id`: `ObjectId` (indexed)
- `sender_name`, `sender_phone`, `sender_email`
- `receiver_name`, `receiver_phone`, `receiver_upi_id`, `receiver_email`
- `amount`: `Decimal128`
- `transaction_type`: `"transfer"`
- `status`: `"completed"` (failed/pending excluded from business totals)
- `description`: `string | null`
- `idempotency_key`: UUID string (unique compound index `(sender_id, idempotency_key)`)
- `created_at`: UTC `datetime` (indexed)

---

## 3. Core Domain Design Decisions

1. **Explicit Account Typing & Opening Balances:** Users explicitly choose `Savings Account` (`"savings"`, opening balance ₹25,000.00) or `Current Account` (`"current"`, opening balance ₹50,000.00) at registration and when adding linked bank accounts. No ML classifier is used anywhere, and login never resets or modifies stored balances.
2. **Timezone Integrity:** Both backend (`business_routes.py`, `transaction_routes.py`) and frontend (`businessCalculations.ts`) normalize daily business boundaries to **IST (`UTC+05:30`)**.
3. **Voice & Biometric Safety Guardrails:** Voice commands **never** capture or speak PINs and **never** auto-submit payments. Biometric login and biometric payment authorization verify local `expo-local-authentication` hardware prompts and exchange an `expo-secure-store` token verified against an Argon2 hash on the backend.
4. **QR Classification Safety:** `qrAccountClassifier.ts` never guesses account type from `@ybl`, `@okaxis`, or `@paytm` handles. Account type is marked `Savings` or `Current` only when matched to the user's own authenticated accounts or verified non-`0000` NPCI MCC metadata; otherwise `Unknown`.
