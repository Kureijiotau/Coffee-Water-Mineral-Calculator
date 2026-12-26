import { MessageCircle } from 'lucide-react';

/** Gold so it stands out in the recipe toolbars: opens the private tasting form (docs/decisions/taste-feedback.md). */
export function SubmitRecipeButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      title="Share how this recipe tasted"
      data-testid="taste-feedback-trigger"
      className="flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-200/60 bg-amber-300 px-2.5 py-1.5 text-xs font-bold text-slate-950 shadow-[0_0_12px_rgba(252,211,77,0.3)] transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/80"
    >
      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Submit your recipe
    </button>
  );
}
