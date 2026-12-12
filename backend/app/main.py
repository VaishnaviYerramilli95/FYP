import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.env_loader import load_backend_env

load_backend_env()

from backend.app.database import ensure_indexes, test_connection
from backend.app.routes.bank_account_routes import (
    accounts_router,
    bank_accounts_router,
)
from backend.app.routes.business_routes import router as business_router
from backend.app.routes.transaction_routes import router as transaction_router
from backend.app.routes.user_routes import router as user_router
from backend.app.routes.voice_routes import router as voice_router

PROJECT_TITLE = (
    "Voice-Based UPI Assistant for Illiterate Users with an End-of-Day Voice Summary for Small Business Owners"
)

@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_indexes()
    yield

app = FastAPI(
    title=PROJECT_TITLE,
    description=f"SwarPay Backend API — {PROJECT_TITLE} (Simulated Academic UPI Prototype)",
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOW_ORIGINS",
        "http://localhost:8081,http://127.0.0.1:8081,http://localhost:19006,http://127.0.0.1:19006,http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user_router)
app.include_router(bank_accounts_router)
app.include_router(accounts_router)
app.include_router(transaction_router)
app.include_router(business_router)
app.include_router(voice_router)

@app.get("/")
def home():
    return {
        "project": PROJECT_TITLE,
        "app": "SwarPay",
        "message": "Welcome to SwarPay Backend!",
        "status": "Running",
    }

@app.get("/health")
def health_check():
    return {
        "project": PROJECT_TITLE,
        "app": "SwarPay",
        "backend": "FastAPI",
        "status": "Healthy",
    }

@app.get("/database-health")
def database_health():
    is_connected = test_connection()
    return {
        "database": "MongoDB Atlas",
        "status": "Connected" if is_connected else "Disconnected",
    }
