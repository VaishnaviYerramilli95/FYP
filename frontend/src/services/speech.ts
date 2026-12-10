import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { AppLanguage } from '../types';

export interface TtsAvailability {
  available: boolean;
  hasMatchingVoice: boolean;
  voiceIdentifier?: string;
  voiceName?: string;
}

function getLocaleCode(language: AppLanguage): string {
  return language === 'te' ? 'te-IN' : 'en-IN';
}

export async function checkTtsAvailability(
  language: AppLanguage
): Promise<TtsAvailability> {
  const prefix = language === 'te' ? 'te' : 'en';

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      const matching = voices.find((v) =>
        v.lang.toLowerCase().startsWith(prefix)
      );
      return {
        available: true,
        hasMatchingVoice: Boolean(matching),
        voiceName: matching?.name,
      };
    } catch {
      return { available: false, hasMatchingVoice: false };
    }
  }

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const matching = voices.find((v) =>
      (v.language || '').toLowerCase().startsWith(prefix)
    );
    return {
      available: true,
      hasMatchingVoice: Boolean(matching),
      voiceIdentifier: matching?.identifier,
      voiceName: matching?.name,
    };
  } catch {
    return { available: true, hasMatchingVoice: false };
  }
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
): Promise<TtsAvailability> {
  const cleanText = text.trim();
  if (!cleanText) {
    return { available: true, hasMatchingVoice: true };
  }

  await stopSpeech();
  const locale = getLocaleCode(language);
  const availability = await checkTtsAvailability(language);

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = locale;
      utterance.rate = 0.92;
      const voices = window.speechSynthesis.getVoices() || [];
      const prefix = language === 'te' ? 'te' : 'en';
      const preferred = voices.find((v) =>
        v.lang.toLowerCase().startsWith(prefix)
      );
      if (preferred) {
        utterance.voice = preferred;
      }
      utterance.onstart = () => options?.onStart?.();
      utterance.onend = () => options?.onDone?.();
      utterance.onerror = () => options?.onError?.();
      options?.onStart?.();
      window.speechSynthesis.speak(utterance);
      return availability;
    } catch {
      // Fall through to expo-speech if web synthesis throws.
    }
  }

  try {
    options?.onStart?.();
    Speech.speak(cleanText, {
      language: locale,
      voice: availability.voiceIdentifier,
      rate: 0.9,
      onDone: () => options?.onDone?.(),
      onStopped: () => options?.onDone?.(),
      onError: () => options?.onError?.(),
    });
    return availability;
  } catch {
    options?.onError?.();
    return { available: false, hasMatchingVoice: false };
  }
}
