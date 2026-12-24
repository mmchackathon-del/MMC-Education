// Module imports and dependencies.
import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AlertBanner, AppLink } from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useRouter } from '../hooks/useRouter';
import { AuthLayout } from '../layouts/AuthLayout';
import { getAuthTranslations } from '../locales/auth';
import {
  completeOAuthCallback,
  consumePendingAuthRedirect,
} from '../services/auth';
import { resolveAuthErrorMessage } from '../utils/authErrors';
import { getRoleRedirectPath } from '../utils/rbac';

/**
 * Completes Supabase PKCE OAuth callbacks (Google Sign-In / Registration) with safe post-login redirect.
 */
export function AuthCallbackPage() {
  // Shared hooks for language, router, auth.
  const { language } = useLanguage();
  const { navigate } = useRouter();
  const { refreshProfile } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for callback error and completion guard.
  const [errorText, setErrorText] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;

    let active = true;
    completeOAuthCallback()
      .then(async (result) => {
        if (!active) {
          return;
        }
        if (!result.ok || !result.userId) {
          setErrorText(resolveAuthErrorMessage(result.errorCode, authT));
          return;
        }
        const profile = await refreshProfile(result.userId);
        if (!active) {
          return;
        }
        const fallback = getRoleRedirectPath(profile?.primary_role ?? 'student');
        const target = consumePendingAuthRedirect(fallback);
        // Strip one-time PKCE code or provider hash params before entering the workspace.
        navigate(target, { replace: true });
      })
      .catch(() => {
        if (active) {
          setErrorText(authT.auth.errors.genericAuthError);
        }
      });

    return () => {
      active = false;
    };
  }, [authT, navigate, refreshProfile]);

  return (
    <AuthLayout
      title={errorText ? authT.auth.callbackErrorTitle : authT.auth.callbackTitle}
      subtitle={errorText ? undefined : authT.auth.callbackSubtitle}
    >
      {errorText ? (
        <div className="space-y-5">
          <AlertBanner tone="error">{errorText}</AlertBanner>
          <AppLink
            to="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)]"
          >
            {authT.auth.retryLogin}
          </AppLink>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 py-6 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[var(--color-primary)]"
            aria-hidden="true"
          />
          <p className="text-sm text-[var(--color-text-secondary)]">
            {authT.auth.callbackProcessing}
          </p>
        </div>
      )}
    </AuthLayout>
  );
}

// Default export for direct or lazy route imports.
export default AuthCallbackPage;
