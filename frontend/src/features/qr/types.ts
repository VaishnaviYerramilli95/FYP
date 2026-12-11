export type QrPermissionStatus = 'undetermined' | 'granted' | 'denied';

/**
 * Standardized recipient data extracted from UPI QR codes by Member 4.
 * Passed into SendMoney screen parameters or shared transactionService.
 */
export interface ParsedQrRecipient {
  upiId?: string;
  phone?: string;
  email?: string;
  merchantName?: string;
  presetAmount?: string;
  note?: string;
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
