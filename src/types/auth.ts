/**
 * All eight canonical user roles supported across the Nepal Education Ecosystem.
 */
export type AppRole =
  | 'super_admin'
  | 'institution_admin'
  | 'principal'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'accountant'
  | 'academic_staff';

/**
 * Account lifecycle statuses enforced by authentication and RLS policies.
 */
export type AccountStatus = 'active' | 'pending' | 'suspended' | 'disabled';

/**
 * Membership status values for institution-user associations.
 */
export type MembershipStatus = 'active' | 'invited' | 'inactive';

/**
 * Granular permissions mapped to roles and validated before restricted actions.
 */
export type PermissionKey =
  | 'institutions:manage'
  | 'institutions:update_own'
  | 'institutions:read'
  | 'users:read_all'
  | 'users:read_institution'
  | 'users:manage_roles'
  | 'users:manage_status'
  | 'relationships:manage'
  | 'profile:read_self'
  | 'profile:update_self'
  | 'students:read_linked'
  | 'academics:manage'
  | 'finance:manage'
  | 'roles:read';

/**
 * Institution entity mirroring the PostgreSQL public.institutions table.
 */
export interface InstitutionRecord {
  id: string;
  name: string;
  code: string;
  province: string;
  district: string;
  address: string | null;
  email: string | null;
  phone: string | null;
  is_active: boolean;
}

/**
 * User profile record mirroring public.profiles without exposing auth secrets.
 */
export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say' | null;
  primary_role: AppRole;
  account_status: AccountStatus;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Membership joining a user profile to an institution with role-specific attributes.
 */
export interface InstitutionMembership {
  id: string;
  user_id: string;
  institution_id: string;
  role_key: AppRole;
  status: MembershipStatus;
  student_id_number: string | null;
  class_name: string | null;
  section_name: string | null;
  employee_id: string | null;
  qualifications: string | null;
  subjects: string[];
  employment_info: string | null;
  joined_at: string;
  institution?: InstitutionRecord | null;
}

/**
 * Verified relationship linking a parent/guardian account to a student account.
 */
export interface StudentParentLink {
  id: string;
  institution_id: string;
  student_user_id: string;
  parent_user_id: string;
  relationship: 'mother' | 'father' | 'guardian' | 'other';
  is_primary_contact: boolean;
  verified: boolean;
  student?: Pick<UserProfile, 'id' | 'full_name' | 'email' | 'primary_role'> | null;
  parent?: Pick<UserProfile, 'id' | 'full_name' | 'email' | 'phone'> | null;
}

/**
 * High-level authentication state machine values exposed to UI components.
 */
export type AuthStateStatus =
  | 'loading'
  | 'unconfigured'
  | 'unauthenticated'
  | 'authenticated'
  | 'disabled'
  | 'error';

/**
 * Tracks whether the authenticated user's DB profile row is loading, loaded, missing, or errored.
 */
export type ProfileSyncStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

/**
 * Granular, non-sensitive classification for database profile loading or provisioning failures.
 */
export type ProfileFailureKind =
  | 'not_configured'
  | 'profile_not_found'
  | 'missing_rpc'
  | 'permission_denied'
  | 'connection_failed'
  | 'schema_mismatch'
  | 'invalid_config'
  | 'auth_session'
  | 'email_conflict'
  | 'unknown';

/**
 * Sanitized diagnostic details surfaced safely to authenticated users without exposing secrets or raw SQL.
 */
export interface ProfileLoadErrorDetail {
  kind: ProfileFailureKind;
  code?: string;
  status?: number;
}

/**
 * Shape of editable non-privileged profile fields submitted by authenticated users.
 */
export interface ProfileUpdatePayload {
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say' | null;
  bio: string | null;
}

/**
 * Role definition metadata for English/Nepali rendering and RBAC hierarchy checks.
 */
export interface RoleDefinition {
  key: AppRole;
  labelEn: string;
  labelNe: string;
  hierarchyLevel: number;
  defaultRedirect: string;
  descriptionEn: string;
  descriptionNe: string;
  permissions: PermissionKey[];
}

/**
 * Minimal member row used inside the institution administration directory.
 */
export interface DirectoryMemberRow {
  profile: UserProfile;
  memberships: InstitutionMembership[];
}
