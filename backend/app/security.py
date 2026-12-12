import re
from pwdlib import PasswordHash

# Argon2 password/PIN hasher
password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """Hash a secret password or PIN with Argon2."""
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext secret against a stored Argon2 hash."""
    if not plain_password or not hashed_password:
        return False
    try:
        return password_hash.verify(plain_password, hashed_password)
    except Exception:
        return False


def hash_pin(pin: str) -> str:
    """Hash a 4- or 6-digit UPI PIN with Argon2. Never store plaintext PINs."""
    return hash_password(pin)


def verify_pin(plain_pin: str, hashed_pin: str) -> bool:
    """Verify a 4- or 6-digit UPI PIN against its stored Argon2 hash."""
    return verify_password(plain_pin, hashed_pin)


def normalize_phone(raw_phone: str) -> str:
    """Strip non-digits and take trailing 10 digits for Indian mobile numbers."""
    digits = re.sub(r"\D", "", raw_phone or "")
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[-10:]
    return digits


def mask_account_number(raw_account_number: str) -> str:
    """Return masked identifier like '•••• 1234'."""
    digits = re.sub(r"\D", "", raw_account_number or "")
    tail = digits[-4:] if len(digits) >= 4 else (digits.zfill(4) if digits else "0000")
    return f"•••• {tail}"
