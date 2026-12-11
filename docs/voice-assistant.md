# SwarPay – Member 3 Telugu & English Voice Assistant Documentation

**Assigned Branch:** `feature/telugu-voice-assistant`  
**Scope:** Telugu (`te-IN`) & English (`en-IN`) Voice Recognition (BHASHINI ASR proxy + Web Speech fallback), Text-to-Speech (TTS), Rule-Based Intent Matching (11 intents), Voice Navigation, Voice-Assisted Form Input, and Voice Safety Controls.

---

## 1. Architecture Overview

```text
User Microphone (Native expo-av / Web MediaRecorder / Web Speech)
       │
       ▼
frontend/src/features/voice/speechRecognition.ts
       │  (when BHASHINI backend is configured)
       ▼
POST /voice/asr  ──►  backend/app/routes/voice_routes.py  ──►  BHASHINI ULCA Pipeline
       │                                                       (API keys kept on server)
       ▼
Recognized Transcript (te / en)
       │
       ├──► Navigation Mode: intentMatcher.ts (11 Intents + Confidence Guard)
       │         └─► VoiceAssistantScreen.tsx ─► Shared AppNavigator Routes
       │
       └──► Form Field Mode: InputField.tsx + VoiceActionButton.tsx + fieldParsers.ts
                 └─► Validates, fills non-secret field, speaks readback, confirms amount
```

### Key Frontend Files
- `frontend/src/features/voice/types.ts` — `VoiceCommandIntent` (11 intents + `UNKNOWN`), `VoiceCommandMatch`, `VoiceNavigationCallbacks`.
- `frontend/src/features/voice/intentMatcher.ts` — Rule-based Telugu & English intent matching with confidence threshold (`0.55`) and recipient/amount/language/account extraction.
- `frontend/src/features/voice/fieldParsers.ts` — Spoken Telugu & English amount parsers (digits + number words), mobile number parser (digits + Telugu/English digit words), UPI ID parser (`at` / `అట్` normalization), and recipient name parser (including Telugu dative suffix `-కు` / `-కి`).
- `frontend/src/features/voice/speechRecognition.ts` — Overlapping-recording lock, mic permission handling, empty/silent audio guard, BHASHINI proxy upload, Web Speech API fallback, and localized error mapping.
- `frontend/src/features/voice/VoiceAssistantScreen.tsx` — Voice command hub connected to shared navigation routes, language toggle, active account selection, and phrase tester.
- `frontend/src/components/VoiceActionButton.tsx` — Unified reusable `speak` / `listen` button with listening, processing, cancel, error, retry, and confirmation modal states.
- `frontend/src/components/InputField.tsx` — Inline microphone button on non-secret fields (never enabled on `isSecret` PIN fields).
- `frontend/src/services/speech.ts` & `frontend/src/context/LanguageContext.tsx` — Language-aware TTS (`te-IN` / `en-IN`), stop-before-speak overlap guard, and voice availability check.

### Key Backend Files
- `backend/app/routes/voice_routes.py` — `GET /voice/status` and `POST /voice/asr` proxy to BHASHINI ULCA Config & Inference APIs.
- `backend/app/main.py` — Registers `voice_router` and `CORSMiddleware`.
- `backend/.env.example` — Template of backend environment variable names (no real secrets).

---

## 2. BHASHINI Setup & Configuration (Beginner Guide)

SwarPay keeps all BHASHINI credentials strictly on the FastAPI backend so keys are never shipped in the mobile app or committed to GitHub.

### Required Backend Environment Variables
Copy `backend/.env.example` to `.env` in the repository root and fill in the values after your **BHASHINI Abhilekh** onboarding request receives Manager & CEO approval:

```env
BHASHINI_USER_ID=
BHASHINI_ULCA_API_KEY=
BHASHINI_INFERENCE_API_KEY=
BHASHINI_PIPELINE_ID=
BHASHINI_PIPELINE_CONFIG_URL=https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline
BHASHINI_INFERENCE_URL=https://dhruva-api.bhashini.gov.in/services/inference/pipeline
```

