# Testing Report — SwarPay

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners  
**Integration Branch:** `integration/swarpay-final`

> All automated backend tests ran against FastAPI `TestClient` with an in-memory `FakeDb` / `FakeMongoClient` (mocking MongoDB collections and replica-set sessions) and mocked `httpx.Client` for BHASHINI ASR. Physical Android hardware, live MongoDB Atlas clusters, and live BHASHINI credentials were **not** run in this workspace and are reported honestly below.

---

## 1. Backend Verification Summary (All Executed & Passed)

| Suite | Command | Result | Scope Covered |
|---|---|---|---|
| Python Syntax Compilation | `python -m py_compile ...` (all 16 backend source & test files) | **Passed (Exit 0)** | `main.py`, `database.py`, `security.py`, `auth.py`, `utils.py`, schemas, all 5 route modules, all 3 test files |
| Integrated FastAPI & E2E Pytest Suite | `$env:PYTHONPATH="."; python -m pytest backend/tests/test_backend_api.py -v` | **8 passed, 0 failed** (`3.67s`) | Health endpoints, 401 token guards, Argon2 PIN registration & login, wrong PIN `verify-pin`, multi-account CRUD & cross-user 403 ownership, PIN balance enquiry, lookup (`phone`/`upi_id`), simulated transfers + insufficient balance + invalid amount + self-transfer + idempotency replay/conflict, sorted history & detail isolation, own-account QR match, IST business summary, full 16-step integrated E2E flow with `/voice/status` & JWT-protected `/voice/asr` (503 unconfigured) |
| Member 4 Business HTTP Suite | `$env:PYTHONPATH="."; python backend/tests/test_business_routes.py` | **`ALL_FASTAPI_HTTP_BUSINESS_TESTS_PASSED`** (Exit 0) | IST (`UTC+05:30`) midnight rollover, naive/aware UTC timestamps, failed tx exclusion, duplicate deduplication, personal account 403, ownership 403, invalid ID 400, missing ID 404, safe own-account QR match |
| Member 3 Voice ASR Proxy HTTP Suite | `$env:PYTHONPATH="."; python backend/tests/test_voice_routes.py` | **`ALL_FASTAPI_HTTP_VOICE_TESTS_PASSED`** (Exit 0) | `/voice/status` secret safety, 401 unauthenticated rejection, 503 missing credentials, 422 schema validation, 400 invalid base64 & malformed RIFF/`fmt `/`data` WAV containers, 413 5 MB payload cap, mocked BHASHINI 200 transcript & data URI normalization, 504 timeout, 502 upstream error, 429 process-local rate limit |

---

## 2. Frontend Verification Summary (All Executed & Passed)

| Check | Command (`cd frontend`) | Result | Scope Covered |
|---|---|---|---|
| Voice Assistant Unit Tests | `npm test` (`tests/voiceAssistant.test.ts`) | **`ALL_SWARPAY_UNIT_TESTS_PASSED`** (Exit 0) | All Telugu & English voice intents (`CHECK_BALANCE`, `SEND_MONEY`, `TRANSACTION_HISTORY`, `OPEN_PROFILE`, `SCAN_QR`, `BUSINESS_SUMMARY`, `MANAGE_ACCOUNTS`, `HELP`, `OPEN_TUTORIAL`, `CHANGE_LANGUAGE`, `SELECT_ACCOUNT`, `OPEN_HOME`), Telugu/English spoken amounts, phone & UPI parsers, unclear prompt fallback, navigation dispatcher safety |
| QR & Business Unit Tests | `npm test` (`tests/qrBusiness.test.ts`) | **`ALL_QR_BUSINESS_UNIT_TESTS_PASSED`** (Exit 0) | PhonePe, Google Pay, Paytm & standard UPI QR decoding, fixed/omitted amounts, notes, URL-decoded names, invalid scheme/PA/amount/currency rejection, duplicate scan cooldown guard, safe Personal/Business/Unknown classification, IST daily totals, failed tx exclusion, bilingual business speech formatting |
| TypeScript Type Check | `npx tsc --noEmit` | **Passed (Exit 0)** | Strict TypeScript validation across every screen, context, navigation route, component, and service |
| Expo SDK 51 Public Config Check | `npx expo config --type public` | **Passed (Exit 0)** | Validated Android package `com.swarpay.app`, SDK `51.0.0`, `expo-camera` & `expo-image-picker` plugins, and Android permissions |
| Expo Web Production Export | `npx expo export --platform web` | **Passed (`App exported to: dist`)** | Metro bundled 631 modules (`1.58 MB` JS bundle + 23 icon/asset files) with zero unresolved imports |

---

## 3. Items Not Verified in This Environment (Hardware / External Dependencies)

- **Physical Android Camera (`CameraView`), Torch Hardware & Gallery Image QR Decoding (`scanFromURLAsync`)**: **NOT EXECUTED ON PHYSICAL DEVICE** (no Android emulator/`adb` hardware attached).
- **Physical Android Microphone Recording (`expo-av`) & Native Telugu (`te-IN`) TTS Voice Output**: **NOT EXECUTED ON PHYSICAL DEVICE**.
- **Live BHASHINI Speech-to-Text API**: **BLOCKED BY PENDING CREDENTIALS** (`BHASHINI_USER_ID`, `BHASHINI_ULCA_API_KEY`, `BHASHINI_INFERENCE_API_KEY`, `BHASHINI_PIPELINE_ID` awaiting Abhilekh Manager & CEO approval).
- **Live MongoDB Atlas Connectivity & Multi-Document Replica-Set Commit**: **NOT EXECUTED** in CI sandbox because `.env` (`MONGODB_URL`) is not stored in Git; verified structurally and through `FakeDb` + `FakeMongoClient` session mocks.
- **EAS Android APK Cloud / Gradle Compilation**: Configuration ready in [app.json](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/app.json) and [eas.json](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/eas.json); APK artifact generation requires Expo account (`eas login`) and target backend URL.
