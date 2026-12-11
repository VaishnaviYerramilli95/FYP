# SwarPay Frontend API Contract

**Purpose:** Shared contract between the common React Native frontend (`feature/frontend-setup`), Member 2's FastAPI backend (`feature/backend-setup`), Member 3's Telugu Voice Assistant (`feature/telugu-voice-assistant`), and Member 4's QR & Business Module (`feature/qr-business`).

> **Important Contract Mismatch Notice:**  
> The agreed SwarPay user experience uses **Mobile Number + PIN** for registration and login, and explicit **Personal / Business** selection when adding bank accounts.  
> However, Member 2's current backend (`1468fcc`) implements **Email + Password + Account Type** authentication (`POST /users/register`, `POST /users/login`) and does not yet expose PIN verification, bank account, balance enquiry, or QR recipient APIs.  
> All endpoints below reflect the **actual code currently in `backend/`**. Missing endpoints are marked **Pending – Member 2**.

---

## 1. Backend Base URL Configuration

Configured via Expo environment variable in `frontend/.env` (see `frontend/.env.example`):

```env
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000
```

- Android Emulator: `http://10.0.2.2:8000`
- Physical Device (Expo Go on same Wi-Fi): `http://<LAN_IP>:8000`
- Web: `http://127.0.0.1:8000` (requires `CORSMiddleware` in `backend/app/main.py`)
- Shared Axios instance: `frontend/src/services/api.ts` reads `process.env.EXPO_PUBLIC_API_BASE_URL`.

---

## 2. Registration API

**Actual Backend Endpoint:** `POST /users/register` (Auth: None)

Request body (`UserRegister`):
```json
{
  "full_name": "string (3-50 chars)",
  "email": "user@example.com",
  "phone": "9876543210 (10-15 chars)",
  "password": "string (8-128 chars)",
  "account_type": "personal | business (optional, default: personal)"
}
```

Response (`201 Created` – `UserResponse`):
```json
{
  "id": "string",
  "full_name": "string",
  "email": "user@example.com",
  "phone": "9876543210",
  "message": "User registered successfully"
}
```

**Frontend / Backend Mismatch:**
- Agreed UI (`RegisterScreen.tsx`) collects **Full Name, Mobile Number, PIN, Confirm PIN**.
- Until Member 2 updates `POST /users/register` to accept `phone` + `pin` (without requiring `email` / 8-char `password` / `account_type`), the frontend cannot complete mobile+PIN registration directly against the current backend without Member 2's update.

---

## 3. Login API

**Actual Backend Endpoint:** `POST /users/login` (Auth: None)

Request body (`UserLogin`):
```json
{
  "email": "user@example.com",
  "password": "string",
  "account_type": "personal | business"
}
```

Response (`200 OK`):
```json
{
  "message": "Login successful",
  "access_token": "jwt_token_string",
  "token_type": "bearer",
  "account_type": "personal | business",
  "full_name": "string"
}
```

**Frontend / Backend Mismatch:**
- Agreed UI (`LoginScreen.tsx`) collects **Mobile Number + PIN**.
- Member 2's current `/users/login` requires `email`, `password`, and `account_type`.

---

## 4. Authentication Token Storage and Usage

- **Token Type:** JWT (`HS256`, 30-minute expiration defined in `backend/app/auth.py`).
- **Storage:** Persisted on-device via `expo-secure-store` (or in-memory fallback on Web where `SecureStore` is unavailable).
- **Header Format:**
  ```http
  Authorization: Bearer <access_token>
  ```
- **Axios Interceptor (`frontend/src/services/api.ts`):** Automatically attaches the `Authorization` header to outgoing requests when a token is stored, and clears session / surfaces auth error on `401` responses.

---

## 5. User Profile API

**Actual Backend Endpoint:** `GET /users/me` (Auth: Required – Bearer JWT)

Response (`200 OK`):
```json
{
  "message": "Authenticated user profile",
  "user": {
    "id": "string",
    "full_name": "string",
    "email": "string",
    "phone": "string",
    "account_type": "personal | business",
    "balance": "0.00"
  }
}
```

