import re
from typing import List, Literal, Optional
from decimal import Decimal

from pydantic import BaseModel, Field, field_validator


class BankAccountCreate(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=60)
    account_type: Literal["personal", "business"]
    account_number: str = Field(..., min_length=4, max_length=20)
    upi_id: Optional[str] = Field(default=None, max_length=100)

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Account display name is required.")
        return cleaned

    @field_validator("account_number")
    @classmethod
    def validate_account_number(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value or "")
        if len(digits) < 4:
            raise ValueError("Simulated account number must contain at least 4 digits.")
        return digits

    @field_validator("upi_id")
    @classmethod
    def validate_optional_upi(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if not re.match(r"^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$", cleaned):
            raise ValueError("Invalid UPI ID format.")
        return cleaned


class BankAccountOut(BaseModel):
    id: str
    display_name: str
    account_type: Literal["personal", "business"]
    masked_account_number: str
    upi_id: Optional[str] = None
    is_active: bool
    balance: str
    created_at: str


class BankAccountsListResponse(BaseModel):
    accounts: List[BankAccountOut]
    active_account_id: Optional[str] = None


class BalanceEnquiryRequest(BaseModel):
    account_id: Optional[str] = None
    pin: str = Field(..., min_length=4, max_length=6)

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned


class BalanceEnquiryResponse(BaseModel):
    balance: str
    account_id: str
    account_type: Literal["personal", "business"]
    currency: str = "INR"

class TestDepositRequest(BaseModel):
    account_id: str
    amount: Decimal = Field(..., gt=0, le=100000, decimal_places=2)
    pin: str = Field(..., min_length=4, max_length=6)

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = value.strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned
