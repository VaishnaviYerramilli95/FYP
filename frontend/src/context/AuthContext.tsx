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
  ApiError,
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
import { useLanguage } from './LanguageContext';

const TUTORIAL_COMPLETED_KEY = 'swarpay_tutorial_completed';

export interface AuthActionResult {
  success: boolean;
  errorMessage?: string;
  ownerKey?: string;
}

interface AuthContextValue {
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoPreview: boolean;
  hasCompletedTutorial: boolean;
  showTutorialOnEntry: boolean;
  loginNotice: string | null;
  session: AuthSession | null;
  profile: UserProfile | null;
  signInWithMobilePin: (
    payload: MobilePinLoginPayload
  ) => Promise<AuthActionResult>;
  registerWithMobilePin: (
    payload: MobilePinRegisterPayload
  ) => Promise<AuthActionResult>;
  activateRegisteredSession: () => void;
  signInWithLegacyBackend: (
    payload: BackendLoginRequest
  ) => Promise<AuthActionResult>;
  enterDemoPreview: (openTutorial?: boolean) => void;
  markTutorialCompleted: () => Promise<void>;
  clearLoginNotice: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState(false);
  const [showTutorialOnEntry, setShowTutorialOnEntry] = useState(false);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [pendingRegisteredSession, setPendingRegisteredSession] =
    useState<AuthSession | null>(null);

  const signOut = useCallback(async () => {
    await clearAuthToken();
    setSession(null);
    setPendingRegisteredSession(null);
    setProfile(null);
    setIsDemoPreview(false);
    setShowTutorialOnEntry(false);
    setLoginNotice(null);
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
          userId: response.user.id,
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

  const clearLoginNotice = useCallback(() => {
    setLoginNotice(null);
  }, []);

  /**
   * Agreed Mobile + PIN login flow.
   * Calls POST /users/login with { phone, pin } when backend is configured.
   * Surfaces honest error when Member 2 backend still expects email + password.
   */
  const signInWithMobilePin = useCallback(
    async (payload: MobilePinLoginPayload): Promise<AuthActionResult> => {
      if (!isApiConfigured()) {
        return {
          success: false,
          errorMessage: t.common.apiNotConfiguredError,
        };
      }

      try {
        const res = await authService.loginMobilePin(payload);
        await saveAuthToken(res.access_token);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(!hasCompletedTutorial);
        setLoginNotice(t.auth.loginSuccessMessage);
        setSession({
          accessToken: res.access_token,
          fullName: res.full_name,
          accountType: (res.account_type || 'personal') as AccountType,
          phone: payload.phone,
        });
        try {
          const me = await userService.getMyProfile();
          setProfile(me.user);
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  userId: me.user.id,
                  email: me.user.email,
                  phone: me.user.phone || payload.phone,
                }
              : prev
          );
        } catch {
          // Non-fatal if GET /users/me fails due to Decimal128 serialization bug.
        }
        return { success: true };
      } catch (err) {
        const apiErr = err as ApiError;
        if (apiErr.status === 422 || apiErr.status === 404) {
          return {
            success: false,
            errorMessage: t.auth.mobilePinMismatchError,
          };
        }
        return {
          success: false,
          errorMessage: apiErr.isNetworkError
            ? t.common.serverUnreachableError
            : apiErr.message || t.auth.loginFailedError,
        };
      }
    },
    [hasCompletedTutorial, t]
  );

  /**
   * Agreed Mobile + PIN registration flow.
   * Calls POST /users/register with { full_name, phone, pin, initial_account }.
   * Never announces success unless backend confirms registration.
   */
  const registerWithMobilePin = useCallback(
    async (payload: MobilePinRegisterPayload): Promise<AuthActionResult> => {
      if (!isApiConfigured()) {
        return {
          success: false,
          errorMessage: t.common.apiNotConfiguredError,
        };
      }

      try {
        const created = await authService.registerMobilePin(payload);
        const loginRes = await authService.loginMobilePin({
          phone: payload.phone,
          pin: payload.pin,
        });
        await saveAuthToken(loginRes.access_token);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(true);
        setPendingRegisteredSession({
          userId: created.id,
          accessToken: loginRes.access_token,
          fullName: created.full_name || payload.full_name,
          accountType: payload.initialAccount.accountType,
          phone: payload.phone,
          email: created.email,
        });
        return { success: true, ownerKey: created.id || payload.phone };
      } catch (err) {
        const apiErr = err as ApiError;
        if (apiErr.status === 422 || apiErr.status === 404) {
          return {
            success: false,
            errorMessage: t.auth.mobilePinMismatchError,
          };
        }
        return {
          success: false,
          errorMessage: apiErr.isNetworkError
            ? t.common.serverUnreachableError
            : apiErr.message || t.auth.registerFailedError,
        };
      }
    },
    [t]
  );

  /**
   * Real backend login helper matching Member 2's legacy POST /users/login contract.
   */
  const signInWithLegacyBackend = useCallback(
    async (payload: BackendLoginRequest): Promise<AuthActionResult> => {
      try {
        const res = await authService.login(payload);
        await saveAuthToken(res.access_token);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(!hasCompletedTutorial);
        setLoginNotice(t.auth.loginSuccessMessage);
        setSession({
          accessToken: res.access_token,
          fullName: res.full_name,
          accountType: res.account_type as AccountType,
          email: payload.email,
        });
        return { success: true };
      } catch (err) {
        const apiErr = err as ApiError;
        return {
          success: false,
          errorMessage: apiErr.isNetworkError
            ? t.common.serverUnreachableError
            : apiErr.message || t.auth.loginFailedError,
        };
      }
    },
    [hasCompletedTutorial, t]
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
    setLoginNotice(null);
  }, []);

  const activateRegisteredSession = useCallback(() => {
    if (!pendingRegisteredSession) {
      return;
    }
    setShowTutorialOnEntry(true);
    setSession(pendingRegisteredSession);
    setPendingRegisteredSession(null);
  }, [pendingRegisteredSession]);

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: Boolean(session),
        isDemoPreview,
        hasCompletedTutorial,
        showTutorialOnEntry,
        loginNotice,
        session,
        profile,
        signInWithMobilePin,
        registerWithMobilePin,
        activateRegisteredSession,
        signInWithLegacyBackend,
        enterDemoPreview,
        markTutorialCompleted,
        clearLoginNotice,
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
