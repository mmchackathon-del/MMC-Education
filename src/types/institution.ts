/**
 * Institution category types matching public.institution_type in PostgreSQL.
 */
export type InstitutionType =
  | 'school'
  | 'higher_secondary'
  | 'college'
  | 'campus'
  | 'technical'
  | 'university';

/**
 * Academic session status values matching public.session_status.
 */
export type SessionStatus = 'planned' | 'active' | 'completed';

/**
 * Calendar system modes supported across Nepalese institutions.
 */
export type CalendarSystem = 'bs' | 'ad';

/**
 * Grading scale choices stored per institution.
 */
export type GradingScale = 'gpa_4' | 'percentage' | 'letter';

/**
 * Attendance tracking granularity choices stored per institution.
 */
export type AttendanceMode = 'daily' | 'period';

/**
 * Extended institution record including institutional profile and location fields.
 */
export interface InstitutionDetailRecord {
  id: string;
  name: string;
  code: string;
  logo_url: string | null;
  registration_number: string | null;
  institution_type: InstitutionType;
  province: string;
  district: string;
  municipality: string | null;
  ward: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  description: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Editable payload for creating or updating an institution profile.
 */
export interface InstitutionFormPayload {
  name: string;
  code: string;
  logo_url: string | null;
  registration_number: string | null;
  institution_type: InstitutionType;
  province: string;
  district: string;
  municipality: string | null;
  ward: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  description: string | null;
}

/**
 * Per-institution configuration row mirroring public.institution_settings.
 */
export interface InstitutionSettingsRecord {
  institution_id: string;
  calendar_system: CalendarSystem;
  default_language: 'en' | 'ne';
  academic_year_start_month: number;
  grading_scale: GradingScale;
  attendance_mode: AttendanceMode;
  timezone: string;
  allow_self_registration: boolean;
  notification_email: string | null;
  updated_at?: string;
}

/**
 * Academic year or semester record mirroring public.academic_sessions.
 */
export interface AcademicSessionRecord {
  id: string;
  institution_id: string;
  name: string;
  calendar_system: CalendarSystem;
  start_date: string;
  end_date: string;
  is_current: boolean;
  status: SessionStatus;
  created_at?: string;
}

/**
 * Department record mirroring public.departments.
 */
export interface DepartmentRecord {
  id: string;
  institution_id: string;
  name: string;
  code: string;
  head_user_id: string | null;
  description: string | null;
  is_active: boolean;
  created_at?: string;
}

/**
 * Class or section record mirroring public.academic_classes.
 */
export interface AcademicClassRecord {
  id: string;
  institution_id: string;
  session_id: string | null;
  department_id: string | null;
  name: string;
  grade_level: string;
  section: string;
  class_teacher_id: string | null;
  capacity: number;
  is_active: boolean;
  created_at?: string;
}

/**
 * Audit activity record mirroring public.activity_logs.
 */
export interface ActivityLogRecord {
  id: string;
  institution_id: string | null;
  actor_user_id: string | null;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

/**
 * Distribution bucket returned by server-side dashboard aggregation queries.
 */
export interface DistributionBucket {
  label: string;
  count: number;
}

/**
 * Aggregated platform metrics returned by get_platform_dashboard_stats().
 */
export interface PlatformDashboardStats {
  total_institutions: number;
  active_institutions: number;
  inactive_institutions: number;
  total_users: number;
  active_users: number;
  pending_users: number;
  total_classes: number;
  total_departments: number;
  by_province: DistributionBucket[];
  by_type: DistributionBucket[];
}

/**
 * Aggregated institution metrics returned by get_institution_dashboard_stats().
 */
export interface InstitutionDashboardStats {
  institution_id: string;
  total_students: number;
  total_teachers: number;
  total_staff: number;
  total_parents: number;
  total_classes: number;
  total_departments: number;
  active_sessions: number;
  pending_members: number;
  current_session_name: string | null;
  role_breakdown: DistributionBucket[];
}

/**
 * Generic paginated response container for large tables.
 */
export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/**
 * Staff or member row joined with basic profile fields for institution management.
 */
export interface InstitutionMemberRow {
  id: string;
  user_id: string;
  institution_id: string;
  role_key: import('./auth').AppRole;
  status: import('./auth').MembershipStatus;
  class_name: string | null;
  section_name: string | null;
  employee_id: string | null;
  student_id_number: string | null;
  subjects: string[];
  joined_at: string;
  profile?: {
    id: string;
    full_name: string;
    email: string;
    primary_role: import('./auth').AppRole;
    account_status: import('./auth').AccountStatus;
  } | null;
}
