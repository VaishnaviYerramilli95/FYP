import re
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()

def hash_password(password: str) -> str:
    return password_hash.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not plain_password or not hashed_password:
        return False
    try:
        return password_hash.verify(plain_password, hashed_password)
    except Exception:
        return False

def hash_pin(pin: str) -> str:
    return hash_password(pin)

def verify_pin(plain_pin: str, hashed_pin: str) -> bool:
    return verify_password(plain_pin, hashed_pin)

def normalize_phone(raw_phone: str) -> str:
    digits = re.sub(r"\D", "", raw_phone or "")
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[-10:]
    return digits

def mask_account_number(raw_account_number: str) -> str:
    digits = re.sub(r"\D", "", raw_account_number or "")
    tail = digits[-4:] if len(digits) >= 4 else (digits.zfill(4) if digits else "0000")
    return f"•••• {tail}"
