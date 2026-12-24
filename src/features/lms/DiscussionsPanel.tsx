// Module imports and dependencies.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SurfaceCard,
  TextAreaInput,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getLmsTranslations } from '../../locales/lms';
import { createDiscussionPost, fetchCourseDiscussions } from '../../services/lms';
import type { LmsCourseRecord, LmsDiscussionRecord } from '../../types';

/**
 * Props contract for DiscussionsPanel.
 */
interface DiscussionsPanelProps {
  course: LmsCourseRecord;
  currentUserId: string | null;
  isConfigured: boolean;
}

/**
 * Renders course-level discussion threads safely when enabled by course/institution administrators.
 */
export function DiscussionsPanel({
  course,
  currentUserId,
  isConfigured,
}: DiscussionsPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const lmsT = getLmsTranslations(language);

  // Component state for posts, loading, topic title, body, reply drafts, and 2 more.
  const [posts, setPosts] = useState<LmsDiscussionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [topicTitle, setTopicTitle] = useState('');
  const [body, setBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // Memoized callback for load discussions.
  const loadDiscussions = useCallback(async () => {
    if (!isConfigured || !course.discussions_enabled) {
      setPosts([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await fetchCourseDiscussions(course.id);
      setPosts(rows);
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setLoading(false);
    }
  }, [course.id, course.discussions_enabled, isConfigured, lmsT.common.errorGeneric]);

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    void loadDiscussions();
  }, [loadDiscussions]);

  if (!course.discussions_enabled) {
    return (
      <AlertBanner tone="info" title={lmsT.discussions.disabledTitle}>
        {lmsT.discussions.disabledBody}
      </AlertBanner>
    );
  }

  const topLevel = posts.filter((p) => !p.parent_id);
  const repliesByParent = new Map<string, LmsDiscussionRecord[]>();
  for (const post of posts) {
    if (post.parent_id) {
      const list = repliesByParent.get(post.parent_id) ?? [];
      list.push(post);
      repliesByParent.set(post.parent_id, list);
    }
  }

  // Handles create topic event asynchronously.
  const handleCreateTopic = async (event: FormEvent) => {
    event.preventDefault();
    if (!isConfigured || !currentUserId || body.trim().length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createDiscussionPost({
        institution_id: course.institution_id,
        course_id: course.id,
        author_user_id: currentUserId,
        title: topicTitle || null,
        body,
      });
      setTopicTitle('');
      setBody('');
      setFeedback({ tone: 'success', message: lmsT.discussions.postCreated });
      await loadDiscussions();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  // Handles reply event asynchronously.
  const handleReply = async (parentId: string) => {
    const text = replyDrafts[parentId]?.trim() ?? '';
    if (!isConfigured || !currentUserId || text.length < 2) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await createDiscussionPost({
        institution_id: course.institution_id,
        course_id: course.id,
        parent_id: parentId,
        author_user_id: currentUserId,
        body: text,
      });
      setReplyDrafts((prev) => ({ ...prev, [parentId]: '' }));
      await loadDiscussions();
    } catch {
      setFeedback({ tone: 'error', message: lmsT.common.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--color-text)]">{lmsT.discussions.title}</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{lmsT.discussions.subtitle}</p>
      </div>

      {feedback ? <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner> : null}

      {isConfigured && currentUserId ? (
        <SurfaceCard>
          <form onSubmit={handleCreateTopic} className="space-y-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[var(--color-text)]">
              <MessageSquare className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span>{lmsT.discussions.newTopicTitle}</span>
            </h3>
            <TextInput
              id="lms-disc-title"
              label={lmsT.discussions.topicTitleLabel}
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
            />
            <TextAreaInput
              id="lms-disc-body"
              label={lmsT.discussions.messageLabel}
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
            <Button type="submit" size="sm" disabled={submitting}>
              <Send className="h-4 w-4 mr-1.5" aria-hidden="true" />
              {submitting ? lmsT.common.saving : lmsT.discussions.postButton}
            </Button>
          </form>
        </SurfaceCard>
      ) : null}

      {loading ? (
        <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
          {lmsT.common.loading}
        </p>
      ) : topLevel.length === 0 ? (
        <SurfaceCard>
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            {lmsT.discussions.noPosts}
          </p>
        </SurfaceCard>
      ) : (
        <div className="space-y-4">
          {topLevel.map((topic) => {
            const replies = repliesByParent.get(topic.id) ?? [];
            return (
              <SurfaceCard key={topic.id} className="space-y-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                      {topic.author?.full_name || topic.author_user_id} ·{' '}
                      {new Date(topic.created_at).toLocaleString()}
                    </p>
                    {topic.is_pinned ? (
                      <span className="rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent-soft-text)]">
                        {lmsT.discussions.pinnedLabel}
                      </span>
                    ) : null}
                  </div>
                  {topic.title ? (
                    <h4 className="text-base font-bold text-[var(--color-text)]">{topic.title}</h4>
                  ) : null}
                  <p className="text-sm leading-relaxed text-[var(--color-text)] whitespace-pre-wrap">
                    {topic.body}
                  </p>
                </div>

                {replies.length > 0 ? (
                  <div className="space-y-2 border-l-2 border-[var(--color-border)] pl-4">
                    {replies.map((reply) => (
                      <div key={reply.id} className="space-y-0.5">
                        <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
                          {reply.author?.full_name || reply.author_user_id} ·{' '}
                          {new Date(reply.created_at).toLocaleString()}
                        </p>
                        <p className="text-xs text-[var(--color-text)] whitespace-pre-wrap">
                          {reply.body}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}

                {isConfigured && currentUserId ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      aria-label={lmsT.discussions.replyPlaceholder}
                      placeholder={lmsT.discussions.replyPlaceholder}
                      value={replyDrafts[topic.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                      }
                      className="min-h-[44px] flex-1 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submitting || (replyDrafts[topic.id]?.trim().length ?? 0) < 2}
                      onClick={() => void handleReply(topic.id)}
                    >
                      {lmsT.discussions.replyButton}
                    </Button>
                  </div>
                ) : null}
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
