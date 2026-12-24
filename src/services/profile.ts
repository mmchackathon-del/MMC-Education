// Module imports and dependencies.
import type {
  AccountStatus,
  AppRole,
  DirectoryMemberRow,
  InstitutionMembership,
  ProfileFailureKind,
  ProfileLoadErrorDetail,
  ProfileUpdatePayload,
  StudentParentLink,
  UserProfile,
} from '../types';
import {
  classifyProfileError,
  extractAuthUserIdentity,
} from '../utils/authIdentity';
import { supabase } from './supabase';

/**
 * Static profile columns configuration mapping.
 */
const PROFILE_COLUMNS =
  'id, email, full_name, phone, avatar_url, address, date_of_birth, gender, primary_role, account_status, bio, created_at, updated_at';

/**
 * Typed profile service error preserving sanitized failure classification without leaking SQL or secrets.
 */
export class ProfileServiceError extends Error {
  readonly failureKind: ProfileFailureKind;
  readonly code?: string;
  readonly status?: number;

  constructor(detail: ProfileLoadErrorDetail, fallbackMessage = 'Failed to load profile.') {
    super(fallbackMessage);
    this.name = 'ProfileServiceError';
    this.failureKind = detail.kind;
    this.code = detail.code;
    this.status = detail.status;
  }

  toDetail(): ProfileLoadErrorDetail {
    return {
      kind: this.failureKind,
      code: this.code,
      status: this.status,
    };
  }
}

export function toProfileServiceError(
  error: unknown,
  options?: { rpcName?: string }
): ProfileServiceError {
  if (error instanceof ProfileServiceError) {
    return error;
  }
  const detail = classifyProfileError(error, options);
  return new ProfileServiceError(detail);
}

/**
 * Fetches the authenticated user profile record from public.profiles under RLS.
 */
export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) {
    throw new ProfileServiceError({ kind: 'not_configured' }, 'Supabase is not configured.');
  }
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw toProfileServiceError(error);
    }
    return (data as UserProfile | null) ?? null;
  } catch (err) {
    throw toProfileServiceError(err);
  }
}

/**
 * Invokes the server-verified ensure_own_profile() RPC to initialize a missing profile row
 * strictly from auth.users metadata with least-privilege student/pending defaults, with a
 * guarded RLS-enforced insert fallback if the RPC has not yet been deployed.
 */
export async function ensureOwnProfile(): Promise<{
  profile: UserProfile | null;
  reason?: 'not_configured' | 'missing_rpc' | 'permission_denied' | 'failed';
  detail?: ProfileLoadErrorDetail;
}> {
  if (!supabase) {
    return {
      profile: null,
      reason: 'not_configured',
      detail: { kind: 'not_configured' },
    };
  }

  try {
    const { data, error } = await supabase.rpc('ensure_own_profile');
    if (!error) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        return { profile: row as UserProfile };
      }
      return {
        profile: null,
        reason: 'failed',
        detail: { kind: 'profile_not_found' },
      };
    }

    const detail = classifyProfileError(error, { rpcName: 'ensure_own_profile' });
    if (detail.kind === 'missing_rpc') {
      const { data: userData, error: authUserErr } = await supabase.auth.getUser();
      if (authUserErr) {
        const authDetail = classifyProfileError(authUserErr);
        return {
          profile: null,
          reason: authDetail.kind === 'permission_denied' ? 'permission_denied' : 'failed',
          detail: authDetail,
        };
      }
      const authUser = userData?.user ?? null;
      if (authUser) {
        const identity = extractAuthUserIdentity(authUser);
        if (identity) {
          const { data: inserted, error: insertErr } = await supabase
            .from('profiles')
            .insert({
              id: authUser.id,
              email: identity.email || `${authUser.id}@users.local`,
              full_name: identity.fullName || 'Student Member',
              avatar_url: identity.avatarUrl,
              primary_role: 'student',
              account_status: 'pending',
            })
            .select(PROFILE_COLUMNS)
            .maybeSingle();

          if (!insertErr && inserted) {
            return { profile: inserted as UserProfile };
          }
          if (insertErr) {
            const insertDetail = classifyProfileError(insertErr);
            if (insertDetail.kind === 'email_conflict') {
              const existing = await fetchUserProfile(authUser.id).catch(() => null);
              if (existing) {
                return { profile: existing };
              }
              return { profile: null, reason: 'failed', detail: insertDetail };
            }
            if (insertDetail.kind === 'permission_denied') {
              // On schemas before migration 0010/0012, missing profiles_insert_own returns 42501 alongside missing_rpc.
              return { profile: null, reason: 'missing_rpc', detail };
            }
            return { profile: null, reason: 'failed', detail: insertDetail };
          }
        }
      }
      return { profile: null, reason: 'missing_rpc', detail };
    }

    return {
      profile: null,
      reason: detail.kind === 'permission_denied' ? 'permission_denied' : 'failed',
      detail,
    };
  } catch (err) {
    const detail = classifyProfileError(err, { rpcName: 'ensure_own_profile' });
    return {
      profile: null,
      reason: detail.kind === 'permission_denied' ? 'permission_denied' : 'failed',
      detail,
    };
  }
}

/**
 * Updates only editable non-privileged profile fields owned by the specified user.
 */
