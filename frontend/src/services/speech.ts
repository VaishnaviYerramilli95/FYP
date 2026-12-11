import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { AppLanguage } from '../types';

function getLocaleCode(language: AppLanguage): string {
  return language === 'te' ? 'te-IN' : 'en-IN';
}

export function formatAmountForSpeech(
  amount: string | number,
  language: AppLanguage
): string {
  const numeric =
    typeof amount === 'string' ? Number.parseFloat(amount) : amount;
  if (Number.isNaN(numeric) || numeric <= 0) {
    return language === 'te' ? 'సున్నా రూపాయలు' : 'zero rupees';
  }

  const formatted = Number.isInteger(numeric)
    ? String(numeric)
    : numeric.toFixed(2);

  return language === 'te' ? `${formatted} రూపాయలు` : `${formatted} rupees`;
}

export async function stopSpeech(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore errors when no speech engine is active.
  }

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore web speech synthesis cancel errors.
    }
  }
}

export async function speakText(
  text: string,
  language: AppLanguage,
  options?: {
    onStart?: () => void;
    onDone?: () => void;
    onError?: () => void;
  }
): Promise<void> {
  const cleanText = text.trim();
  if (!cleanText) {
    return;
  }

  await stopSpeech();
  const locale = getLocaleCode(language);

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = locale;
      utterance.rate = 0.92;
      utterance.onstart = () => options?.onStart?.();
      utterance.onend = () => options?.onDone?.();
      utterance.onerror = () => options?.onError?.();
      options?.onStart?.();
      window.speechSynthesis.speak(utterance);
      return;
    } catch {
      // Fall through to expo-speech if web synthesis throws.
    }
  }

  try {
    options?.onStart?.();
    Speech.speak(cleanText, {
      language: locale,
      rate: 0.9,
      onDone: () => options?.onDone?.(),
      onStopped: () => options?.onDone?.(),
      onError: () => options?.onError?.(),
    });
  } catch {
    options?.onError?.();
  }
}
