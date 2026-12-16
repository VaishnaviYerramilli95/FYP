# Final App Testing Guide — SwarPay

**Official Project Title:** Voice-First UPI Assistant for Illiterate and Low-Literacy Users  
**Application Name:** SwarPay  
**Integration Branch:** `integration/swarpay-final`

> **Academic Simulated UPI Prototype:** SwarPay simulates all bank accounts, UPI IDs, balances, and money transfers inside MongoDB Atlas. No real bank accounts, NPCI production rails, or real financial transactions are executed.

---

## A. Initial Setup

### 1. Required Software (Windows Laptop)
1. **Python 3.10+** (verified in this project with Python 3.14) — https://www.python.org/downloads/ (check **Add Python to PATH** during install).
2. **Node.js 18+ LTS or 20+ LTS** (includes `npm`) — https://nodejs.org/.
3. **Git** — https://git-scm.com/downloads.
4. **MongoDB Atlas account** — free M0 cluster at https://cloud.mongodb.com (M0 runs as a replica set, required for ACID transfers).

### 2. Android Phone Preparation
1. Install **Expo Go** from the Google Play Store (for rapid LAN/tunnel development testing) OR prepare to sideload the built `.apk` (see Section I).
2. Enable **Telugu (`te-IN`)** offline speech output: Open Android **Settings -> Accessibility (or System -> Languages) -> Text-to-speech output -> Preferred engine (Google Speech Services) -> Install voice data -> Telugu (India)**.
3. Ensure your Windows laptop and Android phone are on the same Wi-Fi network (for local LAN testing).

### 3. Project Installation
Open PowerShell on your laptop:

```powershell
git clone https://github.com/VaishnaviYerramilli95/FYP.git
cd FYP
git checkout integration/swarpay-final

# Python virtual environment & backend packages
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Frontend dependencies
cd frontend
npm install
cd ..
```

---

## B. Backend Startup

### 1. Create `backend/.env`
Copy [backend/.env.example](../backend/.env.example) to `backend/.env` (never commit `backend/.env`):

```powershell
copy backend\.env.example backend\.env
```

Generate a JWT secret key in PowerShell:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Edit `backend/.env` and fill:
- `MONGODB_URL`: SRV string from Atlas -> **Database -> Connect -> Drivers (Python)**. URL-encode special characters in your password if needed, and allow your PC's IP in Atlas **Network Access**.
- `DATABASE_NAME`: `swarpay_db`
- `JWT_SECRET_KEY`: paste the 64-char hex string generated above.
- `ACCESS_TOKEN_EXPIRE_MINUTES`: `60`
- `CORS_ALLOW_ORIGINS`: keep the default Expo/Web localhost list or add your web URL.
- **BHASHINI keys (optional initially):** leave empty until your BHASHINI Abhilekh approval is granted.

> **Path Reliability:** [backend/app/env_loader.py](../backend/app/env_loader.py) loads `backend/.env` using an absolute path, so starting Uvicorn from the repository root (`FYP/`) or inside `backend/` works reliably without overwriting already-exported OS environment variables.

### 2. Start FastAPI and Verify Health
From the `FYP/` root directory with `.venv` active:

```powershell
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify in your browser on the laptop:
1. Root endpoint: `http://127.0.0.1:8000/` -> confirms `"status": "Running"` and the official project title.
2. Backend health: `http://127.0.0.1:8000/health` -> confirms `"status": "Healthy"`.
3. MongoDB connectivity: `http://127.0.0.1:8000/database-health` -> confirms `"database": "Connected"`. (If `"Disconnected"`, fix `MONGODB_URL` or Atlas IP allowlist before continuing.)
4. Swagger interactive API docs: `http://127.0.0.1:8000/docs`.

---

## C. Frontend Startup

### 1. Configure `frontend/.env`
Copy [frontend/.env.example](../frontend/.env.example) to `frontend/.env`:

