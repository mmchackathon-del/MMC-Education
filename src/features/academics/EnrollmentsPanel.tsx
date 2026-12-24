// Module imports and dependencies.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { UserPlus } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { PaginationBar } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getAcademicsTranslations } from '../../locales/academics';
import {
  createAdmissionApplication,
  createStudentEnrollment,
  fetchAdmissionApplications,
  fetchStudentEnrollmentsPage,
  promoteStudentEnrollment,
  transferStudentSection,
  updateAdmissionStatus,
  withdrawStudentEnrollment,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  AcademicSessionRecord,
  AdmissionApplicationRecord,
  AdmissionStatus,
  ClassSectionRecord,
  EnrollmentStatus,
  InstitutionMemberRow,
  StudentEnrollmentRecord,
} from '../../types';
import { validateAdmissionInput } from '../../utils/academics';
import { getTodayIsoDate } from '../../utils/nepalDate';

/**
 * Module constant for admission statuses.
 */
const ADMISSION_STATUSES: readonly AdmissionStatus[] = [
  'submitted',
  'under_review',
  'accepted',
  'rejected',
  'enrolled',
];

/**
 * Module constant for page size.
 */
const PAGE_SIZE = 15;

/**
 * Props contract for EnrollmentsPanel.
 */
interface EnrollmentsPanelProps {
  institutionId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  sessions: readonly AcademicSessionRecord[];
  classes: readonly AcademicClassDetailRecord[];
  sections: readonly ClassSectionRecord[];
  students: readonly InstitutionMemberRow[];
  onRefreshSummary: () => Promise<void>;
}

/**
 * Handles student admission applications, enrollments, promotions, section transfers, and withdrawals.
 */
