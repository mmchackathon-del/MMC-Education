// Module imports and dependencies.
import { Bell, CheckCheck } from 'lucide-react';
import { AppLink, Button, SurfaceCard } from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import type { NotificationRecord } from '../../types';
import { isSafeAttachmentUrl } from '../../utils/communication';

/**
 * Props contract for NotificationsPanel.
 */
interface NotificationsPanelProps {
  items: NotificationRecord[];
  unreadCount: number;
  permission: NotificationPermission | 'unsupported';
  isConfigured: boolean;
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onRequestBrowserPermission: () => Promise<NotificationPermission | 'unsupported'>;
}

/**
 * Displays persistent user-scoped notifications with read states and explicit browser opt-in.
 */
export function NotificationsPanel({
  items,
  unreadCount,
  permission,
  isConfigured,
  onMarkRead,
  onMarkAllRead,
  onRequestBrowserPermission,
}: NotificationsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  return (
    <div className="space-y-6">
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {financeCommT.communication.notifications.browserTitle}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {permission === 'granted'
              ? financeCommT.communication.notifications.browserEnabled
              : permission === 'denied'
                ? financeCommT.communication.notifications.browserDenied
                : permission === 'unsupported'
                  ? financeCommT.communication.notifications.browserUnsupported
                  : financeCommT.communication.messaging.realtimeReady}
          </p>
        </div>
        {permission === 'default' ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => void onRequestBrowserPermission()}
          >
            <Bell className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {financeCommT.communication.notifications.browserEnable}
          </Button>
        ) : null}
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--color-text)]">
              {financeCommT.communication.notifications.heading}
            </h2>
            {unreadCount > 0 ? (
              <span className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 py-0.5 text-xs font-semibold text-[var(--color-primary-contrast)]">
                {unreadCount} {financeCommT.communication.notifications.unreadCountLabel}
              </span>
            ) : null}
          </div>
          {unreadCount > 0 ? (
            <Button type="button" variant="outline" size="sm" onClick={() => void onMarkAllRead()}>
              <CheckCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {financeCommT.communication.notifications.markAllRead}
            </Button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
            <Bell className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {financeCommT.communication.notifications.emptyTitle}
            </p>
            {!isConfigured ? (
              <p className="text-xs text-[var(--color-text-muted)] max-w-md">
                {financeCommT.common.connectPrompt}
              </p>
            ) : null}
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {items.map((item) => {
              const unread = !item.read_at;
              return (
                <li
                  key={item.id}
                  className={[
                    'py-3.5 px-3 rounded-[var(--radius-sm)] flex flex-wrap items-start justify-between gap-3',
                    unread ? 'bg-[var(--color-accent-soft)]' : '',
                  ].join(' ')}
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <span className="font-semibold text-[var(--color-text-secondary)]">
                        {financeCommT.communication.notifications.categories[item.category] ??
                          item.category}
                      </span>
                      <span>·</span>
                      <span className="font-mono">
                        {item.created_at ? item.created_at.slice(0, 16).replace('T', ' ') : ''}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[var(--color-text)]">{item.title}</p>
                    <p className="text-sm text-[var(--color-text-secondary)]">{item.body}</p>
                    {item.action_url && isSafeAttachmentUrl(item.action_url) ? (
                      <AppLink
                        to={item.action_url}
                        className="inline-flex min-h-[44px] items-center text-xs font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        {item.title}
                      </AppLink>
                    ) : null}
                  </div>
                  {unread ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void onMarkRead(item.id)}
                    >
                      {financeCommT.communication.notifications.markRead}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </SurfaceCard>
    </div>
  );
}
