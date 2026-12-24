// Module imports and dependencies.
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { useRouter } from '../hooks/useRouter';

/**
 * Props contract for AppLink.
 */
interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  hash?: string;
  children: ReactNode;
  onNavigate?: () => void;
}

/**
 * Semantic anchor link wired to the client-side History API router.
 */
export function AppLink({
  to,
  hash,
  children,
  onNavigate,
  onClick,
  className = '',
  ...rest
}: AppLinkProps) {
  // Shared hooks for router.
  const { navigate } = useRouter();
  const href = hash ? `${to}#${hash}` : to;

  // Handles click event.
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    navigate(to, hash ? { hash } : undefined);
    onNavigate?.();
  };

  return (
    <a href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}