```powershell
copy frontend\.env.example frontend\.env
```

Find your laptop's Wi-Fi IPv4 address if testing on a physical Android phone:

```powershell
ipconfig
```

Set `EXPO_PUBLIC_API_BASE_URL` in `frontend/.env`:
- **Expo Web on same laptop:** `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`
- **Android Emulator:** `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000`
- **Physical Android phone via Expo Go on same Wi-Fi:** `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000` (example: `http://192.168.1.15:8000`)

### 2. Start Expo
In a second PowerShell window:

```powershell
cd frontend
npx expo start
```

- Press **`w`** to test on Web in Chrome/Edge, OR scan the QR code in the **Expo Go** Android app.
- **Physical Phone Network Troubleshooting:**
  - Confirm `uvicorn` was launched with `--host 0.0.0.0` (not `127.0.0.1`).
  - Open `http://<YOUR_PC_LAN_IP>:8000/health` in your phone's browser first; if it times out, allow port `8000` in Windows Defender Firewall or run an HTTPS tunnel (`cloudflared tunnel --url http://127.0.0.1:8000`) and put that `https://...` URL in `frontend/.env`.

---

## D. Feature-by-Feature Manual Testing Checklist

Run this ordered end-to-end test using two demo accounts (**User A** and **User B**):

1. **Welcome & Language Persistence**
   - **What to tap:** Open SwarPay freshly -> tap **తెలుగు** -> close/reload app -> reopen.
   - **Enter:** None.
   - **Expected result:** App starts on Welcome screen (not straight to Login), all text switches to Telugu script, **తెలుగు** persists across reload, and **Listen / వినండి** speaks in Telugu.
   - **Failure sign:** App opens on Login immediately, mixes languages, or resets to English after reload.

2. **New User Registration, Bank Picker & PIN Security**
   - **What to tap:** Tap **New User – Register**, tap **Select Bank** -> choose a bank (e.g., `State Bank of India`), confirm Account Holder Name, select **Savings Account**, submit.
   - **Enter:** Full Name `Ramaiah`, Mobile `9000011111`, PIN `1234`, Confirm PIN `1234`, Account Number `110022003344`, UPI `ramaiah@swarpay`.
   - **Expected result:** Backend creates user + linked Savings Account initialized to **₹25,000.00**, speaks `"Registration successful"` in active language, opens the **8-Step Tutorial**. Atlas shows `pin_hash` (`$argon2id$...`), never plaintext `1234`.
   - **Failure sign:** Tutorial skipped for first-time user, wrong opening balance, or plaintext PIN visible anywhere.

3. **8-Step First-Time Tutorial & Replay**
   - **What to tap:** Tap **Next**, **Previous**, **Replay Voice**, then **Finish Tutorial** (also verify **Skip Tutorial**).
   - **Enter:** None.
   - **Expected result:** Navigates across all 8 accessible slides with Telugu/English voice readback, lands on Home on Finish, and remains reopenable later from **Guidance**.
   - **Failure sign:** Dead buttons, stuck audio playback between slides, or tutorial repeating again on login.

4. **Login (PIN + Biometric) & Home Dashboard**
   - **What to tap:** Open **Profile** -> **Logout** -> **Existing User – Login** -> Login. Optionally open **Settings** -> enable **Fingerprint / Face Login** and re-test biometric sign-in.
   - **Enter:** Mobile `9000011111`, PIN `1234`. (Also test Show/Hide PIN toggle.)
   - **Expected result:** Logs in cleanly, skips first-time tutorial, lands on **Home** showing Profile icon & Language switcher top-right, active bank card with original bank logo & live balance (`₹25,000.00`), **Scan QR & Pay**, **Send Money**, **Check Balance**, **Transaction History**, **Help Assistant**, **Guidance**, **Manage Accounts** — and **NO Business Summary** tile (because active account is Savings).
   - **Failure sign:** Business Summary shown while Savings account is active.

