import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BankAccount, BankAccountDraft } from '../types';

const ACCOUNTS_STORAGE_KEY = 'swarpay_bank_accounts';
const ACTIVE_ACCOUNT_STORAGE_KEY = 'swarpay_active_account_id';

export function maskAccountNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  const tail = digits.slice(-4) || '0000';
  return `•••• ${tail}`;
}

export function generateSimulatedAccountNumber(): string {
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `99001100${suffix}`;
}

interface BankAccountContextValue {
  accounts: BankAccount[];
  activeAccount: BankAccount | null;
  isAccountsLoaded: boolean;
  addAccount: (draft: BankAccountDraft) => Promise<BankAccount>;
  selectActiveAccount: (accountId: string) => Promise<void>;
  removeAccount: (accountId: string) => Promise<void>;
}

const BankAccountContext = createContext<BankAccountContextValue | undefined>(
  undefined
);

export const BankAccountProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [isAccountsLoaded, setIsAccountsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function loadAccounts() {
      try {
        const [rawList, rawActiveId] = await Promise.all([
          AsyncStorage.getItem(ACCOUNTS_STORAGE_KEY),
          AsyncStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY),
        ]);

        if (!mounted) {
          return;
        }

        const parsed: BankAccount[] = rawList ? JSON.parse(rawList) : [];
        if (Array.isArray(parsed)) {
          setAccounts(parsed);
          if (rawActiveId && parsed.some((a) => a.id === rawActiveId)) {
            setActiveAccountId(rawActiveId);
          } else if (parsed.length > 0) {
            setActiveAccountId(parsed[0].id);
          }
        }
      } catch {
        // Fallback to empty accounts if storage is unreadable.
      } finally {
        if (mounted) {
          setIsAccountsLoaded(true);
        }
      }
    }

    void loadAccounts();
    return () => {
      mounted = false;
    };
  }, []);

  const persistAccounts = useCallback(
    async (nextAccounts: BankAccount[], nextActiveId: string | null) => {
      setAccounts(nextAccounts);
      setActiveAccountId(nextActiveId);
      try {
        await AsyncStorage.setItem(
          ACCOUNTS_STORAGE_KEY,
          JSON.stringify(nextAccounts)
        );
        if (nextActiveId) {
          await AsyncStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, nextActiveId);
        } else {
          await AsyncStorage.removeItem(ACTIVE_ACCOUNT_STORAGE_KEY);
        }
      } catch {
        // Non-fatal persistence error.
      }
    },
    []
  );

  const addAccount = useCallback(
    async (draft: BankAccountDraft): Promise<BankAccount> => {
      const created: BankAccount = {
        id: `acc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        displayName: draft.displayName.trim(),
        accountType: draft.accountType,
        maskedAccountNumber: maskAccountNumber(draft.rawAccountNumber),
        upiId: draft.upiId?.trim() || undefined,
        isSimulated: true,
        createdAt: new Date().toISOString(),
      };

      const nextList = [...accounts, created];
      await persistAccounts(nextList, created.id);
      return created;
    },
    [accounts, persistAccounts]
  );

  const selectActiveAccount = useCallback(
    async (accountId: string) => {
      if (!accounts.some((a) => a.id === accountId)) {
        return;
      }
      setActiveAccountId(accountId);
      try {
        await AsyncStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, accountId);
      } catch {
        // Ignore persistence error.
      }
    },
    [accounts]
  );

  const removeAccount = useCallback(
    async (accountId: string) => {
      const nextList = accounts.filter((a) => a.id !== accountId);
      const nextActive =
        activeAccountId === accountId
          ? nextList[0]?.id ?? null
          : activeAccountId;
      await persistAccounts(nextList, nextActive);
    },
    [accounts, activeAccountId, persistAccounts]
  );

  const activeAccount =
    accounts.find((a) => a.id === activeAccountId) || accounts[0] || null;

  return (
    <BankAccountContext.Provider
      value={{
        accounts,
        activeAccount,
        isAccountsLoaded,
        addAccount,
        selectActiveAccount,
        removeAccount,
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