> **Known Backend Bug:** `backend/app/routes/user_routes.py` line 118 returns raw MongoDB `Decimal128` for `balance`, which will trigger a `500` JSON serialization error until Member 2 converts it with `str(...to_decimal())`.

---

## 6. Bank Account APIs

**Status:** **Pending – Member 2**

Expected endpoints for per-user multiple bank accounts (with explicit `"personal"` | `"business"` type):
- `GET /bank-accounts` (Auth: Bearer JWT)
  - Response `200`:
    ```json
    {
      "accounts": [
        {
          "id": "string",
          "display_name": "Kirana Shop",
          "account_type": "business",
          "masked_account_number": "•••• 4321",
          "upi_id": "shop@swarpay",
          "is_active": true,
          "created_at": "2026-12-10T10:00:00+00:00"
        }
      ],
      "active_account_id": "string"
    }
    ```
- `POST /bank-accounts` (Auth: Bearer JWT)
  - Request JSON: `{ "display_name": "string", "account_type": "personal" | "business", "account_number": "string", "upi_id": "string?" }`
  - Response `201`: single `BackendBankAccount` object above.
- `PATCH /bank-accounts/{account_id}/select` (Auth: Bearer JWT)
  - Response `200`: updated `BackendBankAccount` object with `is_active: true`.
- `DELETE /bank-accounts/{account_id}` (Auth: Bearer JWT)
  - Response `200`: `{ "message": "Account removed" }`.

---

## 7. PIN Verification & Balance Enquiry APIs

**Status:** **Pending – Member 2**

- `POST /users/verify-pin` (Auth: Bearer JWT)
  - Request JSON: `{ "pin": "1234" }` (4 or 6 digits; verified against Argon2 hash, never logged or returned)
  - Response `200`: `{ "verified": true, "message": "PIN verified" }` (or `401` if invalid)
- `POST /accounts/balance` (Auth: Bearer JWT)
  - Request JSON: `{ "account_id": "string?", "pin": "1234" }`
  - Response `200`: `{ "balance": "500.00", "account_id": "string", "account_type": "personal" | "business", "currency": "INR" }`

---

## 7B. Recipient Lookup API

**Status:** **Pending – Member 2**

- `POST /transactions/lookup` (Auth: Bearer JWT)
  - Request JSON: `{ "phone": "9876543210" }` or `{ "upi_id": "shop@swarpay" }` or `{ "email": "user@example.com" }`
  - Response `200`: `{ "found": true, "full_name": "string", "phone": "string?", "upi_id": "string?", "email": "string?" }` (or `404` if recipient not found)

---

## 8. Send-Money API

**Actual Backend Endpoint:** `POST /transactions/send` (Auth: Required – Bearer JWT)

Request body (`TransactionCreate`):
```json
{
  "receiver_email": "receiver@example.com",
  "amount": "100.00",
  "description": "Payment",
  "idempotency_key": "550e8400-e29b-41d4-a716-446655440000"
}
```
- `amount`: positive decimal (`> 0`, max 12 digits, 2 decimal places).
- `idempotency_key`: UUID v4 generated per transfer attempt by the client.

Response (`200 OK`):
```json
{
  "message": "Money transferred successfully",
  "transaction_id": "string",
  "amount": "100.00",
  "receiver_email": "receiver@example.com",
  "status": "completed"
}
```

> **Pending Enhancement – Member 2:** Must also accept `receiver_phone`, `upi_id`, or `merchant_id` for mobile-first and QR payments instead of `receiver_email` only.

---

## 9. Transaction History API

**Actual Backend Endpoint:** `GET /transactions/history` (Auth: Required – Bearer JWT)

Query parameters:
- `skip` (`number`, default `0`, `>= 0`)
- `limit` (`number`, default `20`, `1..100`)

Response (`200 OK`):
```json
{
  "total": 1,
  "skip": 0,
  "limit": 20,
  "transactions": [
    {
      "transaction_id": "string",
      "transaction_type": "transfer",
      "amount": "100.00",
      "sender_email": "sender@example.com",
      "receiver_email": "receiver@example.com",
      "description": "Payment",
      "status": "completed",
      "created_at": "2026-12-10T04:00:00+00:00"
    }
  ]
}
```

