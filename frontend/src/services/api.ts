import axios, { AxiosError, AxiosInstance } from 'axios';
import {
  ApiError,
  BackendLoginRequest,
  BackendLoginResponse,
  BackendRegisterRequest,
  BackendRegisterResponse,
  BusinessSummaryResponse,
  DatabaseHealthResponse,
  SendMoneyRequest,
  SendMoneyResponse,
  TransactionHistoryResponse,
  TransactionItem,
  UserProfileResponse,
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
        message:
          'Unable to reach the SwarPay server. Please check your network and EXPO_PUBLIC_API_BASE_URL.',
        isNetworkError: true,
      };
    }

    const { status, data } = axiosError.response;
    let message = `Request failed with status ${status}.`;

    if (data && typeof data.detail === 'string') {
      message = data.detail;
    } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
      message = data.detail
        .map((item) => item.msg || 'Invalid input')
        .join('; ');
    }

    return {
      status,
      message,
      isNetworkError: false,
    };
  }

  if (error instanceof Error) {
    return {
      status: null,
      message: error.message,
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

/**
 * Health endpoints (backend/app/main.py)
 */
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

/**
 * Auth endpoints (backend/app/routes/user_routes.py)
 * NOTE: Current backend uses email + password (+ account_type).
 * Mobile + PIN endpoint support is Pending - Member 2.
 */
export const authService = {
  async register(payload: BackendRegisterRequest): Promise<BackendRegisterResponse> {
    const response = await apiClient.post<BackendRegisterResponse>(
      '/users/register',
      payload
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
};

/**
 * User profile endpoints (backend/app/routes/user_routes.py)
 * NOTE: GET /users/me currently returns raw Decimal128 in backend until fixed by Member 2.
 * Dedicated bank account and balance enquiry endpoints are Pending - Member 2.
 */
export const userService = {
  async getMyProfile(): Promise<UserProfileResponse> {
    const response = await apiClient.get<UserProfileResponse>('/users/me');
    return response.data;
  },
};

/**
 * Transaction endpoints (backend/app/routes/transaction_routes.py)
 */
export const transactionService = {
  async sendMoney(payload: SendMoneyRequest): Promise<SendMoneyResponse> {
    const response = await apiClient.post<SendMoneyResponse>(
      '/transactions/send',
      payload
    );
    return response.data;
  },

  async getHistory(skip = 0, limit = 20): Promise<TransactionHistoryResponse> {
    const response = await apiClient.get<TransactionHistoryResponse>(
      '/transactions/history',
      { params: { skip, limit } }
    );
    return response.data;
  },

  async getTransactionById(transactionId: string): Promise<TransactionItem> {
    const response = await apiClient.get<TransactionItem>(
      `/transactions/${transactionId}`
    );
    return response.data;
  },

  async getBusinessSummary(): Promise<BusinessSummaryResponse> {
    const response = await apiClient.get<BusinessSummaryResponse>(
      '/transactions/business/summary'
    );
    return response.data;
  },
};
