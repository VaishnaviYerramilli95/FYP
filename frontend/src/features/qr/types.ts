import type { AccountType } from '../../types/api';

export type QrPermissionStatus = 'undetermined' | 'granted' | 'denied';

export type QrProviderHint = 'PhonePe' | 'Google Pay' | 'Paytm' | 'UPI';

export type QrAccountTypeStatus = AccountType | 'unknown';

export type QrAccountVerificationSource =
  | 'own_account'
  | 'backend_verified'
  | 'merchant_metadata'
  | 'unverified';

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

export type QrParseResult =
  | {
      valid: true;
      recipient: ParsedQrRecipient;
    }
  | {
      valid: false;
      reason: string;
    };

export interface QrScannerCallbacks {
  onRequestCameraPermission: () => Promise<QrPermissionStatus>;
  onParseQrPayload: (rawPayload: string) => QrParseResult;
  onConfirmRecipient: (recipient: ParsedQrRecipient) => void;
}
