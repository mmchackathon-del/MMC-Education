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
import { normalizePath } from '../utils/routing';

/**
 * Interface defining RouterContextValue.
 */
interface RouterContextValue {
  pathname: string;
  search: string;
  hash: string;
  navigate: (to: string, options?: { hash?: string; replace?: boolean }) => void;
}

/**
 * React context for router.
 */
const RouterContext = createContext<RouterContextValue | null>(null);

/**
 * Static overview section routes configuration mapping.
 */
const OVERVIEW_SECTION_ROUTES: Record<string, string> = {
  '/services': 'services',
  '/institutions': 'institutions',
  '/learning': 'learning',
};

/**
 * Reads the initial pathname safely for both browser and fallback contexts.
 */
function readCurrentPath(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  return normalizePath(window.location.pathname);
}

/**
 * Reads the initial query string safely for both browser and fallback contexts.
 */
function readCurrentSearch(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return window.location.search;
}

/**
 * Reads the initial URL hash (without the leading '#') safely.
 */
function readCurrentHash(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return window.location.hash.replace(/^#/, '');
}

/**
 * Smoothly scrolls to an anchored section by id, accounting for CSS scroll-margin-top.
 */
function scrollToSection(sectionId: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  let attempts = 0;
  const attemptScroll = () => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (attempts < 6) {
      attempts += 1;
      window.requestAnimationFrame(attemptScroll);
    }
  };
  window.requestAnimationFrame(attemptScroll);
}

/**
 * Provides lightweight History API routing with hash-aware smooth scrolling.
 */
export function RouterProvider({ children }: { children: ReactNode }) {
  // Component state for pathname, search, hash.
  const [pathname, setPathname] = useState<string>(readCurrentPath);
  const [search, setSearch] = useState<string>(readCurrentSearch);
  const [hash, setHash] = useState<string>(readCurrentHash);

  // Sync internal route and hash state on browser Back/Forward or hash changes.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }
    // Handles location change event.
    const handleLocationChange = () => {
      const nextPath = normalizePath(window.location.pathname);
      const nextSearch = window.location.search;
      const nextHash = window.location.hash.replace(/^#/, '');
      setPathname(nextPath);
      setSearch(nextSearch);
      setHash(nextHash);
      const targetSection = nextHash || OVERVIEW_SECTION_ROUTES[nextPath];
      if (targetSection) {
        scrollToSection(targetSection);
      } else if (nextPath === '/') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Memoized callback for navigate.
  const navigate = useCallback((to: string, options?: { hash?: string; replace?: boolean }) => {
    const hashSplit = to.split('#');
    const withoutHash = hashSplit[0] ?? '/';
    const embeddedHash = hashSplit[1];
    const queryIndex = withoutHash.indexOf('?');
    const pathPart = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
    const querySuffix = queryIndex >= 0 ? withoutHash.slice(queryIndex) : '';

    const normalized = normalizePath(pathPart);
    const activeHash = (options?.hash ?? embeddedHash ?? '').replace(/^#/, '');
    const hashSuffix = activeHash ? `#${activeHash}` : '';
    const nextUrl = `${normalized}${querySuffix}${hashSuffix}`;

    if (typeof window !== 'undefined') {
      const currentPath = normalizePath(window.location.pathname);
      const currentFull = `${currentPath}${window.location.search}${window.location.hash}`;
      if (currentFull !== nextUrl) {
        if (options?.replace) {
          window.history.replaceState({}, '', nextUrl);
        } else {
          window.history.pushState({}, '', nextUrl);
        }
      }
      setPathname(normalized);
      setSearch(querySuffix);
      setHash(activeHash);

      const sectionFromPath = OVERVIEW_SECTION_ROUTES[normalized];
      const scrollTarget = activeHash || sectionFromPath;
      const isOverviewTarget = normalized === '/' || Boolean(sectionFromPath);
      const wasOverview = currentPath === '/' || Boolean(OVERVIEW_SECTION_ROUTES[currentPath]);

      if (scrollTarget) {
        scrollToSection(scrollTarget);
      } else if (isOverviewTarget && wasOverview) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

  // Memoize value across renders.
  const value = useMemo<RouterContextValue>(
    () => ({ pathname, search, hash, navigate }),
    [pathname, search, hash, navigate]
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}

/**
 * Accesses the active pathname and programmatic navigation helper.
 */
export function useRouter(): RouterContextValue {
  // Shared hooks for context.
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within a RouterProvider');
  }
  return ctx;
}
