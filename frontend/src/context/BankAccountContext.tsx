import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bankAccountService, isApiConfigured } from '../services/api';
import {
  AccountType,
  ApiError,
  BackendBankAccount,
  BankAccount,
  BankAccountDraft,
} from '../types';
import { useAuth } from './AuthContext';

const ACCOUNTS_KEY_PREFIX = 'swarpay_bank_accounts_v2_';
const ACTIVE_ACCOUNT_KEY_PREFIX = 'swarpay_active_account_id_v2_';

export function maskAccountNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const tail = digits.slice(-4) || '0000';
  return `•••• ${tail}`;
}

export function generateSimulatedAccountNumber(): string {
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `99001100${suffix}`;
}

function normalizeAccountType(raw?: string | null): AccountType {
  const lower = String(raw || '').trim().toLowerCase();
  return lower === 'current' || lower === 'business' ? 'current' : 'savings';
}

function mapBackendAccount(
  item: BackendBankAccount,
  ownerKey: string
): BankAccount {
  const bankName = item.bank_name || item.display_name;
  return {
    id: item.id,
    ownerId: ownerKey,
    displayName: item.display_name || bankName,
    bankId: item.bank_id ?? undefined,
    bankName: bankName ?? undefined,
    accountHolderName: item.account_holder_name ?? undefined,
    accountType: normalizeAccountType(item.account_type),
    maskedAccountNumber: item.masked_account_number,
    upiId: item.upi_id ?? undefined,
    balance: item.balance,
    isSimulated: true,
    createdAt: item.created_at || new Date().toISOString(),
  };
}

interface BankAccountContextValue {
  accounts: BankAccount[];
  activeAccount: BankAccount | null;
  isAccountsLoaded: boolean;
  backendSyncPending: boolean;
  ownerScopeKey: string | null;
  addAccount: (
    draft: BankAccountDraft,
    explicitOwnerKey?: string
  ) => Promise<BankAccount>;
  selectActiveAccount: (accountId: string) => Promise<void>;
  removeAccount: (accountId: string) => Promise<void>;
  refreshAccounts: () => Promise<void>;
}

const BankAccountContext = createContext<BankAccountContextValue | undefined>(
  undefined
);

