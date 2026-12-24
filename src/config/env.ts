// Module imports and dependencies.
import type { AppEnvironmentConfig } from '../types';

/**
 * Storage keys reserved for persisting user preferences safely in localStorage.
 */
export const STORAGE_KEYS = {
  language: 'siksha_nepal_lang',
} as const;

/**
 * Reads a public Vite environment variable safely and trims surrounding whitespace.
 */
export function readPublicEnv(key: string): string {
  const value = import.meta.env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Checks whether a URL string uses a valid HTTPS endpoint (or localhost strictly outside production builds).
 */
function isValidPublicEndpoint(url: string): boolean {
  if (!url) {
    return false;
  }
  const allowLocalhost = !import.meta.env?.PROD;
  return url.startsWith('https://') || (allowLocalhost && url.startsWith('http://localhost'));
}

/**
 * Centralized public runtime configuration for Supabase Auth and PostgreSQL access.
 */
export const APP_ENV: AppEnvironmentConfig = (() => {
  const supabaseUrl = readPublicEnv('VITE_SUPABASE_URL');
  const supabaseAnonKey = readPublicEnv('VITE_SUPABASE_ANON_KEY');
  const validUrl = isValidPublicEndpoint(supabaseUrl);

  return {
    appName: readPublicEnv('VITE_APP_NAME') || 'Siksha Nepal',
    appEnv: readPublicEnv('VITE_APP_ENV') || 'development',
    supabaseUrl: validUrl ? supabaseUrl : '',
    supabaseAnonKeyPresent: supabaseAnonKey.length > 0,
    supabaseConfigured: validUrl && supabaseAnonKey.length > 0,
  };
})();
