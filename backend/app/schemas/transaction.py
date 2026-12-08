from pydantic import BaseModel, Field, EmailStr
from decimal import Decimal
from typing import Optional
from uuid import UUID


class TransactionCreate(BaseModel):
    receiver_email: EmailStr
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    description: Optional[str] = "Payment"
    idempotency_key: UUID