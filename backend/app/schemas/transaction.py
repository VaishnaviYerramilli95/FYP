import re
from decimal import Decimal
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from backend.app.security import normalize_phone


class RecipientLookupRequest(BaseModel):
    phone: Optional[str] = None
    upi_id: Optional[str] = None
    email: Optional[EmailStr] = None

    @field_validator("phone")
    @classmethod
    def normalize_optional_phone(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        digits = normalize_phone(value)
        if not re.match(r"^[6-9]\d{9}$", digits):
            raise ValueError("Enter a valid 10-digit Indian mobile number.")
        return digits

    @field_validator("upi_id")
    @classmethod
    def normalize_optional_upi(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        return value.strip().lower()

    @model_validator(mode="after")
    def validate_at_least_one(self) -> "RecipientLookupRequest":
        if not self.phone and not self.upi_id and not self.email:
            raise ValueError("Provide phone, upi_id, or email to look up recipient.")
        return self


class RecipientLookupResponse(BaseModel):
    found: bool
    recipient_type: Literal["swarpay_registered", "external_upi", "unregistered"] = (
        "swarpay_registered"
    )
    full_name: Optional[str] = None
    phone: Optional[str] = None
    upi_id: Optional[str] = None
    message: Optional[str] = None


class TransactionCreate(BaseModel):
    receiver_email: Optional[EmailStr] = None
    receiver_phone: Optional[str] = None
    receiver_upi_id: Optional[str] = None
    receiver_name: Optional[str] = Field(default=None, max_length=80)
    account_id: Optional[str] = None
    amount: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    description: Optional[str] = "Payment"
    idempotency_key: UUID
    auth_method: Literal["pin", "biometric"] = "pin"
    pin: Optional[str] = None
    biometric_token: Optional[str] = None

    @model_validator(mode="after")
    def validate_authorization_factor(self) -> "TransactionCreate":
        if self.auth_method == "biometric":
            token = (self.biometric_token or "").strip()
            if len(token) < 16:
                raise ValueError("Valid biometric authorization token is required.")
            self.biometric_token = token
            return self

        if not isinstance(self.pin, str) or not re.fullmatch(r"(?:\d{4}|\d{6})", self.pin):
            raise ValueError("PIN must be exactly 4 or 6 numeric digits.")
        return self

    @field_validator("receiver_phone")
    @classmethod
    def normalize_optional_phone(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        digits = normalize_phone(value)
        if not re.match(r"^[6-9]\d{9}$", digits):
            raise ValueError("Enter a valid 10-digit recipient mobile number.")
        return digits

    @field_validator("receiver_upi_id")
    @classmethod
    def normalize_optional_upi(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if not re.match(r"^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$", cleaned):
            raise ValueError("Invalid recipient UPI ID format.")
        return cleaned

    @model_validator(mode="after")
    def validate_recipient_present(self) -> "TransactionCreate":
        if (
            not self.receiver_phone
            and not self.receiver_upi_id
            and not self.receiver_email
        ):
            raise ValueError(
                "Provide receiver_phone, receiver_upi_id, or receiver_email."
            )
        return self