5. **Multiple Bank Accounts (Explicit Savings / Current Selection)**
   - **What to tap:** Tap **Manage Accounts** -> choose a bank (e.g., `HDFC Bank`) -> enter Account Holder Name -> choose **Current Account** -> **Add Account** -> switch active account between **Savings** and **Current** -> test **Remove Account** confirmation.
   - **Enter:** Bank `HDFC Bank`, Account Holder `Ramaiah`, Account Number `550066007788`, UPI `kirana@swarpay`, Type `Current Account`.
   - **Expected result:** New Current Account appears with HDFC logo and **₹50,000.00** opening balance; switching to Current shows **Business Summary** on Home and updates displayed balance immediately; switching to Savings hides Business Summary again.
   - **Failure sign:** Business features shown for Savings or login resetting existing balances.

6. **Hidden PIN-Protected Balance Enquiry**
   - **What to tap:** Tap **Check Balance** -> verify balance displays `₹ ••••••` -> tap **Verify PIN & Reveal Balance** -> tap **Speak Balance**.
   - **Enter:** PIN `1234` (test wrong PIN `9999` first).
   - **Expected result:** Wrong PIN keeps balance hidden with an error; correct PIN reveals the account's live server balance (`₹25,000.00` for Savings or `₹50,000.00` for Current). For older legacy accounts created with ₹0.00 during development, run `python -m backend.app.init_dev_balances` on the server (never automatically reset during login). Speak Balance reads the revealed amount aloud only when tapped.
   - **Failure sign:** Balance visible before PIN, wrong PIN revealing balance, or automatic PIN readback.

7. **Send Money (Contacts, Mobile Number, UPI ID — PIN or Biometric Auth)**
   - Register a second test account **User B** (Mobile `9000022222`, UPI `ramya@swarpay`) so real lookup & transfers can complete.
   - **What to tap:** Sign in as User A -> tap **Send Money** -> test recipient via **Mobile Number** (`9000022222`) or **UPI ID** (`ramya@swarpay`) or **Contacts** -> verify recipient -> enter Amount `250` & optional note `Vegetables` -> **Review & Read Aloud** -> choose **Pay using UPI PIN** or **Pay using Biometrics** (on enrolled hardware).
   - **Expected result:** Lookups show User B's name (`POST /transactions/lookup`); readback speaks recipient and amount; confirmation + PIN or device biometric verification are mandatory; after confirmation, sender debit (`-250`) and receiver credit (`+250`) update in MongoDB, Home balance refreshes automatically, followed by spoken confirmation.
   - **Failure sign:** Transfer executing without confirmation/PIN/biometrics, wrong account debited, or double debit on double-tap.

8. **Transaction History & Detail Readback**
   - **What to tap:** Open **Transaction History** -> tap the `₹250` transaction -> tap **Speak Summary** -> close modal.
   - **Expected result:** Shows newest-first transactions scoped to active account (`Sent` for User A, `Received` for User B), full ID/date/note details, and bilingual spoken summary.

9. **Profile, Settings & Help Assistant**
   - **What to tap:** Open **Profile** -> verify name/mobile/accounts -> open **Settings** -> toggle language -> open **Help Assistant** -> tap a quick topic & test module shortcut button -> **Logout**.
   - **Expected result:** Clean navigation, rule-based Help clearly labeled, quick links open target modules, and Logout clears stored JWT session.

---

## E. Telugu Voice Testing

