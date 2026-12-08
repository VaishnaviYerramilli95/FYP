
from fastapi import FastAPI
from backend.app.database import test_connection
from backend.app.routes.user_routes import router as user_router
from backend.app.routes.transaction_routes import router as transaction_router


# Create FastAPI application
app = FastAPI(
    title="SwarPay API",
    description="Backend API for SwarPay Digital Payment Application",
    version="1.0.0"
)

# Register user routes
app.include_router(user_router)
app.include_router(transaction_router)


# Root endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to SwarPay Backend!",
        "status": "Running"
    }


# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "project": "SwarPay",
        "backend": "FastAPI",
        "status": "Healthy"
    }


# Database health endpoint
@app.get("/database-health")
def database_health():
    is_connected = test_connection()

    return {
        "database": "MongoDB Atlas",
        "status": "Connected" if is_connected else "Disconnected"
    }