// Module imports and dependencies.
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

/**
 * Props contract for BaseField.
 */
interface BaseFieldProps {
  id: string;
  label: string;
  helperText?: string;
  error?: string;
}

/**
 * Module constant for control base.
 */
const CONTROL_BASE =
  'w-full min-h-[44px] rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-3.5 py-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] transition-colors duration-150 focus-visible:border-[var(--color-primary)] disabled:bg-[var(--color-surface-muted)] disabled:opacity-70 disabled:cursor-not-allowed';

/**
 * Accessible text input with associated label, helper copy, and inline validation message.
 */
export function TextInput({
  id,
  label,
  helperText,
  error,
  className = '',
  ...rest
}: BaseFieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = error
    ? `${id}-error`
    : helperText
      ? `${id}-helper`
      : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--color-text)]"
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={[
          CONTROL_BASE,
          error
            ? 'border-[var(--color-error)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Accessible select control styled to match text inputs and maintain 44px touch height.
 */
export function SelectInput({
  id,
  label,
  helperText,
  error,
  options,
  className = '',
  ...rest
}: BaseFieldProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  }) {
  const describedBy = error
    ? `${id}-error`
    : helperText
      ? `${id}-helper`
      : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--color-text)]"
      >
        {label}
      </label>
      <select
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={[
          CONTROL_BASE,
          'cursor-pointer',
          error
            ? 'border-[var(--color-error)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Accessible multi-line textarea control with visible validation state.
 */
export function TextAreaInput({
  id,
  label,
  helperText,
  error,
  className = '',
  rows = 4,
  ...rest
}: BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const describedBy = error
    ? `${id}-error`
    : helperText
      ? `${id}-helper`
      : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-sm font-medium text-[var(--color-text)]"
      >
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={[
          CONTROL_BASE,
          'resize-y',
          error
            ? 'border-[var(--color-error)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
