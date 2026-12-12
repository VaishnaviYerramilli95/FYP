import { ParsedQrRecipient, QrParseResult, QrProviderHint } from './types';

function decodeParam(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' ')).trim();
  } catch {
    return value.trim();
  }
}

function parseQueryString(query: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of query.split('&')) {
    if (!part) continue;
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = decodeParam(part.slice(0, eqIndex)).toLowerCase();
    const val = decodeParam(part.slice(eqIndex + 1));
    if (key) {
      result[key] = val;
    }
  }
  return result;
}

export function isValidUpiAddress(upiId: string): boolean {
  const trimmed = upiId.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  const parts = trimmed.split('@');
  if (parts.length !== 2) {
    return false;
  }
  const [localPart, handlePart] = parts;
  return (
    /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,62}[a-zA-Z0-9]$/.test(localPart) &&
    /^[a-zA-Z0-9][a-zA-Z0-9.-]{0,30}[a-zA-Z0-9]$/.test(handlePart)
  );
}

/**
 * Identifies the PSP hint from common UPI VPA handles for informational display only.
 * Never use PSP handle suffixes alone to claim whether an account is Personal or Business.
 */
export function detectUpiProviderHint(upiId?: string): QrProviderHint {
  if (!upiId) {
    return 'UPI';
  }
  const handle = (upiId.split('@')[1] || '').toLowerCase();
  if (handle === 'ybl' || handle === 'axl' || handle === 'ibl') {
    return 'PhonePe';
  }
  if (
    handle === 'okaxis' ||
    handle === 'okicici' ||
    handle === 'oksbi' ||
    handle === 'okhdfcbank'
  ) {
    return 'Google Pay';
  }
  if (
    handle === 'paytm' ||
    handle === 'pthdfc' ||
    handle === 'ptaxis' ||
    handle === 'ptsbi' ||
    handle === 'ptyes'
  ) {
    return 'Paytm';
  }
  return 'UPI';
}

export interface ScanDedupState {
  payload: string;
  timestamp: number;
}

export const DUPLICATE_SCAN_COOLDOWN_MS = 2500;

/**
 * Prevents repeated processing of the same QR payload while decoding,
 * paused, or within the cooldown window.
 */
export function shouldAcceptBarcodeScan(
  rawPayload: string,
  nowMs: number,
  lastScan: ScanDedupState | null,
  isLocked: boolean,
  cooldownMs: number = DUPLICATE_SCAN_COOLDOWN_MS
): boolean {
  if (isLocked) {
    return false;
  }
  const clean = rawPayload.trim();
  if (!clean) {
    return false;
  }
  if (
    lastScan &&
    lastScan.payload === clean &&
    nowMs - lastScan.timestamp < cooldownMs
  ) {
    return false;
  }
  return true;
}

/**
 * Validates and parses UPI (PhonePe, Google Pay, Paytm, NPCI standard) and SwarPay
 * payment QR payloads. Rejects arbitrary URLs, plain text, malformed URIs,
 * missing payee addresses, invalid amounts, or unsupported currencies.
 */
export function parsePaymentQrPayload(
  rawPayload: string,
  invalidReason = 'Invalid QR code. Only valid UPI payment QR codes are supported.'
): QrParseResult {
  const trimmed = rawPayload.trim();
  if (!trimmed) {
    return { valid: false, reason: invalidReason };
  }

  const queryIndex = trimmed.indexOf('?');
  if (queryIndex < 0) {
    return { valid: false, reason: invalidReason };
  }

  const baseUri = trimmed.slice(0, queryIndex).toLowerCase().replace(/\/+$/, '');
  const isStandardUpi = baseUri === 'upi://pay';
  const isSwarPayUri = baseUri === 'swarpay://pay';

  if (!isStandardUpi && !isSwarPayUri) {
    return { valid: false, reason: invalidReason };
  }

  const rawQuery = trimmed.slice(queryIndex + 1);
  if (!rawQuery.trim()) {
    return { valid: false, reason: invalidReason };
  }

  const params = parseQueryString(rawQuery);
  const upiId = params.pa || '';
  const phoneDigits = (params.phone || '').replace(/\D/g, '');
  const merchantName = params.pn || undefined;
  const note = params.tn || undefined;
  const rawAmount = params.am;
  const rawCurrency = params.cu;
  const transactionRef = params.tr || undefined;
  const merchantCategoryCode = params.mc || undefined;
  const paymentMode = params.mode || undefined;
  const orgId = params.orgid || undefined;

  const hasValidUpi = isValidUpiAddress(upiId);
  const hasValidPhone = isSwarPayUri && /^[6-9]\d{9}$/.test(phoneDigits);

  // Standard UPI QRs must contain a valid payee address (pa).
  if (isStandardUpi && !hasValidUpi) {
    return { valid: false, reason: invalidReason };
  }
  if (!hasValidUpi && !hasValidPhone) {
    return { valid: false, reason: invalidReason };
  }

  let presetAmount: string | undefined;
  if (rawAmount !== undefined && rawAmount !== '') {
    const cleanAmount = rawAmount.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(cleanAmount)) {
      return { valid: false, reason: invalidReason };
    }
    const parsedAmount = Number(cleanAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return { valid: false, reason: invalidReason };
    }
    presetAmount = parsedAmount.toFixed(2);
  }

  let currency: string | undefined;
  if (rawCurrency !== undefined && rawCurrency !== '') {
    const normalizedCurrency = rawCurrency.trim().toUpperCase();
    // NPCI UPI QRs support INR; reject malformed or unsupported currency codes.
    if (normalizedCurrency !== 'INR') {
      return { valid: false, reason: invalidReason };
    }
    currency = normalizedCurrency;
  }

  const recipient: ParsedQrRecipient = {
    upiId: hasValidUpi ? upiId : undefined,
    phone: hasValidPhone ? phoneDigits : undefined,
    merchantName,
    presetAmount,
    currency,
    note,
    transactionRef,
    merchantCategoryCode,
    paymentMode,
    orgId,
    providerHint: detectUpiProviderHint(hasValidUpi ? upiId : undefined),
    rawUri: trimmed,
  };

  return {
    valid: true,
    recipient,
  };
}
