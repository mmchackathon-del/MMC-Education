// Module imports and dependencies.
import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, History, Lock, Play, Printer, Send } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getExamsTranslations } from '../../locales/exams';
import { getPlatformTranslations } from '../../locales/platform';
import type { AcademicClassDetailRecord } from '../../services/academics';
import {
  approveExamResultsRpc,
  fetchExamAuditLogs,
  fetchExamResultsPage,
  processExamResultsRpc,
  publishExamResultsRpc,
  updateExamResultRemarks,
} from '../../services/exams';
import type {
  ExamAuditLogRecord,
  ExaminationRecord,
  ExamResultRecord,
  ResultStatus,
} from '../../types';
import { escapeExamCsvCell, sanitizeExportFilename } from '../../utils/exams';

/**
 * Module constant for page size.
 */
const PAGE_SIZE = 15;

/**
 * Props contract for ResultsApprovalPanel.
 */
interface ResultsApprovalPanelProps {
  canManage: boolean;
  canApprove: boolean;
  isConfigured: boolean;
  selectedExam: ExaminationRecord | null;
  classes: readonly AcademicClassDetailRecord[];
  onRefresh: () => Promise<void>;
}

/**
 * Orchestrates result processing, approval, one-time publication, remarks, CSV export, and audit review.
 */
