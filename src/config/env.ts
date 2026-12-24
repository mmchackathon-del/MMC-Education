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

export function isProductionEnvironment(rawAppEnv: string, viteProdFlag: unknown): boolean {
  const normalized = rawAppEnv.trim().toLowerCase();
  return normalized === 'production' || Boolean(viteProdFlag);
}

/**
 * Centralized public runtime configuration for Supabase Auth and PostgreSQL access.
 */
export const APP_ENV: AppEnvironmentConfig = (() => {
  const supabaseUrl = readPublicEnv('VITE_SUPABASE_URL');
  const supabaseAnonKey = readPublicEnv('VITE_SUPABASE_ANON_KEY');
  const validUrl = isValidPublicEndpoint(supabaseUrl);
  const viteProd = Boolean(import.meta.env?.PROD);
  const rawAppEnv = readPublicEnv('VITE_APP_ENV') || (viteProd ? 'production' : 'development');
  const isProduction = isProductionEnvironment(rawAppEnv, viteProd);
  const supabaseConfigured = validUrl && supabaseAnonKey.length > 0;

  return {
    appName: readPublicEnv('VITE_APP_NAME') || 'Siksha Nepal',
    appEnv: rawAppEnv,
    isProduction,
    supabaseUrl: validUrl ? supabaseUrl : '',
    supabaseAnonKeyPresent: supabaseAnonKey.length > 0,
    supabaseConfigured,
    allowDemoMode: !isProduction && !supabaseConfigured,
  };
})();