export function EnrollmentsPanel({
  institutionId,
  canManage,
  isConfigured,
  sessions,
  classes,
  sections,
  students,
  onRefreshSummary,
}: EnrollmentsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);

  // Component state for admissions, enrollments, total count, page, status filter, and 3 more.
  const [admissions, setAdmissions] = useState<AdmissionApplicationRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollmentRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<EnrollmentStatus | 'all'>('all');
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Admission form state
  const [applicantName, setApplicantName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'female' | 'male' | 'other' | 'prefer_not_to_say' | ''>('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [targetClassId, setTargetClassId] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [address, setAddress] = useState('');
  const [admErrors, setAdmErrors] = useState<Record<string, string>>({});

  // Direct enrollment form state
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [enrollClassId, setEnrollClassId] = useState('');
  const [enrollSectionId, setEnrollSectionId] = useState('');
  const [studentIdNumber, setStudentIdNumber] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState(getTodayIsoDate());

  // Promotion / Transfer modal state
  const [promoteTarget, setPromoteTarget] = useState<StudentEnrollmentRecord | null>(null);
  const [promoteSessionId, setPromoteSessionId] = useState('');
  const [promoteClassId, setPromoteClassId] = useState('');
  const [promoteSectionId, setPromoteSectionId] = useState('');

  // Component state for transfer target, transfer section id.
  const [transferTarget, setTransferTarget] = useState<StudentEnrollmentRecord | null>(null);
  const [transferSectionId, setTransferSectionId] = useState('');

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const classById = new Map(classes.map((c) => [c.id, c.name]));
  const sectionById = new Map(sections.map((s) => [s.id, s.name]));

  // Memoized callback for load data.
  const loadData = useCallback(async () => {
    if (!institutionId || !isConfigured) {
      setAdmissions([]);
      setEnrollments([]);
      setTotalCount(0);
      return;
    }
    setLoading(true);
    try {
      const [admRows, enrPage] = await Promise.all([
        canManage ? fetchAdmissionApplications(institutionId) : Promise.resolve([]),
        fetchStudentEnrollmentsPage({
          institutionId,
          page,
          pageSize: PAGE_SIZE,
          classId: classFilter || undefined,
          status: statusFilter,
          search: search || undefined,
        }),
      ]);
      setAdmissions(admRows);
      setEnrollments(enrPage.items);
      setTotalCount(enrPage.totalCount);
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setLoading(false);
    }
  }, [institutionId, isConfigured, canManage, page, classFilter, statusFilter, search, academicsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Handles submit admission event asynchronously.
  const handleSubmitAdmission = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    const errs = validateAdmissionInput({
      applicant_name: applicantName,
      guardian_name: guardianName,
      guardian_phone: guardianPhone,
      guardian_email: guardianEmail,
    });
    if (Object.keys(errs).length > 0) {
      setAdmErrors(errs as Record<string, string>);
      return;
    }
    setAdmErrors({});
    setSubmitting(true);
    setFeedback(null);
    try {
      await createAdmissionApplication({
        institution_id: institutionId,
        session_id: sessions.find((s) => s.is_current)?.id || null,
        applicant_name: applicantName,
        date_of_birth: dob || null,
        gender: gender || null,
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        guardian_email: guardianEmail || null,
        target_class_id: targetClassId || null,
        previous_school: previousSchool || null,
        address: address || null,
        notes: null,
      });
      setApplicantName('');
      setDob('');
      setGender('');
      setGuardianName('');
      setGuardianPhone('');
      setGuardianEmail('');
      setPreviousSchool('');
      setAddress('');
      setFeedback({ tone: 'success', message: academicsT.enrollments.admissionCreated });
      await loadData();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles admission status change event asynchronously.
  const handleAdmissionStatusChange = async (id: string, status: AdmissionStatus) => {
    if (!isConfigured || !canManage) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await updateAdmissionStatus(id, status);
      setFeedback({ tone: 'success', message: academicsT.enrollments.statusUpdated });
      await loadData();
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles enroll student event asynchronously.
  const handleEnrollStudent = async (event: FormEvent) => {
    event.preventDefault();
    if (!institutionId || !isConfigured || !canManage) return;
    if (!enrollStudentId || !enrollClassId || studentIdNumber.trim().length < 2) {
      setFeedback({ tone: 'error', message: academicsT.common.requiredField });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createStudentEnrollment({
        institution_id: institutionId,
        session_id: sessions.find((s) => s.is_current)?.id || null,
        student_user_id: enrollStudentId,
        class_id: enrollClassId,
        section_id: enrollSectionId || null,
        student_id_number: studentIdNumber,
        roll_number: rollNumber ? Number.parseInt(rollNumber, 10) : null,
        enrollment_date: enrollmentDate,
        notes: null,
      });
      setEnrollStudentId('');
      setStudentIdNumber('');
      setRollNumber('');
      setFeedback({ tone: 'success', message: academicsT.enrollments.enrollmentCreated });
      await Promise.all([loadData(), onRefreshSummary()]);
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles confirm promote event asynchronously.
  const handleConfirmPromote = async (event: FormEvent) => {
    event.preventDefault();
    if (!promoteTarget || !promoteClassId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await promoteStudentEnrollment({
        enrollmentId: promoteTarget.id,
        targetSessionId: promoteSessionId || null,
        targetClassId: promoteClassId,
        targetSectionId: promoteSectionId || null,
      });
      setPromoteTarget(null);
      setFeedback({ tone: 'success', message: academicsT.enrollments.promotedSuccess });
      await Promise.all([loadData(), onRefreshSummary()]);
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : academicsT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles confirm transfer event asynchronously.
  const handleConfirmTransfer = async (event: FormEvent) => {
    event.preventDefault();
    if (!transferTarget || !transferSectionId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await transferStudentSection({
        enrollmentId: transferTarget.id,
        newSectionId: transferSectionId,
      });
      setTransferTarget(null);
      setFeedback({ tone: 'success', message: academicsT.enrollments.transferredSuccess });
      await loadData();
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : academicsT.common.errorGeneric,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles withdraw event asynchronously.
  const handleWithdraw = async (id: string) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await withdrawStudentEnrollment(id);
      setFeedback({ tone: 'success', message: academicsT.enrollments.withdrawnSuccess });
      await Promise.all([loadData(), onRefreshSummary()]);
    } catch {
      setFeedback({ tone: 'error', message: academicsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.enrollments.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.enrollments.subtitle}</p>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {canManage && isConfigured && institutionId ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <form onSubmit={handleSubmitAdmission} className="space-y-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
                <UserPlus className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{academicsT.enrollments.newAdmissionTitle}</span>
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  id="p4-adm-name"
                  label={academicsT.enrollments.applicantName}
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  error={admErrors.applicant_name ? academicsT.common.requiredField : undefined}
                  required
                />
                <TextInput
                  id="p4-adm-dob"
                  label={academicsT.enrollments.dateOfBirth}
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
                <TextInput
                  id="p4-adm-gname"
                  label={academicsT.enrollments.guardianName}
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  error={admErrors.guardian_name ? academicsT.common.requiredField : undefined}
                  required
                />
                <TextInput
                  id="p4-adm-gphone"
                  label={academicsT.enrollments.guardianPhone}
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  error={admErrors.guardian_phone ? academicsT.enrollments.phoneInvalid : undefined}
                  required
                />
                <TextInput
                  id="p4-adm-gemail"
                  label={academicsT.enrollments.guardianEmail}
                  type="email"
                  value={guardianEmail}
                  onChange={(e) => setGuardianEmail(e.target.value)}
                  error={admErrors.guardian_email ? academicsT.enrollments.emailInvalid : undefined}
                />
                <SelectInput
                  id="p4-adm-gender"
                  label={academicsT.enrollments.gender}
                  value={gender}
                  onChange={(e) =>
                    setGender(
                      e.target.value as 'female' | 'male' | 'other' | 'prefer_not_to_say' | ''
                    )
                  }
                  options={[
                    { value: '', label: academicsT.common.unassigned },
                    { value: 'female', label: academicsT.enrollments.genderFemale },
                    { value: 'male', label: academicsT.enrollments.genderMale },
                    { value: 'other', label: academicsT.enrollments.genderOther },
                    { value: 'prefer_not_to_say', label: academicsT.enrollments.genderPreferNot },
                  ]}
                />
                <SelectInput
                  id="p4-adm-class"
                  label={academicsT.enrollments.targetClass}
                  value={targetClassId}
                  onChange={(e) => setTargetClassId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.unassigned },
                    ...classes.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
                <TextInput
                  id="p4-adm-prev"
                  label={academicsT.enrollments.previousSchool}
                  value={previousSchool}
                  onChange={(e) => setPreviousSchool(e.target.value)}
                />
              </div>
              <TextInput
                id="p4-adm-addr"
                label={academicsT.enrollments.address}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <Button type="submit" disabled={submitting}>
                {submitting ? academicsT.common.saving : academicsT.enrollments.submitAdmission}
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard>
            <form onSubmit={handleEnrollStudent} className="space-y-4">
              <h3 className="text-base font-bold text-[var(--color-text)]">
                {academicsT.enrollments.enrollStudentTitle}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectInput
                  id="p4-enr-student"
                  label={academicsT.enrollments.studentSelectLabel}
                  value={enrollStudentId}
                  onChange={(e) => setEnrollStudentId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.enrollments.studentSelectLabel },
                    ...students.map((st) => ({
                      value: st.user_id,
                      label: st.profile?.full_name || st.profile?.email || st.user_id,
                    })),
                  ]}
                />
                <TextInput
                  id="p4-enr-id"
                  label={academicsT.enrollments.studentIdLabel}
                  placeholder={academicsT.enrollments.studentIdPlaceholder}
                  value={studentIdNumber}
                  onChange={(e) => setStudentIdNumber(e.target.value)}
                  required
                />
                <SelectInput
                  id="p4-enr-class"
                  label={academicsT.common.selectClass}
                  value={enrollClassId}
                  onChange={(e) => {
                    setEnrollClassId(e.target.value);
                    setEnrollSectionId('');
                  }}
                  options={[
                    { value: '', label: academicsT.common.selectClass },
                    ...classes.map((c) => ({ value: c.id, label: c.name })),
                  ]}
                />
                <SelectInput
                  id="p4-enr-section"
                  label={academicsT.common.selectSection}
                  value={enrollSectionId}
                  onChange={(e) => setEnrollSectionId(e.target.value)}
                  options={[
                    { value: '', label: academicsT.common.unassigned },
                    ...sections
                      .filter((s) => s.class_id === enrollClassId)
                      .map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <TextInput
                  id="p4-enr-roll"
                  label={academicsT.enrollments.rollNumberLabel}
                  type="number"
                  min={1}
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                />
                <TextInput
                  id="p4-enr-date"
                  label={academicsT.enrollments.enrollmentDateLabel}
                  type="date"
                  value={enrollmentDate}
                  onChange={(e) => setEnrollmentDate(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={submitting || classes.length === 0}>
                {submitting ? academicsT.common.saving : academicsT.enrollments.enrollButton}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      ) : null}

      {promoteTarget ? (
        <SurfaceCard>
          <form onSubmit={handleConfirmPromote} className="space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {academicsT.enrollments.promoteModalTitle} ({promoteTarget.student_id_number})
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SelectInput
                id="p4-prom-session"
                label={academicsT.enrollments.targetSessionLabel}
                value={promoteSessionId}
                onChange={(e) => setPromoteSessionId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...sessions.map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
              <SelectInput
                id="p4-prom-class"
                label={academicsT.enrollments.targetClass}
                value={promoteClassId}
                onChange={(e) => {
                  setPromoteClassId(e.target.value);
                  setPromoteSectionId('');
                }}
                options={[
                  { value: '', label: academicsT.common.selectClass },
                  ...classes.map((c) => ({ value: c.id, label: c.name })),
                ]}
              />
              <SelectInput
                id="p4-prom-section"
                label={academicsT.common.selectSection}
                value={promoteSectionId}
                onChange={(e) => setPromoteSectionId(e.target.value)}
                options={[
                  { value: '', label: academicsT.common.unassigned },
                  ...sections
                    .filter((s) => s.class_id === promoteClassId)
                    .map((s) => ({ value: s.id, label: s.name })),
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={submitting || !promoteClassId}>
                {academicsT.enrollments.confirmPromote}
              </Button>
              <Button type="button" variant="outline" onClick={() => setPromoteTarget(null)}>
                {academicsT.common.cancel}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      {transferTarget ? (
        <SurfaceCard>
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              {academicsT.enrollments.transferModalTitle} ({transferTarget.student_id_number})
            </h3>
            <SelectInput
              id="p4-trf-section"
              label={academicsT.common.selectSection}
              value={transferSectionId}
              onChange={(e) => setTransferSectionId(e.target.value)}
              options={[
                { value: '', label: academicsT.common.selectSection },
                ...sections
                  .filter((s) => s.class_id === transferTarget.class_id)
                  .map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={submitting || !transferSectionId}>
                {academicsT.enrollments.confirmTransfer}
              </Button>
              <Button type="button" variant="outline" onClick={() => setTransferTarget(null)}>
                {academicsT.common.cancel}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      ) : null}

      {canManage ? (
        <SurfaceCard className="space-y-4">
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {academicsT.enrollments.admissionsHeading}
          </h3>
          {admissions.length === 0 ? (
            <p className="py-4 text-sm text-[var(--color-text-muted)]">
              {academicsT.enrollments.noAdmissions}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                    <th className="py-2 pr-4">{academicsT.enrollments.applicantName}</th>
                    <th className="py-2 pr-4">{academicsT.enrollments.guardianName}</th>
                    <th className="py-2 pr-4">{academicsT.enrollments.targetClass}</th>
                    <th className="py-2">{academicsT.common.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {admissions.map((adm) => (
                    <tr key={adm.id}>
                      <td className="py-2.5 pr-4 font-medium text-[var(--color-text)]">
                        {adm.applicant_name}
                      </td>
                      <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                        {adm.guardian_name} · {adm.guardian_phone}
                      </td>
                      <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                        {adm.target_class_id ? classById.get(adm.target_class_id) ?? '—' : '—'}
                      </td>
                      <td className="py-2.5">
                        <select
                          aria-label={academicsT.common.status}
                          value={adm.status}
                          disabled={submitting}
                          onChange={(e) =>
                            void handleAdmissionStatusChange(adm.id, e.target.value as AdmissionStatus)
                          }
                          className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text)] cursor-pointer"
                        >
                          {ADMISSION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {academicsT.admissionStatuses[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      ) : null}

      <SurfaceCard className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {academicsT.enrollments.enrollmentsHeading}
          </h3>
          <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-3">
            <TextInput
              id="p4-roster-search"
              label={academicsT.enrollments.idColumn}
              placeholder={academicsT.enrollments.rosterSearchPlaceholder}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <SelectInput
              id="p4-roster-class"
              label={academicsT.common.selectClass}
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: academicsT.common.allSections },
                ...classes.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <SelectInput
              id="p4-roster-status"
              label={academicsT.enrollments.filterStatusLabel}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as EnrollmentStatus | 'all');
                setPage(1);
              }}
              options={[
                { value: 'all', label: academicsT.enrollments.allStatuses },
                { value: 'active', label: academicsT.enrollmentStatuses.active },
                { value: 'promoted', label: academicsT.enrollmentStatuses.promoted },
                { value: 'transferred', label: academicsT.enrollmentStatuses.transferred },
                { value: 'withdrawn', label: academicsT.enrollmentStatuses.withdrawn },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {academicsT.common.loading}
          </p>
        ) : enrollments.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {academicsT.enrollments.noEnrollments}
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                    <th className="py-2 pr-4">{academicsT.enrollments.idColumn}</th>
                    <th className="py-2 pr-4">{academicsT.enrollments.rollColumn}</th>
                    <th className="py-2 pr-4">{academicsT.enrollments.studentColumn}</th>
                    <th className="py-2 pr-4">{academicsT.common.selectClass}</th>
                    <th className="py-2 pr-4">{academicsT.common.status}</th>
                    {canManage ? <th className="py-2 text-right">{academicsT.common.actions}</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {enrollments.map((enr) => (
                    <tr key={enr.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-[var(--color-text)]">
                        {enr.student_id_number}
                      </td>
                      <td className="py-2.5 pr-4 tabular-nums-strict text-[var(--color-text-secondary)]">
                        {enr.roll_number ?? '—'}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[var(--color-text)]">
                        {enr.student?.full_name || enr.student?.email || enr.student_user_id}
                      </td>
                      <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                        {classById.get(enr.class_id) ?? '—'}
                        {enr.section_id ? ` · ${sectionById.get(enr.section_id) ?? ''}` : ''}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                          {academicsT.enrollmentStatuses[enr.status]}
                        </span>
                      </td>
                      {canManage ? (
                        <td className="py-2.5 text-right">
                          {enr.status === 'active' ? (
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setPromoteTarget(enr);
                                  setPromoteSessionId('');
                                  setPromoteClassId('');
                                  setPromoteSectionId('');
                                }}
                              >
                                {academicsT.enrollments.promoteAction}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setTransferTarget(enr);
                                  setTransferSectionId(enr.section_id ?? '');
                                }}
                              >
                                {academicsT.enrollments.transferAction}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => void handleWithdraw(enr.id)}
                                disabled={submitting}
                              >
                                {academicsT.enrollments.withdrawAction}
                              </Button>
                            </div>
                          ) : null}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              totalCount={totalCount}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </SurfaceCard>
    </div>
  );
}
