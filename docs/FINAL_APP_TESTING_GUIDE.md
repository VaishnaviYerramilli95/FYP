# Final App Testing Guide — SwarPay

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners  
**Application Name:** SwarPay  
**Integration Branch:** `integration/swarpay-final`

> **Academic Prototype Disclaimer:** SwarPay is an academic simulated UPI mobile application. All balances, accounts, UPI IDs, and transfers are stored in MongoDB Atlas. No real bank accounts, NPCI production APIs, or actual money transfers are connected.

---

## A. Prerequisites and Software Requirements

Before testing SwarPay end-to-end on your computer and Android smartphone, ensure you have:

1. **Python 3.10+** (verified in this repository with Python 3.14) — install from https://www.python.org/downloads/ (enable **Add Python to PATH** during installation).
2. **Node.js 18+ LTS or 20+ LTS** (includes `npm`) — install from https://nodejs.org/.
3. **Git** — for pulling `integration/swarpay-final`.
4. **MongoDB Atlas account** (free M0 cluster supports replica-set sessions needed for simulated ACID transfers).
5. **Android device** (for testing physical Camera QR scanning, Microphone recording, and Google Telugu TTS) or **Expo Web** in Chrome/Edge on Windows.
6. **Optional — BHASHINI Abhilekh Credentials** (only required when testing live speech-to-text transcription via the FastAPI proxy; all app flows remain testable via keyboard, quick buttons, and voice command navigation once text is supplied).

---

## B. Creating MongoDB Atlas and Configuring Environment Variables

### 1. Create the MongoDB Atlas Cluster
1. Sign in at https://cloud.mongodb.com and create a free **M0** cluster (M0 clusters run as replica sets, which FastAPI uses for `client.start_session()` transfers).
2. Go to **Database Access** -> **Add New Database User** -> create a username and password with **Read and write to any database** permissions.
3. Go to **Network Access** -> **Add IP Address** -> add your current IP address (or `0.0.0.0/0` temporarily for mobile/APK testing).
4. Go to **Database** -> **Connect** -> **Drivers (Python)** and copy the SRV connection string (`mongodb+srv://...`). Replace `<password>` with your database user password (URL-encode special characters like `@`, `#`, `!` if present).

### 2. Generate a JWT Secret Key
Run this command in PowerShell to create a strong random secret:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

### 3. Create `backend/.env` (Never Commit `.env`)
Copy the template from [backend/.env.example](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/.env.example):

```powershell
copy backend\.env.example backend\.env
```

Edit `backend/.env` with your actual values:

```env
MONGODB_URL=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority
DATABASE_NAME=swarpay_db
JWT_SECRET_KEY=<paste-generated-hex-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ALLOW_ORIGINS=http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006,http://127.0.0.1:19006,http://localhost:3000,http://127.0.0.1:3000
```

> **Path Reliability Note:** [env_loader.py](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/app/env_loader.py) loads `backend/.env` using an absolute path derived from the `backend/app/` directory, so running Uvicorn from either the repository root (`FYP/`) or inside `backend/` loads `backend/.env` reliably.

---

## C. Configuring BHASHINI Speech-to-Text Credentials

When your **BHASHINI Abhilekh** onboarding request (Manager Approval & CEO Approval) is complete on https://bhashini.gov.in / https://anuvaad.bhashini.gov.in, add these variables inside `backend/.env`:

```env
BHASHINI_USER_ID=<your-bhashini-user-id>
BHASHINI_ULCA_API_KEY=<your-ulca-api-key>
BHASHINI_INFERENCE_API_KEY=<your-inference-api-key-if-required>
BHASHINI_PIPELINE_ID=<your-asr-pipeline-id>
BHASHINI_PIPELINE_CONFIG_URL=https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline
BHASHINI_INFERENCE_URL=https://dhruva-api.bhashini.gov.in/services/inference/pipeline
```

- **Never put BHASHINI keys in `frontend/` or commit them to GitHub.** All speech recognition traffic passes through `POST /voice/asr` on the FastAPI backend.
- **If BHASHINI approval is still pending:** Leave the BHASHINI variables empty/unconfigured. `GET /voice/status` will safely return `"configured": false`, and `POST /voice/asr` will return HTTP `503` with a clear configuration message rather than faking speech transcription.

---

## D. Running the FastAPI Backend

Open PowerShell in the `FYP` repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify the backend in your browser or PowerShell:

1. Root info: `http://127.0.0.1:8000/` -> checks official project title and `"status": "Running"`.
2. App health: `http://127.0.0.1:8000/health` -> `"status": "Healthy"`.
3. MongoDB health: `http://127.0.0.1:8000/database-health` -> verifies `"database": "Connected"` (`Connected` vs `Disconnected` cleanly).
4. Voice proxy readiness: `http://127.0.0.1:8000/voice/status` -> shows `supported_languages: ["te", "en"]`, `max_audio_bytes: 5242880`, and `configured: true/false`.
5. Interactive API docs: `http://127.0.0.1:8000/docs`.