export async function updateOwnProfile(
  userId: string,
  payload: ProfileUpdatePayload
): Promise<UserProfile> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: payload.full_name.trim(),
      phone: payload.phone ? payload.phone.trim() : null,
      avatar_url: payload.avatar_url ? payload.avatar_url.trim() : null,
      address: payload.address ? payload.address.trim() : null,
      date_of_birth: payload.date_of_birth || null,
      gender: payload.gender || null,
      bio: payload.bio ? payload.bio.trim() : null,
    })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error('Failed to update profile.');
  }
  return data as UserProfile;
}

/**
 * Loads all institution memberships belonging to the authenticated user.
 */
export async function fetchOwnMemberships(userId: string): Promise<InstitutionMembership[]> {
  if (!supabase) {
    return [];
  }
  const { data, error } = await supabase
    .from('institution_memberships')
    .select(
      'id, user_id, institution_id, role_key, status, student_id_number, class_name, section_name, employee_id, qualifications, subjects, employment_info, joined_at, institution:institutions(id, name, code, province, district, address, email, phone, is_active)'
    )
    .eq('user_id', userId)
    .limit(50);

  if (error) {
    throw new Error('Failed to load institution memberships.');
  }
  return ((data ?? []) as unknown as InstitutionMembership[]).map((row) => ({
    ...row,
    subjects: Array.isArray(row.subjects) ? row.subjects : [],
  }));
}

/**
 * Loads verified student-parent links accessible to the current user under RLS.
 */
export async function fetchStudentParentLinks(): Promise<StudentParentLink[]> {
  if (!supabase) {
    return [];
  }
  const { data, error } = await supabase
    .from('student_parent_links')
    .select(
      'id, institution_id, student_user_id, parent_user_id, relationship, is_primary_contact, verified, student:profiles!student_parent_links_student_user_id_fkey(id, full_name, email, primary_role), parent:profiles!student_parent_links_parent_user_id_fkey(id, full_name, email, phone)'
    )
    .limit(100);

  if (error) {
    throw new Error('Failed to load student-parent links.');
  }
  return (data ?? []) as unknown as StudentParentLink[];
}

/**
 * Loads directory members scoped strictly by PostgreSQL Row Level Security policies.
 */
export async function fetchDirectoryMembers(): Promise<DirectoryMemberRow[]> {
  if (!supabase) {
    return [];
  }
  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(100);

  if (profileError) {
    throw new Error('Failed to load member directory.');
  }

  const profileList = (profiles ?? []) as UserProfile[];
  if (profileList.length === 0) {
    return [];
  }

  const ids = profileList.map((p) => p.id);
  const { data: memberships, error: memError } = await supabase
    .from('institution_memberships')
    .select(
      'id, user_id, institution_id, role_key, status, student_id_number, class_name, section_name, employee_id, qualifications, subjects, employment_info, joined_at, institution:institutions(id, name, code, province, district, address, email, phone, is_active)'
    )
    .in('user_id', ids)
    .limit(250);

  if (memError) {
    throw new Error('Failed to load member institutions.');
  }

  const grouped = new Map<string, InstitutionMembership[]>();
  ((memberships ?? []) as unknown as InstitutionMembership[]).forEach((row) => {
    const list = grouped.get(row.user_id) ?? [];
    list.push({
      ...row,
      subjects: Array.isArray(row.subjects) ? row.subjects : [],
    });
    grouped.set(row.user_id, list);
  });

  return profileList.map((profile) => ({
    profile,
    memberships: grouped.get(profile.id) ?? [],
  }));
}

/**
 * Updates a target user primary role (enforced server-side by RLS and triggers).
 */
export async function updateMemberRole(userId: string, nextRole: AppRole): Promise<void> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { error } = await supabase
    .from('profiles')
    .update({ primary_role: nextRole })
    .eq('id', userId);
  if (error) {
    throw new Error('Failed to update member role.');
  }
}

/**
 * Updates a target user account status (enforced server-side by RLS and triggers).
 */
export async function updateMemberStatus(userId: string, nextStatus: AccountStatus): Promise<void> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { error } = await supabase
    .from('profiles')
    .update({ account_status: nextStatus })
    .eq('id', userId);
  if (error) {
    throw new Error('Failed to update account status.');
  }
}

/**
 * Creates a verified student-parent link inside the specified institution by user email lookup.
 */
export async function createStudentParentLinkByEmail(params: {
  institutionId: string;
  studentEmail: string;
  parentEmail: string;
  relationship: 'mother' | 'father' | 'guardian' | 'other';
}): Promise<void> {
  if (!supabase) {
    throw new Error('not_configured');
  }
  const { data: student, error: studentErr } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', params.studentEmail.trim().toLowerCase())
    .maybeSingle();
  const { data: parent, error: parentErr } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', params.parentEmail.trim().toLowerCase())
    .maybeSingle();

  if (studentErr || parentErr || !student || !parent) {
    throw new Error('Could not find matching student and parent accounts.');
  }

  const { error } = await supabase.from('student_parent_links').insert({
    institution_id: params.institutionId,
    student_user_id: student.id,
    parent_user_id: parent.id,
    relationship: params.relationship,
    verified: true,
  });
  if (error) {
    throw new Error('Could not create student-parent relationship.');
  }
}
