// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Filter, Printer } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { AccessibleBarChart, MetricStatCard } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getAcademicsTranslations } from '../../locales/academics';
import { getPlatformTranslations } from '../../locales/platform';
import {
  fetchAttendanceRecords,
  fetchAttendanceSummary,
  type AcademicClassDetailRecord,
} from '../../services/academics';
import type {
  AttendanceRecord,
  AttendanceSummary,
  DistributionBucket,
  SubjectRecord,
} from '../../types';
import { escapeCsvCell, summarizeAttendance } from '../../utils/academics';
import { formatDualDate, getTodayIsoDate } from '../../utils/nepalDate';

/**
 * Props contract for AcademicReportsPanel.
 */
interface AcademicReportsPanelProps {
  institutionId: string | null;
  isConfigured: boolean;
  classes: readonly AcademicClassDetailRecord[];
  subjects: readonly SubjectRecord[];
}

/**
 * Default values for summary.
 */
const EMPTY_SUMMARY: AttendanceSummary = {
  total: 0,
  present: 0,
  absent: 0,
  late: 0,
  excused: 0,
  rate_percent: 0,
};

/**
 * Displays filtered attendance reports, flat status distribution charts, and safe CSV export.
 */
export function AcademicReportsPanel({
  institutionId,
  isConfigured,
  classes,
  subjects,
}: AcademicReportsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const academicsT = getAcademicsTranslations(language);
  const platformT = getPlatformTranslations(language);

  const today = getTodayIsoDate();
  const monthStart = `${today.slice(0, 7)}-01`;

  // Component state for class id, from date, to date.
  const [classId, setClassId] = useState('');
  const [fromDate, setFromDate] = useState(monthStart);
  const [toDate, setToDate] = useState(today);

  // Component state for summary, records, loading, error.
  const [summary, setSummary] = useState<AttendanceSummary>(EMPTY_SUMMARY);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Memoize class by id across renders.
  const classById = useMemo(() => new Map(classes.map((c) => [c.id, c.name])), [classes]);
  // Memoize subject by id across renders.
  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, `${s.code} — ${s.name}`])),
    [subjects]
  );

  // Memoized callback for load report.
  const loadReport = useCallback(async () => {
    if (!institutionId || !isConfigured) {
      setSummary(EMPTY_SUMMARY);
      setRecords([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [rows, rpcSummary] = await Promise.all([
        fetchAttendanceRecords({
          institutionId,
          classId: classId || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        }),
        fetchAttendanceSummary({
          institutionId,
          classId: classId || null,
          fromDate: fromDate || null,
          toDate: toDate || null,
        }).catch(() => null),
      ]);
      setRecords(rows);
      setSummary(rpcSummary ?? summarizeAttendance(rows));
    } catch {
      setError(academicsT.common.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [institutionId, isConfigured, classId, fromDate, toDate, academicsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const chartBuckets: DistributionBucket[] = [
    { label: academicsT.attendanceStatuses.present, count: summary.present },
    { label: academicsT.attendanceStatuses.late, count: summary.late },
    { label: academicsT.attendanceStatuses.excused, count: summary.excused },
    { label: academicsT.attendanceStatuses.absent, count: summary.absent },
  ];

  // Handles export csv event.
  const handleExportCsv = () => {
    const header = [
      'AD Date',
      'BS Date',
      'Class',
      'Subject',
      'Student User ID',
      'Status',
      'Remarks',
    ]
      .map(escapeCsvCell)
      .join(',');

    const lines = records.map((row) =>
      [
        row.attendance_date,
        row.bs_date_label ?? '',
        classById.get(row.class_id) ?? row.class_id,
        row.subject_id ? subjectById.get(row.subject_id) ?? row.subject_id : 'Daily',
        row.student_user_id,
        row.status,
        row.remarks ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', academicsT.reports.csvFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handles print pdf event.
  const handlePrintPdf = () => {
    const previousTitle = document.title;
    document.title = `Attendance-Report-${fromDate}-to-${toDate}`;
    window.print();
    setTimeout(() => {
      document.title = previousTitle;
    }, 500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text)]">{academicsT.reports.title}</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{academicsT.reports.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handlePrintPdf}
          >
            <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            {platformT.print.printPdf}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={records.length === 0}
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4 mr-1.5" aria-hidden="true" />
            {academicsT.common.exportCsv}
          </Button>
        </div>
      </div>

      {error ? <AlertBanner tone="error">{error}</AlertBanner> : null}

      <SurfaceCard className="print:hidden">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <SelectInput
            id="p4-rep-class"
            label={academicsT.common.selectClass}
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            options={[
              { value: '', label: academicsT.common.allSections },
              ...classes.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <TextInput
            id="p4-rep-from"
            label={academicsT.reports.dateFromLabel}
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <TextInput
            id="p4-rep-to"
            label={academicsT.reports.dateToLabel}
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <Button type="button" variant="outline" onClick={() => void loadReport()} disabled={loading}>
            <Filter className="h-4 w-4 mr-1.5" aria-hidden="true" />
            {academicsT.reports.applyFilter}
          </Button>
        </div>
      </SurfaceCard>

      <div className="report-printable space-y-6 rounded-[var(--radius-lg)] print:p-5">
        <div className="hidden print:block border-b-2 border-[var(--color-border-strong)] pb-3">
          <h3 className="font-display text-lg font-bold text-[var(--color-text)]">
            {platformT.print.attendanceReportHeading}
          </h3>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {formatDualDate(fromDate, language)} — {formatDualDate(toDate, language)} · {platformT.print.generatedOn}: {formatDualDate(today, language)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricStatCard
            label={academicsT.attendance.summaryTotal}
            value={isConfigured ? String(summary.total) : '—'}
          />
          <MetricStatCard
            label={academicsT.attendance.summaryPresent}
            value={isConfigured ? String(summary.present) : '—'}
          />
          <MetricStatCard
            label={academicsT.attendance.summaryAbsent}
            value={isConfigured ? String(summary.absent) : '—'}
          />
          <MetricStatCard
            label={academicsT.reports.rateLabel}
            value={isConfigured ? `${summary.rate_percent}%` : '—'}
          />
        </div>

        <div className="print:hidden">
          <AccessibleBarChart
            title={academicsT.reports.distributionTitle}
            altText={academicsT.reports.distributionSubtitle}
            buckets={isConfigured ? chartBuckets : []}
          />
        </div>

        <SurfaceCard className="space-y-4">
          <h3 className="text-base font-bold text-[var(--color-text)]">
            {academicsT.reports.studentBreakdownTitle}
          </h3>
        {loading ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {academicsT.common.loading}
          </p>
        ) : records.length === 0 ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {academicsT.reports.noData}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <th className="py-2 pr-4">{academicsT.common.date}</th>
                  <th className="py-2 pr-4">{academicsT.common.selectClass}</th>
                  <th className="py-2 pr-4">{academicsT.common.selectSubject}</th>
                  <th className="py-2 pr-4">{academicsT.common.status}</th>
                  <th className="py-2">{academicsT.common.notes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {records.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 whitespace-nowrap text-[var(--color-text)]">
                      {formatDualDate(row.attendance_date, language)}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                      {classById.get(row.class_id) ?? '—'}
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--color-text-secondary)]">
                      {row.subject_id
                        ? subjectById.get(row.subject_id) ?? '—'
                        : academicsT.attendance.modeDaily}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                        {academicsT.attendanceStatuses[row.status]}
                      </span>
                    </td>
                    <td className="py-2.5 text-[var(--color-text-muted)]">{row.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </SurfaceCard>
      </div>
    </div>
  );
}
