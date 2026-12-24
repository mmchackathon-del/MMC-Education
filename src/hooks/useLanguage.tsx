// Module imports and dependencies.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '../config/env';
import { getTranslations } from '../locales';
import {
  safeGetStorageItem,
  safeRemoveStorageItem,
  safeSetStorageItem,
} from '../services/storage';
import type { Language, TranslationDictionary } from '../types';
import { resolveInitialLanguage } from '../utils/preferences';

/**
 * Interface defining LanguageContextValue.
 */
interface LanguageContextValue {
  language: Language;
  t: TranslationDictionary;
  setLanguage: (nextLanguage: Language) => void;
  resetLanguage: () => void;
}

/**
 * React context for language.
 */
const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * Provides persistent English and Nepali language selection and translated copy.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  // Component state for language.
  const [language, setLanguageState] = useState<Language>(() =>
    resolveInitialLanguage(safeGetStorageItem(STORAGE_KEYS.language))
  );

  // Reflect the active language code on the html element for typography and accessibility.
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', language);
      const dict = getTranslations(language);
      document.title = `${dict.meta.siteName} — ${dict.meta.tagline}`;
    }
  }, [language]);

  // Memoized callback for set language.
  const setLanguage = useCallback((nextLanguage: Language) => {
    safeSetStorageItem(STORAGE_KEYS.language, nextLanguage);
    setLanguageState(nextLanguage);
  }, []);

  // Memoized callback for reset language.
  const resetLanguage = useCallback(() => {
    safeRemoveStorageItem(STORAGE_KEYS.language);
    setLanguageState('en');
  }, []);

  // Memoize value across renders.
  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      t: getTranslations(language),
      setLanguage,
      resetLanguage,
    }),
    [language, setLanguage, resetLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

/**
 * Accesses the active language and translation dictionary from inside LanguageProvider.
 */
export function useLanguage(): LanguageContextValue {
  // Shared hooks for context.
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
