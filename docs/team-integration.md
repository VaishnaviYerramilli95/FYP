# SwarPay Team Integration Guide (Member 3 & Member 4)

All four members work inside the **same Expo React Native project** under `frontend/`.  
Do **not** create separate Expo apps or duplicate `App.tsx`, `AuthContext`, navigation stacks, or Axios clients.

---

## 1. Shared Frontend Architecture

```text
frontend/
├── App.tsx                         # Root SafeAreaProvider + AuthProvider + AppNavigator
├── src/
│   ├── assets/                     # Shared images, icons, audio assets
│   ├── components/                 # PrimaryButton, InputField, LoadingIndicator, ErrorMessage, ScreenContainer, VoiceActionButton
│   ├── context/
│   │   ├── AuthContext.tsx         # Auth state, token management, tutorial persistence
│   │   ├── BankAccountContext.tsx  # Separate simulated bank accounts (Personal/Business, active selection)
│   │   └── LanguageContext.tsx     # Persistent English / Telugu (తెలుగు) localization & TTS sync
│   ├── i18n/translations.ts        # Centralized English & Telugu dictionary
│   ├── features/
│   │   ├── voice/                  # Member 3 workspace (Telugu Voice Assistant)
│   │   ├── qr/                     # Member 4 workspace (QR Scanning & Payment)
│   │   └── business/               # Member 4 workspace (Business Summary & Tracking)
│   ├── navigation/
│   │   ├── AuthNavigator.tsx       # Welcome -> Login / Register stack
│   │   └── AppNavigator.tsx        # Main app stack (Home, Tutorial, ManageAccounts, Help, etc.)
│   ├── screens/                    # Welcome, Auth, Tutorial, Home, Accounts, Help, Profile, Settings, Balance, SendMoney, History
│   ├── services/
│   │   ├── api.ts                  # Single Axios client + JWT interceptor + error normalization
│   │   └── speech.ts               # Language-aware expo-speech / web speech readback helper
│   ├── types/                      # Shared API & Navigation TypeScript definitions
│   └── utils/                      # Theme palette, validation helpers, SecureStore token storage
```

---

## 2. Instructions for Member 3 – Telugu Voice Assistant (`feature/telugu-voice-assistant`)

### Where to Build
Implement your modules inside:
- `frontend/src/features/voice/`

### Existing Integration Files
- `frontend/src/features/voice/types.ts` — defines `VoiceCommandIntent`, `VoiceCommandMatch`, `VoiceNavigationCallbacks`, `VoiceAssistantCallbacks`, and `VoiceButtonProps`.
- `frontend/src/features/voice/VoiceButton.tsx` — microphone button rendered on `HomeScreen`.
- `frontend/src/features/voice/VoiceAssistantScreen.tsx` — registered in `AppNavigator` as route `VoiceAssistant`.

### How to Integrate Without Breaking Common Code
1. **Do not modify `AuthNavigator.tsx`, `LoginScreen.tsx`, or `api.ts` auth interceptors.**
2. **Use shared navigation routes** via React Navigation (`navigation.navigate(...)`) for voice commands:
   - `CHECK_BALANCE` -> `Balance`
   - `SEND_MONEY` -> `SendMoney` (can pass `{ recipientEmail, presetAmount, note }` once backend supports phone/UPI)
   - `TRANSACTION_HISTORY` -> `TransactionHistory`
   - `OPEN_PROFILE` -> `Profile`
   - `SCAN_QR` -> `ScanQR`
   - `BUSINESS_SUMMARY` -> `BusinessSummary`
   - `HELP` -> Help dialog/view inside `VoiceAssistantScreen.tsx`
3. **Use shared API services** from `frontend/src/services/api.ts` (`transactionService`, `userService`) instead of creating new Axios instances.
4. **Use shared UI components** (`PrimaryButton`, `LoadingIndicator`, `ErrorMessage`, `ScreenContainer`) and `COLORS`/`TYPOGRAPHY` from `src/utils/theme.ts` for consistent Blue/White/Green accessibility.
5. **Keep BHASHINI API keys out of Git:** add any needed `EXPO_PUBLIC_*` placeholders to `frontend/.env.example` and keep real keys only in local `.env`.

---

## 3. Instructions for Member 4 – QR Scanning & Business Module (`feature/qr-business`)

### Where to Build
Implement your modules inside:
- `frontend/src/features/qr/`
- `frontend/src/features/business/`

### Existing Integration Files
- `frontend/src/features/qr/types.ts` — defines `QrPermissionStatus`, `ParsedQrRecipient` (`upiId`, `phone`, `email`, `merchantName`, `presetAmount`, `note`), `QrParseResult` (for safely rejecting unsupported QR formats), and `QrScannerCallbacks`.
- `frontend/src/features/qr/ScanQrScreen.tsx` — registered in `AppNavigator` as route `ScanQR`.
- `frontend/src/features/business/types.ts` — `DailyBusinessSummary` extending `BusinessSummaryResponse`.
- `frontend/src/features/business/BusinessSummaryScreen.tsx` — registered in `AppNavigator` as route `BusinessSummary` and already wired to `transactionService.getBusinessSummary()`.

### How to Integrate Without Breaking Common Code
1. **QR Scanning Flow (`src/features/qr/`):**
   - Implement camera permission handling (`QrPermissionStatus`), QR payload parsing, and format validation (`QrParseResult`) inside `src/features/qr/`, safely rejecting non-payment or unsupported QR formats.
   - Extract `ParsedQrRecipient`, present an explicit recipient confirmation step, and hand off to `SendMoney` (`navigation.navigate('SendMoney', { ... })`).
   - Do not duplicate `POST /transactions/send`; call `transactionService.sendMoney(...)` from `src/services/api.ts`.
   - Coordinate with Member 2 so `POST /transactions/send` and a recipient lookup endpoint accept `upi_id` / `phone` / `merchant_id` instead of `receiver_email` only.
2. **Business Module (`src/features/business/`):**
   - Extend `BusinessSummaryScreen.tsx` to display today's income, expenses, and transaction counts.
   - Coordinate with Member 2 to add a today-only date filter (`created_at >= start_of_today`) on `GET /transactions/business/summary` (currently returns all-time totals) and explicit Personal/Business bank account selection.

---

## 4. Branch & Merge Workflow

1. Pull latest `main` (or `feature/frontend-setup` once merged into `main`) before starting your feature work.
2. Work only on your assigned branch (`feature/telugu-voice-assistant` for Member 3, `feature/qr-business` for Member 4).
3. Run `npx tsc --noEmit` inside `frontend/` before opening a pull request to `main`.
