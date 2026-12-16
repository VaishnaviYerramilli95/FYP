import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { AppLanguage } from '../types';
import { prepareSpeechText } from '../utils/speechText';
export { formatAmountForSpeech } from '../utils/validation';
export {
  formatPhoneNumberForSpeech,
  formatUpiHandleForSpeech,
  prepareSpeechText,
  transliterateLatinWordToTelugu,
} from '../utils/speechText';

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

function matchesLocalePrefix(
  langRaw: string | undefined,
  nameRaw: string | undefined,
  language: AppLanguage
): boolean {
  const prefix = language === 'te' ? 'te' : 'en';
  const langNorm = (langRaw || '').trim().toLowerCase().replace(/_/g, '-');
  const nameNorm = (nameRaw || '').trim().toLowerCase();
  if (langNorm.startsWith(prefix)) {
    return true;
  }
  if (language === 'te') {
    return langNorm.startsWith('tel') || nameNorm.includes('telugu');
  }
  return langNorm.startsWith('eng') || nameNorm.includes('english');
}

export async function checkTtsAvailability(
  language: AppLanguage
): Promise<TtsAvailability> {
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      const voices = window.speechSynthesis.getVoices() || [];
      const matching = voices.find((v) =>
        matchesLocalePrefix(v.lang, v.name, language)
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
      matchesLocalePrefix(v.language, v.name, language)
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
  }

  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      window.speechSynthesis.cancel();
    } catch {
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
  const cleanText = prepareSpeechText(text, language);
  if (!cleanText) {
    return {
      available: true,
      hasMatchingVoice: true,
      voicesEnumerated: false,
    };
  }

  await stopSpeech();
  const generation = activeSpeechGeneration;

  const locale = getLocaleCode(language);
  const availability = await checkTtsAvailability(language);

  if (generation !== activeSpeechGeneration) {
    options?.onDone?.();
    return availability;
  }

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
      const preferred = voices.find((v) =>
        matchesLocalePrefix(v.lang, v.name, language)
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
