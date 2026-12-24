/**
 * Props contract for SectionHeading.
 */
interface SectionHeadingProps {
  label?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  as?: 'h1' | 'h2' | 'h3';
}

/**
 * Consistent typographic section header enforcing readable measure and balanced headlines.
 */
export function SectionHeading({
  label,
  title,
  subtitle,
  align = 'left',
  as = 'h2',
}: SectionHeadingProps) {
  const HeadingTag = as;
  const alignment = align === 'center' ? 'text-center mx-auto items-center' : 'items-start';
  const headingSize =
    as === 'h1'
      ? 'text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.14] tracking-[-0.02em]'
      : as === 'h2'
        ? 'text-[clamp(1.6rem,2.6vw,2.2rem)] leading-[1.2] tracking-[-0.015em]'
        : 'text-xl leading-snug';

  return (
    <div className={`flex flex-col gap-3 max-w-2xl ${alignment}`}>
      {label ? (
        <p className="text-sm font-semibold text-[var(--color-secondary)]">
          {label}
        </p>
      ) : null}
      <HeadingTag className={`font-bold text-[var(--color-text)] ${headingSize}`}>
        {title}
      </HeadingTag>
      {subtitle ? (
        <p className="text-base text-[var(--color-text-secondary)] leading-relaxed">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
