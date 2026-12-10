export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return 'Please enter your full name.';
  }
  if (trimmed.length < 3) {
    return 'Full name must be at least 3 characters.';
  }
  if (trimmed.length > 50) {
    return 'Full name cannot exceed 50 characters.';
  }
  return null;
}

export function validateMobileNumber(mobile: string): string | null {
  const digits = normalizeDigits(mobile);
  if (!digits) {
    return 'Please enter your mobile number.';
  }
  if (digits.length !== 10) {
    return 'Mobile number must be exactly 10 digits.';
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  return null;
}

export function validatePin(pin: string): string | null {
  const trimmed = pin.trim();
  if (!trimmed) {
    return 'Please enter your 4 or 6 digit PIN.';
  }
  if (!/^\d{4}(\d{2})?$/.test(trimmed)) {
    return 'PIN must be 4 or 6 numeric digits.';
  }
  return null;
}

export function validateConfirmPin(pin: string, confirmPin: string): string | null {
  if (!confirmPin.trim()) {
    return 'Please confirm your PIN.';
  }
  if (pin !== confirmPin) {
    return 'PIN and Confirm PIN do not match.';
  }
  return null;
}

export function formatCurrencyINR(amount: string | number): string {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (Number.isNaN(numeric)) {
    return '₹0.00';
  }
  return `₹${numeric.toFixed(2)}`;
}

export function formatDateTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
