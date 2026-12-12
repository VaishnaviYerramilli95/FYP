# Voice-First UPI Assistant for Illiterate and Low-Literacy Users

An academic FastAPI + MongoDB Atlas + React Native (Expo SDK 51) prototype (`SwarPay`) providing simulated UPI operations, multi-account management, QR payment lookup, and daily Business summary endpoints.

> **Academic Simulated Prototype Disclaimer:** No real bank accounts, live NPCI APIs, or real financial transfers are used.

---

## Backend Setup (`feature/backend-setup`)

### 1. Install Python Dependencies

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure MongoDB Atlas & Environment Variables

1. Create a free M0 MongoDB Atlas cluster (note: Atlas clusters run as replica sets, which is required for multi-document ACID transactions in `POST /transactions/send`).
2. Allow your IP in **Network Access** and create a database user under **Database Access**.
3. Copy `backend/.env.example` to `backend/.env` (or `.env` in repo root) and fill in actual values:

```env
MONGODB_URL=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
DATABASE_NAME=swarpay_db
JWT_SECRET_KEY=<generate-a-long-random-hex-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ALLOW_ORIGINS=http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006,http://127.0.0.1:19006
```

Never commit `.env`, passwords, or JWT secrets.

### 3. Start the FastAPI Server

```bash
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Access Swagger Documentation

Once running, open:

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`

### 5. Run Backend Tests (`pytest`)

```bash
pytest backend/tests/test_backend_api.py -v
```

### 6. Connect the Expo Frontend

In the frontend branch (`frontend/.env`):

- **Expo Web (same machine):** `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`
- **Android Emulator:** `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000`
- **Physical Phone on same Wi-Fi:** `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000`
