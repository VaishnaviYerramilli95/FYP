import { TranslationDictionary } from '../i18n/translations';
import { AppLanguage } from '../types';

type ValidationMessages = TranslationDictionary['validation'];

const DEFAULT_MESSAGES: ValidationMessages = {
  fullNameRequired: 'Please enter your full name.',
  fullNameMin: 'Full name must be at least 3 characters.',
  fullNameMax: 'Full name cannot exceed 50 characters.',
  mobileRequired: 'Please enter your mobile number.',
  mobileDigits: 'Mobile number must be exactly 10 digits.',
  mobileInvalidIndian: 'Enter a valid 10-digit Indian mobile number.',
  pinRequired: 'Please enter your 4 or 6 digit PIN.',
  pinInvalid: 'PIN must be 4 or 6 numeric digits.',
  confirmPinRequired: 'Please confirm your PIN.',
  pinMismatch: 'PIN and Confirm PIN do not match.',
  accountNameRequired: 'Please enter a display name for the account.',
  simulatedAccRequired:
    'Please enter your account identifier (at least 4 digits).',
  invalidAmount: 'Enter a valid amount greater than zero.',
  invalidUpi: 'Enter a valid UPI ID (example: name@swarpay).',
};

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function validateFullName(
  name: string,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return messages.fullNameRequired;
  }
  if (trimmed.length < 3) {
    return messages.fullNameMin;
  }
  if (trimmed.length > 50) {
    return messages.fullNameMax;
  }
  return null;
}

export function validateMobileNumber(
  mobile: string,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | null {
  const digits = normalizeDigits(mobile);
  if (!digits) {
    return messages.mobileRequired;
  }
  if (digits.length !== 10) {
    return messages.mobileDigits;
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return messages.mobileInvalidIndian;
  }
  return null;
}

export function validatePin(
  pin: string,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | null {
  const trimmed = pin.trim();
  if (!trimmed) {
    return messages.pinRequired;
  }
  if (!/^\d{4}(\d{2})?$/.test(trimmed)) {
    return messages.pinInvalid;
  }
  return null;
}

export function validateConfirmPin(
  pin: string,
  confirmPin: string,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | null {
  if (!confirmPin.trim()) {
    return messages.confirmPinRequired;
  }
  if (pin !== confirmPin) {
    return messages.pinMismatch;
  }
  return null;
}

export function validateUpiId(
  upiId: string,
  messages: ValidationMessages = DEFAULT_MESSAGES
): string | null {
  const trimmed = upiId.trim();
  if (!trimmed || !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(trimmed)) {
    return messages.invalidUpi;
  }
  return null;
}

export function formatCurrencyINR(amount: string | number): string {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (Number.isNaN(numeric)) {
    return '₹0.00';
  }
  try {
    return `₹${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric)}`;
  } catch {
    return `₹${numeric.toFixed(2)}`;
  }
}

export function formatAmountForSpeech(
  amount: string | number,
  language: AppLanguage
): string {
  const numeric =
    typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (Number.isNaN(numeric) || numeric <= 0) {
    return language === 'te' ? 'సున్నా రూపాయలు' : 'zero rupees';
  }

  const formatted = Number.isInteger(numeric)
    ? String(numeric)
    : numeric.toFixed(2);

  return language === 'te' ? `${formatted} రూపాయలు` : `${formatted} rupees`;
}

export function buildAccountNumberVoiceConfirmation(
  rawAccountNumber: string,
  language: AppLanguage
): string {
  const digits = normalizeDigits(rawAccountNumber);
  if (digits.length < 4) {
    return '';
  }
  const tail = digits.slice(-4);
  return language === 'te'
    ? `ఖాతా నంబర్ నమోదు చేయబడింది. చివరి నాలుగు అంకెలు ${tail}.`
    : `Account number entered successfully. The last four digits are ${tail}.`;
}

export function buildTransferSuccessSpeech(
  recipientName: string,
  amount: string | number,
  language: AppLanguage,
  txStatus?: string
): string {
  const cleanName = recipientName.trim();
  const spokenAmount = formatAmountForSpeech(amount, language);
  const isRecordedDemo = (txStatus || '').trim().toLowerCase() === 'recorded';
  if (language === 'te') {
    if (isRecordedDemo) {
      return cleanName
        ? `${cleanName}కి ${spokenAmount} డెమో చెల్లింపు నమోదు చేయబడింది.`
        : `${spokenAmount} డెమో చెల్లింపు నమోదు చేయబడింది.`;
    }
    return cleanName
      ? `${cleanName}కి ${spokenAmount} పంపడం విజయవంతమైంది.`
      : `${spokenAmount} పంపడం విజయవంతమైంది.`;
  }
  if (isRecordedDemo) {
    return cleanName
      ? `Demo payment of ${spokenAmount} to ${cleanName} has been recorded.`
      : `Demo payment of ${spokenAmount} has been recorded.`;
  }
  return cleanName
    ? `Your payment of ${spokenAmount} to ${cleanName} was successful.`
    : `Your payment of ${spokenAmount} was successful.`;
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
