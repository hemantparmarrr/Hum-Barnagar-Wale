import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export interface UseListPaginationOptions {
  initialCount?: number;
  step?: number;
  resetKey?: string | number | boolean;
}

export interface ListPaginationState<T> {
  visibleItems: T[];
  totalCount: number;
  visibleCount: number;
  remainingCount: number;
  hasMore: boolean;
  canCollapse: boolean;
  step: number;
  initialCount: number;
  showMore: () => void;
  showAll: () => void;
  showLess: () => void;
}

/**
 * Paginates an already-filtered list so search always runs on the ENTIRE full dataset,
 * while the UI remains compact with a "See More" (सी मोर) reveal button.
 */
export function useListPagination<T>(
  items: T[],
  options?: UseListPaginationOptions
): ListPaginationState<T> {
  const initialCount = options?.initialCount ?? 12;
  const step = options?.step ?? 12;
  const resetKey = options?.resetKey;

  const [visibleCount, setVisibleCount] = useState<number>(initialCount);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [resetKey, initialCount]);

  const totalCount = items.length;
  const effectiveVisible = Math.min(visibleCount, totalCount);
  const remainingCount = Math.max(0, totalCount - effectiveVisible);
  const visibleItems = items.slice(0, effectiveVisible);

  return {
    visibleItems,
    totalCount,
    visibleCount: effectiveVisible,
    remainingCount,
    hasMore: remainingCount > 0,
    canCollapse: totalCount > initialCount && effectiveVisible > initialCount,
    step,
    initialCount,
    showMore: () => setVisibleCount((prev) => Math.min(totalCount, prev + step)),
    showAll: () => setVisibleCount(totalCount),
    showLess: () => setVisibleCount(initialCount),
  };
}

interface ListSeeMoreBarProps {
  totalCount: number;
  visibleCount: number;
  remainingCount: number;
  hasMore: boolean;
  canCollapse: boolean;
  step: number;
  itemLabel?: string;
  onShowMore: () => void;
  onShowAll?: () => void;
  onShowLess?: () => void;
  className?: string;
}

export const ListSeeMoreBar: React.FC<ListSeeMoreBarProps> = ({
  totalCount,
  visibleCount,
  remainingCount,
  hasMore,
  canCollapse,
  step,
  itemLabel = 'आइटम',
  onShowMore,
  onShowAll,
  onShowLess,
  className = '',
}) => {
  if (!hasMore && !canCollapse) return null;

  const nextBatch = Math.min(step, remainingCount);

  return (
    <div
      className={`mt-4 pt-3 border-t border-slate-200/80 flex flex-col items-center justify-center gap-2 ${className}`}
    >
      <div className="text-[11px] font-bold text-slate-500">
        दिखा रहे हैं:{' '}
        <span className="text-slate-800 font-black tabular-nums">{visibleCount}</span> /{' '}
        <span className="text-slate-800 font-black tabular-nums">{totalCount}</span> {itemLabel}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {hasMore && (
          <button
            type="button"
            onClick={onShowMore}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1e3a8a] hover:bg-blue-900 text-white text-xs font-black shadow-xs transition cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
            <span>
              सी मोर (See More) — और {nextBatch} देखें (बाकी: {remainingCount})
            </span>
          </button>
        )}

        {hasMore && onShowAll && remainingCount > step && (
          <button
            type="button"
            onClick={onShowAll}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition cursor-pointer"
          >
            <span>सभी देखें ({totalCount})</span>
          </button>
        )}

        {canCollapse && onShowLess && (
          <button
            type="button"
            onClick={onShowLess}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>कम दिखाएं</span>
          </button>
        )}
      </div>
    </div>
  );
};
