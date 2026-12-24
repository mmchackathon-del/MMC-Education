// Module imports and dependencies.
import { useLanguage } from '../hooks/useLanguage';
import type { Language } from '../types';

/**
 * Props contract for LanguageSwitcher.
 */
interface LanguageSwitcherProps {
  className?: string;
}

/**
 * Static options configuration mapping.
 */
const OPTIONS: { code: Language; labelKey: 'languageEn' | 'languageNe'; fullName: string }[] = [
  { code: 'en', labelKey: 'languageEn', fullName: 'English' },
  { code: 'ne', labelKey: 'languageNe', fullName: 'नेपाली' },
];

/**
 * Segmented toggle control allowing users to switch immediately between English and Nepali Unicode.
 */
export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  // Shared hooks for language.
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.a11y.languageGroup}
      className={[
        'inline-flex items-center p-0.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] shrink-0',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {OPTIONS.map((opt) => {
        const isActive = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLanguage(opt.code)}
            aria-pressed={isActive}
            aria-label={`${t.a11y.switchLanguage}: ${opt.fullName}`}
            className={[
              'inline-flex items-center justify-center min-h-[42px] min-w-[44px] px-2.5 rounded-[var(--radius-sm)] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0',
              'transition-colors duration-150',
              isActive
                ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                : 'bg-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]',
            ].join(' ')}
          >
            {t.common[opt.labelKey]}
          </button>
        );
      })}
    </div>
  );
}
