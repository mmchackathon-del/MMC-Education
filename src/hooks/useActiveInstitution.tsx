// Module imports and dependencies.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchAccessibleInstitutionsList } from '../services/institution';
import { safeGetStorageItem, safeSetStorageItem } from '../services/storage';
import type { InstitutionDetailRecord } from '../types';
import { useAuth } from './useAuth';

/**
 * Static active institution key configuration mapping.
 */
const ACTIVE_INSTITUTION_KEY = 'siksha_nepal_active_institution_id';

/**
 * Interface defining ActiveInstitutionContextValue.
 */
interface ActiveInstitutionContextValue {
  accessibleInstitutions: InstitutionDetailRecord[];
  activeInstitution: InstitutionDetailRecord | null;
  activeInstitutionId: string | null;
  loading: boolean;
  setActiveInstitutionId: (id: string) => void;
  refreshInstitutions: () => Promise<void>;
}

/**
 * React context for active institution.
 */
const ActiveInstitutionContext = createContext<ActiveInstitutionContextValue | null>(null);

/**
 * Maintains the currently selected institution validated strictly against authorized memberships.
 */
export function ActiveInstitutionProvider({ children }: { children: ReactNode }) {
  // Shared hooks for auth.
  const { status, profile, memberships } = useAuth();
  // Component state for accessible institutions, selected id.
  const [accessibleInstitutions, setAccessibleInstitutions] = useState<InstitutionDetailRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    safeGetStorageItem(ACTIVE_INSTITUTION_KEY)
  );
  // Component state for loading.
  const [loading, setLoading] = useState(false);

  // Memoized callback for refresh institutions.
  const refreshInstitutions = useCallback(async () => {
    if (status !== 'authenticated' || !profile) {
      setAccessibleInstitutions([]);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchAccessibleInstitutionsList();
      // Filter client-side defensively in addition to PostgreSQL RLS.
      const allowedIds = new Set(
        memberships.filter((m) => m.status === 'active').map((m) => m.institution_id)
      );
      const scoped =
        profile.primary_role === 'super_admin'
          ? list
          : list.filter((item) => allowedIds.has(item.id));
      setAccessibleInstitutions(scoped);
      setSelectedId((prev) => {
        if (prev && scoped.some((item) => item.id === prev)) {
          return prev;
        }
        const fallback = scoped[0]?.id ?? null;
        if (fallback) {
          safeSetStorageItem(ACTIVE_INSTITUTION_KEY, fallback);
        }
        return fallback;
      });
    } catch {
      setAccessibleInstitutions([]);
    } finally {
      setLoading(false);
    }
  }, [status, profile, memberships]);

  // Synchronize derived local state when dependencies change.
  useEffect(() => {
    void refreshInstitutions();
  }, [refreshInstitutions]);

  // Memoized callback for set active institution id.
  const setActiveInstitutionId = useCallback(
    (id: string) => {
      if (!accessibleInstitutions.some((item) => item.id === id)) {
        return;
      }
      setSelectedId(id);
      safeSetStorageItem(ACTIVE_INSTITUTION_KEY, id);
    },
    [accessibleInstitutions]
  );

  // Memoize active institution across renders.
  const activeInstitution = useMemo(
    () => accessibleInstitutions.find((item) => item.id === selectedId) ?? accessibleInstitutions[0] ?? null,
    [accessibleInstitutions, selectedId]
  );

  // Memoize value across renders.
  const value = useMemo<ActiveInstitutionContextValue>(
    () => ({
      accessibleInstitutions,
      activeInstitution,
      activeInstitutionId: activeInstitution?.id ?? null,
      loading,
      setActiveInstitutionId,
      refreshInstitutions,
    }),
    [accessibleInstitutions, activeInstitution, loading, setActiveInstitutionId, refreshInstitutions]
  );

  return (
    <ActiveInstitutionContext.Provider value={value}>
      {children}
    </ActiveInstitutionContext.Provider>
  );
}

/**
 * Accesses the validated active institution context for multi-membership switching.
 */
export function useActiveInstitution(): ActiveInstitutionContextValue {
  // Shared hooks for context.
  const ctx = useContext(ActiveInstitutionContext);
  if (!ctx) {
    throw new Error('useActiveInstitution must be used within an ActiveInstitutionProvider');
  }
  return ctx;
}
