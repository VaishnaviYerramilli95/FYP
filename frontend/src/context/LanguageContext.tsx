import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRANSLATIONS, TranslationDictionary } from '../i18n/translations';
import { checkTtsAvailability, speakText, stopSpeech } from '../services/speech';
import { AppLanguage } from '../types';

const LANGUAGE_STORAGE_KEY = 'swarpay_selected_language';

interface LanguageContextValue {
  language: AppLanguage;
  isLanguageLoaded: boolean;
  ttsVoiceAvailable: boolean;
  t: TranslationDictionary;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
  speak: (text: string, onDone?: () => void) => Promise<void>;
  stopSpeaking: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);
  const [ttsVoiceAvailable, setTtsVoiceAvailable] = useState(true);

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
          setLanguageState(stored);
        }
      } catch {
        // Default to English if storage read fails.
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
    setLanguageState(nextLang);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Non-fatal if persistence fails.
    }
  }, []);

  const toggleLanguage = useCallback(async () => {
    const next: AppLanguage = language === 'en' ? 'te' : 'en';
    await setLanguage(next);
  }, [language, setLanguage]);

  const speak = useCallback(
    async (text: string, onDone?: () => void) => {
      const availability = await speakText(text, language, { onDone });
      setTtsVoiceAvailable(
        availability.available &&
          (!availability.voicesEnumerated || availability.hasMatchingVoice) &&
          !availability.skippedDueToMissingVoice
      );
    },
    [language]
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
