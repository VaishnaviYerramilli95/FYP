# SwarPay Member 4 – QR Scanner & Business Account Module

**Branch:** `feature/qr-business`

---

## 1. QR Code Scanner & Account Details Module (`frontend/src/features/qr/`)

- **Live Camera Scanner (`ScanQrScreen.tsx`):** Uses `expo-camera` (~15.0.16, SDK 51 compatible) `CameraView` + `useCameraPermissions()` + `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}`. Includes torch control (`enableTorch`), framing overlay, permission states (`granted`, `denied`, `undetermined`), camera-unavailable fallback, loading indicator, duplicate-scan cooldown/lock (`shouldAcceptBarcodeScan`), same-device gallery image scanning via `expo-image-picker` + `scanFromURLAsync` (Android/iOS), and a manual payload validator for web/emulators.
- **UPI QR Parsing & Validation (`qrParser.ts`):**
  - Supports PhonePe (`@ybl`, `@axl`, `@ibl`), Google Pay (`@okaxis`, `@okicici`, `@oksbi`, `@okhdfcbank`), Paytm (`@paytm`, `@pthdfc`, `@ptaxis`, `@ptsbi`), standard `upi://pay?...`, and `swarpay://pay?...` URIs.
  - Handles URL decoding and case-insensitive scheme/path/query parameter keys: `pa`, `pn`, `am`, `cu`, `tn`, `tr`, `mc`, `mode`, `orgid`.
  - Rejects missing/invalid `pa`, non-UPI URLs, plain text, malformed URIs, non-positive or malformed amounts, and unsupported currencies (`cu != INR`).
- **Safe Personal / Business / Unknown Identification (`qrAccountClassifier.ts`):**
  1. Checks logged-in user's own accounts (`BankAccountContext`) and authenticated `GET /business/qr/own-account-match`.
  2. Checks trustworthy QR merchant metadata (`mc` 4-digit non-`0000` MCC).
  3. Otherwise returns `Unknown` — never guesses account type from `@handle` suffixes alone or exposes other users' private account details, and never invents missing bank fields.
- **QR Details Screen (`QrDetailsScreen.tsx`):** Displays Payee Name, UPI ID, QR Type (`Personal` / `Business` / `Unknown`), Amount, Currency, Note, MCC, and Valid Status with Telugu/English voice readback, `Done / Back to Home`, and `Send Money to this UPI ID` (navigates to `SendMoneyScreen` with prefilled details; never triggers automatic transfers and always requires confirmation + PIN).

---

## 2. Business Account Dashboard & Daily Summary (`backend/app/routes/business_routes.py`, `frontend/src/features/business/`)

- **Access Control:** Business Summary is displayed only when the active account in `BankAccountContext` has `accountType === 'business'`. Personal accounts see an access restriction and cannot fetch business metrics or transactions.
- **Backend Endpoints (`backend/app/routes/business_routes.py`):**
  - `GET /business/summary/daily?account_id={id}&date={YYYY-MM-DD}`
  - `GET /business/transactions?account_id={id}&date={YYYY-MM-DD}&limit={20}`
  - `GET /business/qr/own-account-match?upi_id={upi}`
- **IST Date & Calculation Integrity:**
  - Uses Indian Standard Time (`Asia/Kolkata`, `UTC+05:30`) consistently on backend (`IST`) and frontend (`getIndianLocalDateString`).
  - Excludes `failed`, `pending`, and `cancelled` transactions from totals, deduplicates by transaction ID, separates transactions per `account_id` (when present) and user, and returns `0.00` when empty.
- **Voice Integration:** Extended `intentMatcher.ts`, `commandDispatcher.ts`, and `BusinessSummaryScreen.tsx` to handle English & Telugu daily income, expense, net balance, transaction count, and full summary voice requests without altering existing intents or payment safety checks.

---

## 3. Member 2 Integration Dependencies Remaining

1. **Multi-Account Backend CRUD (`/bank-accounts`) & Account-Scoped Transfers:** Member 2's branch currently models `account_type` on `users` documents (`1468fcc`) and `POST /transactions/send` identifies receivers by `receiver_email`. Once Member 2 adds `/bank-accounts` + `sender_account_id`/`receiver_account_id` on transfers and `receiver_upi_id` + `POST /transactions/lookup`, multi-account switching and QR-to-Send-Money end-to-end execution will connect seamlessly through `src/services/api.ts`.
2. **Mobile + PIN Auth & `/users/verify-pin`:** Currently Pending Member 2 (`docs/frontend-api-contract.md`).
