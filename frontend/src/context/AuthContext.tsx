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
  authenticateWithBiometrics,
  clearBiometricCredential,
  getBiometricCredential,
  saveBiometricCredential,
} from '../services/biometrics';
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
import { resolveLocalizedError } from '../utils/errorHelpers';
import { useLanguage } from './LanguageContext';

const TUTORIAL_COMPLETED_KEY = 'swarpay_tutorial_completed';

function normalizeType(raw?: string | null): AccountType {
  const lower = String(raw || '').trim().toLowerCase();
  return lower === 'current' || lower === 'business' ? 'current' : 'savings';
}

function extractValidString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isStructuredApiError(err: unknown): err is ApiError {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'isNetworkError' in err &&
      typeof (err as ApiError).isNetworkError === 'boolean' &&
      'status' in err
  );
}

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
  signInWithBiometric: () => Promise<AuthActionResult>;
  enableBiometricLogin: (pin: string) => Promise<AuthActionResult>;
  disableBiometricLogin: () => Promise<AuthActionResult>;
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
  const { language, t } = useLanguage();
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
        const normalizedProfile: UserProfile = {
          ...response.user,
          account_type: normalizeType(response.user.account_type),
        };
        setProfile(normalizedProfile);
        setSession({
          userId: normalizedProfile.id,
          accessToken: token,
          fullName: normalizedProfile.full_name,
          accountType: normalizedProfile.account_type,
          phone: normalizedProfile.phone,
          biometricEnabled: Boolean(normalizedProfile.biometric_enabled),
        });
      } catch {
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
    }
  }, []);

  const clearLoginNotice = useCallback(() => {
    setLoginNotice(null);
  }, []);

  const finalizeAuthenticatedSession = useCallback(
    async (
      accessToken: string,
      fullName: string,
      accountType: string,
      phone: string,
      biometricEnabled?: boolean
    ) => {
      const validToken = extractValidString(accessToken);
      if (!validToken) {
        throw new Error('Authentication session could not be saved.');
      }
      await saveAuthToken(validToken);
      setIsDemoPreview(false);
      setShowTutorialOnEntry(!hasCompletedTutorial);
      setLoginNotice(t.auth.loginSuccessMessage);
      setSession({
        accessToken: validToken,
        fullName: extractValidString(fullName) || '',
        accountType: normalizeType(accountType),
        phone: extractValidString(phone) || '',
        biometricEnabled,
      });
      try {
        const me = await userService.getMyProfile();
        const normalizedProfile: UserProfile = {
          ...me.user,
          account_type: normalizeType(me.user.account_type),
        };
        setProfile(normalizedProfile);
        setSession((prev) =>
          prev
            ? {
                ...prev,
                userId: normalizedProfile.id,
                phone: normalizedProfile.phone || phone,
                accountType: normalizedProfile.account_type,
                biometricEnabled: Boolean(normalizedProfile.biometric_enabled),
              }
            : prev
        );
      } catch {
      }
    },
    [hasCompletedTutorial, t.auth.loginSuccessMessage]
  );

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
        const validToken = extractValidString(res?.access_token);
        if (!validToken) {
          return {
            success: false,
            errorMessage: t.auth.loginFailedError,
          };
        }
        await finalizeAuthenticatedSession(
          validToken,
          res.full_name,
          res.account_type,
          payload.phone,
          res.biometric_enabled
        );
        return { success: true };
      } catch (err) {
        if (isStructuredApiError(err)) {
          if (err.status === 422 || err.status === 404) {
            return {
              success: false,
              errorMessage: t.auth.mobilePinMismatchError,
            };
          }
          return {
            success: false,
            errorMessage: resolveLocalizedError(
              err,
              language,
              t.auth.loginFailedError
            ),
          };
        }
        return {
          success: false,
          errorMessage: t.auth.loginFailedError,
        };
      }
    },
    [finalizeAuthenticatedSession, language, t]
  );

  const signInWithBiometric = useCallback(async (): Promise<AuthActionResult> => {
    if (!isApiConfigured()) {
      return {
        success: false,
        errorMessage: t.common.apiNotConfiguredError,
      };
    }

    const stored = await getBiometricCredential();
    if (!stored) {
      return {
        success: false,
        errorMessage: t.biometrics.notEnrolledHint,
      };
    }

    const localResult = await authenticateWithBiometrics(
      t.biometrics.loginPrompt,
      t.common.cancel
    );
    if (!localResult.success) {
      return {
        success: false,
        errorMessage: t.biometrics.cancelledOrFailed,
      };
    }

    try {
      const res = await authService.loginBiometric({
        phone: stored.phone,
        biometric_token: stored.biometricToken,
      });
      const validToken = extractValidString(res?.access_token);
      if (!validToken) {
        return {
          success: false,
          errorMessage: t.auth.loginFailedError,
        };
      }
      await finalizeAuthenticatedSession(
        validToken,
        res.full_name,
        res.account_type,
        res.phone || stored.phone,
        res.biometric_enabled
      );
      return { success: true };
    } catch (err) {
      if (isStructuredApiError(err)) {
        if (err.status === 401) {
          await clearBiometricCredential();
        }
        return {
          success: false,
          errorMessage: resolveLocalizedError(
            err,
            language,
            t.biometrics.cancelledOrFailed
          ),
        };
      }
      return {
        success: false,
        errorMessage: t.biometrics.cancelledOrFailed,
      };
    }
  }, [finalizeAuthenticatedSession, language, t]);

  const enableBiometricLogin = useCallback(
    async (pin: string): Promise<AuthActionResult> => {
      const phone = profile?.phone || session?.phone;
      if (!phone || !isApiConfigured()) {
        return {
          success: false,
          errorMessage: t.common.apiNotConfiguredError,
        };
      }

      const localResult = await authenticateWithBiometrics(
        t.biometrics.enrollPrompt,
        t.common.cancel
      );
      if (!localResult.success) {
        return {
          success: false,
          errorMessage: localResult.error || t.biometrics.cancelledOrFailed,
        };
      }

      try {
        const res = await authService.enrollBiometric({ pin });
        const validBioToken = extractValidString(res?.biometric_token);
        if (!validBioToken) {
          return {
            success: false,
            errorMessage: t.biometrics.cancelledOrFailed,
          };
        }
        await saveBiometricCredential(phone, validBioToken);
        setProfile((prev) =>
          prev ? { ...prev, biometric_enabled: true } : prev
        );
        setSession((prev) =>
          prev ? { ...prev, biometricEnabled: true } : prev
        );
        return { success: true };
      } catch (err) {
        if (isStructuredApiError(err)) {
          return {
            success: false,
            errorMessage: resolveLocalizedError(
              err,
              language,
              t.auth.loginFailedError
            ),
          };
        }
        return {
          success: false,
          errorMessage: t.biometrics.cancelledOrFailed,
        };
      }
    },
    [language, profile?.phone, session?.phone, t]
  );

  const disableBiometricLogin = useCallback(async (): Promise<AuthActionResult> => {
    try {
      if (isApiConfigured() && session) {
        await authService.disableBiometric();
      }
      await clearBiometricCredential();
      setProfile((prev) =>
        prev ? { ...prev, biometric_enabled: false } : prev
      );
      setSession((prev) =>
        prev ? { ...prev, biometricEnabled: false } : prev
      );
      return { success: true };
    } catch (err) {
      return {
        success: false,
        errorMessage: resolveLocalizedError(
          err,
          language,
          t.common.unexpectedError
        ),
      };
    }
  }, [language, session, t.common.unexpectedError]);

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
        const validToken = extractValidString(loginRes?.access_token);
        if (!validToken) {
          return {
            success: false,
            errorMessage: t.auth.registerFailedError,
          };
        }
        await saveAuthToken(validToken);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(true);
        setPendingRegisteredSession({
          userId: created.id,
          accessToken: validToken,
          fullName: created.full_name || payload.full_name,
          accountType: normalizeType(payload.initialAccount.accountType),
          phone: payload.phone,
          biometricEnabled: false,
        });
        return { success: true, ownerKey: created.id || payload.phone };
      } catch (err) {
        if (isStructuredApiError(err)) {
          if (err.status === 422 || err.status === 404) {
            return {
              success: false,
              errorMessage: t.auth.mobilePinMismatchError,
            };
          }
          return {
            success: false,
            errorMessage: resolveLocalizedError(
              err,
              language,
              t.auth.registerFailedError
            ),
          };
        }
        return {
          success: false,
          errorMessage: t.auth.registerFailedError,
        };
      }
    },
    [language, t]
  );

  const signInWithLegacyBackend = useCallback(
    async (payload: BackendLoginRequest): Promise<AuthActionResult> => {
      try {
        const res = await authService.login(payload);
        const validToken = extractValidString(res?.access_token);
        if (!validToken) {
          return {
            success: false,
            errorMessage: t.auth.loginFailedError,
          };
        }
        await saveAuthToken(validToken);
        setIsDemoPreview(false);
        setShowTutorialOnEntry(!hasCompletedTutorial);
        setLoginNotice(t.auth.loginSuccessMessage);
        setSession({
          accessToken: validToken,
          fullName: res.full_name,
          accountType: normalizeType(res.account_type),
        });
        return { success: true };
      } catch (err) {
        if (isStructuredApiError(err)) {
          return {
            success: false,
            errorMessage: resolveLocalizedError(
              err,
              language,
              t.auth.loginFailedError
            ),
          };
        }
        return {
          success: false,
          errorMessage: t.auth.loginFailedError,
        };
      }
    },
    [hasCompletedTutorial, language, t]
  );

  const refreshProfile = useCallback(async () => {
    if (!session || isDemoPreview) {
      return;
    }
    const response = await userService.getMyProfile();
    setProfile({
      ...response.user,
      account_type: normalizeType(response.user.account_type),
    });
  }, [session, isDemoPreview]);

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
        signInWithBiometric,
        enableBiometricLogin,
        disableBiometricLogin,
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
