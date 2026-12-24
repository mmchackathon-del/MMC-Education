/**
 * Barrel re-exports for the locales module.
 */
import type { Language, TranslationDictionary } from '../types';
import { en } from './en';
import { ne } from './ne';

/**
 * Central dictionary map indexed by supported language code.
 */
export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en,
  ne,
};

/**
 * Returns the translation dictionary matching the requested language.
 */
export function getTranslations(language: Language): TranslationDictionary {
  return TRANSLATIONS[language];
}
