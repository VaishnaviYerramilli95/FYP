import re
from typing import Any, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from backend.app.security import normalize_phone


def _coerce_account_type(value: Any) -> str:
    raw = str(value or "savings").strip().lower()
    if raw in ("current", "business"):
        return "current"
    if raw in ("savings", "personal"):
        return "savings"
    return raw


class InitialAccountInput(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=60)
    account_type: Literal["savings", "current"] = "savings"
    account_number: str = Field(..., min_length=4, max_length=20)
    upi_id: Optional[str] = Field(default=None, max_length=100)
    bank_id: Optional[str] = Field(default=None, max_length=40)
    bank_name: Optional[str] = Field(default=None, max_length=80)
    account_holder_name: Optional[str] = Field(default=None, max_length=60)

    @field_validator("account_type", mode="before")
    @classmethod
    def normalize_acc_type(cls, value: Any) -> str:
        return _coerce_account_type(value)

    @field_validator("account_number")
    @classmethod
    def validate_account_number(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value or "")
        if len(digits) < 4:
            raise ValueError("Account number must contain at least 4 digits.")
        return digits

    @field_validator("upi_id")
    @classmethod
    def validate_optional_upi(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if not re.match(r"^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$", cleaned):
            raise ValueError("Invalid UPI ID format (expected example@swarpay).")
        return cleaned


class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=3, max_length=50)
    phone: str = Field(..., min_length=10, max_length=15)
    pin: str = Field(..., min_length=4, max_length=6)
    confirm_pin: Optional[str] = None
    email: Optional[EmailStr] = None
    initial_account: Optional[InitialAccountInput] = None
    account_type: Literal["savings", "current"] = "savings"
    account_number: Optional[str] = Field(default=None, min_length=4, max_length=20)
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    bank_id: Optional[str] = Field(default=None, max_length=40)
    bank_name: Optional[str] = Field(default=None, max_length=80)
    account_holder_name: Optional[str] = Field(default=None, max_length=60)

    @field_validator("account_type", mode="before")
    @classmethod
    def normalize_acc_type(cls, value: Any) -> str:
        return _coerce_account_type(value)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise ValueError("Full name must be at least 3 characters.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_indian_phone(cls, value: str) -> str:
        digits = normalize_phone(value)
        if not re.match(r"^[6-9]\d{9}$", digits):
            raise ValueError("Enter a valid 10-digit Indian mobile number.")
        return digits

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned

    @model_validator(mode="after")
    def validate_confirm_pin_match(self) -> "UserRegister":
        if self.confirm_pin is not None and self.confirm_pin.strip() != self.pin:
            raise ValueError("PIN and Confirm PIN do not match.")
        return self


class UserLogin(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    pin: str = Field(..., min_length=4, max_length=6)

    @field_validator("phone")
    @classmethod
    def validate_indian_phone(cls, value: str) -> str:
        digits = normalize_phone(value)
        if not re.match(r"^[6-9]\d{9}$", digits):
            raise ValueError("Enter a valid 10-digit Indian mobile number.")
        return digits

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned


class VerifyPinRequest(BaseModel):
    pin: str = Field(..., min_length=4, max_length=6)

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned


class VerifyPinResponse(BaseModel):
    verified: bool
    message: str


class BiometricEnrollRequest(BaseModel):
    pin: str = Field(..., min_length=4, max_length=6)

    @field_validator("pin")
    @classmethod
    def validate_pin_digits(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        return cleaned


class BiometricEnrollResponse(BaseModel):
    enabled: bool
    biometric_token: str
    message: str


class BiometricDisableResponse(BaseModel):
    enabled: bool
    message: str


class BiometricLoginRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    biometric_token: str = Field(..., min_length=16, max_length=256)

    @field_validator("phone")
    @classmethod
    def validate_indian_phone(cls, value: str) -> str:
        digits = normalize_phone(value)
        if not re.match(r"^[6-9]\d{9}$", digits):
            raise ValueError("Enter a valid 10-digit Indian mobile number.")
        return digits


class UserResponse(BaseModel):
    id: str
    full_name: str
    phone: str
    account_type: Literal["savings", "current"]
    message: str
