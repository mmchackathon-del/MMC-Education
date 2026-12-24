// Module imports and dependencies.
import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';

/**
 * Props contract for PasswordInput.
 */
interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  label: string;
  error?: string;
}

/**
 * Accessible password field featuring a 44px visibility toggle button.
 */
export function PasswordInput({
  id,
  label,
  error,
  className = '',
  ...rest
}: PasswordInputProps) {
  // Component state for visible.
  const [visible, setVisible] = useState(false);
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--color-text)]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={[
            'w-full min-h-[44px] rounded-[var(--radius-md)] border bg-[var(--color-surface)] pl-3.5 pr-12 py-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] transition-colors duration-150',
            error
              ? 'border-[var(--color-error)]'
              : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)]',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? authT.auth.hidePassword : authT.auth.showPassword}
          aria-pressed={visible}
          className="absolute right-0 flex h-[44px] w-[44px] items-center justify-center rounded-r-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