---

## E. Running the Frontend and Backend Together

In a second PowerShell window, navigate to `frontend/`:

```powershell
cd frontend
npm install
copy .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` in `frontend/.env` depending on how you are testing:

| Client Environment | Value for `EXPO_PUBLIC_API_BASE_URL` | Notes |
|---|---|---|
| Browser / Expo Web on same PC | `http://127.0.0.1:8000` | Fastest way to verify UI + live FastAPI + MongoDB API calls |
| Android Emulator | `http://10.0.2.2:8000` | `10.0.2.2` maps emulator localhost to your host PC |
| Physical Android Phone (Expo Go on Wi-Fi) | `http://<YOUR_PC_LAN_IP>:8000` | Find IP with `ipconfig` (e.g., `http://192.168.1.15:8000`); ensure Windows Firewall allows port `8000` |
| Standalone Android APK (`eas build`) | `https://<your-deployed-or-tunneled-backend>` | Must use reachable HTTPS URL; never `localhost` or `127.0.0.1` |

Start Expo:

```powershell
npx expo start
```

- Press `w` to open on Web, or scan the terminal QR code with **Expo Go** on Android.

---

## F. Step-by-Step Feature Testing Checklist

Test each module in order with the live backend running:

1. **Welcome & Language Persistence**
   - Launch app -> verify Welcome screen appears (not straight to Login).
   - Toggle **తెలుగు** <-> **English** -> verify all headings/buttons update immediately.
   - Reload the app -> verify selected language persists.
   - Tap **Listen / వినండి** -> verify Welcome narration reads in the selected language.
2. **User Registration & Authentication**
   - Tap **New User – Register**.
   - Test invalid inputs (short name, non-10-digit mobile, mismatched PIN) -> verify translated validation errors.
   - Fill valid details, explicitly choose **Personal** or **Business**, enter 4/6-digit PIN -> submit.
   - Verify 8-step **First-Time Tutorial** opens automatically.
   - Log out from Profile/Settings and log in via **Existing User – Login** -> verify returning user skips tutorial and lands directly on **Home**.
3. **8-Step Tutorial & Replay**
   - Step through **Previous** / **Next** / **Replay Voice** / **Skip Tutorial** / **Finish Tutorial**; verify reopenable from **Guidance**.
4. **Home Dashboard & Multiple Bank Accounts**
   - Verify priority order: large **Scan QR & Pay**, **Send Money**, **Check Balance**, **Transaction History**, conditional **Business Summary**, **Help Assistant**, **Guidance / Tutorial**, **Manage Accounts**.
   - Open **Manage Accounts** -> add a second account with type **Business** -> switch active account back and forth between **Personal** and **Business** -> confirm **Business Summary** tile appears ONLY when a **Business** account is active.
5. **PIN-Protected Balance Enquiry**
   - Open **Check Balance** -> confirm balance is hidden by default (`₹ ••••••`).
   - Enter wrong PIN -> verify clear error and balance remains hidden.
   - Enter correct PIN -> verify real backend balance reveals and **Speak Balance** reads it aloud only after explicit click.
6. **Send Money (Simulated UPI)**
   - Test Contacts lookup, manual 10-digit Mobile entry, and UPI ID lookup (`POST /transactions/lookup`).
   - Enter amount and optional note -> verify readback & explicit confirmation screen -> verify PIN prompt -> submit (`POST /transactions/send`).
   - Confirm balance updates immediately on sender & receiver accounts and duplicate submissions are rejected safely.
7. **Transaction History**
   - Open **Transaction History** -> verify newest-first sorting and incoming/outgoing badges.
   - Tap a transaction -> inspect detail view + tap **Speak Summary** in Telugu and English.
8. **QR Code Scanner & UPI Details**
   - Tap **Scan QR & Pay** -> grant camera permission -> scan a PhonePe / Google Pay / Paytm QR code (or choose a saved QR image from Gallery).
   - Verify **QrDetailsScreen** shows extracted Name, UPI ID, Amount (if present), Currency, Note, Status, and classifies **Personal / Business / Unknown** using verified metadata / own-account check without inventing missing bank numbers.
   - Test scanning non-UPI QR code -> verify clear rejection error.
   - Tap **Send Money to this UPI ID** -> confirm prefilled **SendMoneyScreen** still requires confirmation and PIN (never auto-pays).
9. **Business Account Dashboard & End-of-Day Voice Summary**
   - Switch active account to **Business** -> open **Business Summary**.
   - Verify Today's Income, Today's Expenses, Today's Net Balance, Transaction Count, and recent transactions load from `GET /business/summary/daily` in IST (`UTC+05:30`).
   - Tap **Read Summary Aloud** and test Business voice queries.
   - Switch back to **Personal** -> confirm Business Summary is hidden from Home and shows access restriction if opened directly.
