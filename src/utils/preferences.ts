// Module imports and dependencies.
import type { Language } from '../types';

/**
 * Validates whether a raw value represents a supported UI language.
 */
export function isValidLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ne';
}

/**
 * Resolves the initial language and safely falls back to English for invalid values.
 */
export function resolveInitialLanguage(storedValue: unknown): Language {
  return isValidLanguage(storedValue) ? storedValue : 'en';
}
