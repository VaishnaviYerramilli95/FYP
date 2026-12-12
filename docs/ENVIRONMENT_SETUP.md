# Environment Setup Guide — SwarPay

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners

No actual credentials are stored in Git. Copy the `.env.example` templates locally to `.env` before running against live external services.

---

## 1. Backend Environment (`backend/.env`)

Template file: [backend/.env.example](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/.env.example)  
Loader module: [env_loader.py](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/app/env_loader.py) (resolves `backend/.env` by absolute path regardless of working directory)

| Variable Name | Purpose | Where to Obtain It | Where to Configure It | Mandatory / Optional | Dependent Features |
|---|---|---|---|---|---|
| `MONGODB_URL` | MongoDB Atlas replica-set SRV connection string | MongoDB Atlas -> Cluster -> Connect -> Drivers (Python) | `backend/.env` | **Mandatory** for live server persistence (unit tests use mocked `FakeDb`) | All DB reads/writes, `/database-health`, registration, login, accounts, transfers, history, business summary |
| `DATABASE_NAME` | Target MongoDB database name (default: `swarpay_db`) | Choose name (recommended: `swarpay_db`) | `backend/.env` | Optional | All MongoDB collections (`users`, `bank_accounts`, `transactions`) |
| `JWT_SECRET_KEY` | HS256 signing secret for authentication tokens | Generate locally via `python -c "import secrets; print(secrets.token_hex(32))"` | `backend/.env` | **Mandatory** for live auth tokens | Login JWT issuance & protected route verification |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiration window in minutes (default: `60`) | Chosen policy value | `backend/.env` | Optional | Authenticated session lifetime |
| `CORS_ALLOW_ORIGINS` | Comma-separated web/Expo origin URLs allowed by CORS | Your local or hosted frontend origin(s) | `backend/.env` | Optional (has localhost `8081`/`19006`/`3000` defaults) | Expo Web & browser API calls |
| `BHASHINI_USER_ID` | BHASHINI account identifier for ULCA/Dhruva requests | BHASHINI / ULCA portal after Abhilekh approval (https://bhashini.gov.in) | `backend/.env` | Optional (returns `503` until set) | Live Telugu/English Speech-to-Text (`POST /voice/asr`) |
| `BHASHINI_ULCA_API_KEY` | ULCA authentication key for pipeline config & inference | BHASHINI / ULCA developer dashboard | `backend/.env` | Optional (returns `503` until set) | Live Speech-to-Text (`POST /voice/asr`) |
| `BHASHINI_INFERENCE_API_KEY` | Optional static Dhruva inference authorization value | BHASHINI / ULCA portal (if not auto-fetched via pipeline config) | `backend/.env` | Optional | Live Speech-to-Text (`POST /voice/asr`) |
| `BHASHINI_PIPELINE_ID` | Target ASR pipeline identifier for `te` / `en` | BHASHINI / ULCA pipeline catalog | `backend/.env` | Optional (returns `503` until set) | Live Speech-to-Text (`POST /voice/asr`) |
| `BHASHINI_PIPELINE_CONFIG_URL` | ULCA pipeline config endpoint URL | Default prefilled: `https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline` | `backend/.env` | Optional | Live Speech-to-Text (`POST /voice/asr`) |
| `BHASHINI_INFERENCE_URL` | Fallback Dhruva inference endpoint URL | Default prefilled: `https://dhruva-api.bhashini.gov.in/services/inference/pipeline` | `backend/.env` | Optional | Live Speech-to-Text (`POST /voice/asr`) |
| `VOICE_RATE_LIMIT_MAX_REQUESTS` | Max `/voice/asr` requests per user/IP window (default: `20`) | Chosen threshold for single-process deployment | `backend/.env` | Optional | `/voice/asr` sliding-window rate limiter |
| `VOICE_RATE_LIMIT_WINDOW_SECONDS` | Sliding-window duration in seconds (default: `60`) | Chosen threshold for single-process deployment | `backend/.env` | Optional | `/voice/asr` sliding-window rate limiter |

---

## 2. Frontend Environment (`frontend/.env`)

Template file: [frontend/.env.example](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/.env.example)

| Variable Name | Purpose | Where to Obtain / Choose Value | Where to Configure It | Mandatory / Optional | Dependent Features |
|---|---|---|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Base URL of the running FastAPI backend (no trailing slash) | **Web:** `http://127.0.0.1:8000` <br> **Android Emulator:** `http://10.0.2.2:8000` <br> **Wi-Fi Phone:** `http://<PC_LAN_IP>:8000` <br> **Release/Preview APK:** Deployed `https://<your-api-domain>` | `frontend/.env` (or EAS Build environment variables) | **Mandatory** for live backend API calls | All API requests (`api.ts`): auth, accounts, balance, transfers, history, business, QR match, voice ASR |

> **Important for Android APKs:** Never use `localhost` or `127.0.0.1` in `EXPO_PUBLIC_API_BASE_URL` when building an Android APK. Android `targetSdkVersion 34` (Expo SDK 51) also blocks cleartext `http://` traffic in release/preview APKs, so configure a live `https://` backend URL before running `eas build`.
