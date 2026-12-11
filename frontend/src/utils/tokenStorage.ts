import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'swarpay_access_token';
let inMemoryToken: string | null = null;

export async function saveAuthToken(token: string): Promise<void> {
  inMemoryToken = token;
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(TOKEN_KEY, token);
      }
    } catch {
      // Fallback to in-memory token if storage is restricted.
    }
    return;
  }

  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  if (inMemoryToken) {
    return inMemoryToken;
  }

  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const stored = window.sessionStorage.getItem(TOKEN_KEY);
        inMemoryToken = stored;
        return stored;
      }
    } catch {
      return inMemoryToken;
    }
    return null;
  }

  const stored = await SecureStore.getItemAsync(TOKEN_KEY);
  inMemoryToken = stored;
  return stored;
}

export async function clearAuthToken(): Promise<void> {
  inMemoryToken = null;
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      // Ignore storage cleanup errors on web.
    }
    return;
  }

  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