### What Each Value Does & Where to Get It
1. **`BHASHINI_USER_ID` (`userID`):** Your registered BHASHINI / ULCA account User ID. Found in the BHASHINI ULCA profile / API keys dashboard once approved (`https://bhashini.gov.in/` / `https://anuvaad-ulca.bhashini.gov.in/`).
2. **`BHASHINI_ULCA_API_KEY` (`ulcaApiKey`):** Secret key used by the backend to request the ASR model `pipelineInferenceAPIEndPoint` and `serviceId` from ULCA (`BHASHINI_API_KEY` is also accepted as an alias).
3. **`BHASHINI_INFERENCE_API_KEY`:** Inference authorization key (optional if returned dynamically in `pipelineInferenceAPIEndPoint.inferenceApiKey.value` from the ULCA config call, or provided directly in your BHASHINI portal).
4. **`BHASHINI_PIPELINE_ID`:** The MeitY/BHASHINI pipeline ID enabled for Telugu (`te`) and English (`en`) ASR on your approved Abhilekh application.

> **Current Status:** While Manager/CEO approval is pending, `GET /voice/status` returns `{"configured": false}` and `POST /voice/asr` returns HTTP `503` without fabricating transcripts.

---

## 3. Backend Voice Proxy API Reference

### `GET /voice/status` (Auth: None)
Response (`200 OK`):
```json
{
  "configured": false,
  "requires_auth": true,
  "provider": "bhashini",
  "supported_languages": ["te", "en"],
  "supported_audio_formats": ["wav", "webm", "m4a", "mp3", "ogg", "flac"],
  "max_audio_bytes": 5242880
}
```

### `POST /voice/asr` (Auth: Required – `Authorization: Bearer <token>`)
Protected with JWT auth (`get_current_user`) and a process-local per-user sliding-window rate limiter (20 requests / 60s by default; intended for a single-process academic deployment). Maximum decoded audio size is 5 MB. Optional `data:audio/...;base64,` prefixes are stripped and validated (including full RIFF/`fmt `/`data` structure for WAV files) before forwarding clean base64 to BHASHINI.

Request JSON:
```json
{
  "audio_base64": "<base64-encoded-audio>",
  "language": "te",
  "audio_format": "wav",
  "sampling_rate": 16000
}
```
Success Response (`200 OK`):
```json
{
  "transcript": "నా బ్యాలెన్స్ ఎంత",
  "language": "te",
  "provider": "bhashini"
}
```
Error Responses:
- `400 Bad Request` — Invalid base64, empty/too-short audio, or invalid WAV header.
- `401 Unauthorized` — Missing or invalid Bearer JWT token.
- `413 Payload Too Large` — Audio payload exceeds 5 MB.
- `422 Unprocessable Entity` — Invalid request schema (e.g., unsupported language/format).
- `429 Too Many Requests` — Per-user voice transcription rate limit exceeded.
- `502 Bad Gateway` — BHASHINI ULCA config or inference service returned an error or unreachable.
- `503 Service Unavailable` — BHASHINI credentials not configured in backend `.env`.
- `504 Gateway Timeout` — BHASHINI ASR request timed out.

---

## 4. Supported Languages & All 11 Intents

Supported languages: **Telugu (`te`, `te-IN`)** and **English (`en`, `en-IN`)**.

