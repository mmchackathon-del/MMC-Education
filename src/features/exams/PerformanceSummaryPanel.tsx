// Module imports and dependencies.
import { useEffect, useMemo, useState } from 'react';
import { Award, BarChart3, CheckCircle2, Users } from 'lucide-react';
import { SurfaceCard } from '../../components';
import { MetricStatCard } from '../../components/dashboard';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import { fetchExamResultsPage } from '../../services/exams';
import type { ExaminationRecord, ExamResultRecord } from '../../types';
import { summarizeExamPerformance } from '../../utils/exams';

/**
 * Props contract for PerformanceSummaryPanel.
 */
interface PerformanceSummaryPanelProps {
  isConfigured: boolean;
  selectedExam: ExaminationRecord | null;
}

/**
 * Displays accessible pass/fail summaries, score ranges, average GPA, and grade distribution.
 */
export function PerformanceSummaryPanel({
  isConfigured,
  selectedExam,
}: PerformanceSummaryPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);
  // Component state for results.
  const [results, setResults] = useState<ExamResultRecord[]>([]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!isConfigured || !selectedExam) {
      setResults([]);
      return;
    }
    let active = true;
    fetchExamResultsPage({ examinationId: selectedExam.id, page: 1, pageSize: 100 })
      .then((res) => {
        if (active) setResults(res.items);
      })
      .catch(() => {
        if (active) setResults([]);
      });
    return () => {
      active = false;
    };
  }, [isConfigured, selectedExam]);

  // Memoize summary across renders.
  const summary = useMemo(
    () =>
      summarizeExamPerformance(
        results.map((r) => ({
          percentage: r.percentage,
          gpa: r.gpa,
          overallGrade: r.overall_grade,
          status: r.result_status,
        }))
      ),
    [results]
  );

  const maxBucket = Math.max(1, ...summary.gradeDistribution.map((b) => b.count));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStatCard
          label={examsT.performance.totalStudents}
          value={results.length > 0 ? summary.studentCount : '—'}
          icon={Users}
        />
        <MetricStatCard
          label={examsT.performance.passRate}
          value={results.length > 0 ? `${summary.passRate}%` : '—'}
          hint={
            results.length > 0
              ? `${examsT.performance.passCount}: ${summary.passCount} · ${examsT.performance.failCount}: ${summary.failCount + summary.absentCount}`
              : undefined
          }
          icon={CheckCircle2}
        />
        <MetricStatCard
          label={examsT.performance.averagePct}
          value={results.length > 0 ? `${summary.averagePercentage}%` : '—'}
          hint={
            results.length > 0
              ? `${examsT.performance.highestPct}: ${summary.highestPercentage}% · ${examsT.performance.lowestPct}: ${summary.lowestPercentage}%`
              : undefined
          }
          icon={BarChart3}
        />
        <MetricStatCard
          label={examsT.performance.averageGpa}
          value={summary.averageGpa !== null ? summary.averageGpa.toFixed(2) : '—'}
          icon={Award}
        />
      </div>

      <SurfaceCard className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {examsT.performance.gradeDistributionTitle}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">{examsT.performance.subtitle}</p>
        </div>

        {summary.gradeDistribution.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {examsT.performance.noPerformanceData}
          </p>
        ) : (
          <div className="space-y-3" role="list" aria-label={examsT.performance.gradeDistributionTitle}>
            {summary.gradeDistribution.map((bucket) => {
              const widthPct = Math.round((bucket.count / maxBucket) * 100);
              return (
                <div key={bucket.label} role="listitem" className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[var(--color-text)]">{bucket.label}</span>
                    <span className="tabular-nums-strict text-[var(--color-text-secondary)]">
                      {bucket.count} {examsT.performance.studentsUnit}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)]">
                    <div
                      className="h-full bg-[var(--color-primary)] transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
