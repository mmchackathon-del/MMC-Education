// Module imports and dependencies.
import { Bell } from 'lucide-react';
import { AppLink } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { useNotifications } from '../../hooks/useNotifications';
import { getFinanceCommTranslations } from '../../locales/financeComm';

/**
 * Compact header notification shortcut surfacing live unread counts without cluttering navigation.
 */
export function NotificationBell() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);
  // Shared hooks for notifications.
  const { unreadCount } = useNotifications();

  return (
    <AppLink
      to="/dashboard/communication?tab=notifications"
      aria-label={
        unreadCount > 0
          ? `${financeCommT.communication.notifications.bellLabel} (${unreadCount})`
          : financeCommT.communication.notifications.bellLabel
      }
      className="relative inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors"
    >
      <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[var(--color-secondary)] px-1 text-[10px] font-bold text-[var(--color-secondary-contrast)]">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      ) : null}
    </AppLink>
  );
}
