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
  ensureOwnProfile,
  fetchOwnMemberships,
  fetchStudentParentLinks,
  fetchUserProfile,
} from '../services/profile';
import { signOutCurrentUser } from '../services/auth';
import { supabase } from '../services/supabase';
import type {
  AuthStateStatus,
  InstitutionMembership,
  ProfileSyncStatus,
  StudentParentLink,
  UserProfile,
} from '../types';
import { deriveDisplayIdentity, type DisplayIdentity } from '../utils/authIdentity';
import { isAccountAccessible } from '../utils/rbac';

/**
 * Interface defining AuthContextValue.
 */
interface AuthContextValue {
  status: AuthStateStatus;
  profileStatus: ProfileSyncStatus;
  profileSyncReason?: 'not_configured' | 'missing_rpc' | 'permission_denied' | 'failed';
  configured: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  identity: DisplayIdentity | null;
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
 * Provides deduplicated Supabase authentication state, session restoration, profile sync, and memberships.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Component state for status and profile resolution state.
  const [status, setStatus] = useState<AuthStateStatus>(
    APP_ENV.supabaseConfigured ? 'loading' : 'unconfigured'
  );
  const [profileStatus, setProfileStatus] = useState<ProfileSyncStatus>(
    APP_ENV.supabaseConfigured ? 'loading' : 'idle'
  );
  const [profileSyncReason, setProfileSyncReason] = useState<
    'not_configured' | 'missing_rpc' | 'permission_denied' | 'failed' | undefined
  >(undefined);
  // Component state for session, verified user, profile, memberships, linked students.
  const [session, setSession] = useState<Session | null>(null);
  const [verifiedUser, setVerifiedUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memberships, setMemberships] = useState<InstitutionMembership[]>([]);
  const [linkedStudents, setLinkedStudents] = useState<StudentParentLink[]>([]);
  // Refs for last fetched uid, in-flight promise, sequence token, latest profile, and latest session.
  const lastFetchedUid = useRef<string | null>(null);
  const inFlightUid = useRef<string | null>(null);
  const inFlightPromise = useRef<Promise<UserProfile | null> | null>(null);
  const requestSeq = useRef(0);
  const profileRef = useRef<UserProfile | null>(null);
  const sessionRef = useRef<Session | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const clearAuthData = useCallback(() => {
    requestSeq.current += 1;
    lastFetchedUid.current = null;
    inFlightUid.current = null;
    inFlightPromise.current = null;
    profileRef.current = null;
    setVerifiedUser(null);
    setProfile(null);
    setProfileStatus('idle');
    setProfileSyncReason(undefined);
    setMemberships([]);
    setLinkedStudents([]);
  }, []);

