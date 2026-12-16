# Testing Report — SwarPay

**Official Project Title:** Voice-First UPI Assistant for Illiterate and Low-Literacy Users  
**Integration Branch:** `integration/swarpay-final`

> Automated backend route suites (`pytest`, `test_business_routes.py`, `test_voice_routes.py`) ran against FastAPI `TestClient` with an in-memory `FakeDb` / `FakeMongoClient` and mocked `httpx.Client` for BHASHINI ASR. Physical Android hardware (Fingerprint/Face prompt, Camera QR, Android mic, native `te-IN` TTS), live BHASHINI credentials, and EAS APK builds require external hardware/credentials and are reported honestly below.

---

## 1. Backend Verification Summary (All Executed & Passed)

| Suite | Command | Result | Scope Covered |
|---|---|---|---|
| Python Syntax Compilation | `python -m py_compile ...` | **Implemented and automated-tested** (Exit 0) | `env_loader.py`, `main.py`, `database.py`, `security.py`, `auth.py`, `utils.py`, `init_dev_balances.py`, schemas, all 5 route modules, all 3 test files, `migrate_balances.py` |
| Integrated FastAPI & E2E Pytest Suite | `$env:PYTHONPATH="."; python -m pytest backend/tests/test_backend_api.py -v` | **Implemented and automated-tested** (**11 passed, 0 failed**, mocked DB/BHASHINI) | Health endpoints, 401 token guards, Argon2 PIN registration & login, wrong PIN `verify-pin`, multi-account CRUD & cross-user 403 ownership, `₹25,000` Savings / `₹50,000` Current opening balances & persistence across login, biometric enroll/disable/login/payment authorization, PIN balance enquiry, lookup (`phone`/`upi_id`), **mandatory 4/6-digit transaction PIN enforcement**, simulated transfers + insufficient balance + invalid amount + self-transfer + idempotency replay/conflict, sorted history & detail isolation, own-account QR match, IST business summary, full E2E flow with `/voice/status` & `/voice/asr` (`503` unconfigured) |
| Business Daily Summary & QR Route HTTP Suite | `$env:PYTHONPATH="."; python backend/tests/test_business_routes.py` | **Implemented and automated-tested** (`ALL_FASTAPI_HTTP_BUSINESS_TESTS_PASSED`, Exit 0) | IST (`UTC+05:30`) midnight rollover, naive/aware UTC timestamps, failed tx exclusion, duplicate deduplication, `savings` account 403, ownership 403, invalid ID 400, missing ID 404, safe own-account QR match |
| Voice ASR Proxy HTTP Suite | `$env:PYTHONPATH="."; python backend/tests/test_voice_routes.py` | **Implemented and automated-tested** (`ALL_FASTAPI_HTTP_VOICE_TESTS_PASSED`, Exit 0, mocked `httpx.Client`) | `/voice/status` secret safety, 401 unauthenticated rejection, 503 missing credentials, 422 schema validation, 400 invalid base64 & malformed RIFF/`fmt `/`data` WAV containers, 413 5 MB payload cap, mocked BHASHINI 200 transcript & data URI normalization, 504 timeout, 502 upstream error, 429 process-local rate limit |

---

## 2. Frontend Verification Summary (All Executed & Passed)