1. **Permissions & Configuration Check:** Verify `GET http://127.0.0.1:8000/voice/status` returns `supported_languages: ["te", "en"]`. Without BHASHINI keys in `backend/.env`, `configured` is `false` and `POST /voice/asr` honestly returns `503` (see Section B to add keys once Abhilekh approves).
2. **Microphone Test:** Tap the microphone button on **Voice Assistant** or **Home** -> accept Android Microphone permission (`RECORD_AUDIO`). Verify **Cancel** releases the mic immediately without leaking audio locks.
3. **Example Telugu Commands (test via live mic once BHASHINI is configured, or test command bar / intent parser unit suite):**
   - `"నా బ్యాలెన్స్ ఎంత?"` -> opens **Balance** screen (never speaks balance without PIN).
   - `"రమ్యకు ఐదు వందల రూపాయలు పంపించాలి"` -> opens **Send Money** prefilled with amount `500` and asks confirmation (never auto-sends).
   - `"నా ట్రాన్సాక్షన్స్ చూపించు"` -> opens **Transaction History**.
   - `"క్యూఆర్ కోడ్ స్కాన్ చేయాలి"` -> opens **Scan QR**.
   - `"ఈరోజు వ్యాపార ఆదాయం ఎంత?"` -> opens **Business Summary** (if Business account selected).
   - `"నా ఖాతాలు చూపించు"` / `"సహాయం కావాలి"` / `"ట్యుటోరియల్ మళ్లీ చూపించు"`.
4. **Native Telugu TTS Check:** Tap **Listen** or **Speak Summary** while language is **తెలుగు**. Confirm Android speaks Telugu using the Google `te-IN` voice pack and does **not** fall back silently to English text-reading.

---

## F. QR Testing

1. **Generate Safe Sample UPI Test QRs:** Create QR images on your PC (e.g., an offline QR generator or Python `qrcode`) with **only test payloads**:
   - Standard/PhonePe/Paytm style URI: `upi://pay?pa=ramya@swarpay&pn=Ramya%20Store&cu=INR`
   - Fixed amount URI: `upi://pay?pa=ramya@swarpay&pn=Ramya%20Store&am=150&cu=INR&tn=Groceries`
   - Own account URI (matching your logged-in UPI ID): `upi://pay?pa=ramaiah@swarpay&pn=Ramaiah&cu=INR`
   - Merchant code URI: `upi://pay?pa=shop@paytm&pn=Kirana%20Shop&mc=5411&cu=INR`
   - Invalid QR: `https://example.com` or plain `"hello world"`
2. **Camera Scan Test:** Open **Scan QR & Pay** -> allow `CAMERA` permission -> point at QR frame (test Flashlight toggle on/off).
3. **Gallery Scan Test:** Tap **Choose QR from Gallery** -> allow photos permission -> pick saved test QR image.
4. **Verify QrDetailsScreen:**
   - Displays exact `Payee Name`, `UPI ID`, `Amount` (or `Not specified`), `Currency`, `Note`, and `Status: Valid UPI QR`.
   - Never invents missing Bank Name / IFSC / Mobile / Account Number (displays `Not available`).
   - Account Type shows **Personal/Business** ONLY when verified by own-account match (`GET /business/qr/own-account-match`) or non-`0000` merchant code (`mc`), otherwise **Unknown**.
   - Invalid QR displays an error message without opening details.
   - Verify scanning **never** pays automatically; tapping **Send Money to this UPI ID** pre-fills **SendMoneyScreen** and still requires confirmation + PIN.

---

## G. Business Testing

1. Add or select an active **Business** account (`account_type = "business"`).
2. Perform 1+ incoming transfer (receive `₹500` into Business account from User B) and 1 outgoing transfer (`₹150` from Business account).
3. Open **Business Summary** from Home:
   - Verify **Today's Income** (`₹500.00`), **Today's Expenses** (`₹150.00`), **Net Balance** (`₹350.00`), and **Transactions Today** (`2`) use the current Indian Standard Time (`IST`, `UTC+05:30`) date.
   - Tap **Read Summary Aloud** in both **English** and **తెలుగు** -> confirm exact spoken income/expenses/net match.
4. Switch active account to **Personal** -> confirm **Business Summary** disappears from Home and shows access restriction if navigated to manually.

---

## H. Error Testing Scenarios