export function ResultsApprovalPanel({
  canManage,
  canApprove,
  isConfigured,
  selectedExam,
  classes,
  onRefresh,
}: ResultsApprovalPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const examsT = getExamsTranslations(language);
  const platformT = getPlatformTranslations(language);

  // Component state for results, total count, page, class filter, status filter, and 6 more.
  const [results, setResults] = useState<ExamResultRecord[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<ResultStatus | ''>('');
  const [auditLogs, setAuditLogs] = useState<ExamAuditLogRecord[]>([]);
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [teacherRemark, setTeacherRemark] = useState('');
  const [principalRemark, setPrincipalRemark] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  // Memoized callback for load results.
  const loadResults = useCallback(async () => {
    if (!isConfigured || !selectedExam) {
      setResults([]);
      setTotalCount(0);
      setAuditLogs([]);
      return;
    }
    try {
      const [pageRes, logs] = await Promise.all([
        fetchExamResultsPage({
          examinationId: selectedExam.id,
          classId: classFilter || undefined,
          status: statusFilter || undefined,
          page,
          pageSize: PAGE_SIZE,
        }),
        canApprove ? fetchExamAuditLogs(selectedExam.id, 20).catch(() => []) : Promise.resolve([]),
      ]);
      setResults(pageRes.items);
      setTotalCount(pageRes.totalCount);
      setAuditLogs(logs);
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    }
  }, [isConfigured, selectedExam, classFilter, statusFilter, page, canApprove, examsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const runAction = async (kind: 'process' | 'approve' | 'publish') => {
    if (!selectedExam || !isConfigured) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (kind === 'process') {
        const res = await processExamResultsRpc(selectedExam.id);
        setFeedback({
          tone: 'success',
          message: `${examsT.results.processedMessage} (${res.processed} / ${res.skipped} cached)`,
        });
      } else if (kind === 'approve') {
        await approveExamResultsRpc(selectedExam.id);
        setFeedback({ tone: 'success', message: examsT.results.approvedMessage });
      } else {
        await publishExamResultsRpc(selectedExam.id);
        setFeedback({ tone: 'success', message: examsT.results.publishedMessage });
      }
      await onRefresh();
      await loadResults();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  // Handles save remarks event asynchronously.
  const handleSaveRemarks = async (resultId: string) => {
    if (!isConfigured || !canManage) return;
    setBusy(true);
    setFeedback(null);
    try {
      await updateExamResultRemarks({
        resultId,
        teacherRemarks: teacherRemark,
        principalRemarks: principalRemark,
      });
      setEditingResultId(null);
      setFeedback({ tone: 'success', message: examsT.results.remarksSaved });
      await loadResults();
    } catch {
      setFeedback({ tone: 'error', message: examsT.common.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  // Handles export csv event.
  const handleExportCsv = () => {
    if (!selectedExam || results.length === 0) return;
    const headers = ['Rank', 'Student', 'Obtained', 'Full', 'Percentage', 'Grade', 'GPA', 'Status'];
    const csvRows = [
      headers.map(escapeExamCsvCell).join(','),
      ...results.map((r) =>
        [
          r.class_rank ?? '',
          r.student?.full_name || r.student?.email || r.student_user_id,
          r.total_obtained_marks,
          r.total_full_marks,
          r.percentage,
          r.overall_grade ?? '',
          r.gpa ?? '',
          r.result_status,
        ]
          .map(escapeExamCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeExportFilename(selectedExam.name)}_results.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const isPublished = selectedExam?.status === 'published';
  const isApproved = selectedExam?.status === 'approved';

  // Handles print results event.
  const handlePrintResults = () => {
    if (!selectedExam) return;
    const prevTitle = document.title;
    document.title = `${sanitizeExportFilename(selectedExam.name)}_Results`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <div className="space-y-6">
      <SurfaceCard className="report-printable space-y-4">
        <div className="hidden print:block border-b-2 border-[var(--color-border-strong)] pb-3">
          <h3 className="font-display text-lg font-bold text-[var(--color-text)]">
            {platformT.print.examResultsHeading}
          </h3>
          {selectedExam ? (
            <p className="text-xs text-[var(--color-text-secondary)]">
              {selectedExam.name}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4 print:hidden">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text)]">{examsT.results.title}</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">{examsT.results.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {results.length > 0 ? (
              <>
                <Button type="button" size="sm" variant="outline" onClick={handlePrintResults}>
                  <Printer className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {platformT.print.printPdf}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={handleExportCsv}>
                  <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {examsT.common.exportCsv}
                </Button>
              </>
            ) : null}
            {canManage && isConfigured && selectedExam && !isPublished ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void runAction('process')}
              >
                <Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {examsT.results.processButton}
              </Button>
            ) : null}
            {canApprove && isConfigured && selectedExam && !isApproved && !isPublished ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || results.length === 0}
                onClick={() => void runAction('approve')}
              >
                <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {examsT.results.approveButton}
              </Button>
            ) : null}
            {canApprove && isConfigured && selectedExam && isApproved && !isPublished ? (
              <Button
                type="button"
                size="sm"
                disabled={busy}
                onClick={() => void runAction('publish')}
              >
                <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {examsT.results.publishButton}
              </Button>
            ) : null}
          </div>
        </div>

        {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}
        {isPublished ? (
          <AlertBanner tone="success">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              {examsT.results.alreadyPublishedNotice}
            </span>
          </AlertBanner>
        ) : null}

        {selectedExam ? (
          <div className="grid w-full grid-cols-1 gap-3 sm:max-w-lg sm:grid-cols-2">
            <SelectInput
              id="p6-res-class-filter"
              label={examsT.results.filterClassLabel}
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: examsT.common.all },
                ...classes.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <SelectInput
              id="p6-res-status-filter"
              label={examsT.results.filterStatusLabel}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ResultStatus | '');
                setPage(1);
              }}
              options={[
                { value: '', label: examsT.common.all },
                { value: 'pass', label: examsT.resultStatuses.pass },
                { value: 'fail', label: examsT.resultStatuses.fail },
                { value: 'absent', label: examsT.resultStatuses.absent },
              ]}
            />
          </div>
        ) : null}

        {!selectedExam ? (
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {examsT.common.selectExamPrompt}
          </p>
        ) : results.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {examsT.results.noResults}
          </p>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-text-muted)]">
                    {selectedExam.enable_ranking ? (
                      <th className="py-2.5 pr-3 font-semibold">{examsT.results.rankHeader}</th>
                    ) : null}
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.studentHeader}</th>
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.obtainedHeader}</th>
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.percentageHeader}</th>
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.gradeHeader}</th>
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.gpaHeader}</th>
                    <th className="py-2.5 pr-3 font-semibold">{examsT.results.statusHeader}</th>
                    {canManage ? <th className="py-2.5 font-semibold" /> : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {results.map((r) => (
                    <tr key={r.id}>
                      {selectedExam.enable_ranking ? (
                        <td className="py-3 pr-3 font-semibold tabular-nums-strict text-[var(--color-text)]">
                          {r.class_rank ?? '—'}
                        </td>
                      ) : null}
                      <td className="py-3 pr-3 font-medium text-[var(--color-text)]">
                        {r.student?.full_name || r.student?.email || r.student_user_id}
                      </td>
                      <td className="py-3 pr-3 tabular-nums-strict text-[var(--color-text)]">
                        {r.total_obtained_marks} / {r.total_full_marks}
                      </td>
                      <td className="py-3 pr-3 tabular-nums-strict text-[var(--color-text)]">
                        {r.percentage}%
                      </td>
                      <td className="py-3 pr-3 font-semibold text-[var(--color-primary)]">
                        {r.overall_grade ?? '—'}
                      </td>
                      <td className="py-3 pr-3 tabular-nums-strict text-[var(--color-text)]">
                        {r.gpa !== null ? r.gpa.toFixed(2) : '—'}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={[
                            'rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-medium',
                            r.result_status === 'pass'
                              ? 'border-[var(--color-success)] text-[var(--color-success)]'
                              : 'border-[var(--color-error)] text-[var(--color-error)]',
                          ].join(' ')}
                        >
                          {examsT.resultStatuses[r.result_status]}
                        </span>
                      </td>
                      {canManage ? (
                        <td className="py-3 text-right">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingResultId(r.id);
                              setTeacherRemark(r.teacher_remarks ?? '');
                              setPrincipalRemark(r.principal_remarks ?? '');
                            }}
                          >
                            {examsT.marks.remarksHeader}
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {editingResultId ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextInput
                    id="p6-remark-teacher"
                    label={examsT.results.teacherRemarksLabel}
                    value={teacherRemark}
                    onChange={(e) => setTeacherRemark(e.target.value)}
                  />
                  <TextInput
                    id="p6-remark-principal"
                    label={examsT.results.principalRemarksLabel}
                    value={principalRemark}
                    onChange={(e) => setPrincipalRemark(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingResultId(null)}
                  >
                    {examsT.common.cancel}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleSaveRemarks(editingResultId)}
                  >
                    {examsT.results.saveRemarksButton}
                  </Button>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-secondary)]">
              <span>
                {examsT.common.pageLabel} {page} / {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {examsT.common.previousPage}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {examsT.common.nextPage}
                </Button>
              </div>
            </div>
          </div>
        )}
      </SurfaceCard>

      {canApprove ? (
        <SurfaceCard className="space-y-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
            <History className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{examsT.results.auditTitle}</span>
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{examsT.results.noAuditLogs}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--color-border)] uppercase text-[var(--color-text-muted)]">
                    <th className="py-2 pr-3 font-semibold">{examsT.results.auditActionHeader}</th>
                    <th className="py-2 pr-3 font-semibold">{examsT.results.auditEntityHeader}</th>
                    <th className="py-2 font-semibold">{examsT.results.auditTimeHeader}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-mono text-[var(--color-text)]">{log.action}</td>
                      <td className="py-2 pr-3 text-[var(--color-text-secondary)]">{log.entity_type}</td>
                      <td className="py-2 tabular-nums-strict text-[var(--color-text-muted)]">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      ) : null}
    </div>
  );
}
