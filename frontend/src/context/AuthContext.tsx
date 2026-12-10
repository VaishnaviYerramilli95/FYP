import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  authService,
  isApiConfigured,
  setUnauthorizedHandler,
  userService,
} from '../services/api';
import {
  AccountType,
  AuthSession,
  BackendLoginRequest,
  MobilePinLoginPayload,
  MobilePinRegisterPayload,
  UserProfile,
} from '../types';
import {
  clearAuthToken,
  getAuthToken,
  saveAuthToken,
} from '../utils/tokenStorage';

export interface AuthActionResult {
  success: boolean;
  errorMessage?: string;
}

interface AuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoPreview: boolean;
  session: AuthSession | null;
  profile: UserProfile | null;
  signInWithMobilePin: (
    payload: MobilePinLoginPayload
  ) => Promise<AuthActionResult>;
  registerWithMobilePin: (
    payload: MobilePinRegisterPayload
  ) => Promise<AuthActionResult>;
  signInWithLegacyBackend: (
    payload: BackendLoginRequest
  ) => Promise<AuthActionResult>;
  enterDemoPreview: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoPreview, setIsDemoPreview] = useState(false);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setSession(null);
    setProfile(null);
    setIsDemoPreview(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = await getAuthToken();
        if (!token || !isApiConfigured()) {
          return;
        }
        const response = await userService.getMyProfile();
        if (!active) {
          return;
        }
        setProfile(response.user);
        setSession({
          accessToken: token,
          fullName: response.user.full_name,
          accountType: response.user.account_type,
          phone: response.user.phone,
          email: response.user.email,
        });
      } catch {
        // Token may be expired or backend GET /users/me may fail (e.g. Decimal128 bug).
        await clearAuthToken();
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  /**
   * Agreed Mobile + PIN login flow.
   * Member 2's current backend (/users/login) expects { email, password, account_type }.
   * We do NOT fabricate a mock login here.
   */
  const signInWithMobilePin = useCallback(
    async (_payload: MobilePinLoginPayload): Promise<AuthActionResult> => {
      if (!isApiConfigured()) {
        return {
          success: false,
          errorMessage:
            'Backend API URL is not configured (set EXPO_PUBLIC_API_BASE_URL in frontend/.env). Also note: backend /users/login currently expects email + password instead of mobile + PIN (Pending – Member 2).',
        };
      }

      return {
        success: false,
        errorMessage:
          'Backend mismatch: Member 2’s POST /users/login currently requires email, password, and account_type instead of mobile number + PIN. Use "Preview UI (Demo Mode)" below to inspect screens until Member 2 aligns the auth API.',
      };
    },
    []
  );

  /**
   * Agreed Mobile + PIN registration flow.
   * Member 2's current backend (/users/register) expects { full_name, email, phone, password, account_type }.
   */
  const registerWithMobilePin = useCallback(
    async (_payload: MobilePinRegisterPayload): Promise<AuthActionResult> => {
      if (!isApiConfigured()) {
        return {
          success: false,
          errorMessage:
            'Backend API URL is not configured (set EXPO_PUBLIC_API_BASE_URL in frontend/.env). Also note: backend /users/register currently requires email + password instead of mobile + PIN (Pending – Member 2).',
        };
      }

      return {
        success: false,
        errorMessage:
          'Backend mismatch: Member 2’s POST /users/register currently requires email and an 8+ character password instead of mobile number + PIN (Pending – Member 2).',
      };
    },
    []
  );

  /**
   * Real backend login helper matching Member 2's current POST /users/login contract.
   * Kept separated for integration testing once a backend server is running.
   */
  const signInWithLegacyBackend = useCallback(
    async (payload: BackendLoginRequest): Promise<AuthActionResult> => {
      try {
        const res = await authService.login(payload);
        await saveAuthToken(res.access_token);
        setIsDemoPreview(false);
        setSession({
          accessToken: res.access_token,
          fullName: res.full_name,
          accountType: res.account_type as AccountType,
          email: payload.email,
        });
        return { success: true };
      } catch (err) {
        const message =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Login failed.';
        return { success: false, errorMessage: message };
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (!session || isDemoPreview) {
      return;
    }
    const response = await userService.getMyProfile();
    setProfile(response.user);
  }, [session, isDemoPreview]);

  /**
   * Local UI preview mode for reviewing screens and navigation without pretending
   * backend authentication succeeded.
   */
  const enterDemoPreview = useCallback(() => {
    setSession(null);
    setProfile(null);
    setIsDemoPreview(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: Boolean(session),
        isDemoPreview,
        session,
        profile,
        signInWithMobilePin,
        registerWithMobilePin,
        signInWithLegacyBackend,
        enterDemoPreview,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
