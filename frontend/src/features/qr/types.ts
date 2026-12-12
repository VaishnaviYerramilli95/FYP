import type { AccountType } from '../../types/api';

export type QrPermissionStatus = 'undetermined' | 'granted' | 'denied';

export type QrProviderHint = 'PhonePe' | 'Google Pay' | 'Paytm' | 'UPI';

export type QrAccountTypeStatus = AccountType | 'unknown';

export type QrAccountVerificationSource =
  | 'own_account'
  | 'backend_verified'
  | 'merchant_metadata'
  | 'unverified';

/**
 * Standardized recipient data extracted from UPI QR codes (PhonePe, Google Pay,
 * Paytm, and standard NPCI UPI URIs). Passed into QrDetails and SendMoney screens.
 */
export interface ParsedQrRecipient {
  upiId?: string;
  phone?: string;
  email?: string;
  merchantName?: string;
  presetAmount?: string;
  currency?: string;
  note?: string;
  transactionRef?: string;
  merchantCategoryCode?: string;
  paymentMode?: string;
  orgId?: string;
  providerHint?: QrProviderHint;
  rawUri?: string;
}

export interface QrAccountClassification {
  accountTypeStatus: QrAccountTypeStatus;
  verificationSource: QrAccountVerificationSource;
  matchedOwnAccountId?: string;
  matchedOwnAccountName?: string;
}

/**
 * Result of validating a scanned QR payload. Unsupported or non-payment QR codes
 * must return valid: false rather than assuming every QR is a valid payment QR.
 */
export type QrParseResult =
  | {
      valid: true;
      recipient: ParsedQrRecipient;
    }
  | {
      valid: false;
      reason: string;
    };

/**
 * Integration contract for Member 4's QR scanning implementation.
 */
export interface QrScannerCallbacks {
  onRequestCameraPermission: () => Promise<QrPermissionStatus>;
  onParseQrPayload: (rawPayload: string) => QrParseResult;
  onConfirmRecipient: (recipient: ParsedQrRecipient) => void;
}
