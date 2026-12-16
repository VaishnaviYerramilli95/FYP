import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import {
  parseStoredJsonRecord,
  serializeJsonRecord,
} from '../utils/secureStorageHelpers';

const BIOMETRIC_CREDENTIAL_KEY = 'swarpay_bio_credential';
const BIOMETRIC_PHONE_KEY = 'swarpay_bio_phone';
const BIOMETRIC_TOKEN_KEY = 'swarpay_bio_token';

export interface BiometricCapability {
  available: boolean;
  enrolled: boolean;
  hasFingerprint: boolean;
  hasFace: boolean;
  isWeb: boolean;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === 'web') {
    return {
      available: false,
      enrolled: false,
      hasFingerprint: false,
      hasFace: false,
      isWeb: true,
    };
  }

  try {
    const [hasHardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    return {
      available: Boolean(hasHardware),
      enrolled: Boolean(enrolled),
      hasFingerprint: types.includes(
        LocalAuthentication.AuthenticationType.FINGERPRINT
      ),
      hasFace: types.includes(
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
      ),
      isWeb: false,
    };
  } catch {
    return {
      available: false,
      enrolled: false,
      hasFingerprint: false,
      hasFace: false,
      isWeb: false,
    };
  }
}

export async function authenticateWithBiometrics(
  promptMessage: string,
  cancelLabel: string
): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS === 'web') {
    return {
      success: false,
      error: 'Biometric authentication is only supported on mobile devices.',
    };
  }

  try {
    const capability = await getBiometricCapability();
    if (!capability.available || !capability.enrolled) {
      return {
        success: false,
        error: 'Biometric hardware is unavailable or not enrolled on this device.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
      fallbackLabel: cancelLabel,
      disableDeviceFallback: false,
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error: result.error || 'Biometric verification cancelled.',
    };
  } catch {
    return {
      success: false,
      error: 'Unable to run biometric authentication.',
    };
  }
}

export async function saveBiometricCredential(
  phone: string,
  biometricToken: string
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  const serialized = serializeJsonRecord({
    phone,
    biometricToken,
  });
  try {
    await SecureStore.setItemAsync(BIOMETRIC_CREDENTIAL_KEY, serialized);
    await Promise.all([
      SecureStore.deleteItemAsync(BIOMETRIC_PHONE_KEY),
      SecureStore.deleteItemAsync(BIOMETRIC_TOKEN_KEY),
    ]).catch(() => undefined);
  } catch {
    throw new Error('Biometric credential could not be saved.');
  }
}

export async function getBiometricCredential(): Promise<{
  phone: string;
  biometricToken: string;
} | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const rawCredential = await SecureStore.getItemAsync(BIOMETRIC_CREDENTIAL_KEY);
    const parsed = parseStoredJsonRecord(rawCredential, ['phone', 'biometricToken']);
    if (parsed) {
      return {
        phone: parsed.phone,
        biometricToken: parsed.biometricToken,
      };
    }

    const [legacyPhone, legacyToken] = await Promise.all([
      SecureStore.getItemAsync(BIOMETRIC_PHONE_KEY),
      SecureStore.getItemAsync(BIOMETRIC_TOKEN_KEY),
    ]);
    if (
      typeof legacyPhone === 'string' &&
      legacyPhone.trim().length > 0 &&
      typeof legacyToken === 'string' &&
      legacyToken.trim().length > 0
    ) {
      return {
        phone: legacyPhone.trim(),
        biometricToken: legacyToken.trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearBiometricCredential(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIAL_KEY),
      SecureStore.deleteItemAsync(BIOMETRIC_PHONE_KEY),
      SecureStore.deleteItemAsync(BIOMETRIC_TOKEN_KEY),
    ]);
  } catch {
  }
}
