import { useMemo, useState } from 'react';
import { BottleWine, FlaskConical, Scale } from 'lucide-react';
import { ConcentratePreparationSteps } from './concentratePreparation';
import {
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
} from './apaxLabConcentrates';

const inputClass = 'mt-1 w-full rounded-lg border border-slate-600/70 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-300';
const displayNumber = (value: number) => new Intl.NumberFormat('en', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
}).format(value);

export default function ApaxLabConcentrateTab({
  recipeId: controlledRecipeId,
  batchMassInput: controlledBatchMassInput,
  onStateChange,
}: {
  recipeId?: string;
  batchMassInput?: string;
  onStateChange?: (state: { recipeId: string; batchMassG: string }) => void;
}) {
  const [localRecipeId, setLocalRecipeId] = useState(APAX_LAB_RECIPES[0].id);
  const [localBatchMassInput, setLocalBatchMassInput] = useState('100');
  const recipeId = controlledRecipeId ?? localRecipeId;
  const batchMassInput = controlledBatchMassInput ?? localBatchMassInput;
  const updateRecipeId = (value: string) => {
    setLocalRecipeId(value);
    onStateChange?.({ recipeId: value, batchMassG: batchMassInput });
  };
  const updateBatchMassInput = (value: string) => {
    setLocalBatchMassInput(value);
    onStateChange?.({ recipeId, batchMassG: value });
  };
  const recipe = APAX_LAB_RECIPES.find(item => item.id === recipeId) ?? APAX_LAB_RECIPES[0];
  const batchMassG = Number(batchMassInput);
  const validBatchMass = Number.isFinite(batchMassG) && batchMassG > 0;
  const ingredients = useMemo(
    () => validBatchMass ? getApaxBatchIngredients(recipe, batchMassG) : [],
    [batchMassG, recipe, validBatchMass],
  );
  const strength = useMemo(() => getApaxConcentrateStrength(recipe), [recipe]);
  const totalSaltMassG = ingredients.reduce((sum, ingredient) => sum + ingredient.massMg / 1000, 0);
  const waterMassG = batchMassG - totalSaltMassG;

  return <div className="space-y-4" data-testid="apax-concentrate-workspace">
    <p className="text-sm text-slate-300">
      Inspired by popular commercial concentrates; these recipes are reconstructions, not official formulas.
    </p>

    <section className="rounded-2xl border border-cyan-300/20 bg-slate-900/65 p-4 shadow-xl sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
        <label className="block min-w-0 rounded-xl border border-cyan-300/20 bg-slate-950/35 px-3 py-2.5 text-xs text-slate-300">
          <span className="flex items-center gap-2 font-semibold uppercase tracking-wider text-cyan-200">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Concentrate recipe
          </span>
          <select
            aria-label="Apax-style concentrate recipe"
            className={`${inputClass} mt-2`}
            value={recipe.id}
            onChange={event => updateRecipeId(event.target.value)}
          >
            {APAX_LAB_RECIPES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>

        <label className="block rounded-xl border border-emerald-300/20 bg-slate-950/35 px-3 py-2.5 text-xs text-slate-300">
          <span className="flex items-center gap-2 font-semibold uppercase tracking-wider text-emerald-200">
            <Scale className="h-4 w-4" aria-hidden="true" />
            Finished batch mass
          </span>
          <span className="flex items-center gap-2">
            <input
              aria-label="Finished concentrate batch mass in grams"
              data-testid="apax-batch-size"
              className={`${inputClass} min-w-0`}
              type="number"
              min="1"
              step="10"
              value={batchMassInput}
              onChange={event => updateBatchMassInput(event.target.value)}
            />
            <span className="pt-1 text-sm font-semibold text-emerald-100">g</span>
          </span>
        </label>
      </div>
    </section>

    <section
      className="rounded-2xl border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-400/[0.08] via-slate-800/75 to-cyan-400/[0.05] p-4 shadow-xl sm:p-5"
      data-testid="apax-bottle"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-white">
          <BottleWine className="h-5 w-5 text-fuchsia-200" aria-hidden="true" />
          {recipe.name} bottle
        </h3>
        <span className="rounded-full border border-fuchsia-300/20 bg-fuchsia-300/[0.07] px-2.5 py-1 text-xs font-semibold text-fuchsia-100">
          {validBatchMass ? `${displayNumber(batchMassG)} g batch` : 'Enter a batch mass'}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ingredients.map(ingredient => (
          <div
            key={ingredient.id}
            data-testid={`apax-ingredient-${ingredient.saltId}`}
            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-600/50 bg-slate-950/35 px-3 py-2.5"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-slate-100">{ingredient.name}</span>
              {ingredient.formLabel && (
                <span className="block text-xs text-slate-400">{ingredient.formLabel}</span>
              )}
            </span>
            <strong className="shrink-0 text-sm tabular-nums text-cyan-200">
              {displayNumber(ingredient.massMg)} mg
            </strong>
          </div>
        ))}
      </div>

      {!validBatchMass && <p role="alert" className="mt-3 text-sm text-amber-200">Enter a positive batch mass to calculate bottle amounts.</p>}
    </section>

    <section
      className="rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.06] p-4 shadow-xl sm:p-5"
      data-testid="apax-strength"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-emerald-100">Concentrate strength</h3>
        <p data-testid="apax-strength-label" className="text-xs text-slate-400">
          This is the concentrate itself, not drinking water.
        </p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div data-testid="apax-strength-gh" className="rounded-xl border border-orange-300/20 bg-slate-950/30 p-3">
          <span className="block text-xs text-orange-200">GH</span>
          <strong className="mt-1 block text-lg tabular-nums text-orange-100">{Math.round(strength.ghPpmAsCaco3).toLocaleString()}</strong>
          <span className="text-[10px] text-slate-400">ppm as CaCO₃</span>
        </div>
        <div data-testid="apax-strength-kh" className="rounded-xl border border-teal-300/20 bg-slate-950/30 p-3">
          <span className="block text-xs text-teal-200">KH</span>
          <strong className="mt-1 block text-lg tabular-nums text-teal-100">{Math.round(strength.khPpmAsCaco3).toLocaleString()}</strong>
          <span className="text-[10px] text-slate-400">ppm as CaCO₃</span>
        </div>
        <div data-testid="apax-strength-tds" className="rounded-xl border border-cyan-300/20 bg-slate-950/30 p-3">
          <span className="block text-xs text-cyan-200">TDS</span>
          <strong className="mt-1 block text-lg tabular-nums text-cyan-100">{Math.round(strength.tdsPpm).toLocaleString()}</strong>
          <span className="text-[10px] text-slate-400">ppm in concentrate</span>
        </div>
      </div>
    </section>

    {validBatchMass && waterMassG > 0 && (
      <section className="rounded-2xl border border-slate-700/70 bg-slate-900/55 p-4 shadow-lg sm:p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-100">Prepare the bottle by weight</h3>
        <ConcentratePreparationSteps
          totalStockMassG={batchMassG}
          waterMassG={waterMassG}
          saltLabel="the listed salt ingredients"
        />
      </section>
    )}
  </div>;
}
