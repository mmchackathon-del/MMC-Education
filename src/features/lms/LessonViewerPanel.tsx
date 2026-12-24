// Module imports and dependencies.
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  PlayCircle,
  Upload,
} from 'lucide-react';
import {
  AlertBanner,
  Button,
  SelectInput,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getLmsTranslations } from '../../locales/lms';
import {
  addLmsResource,
  createLmsChapter,
  createLmsLesson,
  createLmsModule,
  createSignedStorageDownloadUrl,
  fetchLessonDetail,
  upsertLessonProgress,
} from '../../services/lms';
import type {
  LessonContentType,
  LmsChapterRecord,
  LmsCourseProgressSummary,
  LmsCourseRecord,
  LmsLessonProgressRecord,
  LmsLessonRecord,
  LmsModuleRecord,
  LmsResourceRecord,
  LmsResourceType,
} from '../../types';
import {
  formatFileSize,
  isSafeResourceUrl,
  resolveSafeVideoEmbedUrl,
} from '../../utils/lms';

/**
 * Module constant for content types.
 */
const CONTENT_TYPES: readonly LessonContentType[] = [
  'text',
  'video',
  'pdf',
  'image',
  'presentation',
  'resource',
  'embed',
];

/**
 * Module constant for resource types.
 */
const RESOURCE_TYPES: readonly LmsResourceType[] = [
  'pdf',
  'image',
  'presentation',
  'document',
  'external_link',
  'video_embed',
];

/**
 * Interface defining LessonViewerPanelProps.
 */
interface LessonViewerPanelProps {
  course: LmsCourseRecord;
  currentUserId: string | null;
  canManage: boolean;
  isConfigured: boolean;
  modules: readonly LmsModuleRecord[];
  chapters: readonly LmsChapterRecord[];
  lessons: readonly LmsLessonRecord[];
  progressRows: readonly LmsLessonProgressRecord[];
  progressSummary: LmsCourseProgressSummary;
  onRefreshOutline: () => Promise<void>;
  onRefreshProgress: () => Promise<void>;
}

/**
 * Provides distraction-free curriculum navigation, lazy-loaded lesson viewer, video player, materials, and builder tools.
 */
