// Module imports and dependencies.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { APP_ENV } from '../config/env';
import {
  fetchOwnMemberships,
  fetchStudentParentLinks,
  fetchUserProfile,
} from '../services/profile';
import { signOutCurrentUser } from '../services/auth';
import { supabase } from '../services/supabase';
import { DEMO_PROFILES } from '../utils/previewMock';
import type {
  AuthStateStatus,
  InstitutionMembership,
  StudentParentLink,
  UserProfile,
} from '../types';
import { isAccountAccessible } from '../utils/rbac';

/**
 * Interface defining AuthContextValue.
 */
interface AuthContextValue {
  status: AuthStateStatus;
  configured: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  memberships: InstitutionMembership[];
  linkedStudents: StudentParentLink[];
  emailVerified: boolean;
  refreshProfile: (userIdOverride?: string) => Promise<UserProfile | null>;
  signOut: () => Promise<void>;
}

/**
 * React context for auth.
 */
const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides deduplicated Supabase authentication state, profile data, and memberships.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Component state for status.
  const [status, setStatus] = useState<AuthStateStatus>(
    'loading'
  );
  // Component state for session, profile, memberships, linked students.
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memberships, setMemberships] = useState<InstitutionMembership[]>([]);
  const [linkedStudents, setLinkedStudents] = useState<StudentParentLink[]>([]);
  // Refs for last fetched uid.
  const lastFetchedUid = useRef<string | null>(null);

  // Memoized callback for load user context.
  const loadUserContext = useCallback(
    async (uid: string, force = false): Promise<UserProfile | null> => {
      if (!force && lastFetchedUid.current === uid) {
        return null;
      }
      lastFetchedUid.current = uid;
      try {
        const [nextProfile, nextMemberships, nextLinks] = await Promise.all([
          fetchUserProfile(uid),
          fetchOwnMemberships(uid),
          fetchStudentParentLinks(),
        ]);
        setProfile(nextProfile);
        setMemberships(nextMemberships);
        setLinkedStudents(nextLinks.filter((l) => l.parent_user_id === uid));

        if (nextProfile && !isAccountAccessible(nextProfile.account_status)) {
          setStatus('disabled');
        } else {
          setStatus('authenticated');
        }
        return nextProfile;
      } catch {
        setStatus('error');
        return null;
      }
    },
    []
  );

  // Subscribe once to Supabase auth state changes without triggering redundant fetches.
  useEffect(() => {
    if (!supabase) {
      const previewUid = typeof window !== 'undefined' ? localStorage.getItem('siksha_preview_session_uid') : null;
      const found = (previewUid ? Object.values(DEMO_PROFILES).find(d => d.profile.id === previewUid) : null) || DEMO_PROFILES['admin@siksha.np'];
      if (typeof window !== 'undefined' && !previewUid) {
        localStorage.setItem('siksha_preview_session_uid', found.profile.id);
      }
      setSession({
        access_token: 'mock-token',
        refresh_token: 'mock-refresh',
        expires_in: 3600,
        token_type: 'bearer',
        user: {
          id: found.profile.id,
          email: found.profile.email,
          aud: 'authenticated',
          role: 'authenticated',
          app_metadata: {},
          user_metadata: { full_name: found.profile.full_name },
          created_at: found.profile.created_at,
        } as unknown as User,
      });
      setProfile(found.profile);
      setMemberships([found.membership]);
      setStatus('authenticated');
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }
      if (error) {
        setStatus('error');
        return;
      }
      setSession(data.session);
      if (data.session?.user) {
        void loadUserContext(data.session.user.id);
      } else {
        lastFetchedUid.current = null;
        setProfile(null);
        setMemberships([]);
        setLinkedStudents([]);
        setStatus('unauthenticated');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) {
        return;
      }
      setSession(nextSession);
      if (nextSession?.user) {
        void loadUserContext(nextSession.user.id);
      } else {
        lastFetchedUid.current = null;
        setProfile(null);
        setMemberships([]);
        setLinkedStudents([]);
        setStatus('unauthenticated');
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  // Memoized callback for refresh profile.
  const refreshProfile = useCallback(
    async (userIdOverride?: string): Promise<UserProfile | null> => {
      const targetUid = userIdOverride ?? session?.user?.id;
      if (!targetUid) {
        return null;
      }
      return loadUserContext(targetUid, true);
    },
    [session, loadUserContext]
  );

  // Memoized callback for sign out.
  const signOut = useCallback(async () => {
    await signOutCurrentUser();
    lastFetchedUid.current = null;
    setSession(null);
    setProfile(null);
    setMemberships([]);
    setLinkedStudents([]);
    setStatus(APP_ENV.supabaseConfigured ? 'unauthenticated' : 'unconfigured');
  }, []);

  // Memoize value across renders.
  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      configured: APP_ENV.supabaseConfigured,
      session,
      user: session?.user ?? null,
      profile,
      memberships,
      linkedStudents,
      emailVerified: Boolean(session?.user?.email_confirmed_at),
      refreshProfile,
      signOut,
    }),
    [status, session, profile, memberships, linkedStudents, refreshProfile, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Accesses the shared authentication state and actions from inside AuthProvider.
 */
export function useAuth(): AuthContextValue {
  // Shared hooks for context.
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