**Transaction Detail Endpoint:** `GET /transactions/{transaction_id}` (Auth: Required – Bearer JWT)
- Returns a single transaction object matching the item schema above (must belong to sender or receiver).

---

## 10. Business Summary API

**Actual Backend Endpoint:** `GET /transactions/business/summary` (Auth: Required – Bearer JWT, `account_type == "business"`)

Response (`200 OK`):
```json
{
  "business_name": "string",
  "total_income": "500.00",
  "total_expenses": "120.00",
  "income_transactions": 3,
  "expense_transactions": 1,
  "current_balance": "380.00"
}
```

> **Pending Fix – Member 2:** Currently computes **all-time** totals. Member 4's daily business summary requires today's date-filtered totals (e.g., `today_income`, `today_expenses`, or `?period=today` query parameter).

---

## 11. QR Payment Integration Requirements (Member 4)

- **QR Payload Parsing (Frontend – Member 4):** Extract recipient identifier (`pa` / UPI VPA, phone, or email), recipient/merchant name (`pn`), and optional preset amount (`am`) / note (`tn`).
- **Recipient Lookup API (Pending – Member 2):** Endpoint to resolve a scanned UPI ID / phone number to a verified SwarPay recipient before confirming payment.
- **Payment Execution:** Calls the shared `transactionService.sendMoney(...)` in `frontend/src/services/api.ts` once Member 2 supports phone/UPI recipient identifiers (and PIN verification).

---

## 12. Voice Assistant Integration Requirements (Member 3)

- **Voice Processing (Frontend/Service – Member 3):** Telugu STT (BHASHINI), TTS, and rule-based intent matching (`CHECK_BALANCE`, `SEND_MONEY`, `TRANSACTION_HISTORY`, `OPEN_PROFILE`, `HELP`).
- **Integration Points in Shared Frontend:**
  - Floating/prominent Microphone button on `HomeScreen` invokes Member 3's `VoiceAssistantTrigger` / `VoiceContext`.
  - Voice intents navigate using standard React Navigation route names (`Balance`, `SendMoney`, `TransactionHistory`, `Profile`, `Settings`, `ScanQR`, `BusinessSummary`) and call shared services in `src/services/api.ts` rather than duplicating HTTP clients.

---

## 13. Error Response Format

FastAPI returns errors in one of two formats:

1. **Standard HTTPException (`400`, `401`, `403`, `404`, `409`, `500`):**
   ```json
   {
     "detail": "Error message string"
   }
   ```
2. **Pydantic Validation Error (`422 Unprocessable Entity`):**
   ```json
   {
     "detail": [
       {
         "type": "value_error",
         "loc": ["body", "field_name"],
         "msg": "Validation message",
         "input": "..."
       }
     ]
   }
   ```

The shared Axios helper in `src/services/api.ts` normalizes both shapes (and network/timeout errors) into a single `ApiError` object with `{ status, message, isNetworkError }`.

---

## 14. Pending Backend APIs (Member 2 Action List)

| Needed API | Purpose | Consumer |
|---|---|---|
| Mobile + PIN Auth (`POST /users/register`, `POST /users/login`) | Match agreed Mobile + PIN UX | Common Frontend |
| PIN Verification (`POST /users/verify-pin`) | Authorize balance check & payments | Common Frontend, Member 3, Member 4 |
| Bank Account CRUD (`/bank-accounts`) | Add/list/select Personal or Business bank accounts | Common Frontend, Member 4 |
| Balance Enquiry (`GET /accounts/balance` or `POST /accounts/balance`) | Dedicated balance screen & voice `CHECK_BALANCE` | Common Frontend, Member 3 |
| Fix `GET /users/me` `Decimal128` serialization | Prevent `500` error on profile fetch | Common Frontend, Member 3 |
| Recipient Lookup & Phone/UPI Transfer | Support QR & voice send-money without email | Member 3, Member 4 |
| Daily Business Summary (`date=today` filter) | Today's income & expense tracking | Member 4 |
| Simulated Deposit / Add Funds | Allow demoing transfers from `0.00` initial balance | All |
| `CORSMiddleware` in `main.py` | Allow Expo Web requests | Common Frontend |
