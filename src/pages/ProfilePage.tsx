// Module imports and dependencies.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, RefreshCw, User as UserIcon } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SectionHeading,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../components';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { getAuthTranslations } from '../locales/auth';
import { updateOwnProfile } from '../services/profile';
import type { ProfileUpdatePayload } from '../types';
import { resolveProfileErrorFeedback } from '../utils/authIdentity';
import { validateProfileUpdate } from '../utils/authValidation';
import { getRoleLabel } from '../utils/rbac';

/**
 * Authenticated profile management view displaying verified Supabase Auth identity
 * alongside editable non-privileged database profile attributes.
 */
export function ProfilePage() {
  // Shared hooks for language, auth.
  const { language } = useLanguage();
  const {
    status,
    profileStatus,
    profileSyncReason,
    profileError,
    user,
    profile,
    identity,
    memberships,
    linkedStudents,
    emailVerified,
    refreshProfile,
    signOut,
    configured,
  } = useAuth();
  const authT = getAuthTranslations(language);

  // Component state for form.
  const [form, setForm] = useState<ProfileUpdatePayload>({
    full_name: '',
    phone: '',
    avatar_url: '',
    address: '',
    date_of_birth: '',
    gender: null,
    bio: '',
  });
  // Component state for errors, saving, syncing, feedback.
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileUpdatePayload, string>>>({});
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  const isDirtyRef = useRef(false);

  // Synchronize form fields from DB profile (or verified Google identity while loading/missing)
  // without clobbering unsaved user edits during background auth refreshes.
  useEffect(() => {
    if (profile) {
      const uidChanged = syncedUidRef.current !== profile.id;
      if (uidChanged || !isDirtyRef.current) {
        syncedUidRef.current = profile.id;
        isDirtyRef.current = false;
        setForm({
          full_name: profile.full_name || identity?.fullName || '',
          phone: profile.phone ?? '',
          avatar_url: profile.avatar_url ?? identity?.avatarUrl ?? '',
          address: profile.address ?? '',
          date_of_birth: profile.date_of_birth ?? '',
          gender: profile.gender ?? null,
          bio: profile.bio ?? '',
        });
      }
      return;
    }

    if (user && !isDirtyRef.current) {
      setForm((prev) => ({
        ...prev,
        full_name: prev.full_name || identity?.fullName || '',
        avatar_url: prev.avatar_url || identity?.avatarUrl || '',
      }));
    }
  }, [profile, user, identity?.fullName, identity?.avatarUrl]);

  const updateFormField = <K extends keyof ProfileUpdatePayload>(
    key: K,
    value: ProfileUpdatePayload[K]
  ) => {
    isDirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSyncOrRetry = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      await refreshProfile();
    } finally {
      setSyncing(false);
    }
  };

  // Async handler for handle submit.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    const nextErrors = validateProfileUpdate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !profile) {
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(profile.id, form);
      isDirtyRef.current = false;
      await refreshProfile();
      setFeedback({ tone: 'success', text: authT.profile.savedSuccess });
    } catch {
      setFeedback({ tone: 'error', text: authT.profile.saveError });
    } finally {
      setSaving(false);
    }
  };

  const getFieldError = (field: keyof ProfileUpdatePayload) => {
    const key = errors[field];
    return key ? authT.profile.errors[key as keyof typeof authT.profile.errors] : undefined;
  };

  const displayName =
    identity?.fullName ||
    identity?.email ||
    (configured ? authT.guards.loadingProfile : authT.auth.unconfiguredTitle);
  const displayEmail =
    identity?.email || (configured ? '—' : authT.auth.unconfiguredTitle);
  const displayAvatar = identity?.avatarUrl ?? null;

  return (
    <div className="space-y-8">
      <SectionHeading as="h1" title={authT.profile.title} subtitle={authT.profile.subtitle} />

      {configured && status === 'authenticated' && profileStatus === 'loading' && !profile ? (
        <AlertBanner tone="info" title={authT.guards.loadingProfile}>
          <p>{displayEmail !== '—' ? displayEmail : displayName}</p>
        </AlertBanner>
      ) : null}

      {configured && status === 'authenticated' && !profile && (profileStatus === 'missing' || profileStatus === 'error')
        ? (() => {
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
                <div className="space-y-3">
                  <p>{diag.body}</p>
                  {diag.hint ? <p className="text-xs opacity-90">{diag.hint}</p> : null}
                  {diag.refCode ? <p className="font-mono text-xs opacity-80">{diag.refCode}</p> : null}
                  <div className="flex flex-wrap gap-2">
                    {!diag.requiresReauth ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={syncing}
                        onClick={() => void handleSyncOrRetry()}
                      >
                        <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        {profileStatus === 'missing'
                          ? authT.guards.syncProfileButton
                          : authT.guards.retryButton}
                      </Button>
                    ) : null}
                    {diag.requiresReauth ? (
                      <Button type="button" size="sm" onClick={() => void signOut()}>
                        {authT.guards.signOutButton}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </AlertBanner>
            );
          })()
        : null}

      {/* Read-only authorization summary protecting privileged fields */}
      <SurfaceCard className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-border)] pb-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon className="h-6 w-6 text-[var(--color-text-muted)]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[var(--color-text)] truncate">
                {displayName}
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] truncate">
                {displayEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            {emailVerified ? (
              <span className="inline-flex items-center gap-1.5 text-[var(--color-success)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {authT.profile.verifiedYes}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[var(--color-warning)]">
                <Clock className="h-4 w-4" aria-hidden="true" />
                {authT.profile.verifiedNo}
              </span>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{authT.profile.roleLabel}</dt>
            <dd className="font-semibold text-[var(--color-text)] mt-0.5">
              {profile ? getRoleLabel(profile.primary_role, language) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{authT.profile.statusLabel}</dt>
            <dd className="font-semibold text-[var(--color-text)] mt-0.5">
              {profile ? authT.statusLabels[profile.account_status] ?? profile.account_status : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{authT.profile.emailLabel}</dt>
            <dd className="font-medium text-[var(--color-text)] mt-0.5 truncate">
              {displayEmail}
            </dd>
          </div>
        </dl>
        <p className="text-xs text-[var(--color-text-muted)]">{authT.profile.immutableHint}</p>
      </SurfaceCard>

      {/* Editable personal details form */}
      <SurfaceCard className="space-y-5">
        <h2 className="text-lg font-bold text-[var(--color-text)]">
          {authT.profile.editableSectionTitle}
        </h2>

        {feedback ? (
          <AlertBanner tone={feedback.tone}>{feedback.text}</AlertBanner>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="profile-name"
              label={authT.profile.fullNameLabel}
              value={form.full_name}
              onChange={(e) => updateFormField('full_name', e.target.value)}
              error={getFieldError('full_name')}
              disabled={!configured || !profile}
              required
            />
            <TextInput
              id="profile-phone"
              type="tel"
              label={authT.profile.phoneLabel}
              value={form.phone ?? ''}
              onChange={(e) => updateFormField('phone', e.target.value)}
              error={getFieldError('phone')}
              disabled={!configured || !profile}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="profile-dob"
              type="date"
              label={authT.profile.dobLabel}
              value={form.date_of_birth ?? ''}
              onChange={(e) => updateFormField('date_of_birth', e.target.value)}
              error={getFieldError('date_of_birth')}
              disabled={!configured || !profile}
            />
            <SelectInput
              id="profile-gender"
              label={authT.profile.genderLabel}
              value={form.gender ?? ''}
              onChange={(e) =>
                updateFormField('gender', (e.target.value || null) as ProfileUpdatePayload['gender'])
              }
              disabled={!configured || !profile}
              options={[
                { value: '', label: authT.profile.genderOptions.unspecified },
                { value: 'female', label: authT.profile.genderOptions.female },
                { value: 'male', label: authT.profile.genderOptions.male },
                { value: 'other', label: authT.profile.genderOptions.other },
                { value: 'prefer_not_to_say', label: authT.profile.genderOptions.prefer_not_to_say },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput
              id="profile-address"
              label={authT.profile.addressLabel}
              value={form.address ?? ''}
              onChange={(e) => updateFormField('address', e.target.value)}
              disabled={!configured || !profile}
            />
            <TextInput
              id="profile-avatar"
              type="url"
              label={authT.profile.avatarUrlLabel}
              helperText={authT.profile.avatarHelper}
              value={form.avatar_url ?? ''}
              onChange={(e) => updateFormField('avatar_url', e.target.value)}
              error={getFieldError('avatar_url')}
              disabled={!configured || !profile}
            />
          </div>

          <TextAreaInput
            id="profile-bio"
            label={authT.profile.bioLabel}
            value={form.bio ?? ''}
            onChange={(e) => updateFormField('bio', e.target.value)}
            error={getFieldError('bio')}
            disabled={!configured || !profile}
            rows={3}
          />

          <div className="pt-2">
            <Button type="submit" disabled={!configured || !profile || saving}>
              {saving ? authT.profile.saving : authT.profile.saveButton}
            </Button>
          </div>
        </form>
      </SurfaceCard>

      {/* Institution membership details adapting to Student / Teacher / Admin attributes */}
      <SurfaceCard className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--color-text)]">
          {authT.profile.membershipsTitle}
        </h2>

        {memberships.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            {authT.profile.membershipsEmpty}
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {memberships.map((m) => (
              <div key={m.id} className="py-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[var(--color-text)]">
                    {m.institution?.name ?? m.institution_id}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {getRoleLabel(m.role_key, language)} ·{' '}
                    {authT.statusLabels[m.status] ?? m.status}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs text-[var(--color-text-secondary)]">
                  {m.student_id_number ? (
                    <p>
                      {authT.profile.studentIdLabel}: {m.student_id_number}
                    </p>
                  ) : null}
                  {m.class_name ? (
                    <p>
                      {authT.profile.classSectionLabel}: {m.class_name}
                      {m.section_name ? ` - ${m.section_name}` : ''}
                    </p>
                  ) : null}
                  {m.employee_id ? (
                    <p>
                      {authT.profile.employeeIdLabel}: {m.employee_id}
                    </p>
                  ) : null}
                  {m.qualifications ? (
                    <p>
                      {authT.profile.qualificationsLabel}: {m.qualifications}
                    </p>
                  ) : null}
                  {Array.isArray(m.subjects) && m.subjects.length > 0 ? (
                    <p>
                      {authT.profile.subjectsLabel}: {m.subjects.join(', ')}
                    </p>
                  ) : null}
                  {m.employment_info ? (
                    <p>
                      {authT.profile.employmentLabel}: {m.employment_info}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Parent-specific verified student links */}
      {profile?.primary_role === 'parent' || linkedStudents.length > 0 ? (
        <SurfaceCard className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {authT.profile.linkedStudentsTitle}
          </h2>
          {linkedStudents.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              {authT.profile.linkedStudentsEmpty}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {linkedStudents.map((link) => (
                <li key={link.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--color-text)]">
                      {link.student?.full_name ?? link.student_user_id}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {link.student?.email}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {authT.profile.relationshipLabel}: {link.relationship}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SurfaceCard>
      ) : null}
    </div>
  );
}

// Default export for direct or lazy route imports.
export default ProfilePage;
