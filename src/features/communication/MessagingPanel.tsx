// Module imports and dependencies.
import { useEffect, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import {
  AlertBanner,
  Button,
  SurfaceCard,
  TextInput,
} from '../../components';
import { useLanguage } from '../../hooks/useLanguage';
import { getFinanceCommTranslations } from '../../locales/financeComm';
import {
  fetchMessages,
  markConversationRead,
  sendMessage,
} from '../../services/communication';
import { supabase } from '../../services/supabase';
import type { ConversationRecord, MessageRecord } from '../../types';

/**
 * Props contract for MessagingPanel.
 */
interface MessagingPanelProps {
  institutionId: string | null;
  currentUserId: string | null;
  isConfigured: boolean;
  conversations: ConversationRecord[];
}

/**
 * Provides persistent institution-scoped messaging with Supabase Realtime message delivery.
 */
export function MessagingPanel({
  institutionId,
  currentUserId,
  isConfigured,
  conversations,
}: MessagingPanelProps) {
  // Shared hooks for language.
  const { language } = useLanguage();
  const financeCommT = getFinanceCommTranslations(language);

  // Component state for selected id, messages, draft, sending, error.
  const [selectedId, setSelectedId] = useState<string>('');
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === selectedId) ?? conversations[0] ?? null;
  const activeConversationId = activeConversation?.id ?? '';

  // Load asynchronous data when dependencies change.
  useEffect(() => {
    if (!isConfigured || !activeConversationId) {
      setMessages([]);
      return;
    }
    let mounted = true;
    fetchMessages(activeConversationId)
      .then((rows) => {
        if (mounted) {
          setMessages(rows);
        }
      })
      .catch(() => {
        if (mounted) setMessages([]);
      });
    if (currentUserId) {
      void markConversationRead(activeConversationId, currentUserId).catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [isConfigured, activeConversationId, currentUserId]);

  // Subscribe to real-time updates and clean up subscription on unmount.
  useEffect(() => {
    if (!isConfigured || !activeConversationId || !supabase) {
      return undefined;
    }
    const client = supabase;
    const channel = client
      .channel(`messages:${activeConversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeConversationId}`,
        },
        (payload) => {
          const incoming = payload.new as MessageRecord | undefined;
          if (!incoming?.id) return;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [isConfigured, activeConversationId]);

  // Handles send event asynchronously.
  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!institutionId || !activeConversationId || !currentUserId || !draft.trim()) {
      return;
    }
    setSending(true);
    setError(null);
    try {
      const created = await sendMessage({
        institution_id: institutionId,
        conversation_id: activeConversationId,
        sender_user_id: currentUserId,
        body: draft,
      });
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : financeCommT.common.errorGeneric);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {error ? <AlertBanner tone="error">{error}</AlertBanner> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <SurfaceCard className="space-y-3">
          <h2 className="text-base font-bold text-[var(--color-text)]">
            {financeCommT.communication.messaging.conversationsTitle}
          </h2>
          {conversations.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <MessageSquare className="mx-auto h-7 w-7 text-[var(--color-text-muted)]" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--color-text)]">
                {financeCommT.communication.messaging.emptyConversations}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {isConfigured
                  ? financeCommT.communication.messaging.realtimeReady
                  : financeCommT.common.connectPrompt}
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <li key={conv.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(conv.id)}
                      className={[
                        'w-full min-h-[44px] rounded-[var(--radius-md)] border px-3 py-2.5 text-left transition-colors cursor-pointer',
                        isActive
                          ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-accent-soft-text)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]',
                      ].join(' ')}
                    >
                      <p className="text-sm font-semibold truncate">{conv.subject}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {financeCommT.communication.messaging.types[conv.conversation_type]}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </SurfaceCard>

        <SurfaceCard className="flex min-h-[360px] flex-col justify-between gap-4">
          {!activeConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center space-y-2">
              <MessageSquare className="h-8 w-8 text-[var(--color-text-muted)]" aria-hidden="true" />
              <p className="text-sm font-medium text-[var(--color-text-secondary)]">
                {financeCommT.communication.messaging.selectConversationPrompt}
              </p>
            </div>
          ) : (
            <>
              <div className="border-b border-[var(--color-border)] pb-3">
                <h2 className="text-base font-bold text-[var(--color-text)]">
                  {activeConversation.subject}
                </h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {financeCommT.communication.messaging.types[activeConversation.conversation_type]}
                </p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[420px] pr-1">
                {messages.map((msg) => {
                  const mine = msg.sender_user_id === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={[
                          'max-w-[82%] rounded-[var(--radius-md)] border px-3.5 py-2.5 text-sm',
                          mine
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                            : 'border-[var(--color-border)] bg-[var(--color-surface-inset)] text-[var(--color-text)]',
                        ].join(' ')}
                      >
                        <p className="whitespace-pre-line">{msg.body}</p>
                        <p className="mt-1 text-[11px] opacity-80">
                          {msg.created_at.slice(11, 16)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={(e) => void handleSend(e)} className="flex flex-wrap items-end gap-3 border-t border-[var(--color-border)] pt-3">
                <div className="flex-1 min-w-[200px]">
                  <TextInput
                    id="chat-message-input"
                    label={financeCommT.communication.messaging.initialMessageLabel}
                    placeholder={financeCommT.communication.messaging.messagePlaceholder}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={sending || !draft.trim()}>
                  <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {financeCommT.communication.messaging.sendButton}
                </Button>
              </form>
            </>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
