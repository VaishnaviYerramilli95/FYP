import { ParsedQrRecipient, QrParseResult } from './types';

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

/**
 * Validates and parses UPI / SwarPay payment QR payloads.
 * Rejects arbitrary URLs, plain text, or malformed payment strings.
 */
export function parsePaymentQrPayload(
  rawPayload: string,
  invalidReason = 'Invalid QR code. Only valid UPI payment QR codes are supported.'
): QrParseResult {
  const trimmed = rawPayload.trim();
  if (!trimmed) {
    return { valid: false, reason: invalidReason };
  }

  const lower = trimmed.toLowerCase();
  if (!lower.startsWith('upi://pay?') && !lower.startsWith('swarpay://pay?')) {
    return { valid: false, reason: invalidReason };
  }

  const queryIndex = trimmed.indexOf('?');
  if (queryIndex < 0) {
    return { valid: false, reason: invalidReason };
  }

  const params = parseQueryString(trimmed.slice(queryIndex + 1));
  const upiId = params.pa || '';
  const phoneDigits = (params.phone || '').replace(/\D/g, '');
  const merchantName = params.pn || undefined;
  const note = params.tn || undefined;
  const rawAmount = params.am;

  const hasValidUpi = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId);
  const hasValidPhone = /^[6-9]\d{9}$/.test(phoneDigits);

  if (!hasValidUpi && !hasValidPhone) {
    return { valid: false, reason: invalidReason };
  }

  let presetAmount: string | undefined;
  if (rawAmount !== undefined && rawAmount !== '') {
    const parsedAmount = Number.parseFloat(rawAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      return { valid: false, reason: invalidReason };
    }
    presetAmount = parsedAmount.toFixed(2);
  }

  const recipient: ParsedQrRecipient = {
    upiId: hasValidUpi ? upiId : undefined,
    phone: hasValidPhone ? phoneDigits : undefined,
    merchantName,
    presetAmount,
    note,
  };

  return {
    valid: true,
    recipient,
  };
}
