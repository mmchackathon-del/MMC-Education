// Module imports and dependencies.
import type { AppEnvironmentConfig } from '../types';

/**
 * Storage keys reserved for persisting user preferences safely in localStorage.
 */
export const STORAGE_KEYS = {
  language: 'siksha_nepal_lang',
} as const;

/**
 * Reads a public Vite environment variable safely and trims surrounding whitespace/quotes.
 */
export function readPublicEnv(key: string): string {
  const value = import.meta.env?.[key];
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/^['"]|['"]$/g, '').trim();
}

/**
 * Normalizes and validates a Supabase public endpoint URL.
 */
export function normalizeSupabaseEndpoint(rawUrl: string, allowLocalhost: boolean): string {
  if (!rawUrl) {
    return '';
  }
  try {
    const parsed = new URL(rawUrl);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      allowLocalhost &&
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (!isHttps && !isLocalHttp) {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

/**
 * Rejects accidental exposure of Supabase service_role or sb_secret keys in client env config.
 */
export function isPublicSupabaseClientKey(rawKey: string): boolean {
  const key = rawKey.trim();
  if (!key || key.startsWith('sb_secret_')) {
    return false;
  }
  const parts = key.split('.');
  if (parts.length === 3 && typeof atob === 'function') {
    try {
      const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as { role?: unknown };
      if (payload?.role === 'service_role') {
        return false;
      }
    } catch {
      // Non-JWT publishable keys (e.g. sb_publishable_...) or malformed keys fall through safely.
    }
  }
  return true;
}

/**
 * Reads the public Supabase anon/publishable client key safely.
 */
export function readSupabasePublicKey(): string {
  const candidate =
    readPublicEnv('VITE_SUPABASE_ANON_KEY') || readPublicEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  return isPublicSupabaseClientKey(candidate) ? candidate : '';
}

export function isProductionEnvironment(rawAppEnv: string, viteProdFlag: unknown): boolean {
  const normalized = rawAppEnv.trim().toLowerCase();
  return normalized === 'production' || Boolean(viteProdFlag);
}

/**
 * Centralized public runtime configuration for Supabase Auth and PostgreSQL access.
 */
export const APP_ENV: AppEnvironmentConfig = (() => {
  const allowLocalhost = !import.meta.env?.PROD;
  const supabaseUrl = normalizeSupabaseEndpoint(readPublicEnv('VITE_SUPABASE_URL'), allowLocalhost);
  const supabaseAnonKey = readSupabasePublicKey();
  const viteProd = Boolean(import.meta.env?.PROD);
  const rawAppEnv = readPublicEnv('VITE_APP_ENV') || (viteProd ? 'production' : 'development');
  const isProduction = isProductionEnvironment(rawAppEnv, viteProd);
  const supabaseConfigured = Boolean(supabaseUrl) && supabaseAnonKey.length > 0;

  return {
    appName: readPublicEnv('VITE_APP_NAME') || 'Siksha Nepal',
    appEnv: rawAppEnv,
    isProduction,
    supabaseUrl,
    supabaseAnonKeyPresent: supabaseAnonKey.length > 0,
    supabaseConfigured,
    allowDemoMode: !isProduction && !supabaseConfigured,
  };
})();
