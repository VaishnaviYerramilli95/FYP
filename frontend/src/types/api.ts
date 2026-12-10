export type AccountType = 'personal' | 'business';
export type AppLanguage = 'en' | 'te';

export interface ApiError {
  status: number | null;
  message: string;
  isNetworkError: boolean;
}

/**
 * Simulated bank account entity (separate from user profile).
 * Stored locally for academic MVP until Member 2 adds /bank-accounts APIs.
 */
export interface BankAccount {
  id: string;
  displayName: string;
  accountType: AccountType;
  maskedAccountNumber: string;
  upiId?: string;
  isSimulated: true;
  createdAt: string;
}

export interface BankAccountDraft {
  displayName: string;
  accountType: AccountType;
  rawAccountNumber: string;
  upiId?: string;
}

/**
 * Agreed Mobile + PIN UI payload (pending Member 2 backend alignment).
 */
export interface MobilePinLoginPayload {
  phone: string;
  pin: string;
}

/**
 * Agreed Mobile + PIN registration payload with initial simulated bank account.
 */
export interface MobilePinRegisterPayload {
  full_name: string;
  phone: string;
  pin: string;
  initialAccount: BankAccountDraft;
}

/**
 * Actual backend request for POST /users/register (backend/app/schemas/user.py).
 */
export interface BackendRegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  account_type?: AccountType;
}

/**
 * Actual backend response for POST /users/register.
 */
export interface BackendRegisterResponse {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  message: string;
}

/**
 * Actual backend request for POST /users/login (backend/app/schemas/user.py).
 */
export interface BackendLoginRequest {
  email: string;
  password: string;
  account_type: AccountType;
}

/**
 * Actual backend response for POST /users/login.
 */
export interface BackendLoginResponse {
  message: string;
  access_token: string;
  token_type: 'bearer';
  account_type: AccountType;
  full_name: string;
}

/**
 * Actual backend response for GET /users/me.
 */
export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  account_type: AccountType;
  balance: string | number;
}

export interface UserProfileResponse {
  message: string;
  user: UserProfile;
}

/**
 * Actual backend request for POST /transactions/send.
 */
export interface SendMoneyRequest {
  receiver_email: string;
  amount: string;
  description?: string;
  idempotency_key: string;
}

/**
 * Actual backend response for POST /transactions/send.
 */
export interface SendMoneyResponse {
  message: string;
  transaction_id: string;
  amount: string;
  receiver_email: string;
  status: string;
}

/**
 * Actual backend item for GET /transactions/history and GET /transactions/{transaction_id}.
 */
export interface TransactionItem {
  transaction_id: string;
  transaction_type: string;
  amount: string;
  sender_email: string;
  receiver_email: string;
  description: string | null;
  status: string;
  created_at: string;
}

export interface TransactionHistoryResponse {
  total: number;
  skip: number;
  limit: number;
  transactions: TransactionItem[];
}

/**
 * Actual backend response for GET /transactions/business/summary.
 */
export interface BusinessSummaryResponse {
  business_name: string;
  total_income: string;
  total_expenses: string;
  income_transactions: number;
  expense_transactions: number;
  current_balance: string;
}

export interface DatabaseHealthResponse {
  database: string;
  status: 'Connected' | 'Disconnected';
}

export interface AuthSession {
  accessToken: string;
  fullName: string;
  accountType: AccountType;
  phone?: string;
  email?: string;
}

export interface HelpChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
