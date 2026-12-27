import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Footer of a salt table: reveals the salts beyond the eight core ones, or hides them again.
 * Replaces the old meme toggle (owner, 2026-12-27).
 */
export function ShowAllSaltsButton({
  showAll,
  hiddenCount,
  onToggle,
  className = '',
}: {
  showAll: boolean;
  hiddenCount: number;
  onToggle: () => void;
  className?: string;
}) {
  if (!showAll && hiddenCount <= 0) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={showAll}
      data-testid="show-all-salts"
      className={`group flex w-full items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-indigo-500/10 hover:text-indigo-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-200 ${className}`}
    >
      {showAll ? (
        <ChevronUp className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5" aria-hidden="true" />
      ) : (
        <ChevronDown className="h-3.5 w-3.5 transition group-hover:translate-y-0.5" aria-hidden="true" />
      )}
      <span>{showAll ? 'Fewer salts' : 'Show all salts'}</span>
      {!showAll && (
        <span className="rounded-full border border-indigo-300/25 bg-indigo-500/10 px-1.5 py-px text-[10px] tabular-nums text-indigo-200">
          +{hiddenCount}
        </span>
      )}
    </button>
  );
}
