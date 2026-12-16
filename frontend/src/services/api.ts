import axios, { AxiosError, AxiosInstance } from 'axios';
import {
  ApiError,
  BackendBankAccount,
  BackendLoginRequest,
  BackendLoginResponse,
  BackendRegisterRequest,
  BackendRegisterResponse,
  BalanceEnquiryRequest,
  BalanceEnquiryResponse,
  BankAccountsListResponse,
  BiometricDisableResponse,
  BiometricEnrollResponse,
  BiometricLoginRequest,
  BusinessSummaryResponse,
  BusinessTransactionsResponse,
  CreateBankAccountRequest,
  DatabaseHealthResponse,
  MobilePinLoginPayload,
  MobilePinLoginResponse,
  MobilePinRegisterPayload,
  MobilePinRegisterResponse,
  OwnAccountQrMatchResponse,
  RecipientLookupRequest,
  RecipientLookupResponse,
  SendMoneyRequest,
  SendMoneyResponse,
  TransactionHistoryResponse,
  TransactionItem,
  UserProfileResponse,
  VerifyPinRequest,
  VerifyPinResponse,
} from '../types';
import { getAuthToken } from '../utils/tokenStorage';

interface FastApiValidationDetail {
  msg?: string;
  loc?: Array<string | number>;
}

interface FastApiErrorBody {
  detail?: string | FastApiValidationDetail[];
}

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!configured) {
    return '';
  }
  return configured.trim().replace(/\/+$/, '');
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function normalizeApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<FastApiErrorBody>;

    if (!axiosError.response) {
      return {
        status: null,
        message: 'Unable to connect right now. Please try again.',
        isNetworkError: true,
      };
    }

    const { status, data } = axiosError.response;
    let message = 'Something went wrong. Please try again.';

    if (status >= 500) {
      message = 'Unable to process your request right now. Please try again.';
    } else if (data && typeof data.detail === 'string') {
      message = data.detail;
    } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
      message = data.detail
        .map((item) => item.msg || 'Please check your input and try again.')
        .join('; ');
    }

    return {
      status,
      message,
      isNetworkError: false,
    };
  }

  if (error instanceof Error) {
    const safeMessage = /SecureStore|values must be strings/i.test(error.message)
      ? 'Unable to process your request right now. Please try again.'
      : error.message;
    return {
      status: null,
      message: safeMessage,
      isNetworkError: false,
    };
  }

  return {
    status: null,
    message: 'An unexpected error occurred.',
    isNetworkError: false,
  };
}

function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: getApiBaseUrl(),
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use(async (config) => {
    const currentBaseUrl = getApiBaseUrl();
    if (!currentBaseUrl) {
      return Promise.reject(
        new Error(
          'Backend API URL is not configured. Set EXPO_PUBLIC_API_BASE_URL in frontend/.env.'
        )
      );
    }

    config.baseURL = currentBaseUrl;
    const token = await getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }
      return Promise.reject(normalizeApiError(error));
    }
  );

  return client;
}

export const apiClient = createApiClient();

export const healthService = {
  async checkBackend(): Promise<{ project: string; backend: string; status: string }> {
    const response = await apiClient.get('/health');
    return response.data;
  },

  async checkDatabase(): Promise<DatabaseHealthResponse> {
    const response = await apiClient.get<DatabaseHealthResponse>('/database-health');
    return response.data;
  },
};

export const authService = {
  async register(payload: BackendRegisterRequest): Promise<BackendRegisterResponse> {
    const response = await apiClient.post<BackendRegisterResponse>(
      '/users/register',
      payload
    );
    return response.data;
  },

  async registerMobilePin(
    payload: MobilePinRegisterPayload
  ): Promise<MobilePinRegisterResponse> {
    const response = await apiClient.post<MobilePinRegisterResponse>(
      '/users/register',
      {
        full_name: payload.full_name,
        phone: payload.phone,
        pin: payload.pin,
        confirm_pin: payload.confirm_pin,
        initial_account: {
          display_name: payload.initialAccount.displayName,
          bank_id: payload.initialAccount.bankId,
          bank_name: payload.initialAccount.bankName,
          account_holder_name: payload.initialAccount.accountHolderName,
          account_type: payload.initialAccount.accountType,
          account_number: payload.initialAccount.rawAccountNumber,
          upi_id: payload.initialAccount.upiId,
        },
      }
    );
    return response.data;
  },

  async login(payload: BackendLoginRequest): Promise<BackendLoginResponse> {
    const response = await apiClient.post<BackendLoginResponse>(
      '/users/login',
      payload
    );
    return response.data;
  },

  async loginMobilePin(
    payload: MobilePinLoginPayload
  ): Promise<MobilePinLoginResponse> {
    const response = await apiClient.post<MobilePinLoginResponse>(
      '/users/login',
      payload
    );
    return response.data;
  },

  async loginBiometric(
    payload: BiometricLoginRequest
  ): Promise<MobilePinLoginResponse> {
    const response = await apiClient.post<MobilePinLoginResponse>(
      '/users/biometric-login',
      payload
    );
    return response.data;
  },

  async enrollBiometric(
    payload: VerifyPinRequest
  ): Promise<BiometricEnrollResponse> {
    const response = await apiClient.post<BiometricEnrollResponse>(
      '/users/biometric/enroll',
      payload
    );
    return response.data;
  },

  async disableBiometric(): Promise<BiometricDisableResponse> {
    const response = await apiClient.post<BiometricDisableResponse>(
      '/users/biometric/disable'
    );
    return response.data;
  },

  async verifyPin(payload: VerifyPinRequest): Promise<VerifyPinResponse> {
    const response = await apiClient.post<VerifyPinResponse>(
      '/users/verify-pin',
      payload
    );
    return response.data;
  },
};

