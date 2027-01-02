// The owner's signature recipe on the phone: a folded note with what it is for and how to make it often.
// The text and the concentrate are the recipe's own (signatureRecipes.ts); nothing is worked out here.
import { ChevronDown, FlaskConical } from 'lucide-react';
import { SaltName } from '../ChemColor';
import { SignatureSigil } from '../SignatureSigil';
import type { SignatureRecipe } from '../signatureRecipes';

const grams = (value: number) => `${value.toFixed(2)} g`;

export function SignatureAbout({ recipe, onMakeConcentrate }: {
  recipe: SignatureRecipe;
  onMakeConcentrate: () => void;
}) {
  const { description, dialIn, concentrate } = recipe.about;
  return (
    <details
      className="signature-recipe-about group mx-3 mt-3 rounded-[22px] border border-amber-200/30 bg-gradient-to-br from-amber-400/[0.08] via-slate-950/0 to-cyan-400/[0.07]"
      data-testid="phone-signature-about"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-[14px] font-semibold text-amber-100 [&::-webkit-details-marker]:hidden">
        About <SignatureSigil className="h-4 w-4" /> <span className="signature-recipe-name">{recipe.name}</span>
        <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-amber-300 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-3 px-4 pb-4 text-[14px] leading-6 text-slate-300">
        <p>{description}</p>
        <p className="text-slate-400">{dialIn}</p>
        <div className="rounded-2xl border border-slate-700/70 bg-slate-950/50 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-200">Make it often: master concentrate</p>
          <p className="mt-0.5 text-[12px] text-slate-400">{concentrate.bottleG} g bottle · makes {concentrate.makesLiters} L</p>
          <ul className="mt-2 space-y-1">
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
          <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-[13px] text-slate-400">
            {concentrate.steps.map(step => <li key={step}>{step}</li>)}
          </ol>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Each litre</p>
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
            onClick={onMakeConcentrate}
            data-testid="phone-signature-concentrate"
            className="phone-press mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/35 bg-amber-400/10 text-[14px] font-semibold text-amber-100 active:bg-amber-400/20"
          >
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Make the concentrate
          </button>
        </div>
      </div>
    </details>
  );
}
