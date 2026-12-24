// Module imports and dependencies.
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AlertBanner, AppLink, Button } from '../components';
import {
  MessagingPanel,
  NoticesPanel,
  NotificationsPanel,
} from '../features/communication';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useNotifications } from '../hooks/useNotifications';
import { useRouter } from '../hooks/useRouter';
import { getAuthTranslations } from '../locales/auth';
import { getFinanceCommTranslations } from '../locales/financeComm';
import {
  fetchAcademicClassesDetailed,
  type AcademicClassDetailRecord,
} from '../services/academics';
import { fetchConversations, fetchNotices } from '../services/communication';
import { fetchInstitutionMembersPage } from '../services/institution';
import type {
  AppRole,
  ConversationRecord,
  InstitutionMemberRow,
  NoticeRecord,
} from '../types';
import { APP_ENV } from '../config/env';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { canPublishNotices, canViewInstitutionsWorkspace } from '../utils/rbac';

/**
 * Type alias defining CommTab.
 */
type CommTab = 'notices' | 'messaging' | 'notifications';

/**
 * Static tabs configuration mapping.
 */
const TABS: readonly CommTab[] = ['notices', 'messaging', 'notifications'];

/**
 * Role-aware Communication workspace uniting notices, persistent messaging, and notifications.
 */
export default function CommunicationPage() {
  // Shared hooks for language.
  const { language } = useLanguage();
  const authT = getAuthTranslations(language);
  const financeCommT = getFinanceCommTranslations(language);
  // Shared hooks for auth, active institution, notifications.
  const { status, profileStatus, profileSyncReason, profileError, profile, user, refreshProfile } = useAuth();
  const { search } = useRouter();
  const { activeInstitutionId, activeInstitution } = useActiveInstitution();
  const notifications = useNotifications();

  const isConfigured = status !== 'unconfigured';
  const isPreview = APP_ENV.allowDemoMode && status === 'unconfigured';
  const role: AppRole = profile?.primary_role ?? 'student';
  const allowPublish = isPreview || (Boolean(profile) && canPublishNotices(role));

  // Component state for active tab, notices, conversations, classes, members, loading, error.
  const [activeTab, setActiveTab] = useState<CommTab>(() => {
    const requested = new URLSearchParams(search).get('tab');
    return requested === 'messaging' || requested === 'notifications' || requested === 'notices'
      ? requested
      : 'notices';
  });
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [classes, setClasses] = useState<AcademicClassDetailRecord[]>([]);
  const [members, setMembers] = useState<InstitutionMemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Keep active tab synced when navigating via query links (e.g., header notification bell).
  useEffect(() => {
    const requested = new URLSearchParams(search).get('tab');
    if (requested === 'messaging' || requested === 'notifications' || requested === 'notices') {
      setActiveTab(requested);
    }
  }, [search]);

  // Memoized callback for loading workspace data independently so one restricted query never breaks the rest.
  const loadWorkspace = useCallback(async () => {
    if (!isConfigured || !activeInstitutionId || !profile) {
      setNotices([]);
      setConversations([]);
      setClasses([]);
      setMembers([]);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [noticeRes, convRes, classRes, memberRes] = await Promise.allSettled([
        fetchNotices(activeInstitutionId),
        fetchConversations(activeInstitutionId),
        fetchAcademicClassesDetailed(activeInstitutionId),
        fetchInstitutionMembersPage({
          institutionId: activeInstitutionId,
          page: 1,
          pageSize: 200,
        }),
      ]);
      setNotices(noticeRes.status === 'fulfilled' ? noticeRes.value : []);
      setConversations(convRes.status === 'fulfilled' ? convRes.value : []);
      setClasses(classRes.status === 'fulfilled' ? classRes.value : []);
      setMembers(memberRes.status === 'fulfilled' ? memberRes.value.items : []);

      if (noticeRes.status === 'rejected' && convRes.status === 'rejected') {
        setLoadError(financeCommT.common.errorGeneric);
      }
    } finally {
      setLoading(false);
    }
  }, [isConfigured, activeInstitutionId, profile, financeCommT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text)] sm:text-3xl">
            {financeCommT.communication.title}
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
            {financeCommT.communication.subtitle}
          </p>
          {activeInstitution ? (
            <p className="text-xs font-medium text-[var(--color-primary)]">
              {activeInstitution.name}
            </p>
          ) : null}
        </div>
        {isConfigured && activeInstitutionId ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              void loadWorkspace();
              void notifications.refresh();
            }}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {financeCommT.common.refresh}
          </Button>
        ) : null}
      </div>

      {isConfigured && status === 'authenticated' && !profile ? (
        (() => {
          if (profileStatus === 'loading') {
            return (
              <AlertBanner tone="info" title={authT.guards.loadingProfile}>
                <span>{user?.email ?? ''}</span>
              </AlertBanner>
            );
          }
          const diag = resolveProfileErrorFeedback(
            profileError ?? {
              kind:
                profileStatus === 'missing'
                  ? profileSyncReason === 'missing_rpc'
                    ? 'missing_rpc'
                    : 'profile_not_found'
                  : profileSyncReason === 'permission_denied'
                    ? 'permission_denied'
                    : 'unknown',
            },
            authT
          );
          return (
            <AlertBanner tone={diag.tone} title={diag.title}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p>{diag.body}</p>
                  {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
                  {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
                </div>
                <Button type="button" size="sm" onClick={() => void refreshProfile()}>
                  {profileStatus === 'missing'
                    ? authT.guards.syncProfileButton
                    : authT.guards.retryButton}
                </Button>
              </div>
            </AlertBanner>
          );
        })()
      ) : isConfigured && !activeInstitutionId ? (
        <AlertBanner tone="info" title={financeCommT.common.noInstitutionTitle}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{financeCommT.common.noInstitutionBody}</span>
            {canViewInstitutionsWorkspace(role) ? (
              <AppLink
                to="/dashboard/institutions"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
              >
                {financeCommT.common.openInstitutions}
              </AppLink>
            ) : (
              <AppLink
                to="/dashboard/profile"
                className="inline-flex min-h-[44px] items-center rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
              >
                {authT.guards.goToProfile}
              </AppLink>
            )}
          </div>
        </AlertBanner>
      ) : null}

      {loadError ? <AlertBanner tone="error">{loadError}</AlertBanner> : null}

      <div
        role="tablist"
        aria-label={financeCommT.communication.tabsLabel}
        className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3"
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab;
          const badge = tab === 'notifications' && notifications.unreadCount > 0 ? ` (${notifications.unreadCount})` : '';
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab)}
              className={[
                'min-h-[44px] rounded-[var(--radius-md)] border px-4 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap',
                isSelected
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]',
              ].join(' ')}
            >
              {financeCommT.communication.tabs[tab]}
              {badge}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === 'notices' ? (
          <NoticesPanel
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            canPublish={allowPublish && isConfigured}
            isConfigured={isConfigured}
            notices={notices}
            classes={classes}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'messaging' ? (
          <MessagingPanel
            institutionId={activeInstitutionId}
            currentUserId={user?.id ?? null}
            isConfigured={isConfigured}
            conversations={conversations}
            members={members}
            onRefresh={loadWorkspace}
          />
        ) : null}

        {activeTab === 'notifications' ? (
          <NotificationsPanel
            items={notifications.items}
            unreadCount={notifications.unreadCount}
            permission={notifications.permission}
            isConfigured={isConfigured}
            onMarkRead={notifications.markRead}
            onMarkAllRead={notifications.markAllRead}
            onRequestBrowserPermission={notifications.requestBrowserPermission}
          />
        ) : null}
      </div>
    </div>
  );
}
