
import os
from dotenv import load_dotenv
from pymongo import MongoClient
from bson.decimal128 import Decimal128

# Load environment variables
load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "swarpay_db")

if not MONGODB_URL:
    raise ValueError("MONGODB_URL is missing from .env")

# Create MongoDB client
client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000
)

# Select database
db = client[DATABASE_NAME]

# Select users collection
users_collection = db["users"]
# Transactions collection
transactions_collection = db["transactions"]
# Indexes for faster transaction history queries
transactions_collection.create_index("sender_id")
transactions_collection.create_index("receiver_id")
transactions_collection.create_index("created_at")
# Prevent duplicate payments from the same sender
transactions_collection.create_index(
    [("sender_id", 1), ("idempotency_key", 1)],
    unique=True
)

# Test MongoDB connection
def test_connection():
    try:
        client.admin.command("ping")
        print("MongoDB connected successfully!")
        return True

    except Exception as error:
        print("MongoDB connection failed:", error)
        return False
