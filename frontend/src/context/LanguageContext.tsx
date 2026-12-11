import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TRANSLATIONS, TranslationDictionary } from '../i18n/translations';
import { speakText, stopSpeech } from '../services/speech';
import { AppLanguage } from '../types';

const LANGUAGE_STORAGE_KEY = 'swarpay_selected_language';

interface LanguageContextValue {
  language: AppLanguage;
  isLanguageLoaded: boolean;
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
      await speakText(text, language, { onDone });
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
