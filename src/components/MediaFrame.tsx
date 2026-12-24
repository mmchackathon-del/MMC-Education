// Module imports and dependencies.
import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

/**
 * Props contract for MediaFrame.
 */
interface MediaFrameProps {
  src: string;
  alt: string;
  aspectClass?: string;
  priority?: boolean;
  className?: string;
}

/**
 * Resilient image container rendering a solid neutral fallback panel if an asset fails to load.
 */
export function MediaFrame({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  priority = false,
  className = '',
}: MediaFrameProps) {
  // Component state for has error.
  const [hasError, setHasError] = useState(false);
  // Shared hooks for language.
  const { t } = useLanguage();

  return (
    <div
      className={[
        'relative w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-muted)]',
        aspectClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {hasError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-[var(--color-text-muted)]">
          <BookOpen className="h-8 w-8" aria-hidden="true" />
          <p className="text-sm font-medium">{t.common.imageFallbackLabel}</p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
