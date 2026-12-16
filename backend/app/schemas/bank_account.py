import re
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator


def _coerce_account_type(value: Any) -> str:
    raw = str(value or "").strip().lower()
    if raw in ("current", "business"):
        return "current"
    if raw in ("savings", "personal"):
        return "savings"
    return raw


class BankAccountCreate(BaseModel):
    display_name: Optional[str] = Field(default=None, max_length=60)
    account_type: Literal["savings", "current"]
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
            raise ValueError("Invalid UPI ID format.")
        return cleaned

    @model_validator(mode="after")
    def populate_display_name(self) -> "BankAccountCreate":
        clean_display = (self.display_name or "").strip()
        clean_bank = (self.bank_name or "").strip()
        if not clean_display and not clean_bank:
            raise ValueError("Bank name or account display name is required.")
        self.display_name = clean_display or clean_bank
        if clean_bank:
            self.bank_name = clean_bank
        if self.account_holder_name:
            self.account_holder_name = self.account_holder_name.strip() or None
        return self


class BankAccountOut(BaseModel):
    id: str
    display_name: str
    account_type: Literal["savings", "current"]
    bank_id: Optional[str] = None
    bank_name: Optional[str] = None
    account_holder_name: Optional[str] = None
    masked_account_number: str
    upi_id: Optional[str] = None
    is_active: bool
    created_at: str


class BankAccountsListResponse(BaseModel):
    accounts: List[BankAccountOut]
    active_account_id: Optional[str] = None


class BalanceEnquiryRequest(BaseModel):
    account_id: Optional[str] = None
    auth_method: Literal["pin", "biometric"] = "pin"
    pin: Optional[str] = None
    biometric_token: Optional[str] = None

    @model_validator(mode="after")
    def validate_balance_authorization(self) -> "BalanceEnquiryRequest":
        if self.auth_method == "biometric":
            token = (self.biometric_token or "").strip()
            if len(token) < 16:
                raise ValueError("Valid biometric authorization token is required.")
            self.biometric_token = token
            return self

        cleaned = (self.pin or "").strip()
        if not re.match(r"^(\d{4}|\d{6})$", cleaned):
            raise ValueError("PIN must be 4 or 6 numeric digits.")
        self.pin = cleaned
        return self


class BalanceEnquiryResponse(BaseModel):
    balance: str
    account_id: str
    account_type: Literal["savings", "current"]
    currency: str = "INR"