| Intent | Example Telugu Command | Example English Command | Action |
|---|---|---|---|
| `CHECK_BALANCE` | నా బ్యాలెన్స్ చూపించు / నా అకౌంట్ బ్యాలెన్స్ ఎంత? | Check my balance | Opens `Balance` screen (PIN required) |
| `SEND_MONEY` | రమ్యకు ఐదు వందల రూపాయలు పంపించాలి | Send 500 rupees to Ramya | Opens `SendMoney` with extracted fields (never auto-pays) |
| `TRANSACTION_HISTORY` | నా ట్రాన్సాక్షన్స్ చూపించు / నా లావాదేవీలు చూపించు | Show my transactions | Opens `TransactionHistory` |
| `OPEN_PROFILE` | నా ప్రొఫైల్ చూపించు | Open my profile | Opens `Profile` |
| `SCAN_QR` | క్యూఆర్ కోడ్ స్కాన్ చేయాలి | Scan QR code | Opens `ScanQR` |
| `BUSINESS_SUMMARY` | ఈరోజు వ్యాపార ఆదాయం ఎంత? | Show today's business summary | Opens `BusinessSummary` (Business accounts only) |
| `MANAGE_ACCOUNTS` | నా అకౌంట్స్ చూపించు | Manage my accounts | Opens `ManageAccounts` |
| `HELP` | సహాయం కావాలి | Open help | Opens `Help` |
| `OPEN_TUTORIAL` | ట్యుటోరియల్ మళ్లీ చూపించు | Open tutorial | Opens `Tutorial` |
| `CHANGE_LANGUAGE` | తెలుగులో మాట్లాడండి | Change language to Telugu | Switches language & confirms aloud |
| `SELECT_ACCOUNT` | బిజినెస్ అకౌంట్ ఎంచుకో | Select my business account | Switches active account or opens `ManageAccounts` |

---

## 5. Missing Member 2 Backend API Dependencies

| Capability | Method & Path | Request Schema | Response Schema | Auth | Owner | Blocks Member 3? |
|---|---|---|---|---|---|---|
| Mobile + PIN Auth | `POST /users/register`, `POST /users/login` | `{ phone, pin, ... }` | `{ access_token, ... }` | Public | Member 2 | Blocks live authenticated balance/send flows |
| PIN Verification | `POST /users/verify-pin` | `{ pin }` | `{ verified, message }` | Bearer JWT | Member 2 | Blocks Send Money PIN step |
| Balance Enquiry | `POST /accounts/balance` | `{ account_id?, pin }` | `{ balance, account_type, currency }` | Bearer JWT | Member 2 | Blocks live balance readback |
| Recipient Lookup | `POST /transactions/lookup` | `{ phone? \| upi_id? \| email? }` | `{ found, full_name, phone?, upi_id?, email? }` | Bearer JWT | Member 2 | Blocks voice recipient resolution by name/phone/UPI |
| Phone/UPI Transfer | `POST /transactions/send` | `{ receiver_phone?, receiver_upi_id?, amount, idempotency_key }` | `{ transaction_id, amount, status }` | Bearer JWT | Member 2 | Currently requires `receiver_email` only |
| Daily Business Filter | `GET /transactions/business/summary?period=today` | Query `period=today` | `{ today_income, today_expenses, net_balance, transaction_count, summary_date }` | Bearer JWT | Member 2 | Currently returns all-time totals only |
| Bank Account CRUD | `GET/POST /bank-accounts`, `PATCH /{id}/select`, `DELETE /{id}` | `{ display_name, account_type, account_number, upi_id? }` | `{ accounts, active_account_id }` | Bearer JWT | Member 2 | Local user-scoped fallback active until added |

---

## 6. How to Run & Test

### Frontend Checks & Unit Tests
```bash
cd frontend
npm install
npx tsc --noEmit
npm test
npx expo export --platform web
```

### Backend Checks & Voice Proxy Tests
```bash
python -m py_compile backend/app/main.py backend/app/routes/voice_routes.py
python backend/tests/test_voice_routes.py
```

### Current Limitations
- Live BHASHINI Telugu/English audio transcription requires approved `BHASHINI_*` credentials in backend `.env`.
- Android physical device microphone (`expo-av`), native `expo-speech` Telugu voice quality, camera, and phone contacts must be verified on an Android device/emulator via Expo Go (`npx expo start`).
