import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const TUTORIAL_COMPLETED_KEY = 'swarpay_tutorial_completed';

export interface AuthActionResult {
  success: boolean;
  errorMessage?: string;
}

interface AuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoPreview: boolean;
  hasCompletedTutorial: boolean;
  showTutorialOnEntry: boolean;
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
  enterDemoPreview: (openTutorial?: boolean) => void;
  markTutorialCompleted: () => Promise<void>;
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
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState(false);
  const [showTutorialOnEntry, setShowTutorialOnEntry] = useState(false);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setSession(null);
    setProfile(null);
    setIsDemoPreview(false);
    setShowTutorialOnEntry(false);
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
        const [token, tutorialFlag] = await Promise.all([
          getAuthToken(),
          AsyncStorage.getItem(TUTORIAL_COMPLETED_KEY),
        ]);

        if (active && tutorialFlag === 'true') {
          setHasCompletedTutorial(true);
        }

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

  const markTutorialCompleted = useCallback(async () => {
    setHasCompletedTutorial(true);
    setShowTutorialOnEntry(false);
    try {
      await AsyncStorage.setItem(TUTORIAL_COMPLETED_KEY, 'true');
    } catch {
      // Non-fatal persistence error.
    }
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
          'Backend mismatch: Member 2’s POST /users/login currently requires email, password, and account_type instead of mobile number + PIN (Pending – Member 2).',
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
   */
  const signInWithLegacyBackend = useCallback(
    async (payload: BackendLoginRequest): Promise<AuthActionResult> => {
      try {
        const res = await authService.login(payload);
        await saveAuthToken(res.access_token);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(!hasCompletedTutorial);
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
    [hasCompletedTutorial]
  );

  const refreshProfile = useCallback(async () => {
    if (!session || isDemoPreview) {
      return;
    }
    const response = await userService.getMyProfile();
    setProfile(response.user);
  }, [session, isDemoPreview]);

  /**
   * Local UI preview mode for inspecting screens and navigation without pretending
   * backend authentication succeeded.
   */
  const enterDemoPreview = useCallback((openTutorial = false) => {
    setSession(null);
    setProfile(null);
    setShowTutorialOnEntry(openTutorial);
    setIsDemoPreview(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: Boolean(session),
        isDemoPreview,
        hasCompletedTutorial,
        showTutorialOnEntry,
        session,
        profile,
        signInWithMobilePin,
        registerWithMobilePin,
        signInWithLegacyBackend,
        enterDemoPreview,
        markTutorialCompleted,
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
