# Project Architecture — Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners

**Application Name:** SwarPay

---

## 1. High-Level System Architecture

```text
+-------------------------------------------------------------------+
| Expo React Native Client (frontend/)                              |
|  - Welcome, Register, Login, Tutorial, Home, Profile, Settings    |
|  - ManageAccounts (Personal / Business explicit selection)        |
|  - Balance (PIN-protected), SendMoney (Contacts/Mobile/UPI/Email) |
|  - TransactionHistory + Detail modal with spoken summary          |
|  - ScanQR (expo-camera CameraView + gallery scan) & QrDetails     |
|  - BusinessSummary (IST daily KPIs + recent list + voice query)   |
|  - VoiceAssistant + VoiceActionButton (expo-av + expo-speech)     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON + Bearer JWT
                                  v
+-------------------------------------------------------------------+
| FastAPI Application (backend/app/main.py + env_loader.py)          |
|  - user_routes.py         (/users/register, /login, /verify-pin,  |
|                            /me)                                   |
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
- `account_type`: `"personal" | "business"` (synced with active bank account)
- `balance`: `Decimal128` (converted to JSON string via `format_money`)
- `created_at`: UTC `datetime`

### `bank_accounts`
- `_id`: `ObjectId`
- `user_id`: `ObjectId` (indexed)
- `display_name`: `string`
- `account_type`: `"personal" | "business"` (**explicitly chosen by user; zero ML/RF guessing**)
- `masked_account_number`: `string` (e.g., `•••• 1234`)
- `upi_id`: `string | null` (unique sparse index, lowercased)
- `balance`: `Decimal128`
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

1. **Explicit Account Typing:** Users explicitly choose `Personal` or `Business` at registration and when adding linked bank accounts. No ML classifier is used anywhere.
2. **Timezone Integrity:** Both backend (`business_routes.py`, `transaction_routes.py`) and frontend (`businessCalculations.ts`) normalize daily business boundaries to **IST (`UTC+05:30`)**.
3. **Voice Safety Guardrails:** Voice commands **never** capture or speak PINs and **never** auto-submit payments. Voice payment fills non-sensitive recipient/amount fields, reads them aloud, and requires manual review + confirmation + PIN verification.
4. **QR Classification Safety:** `qrAccountClassifier.ts` never guesses account type from `@ybl`, `@okaxis`, or `@paytm` handles. Account type is marked `Personal` or `Business` only when matched to the user's own authenticated accounts or verified non-`0000` NPCI MCC metadata; otherwise `Unknown`.
