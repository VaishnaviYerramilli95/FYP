import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { AppLanguage } from '../types';
export { formatAmountForSpeech } from '../utils/validation';

export interface TtsAvailability {
  available: boolean;
  hasMatchingVoice: boolean;
  voicesEnumerated: boolean;
  skippedDueToMissingVoice?: boolean;
  voiceIdentifier?: string;
  voiceName?: string;
}

let activeSpeechGeneration = 0;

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
        voicesEnumerated: voices.length > 0,
        voiceName: matching?.name,
      };
    } catch {
      return {
        available: false,
        hasMatchingVoice: false,
        voicesEnumerated: false,
      };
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
      voicesEnumerated: voices.length > 0,
      voiceIdentifier: matching?.identifier,
      voiceName: matching?.name,
    };
  } catch {
    return {
      available: true,
      hasMatchingVoice: false,
      voicesEnumerated: false,
    };
  }
}

export async function stopSpeech(): Promise<void> {
  activeSpeechGeneration += 1;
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
    return {
      available: true,
      hasMatchingVoice: true,
      voicesEnumerated: false,
    };
  }

  // Stop any previous speech and capture generation token to prevent overlapping calls.
  await stopSpeech();
  const generation = activeSpeechGeneration;

  const locale = getLocaleCode(language);
  const availability = await checkTtsAvailability(language);

  if (generation !== activeSpeechGeneration) {
    options?.onDone?.();
    return availability;
  }

  // Never silently substitute an unrelated language (e.g. English voice for Telugu text)
  // when the platform has enumerated voices and none match the selected language.
  if (
    language === 'te' &&
    availability.voicesEnumerated &&
    !availability.hasMatchingVoice
  ) {
    options?.onDone?.();
    return {
      ...availability,
      skippedDueToMissingVoice: true,
    };
  }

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
    return {
      available: false,
      hasMatchingVoice: false,
      voicesEnumerated: false,
    };
  }
}
