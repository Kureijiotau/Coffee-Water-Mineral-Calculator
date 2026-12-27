import { MessageCircle } from 'lucide-react';

/** Opens the private tasting form (docs/decisions/taste-feedback.md). */
export function SubmitRecipeButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      title="Share how this recipe tasted"
      data-testid="taste-feedback-trigger"
      className="flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300/50 bg-amber-400/20 px-2.5 py-1.5 text-xs font-bold text-amber-100 transition hover:border-amber-200/70 hover:bg-amber-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70"
    >
      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Submit your recipe
    </button>
  );
}

/** Shown under a recipe toolbar once one of the user's own saved profiles or recipes is chosen (owner, 2026-12-27). */
export function SubmitRecipeStrip({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex w-full basis-full flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/25 bg-amber-400/[0.07] px-3 py-2" data-testid="taste-feedback-strip">
      <span className="text-xs font-semibold text-amber-100">Brewed it?</span>
      <SubmitRecipeButton onClick={onClick} />
    </div>
  );
}