  // Memoized callback for load user context.
  const loadUserContext = useCallback(
    async (uid: string, force = false): Promise<UserProfile | null> => {
      if (!force && inFlightUid.current === uid && inFlightPromise.current) {
        return inFlightPromise.current;
      }
      if (!force && lastFetchedUid.current === uid && profileRef.current !== null) {
        return profileRef.current;
      }

      lastFetchedUid.current = uid;
      inFlightUid.current = uid;
      const currentSeq = ++requestSeq.current;
      setProfileStatus('loading');
      setProfileSyncReason(undefined);

      let task: Promise<UserProfile | null> | null = null;
      task = (async (): Promise<UserProfile | null> => {
        try {
          // Verify authoritative Supabase Auth user identity (including fresh OAuth user_metadata).
          if (supabase) {
            const { data: userData, error: userErr } = await supabase.auth.getUser();
            if (currentSeq !== requestSeq.current) {
              return null;
            }
            if (userErr) {
              const code = (userErr as { status?: number; code?: string }).status;
              const errCode = (userErr as { code?: string }).code ?? '';
              if (
                code === 401 ||
                code === 403 ||
                errCode === 'user_not_found' ||
                errCode === 'session_not_found'
              ) {
                clearAuthData();
                sessionRef.current = null;
                setSession(null);
                setStatus('unauthenticated');
                return null;
              }
            } else if (userData.user && userData.user.id === uid) {
              setVerifiedUser(userData.user);
            }
          }

          const [profileRes, membershipsRes, linksRes] = await Promise.allSettled([
            fetchUserProfile(uid),
            fetchOwnMemberships(uid),
            fetchStudentParentLinks(),
          ]);
          if (currentSeq !== requestSeq.current) {
            return null;
          }

          let nextProfile = profileRes.status === 'fulfilled' ? profileRes.value : null;
          let nextProfileStatus: ProfileSyncStatus =
            profileRes.status === 'rejected' ? 'error' : nextProfile ? 'ready' : 'missing';
          let nextSyncReason:
            | 'not_configured'
            | 'missing_rpc'
            | 'permission_denied'
            | 'failed'
            | undefined;

          // Automatically initialize missing profile row for authenticated users (e.g. Google OAuth)
          // via server-verified ensure_own_profile() RPC without overwriting existing edits.
          if (profileRes.status === 'fulfilled' && !nextProfile) {
            const ensured = await ensureOwnProfile();
            if (currentSeq !== requestSeq.current) {
              return null;
            }
            if (ensured.profile) {
              nextProfile = ensured.profile;
              nextProfileStatus = 'ready';
            } else {
              nextSyncReason = ensured.reason;
              nextProfileStatus =
                ensured.reason === 'permission_denied' || ensured.reason === 'failed'
                  ? 'error'
                  : 'missing';
            }
          } else if (profileRes.status === 'rejected') {
            nextProfile = profileRef.current;
            nextSyncReason = 'failed';
            nextProfileStatus = nextProfile ? 'ready' : 'error';
          }

          const nextMemberships = membershipsRes.status === 'fulfilled' ? membershipsRes.value : [];
          const nextLinks = linksRes.status === 'fulfilled' ? linksRes.value : [];

          setProfile(nextProfile ?? null);
          setProfileStatus(nextProfileStatus);
          setProfileSyncReason(nextSyncReason);
          setMemberships(nextMemberships);
          setLinkedStudents(nextLinks.filter((l) => l.parent_user_id === uid));

          // If the profile fetch/init did not produce a ready row, allow a subsequent retry.
          if (!nextProfile) {
            lastFetchedUid.current = null;
          }

          if (nextProfile && !isAccountAccessible(nextProfile.account_status)) {
            setStatus('disabled');
          } else {
            setStatus('authenticated');
          }
          return nextProfile ?? null;
        } catch {
          if (currentSeq === requestSeq.current) {
            lastFetchedUid.current = null;
            setProfileStatus(profileRef.current ? 'ready' : 'error');
            setProfileSyncReason('failed');
            // Preserve authenticated state whenever a valid Supabase session is active.
            setStatus(sessionRef.current?.user ? 'authenticated' : 'error');
          }
          return null;
        } finally {
          if (inFlightUid.current === uid && inFlightPromise.current === task) {
            inFlightUid.current = null;
            inFlightPromise.current = null;
          }
        }
      })();

      inFlightPromise.current = task;
      return task;
    },
    [clearAuthData]
  );

  // Subscribe once to Supabase auth state changes without triggering redundant fetches.
  useEffect(() => {
    if (!supabase) {
      setStatus('unconfigured');
      setProfileStatus('idle');
      return undefined;
    }

    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }
      if (error) {
        clearAuthData();
        sessionRef.current = null;
        setSession(null);
        setStatus('error');
        return;
      }
      sessionRef.current = data.session;
      setSession(data.session);
      if (data.session?.user) {
        setVerifiedUser(data.session.user);
        void loadUserContext(data.session.user.id);
      } else {
        clearAuthData();
        setStatus('unauthenticated');
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) {
        return;
      }
      sessionRef.current = nextSession;
      setSession(nextSession);
      if (nextSession?.user) {
        setVerifiedUser(nextSession.user);
        const shouldForce =
          event === 'USER_UPDATED' || lastFetchedUid.current !== nextSession.user.id;
        void loadUserContext(nextSession.user.id, shouldForce);
      } else {
        clearAuthData();
        setStatus('unauthenticated');
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [clearAuthData, loadUserContext]);

  // Stable callback for refresh profile (reads latest session via ref so callers do not re-trigger effects).
  const refreshProfile = useCallback(
    async (userIdOverride?: string): Promise<UserProfile | null> => {
      const targetUid = userIdOverride ?? sessionRef.current?.user?.id;
      if (!targetUid) {
        return null;
      }
      return loadUserContext(targetUid, true);
    },
    [loadUserContext]
  );

  // Memoized callback for sign out.
  const signOut = useCallback(async () => {
    await signOutCurrentUser();
    clearAuthData();
    sessionRef.current = null;
    setSession(null);
    setStatus(APP_ENV.supabaseConfigured ? 'unauthenticated' : 'unconfigured');
  }, [clearAuthData]);

  const activeUser = verifiedUser ?? session?.user ?? null;
  const identity = useMemo(
    () => deriveDisplayIdentity(profile, activeUser),
    [profile, activeUser]
  );

  // Memoize value across renders.
  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      profileStatus,
      profileSyncReason,
      configured: APP_ENV.supabaseConfigured,
      session,
      user: activeUser,
      profile,
      identity,
      memberships,
      linkedStudents,
      emailVerified: Boolean(activeUser?.email_confirmed_at),
      refreshProfile,
      signOut,
    }),
    [
      status,
      profileStatus,
      profileSyncReason,
      session,
      activeUser,
      profile,
      identity,
      memberships,
      linkedStudents,
      refreshProfile,
      signOut,
    ]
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