export const BankAccountProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isDemoPreview, profile, session } = useAuth();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [isAccountsLoaded, setIsAccountsLoaded] = useState(false);
  const [backendSyncPending, setBackendSyncPending] = useState(true);

  const ownerScopeKey = useMemo(() => {
    if (isAuthenticated && session) {
      return profile?.id || session.userId || session.phone || null;
    }
    if (isDemoPreview) {
      return 'demo_preview';
    }
    return null;
  }, [isAuthenticated, isDemoPreview, profile?.id, session]);

  const persistLocalAccounts = useCallback(
    async (
      scopeKey: string,
      nextAccounts: BankAccount[],
      nextActiveId: string | null
    ) => {
      setAccounts(nextAccounts);
      setActiveAccountId(nextActiveId);
      try {
        await AsyncStorage.setItem(
          `${ACCOUNTS_KEY_PREFIX}${scopeKey}`,
          JSON.stringify(nextAccounts)
        );
        if (nextActiveId) {
          await AsyncStorage.setItem(
            `${ACTIVE_ACCOUNT_KEY_PREFIX}${scopeKey}`,
            nextActiveId
          );
        } else {
          await AsyncStorage.removeItem(`${ACTIVE_ACCOUNT_KEY_PREFIX}${scopeKey}`);
        }
      } catch {
      }
    },
    []
  );

  const refreshAccounts = useCallback(async () => {
    if (!ownerScopeKey) {
      setAccounts([]);
      setActiveAccountId(null);
      setBackendSyncPending(false);
      setIsAccountsLoaded(true);
      return;
    }

    setIsAccountsLoaded(false);

    if (isAuthenticated && !isDemoPreview && isApiConfigured()) {
      try {
        const res = await bankAccountService.listAccounts();
        const mapped = res.accounts.map((item) =>
          mapBackendAccount(item, ownerScopeKey)
        );
        const backendActive =
          res.active_account_id &&
          mapped.some((acc) => acc.id === res.active_account_id)
            ? res.active_account_id
            : res.accounts.find((a) => a.is_active)?.id || mapped[0]?.id || null;
        setBackendSyncPending(false);
        await persistLocalAccounts(ownerScopeKey, mapped, backendActive);
        setIsAccountsLoaded(true);
        return;
      } catch (err) {
        const apiErr = err as ApiError;
        if (apiErr.status === 404 || apiErr.status === 405 || apiErr.status === 501) {
          setBackendSyncPending(true);
        }
      }
    } else {
      setBackendSyncPending(true);
    }

    try {
      const [rawList, rawActiveId] = await Promise.all([
        AsyncStorage.getItem(`${ACCOUNTS_KEY_PREFIX}${ownerScopeKey}`),
        AsyncStorage.getItem(`${ACTIVE_ACCOUNT_KEY_PREFIX}${ownerScopeKey}`),
      ]);

      const parsed: BankAccount[] = rawList ? JSON.parse(rawList) : [];
      if (Array.isArray(parsed)) {
        const scoped = parsed
          .filter((acc) => !acc.ownerId || acc.ownerId === ownerScopeKey)
          .map((acc) => ({
            ...acc,
            accountType: normalizeAccountType(acc.accountType),
          }));
        setAccounts(scoped);
        if (rawActiveId && scoped.some((a) => a.id === rawActiveId)) {
          setActiveAccountId(rawActiveId);
        } else {
          setActiveAccountId(scoped[0]?.id ?? null);
        }
      } else {
        setAccounts([]);
        setActiveAccountId(null);
      }
    } catch {
      setAccounts([]);
      setActiveAccountId(null);
    } finally {
      setIsAccountsLoaded(true);
    }
  }, [ownerScopeKey, isAuthenticated, isDemoPreview, persistLocalAccounts]);

  useEffect(() => {
    void refreshAccounts();
  }, [refreshAccounts]);

  const addAccount = useCallback(
    async (
      draft: BankAccountDraft,
      explicitOwnerKey?: string
    ): Promise<BankAccount> => {
      const targetScope = explicitOwnerKey || ownerScopeKey || 'demo_preview';
      const normalizedType = normalizeAccountType(draft.accountType);

      if (isAuthenticated && !isDemoPreview && isApiConfigured()) {
        try {
          const remote = await bankAccountService.createAccount({
            display_name: draft.displayName.trim() || draft.bankName?.trim(),
            bank_id: draft.bankId,
            bank_name: draft.bankName?.trim() || draft.displayName.trim(),
            account_holder_name: draft.accountHolderName?.trim() || undefined,
            account_type: normalizedType,
            account_number: draft.rawAccountNumber,
            upi_id: draft.upiId?.trim() || undefined,
          });
          const mapped = mapBackendAccount(remote, targetScope);
          setBackendSyncPending(false);
          const nextList = [...accounts, mapped];
          await persistLocalAccounts(targetScope, nextList, mapped.id);
          return mapped;
        } catch (err) {
          const apiErr = err as ApiError;
          if (apiErr.status !== 404 && apiErr.status !== 405 && apiErr.status !== 501) {
            throw err;
          }
          setBackendSyncPending(true);
        }
      }

      const created: BankAccount = {
        id: `acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        ownerId: targetScope,
        displayName: draft.displayName.trim(),
        bankId: draft.bankId,
        bankName: draft.bankName?.trim() || draft.displayName.trim(),
        accountHolderName: draft.accountHolderName?.trim(),
        accountType: normalizedType,
        maskedAccountNumber: maskAccountNumber(draft.rawAccountNumber),
        upiId: draft.upiId?.trim() || undefined,
        isSimulated: true,
        createdAt: new Date().toISOString(),
      };

      const nextList =
        targetScope === ownerScopeKey ? [...accounts, created] : [created];
      await persistLocalAccounts(targetScope, nextList, created.id);
      return created;
    },
    [ownerScopeKey, isAuthenticated, isDemoPreview, accounts, persistLocalAccounts]
  );

  const selectActiveAccount = useCallback(
    async (accountId: string) => {
      if (!ownerScopeKey || !accounts.some((a) => a.id === accountId)) {
        return;
      }

      if (isAuthenticated && !isDemoPreview && isApiConfigured()) {
        try {
          const updated = await bankAccountService.selectActiveAccount(accountId);
          setBackendSyncPending(false);
          const nextList = accounts.map((acc) =>
            acc.id === updated.id ? mapBackendAccount(updated, ownerScopeKey) : acc
          );
          await persistLocalAccounts(ownerScopeKey, nextList, accountId);
          return;
        } catch (err) {
          const apiErr = err as ApiError;
          if (apiErr.status !== 404 && apiErr.status !== 405 && apiErr.status !== 501) {
            throw err;
          }
          setBackendSyncPending(true);
        }
      }

      setActiveAccountId(accountId);
      try {
        await AsyncStorage.setItem(
          `${ACTIVE_ACCOUNT_KEY_PREFIX}${ownerScopeKey}`,
          accountId
        );
      } catch {
      }
    },
    [ownerScopeKey, accounts, isAuthenticated, isDemoPreview, persistLocalAccounts]
  );

  const removeAccount = useCallback(
    async (accountId: string) => {
      if (!ownerScopeKey) {
        return;
      }

      if (isAuthenticated && !isDemoPreview && isApiConfigured()) {
        try {
          await bankAccountService.removeAccount(accountId);
          setBackendSyncPending(false);
        } catch (err) {
          const apiErr = err as ApiError;
          if (apiErr.status !== 404 && apiErr.status !== 405 && apiErr.status !== 501) {
            throw err;
          }
          setBackendSyncPending(true);
        }
      }

      const nextList = accounts.filter((a) => a.id !== accountId);
      const nextActive =
        activeAccountId === accountId
          ? nextList[0]?.id ?? null
          : activeAccountId;
      await persistLocalAccounts(ownerScopeKey, nextList, nextActive);
    },
    [
      ownerScopeKey,
      accounts,
      activeAccountId,
      isAuthenticated,
      isDemoPreview,
      persistLocalAccounts,
    ]
  );

  const activeAccount =
    accounts.find((a) => a.id === activeAccountId) || accounts[0] || null;

  return (
    <BankAccountContext.Provider
      value={{
        accounts,
        activeAccount,
        isAccountsLoaded,
        backendSyncPending,
        ownerScopeKey,
        addAccount,
        selectActiveAccount,
        removeAccount,
        refreshAccounts,
      }}
    >
      {children}
    </BankAccountContext.Provider>
  );
};

export function useBankAccounts(): BankAccountContextValue {
  const context = useContext(BankAccountContext);
  if (!context) {
    throw new Error(
      'useBankAccounts must be used inside a BankAccountProvider.'
    );
  }
  return context;
}