| Check | Command (`cd frontend`) | Result | Scope Covered |
|---|---|---|---|
| Voice Assistant Unit Tests | `npm test` (`tests/voiceAssistant.test.ts`) | **`ALL_SWARPAY_UNIT_TESTS_PASSED`** (Exit 0) | All Telugu & English voice intents (`CHECK_BALANCE`, `SEND_MONEY`, `TRANSACTION_HISTORY`, `OPEN_PROFILE`, `SCAN_QR`, `BUSINESS_SUMMARY`, `MANAGE_ACCOUNTS`, `HELP`, `OPEN_TUTORIAL`, `CHANGE_LANGUAGE`, `SELECT_ACCOUNT`, `OPEN_HOME`), Telugu/English spoken amounts, phone & UPI parsers, unclear prompt fallback, navigation dispatcher safety |
| QR & Business Unit Tests | `npm test` (`tests/qrBusiness.test.ts`) | **`ALL_QR_BUSINESS_UNIT_TESTS_PASSED`** (Exit 0) | PhonePe, Google Pay, Paytm & standard UPI QR decoding, fixed/omitted amounts, notes, URL-decoded names, invalid scheme/PA/amount/currency rejection, duplicate scan cooldown guard, safe Personal/Business/Unknown classification, IST daily totals, failed tx exclusion, bilingual business speech formatting |
| TypeScript Type Check | `npx tsc --noEmit --noUnusedLocals --noUnusedParameters` | **Implemented and automated-tested** (Exit 0) | Strict TypeScript validation across every screen, context, navigation route, component, bank logo registry, and biometric service with zero unused locals/parameters |
| Expo SDK 51 Public Config Check | `npx expo config --type public` | **Implemented and automated-tested** (Exit 0) | Validated Android package `com.swarpay.app`, SDK `51.0.0`, `expo-camera`, `expo-image-picker`, and `expo-local-authentication` plugins, and Android `USE_BIOMETRIC`/`USE_FINGERPRINT` permissions |
| Expo Web Production Export | `npx expo export --platform web --output-dir .expo/verify-web-dist` | **Implemented and automated-tested** (`App exported to: .expo/verify-web-dist`) | Metro bundled 652 modules (`1.63 MB` JS bundle + 36 asset files including all 13 Indian bank PNG logos) with zero unresolved imports |

---

## 3. Verification Classification Breakdown

- **Implemented and automated-tested:** Backend health, auth/Argon2 PIN, multi-account CRUD, PIN-protected balance, lookup/transfer/idempotency/history, own-account QR match, IST business dashboard, BHASHINI proxy HTTP status/validation/error guards (`TestClient` with `FakeDb`/`FakeMongoClient` and mocked `httpx`), bilingual voice intents & parsers, QR URI parser/classifier, IST business calculations, `tsc --noEmit`, `expo config`, and `expo export --platform web`.
- **Implemented but awaiting external credentials:**
  - **Live BHASHINI Speech-to-Text API:** `BHASHINI_USER_ID`, `BHASHINI_ULCA_API_KEY`, `BHASHINI_INFERENCE_API_KEY`, `BHASHINI_PIPELINE_ID` awaiting Abhilekh Manager & CEO approval (`GET /voice/status` confirms `configured: false`; `POST /voice/asr` returns `503`).
  - **Live MongoDB Atlas Cluster Availability:** Atlas M0 `MONGODB_URL` connectivity depends on the live Atlas cluster primary election and active IP allowlist (a workspace ping observed `ReplicaSetNoPrimary` during a transient secondary-only window; all automated backend suites ran against mocked `FakeDb` / `FakeMongoClient`).
  - **Physical Android Fingerprint / Face Biometric Prompt (`expo-local-authentication`)** (no physical Android biometric sensor attached).
  - **EAS Android APK Cloud / Gradle Artifact:** Configuration ready in [frontend/app.json](../frontend/app.json) and [frontend/eas.json](../frontend/eas.json); APK build requires Expo account (`eas login`) and reachable backend URL.
- **Implemented but awaiting physical-device verification:**
  - **Physical Android Camera (`CameraView`), Torch Hardware & Gallery Image QR Decoding (`scanFromURLAsync`)** (no Android emulator/`adb` hardware attached).
  - **Physical Android Microphone Recording (`expo-av`) & Native Telugu (`te-IN`) TTS Voice Output** (no physical Android device attached).
- **Future Scope (Deferred):**
  - **Trusted-Contact Alert Functionality:** Intentionally deferred to a future development phase outside current release requirements.
