export type AppLanguage = 'en' | 'te';

export interface HelpChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actionRoute?:
    | 'Home'
    | 'Tutorial'
    | 'Balance'
    | 'SendMoney'
    | 'TransactionHistory'
    | 'ScanQR'
    | 'BusinessSummary'
    | 'ManageAccounts'
    | 'Help'
    | 'Profile'
    | 'Settings'
    | 'VoiceAssistant';
  actionLabel?: string;
}

export type AccountType = 'savings' | 'current';

export type LegacyAccountType = AccountType | 'personal' | 'business';

export interface BankAccount {
  id: string;
  ownerId: string;
  displayName: string;
  bankId?: string;
  bankName?: string;
  accountHolderName?: string;
  accountType: AccountType;
  maskedAccountNumber: string;
  upiId?: string;
  isSimulated?: boolean;
  createdAt: string;
}

export interface BankAccountDraft {
  displayName: string;
  bankId?: string;
  bankName?: string;
  accountHolderName?: string;
  accountType: AccountType;
  rawAccountNumber: string;
  upiId?: string;
}

export interface BackendBankAccount {
  id: string;
  display_name: string;
  bank_id?: string | null;
  bank_name?: string | null;
  account_holder_name?: string | null;
  account_type: AccountType;
  masked_account_number: string;
  upi_id?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CreateBankAccountRequest {
  display_name?: string;
  bank_id?: string;
  bank_name?: string;
  account_holder_name?: string;
  account_type: AccountType;
  account_number: string;
  upi_id?: string;
}

export interface BankAccountsListResponse {
  accounts: BackendBankAccount[];
  active_account_id: string | null;
}

export interface VerifyPinRequest {
  pin: string;
}

export interface VerifyPinResponse {
  verified: boolean;
  message: string;
}

export interface BiometricEnrollResponse {
  enabled: boolean;
  biometric_token: string;
  message: string;
}

export interface BiometricDisableResponse {
  enabled: boolean;
  message: string;
}

export interface BiometricLoginRequest {
  phone: string;
  biometric_token: string;
}

export interface MobilePinRegisterPayload {
  full_name: string;
  phone: string;
  pin: string;
  confirm_pin: string;
  preferred_language: AppLanguage;
  initialAccount: BankAccountDraft;
}

export interface MobilePinRegisterResponse {
  id: string;
  full_name: string;
  phone: string;
  account_type: AccountType;
  message: string;
}

export interface MobilePinLoginPayload {
  phone: string;
  pin: string;
}

export interface MobilePinLoginResponse {
  message: string;
  access_token: string;
  token_type: 'bearer';
  account_type: AccountType;
  full_name: string;
  phone?: string;
  id?: string;
  biometric_enabled?: boolean;
}

export interface BalanceEnquiryRequest {
  account_id?: string;
  auth_method?: 'pin' | 'biometric';
  pin?: string;
  biometric_token?: string;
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
}

export interface RecipientLookupResponse {
  found: boolean;
  recipient_type?: 'swarpay_registered' | 'external_upi' | 'unregistered';
  full_name?: string | null;
  phone?: string | null;
  upi_id?: string | null;
  message?: string | null;
}

export interface BackendRegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  account_type?: AccountType;
}

export interface BackendRegisterResponse {
  id: string;
  full_name: string;
  phone: string;
  message: string;
}

export interface BackendLoginRequest {
  email: string;
  password: string;
  account_type: AccountType;
}

export interface BackendLoginResponse {
  message: string;
  access_token: string;
  token_type: 'bearer';
  account_type: AccountType;
  full_name: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string;
  account_type: AccountType;
  biometric_enabled?: boolean;
}

export interface UserProfileResponse {
  message: string;
  user: UserProfile;
}

export interface SendMoneyRequest {
  receiver_phone?: string;
  receiver_upi_id?: string;
  receiver_name?: string;
  account_id?: string;
  amount: string;
  description?: string;
  idempotency_key: string;
  auth_method?: 'pin' | 'biometric';
  pin?: string;
  biometric_token?: string;
}

export interface SendMoneyResponse {
  message: string;
  already_processed?: boolean;
  transaction_id: string;
  amount: string;
  sender_name?: string | null;
  receiver_name?: string | null;
  receiver_phone?: string;
  receiver_upi_id?: string;
  is_external_upi?: boolean;
  status: string;
}

export interface TransactionItem {
  transaction_id: string;
  transaction_type: string;
  amount: string;
  sender_name?: string;
  sender_phone?: string;
  sender_account_id?: string | null;
  sender_account_name?: string | null;
  sender_bank_id?: string | null;
  sender_bank_name?: string | null;
  receiver_name?: string;
  receiver_phone?: string;
  receiver_upi_id?: string;
  receiver_account_id?: string | null;
  receiver_account_name?: string | null;
  receiver_bank_id?: string | null;
  receiver_bank_name?: string | null;
  direction?: 'incoming' | 'outgoing';
  is_external_upi?: boolean;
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
  sender_name?: string;
  receiver_name?: string;
  receiver_upi_id?: string;
  description: string | null;
  status: string;
  created_at: string;
  created_at_ist?: string;
}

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

export interface AuthSession {
  userId?: string;
  accessToken: string;
  fullName: string;
  accountType: AccountType;
  phone?: string;
  biometricEnabled?: boolean;
}

export interface HealthResponse {
  project: string;
  app: string;
  backend: string;
  status: string;
}

export interface DatabaseHealthResponse {
  database: string;
  status: string;
}

export interface ApiError {
  status: number | null;
  message: string;
  isNetworkError: boolean;
}
