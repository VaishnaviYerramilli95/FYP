import { TRANSLATIONS, TranslationDictionary } from '../i18n/translations';
import { ApiError, AppLanguage } from '../types';

export type ErrorTranslationKey = keyof TranslationDictionary['errors'];

export interface ErrorSpeechAnnounceOptions {
  language?: AppLanguage;
  force?: boolean;
  dedupWindowMs?: number;
  interruptGuidance?: boolean;
}

const TECHNICAL_OR_SENSITIVE_PATTERN =
  /(https?:\/\/\S+|localhost:\d+|\b192\.168\.\d+\.\d+\b|\b127\.0\.0\.1\b|EXPO_PUBLIC_|Traceback|^\s*[\{\[]|"detail"\s*:|at\s+[A-Za-z0-9_$.]+\s+\(|MongoDB|PyMongo|SecureStore|Values must be strings|Bearer\s+[A-Za-z0-9._-]+|\b(?:pin|upi_pin|app_pin|password|passcode|token|secret)\s*[:=]\s*[^\s,;]+)/i;

function isErrorKey(
  candidate: string,
  language: AppLanguage
): candidate is ErrorTranslationKey {
  return Object.prototype.hasOwnProperty.call(
    TRANSLATIONS[language].errors,
    candidate
  );
}

function isStructuredApiError(error: unknown): error is ApiError {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'isNetworkError' in error &&
      typeof (error as ApiError).isNetworkError === 'boolean' &&
      'status' in error
  );
}

function mapDetailMessageToKey(detail: string): ErrorTranslationKey | null {
  const lower = detail.trim().toLowerCase();
  if (!lower) {
    return null;
  }
  if (
    lower.includes('invalid mobile number or pin') ||
    lower.includes('invalid credentials') ||
    lower.includes('incorrect mobile number or pin')
  ) {
    return 'invalidCredentials';
  }
  if (
    lower.includes('invalid pin') ||
    lower.includes('incorrect pin') ||
    lower.includes('pin verification failed')
  ) {
    return 'invalidPin';
  }
  if (
    lower.includes('mobile number is already registered') ||
    lower.includes('already registered')
  ) {
    return 'mobileAlreadyRegistered';
  }
  if (lower.includes('upi id is already linked')) {
    return 'upiAlreadyLinked';
  }
  if (
    lower.includes('insufficient balance') ||
    lower.includes('insufficient funds')
  ) {
    return 'insufficientBalance';
  }
  if (
    lower.includes('cannot transfer money to the same account') ||
    lower.includes('cannot transfer money to yourself') ||
    lower.includes('same account')
  ) {
    return 'sameAccountTransfer';
  }
  if (
    lower.includes('could not verify this recipient') ||
    lower.includes('could not verify a linked swarpay account') ||
    lower.includes('recipient not found')
  ) {
    return 'recipientNotFound';
  }
  if (
    lower.includes('biometric') &&
    lower.includes('not enabled')
  ) {
    return 'biometricNotEnabled';
  }
  if (
    lower.includes('biometric') &&
    (lower.includes('failed') ||
      lower.includes('verification') ||
      lower.includes('authorization'))
  ) {
    return 'biometricFailed';
  }
  if (lower.includes('only current accounts can access')) {
    return 'businessAccountRequired';
  }
  if (
    lower.includes('account not found') ||
    lower.includes('sender account')
  ) {
    return 'accountNotFound';
  }
  if (lower.includes('payment reference was already used')) {
    return 'duplicateTransferRef';
  }
  if (
    lower.includes('authentication token is required') ||
    lower.includes('session expired')
  ) {
    return 'sessionExpired';
  }
  if (lower.includes('timed out') || lower.includes('timeout')) {
    return 'requestTimeout';
  }
  if (
    lower.includes('unable to connect') ||
    lower.includes('network error') ||
    lower.includes('internet connection')
  ) {
    return 'networkError';
  }
  return null;
}

export function sanitizeErrorText(
  rawMessage: unknown,
  language: AppLanguage,
  fallbackMessage?: string
): string {
  const safeFallback =
    fallbackMessage &&
    typeof fallbackMessage === 'string' &&
    fallbackMessage.trim().length > 0 &&
    !TECHNICAL_OR_SENSITIVE_PATTERN.test(fallbackMessage)
      ? fallbackMessage.trim()
      : TRANSLATIONS[language].errors.genericRequestFailed;

  if (typeof rawMessage !== 'string') {
    return safeFallback;
  }

  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return safeFallback;
  }

  if (TECHNICAL_OR_SENSITIVE_PATTERN.test(trimmed)) {
    return safeFallback;
  }

  return trimmed;
}

export function sanitizeErrorSpeechText(
  message: string,
  language: AppLanguage
): string {
  const sanitized = sanitizeErrorText(
    message,
    language,
    TRANSLATIONS[language].errors.genericRequestFailed
  );
  const redactedDigits = sanitized
    .replace(/\b(?:pin|otp|password|passcode|token)\b[:\s-]*\d{4,8}\b/gi, '')
    .replace(/\b\d{11,18}\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return redactedDigits || TRANSLATIONS[language].errors.genericRequestFailed;
}

export function resolveLocalizedError(
  errorOrKey: unknown,
  language: AppLanguage,
  fallbackKeyOrMessage?: ErrorTranslationKey | string
): string {
  const dict = TRANSLATIONS[language].errors;
  const fallbackText =
    fallbackKeyOrMessage && isErrorKey(fallbackKeyOrMessage, language)
      ? dict[fallbackKeyOrMessage]
      : sanitizeErrorText(
          fallbackKeyOrMessage,
          language,
          dict.genericRequestFailed
        );

  if (typeof errorOrKey === 'string') {
    const trimmed = errorOrKey.trim();
    if (!trimmed) {
      return fallbackText;
    }
    if (isErrorKey(trimmed, language)) {
      return dict[trimmed];
    }
    const mappedKey = mapDetailMessageToKey(trimmed);
    if (mappedKey) {
      return dict[mappedKey];
    }
    return sanitizeErrorText(trimmed, language, fallbackText);
  }

  if (isStructuredApiError(errorOrKey)) {
    if (errorOrKey.isNetworkError) {
      return dict.networkError;
    }
    if (errorOrKey.status === 408 || errorOrKey.status === 504) {
      return dict.requestTimeout;
    }
    if (errorOrKey.status !== null && errorOrKey.status >= 500) {
      return dict.serverError;
    }

    const rawDetail = typeof errorOrKey.message === 'string' ? errorOrKey.message.trim() : '';
    const mappedKey = rawDetail ? mapDetailMessageToKey(rawDetail) : null;
    if (mappedKey) {
      return dict[mappedKey];
    }

    if (errorOrKey.status === 401) {
      return fallbackKeyOrMessage ? fallbackText : dict.sessionExpired;
    }

    if (language === 'te' && rawDetail && !/[\u0C00-\u0C7F]/.test(rawDetail)) {
      return fallbackText;
    }

    return sanitizeErrorText(rawDetail, language, fallbackText);
  }

  if (errorOrKey instanceof Error) {
    const mappedKey = mapDetailMessageToKey(errorOrKey.message);
    if (mappedKey) {
      return dict[mappedKey];
    }
    if (
      language === 'te' &&
      errorOrKey.message &&
      !/[\u0C00-\u0C7F]/.test(errorOrKey.message)
    ) {
      return fallbackText;
    }
    return sanitizeErrorText(errorOrKey.message, language, fallbackText);
  }

  return fallbackText;
}

export function createErrorAnnouncer(deps: {
  getLanguage: () => AppLanguage;
  speak: (
    text: string,
    language: AppLanguage,
    options?: { source: 'error'; interruptGuidance?: boolean }
  ) => Promise<unknown> | unknown;
  now?: () => number;
}) {
  const nowFn = deps.now ?? (() => Date.now());
  let lastSignature: string | null = null;
  let lastTimestamp = 0;

  async function announce(
    errorKeyOrMessage: ErrorTranslationKey | string | unknown,
    fallbackMessage?: string,
    options?: ErrorSpeechAnnounceOptions
  ): Promise<string> {
    const activeLanguage = options?.language ?? deps.getLanguage();
    const localizedMessage = resolveLocalizedError(
      errorKeyOrMessage,
      activeLanguage,
      fallbackMessage
    );
    const speechPayload = sanitizeErrorSpeechText(localizedMessage, activeLanguage);
    const signature = `${activeLanguage}::${speechPayload}`;
    const currentTime = nowFn();
    const windowMs = options?.dedupWindowMs ?? 1500;

    if (
      !options?.force &&
      lastSignature === signature &&
      currentTime - lastTimestamp < windowMs
    ) {
      return localizedMessage;
    }

    lastSignature = signature;
    lastTimestamp = currentTime;

    try {
      await deps.speak(speechPayload, activeLanguage, {
        source: 'error',
        interruptGuidance: options?.interruptGuidance ?? false,
      });
    } catch {
    }

    return localizedMessage;
  }

  function reset(): void {
    lastSignature = null;
    lastTimestamp = 0;
  }

  return {
    announce,
    reset,
  };
}
