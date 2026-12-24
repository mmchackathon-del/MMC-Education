// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SectionHeading,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../components';
import { ALL_ROLES } from '../config/roles';
import { useActiveInstitution } from '../hooks/useActiveInstitution';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import {
  createStudentParentLinkByEmail,
  fetchDirectoryMembers,
  fetchStudentParentLinks,
  updateMemberRole,
  updateMemberStatus,
} from '../services/profile';
import type {
  AccountStatus,
  AppRole,
  DirectoryMemberRow,
  StudentParentLink,
} from '../types';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { canAssignRole, getRoleLabel } from '../utils/rbac';

/**
 * Module constant for status list.
 */
const STATUS_LIST: AccountStatus[] = ['active', 'pending', 'suspended', 'disabled'];

/**
 * Institution-scoped member directory, role assignment, status control, and student-parent linking console.
 */
export function UsersManagementPage() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const {
    status,
    profileStatus,
    profileSyncReason,
    profileError,
    user,
    profile: currentProfile,
    memberships: ownMemberships,
    refreshProfile,
    signOut,
    configured,
  } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const authT = getAuthTranslations(language);

  // Component state for members, links, loading, query, role filter, and 2 more.
  const [members, setMembers] = useState<DirectoryMemberRow[]>([]);
  const [links, setLinks] = useState<StudentParentLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<AppRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | 'all'>('all');
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Component state for student email, parent email, relationship.
  const [studentEmail, setStudentEmail] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [relationship, setRelationship] = useState<'mother' | 'father' | 'guardian' | 'other'>('guardian');

  const actorRole: AppRole = currentProfile?.primary_role ?? 'student';
  const defaultInstitutionId = activeInstitutionId ?? ownMemberships[0]?.institution_id ?? '';

  // Memoized callback for load data.
  const loadData = useCallback(async () => {
    if (!configured || !currentProfile) {
      return;
    }
    setLoading(true);
    try {
      const [membersRes, linksRes] = await Promise.allSettled([
        fetchDirectoryMembers(),
        fetchStudentParentLinks(),
      ]);
      setMembers(membersRes.status === 'fulfilled' ? membersRes.value : []);
      setLinks(linksRes.status === 'fulfilled' ? linksRes.value : []);
      if (membersRes.status === 'rejected' || linksRes.status === 'rejected') {
        setFeedback({ tone: 'error', text: authT.users.actionError });
      }
    } finally {
      setLoading(false);
    }
  }, [configured, currentProfile, authT.users.actionError]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Memoize filtered across renders.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter(({ profile }) => {
      if (!profile) {
        return false;
      }
      const nameText = (profile.full_name ?? '').toLowerCase();
      const emailText = (profile.email ?? '').toLowerCase();
      const matchQuery = !q || nameText.includes(q) || emailText.includes(q);
      const matchRole = roleFilter === 'all' || profile.primary_role === roleFilter;
      const matchStatus = statusFilter === 'all' || profile.account_status === statusFilter;
      return matchQuery && matchRole && matchStatus;
    });
  }, [members, query, roleFilter, statusFilter]);

  // Async handler for handle role change.
  const handleRoleChange = async (userId: string, nextRole: AppRole) => {
    setFeedback(null);
    if (!canAssignRole(actorRole, nextRole)) {
      setFeedback({ tone: 'error', text: authT.users.escalationBlocked });
      return;
    }
    try {
      await updateMemberRole(userId, nextRole);
      setFeedback({ tone: 'success', text: authT.users.actionSuccess });
      await loadData();
    } catch {
      setFeedback({ tone: 'error', text: authT.users.actionError });
    }
  };

  // Async handler for handle status change.
  const handleStatusChange = async (userId: string, nextStatus: AccountStatus) => {
    setFeedback(null);
    try {
      await updateMemberStatus(userId, nextStatus);
      setFeedback({ tone: 'success', text: authT.users.actionSuccess });
      await loadData();
    } catch {
      setFeedback({ tone: 'error', text: authT.users.actionError });
    }
  };

  // Async handler for handle link submit.
  const handleLinkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    if (!defaultInstitutionId) {
      setFeedback({ tone: 'error', text: authT.users.actionError });
      return;
    }
    try {
      await createStudentParentLinkByEmail({
        institutionId: defaultInstitutionId,
        studentEmail,
        parentEmail,
        relationship,
      });
      setStudentEmail('');
      setParentEmail('');
      setFeedback({ tone: 'success', text: authT.users.linkSuccess });
      await loadData();
    } catch {
      setFeedback({ tone: 'error', text: authT.users.actionError });
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeading as="h1" title={authT.users.title} subtitle={authT.users.subtitle} />

      {configured && status === 'authenticated' && !currentProfile ? (
        (() => {
          if (profileStatus === 'loading' || profileStatus === 'idle') {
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
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p>{diag.body}</p>
                  {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
                  {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!diag.requiresReauth ? (
                    <Button type="button" size="sm" onClick={() => void refreshProfile()}>
                      {profileStatus === 'missing'
                        ? authT.guards.syncProfileButton
                        : authT.guards.retryButton}
                    </Button>
                  ) : (
                    <Button type="button" size="sm" onClick={() => void signOut()}>
                      {authT.guards.signOutButton}
                    </Button>
                  )}
                </div>
              </div>
            </AlertBanner>
          );
        })()
      ) : null}

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.text}</AlertBanner> : null}

      <SurfaceCard className="p-0 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--color-border)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={authT.users.searchPlaceholder}
              aria-label={authT.users.searchPlaceholder}
              className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] pl-9 pr-3.5 text-sm text-[var(--color-text)]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label={authT.users.allRoles}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as AppRole | 'all')}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] cursor-pointer"
            >
              <option value="all">{authT.users.allRoles}</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {getRoleLabel(r, language)}
                </option>
              ))}
            </select>

            <select
              aria-label={authT.users.allStatuses}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as AccountStatus | 'all')}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] cursor-pointer"
            >
              <option value="all">{authT.users.allStatuses}</option>
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {authT.statusLabels[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-[var(--color-text-secondary)]">
            {authT.guards.loadingSession}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[var(--color-text)]">
              {authT.users.emptyTitle}
            </p>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {authT.users.emptyBody}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <th className="px-5 py-3.5">{authT.users.tableHeaders.user}</th>
                  <th className="px-5 py-3.5">{authT.users.tableHeaders.role}</th>
                  <th className="px-5 py-3.5">{authT.users.tableHeaders.institution}</th>
                  <th className="px-5 py-3.5">{authT.users.tableHeaders.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filtered.map(({ profile: member, memberships: memberInstitutions }) => {
                  const displayMemberName = member.full_name || member.email || member.id;
                  const safeMemberships = Array.isArray(memberInstitutions) ? memberInstitutions : [];
                  return (
                    <tr key={member.id} className="hover:bg-[var(--color-surface-inset)]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[var(--color-text)]">{displayMemberName}</p>
                        <p className="text-xs text-[var(--color-text-muted)]">{member.email || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`${authT.users.assignRoleLabel}: ${displayMemberName}`}
                          value={member.primary_role}
                          disabled={member.primary_role === 'super_admin' && actorRole !== 'super_admin'}
                          onChange={(e) => void handleRoleChange(member.id, e.target.value as AppRole)}
                          className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {ALL_ROLES.map((r) => (
                            <option
                              key={r}
                              value={r}
                              disabled={r !== member.primary_role && !canAssignRole(actorRole, r)}
                            >
                              {getRoleLabel(r, language)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--color-text-secondary)]">
                        {safeMemberships.length > 0
                          ? safeMemberships.map((m) => m.institution?.name ?? m.institution_id).join(', ')
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`${authT.users.updateStatusLabel}: ${displayMemberName}`}
                          value={member.account_status}
                          onChange={(e) =>
                            void handleStatusChange(member.id, e.target.value as AccountStatus)
                          }
                          className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text)] cursor-pointer"
                        >
                          {STATUS_LIST.map((s) => (
                            <option key={s} value={s}>
                              {authT.statusLabels[s] ?? s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Student-Parent relationship manager */}
      <SurfaceCard className="space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {authT.users.linksSectionTitle}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {authT.users.linksSectionSubtitle}
          </p>
        </div>

        <form onSubmit={handleLinkSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end">
          <TextInput
            id="link-student-email"
            type="email"
            label={authT.users.studentEmailLabel}
            value={studentEmail}
            onChange={(e) => setStudentEmail(e.target.value)}
            disabled={!configured || !defaultInstitutionId}
            required
          />
          <TextInput
            id="link-parent-email"
            type="email"
            label={authT.users.parentEmailLabel}
            value={parentEmail}
            onChange={(e) => setParentEmail(e.target.value)}
            disabled={!configured || !defaultInstitutionId}
            required
          />
          <SelectInput
            id="link-relationship"
            label={authT.users.relationshipLabel}
            value={relationship}
            onChange={(e) =>
              setRelationship(e.target.value as 'mother' | 'father' | 'guardian' | 'other')
            }
            disabled={!configured || !defaultInstitutionId}
            options={[
              { value: 'mother', label: authT.users.relationships.mother },
              { value: 'father', label: authT.users.relationships.father },
              { value: 'guardian', label: authT.users.relationships.guardian },
              { value: 'other', label: authT.users.relationships.other },
            ]}
          />
          <Button type="submit" disabled={!configured || !defaultInstitutionId}>
            {authT.users.linkButton}
          </Button>
        </form>

        {links.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)] pt-2">
            {authT.users.linksEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)] pt-2 text-sm">
            {links.map((link) => (
              <li key={link.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{link.student?.full_name ?? link.student_user_id}</strong> ↔{' '}
                  {link.parent?.full_name ?? link.parent_user_id}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {authT.users.relationships[link.relationship as keyof typeof authT.users.relationships] ??
                    link.relationship}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>
    </div>
  );
}

// Default export for direct or lazy route imports.
export default UsersManagementPage;