export const userService = {
  async getMyProfile(): Promise<UserProfileResponse> {
    const response = await apiClient.get<UserProfileResponse>('/users/me');
    return response.data;
  },
};

export const bankAccountService = {
  async listAccounts(): Promise<BankAccountsListResponse> {
    const response = await apiClient.get<BankAccountsListResponse>('/bank-accounts');
    return response.data;
  },

  async createAccount(
    payload: CreateBankAccountRequest
  ): Promise<BackendBankAccount> {
    const response = await apiClient.post<BackendBankAccount>(
      '/bank-accounts',
      payload
    );
    return response.data;
  },

  async selectActiveAccount(accountId: string): Promise<BackendBankAccount> {
    const response = await apiClient.patch<BackendBankAccount>(
      `/bank-accounts/${accountId}/select`
    );
    return response.data;
  },

  async removeAccount(accountId: string): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/bank-accounts/${accountId}`
    );
    return response.data;
  },
};

export const accountService = {
  async getBalance(payload: BalanceEnquiryRequest): Promise<BalanceEnquiryResponse> {
    const response = await apiClient.post<BalanceEnquiryResponse>(
      '/accounts/balance',
      payload
    );
    return response.data;
  },
};

export const transactionService = {
  async lookupRecipient(
    payload: RecipientLookupRequest
  ): Promise<RecipientLookupResponse> {
    const response = await apiClient.post<RecipientLookupResponse>(
      '/transactions/lookup',
      payload
    );
    return response.data;
  },

  async sendMoney(payload: SendMoneyRequest): Promise<SendMoneyResponse> {
    const response = await apiClient.post<SendMoneyResponse>(
      '/transactions/send',
      payload
    );
    return response.data;
  },

  async getHistory(
    skip = 0,
    limit = 20,
    accountId?: string
  ): Promise<TransactionHistoryResponse> {
    const params: Record<string, string | number> = { skip, limit };
    if (accountId) {
      params.account_id = accountId;
    }
    const response = await apiClient.get<TransactionHistoryResponse>(
      '/transactions/history',
      { params }
    );
    return response.data;
  },

  async getTransactionById(transactionId: string): Promise<TransactionItem> {
    const response = await apiClient.get<TransactionItem>(
      `/transactions/${transactionId}`
    );
    return response.data;
  },

  async getBusinessSummary(
    period: 'today' | 'all_time' = 'today'
  ): Promise<BusinessSummaryResponse> {
    const response = await apiClient.get<BusinessSummaryResponse>(
      '/transactions/business/summary',
      { params: { period } }
    );
    return response.data;
  },
};

export const businessService = {
  async getDailySummary(params?: {
    accountId?: string;
    date?: string;
  }): Promise<BusinessSummaryResponse> {
    const queryParams: Record<string, string> = {};
    if (params?.accountId) {
      queryParams.account_id = params.accountId;
    }
    if (params?.date) {
      queryParams.date = params.date;
    }

    try {
      const response = await apiClient.get<BusinessSummaryResponse>(
        '/business/summary/daily',
        { params: queryParams }
      );
      return response.data;
    } catch (err) {
      const apiErr = normalizeApiError(err);
      if (apiErr.status === 404 && !apiErr.message.toLowerCase().includes('account')) {
        return transactionService.getBusinessSummary('today');
      }
      throw err;
    }
  },

  async getDailyTransactions(params?: {
    accountId?: string;
    date?: string;
    limit?: number;
  }): Promise<BusinessTransactionsResponse> {
    const queryParams: Record<string, string | number> = {};
    if (params?.accountId) {
      queryParams.account_id = params.accountId;
    }
    if (params?.date) {
      queryParams.date = params.date;
    }
    if (params?.limit) {
      queryParams.limit = params.limit;
    }
    const response = await apiClient.get<BusinessTransactionsResponse>(
      '/business/transactions',
      { params: queryParams }
    );
    return response.data;
  },

  async matchOwnQrAccount(upiId: string): Promise<OwnAccountQrMatchResponse> {
    const response = await apiClient.get<OwnAccountQrMatchResponse>(
      '/business/qr/own-account-match',
      { params: { upi_id: upiId } }
    );
    return response.data;
  },
};

export const voiceService = {
  async getStatus(): Promise<{
    configured: boolean;
    provider: string;
    supported_languages: string[];
  }> {
    const response = await apiClient.get('/voice/status');
    return response.data;
  },

  async transcribeSpeech(payload: {
    audio_base64: string;
    language: 'te' | 'en';
    audio_format?: 'wav' | 'webm' | 'm4a' | 'mp3' | 'ogg';
    sampling_rate?: number;
  }): Promise<{ transcript: string; language: 'te' | 'en'; provider: string }> {
    const response = await apiClient.post('/voice/asr', payload, {
      timeout: 25000,
    });
    return response.data;
  },
};
