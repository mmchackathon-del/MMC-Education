// Module imports and dependencies.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { getTranslations } from '../locales';
import { STORAGE_KEYS } from '../config/env';
import { safeGetStorageItem } from '../services/storage';
import { resolveInitialLanguage } from '../utils/preferences';

/**
 * Interface defining ErrorBoundaryState.
 */
interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * React error boundary preventing uncaught rendering exceptions from breaking the shell.
 */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error captured safely to render recovery interface without leaking internals.
  }

  render() {
    if (this.state.hasError) {
      const lang = resolveInitialLanguage(safeGetStorageItem(STORAGE_KEYS.language));
      const copy = getTranslations(lang).errorBoundary;

      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-6 py-16">
          <div className="max-w-md w-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center space-y-4">
            <h1 className="text-xl font-bold text-[var(--color-text)]">{copy.title}</h1>
            <p className="text-sm text-[var(--color-text-secondary)]">{copy.description}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-primary-contrast)] cursor-pointer hover:bg-[var(--color-primary-hover)]"
            >
              {copy.reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