export function LessonViewerPanel({
  course,
  currentUserId,
  canManage,
  isConfigured,
  modules,
  chapters,
  lessons,
  progressRows,
  progressSummary,
  onRefreshOutline,
  onRefreshProgress,
}: LessonViewerPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const lmsT = getLmsTranslations(language);

  // Component state for selected lesson id.
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    () => progressSummary.last_lesson_id ?? lessons[0]?.id ?? null
  );
  // Component state for lesson detail, resources, loading lesson.
  const [lessonDetail, setLessonDetail] = useState<LmsLessonRecord | null>(null);
  const [resources, setResources] = useState<LmsResourceRecord[]>([]);
  const [loadingLesson, setLoadingLesson] = useState(false);

  // Builder states
  const [modTitle, setModTitle] = useState('');
  const [chapModuleId, setChapModuleId] = useState('');
  const [chapTitle, setChapTitle] = useState('');
  const [lesChapterId, setLesChapterId] = useState('');
  const [lesTitle, setLesTitle] = useState('');
  const [lesType, setLesType] = useState<LessonContentType>('text');
  const [lesBody, setLesBody] = useState('');
  const [lesVideoUrl, setLesVideoUrl] = useState('');
  const [lesTranscript, setLesTranscript] = useState('');
  const [lesDuration, setLesDuration] = useState('20');
  const [lesPublished, setLesPublished] = useState(true);

  // Resource attachment state
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<LmsResourceType>('pdf');
  const [resFile, setResFile] = useState<File | null>(null);
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [resAltText, setResAltText] = useState('');
  const [resAllowDownload, setResAllowDownload] = useState(true);

  // Component state for submitting, feedback.
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // Memoize completed lesson ids across renders.
  const completedLessonIds = useMemo(
    () => new Set(progressRows.filter((p) => p.is_completed).map((p) => p.lesson_id)),
    [progressRows]
  );

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!selectedLessonId && lessons.length > 0) {
      setSelectedLessonId(progressSummary.last_lesson_id ?? lessons[0].id);
    }
  }, [lessons, progressSummary.last_lesson_id, selectedLessonId]);

  // Memoized callback for load lesson.
  const loadLesson = useCallback(async () => {
    if (!selectedLessonId || !isConfigured) {
      setLessonDetail(null);
      setResources([]);
      return;
    }
    setLoadingLesson(true);
    try {
      const data = await fetchLessonDetail(selectedLessonId);
      setLessonDetail(data.lesson);
      setResources(data.resources);
      if (data.lesson && currentUserId && !canManage) {
        const alreadyCompleted = completedLessonIds.has(data.lesson.id);
        void upsertLessonProgress({
          institution_id: course.institution_id,
          course_id: course.id,
          lesson_id: data.lesson.id,
          student_user_id: currentUserId,
          is_completed: alreadyCompleted,
        }).then(() => onRefreshProgress()).catch(() => undefined);
      }
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setLoadingLesson(false);
    }
  }, [
    selectedLessonId,
    isConfigured,
    currentUserId,
    canManage,
    completedLessonIds,
    course.institution_id,
    course.id,
    onRefreshProgress,
    lmsT.common.errorGeneric,
  ]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadLesson();
  }, [loadLesson]);

  const activeIndex = lessons.findIndex((l) => l.id === selectedLessonId);
  const prevLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const nextLesson = activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;

  const isCurrentCompleted = selectedLessonId ? completedLessonIds.has(selectedLessonId) : false;

  // Async handler for handle toggle complete.
  const handleToggleComplete = async () => {
    if (!selectedLessonId || !currentUserId || !isConfigured) return;
    setSubmitting(true);
    try {
      await upsertLessonProgress({
        institution_id: course.institution_id,
        course_id: course.id,
        lesson_id: selectedLessonId,
        student_user_id: currentUserId,
        is_completed: !isCurrentCompleted,
      });
      await onRefreshProgress();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Async handler for handle add module.
  const handleAddModule = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !isConfigured || modTitle.trim().length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createLmsModule({
        institution_id: course.institution_id,
        course_id: course.id,
        title: modTitle,
        description: null,
        sort_order: modules.length + 1,
      });
      setModTitle('');
      setFeedback({ tone: 'success', message: lmsT.lessons.moduleCreated });
      await onRefreshOutline();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Async handler for handle add chapter.
  const handleAddChapter = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !isConfigured || !chapModuleId || chapTitle.trim().length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createLmsChapter({
        institution_id: course.institution_id,
        course_id: course.id,
        module_id: chapModuleId,
        title: chapTitle,
        sort_order: chapters.filter((c) => c.module_id === chapModuleId).length + 1,
      });
      setChapTitle('');
      setFeedback({ tone: 'success', message: lmsT.lessons.chapterCreated });
      await onRefreshOutline();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Async handler for handle add lesson.
  const handleAddLesson = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !isConfigured || !lesChapterId || lesTitle.trim().length < 2) return;
    const chapter = chapters.find((c) => c.id === lesChapterId);
    if (!chapter) return;

    if (lesVideoUrl.trim() && !resolveSafeVideoEmbedUrl(lesVideoUrl)) {
      setFeedback({ tone: 'error', message: lmsT.lessons.invalidVideoUrl });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await createLmsLesson({
        institution_id: course.institution_id,
        course_id: course.id,
        module_id: chapter.module_id,
        chapter_id: chapter.id,
        title: lesTitle,
        content_type: lesType,
        body_text: lesBody || null,
        video_url: lesVideoUrl || null,
        transcript: lesTranscript || null,
        duration_minutes: lesDuration ? Number.parseInt(lesDuration, 10) || null : null,
        sort_order: lessons.filter((l) => l.chapter_id === chapter.id).length + 1,
        is_published: lesPublished,
      });
      setLesTitle('');
      setLesBody('');
      setLesVideoUrl('');
      setLesTranscript('');
      setFeedback({ tone: 'success', message: lmsT.lessons.lessonCreated });
      await onRefreshOutline();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Async handler for handle attach resource.
  const handleAttachResource = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !isConfigured || !selectedLessonId || resTitle.trim().length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await addLmsResource({
        institution_id: course.institution_id,
        course_id: course.id,
        lesson_id: selectedLessonId,
        title: resTitle,
        resource_type: resType,
        file: resFile,
        external_url: resExternalUrl || null,
        alt_text: resAltText || null,
        allow_download: resAllowDownload,
        uploaded_by: currentUserId,
      });
      setResTitle('');
      setResFile(null);
      setResExternalUrl('');
      setResAltText('');
      setFeedback({ tone: 'success', message: lmsT.lessons.resourceUploaded });
      await loadLesson();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'file_empty') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileEmpty });
      else if (msg === 'file_too_large') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileSize });
      else if (msg === 'file_blocked_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileBlocked });
      else if (msg === 'file_invalid_type') setFeedback({ tone: 'error', message: lmsT.lessons.invalidFileType });
      else if (msg === 'invalid_video_url') setFeedback({ tone: 'error', message: lmsT.lessons.invalidVideoUrl });
      else if (msg === 'invalid_external_url') setFeedback({ tone: 'error', message: lmsT.lessons.invalidExternalUrl });
      else setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Async handler for handle download resource.
  const handleDownloadResource = async (res: LmsResourceRecord) => {
    if (!res.storage_path) return;
    try {
      const url = await createSignedStorageDownloadUrl('lms-materials', res.storage_path);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = res.file_name || res.title;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setFeedback({ tone: 'error', message: lmsT.lessons.downloadUnavailable });
    }
  };

  const safeEmbedUrl = resolveSafeVideoEmbedUrl(lessonDetail?.video_url);

  return (
    <div className="space-y-6">
      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {/* Flat Course Progress Bar */}
      <SurfaceCard className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--color-text)]">
            {lmsT.catalogue.progressLabel}: {progressSummary.completed_lessons} /{' '}
            {progressSummary.total_lessons} {lmsT.catalogue.lessonsCountLabel}
          </span>
          <span className="font-bold tabular-nums-strict text-[var(--color-primary)]">
            {progressSummary.progress_percent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={progressSummary.progress_percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-full rounded-[var(--radius-sm)] bg-[var(--color-surface-muted)] overflow-hidden"
        >
          <div
            className="h-full rounded-[var(--radius-sm)] bg-[var(--color-primary)] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, progressSummary.progress_percent))}%` }}
          />
        </div>
      </SurfaceCard>

      {/* Two-column Learning Reader */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-4 space-y-4">
          <SurfaceCard className="space-y-4">
            <h2 className="text-base font-bold text-[var(--color-text)] border-b border-[var(--color-border)] pb-3">
              {lmsT.lessons.curriculumTitle}
            </h2>
            {modules.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">{lmsT.lessons.noCurriculum}</p>
            ) : (
              <div className="space-y-4">
                {modules.map((mod) => {
                  const modChapters = chapters.filter((c) => c.module_id === mod.id);
                  return (
                    <div key={mod.id} className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                        {mod.title}
                      </p>
                      {modChapters.map((chap) => {
                        const chapLessons = lessons.filter((l) => l.chapter_id === chap.id);
                        return (
                          <div key={chap.id} className="pl-2 space-y-1">
                            <p className="text-xs font-semibold text-[var(--color-text)]">
                              {chap.title}
                            </p>
                            {chapLessons.map((les) => {
                              const isSelected = les.id === selectedLessonId;
                              const isDone = completedLessonIds.has(les.id);
                              return (
                                <button
                                  key={les.id}
                                  type="button"
                                  onClick={() => setSelectedLessonId(les.id)}
                                  className={[
                                    'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                                    isSelected
                                      ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)] font-semibold'
                                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]',
                                  ].join(' ')}
                                >
                                  <span className="truncate">{les.title}</span>
                                  {isDone ? (
                                    <CheckCircle2
                                      className="h-4 w-4 text-[var(--color-success)] shrink-0"
                                      aria-label={lmsT.lessons.completedLabel}
                                    />
                                  ) : les.content_type === 'video' || les.content_type === 'embed' ? (
                                    <PlayCircle
                                      className="h-4 w-4 text-[var(--color-text-muted)] shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <FileText
                                      className="h-4 w-4 text-[var(--color-text-muted)] shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>
        </aside>

        <section className="lg:col-span-8 space-y-6">
          <SurfaceCard className="space-y-5">
            {loadingLesson ? (
              <p className="py-10 text-center text-sm text-[var(--color-text-muted)]">
                {lmsT.common.loading}
              </p>
            ) : !lessonDetail ? (
              <p className="py-10 text-center text-sm text-[var(--color-text-muted)]">
                {lmsT.lessons.selectLessonPrompt}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                  <div className="space-y-1">
                    <span className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--color-text)]">
                      {lmsT.contentTypes[lessonDetail.content_type]}
                      {lessonDetail.duration_minutes
                        ? ` · ${lessonDetail.duration_minutes} ${lmsT.lessons.minutesUnit}`
                        : ''}
                    </span>
                    <h3 className="text-xl font-bold text-[var(--color-text)]">
                      {lessonDetail.title}
                    </h3>
                  </div>

                  {currentUserId && isConfigured ? (
                    <Button
                      type="button"
                      size="sm"
                      variant={isCurrentCompleted ? 'outline' : 'primary'}
                      disabled={submitting}
                      onClick={() => void handleToggleComplete()}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1.5" aria-hidden="true" />
                      {isCurrentCompleted ? lmsT.lessons.completedLabel : lmsT.lessons.markComplete}
                    </Button>
                  ) : null}
                </div>

                {safeEmbedUrl ? (
                  <div className="aspect-video w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-black">
                    <iframe
                      src={safeEmbedUrl}
                      title={lessonDetail.title}
                      className="h-full w-full"
                      loading="lazy"
                      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                      sandbox="allow-scripts allow-same-origin allow-presentation"
                      allowFullScreen
                    />
                  </div>
                ) : null}

                {lessonDetail.body_text ? (
                  <div className="space-y-3 text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-wrap max-w-[70ch]">
                    {lessonDetail.body_text}
                  </div>
                ) : null}

                {lessonDetail.transcript ? (
                  <details className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
                    <summary className="cursor-pointer text-sm font-semibold text-[var(--color-text)]">
                      {lmsT.lessons.transcriptHeading}
                    </summary>
                    <p className="mt-3 text-xs leading-relaxed text-[var(--color-text-secondary)] whitespace-pre-wrap">
                      {lessonDetail.transcript}
                    </p>
                  </details>
                ) : null}

                <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
                  <h4 className="text-sm font-bold text-[var(--color-text)]">
                    {lmsT.lessons.resourcesHeading}
                  </h4>
                  {resources.length === 0 ? (
                    <p className="text-xs text-[var(--color-text-muted)]">{lmsT.lessons.noResources}</p>
                  ) : (
                    <ul className="space-y-2">
                      {resources.map((res) => (
                        <li
                          key={res.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] p-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--color-text)] truncate">
                              {res.title}
                            </p>
                            <p className="text-[var(--color-text-muted)]">
                              {lmsT.resourceTypes[res.resource_type]}
                              {res.file_size_bytes ? ` · ${formatFileSize(res.file_size_bytes)}` : ''}
                            </p>
                          </div>
                          {res.external_url && isSafeResourceUrl(res.external_url) ? (
                            <a
                              href={res.external_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] px-3 font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{lmsT.common.openLink}</span>
                            </a>
                          ) : res.storage_path && (res.allow_download || canManage) ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleDownloadResource(res)}
                            >
                              <Download className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                              {lmsT.common.download}
                            </Button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-4">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!prevLesson}
                    onClick={() => prevLesson && setSelectedLessonId(prevLesson.id)}
                  >
                    {lmsT.lessons.previousLesson}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!nextLesson}
                    onClick={() => nextLesson && setSelectedLessonId(nextLesson.id)}
                  >
                    {lmsT.lessons.nextLesson}
                  </Button>
                </div>
              </>
            )}
          </SurfaceCard>

          {canManage && isConfigured && selectedLessonId ? (
            <SurfaceCard>
              <form onSubmit={handleAttachResource} className="space-y-4">
                <h4 className="flex items-center gap-2 text-sm font-bold text-[var(--color-text)]">
                  <Upload className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                  <span>{lmsT.lessons.uploadResourceTitle}</span>
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextInput
                    id="lms-res-title"
                    label={lmsT.lessons.resourceTitleLabel}
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    required
                  />
                  <SelectInput
                    id="lms-res-type"
                    label={lmsT.lessons.resourceTypeLabel}
                    value={resType}
                    onChange={(e) => setResType(e.target.value as LmsResourceType)}
                    options={RESOURCE_TYPES.map((rt) => ({
                      value: rt,
                      label: lmsT.resourceTypes[rt],
                    }))}
                  />
                </div>
                {resType === 'external_link' || resType === 'video_embed' ? (
                  <TextInput
                    id="lms-res-url"
                    label={lmsT.lessons.resourceExternalUrlLabel}
                    placeholder="https://"
                    value={resExternalUrl}
                    onChange={(e) => setResExternalUrl(e.target.value)}
                    required
                  />
                ) : (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="lms-res-file"
                      className="block text-sm font-medium text-[var(--color-text)]"
                    >
                      {lmsT.lessons.resourceFileLabel}
                    </label>
                    <input
                      id="lms-res-file"
                      type="file"
                      onChange={(e) => setResFile(e.target.files?.[0] ?? null)}
                      className="block w-full min-h-[44px] text-xs text-[var(--color-text)] file:mr-3 file:min-h-[44px] file:rounded-[var(--radius-sm)] file:border file:border-[var(--color-border-strong)] file:bg-[var(--color-surface-muted)] file:px-3 file:text-xs file:font-semibold file:text-[var(--color-text)] cursor-pointer"
                    />
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {lmsT.lessons.fileLimitHint}
                    </p>
                  </div>
                )}
                <TextInput
                  id="lms-res-alt"
                  label={lmsT.lessons.resourceAltLabel}
                  value={resAltText}
                  onChange={(e) => setResAltText(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--color-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resAllowDownload}
                      onChange={(e) => setResAllowDownload(e.target.checked)}
                      className="h-4 w-4 accent-[var(--color-primary)]"
                    />
                    <span>{lmsT.lessons.allowDownloadLabel}</span>
                  </label>
                  <Button type="submit" size="sm" disabled={submitting}>
                    {submitting ? lmsT.common.saving : lmsT.lessons.uploadButton}
                  </Button>
                </div>
              </form>
            </SurfaceCard>
          ) : null}
        </section>
      </div>

      {/* Teacher / Admin Curriculum Builder */}
      {canManage && isConfigured ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SurfaceCard>
            <form onSubmit={handleAddModule} className="space-y-3">
              <h4 className="text-sm font-bold text-[var(--color-text)]">
                {lmsT.lessons.addModuleTitle}
              </h4>
              <TextInput
                id="lms-mod-title"
                label={lmsT.lessons.moduleTitleLabel}
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                required
              />
              <Button type="submit" size="sm" disabled={submitting}>
                {lmsT.lessons.addModuleButton}
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard>
            <form onSubmit={handleAddChapter} className="space-y-3">
              <h4 className="text-sm font-bold text-[var(--color-text)]">
                {lmsT.lessons.addChapterTitle}
              </h4>
              <SelectInput
                id="lms-chap-mod"
                label={lmsT.lessons.selectModuleLabel}
                value={chapModuleId}
                onChange={(e) => setChapModuleId(e.target.value)}
                options={[
                  { value: '', label: lmsT.lessons.selectModuleLabel },
                  ...modules.map((m) => ({ value: m.id, label: m.title })),
                ]}
              />
              <TextInput
                id="lms-chap-title"
                label={lmsT.lessons.chapterTitleLabel}
                value={chapTitle}
                onChange={(e) => setChapTitle(e.target.value)}
                required
              />
              <Button type="submit" size="sm" disabled={submitting || !chapModuleId}>
                {lmsT.lessons.addChapterButton}
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard>
            <form onSubmit={handleAddLesson} className="space-y-3">
              <h4 className="text-sm font-bold text-[var(--color-text)]">
                {lmsT.lessons.addLessonTitle}
              </h4>
              <SelectInput
                id="lms-les-chap"
                label={lmsT.lessons.selectChapterLabel}
                value={lesChapterId}
                onChange={(e) => setLesChapterId(e.target.value)}
                options={[
                  { value: '', label: lmsT.lessons.selectChapterLabel },
                  ...chapters.map((c) => ({ value: c.id, label: c.title })),
                ]}
              />
              <TextInput
                id="lms-les-title"
                label={lmsT.lessons.lessonTitleLabel}
                value={lesTitle}
                onChange={(e) => setLesTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-2 gap-2">
                <SelectInput
                  id="lms-les-type"
                  label={lmsT.lessons.contentTypeLabel}
                  value={lesType}
                  onChange={(e) => setLesType(e.target.value as LessonContentType)}
                  options={CONTENT_TYPES.map((ct) => ({
                    value: ct,
                    label: lmsT.contentTypes[ct],
                  }))}
                />
                <TextInput
                  id="lms-les-dur"
                  label={lmsT.lessons.durationLabel}
                  type="number"
                  min={1}
                  max={600}
                  value={lesDuration}
                  onChange={(e) => setLesDuration(e.target.value)}
                />
              </div>
              <TextInput
                id="lms-les-video"
                label={lmsT.lessons.videoUrlLabel}
                helperText={lmsT.lessons.videoUrlHelper}
                value={lesVideoUrl}
                onChange={(e) => setLesVideoUrl(e.target.value)}
              />
              <TextAreaInput
                id="lms-les-body"
                label={lmsT.lessons.bodyTextLabel}
                rows={3}
                value={lesBody}
                onChange={(e) => setLesBody(e.target.value)}
              />
              <TextAreaInput
                id="lms-les-transcript"
                label={lmsT.lessons.transcriptLabel}
                rows={2}
                value={lesTranscript}
                onChange={(e) => setLesTranscript(e.target.value)}
              />
              <label className="flex min-h-[44px] items-center gap-2 text-xs text-[var(--color-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={lesPublished}
                  onChange={(e) => setLesPublished(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{lmsT.lessons.publishLessonLabel}</span>
              </label>
              <Button type="submit" size="sm" disabled={submitting || !lesChapterId}>
                {lmsT.lessons.addLessonButton}
              </Button>
            </form>
          </SurfaceCard>
        </div>
      ) : null}
    </div>
  );
}
