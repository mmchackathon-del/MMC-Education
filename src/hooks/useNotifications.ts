// Module imports and dependencies.
import { useCallback, useEffect, useState } from 'react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/communication';
import { supabase } from '../services/supabase';
import type { NotificationRecord } from '../types';
import {
  countUnreadNotifications,
  getBrowserNotificationPermission,
  mergeUniqueNotifications,
} from '../utils/communication';
import { useAuth } from './useAuth';

/**
 * Subscribes to persistent user-scoped notifications via Supabase Realtime when configured.
 */
export function useNotifications() {
  // Shared hooks for auth.
  const { status, user } = useAuth();
  // Component state for items, loading, permission.
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );

  const userId = user?.id ?? null;
  const active = status === 'authenticated' && Boolean(userId) && Boolean(supabase);

  // Memoized callback for refresh.
  const refresh = useCallback(async () => {
    if (!active || !userId) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await fetchNotifications(userId);
      setItems((prev) => mergeUniqueNotifications(prev, rows));
    } catch {
      // Keep UI resilient if migrations have not been applied yet.
    } finally {
      setLoading(false);
    }
  }, [active, userId]);

  // Subscribe to real-time updates and clean up subscription on unmount.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Subscribe to real-time updates and clean up subscription on unmount.
  useEffect(() => {
    if (!active || !userId || !supabase) {
      return undefined;
    }
    const client = supabase;
    const channel = client
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_user_id=eq.${userId}`,
        },
        (payload) => {
          const next = payload.new as NotificationRecord | undefined;
          if (!next?.id) {
            return;
          }
          setItems((prev) => mergeUniqueNotifications(prev, [next]));
          if (
            payload.eventType === 'INSERT' &&
            getBrowserNotificationPermission() === 'granted' &&
            typeof window !== 'undefined' &&
            typeof window.Notification !== 'undefined'
          ) {
            try {
              new window.Notification(next.title, { body: next.body });
            } catch {
              // Ignore browser notification errors in restricted contexts.
            }
          }
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [active, userId]);

  // Memoized callback for request browser permission.
  const requestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
      setPermission('unsupported');
      return 'unsupported' as const;
    }
    const next = await window.Notification.requestPermission();
    setPermission(next);
    return next;
  }, []);

  // Memoized callback for mark read.
  const markRead = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read_at: nowIso } : item)));
      if (!active) return;
      try {
        await markNotificationRead(id);
      } catch {
        void refresh();
      }
    },
    [active, refresh]
  );

  // Memoized callback for mark all read.
  const markAllRead = useCallback(async () => {
    if (!userId) return;
    const nowIso = new Date().toISOString();
    setItems((prev) => prev.map((item) => ({ ...item, read_at: item.read_at ?? nowIso })));
    if (!active) return;
    try {
      await markAllNotificationsRead(userId);
    } catch {
      void refresh();
    }
  }, [active, userId, refresh]);

  return {
    items,
    unreadCount: countUnreadNotifications(items),
    loading,
    permission,
    refresh,
    markRead,
    markAllRead,
    requestBrowserPermission,
    isRealtimeActive: active,
  };
}
