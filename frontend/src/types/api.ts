export type AccountType = 'personal' | 'business';
export type AppLanguage = 'en' | 'te';

export interface ApiError {
  status: number | null;
  message: string;
  isNetworkError: boolean;
}

/**
 * Simulated bank account entity (separate from user profile).
 * Scoped per authenticated user (and synced with /bank-accounts when available).
 */
export interface BankAccount {
  id: string;
  ownerId?: string;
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

export interface CreateBankAccountRequest {
  display_name: string;
  account_type: AccountType;
  account_number: string;
  upi_id?: string;
}

export interface BackendBankAccount {
  id: string;
  display_name: string;
  account_type: AccountType;
  masked_account_number: string;
  upi_id?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface BankAccountsListResponse {
  accounts: BackendBankAccount[];
  active_account_id?: string | null;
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

export interface VerifyPinRequest {
  pin: string;
}

export interface VerifyPinResponse {
  verified: boolean;
  message: string;
}

export interface BalanceEnquiryRequest {
  account_id?: string;
  pin: string;
}

export interface BalanceEnquiryResponse {
  balance: string;
  account_id?: string;
  account_type: AccountType;
  currency: string;
}

export interface RecipientLookupRequest {
  phone?: string;
  upi_id?: string;
  email?: string;
}

export interface RecipientLookupResponse {
  found: boolean;
  full_name: string;
  phone?: string;
  upi_id?: string;
  email?: string;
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
 * Request for POST /transactions/send.
 * Supports current backend receiver_email as well as agreed receiver_phone / receiver_upi_id.
 */
export interface SendMoneyRequest {
  receiver_email?: string;
  receiver_phone?: string;
  receiver_upi_id?: string;
  account_id?: string;
  amount: string;
  description?: string;
  idempotency_key: string;
}

/**
 * Response for POST /transactions/send.
 */
export interface SendMoneyResponse {
  message: string;
  transaction_id: string;
  amount: string;
  receiver_email?: string;
  receiver_phone?: string;
  receiver_upi_id?: string;
  status: string;
}

/**
 * Item for GET /transactions/history and GET /transactions/{transaction_id}.
 */
export interface TransactionItem {
  transaction_id: string;
  transaction_type: string;
  amount: string;
  sender_email: string;
  receiver_email: string;
  sender_name?: string;
  sender_phone?: string;
  receiver_name?: string;
  receiver_phone?: string;
  receiver_upi_id?: string;
  direction?: 'incoming' | 'outgoing';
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

export interface BusinessTransactionItem {
  transaction_id: string;
  transaction_type: string;
  direction: 'incoming' | 'outgoing';
  amount: string;
  sender_email?: string;
  receiver_email?: string;
  sender_name?: string;
  receiver_name?: string;
  receiver_upi_id?: string;
  description: string | null;
  status: string;
  created_at: string;
  created_at_ist?: string;
}

/**
 * Response for GET /business/summary/daily and GET /transactions/business/summary.
 * Supports both all-time Member 2 shape and daily IST-filtered Member 4 shape.
 */
export interface BusinessSummaryResponse {
  account_id?: string;
  business_name: string;
  date?: string;
  currency?: string;
  timezone?: string;
  total_income: string;
  total_expenses: string;
  income_transactions: number;
  expense_transactions: number;
  current_balance: string;
  period?: 'today' | 'all_time';
  summary_date?: string;
  today_income?: string;
  today_expenses?: string;
  net_balance?: string;
  transaction_count?: number;
  recent_transactions?: BusinessTransactionItem[];
}

export interface BusinessTransactionsResponse {
  account_id: string;
  date: string;
  timezone?: string;
  transactions: BusinessTransactionItem[];
}

export interface OwnAccountQrMatchResponse {
  matched: boolean;
  account_type?: AccountType | null;
  account_id?: string | null;
  display_name?: string | null;
}

export interface DatabaseHealthResponse {
  database: string;
  status: 'Connected' | 'Disconnected';
}

export interface AuthSession {
  userId?: string;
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
  actionRoute?:
    | 'ScanQR'
    | 'SendMoney'
    | 'Balance'
    | 'TransactionHistory'
    | 'BusinessSummary'
    | 'ManageAccounts'
    | 'VoiceAssistant'
    | 'Tutorial'
    | 'Profile';
  actionLabel?: string;
}
