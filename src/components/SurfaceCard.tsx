// Module imports and dependencies.
import type { ReactNode } from 'react';

/**
 * Props contract for SurfaceCard.
 */
interface SurfaceCardProps {
  children: ReactNode;
  className?: string;
  muted?: boolean;
}

/**
 * Flat structural container using subtle hairline borders instead of nested shadows or gradients.
 */
export function SurfaceCard({
  children,
  className = '',
  muted = false,
}: SurfaceCardProps) {
  return (
    <div
      className={[
        'rounded-[var(--radius-lg)] border border-[var(--color-border)] p-6',
        muted ? 'bg-[var(--color-surface-muted)]' : 'bg-[var(--color-surface)]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