| Scenario | Trigger | Expected SwarPay Behavior |
|---|---|---|
| Wrong PIN | Enter `9999` on Balance or Send Money | Rejects with clear error; Balance remains hidden; Send Money aborts without debit; JWT session stays active |
| Invalid Mobile Number | Enter `12345` in Register / Login / Send Money | Inline translated validation error (`10 digits required`) before API call |
| Invalid UPI ID | Enter `invalidupi` without `@` | Inline validation error; lookup/QR rejection prevents submission |
| Insufficient Balance | Try sending more than active account balance | Backend returns `400`; balances remain unchanged; error spoken/displayed |
| Network Disconnected | Enable Airplane Mode on phone & tap Balance/Send | Clean "Unable to reach the SwarPay server" error; no crash or freeze |
| Backend Stopped | Stop `uvicorn` (`Ctrl+C`) & attempt login | Server unreachable error message with retry option |
| Database Disconnected | Pause cluster / wrong `MONGODB_URL` -> check `/database-health` | Backend returns `"Disconnected"` (`503` on DB routes) cleanly without crashing Uvicorn |
| Missing BHASHINI Credentials | Tap voice mic when `BHASHINI_*` vars are blank | Recording cleans up and screen shows clear `503` configuration message — never fakes transcription |
| Invalid QR Code | Scan `https://example.com` | Shows Invalid QR rejection message; never treats URL as UPI payment |
| Unauthorized API Request | Call `/bank-accounts` or `/business/summary/daily` without `Authorization` header | Returns HTTP `401 Unauthorized` |

---

## I. Android APK Build & Device Testing

See [ANDROID_BUILD_GUIDE.md](ANDROID_BUILD_GUIDE.md) for full details:

1. Deploy FastAPI (`uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`) behind an HTTPS URL (cloud host or Cloudflare/ngrok tunnel).
2. Set `frontend/.env`:
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://<your-https-backend-domain>
   ```
3. Build the installable preview APK via Expo EAS:
   ```powershell
   cd frontend
   npm install -g eas-cli
   eas login
   eas build -p android --profile preview
   ```
4. Download the generated `.apk`, install on Android, grant Camera / Microphone / Contacts permissions, enable Telugu (`te-IN`) Google TTS, and repeat Sections D–H on the standalone APK.

---

## J. Troubleshooting

| Problem | Cause | Solution |
|---|---|---|
| `backend/.env` settings appear ignored | Wrong `.env` path or edits made without restarting Uvicorn | Verify file is `FYP\backend\.env` and restart `uvicorn` cleanly |
| MongoDB `TransactionNumbers are only allowed on a replica set member` | Running local standalone `mongod` instead of Atlas replica set | Use a MongoDB Atlas cluster (`mongodb+srv://...`) |
| `MongoDB` connection timeout at startup | PC's public IP missing from Atlas Network Access | Add current IP (or `0.0.0.0/0` during testing) in Atlas -> **Network Access** |
| Phone fails to connect to PC backend | Used `localhost` in `frontend/.env` or Windows Firewall blocks port `8000` | Use `http://<PC_LAN_IP>:8000` or HTTPS tunnel, and allow TCP `8000` in Windows Firewall |
| Release APK blocks `http://` requests | Android 9+ forbids cleartext HTTP in release/preview APKs | Deploy backend behind `https://` before running `eas build` |
| Telugu TTS speaks with English accent or stays silent | Offline Telugu voice pack missing on phone | Download **Telugu (India)** voice data under Android Text-to-Speech settings |
| `/voice/asr` returns HTTP `503` | BHASHINI credentials pending Abhilekh approval | Add approved `BHASHINI_*` variables to `backend/.env` and restart backend |
| `pytest` command fails with Access Denied in PowerShell | Executing wrapper executable directly in restricted shell | Run `python -m pytest backend/tests/test_backend_api.py -v` instead |
