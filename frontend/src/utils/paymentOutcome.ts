import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage } from '../types';
import { formatPhoneNumberForSpeech, formatUpiHandleForSpeech } from './speechText';
import {
  buildTransferSuccessSpeech,
  formatCurrencyINR,
  normalizeDigits,
} from './validation';

export interface PaymentResponsePayload {
  transaction_id: string;
  amount: string;
  status: string;
  already_processed?: boolean;
  receiver_name?: string | null;
  sender_name?: string | null;
  receiver_phone?: string | null;
  receiver_upi_id?: string | null;
  is_external_upi?: boolean;
}

export interface PaymentOutcomePresentation {
  kind: 'success' | 'already_processed' | 'pending' | 'failed';
  variant: 'success' | 'warning' | 'error';
  displayText: string;
  speechText: string;
  shouldResetForm: boolean;
}

function formatSpokenRecipient(
  recipientLabel: string,
  language: AppLanguage
): string {
  const trimmed = recipientLabel.trim();
  if (!trimmed) {
    return '';
  }
  const digitsOnly = normalizeDigits(trimmed);
  if (/^0?\d{10}$/.test(trimmed) || (digitsOnly.length >= 10 && digitsOnly === trimmed)) {
    const digitSpeech = formatPhoneNumberForSpeech(trimmed, language).replace(/\.$/, '');
    return language === 'en' && digitSpeech
      ? `${digitSpeech.charAt(0).toLowerCase()}${digitSpeech.slice(1)}`
      : digitSpeech;
  }
  if (trimmed.includes('@')) {
    return formatUpiHandleForSpeech(trimmed, language);
  }
  return trimmed;
}

export function buildPaymentOutcomePresentation(
  response: PaymentResponsePayload,
  options: {
    language: AppLanguage;
    fallbackRecipientName?: string | null;
    fallbackRecipientHandle?: string | null;
  }
): PaymentOutcomePresentation {
  const { language, fallbackRecipientName, fallbackRecipientHandle } = options;
  const t = TRANSLATIONS[language];
  const normalizedStatus = (response.status || '').trim().toLowerCase();
  const refSuffix = response.transaction_id
    ? ` (${t.history.referenceLabel}: ${response.transaction_id})`
    : '';

  if (response.already_processed) {
    return {
      kind: 'already_processed',
      variant: 'warning',
      displayText: `${t.sendMoney.alreadyProcessedNotice}${refSuffix}`,
      speechText: t.sendMoney.alreadyProcessedNotice,
      shouldResetForm: true,
    };
  }

  if (normalizedStatus === 'failed' || normalizedStatus === 'cancelled') {
    const failedMessage = `${t.sendMoney.paymentFailedTitle}. ${t.sendMoney.transferFailedError}`;
    return {
      kind: 'failed',
      variant: 'error',
      displayText: failedMessage,
      speechText: failedMessage,
      shouldResetForm: false,
    };
  }

  if (normalizedStatus === 'pending') {
    return {
      kind: 'pending',
      variant: 'warning',
      displayText: `${t.sendMoney.transactionPendingTitle}${refSuffix}`,
      speechText: `${t.sendMoney.transactionPendingTitle}. ${t.sendMoney.pendingFollowupNotice}`,
      shouldResetForm: true,
    };
  }

  const resolvedRecipient =
    (response.receiver_name || '').trim() ||
    (fallbackRecipientName || '').trim() ||
    (response.receiver_upi_id || '').trim() ||
    (response.receiver_phone || '').trim() ||
    (fallbackRecipientHandle || '').trim();

  const amountFormatted = formatCurrencyINR(response.amount);
  const displayDetail = resolvedRecipient
    ? language === 'te'
      ? `${resolvedRecipient}కి ${amountFormatted}`
      : `${amountFormatted} to ${resolvedRecipient}`
    : amountFormatted;

  const spokenRecipient = formatSpokenRecipient(resolvedRecipient, language);
  const speechText = buildTransferSuccessSpeech(
    spokenRecipient,
    response.amount,
    language,
    response.status
  );

  return {
    kind: 'success',
    variant: 'success',
    displayText: `${t.sendMoney.paymentSuccessTitle} — ${displayDetail}${refSuffix}`,
    speechText,
    shouldResetForm: true,
  };
}
