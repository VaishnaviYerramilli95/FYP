
from fastapi import FastAPI

# Create FastAPI application
app = FastAPI(
    title="SwarPay API",
    description="Backend API for SwarPay Digital Payment Application",
    version="1.0.0"
)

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
