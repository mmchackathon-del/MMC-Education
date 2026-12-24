// Module imports and dependencies.
import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { SemanticTone } from '../types';

/**
 * Props contract for AlertBanner.
 */
interface AlertBannerProps {
  tone?: SemanticTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

const TONE_CONFIG: Record<
  SemanticTone,
  { classes: string; Icon: typeof Info }
> = {
  info: {
    classes:
      'bg-[var(--color-info-bg)] border-[var(--color-info-border)] text-[var(--color-info)]',
    Icon: Info,
  },
  success: {
    classes:
      'bg-[var(--color-success-bg)] border-[var(--color-success-border)] text-[var(--color-success)]',
    Icon: CheckCircle2,
  },
  warning: {
    classes:
      'bg-[var(--color-warning-bg)] border-[var(--color-warning-border)] text-[var(--color-warning)]',
    Icon: AlertTriangle,
  },
  error: {
    classes:
      'bg-[var(--color-error-bg)] border-[var(--color-error-border)] text-[var(--color-error)]',
    Icon: AlertCircle,
  },
  neutral: {
    classes:
      'bg-[var(--color-surface-muted)] border-[var(--color-border)] text-[var(--color-text-secondary)]',
    Icon: Info,
  },
};

/**
 * Semantic feedback banner pairing solid tint backgrounds, all-around hairline borders, and icons.
 */
export function AlertBanner({
  tone = 'info',
  title,
  children,
  className = '',
}: AlertBannerProps) {
  const { classes, Icon } = TONE_CONFIG[tone];

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={[
        'flex items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3.5 text-sm',
        classes,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? (
          <p className="font-semibold text-[var(--color-text)] break-words">{title}</p>
        ) : null}
        <div className="text-[var(--color-text-secondary)] leading-relaxed break-words [overflow-wrap:anywhere]">
          {children}
        </div>
      </div>
    </div>
  );
}
