# Environment Setup Guide — SwarPay

**Official Project Title:** Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners

No actual credentials are stored in Git. Copy the `.env.example` templates locally to `.env` before running against live external services.

---

## 1. Backend Environment (`backend/.env`)

Template file: [backend/.env.example](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/.env.example)

| Service / Purpose | Variable Name | Example / Format | Required to Run App? |
|---|---|---|---|
| MongoDB Atlas | `MONGODB_URL` | `mongodb+srv://user:pass@cluster.mongodb.net/?retryWrites=true&w=majority` | Yes for live persistence & transfers (tests run with mocked DB). Loaded reliably via [env_loader.py](file:///C:/Users/vaish/OneDrive/Desktop/FYP/backend/app/env_loader.py) from `backend/.env` regardless of launch working directory. |
| MongoDB Atlas | `DATABASE_NAME` | `swarpay_db` | Optional (defaults to `swarpay_db`) |
| JWT Auth | `JWT_SECRET_KEY` | Random 32+ character hex secret | Yes for issuing/verifying JWTs |
| JWT Auth | `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Optional (defaults to `60`) |
| CORS | `CORS_ALLOW_ORIGINS` | Comma-separated Expo/Web URLs | Optional (has localhost Expo defaults) |
| BHASHINI ASR | `BHASHINI_USER_ID` | Obtained after BHASHINI Abhilekh / ULCA onboarding approval | Optional (app works with keyboard/UI fallback; `/voice/asr` returns `503` until configured) |
| BHASHINI ASR | `BHASHINI_ULCA_API_KEY` | ULCA API key from BHASHINI developer dashboard | Same as above |
| BHASHINI ASR | `BHASHINI_INFERENCE_API_KEY` | Optional if auto-fetched via Pipeline Config, or static Dhruva inference key | Same as above |
| BHASHINI ASR | `BHASHINI_PIPELINE_ID` | Telugu/English ASR Pipeline ID from BHASHINI portal | Same as above |
| BHASHINI ASR | `BHASHINI_PIPELINE_CONFIG_URL` | `https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline` | Optional (default provided) |
| BHASHINI ASR | `BHASHINI_INFERENCE_URL` | `https://dhruva-api.bhashini.gov.in/services/inference/pipeline` | Optional (default provided) |

### Where to Obtain Credentials

1. **MongoDB Atlas:** Create an M0 free-tier replica-set cluster at https://cloud.mongodb.com -> configure **Database Access** user + **Network Access** IP allowlist -> copy the **Connect via Driver (Python)** SRV string. Replica-set mode is required for `client.start_session()` ACID transfers in `POST /transactions/send`.
2. **JWT Secret:** Generate locally via `python -c "import secrets; print(secrets.token_hex(32))"`.
3. **BHASHINI API (Member 3):** Once your BHASHINI Abhilekh onboarding request (Manager & CEO approvals) is approved on the BHASHINI / ULCA portal (https://bhashini.gov.in / https://anuvaad.bhashini.gov.in), obtain your **User ID**, **ULCA API Key**, and **ASR Pipeline ID** for `te` / `en`.

### Verifying Backend After Adding Credentials

```powershell
# 1. Start server
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000

# 2. Check database health (should report Connected)
curl http://127.0.0.1:8000/database-health

# 3. Check BHASHINI status (configured becomes true)
curl http://127.0.0.1:8000/voice/status
```

---

## 2. Frontend Environment (`frontend/.env`)

Template file: [frontend/.env.example](file:///C:/Users/vaish/OneDrive/Desktop/FYP/frontend/.env.example)

| Variable Name | Target Environment | Value |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Expo Web (same machine) | `http://127.0.0.1:8000` |
| `EXPO_PUBLIC_API_BASE_URL` | Android Emulator | `http://10.0.2.2:8000` |
| `EXPO_PUBLIC_API_BASE_URL` | Physical Android Device / EAS APK | Deployed `https://<your-api-domain>` (recommended) or `http://<LAN_IP>:8000` (over local dev tunnel/dev-client) |

> **Important:** Standalone Android release/preview APKs built for physical devices must NEVER point to `localhost` or `127.0.0.1`. Always configure a reachable HTTPS backend URL (or ngrok/Cloudflare Tunnel HTTPS URL during demos) before running `eas build`!
