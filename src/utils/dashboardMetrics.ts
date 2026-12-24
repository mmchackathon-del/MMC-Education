// Module imports and dependencies.
import type { DistributionBucket } from '../types';

/**
 * Interface defining BarChartDatum.
 */
export interface BarChartDatum {
  key: string;
  label: string;
  count: number;
  percent: number;
}

/**
 * Normalizes distribution buckets into percentage-scaled bars relative to the largest bucket.
 */
export function normalizeDistributionBars(
  buckets: readonly DistributionBucket[],
  labelMapper?: (raw: string) => string
): BarChartDatum[] {
  const max = buckets.reduce((acc, item) => Math.max(acc, item.count), 0);
  if (max <= 0) {
    return buckets.map((item) => ({
      key: item.label,
      label: labelMapper ? labelMapper(item.label) : item.label,
      count: item.count,
      percent: 0,
    }));
  }
  return buckets.map((item) => ({
    key: item.label,
    label: labelMapper ? labelMapper(item.label) : item.label,
    count: item.count,
    percent: Math.max(4, Math.round((item.count / max) * 100)),
  }));
}

/**
 * Computes safe pagination bounds and total page count for table views.
 */
export function computePaginationMeta(totalCount: number, page: number, pageSize: number): {
  currentPage: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  hasPrev: boolean;
  hasNext: boolean;
} {
  const safeSize = Math.max(1, pageSize);
  const safeTotal = Math.max(0, totalCount);
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = safeTotal === 0 ? 0 : (currentPage - 1) * safeSize + 1;
  const endIndex = Math.min(safeTotal, currentPage * safeSize);

  return {
    currentPage,
    totalPages,
    startIndex,
    endIndex,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
  };
}

/**
 * Builds concise initials from a full name or email fallback for profile menu avatars.
 */
export function getInitials(nameOrEmail: string | null | undefined): string {
  if (!nameOrEmail) {
    return 'U';
  }
  const cleaned = nameOrEmail.trim();
  if (!cleaned) {
    return 'U';
  }
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
