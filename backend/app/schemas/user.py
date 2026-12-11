
from pydantic import BaseModel, EmailStr, Field
from typing import Literal

class UserRegister(BaseModel):
    full_name: str = Field(
        ...,
        min_length=3,
        max_length=50
    )

    email: EmailStr

    phone: str = Field(
        ...,
        min_length=10,
        max_length=15
    )

    password: str = Field(
        ...,
        min_length=8,
        max_length=128
    )
    account_type: Literal["personal", "business"] = "personal"


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    phone: str
    message: str
class UserLogin(BaseModel):
    email: EmailStr
    password: str
    account_type: Literal["personal", "business"]