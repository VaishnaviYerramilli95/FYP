import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRANSLATIONS, TranslationDictionary } from '../i18n/translations';
import {
  checkTtsAvailability,
  speakText,
  SpeechSource,
  stopSpeech,
} from '../services/speech';
import { AppLanguage } from '../types';
import {
  createErrorAnnouncer,
  ErrorSpeechAnnounceOptions,
  ErrorTranslationKey,
} from '../utils/errorHelpers';

const LANGUAGE_STORAGE_KEY = 'swarpay_selected_language';

interface LanguageContextValue {
  language: AppLanguage;
  isLanguageLoaded: boolean;
  ttsVoiceAvailable: boolean;
  t: TranslationDictionary;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
  speak: (
    text: string,
    onDone?: () => void,
    options?: { source?: SpeechSource; interruptGuidance?: boolean }
  ) => Promise<void>;
  announceError: (
    errorKeyOrMessage: ErrorTranslationKey | string | unknown,
    fallbackMessage?: string,
    options?: ErrorSpeechAnnounceOptions
  ) => Promise<string>;
  stopSpeaking: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const languageRef = useRef<AppLanguage>('en');
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);
  const [ttsVoiceAvailable, setTtsVoiceAvailable] = useState(true);

  const errorAnnouncerRef = useRef(
    createErrorAnnouncer({
      getLanguage: () => languageRef.current,
      speak: async (text, targetLanguage, opts) => {
        const availability = await speakText(text, targetLanguage, {
          source: opts?.source ?? 'error',
          interruptGuidance: opts?.interruptGuidance,
        });
        setTtsVoiceAvailable(
          availability.available &&
            (!availability.voicesEnumerated || availability.hasMatchingVoice) &&
            !availability.skippedDueToMissingVoice
        );
      },
    })
  );

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    let active = true;
    const refreshTtsStatus = () => {
      void checkTtsAvailability(language).then((availability) => {
        if (active) {
          setTtsVoiceAvailable(
            availability.available &&
              (!availability.voicesEnumerated || availability.hasMatchingVoice)
          );
        }
      });
    };

    refreshTtsStatus();

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.speechSynthesis.addEventListener === 'function'
    ) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshTtsStatus);
      return () => {
        active = false;
        window.speechSynthesis.removeEventListener(
          'voiceschanged',
          refreshTtsStatus
        );
      };
    }

    return () => {
      active = false;
    };
  }, [language]);

  useEffect(() => {
    let mounted = true;
    async function loadLanguage() {
      try {
        const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (mounted && (stored === 'en' || stored === 'te')) {
          languageRef.current = stored;
          setLanguageState(stored);
        }
      } catch {
      } finally {
        if (mounted) {
          setIsLanguageLoaded(true);
        }
      }
    }
    void loadLanguage();
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (nextLang: AppLanguage) => {
    await stopSpeech();
    languageRef.current = nextLang;
    errorAnnouncerRef.current.reset();
    setLanguageState(nextLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
    }
  }, []);

  const toggleLanguage = useCallback(async () => {
    const next: AppLanguage = language === 'en' ? 'te' : 'en';
    await setLanguage(next);
  }, [language, setLanguage]);

  const speak = useCallback(
    async (
      text: string,
      onDone?: () => void,
      options?: { source?: SpeechSource; interruptGuidance?: boolean }
    ) => {
      const availability = await speakText(text, language, {
        source: options?.source,
        interruptGuidance: options?.interruptGuidance,
        onDone,
      });
      setTtsVoiceAvailable(
        availability.available &&
          (!availability.voicesEnumerated || availability.hasMatchingVoice) &&
          !availability.skippedDueToMissingVoice
      );
    },
    [language]
  );

  const announceError = useCallback(
    async (
      errorKeyOrMessage: ErrorTranslationKey | string | unknown,
      fallbackMessage?: string,
      options?: ErrorSpeechAnnounceOptions
    ) => {
      return errorAnnouncerRef.current.announce(
        errorKeyOrMessage,
        fallbackMessage,
        {
          ...options,
          language: options?.language ?? languageRef.current,
        }
      );
    },
    []
  );

  const stopSpeaking = useCallback(async () => {
    await stopSpeech();
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        isLanguageLoaded,
        ttsVoiceAvailable,
        t: TRANSLATIONS[language],
        setLanguage,
        toggleLanguage,
        speak,
        announceError,
        stopSpeaking,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside a LanguageProvider.');
  }
  return context;
}