10. **Telugu & English Voice Assistant & Help Chat**
    - Open **Voice Assistant** and tap microphone -> grant audio permission.
    - Without BHASHINI credentials, verify recording stops cleanly and displays the honest server `503` configuration message (never freezes mic lock).
    - With BHASHINI credentials configured, test Telugu and English commands (`"నా బ్యాలెన్స్ ఎంత?"`, `"రమ్యకు 500 రూపాయలు పంపించు"`, `"ఈరోజు వ్యాపార ఆదాయం ఎంత?"`, etc.).
    - Open **Help Assistant** -> tap quick topics, type a question, and confirm module shortcut buttons work.

---

## G. How to Verify Security and Safety Rules

- Inspect MongoDB `users` documents in Atlas -> verify `pin_hash` stores `$argon2id$...` and **never** plaintext `pin` or `confirm_pin`.
- Inspect FastAPI Uvicorn terminal output during login, register, verify-pin, balance, and send money -> verify PINs are never printed in logs.
- Try calling protected routes without `Authorization: Bearer <token>` -> verify HTTP `401`.
- Try passing another user's `account_id` or `transaction_id` -> verify HTTP `403`.
- Try negative/zero transfer amounts or insufficient funds -> verify HTTP `400`/`422` and unchanged account balances.
- Verify scanning a QR or issuing a voice send-money command never transfers funds without explicit UI confirmation and PIN entry.

---

## H. Running All Automated Tests

Run all verification commands from the repository root (`FYP/`):

```powershell
# 1. Python syntax verification
$env:PYTHONPATH="."; python -m py_compile backend/app/env_loader.py backend/app/main.py backend/app/database.py backend/app/auth.py backend/app/security.py backend/app/utils.py backend/app/routes/user_routes.py backend/app/routes/bank_account_routes.py backend/app/routes/transaction_routes.py backend/app/routes/business_routes.py backend/app/routes/voice_routes.py backend/app/schemas/user.py backend/app/schemas/bank_account.py backend/app/schemas/transaction.py backend/tests/test_backend_api.py backend/tests/test_business_routes.py backend/tests/test_voice_routes.py migrate_balances.py

# 2. Integrated FastAPI + E2E test suite (uses mocked FakeDb / FakeMongoClient)
$env:PYTHONPATH="."; python -m pytest backend/tests/test_backend_api.py -v

# 3. Business daily summary & own-account QR HTTP route tests
$env:PYTHONPATH="."; python backend/tests/test_business_routes.py

# 4. BHASHINI voice proxy HTTP route tests (uses mocked httpx.Client)
$env:PYTHONPATH="."; python backend/tests/test_voice_routes.py
```

Run frontend automated tests and build checks inside `frontend/`:

```powershell
cd frontend
npm test
npx tsc --noEmit
npx expo config --type public
npx expo export --platform web
```

---

## I. Building and Testing the Android APK

Before building an installable `.apk`, follow [ANDROID_BUILD_GUIDE.md](file:///C:/Users/vaish/OneDrive/Desktop/FYP/docs/ANDROID_BUILD_GUIDE.md):

1. Ensure `frontend/.env` has a reachable HTTPS `EXPO_PUBLIC_API_BASE_URL` (not `localhost`).
2. Run:
   ```powershell
   cd frontend
   eas login
   eas build -p android --profile preview
   ```
3. Install the downloaded `.apk` on Android, enable Google Speech Services **Telugu (`te-IN`)** voice output under Android TTS settings, and test physical Camera QR scanning, Microphone recording, and Contacts permissions.

---

## J. Common Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| `/database-health` says `"Disconnected"` | `backend/.env` missing or Atlas IP not allowlisted | Confirm `backend/.env` exists with `MONGODB_URL`, and add your PC's IP in Atlas Network Access |
| Simulated transfer returns transaction error on MongoDB | Local standalone MongoDB used instead of replica set | Use MongoDB Atlas (M0+ is already a replica set) because `POST /transactions/send` uses ACID sessions |
| Android phone gets "Server unreachable" | `EXPO_PUBLIC_API_BASE_URL` set to `localhost` or `127.0.0.1` | Set it to your HTTPS server URL or `http://<LAN_IP>:8000` (with firewall port 8000 open) |
| Release APK fails HTTP requests | Android 9+ blocks cleartext `http://` in APK builds | Deploy backend with HTTPS (or use Cloudflare Quick Tunnel / ngrok `https://...`) |
| Voice Assistant shows `503` on `/voice/asr` | BHASHINI credentials pending / not set in `backend/.env` | Add `BHASHINI_USER_ID`, `BHASHINI_ULCA_API_KEY`, `BHASHINI_PIPELINE_ID` once Abhilekh approves |
| App speaks English or warns Telugu voice unavailable | Phone lacks offline Telugu TTS voice data | Open Android **Settings -> Accessibility -> Text-to-speech output -> Install voice data -> Telugu (India)** |
| `pytest` blocked by Windows sandbox policy | Executing `pytest.exe` directly in restricted shell | Run `python -m pytest ...` instead of `pytest` |
