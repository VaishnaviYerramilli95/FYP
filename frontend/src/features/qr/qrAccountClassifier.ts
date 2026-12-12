import { AccountType, BankAccount } from '../../types';
import { ParsedQrRecipient, QrAccountClassification } from './types';

export interface VerifiedBackendQrMatch {
  matched: boolean;
  accountType?: AccountType;
  accountId?: string;
  displayName?: string;
}

/**
 * Checks whether scanned QR metadata contains trustworthy NPCI merchant indicators.
 * Personal P2P QRs on PhonePe / Google Pay / Paytm often omit `mc` or set `mc=0000`.
 * Only a valid 4-digit non-zero Merchant Category Code (e.g. `5411`, `5812`) counts
 * as verified merchant metadata in the QR URI itself.
 */
export function hasTrustworthyMerchantMetadata(
  recipient: ParsedQrRecipient
): boolean {
  const mc = recipient.merchantCategoryCode?.trim();
  if (!mc) {
    return false;
  }
  return /^(?!0000)\d{4}$/.test(mc);
}

/**
 * Identifies whether a scanned UPI QR represents Personal, Business, or Unknown
 * without ever guessing from UPI handle suffixes (@ybl, @okaxis, @paytm) or
 * applying ML heuristics.
 *
 * Priority:
 * 1. Logged-in user's own authenticated SwarPay accounts (`ownAccounts`).
 * 2. Safe authenticated backend account match (`backendMatch`), if available.
 * 3. Trustworthy merchant metadata (`mc` != `0000`) encoded in the QR URI.
 * 4. Otherwise returns `unknown`.
 */
export function classifyScannedQrAccount(
  recipient: ParsedQrRecipient,
  ownAccounts: BankAccount[] = [],
  backendMatch?: VerifiedBackendQrMatch | null
): QrAccountClassification {
  const scannedUpi = recipient.upiId?.trim().toLowerCase();

  if (scannedUpi && ownAccounts.length > 0) {
    const matchedOwn = ownAccounts.find(
      (acc) => acc.upiId && acc.upiId.trim().toLowerCase() === scannedUpi
    );
    if (matchedOwn) {
      return {
        accountTypeStatus: matchedOwn.accountType,
        verificationSource: 'own_account',
        matchedOwnAccountId: matchedOwn.id,
        matchedOwnAccountName: matchedOwn.displayName,
      };
    }
  }

  if (backendMatch?.matched && backendMatch.accountType) {
    return {
      accountTypeStatus: backendMatch.accountType,
      verificationSource: 'backend_verified',
      matchedOwnAccountId: backendMatch.accountId,
      matchedOwnAccountName: backendMatch.displayName,
    };
  }

  if (hasTrustworthyMerchantMetadata(recipient)) {
    return {
      accountTypeStatus: 'business',
      verificationSource: 'merchant_metadata',
    };
  }

  return {
    accountTypeStatus: 'unknown',
    verificationSource: 'unverified',
  };
}
