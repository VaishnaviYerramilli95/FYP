import { AccountType, BankAccount } from '../../types';
import { ParsedQrRecipient, QrAccountClassification } from './types';

export interface VerifiedBackendQrMatch {
  matched: boolean;
  accountType?: AccountType;
  accountId?: string;
  displayName?: string;
}

export function hasTrustworthyMerchantMetadata(
  recipient: ParsedQrRecipient
): boolean {
  const mc = recipient.merchantCategoryCode?.trim();
  if (!mc) {
    return false;
  }
  return /^(?!0000)\d{4}$/.test(mc);
}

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
