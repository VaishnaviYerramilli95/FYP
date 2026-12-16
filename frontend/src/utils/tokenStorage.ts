import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  normalizeStoredTokenInput,
  parseStoredToken,
} from './secureStorageHelpers';

const TOKEN_KEY = 'swarpay_access_token';
let inMemoryToken: string | null = null;

export async function saveAuthToken(token: string): Promise<void> {
  const normalizedToken = normalizeStoredTokenInput(token);
  if (Platform.OS === 'web') {
    inMemoryToken = normalizedToken;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(TOKEN_KEY, normalizedToken);
      }
    } catch {
    }
    return;
  }

  try {
    await SecureStore.setItemAsync(TOKEN_KEY, normalizedToken);
    inMemoryToken = normalizedToken;
  } catch {
    inMemoryToken = null;
    throw new Error('Authentication session could not be saved.');
  }
}

export async function getAuthToken(): Promise<string | null> {
  const cached = parseStoredToken(inMemoryToken);
  if (cached) {
    return cached;
  }

  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const stored = parseStoredToken(window.sessionStorage.getItem(TOKEN_KEY));
        inMemoryToken = stored;
        return stored;
      }
    } catch {
      return parseStoredToken(inMemoryToken);
    }
    return null;
  }

  try {
    const raw = await SecureStore.getItemAsync(TOKEN_KEY);
    const stored = parseStoredToken(raw);
    inMemoryToken = stored;
    return stored;
  } catch {
    inMemoryToken = null;
    return null;
  }
}

export async function clearAuthToken(): Promise<void> {
  inMemoryToken = null;
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch {
    }
    return;
  }

  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
  }
}
