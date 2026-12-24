/**
 * Safely reads a whitelisted string value from browser localStorage.
 */
export function safeGetStorageItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(key);
    return typeof raw === 'string' && raw.length <= 64 ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Safely writes a short preference string to browser localStorage.
 */
export function safeSetStorageItem(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    if (value.length > 64) {
      return false;
    }
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely removes a preference key from browser localStorage.
 */
export function safeRemoveStorageItem(key: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
