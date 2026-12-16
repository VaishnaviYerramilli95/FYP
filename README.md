# Voice-First UPI Assistant for Illiterate and Low-Literacy Users

**Application Name:** SwarPay  
**Integration Branch:** `integration/swarpay-final`

> **Academic Simulated UPI Disclaimer:** SwarPay is an academic prototype. All balances, bank accounts, UPI IDs, and transfers are simulated inside MongoDB Atlas. No real bank accounts, live NPCI payment rails, or real financial transfers are used.

---

## Key Capabilities Integrated Across Functional Modules

- **Frontend UI & Localization:** Telugu & English localization (`te` primary + `en`), low-literacy accessible UI, Welcome choice screen, Mobile + PIN and Fingerprint/Face biometric authentication (`expo-local-authentication` + `expo-secure-store`), 8-step guided tutorial, Home dashboard with active bank card & live INR balance, Searchable Indian bank selection with official local bank logos (`frontend/assets/banks/`), Multi-account management (`Savings` / `Current` explicit selection with ₹25,000 / ₹50,000 opening balances), Balance enquiry (hidden by default behind PIN), Send Money (Contacts, Mobile Number, UPI ID with Biometric or PIN authorization), Transaction History with bank logos & spoken summaries (no email clutter), Profile, cleaned Settings (no internal backend URL/IP displays), and rule-based Help chat.
- **Backend API & MongoDB Atlas:** FastAPI REST APIs with MongoDB Atlas (`pymongo`), Argon2 PIN & biometric-token hashing (`pwdlib`), JWT Bearer authentication (`PyJWT`), per-user bank account CRUD & ownership isolation, deterministic opening balance initialization (`₹25,000.00` Savings / `₹50,000.00` Current), PIN verification, unconditional mandatory PIN or verified biometric authorization on transfers, recipient lookup, atomic ACID replica-set transfers with idempotency protection, paginated transaction history, and CORS configuration.
- **Telugu & English Voice Assistant:** Expo AV audio recording + Web MediaRecorder support with atomic mic lock & cleanup, backend BHASHINI ASR proxy (`GET /voice/status`, `POST /voice/asr` with JWT auth, 5 MB payload & WAV structure checks, process-local sliding-window rate limiter), Telugu & English TTS (`expo-speech` / Web Speech without wrong-language silent substitution), rule-based intent matching + Telugu/English number/amount/phone/UPI parsers, reusable `VoiceActionButton`, and voice input/navigation across screens.
- **QR Scanner & Business Dashboard:** Expo SDK 51 `CameraView` + `expo-image-picker` QR scanner (PhonePe, Google Pay, Paytm, standard NPCI UPI QRs), strict UPI URI parser & validation, `QrDetailsScreen` displaying verified/encoded fields without inventing bank details, safe own-account QR matching, and Business Account Dashboard displaying IST-scoped (`UTC+05:30`) daily income, expenses, net balance, transaction count, recent transactions, and Telugu/English daily voice summary.
- **Future Scope (Deferred):** Trusted-contact alerts are deferred to a future phase and are outside the current academic release requirements.

---

## Documentation Index

- [Final App Testing Guide](docs/FINAL_APP_TESTING_GUIDE.md)
- [Project Architecture](docs/PROJECT_ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Environment Setup Guide](docs/ENVIRONMENT_SETUP.md)
- [Android APK Build Guide](docs/ANDROID_BUILD_GUIDE.md)
- [Feature Completion Matrix](docs/FEATURE_COMPLETION_MATRIX.md)
- [Testing Report](docs/TESTING_REPORT.md)

---

## Quick Start

### 1. Backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy backend\.env.example backend\.env   # Fill MONGODB_URL and JWT_SECRET_KEY
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Frontend

```powershell
cd frontend
npm install
copy .env.example .env   # Set EXPO_PUBLIC_API_BASE_URL
npx expo start
```

### 3. Automated Tests

```powershell
# Backend (from repository root)
$env:PYTHONPATH="."; python -m pytest backend/tests/test_backend_api.py -v
$env:PYTHONPATH="."; python backend/tests/test_voice_routes.py
$env:PYTHONPATH="."; python backend/tests/test_business_routes.py

# Frontend (inside frontend/)
npm test
npx tsc --noEmit
npx expo export --platform web
```
