// Module imports and dependencies.
import { useEffect, useState } from 'react';
import { BookOpen, Calendar, ClipboardList, GraduationCap } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useActiveInstitution } from '../../hooks/useActiveInstitution';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { getWorkspaceTranslations } from '../../locales/workspace';
import {
  fetchDashboardRoleHighlights,
  type DashboardRoleHighlights,
} from '../../services/dashboard';
import { QuickActionLinks } from './QuickActionLinks';

/**
 * Student dashboard summarizing enrolled class, subjects, live attendance, exams, results, and notices.
 */
export function StudentDashboard() {
  // Shared hooks for language, auth, active institution.
  const { language } = useLanguage();
  const { configured, memberships, status, profile } = useAuth();
  const { activeInstitutionId } = useActiveInstitution();
  const workspaceT = getWorkspaceTranslations(language);

  const studentMemberships = memberships.filter((m) => m.role_key === 'student' && m.status === 'active');
  const enrolledClasses = studentMemberships
    .map((m) => [m.class_name, m.section_name].filter(Boolean).join(' '))
    .filter(Boolean);
  const subjects = Array.from(new Set(studentMemberships.flatMap((m) => m.subjects)));
  const isLive = configured && status === 'authenticated' && Boolean(profile);

  const [highlights, setHighlights] = useState<DashboardRoleHighlights | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLive || !profile) {
      setHighlights(null);
      return;
    }
    let active = true;
    setLoading(true);
    fetchDashboardRoleHighlights({
      institutionId: activeInstitutionId,
      studentUserIds: [profile.id],
    })
      .then((res) => {
        if (active) setHighlights(res);
      })
      .catch(() => {
        if (active) setHighlights(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLive, profile, activeInstitutionId]);

  const attendanceValue =
    highlights?.attendanceRatePercent !== null && highlights?.attendanceRatePercent !== undefined
      ? `${highlights.attendanceRatePercent}%`
      : '—';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={workspaceT.dashboards.metrics.enrolledClasses}
          value={isLive ? enrolledClasses.length : '—'}
          icon={GraduationCap}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.assignedSubjects}
          value={isLive ? subjects.length : '—'}
          icon={BookOpen}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.attendanceRate}
          value={attendanceValue}
          hint={
            highlights && highlights.attendanceTotal > 0
              ? `${highlights.attendanceTotal} ${language === 'ne' ? 'अभिलेख' : 'records'}`
              : workspaceT.common.liveRecordsLabel
          }
          icon={Calendar}
        />
        <MetricStatCard
          label={workspaceT.dashboards.metrics.upcomingExams}
          value={isLive && highlights ? String(highlights.upcomingExams.length) : '—'}
          hint={loading ? (language === 'ne' ? 'लोड हुँदैछ...' : 'Loading...') : workspaceT.common.liveRecordsLabel}
          icon={ClipboardList}
        />
      </div>

      <QuickActionLinks
        title={workspaceT.dashboards.quickActionsTitle}
        items={[
          { label: language === 'ne' ? 'परीक्षा र नतिजा' : 'Exams & Results', to: '/dashboard/exams' },
          { label: language === 'ne' ? 'आर्थिक तथा शुल्क' : 'Finance & Fees', to: '/dashboard/finance' },
          { label: language === 'ne' ? 'सञ्चार र सूचना' : 'Communication', to: '/dashboard/communication' },
          { label: language === 'ne' ? 'सिकाइ प्रणाली' : 'Learning (LMS)', to: '/dashboard/lms' },
          { label: language === 'ne' ? 'शैक्षिक व्यवस्थापन' : 'Academics', to: '/dashboard/academics' },
          { label: workspaceT.dashboards.actions.openProfile, to: '/dashboard/profile' },
          { label: workspaceT.dashboards.actions.openSettings, to: '/dashboard/settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.assignments}
          </h3>
          {highlights && highlights.assignmentsDue.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.assignmentsDue.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)] truncate">{item.title}</span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {item.due_at ? item.due_at.slice(0, 10) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noAssignments}
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.results}
          </h3>
          {highlights && highlights.publishedResults.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.publishedResults.map((res) => (
                <li key={res.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)]">
                    {res.overall_grade ? `${res.overall_grade} · ` : ''}
                    {res.percentage}%
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    {res.gpa !== null ? `GPA ${res.gpa}` : res.result_status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noResults}
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.examOverview}
          </h3>
          {highlights && highlights.upcomingExams.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.upcomingExams.map((exam) => (
                <li key={exam.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)] truncate">{exam.name}</span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {exam.start_date ?? exam.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noExams}
            </p>
          )}
        </SurfaceCard>
        <SurfaceCard className="space-y-2">
          <h3 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
            {workspaceT.dashboards.sections.notices}
          </h3>
          {highlights && highlights.recentNotices.length > 0 ? (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {highlights.recentNotices.map((notice) => (
                <li key={notice.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="font-medium text-[var(--color-text)] truncate">{notice.title}</span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {notice.published_at ? notice.published_at.slice(0, 10) : notice.priority}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              {workspaceT.dashboards.emptyStates.noNotices}
            </p>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
