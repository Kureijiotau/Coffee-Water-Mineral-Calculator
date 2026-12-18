import { FlaskConical } from 'lucide-react';
import { SaltName } from './ChemColor';
import type { SignatureRecipe } from './signatureRecipes';
import { SignatureSigil } from './SignatureSigil';

const grams = (value: number) => `${value.toFixed(2)} g`;

/** A short, folded note under the picker: what the recipe is for, and how to make it often. */
export function SignatureRecipeAbout({ recipe, onOpenConcentrate }: {
  recipe: SignatureRecipe;
  onOpenConcentrate: (recipe: SignatureRecipe) => void;
}) {
  const { description, dialIn, concentrate } = recipe.about;
  return (
    <details
      data-testid="signature-recipe-about"
      className="signature-recipe-about group mt-2 rounded-xl border border-amber-200/30 bg-gradient-to-br from-amber-400/[0.07] via-slate-950/0 to-cyan-400/[0.06] text-sm text-slate-300"
    >
      <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold text-amber-100 marker:text-amber-300/70">
        <span className="inline-flex items-center gap-1.5 align-middle">
          About <SignatureSigil className="h-4 w-4" /> <span className="signature-recipe-name">{recipe.name}</span>
        </span>
      </summary>
      <div className="space-y-3 px-3 pb-3 leading-6">
        <p>{description}</p>
        <p className="text-slate-400">{dialIn}</p>
        <div className="rounded-lg border border-slate-700/70 bg-slate-950/50 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-amber-200">
            Make it often: master concentrate
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {concentrate.bottleG} g bottle · makes {concentrate.makesLiters} L
          </p>
          <ul className="mt-2 space-y-1" data-testid="signature-recipe-concentrate-salts">
            {concentrate.salts.map(salt => (
              <li key={salt.saltId} className="flex justify-between gap-3">
                <span>
                  <SaltName saltId={salt.saltId} />
                  {salt.form && <span className="text-slate-500"> {salt.form}</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-100">{grams(salt.grams)}</span>
              </li>
            ))}
          </ul>
          <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-slate-400">
            {concentrate.steps.map(step => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.1em] text-slate-400">Each litre</p>
          <ul className="mt-1 space-y-0.5">
            {concentrate.perLiter.map(item => (
              <li key={item.label} className="flex justify-between gap-3">
                <span>{item.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-slate-100">{item.grams} g</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            data-testid="signature-recipe-open-concentrate"
            onClick={() => onOpenConcentrate(recipe)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:border-amber-200/60 hover:bg-amber-400/20"
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Open in Concentrates
          </button>
        </div>
      </div>
    </details>
  );
}
