// Module imports and dependencies.
import type { AuthTranslations } from '../locales/auth';
import type { AuthErrorCode } from '../services/auth';

/**
 * Resolves a normalized auth error code into localized, user-safe UI copy.
 */
export function resolveAuthErrorMessage(
  code: AuthErrorCode | undefined,
  authT: AuthTranslations
): string {
  switch (code) {
    case 'not_configured':
      return authT.auth.errors.notConfiguredError;
    case 'invalid_credentials':
      return authT.auth.errors.invalidCredentials;
    case 'email_not_confirmed':
      return authT.auth.errors.emailNotConfirmed;
    case 'already_registered':
      return authT.auth.errors.alreadyRegistered;
    case 'weak_password':
      return authT.auth.errors.passwordWeak;
    case 'rate_limited':
      return authT.auth.errors.rateLimited;
    case 'oauth_denied':
      return authT.auth.errors.oauthDenied;
    case 'oauth_provider_disabled':
      return authT.auth.errors.oauthProviderDisabled;
    case 'oauth_pkce_missing':
      return authT.auth.errors.oauthPkceMissing;
    case 'oauth_code_exchange_failed':
      return authT.auth.errors.oauthCodeExchangeFailed;
    case 'session_missing':
      return authT.auth.errors.sessionMissing;
    default:
      return authT.auth.errors.genericAuthError;
  }
}
