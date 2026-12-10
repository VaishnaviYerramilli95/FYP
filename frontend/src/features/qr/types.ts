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
