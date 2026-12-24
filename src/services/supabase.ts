// Module imports and dependencies.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { APP_ENV, readSupabasePublicKey } from '../config/env';

/**
 * Public integration descriptor summarizing Supabase configuration readiness.
 */
export interface SupabaseReadinessStatus {
  configured: boolean;
  environment: string;
  endpointHost: string;
  anonKeyDetected: boolean;
}

/**
 * Extracts only the non-sensitive hostname from the configured public endpoint URL.
 */
function getSafeHostname(url: string): string {
  if (!url) {
    return '';
  }
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

/**
 * Singleton Supabase browser client created only when public env variables are validly set.
 */
export const supabase: SupabaseClient | null = (() => {
  if (!APP_ENV.supabaseConfigured) {
    return null;
  }
  const anonKey = readSupabasePublicKey();
  if (!anonKey) {
    return null;
  }
  return createClient(APP_ENV.supabaseUrl, anonKey, {
    auth: {
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
})();

/**
 * Reports whether public Supabase configuration variables are present without exposing keys.
 */
export function getSupabaseReadiness(): SupabaseReadinessStatus {
  return {
    configured: APP_ENV.supabaseConfigured,
    environment: APP_ENV.appEnv,
    endpointHost: getSafeHostname(APP_ENV.supabaseUrl),
    anonKeyDetected: APP_ENV.supabaseAnonKeyPresent,
  };
}
