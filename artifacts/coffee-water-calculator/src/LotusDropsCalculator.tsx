// Lotus drops: craft a recipe with the four official Lotus bottles, one drop at a time.
// Rules in docs/decisions/lotus-drops-calculator.md.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import { Check, ExternalLink, ListChecks, Save, Sparkles, X } from 'lucide-react';
import lotusLogo from '@assets/lotus-logo.webp';
import magnesiumBottle from '@assets/lotus-bottle-magnesium.webp';
import calciumBottle from '@assets/lotus-bottle-calcium.webp';
import potassiumBottle from '@assets/lotus-bottle-potassium.webp';
import sodiumBottle from '@assets/lotus-bottle-sodium.webp';
import { MineralRecipePicker, type RecipePickerGroup } from './WatermancerIonProfileCard';
import type { ProfilePickerSortMode } from './savedProfileSorting';
import { VolumeInput, litersToVolumeInput, volumeToLiters } from './calculatorControls';
import { VolumeUnitToggle, volumeUnitLabel } from './calculatorScreenShared';
import { volumeUnitShortLabel, computeModeledTds } from './calculatorShared';
import { createVolumeInputValues, updateVolumeInputValue, type VolumeUnit } from './volumeUnits';
import { HelpTip } from './HelpTip';
import { Stepper } from './phone/ui';
import { ReadingsBar } from './phone/PhoneReadings';
import { LOTUS_READINGS_SLOT } from './phone/phoneModel';
import { IonName, SaltName } from './ChemColor';
import { SALTS, computeGH, computeKH, ION_MAP, type IonId, type SaltRecipeEntry } from './waterData';
import { lotusStyleFactor, type LotusDropperStyle } from './lotusConcentrate';
import { LOTUS_RECIPES } from './lotusRecipes';
import {
  ALL_LOTUS_ENABLED,
  LOTUS_BOTTLES,
  LOTUS_MAX_DROPS,
  NO_LOTUS_DROPS,
  bestLotusMatch,
  hasLotusTarget,
  lotusBottleList,
  lotusHardnessPerDrop,
  lotusIons,
  lotusMatchScore,
  lotusOfficialDrops,
  lotusSaltTargets,
  rescaleLotusDrops,
  sameLotusDrops,
  sanitizeLotusDrops,
  sanitizeLotusEnabled,
  type LotusBottle,
  type LotusBottleId,
  type LotusDrops,
  type LotusEnabled,
} from './lotusDrops';
import { LotusRecipeStepsModal } from './LotusRecipeSteps';

const BOTTLE_PHOTOS: Record<LotusBottleId, string> = {
  magnesium: magnesiumBottle,
  calcium: calciumBottle,
  potassium: potassiumBottle,
  sodium: sodiumBottle,
};

const STORAGE_KEY = 'watermancer.lotus-drops.v1';
export const LOTUS_DEFAULT_SOURCE = 'lotus:lotus-simple-and-sweet';
export const LOTUS_CUSTOM_SOURCE = 'custom';

export type LotusDropsState = {
  /** The recipe picker's value; 'custom' when no recipe is being matched. */
  source: string;
  tip: LotusDropperStyle;
  enabled: LotusEnabled;
  /** The drops the user set. Unused while autoMatched. */
  drops: LotusDrops;
  /** The batch the stored drops are for, so a new batch size can rescale them. */
  liters: number;
  /** True until the user changes a drop: the drops follow the best match. */
  autoMatched: boolean;
};

function loadLotusState(liters: number): LotusDropsState {
  const fallback: LotusDropsState = {
    source: LOTUS_DEFAULT_SOURCE,
    tip: 'straight',
    enabled: ALL_LOTUS_ENABLED,
    drops: NO_LOTUS_DROPS,
    liters,
    autoMatched: true,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') return fallback;
    const storedLiters = Number(raw.liters);
    return {
      source: typeof raw.source === 'string' && raw.source ? raw.source : fallback.source,
      tip: raw.tip === 'round' ? 'round' : 'straight',
      enabled: sanitizeLotusEnabled(raw.enabled),
      drops: sanitizeLotusDrops(raw.drops),
      liters: Number.isFinite(storedLiters) && storedLiters > 0 ? storedLiters : liters,
      autoMatched: raw.autoMatched !== false,
    };
  } catch {
    return fallback;
  }
}

function saveLotusState(state: LotusDropsState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / privacy mode errors */
  }
}

export function lotusMatchPercent(score: number): number {
  if (score >= 0.9995) return 100;
  return Math.min(99, Math.max(0, Math.round(score * 100)));
}

const formatPpm = (value: number) => (value >= 100 ? value.toFixed(0) : value.toFixed(1));

export type LotusDropsCalculatorProps = {
  liters: number;
  volumeUnit: VolumeUnit;
  onChangeLiters: (value: string) => void;
  setVolumeUnit: Dispatch<SetStateAction<VolumeUnit>>;
  /** Every recipe, Lotus's own first. */
  pickerGroups: RecipePickerGroup[];
  profileSortMode: ProfilePickerSortMode;
  savedProfileValues: string[];
  onProfileSortModeChange: (mode: ProfilePickerSortMode) => void;
  /** The finished-water ions of a picker value. */
  resolveTargetIons: (source: string) => Partial<Record<IonId, number>>;
  /** Saved recipe ids, so a picked saved recipe can be updated. */
  savedRecipeIds: string[];
  /** Saves the salts as a new recipe and returns its id. */
  onSaveRecipe: (name: string, salts: Record<string, SaltRecipeEntry>) => string | null;
  onUpdateRecipe: (recipeId: string, salts: Record<string, SaltRecipeEntry>) => void;
  suggestedRecipeName: string;
  /** 'page' floats the recipe steps button like the other modes; 'phone' keeps it in the flow. */
  layout?: 'page' | 'phone';
};

export function LotusDropsCalculator({
  liters,
  volumeUnit,
  onChangeLiters,
  setVolumeUnit,
  pickerGroups,
  profileSortMode,
  savedProfileValues,
  onProfileSortModeChange,
  resolveTargetIons,
  savedRecipeIds,
  onSaveRecipe,
  onUpdateRecipe,
  suggestedRecipeName,
  layout = 'page',
}: LotusDropsCalculatorProps) {
  const batchLiters = Number.isFinite(liters) && liters > 0 ? liters : 1;
  const [state, setState] = useState(() => loadLotusState(batchLiters));
  const [naming, setNaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [stepsOpen, setStepsOpen] = useState(false);

  useEffect(() => saveLotusState(state), [state]);

  // A new batch size keeps the same water: matched drops follow the match, hand-set drops rescale.
  useEffect(() => {
    if (Math.abs(state.liters - batchLiters) < 1e-9) return;
    setState(current => ({
      ...current,
      drops: current.autoMatched ? current.drops : rescaleLotusDrops(current.drops, batchLiters / current.liters),
      liters: batchLiters,
    }));
  }, [batchLiters, state.liters]);

  const targetIons = useMemo(
    () => (state.source === LOTUS_CUSTOM_SOURCE ? {} : resolveTargetIons(state.source)),
    [resolveTargetIons, state.source],
  );
  // Lotus's own recipes are whole drops: the water of the drops Lotus's calculator gives for this
  // batch and tip is the recipe, so those drops match 100%. The readings still show Lotus's published numbers.
  const lotusRecipe = useMemo(
    () => (state.source.startsWith('lotus:') ? LOTUS_RECIPES.find(recipe => `lotus:${recipe.id}` === state.source) ?? null : null),
    [state.source],
  );
  const matchTarget = useMemo(
    () => (lotusRecipe
      ? lotusIons(lotusOfficialDrops(lotusRecipe.publishedInputs, state.tip, batchLiters), state.tip, batchLiters)
      : targetIons),
    [batchLiters, lotusRecipe, state.tip, targetIons],
  );
  const hasTarget = hasLotusTarget(targetIons);
  const canMatch = hasLotusTarget(matchTarget);
  const best = useMemo(
    () => (canMatch ? bestLotusMatch(matchTarget, state.enabled, state.tip, batchLiters) : null),
    [batchLiters, canMatch, matchTarget, state.enabled, state.tip],
  );
  const drops: LotusDrops = state.autoMatched ? best?.drops ?? NO_LOTUS_DROPS : state.drops;
  const ions = useMemo(() => lotusIons(drops, state.tip, batchLiters), [batchLiters, drops, state.tip]);
  const saltTargets = useMemo(() => lotusSaltTargets(drops, state.tip, batchLiters), [batchLiters, drops, state.tip]);
  const score = canMatch ? lotusMatchScore(ions, matchTarget) : 0;
  const atBest = !best || sameLotusDrops(drops, best.drops) || score >= best.score - 1e-9;
  const anyDrops = LOTUS_BOTTLES.some(bottle => drops[bottle.id] > 0);

  const sourceLabel = useMemo(() => {
    for (const group of pickerGroups) {
      const option = group.options.find(item => item.value === state.source);
      if (option) return option.label.replace(/^(Recipe|Profile) · /, '').replace(/^⭐ /, '');
    }
    return null;
  }, [pickerGroups, state.source]);
  const savedRecipeId = state.source.startsWith('recipe:') && savedRecipeIds.includes(state.source.slice('recipe:'.length))
    ? state.source.slice('recipe:'.length)
    : null;
  const recipeName = state.source === LOTUS_CUSTOM_SOURCE || !sourceLabel
    ? 'Lotus drops'
    : score >= 0.9995 ? sourceLabel : `${sourceLabel} (Lotus)`;

  const setDrops = (update: (current: LotusDrops) => LotusDrops) => {
    setState(current => {
      const base = current.autoMatched ? drops : current.drops;
      return { ...current, drops: update(base), liters: batchLiters, autoMatched: false };
    });
  };
  const stepBottle = (id: LotusBottleId, direction: 1 | -1) => {
    // + on a bottle that is off turns it on, as + does on an unused salt in Watermancer.
    if (direction > 0 && !state.enabled[id]) {
      setState(current => ({ ...current, enabled: { ...current.enabled, [id]: true } }));
    }
    setDrops(current => ({ ...current, [id]: Math.min(LOTUS_MAX_DROPS, Math.max(0, current[id] + direction)) }));
  };
  const commitBottle = (id: LotusBottleId, value: number | null) => {
    setDrops(current => ({ ...current, [id]: Math.min(LOTUS_MAX_DROPS, Math.max(0, Math.round(value ?? 0))) }));
  };
  const toggleBottle = (id: LotusBottleId) => {
    setState(current => {
      const enabled = { ...current.enabled, [id]: !current.enabled[id] };
      if (current.autoMatched) return { ...current, enabled };
      return { ...current, enabled, drops: enabled[id] ? current.drops : { ...current.drops, [id]: 0 } };
    });
  };
  const chooseTip = (tip: LotusDropperStyle) => {
    if (tip === state.tip) return;
    setState(current => ({
      ...current,
      tip,
      drops: current.autoMatched
        ? current.drops
        : rescaleLotusDrops(current.drops, lotusStyleFactor(tip) / lotusStyleFactor(current.tip)),
    }));
  };
  const chooseSource = (source: string) => {
    setNaming(false);
    setState(current => (source === LOTUS_CUSTOM_SOURCE
      ? { ...current, source, drops: current.autoMatched ? drops : current.drops, liters: batchLiters, autoMatched: false }
      : { ...current, source, autoMatched: true }));
  };
  const matchAgain = () => setState(current => ({ ...current, autoMatched: true }));

  const recipeSalts = (): Record<string, SaltRecipeEntry> => Object.fromEntries(
    Object.entries(saltTargets).map(([saltId, target]) => [
      saltId,
      { target: String(target), formIdx: SALTS.find(salt => salt.id === saltId)?.defaultFormIdx ?? 0 },
    ]),
  );
  const startSaving = () => {
    setNameDraft(suggestedRecipeName);
    setNaming(true);
  };
  const confirmSave = () => {
    const name = nameDraft.trim();
    if (!name || !anyDrops) return;
    const id = onSaveRecipe(name, recipeSalts());
    setNaming(false);
    if (id) setState(current => ({ ...current, source: `recipe:${id}`, autoMatched: true }));
  };
  const updateSaved = () => {
    if (!savedRecipeId || !anyDrops) return;
    onUpdateRecipe(savedRecipeId, recipeSalts());
    setState(current => ({ ...current, autoMatched: true }));
  };
  const canUpdate = Boolean(savedRecipeId) && anyDrops && score < 0.9995;

  // On the phone, the same readings bar as the Recipe screen sits in the sticky header (no taste cup here).
  const readingsRef = useRef<HTMLElement>(null);
  const [phoneBarSlot, setPhoneBarSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setPhoneBarSlot(layout === 'phone' ? document.getElementById(LOTUS_READINGS_SLOT) : null);
  }, [layout]);

  const gh = computeGH(ions);
  const kh = computeKH(ions);
  const tds = computeModeledTds(saltTargets, {}, 1);
  const targetGh = hasTarget ? computeGH({ magnesium: targetIons.magnesium ?? 0, calcium: targetIons.calcium ?? 0 } as Record<IonId, number>) : null;
  const targetKh = hasTarget ? computeKH(targetIons) : null;
  const percent = lotusMatchPercent(score);
  const bestPercent = best ? lotusMatchPercent(best.score) : 0;
  const bottlesUsed = lotusBottleList(drops);

  return (
    <div className="flex flex-col gap-4" data-testid="lotus-drops">
      {phoneBarSlot && createPortal(
        <ReadingsBar
          readings={{ finished: ions, tds }}
          openLabel="Show the readings against the recipe"
          onOpen={() => readingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        />,
        phoneBarSlot,
      )}
      <section className="app-card app-panel-surface overflow-hidden rounded-2xl border border-rose-300/25 bg-slate-800/70 shadow-xl backdrop-blur" data-testid="lotus-recipe-section">
        <div className="flex items-center gap-3 border-b border-rose-300/15 bg-gradient-to-r from-rose-500/10 via-transparent to-transparent px-4 py-3 sm:px-6">
          <img src={lotusLogo} alt="Lotus" className="h-9 w-auto shrink-0 drop-shadow-[0_0_10px_rgba(251,113,133,0.25)]" />
          <div className="min-w-0 flex-1">
            {/* The phone header already names the screen. */}
            {layout === 'page' && (
              <>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-100">Lotus drops</h2>
                <p className="text-[11px] text-slate-400">Official Lotus bottles</p>
              </>
            )}
          </div>
          <a
            href="https://lotuscoffeeproducts.com/"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="lotus-shop-link"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400 transition-colors hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/60"
          >
            Get Lotus drops
            <ExternalLink size={11} aria-hidden="true" />
          </a>
          <HelpTip
            testId="lotus-drops-help"
            label="About Lotus drops"
            align="right"
            text="Uses Lotus's published strength for its four bottles: in 450 mL, a Straight-tip drop of Magnesium or Calcium adds 10 ppm GH, and one of Potassium or Sodium adds 5 ppm KH. Homemade bottles can be a different strength, so make those in Concentrates instead. Watermancer isn't affiliated with Lotus."
          />
        </div>
        <div className="space-y-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1">
              <MineralRecipePicker
                value={state.source}
                groups={pickerGroups}
                onChange={chooseSource}
                sortMode={profileSortMode}
                sortableValues={savedProfileValues}
                onSortModeChange={onProfileSortModeChange}
                ariaLabel="Recipe to match with Lotus drops"
                testId="lotus-recipe-picker"
                fullWidth
                placeholder="Choose a recipe"
              />
            </div>
            {canUpdate && (
              <button
                type="button"
                onClick={updateSaved}
                data-testid="lotus-update-recipe"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 text-xs font-semibold text-amber-100 transition hover:bg-amber-400/20"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" /> Update
              </button>
            )}
            <button
              type="button"
              onClick={startSaving}
              disabled={!anyDrops}
              data-testid="lotus-save-recipe"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300/40 bg-emerald-400/10 px-3 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-400/20 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" /> {canUpdate ? 'Save new' : 'Save'}
            </button>
          </div>
          {naming && (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={event => {
                event.preventDefault();
                confirmSave();
              }}
            >
              <input
                autoFocus
                value={nameDraft}
                onChange={event => setNameDraft(event.target.value)}
                aria-label="Recipe name"
                data-testid="lotus-recipe-name"
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-950/60 px-3 text-sm text-white outline-none focus:border-emerald-300/60"
              />
              <button
                type="submit"
                disabled={!nameDraft.trim()}
                data-testid="lotus-recipe-name-save"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" /> Save
              </button>
              <button
                type="button"
                onClick={() => setNaming(false)}
                aria-label="Cancel saving"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-700/60 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          )}
          {hasTarget && (
            <div
              className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-rose-300/20 bg-rose-400/[0.06] px-3 py-2.5"
              data-testid="lotus-match"
            >
              <div className="text-2xl font-bold tabular-nums text-rose-100" data-testid="lotus-match-percent">{percent}%</div>
              <div className="min-w-0 flex-1 text-xs leading-snug">
                <div className="text-slate-300">of <span className="font-semibold text-white">{sourceLabel ?? 'this recipe'}</span></div>
                <div className="text-slate-400" data-testid="lotus-match-bottles">
                  {bottlesUsed ? `with ${bottlesUsed}` : 'No drops yet'}
                </div>
              </div>
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <button
                  type="button"
                  onClick={matchAgain}
                  disabled={atBest}
                  data-testid="lotus-match-button"
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition sm:flex-none ${
                    atBest
                      ? 'border-slate-700 bg-slate-900/40 text-slate-400'
                      : 'border-rose-200/60 bg-rose-400 text-slate-950 shadow-lg shadow-rose-950/40 hover:bg-rose-300'
                  }`}
                >
                  {atBest
                    ? <><Check className="h-3.5 w-3.5" aria-hidden="true" /> Best match</>
                    : <><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Match with Lotus · {bestPercent}%</>}
                </button>
                <HelpTip
                  testId="lotus-match-help"
                  label="How the match works"
                  align="right"
                  text="The match picks whole drops of the bottles you use that come closest to the recipe. Each mineral counts by its share of the recipe; anything missing or extra lowers the %. Lotus drops carry only chloride and bicarbonate, so a recipe with sulfate can't reach 100%. Lotus's own recipes are 100% with the drops Lotus's calculator gives for your batch and tip; it rounds to whole drops, so the readings can sit a little off its published numbers."
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="app-card app-panel-surface overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/70 shadow-xl backdrop-blur" data-testid="lotus-bottles-section">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-700/50 px-4 py-3 sm:px-6">
          <BatchVolume liters={batchLiters} volumeUnit={volumeUnit} onChangeLiters={onChangeLiters} setVolumeUnit={setVolumeUnit} />
          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl border border-slate-700/70 bg-slate-950/50 p-1" role="group" aria-label="Dropper tip">
              {(['straight', 'round'] as const).map(tip => (
                <button
                  key={tip}
                  type="button"
                  onClick={() => chooseTip(tip)}
                  aria-pressed={state.tip === tip}
                  data-testid={`lotus-tip-${tip}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    state.tip === tip ? 'bg-rose-400/20 text-rose-100 shadow-sm' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tip === 'straight' ? 'Straight tip' : 'Round tip'}
                </button>
              ))}
            </div>
            <HelpTip
              testId="lotus-tip-help"
              label="Which dropper tip"
              align="right"
              text="Lotus bottles came with a straight or a round dropper tip. Round-tip drops are bigger: about 0.56 Round drops do the work of one Straight drop."
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
          {LOTUS_BOTTLES.map(bottle => (
            <BottleCard
              key={bottle.id}
              bottle={bottle}
              drops={drops[bottle.id]}
              enabled={state.enabled[bottle.id]}
              perDrop={lotusHardnessPerDrop(bottle.id, state.tip, batchLiters)}
              onStep={direction => stepBottle(bottle.id, direction)}
              onCommit={value => commitBottle(bottle.id, value)}
              onToggle={() => toggleBottle(bottle.id)}
            />
          ))}
        </div>
      </section>

      <section
        ref={readingsRef}
        className="app-card app-panel-surface overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/70 px-4 py-4 shadow-xl backdrop-blur sm:px-6"
        data-testid="lotus-readings"
      >
        <div className="grid grid-cols-3 gap-2">
          <Metric label="GH" value={gh} target={targetGh} testId="lotus-gh" />
          <Metric label="KH" value={kh} target={targetKh} testId="lotus-kh" />
          <Metric label="TDS" value={tds} target={null} unit="mg/L" testId="lotus-tds" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
          {(['calcium', 'magnesium', 'potassium', 'sodium', 'bicarbonate', 'chloride', 'sulfate'] as IonId[]).map(id => {
            const value = ions[id] ?? 0;
            const target = hasTarget ? Number(targetIons[id] ?? 0) : null;
            if (value <= 0.05 && !(target && target > 0.05)) return null;
            return (
              <div key={id} className="flex items-baseline justify-between gap-2 text-xs" data-testid={`lotus-ion-${id}`}>
                <IonName ionId={id} className="font-semibold">{ION_MAP[id].formula}</IonName>
                <span className="tabular-nums text-slate-200">
                  {formatPpm(value)}
                  {target !== null && <span className="text-slate-500"> / {formatPpm(target)}</span>}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {layout === 'page' ? (
        <button
          type="button"
          onClick={() => setStepsOpen(true)}
          disabled={!anyDrops}
          data-testid="lotus-recipe-steps"
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-xl border border-emerald-200/70 bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 shadow-2xl shadow-emerald-950/60 transition hover:-translate-y-0.5 hover:bg-emerald-300 disabled:translate-y-0 disabled:opacity-40"
        >
          <ListChecks className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 text-left">
            <span className="block">Get recipe card</span>
            <span className="mt-0.5 block text-[10px] font-medium text-slate-800/75">Drops per bottle · Save as image</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setStepsOpen(true)}
          disabled={!anyDrops}
          data-testid="lotus-recipe-steps"
          className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-[15px] font-semibold text-slate-950 transition active:bg-emerald-400 disabled:opacity-40"
        >
          <ListChecks className="h-5 w-5" aria-hidden="true" /> Recipe card
        </button>
      )}

      {stepsOpen && (
        <LotusRecipeStepsModal
          recipeName={recipeName}
          drops={drops}
          tip={state.tip}
          liters={batchLiters}
          volumeUnit={volumeUnit}
          saltTargets={saltTargets}
          onClose={() => setStepsOpen(false)}
        />
      )}
    </div>
  );
}

function BatchVolume({
  liters,
  volumeUnit,
  onChangeLiters,
  setVolumeUnit,
}: {
  liters: number;
  volumeUnit: VolumeUnit;
  onChangeLiters: (value: string) => void;
  setVolumeUnit: Dispatch<SetStateAction<VolumeUnit>>;
}) {
  // As in the batch card: only the toggle recalls the other unit's last batch.
  const batches = useRef(createVolumeInputValues('1'));
  const toggleUnit = () => {
    const nextUnit = volumeUnit === 'liters' ? 'gallons' : 'liters';
    batches.current = updateVolumeInputValue(batches.current, volumeUnit, litersToVolumeInput(liters, volumeUnit));
    setVolumeUnit(nextUnit);
    onChangeLiters(String(volumeToLiters(batches.current[nextUnit], nextUnit)));
  };
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold text-cyan-100">Batch</span>
      <div className="flex h-10 w-40 items-center gap-1 rounded-xl border border-cyan-300/35 bg-gradient-to-r from-cyan-950/70 to-slate-950/70 px-1.5">
        <VolumeInput
          liters={liters}
          unit={volumeUnit}
          showStepper
          onChangeLiters={onChangeLiters}
          placeholder={volumeUnitLabel(volumeUnit)}
          ariaLabel={`Lotus batch volume in ${volumeUnitLabel(volumeUnit)}`}
          className="w-full border-0 bg-transparent px-0 py-1.5 text-center text-sm font-semibold tabular-nums text-slate-100 focus:outline-none focus:ring-0"
        />
        <span className="w-5 text-center text-[11px] font-semibold uppercase text-cyan-200/65">{volumeUnitShortLabel(volumeUnit)}</span>
      </div>
      <VolumeUnitToggle unit={volumeUnit} onToggle={toggleUnit} />
    </div>
  );
}

function BottleCard({
  bottle,
  drops,
  enabled,
  perDrop,
  onStep,
  onCommit,
  onToggle,
}: {
  bottle: LotusBottle;
  drops: number;
  enabled: boolean;
  perDrop: number;
  onStep: (direction: 1 | -1) => void;
  onCommit: (value: number | null) => void;
  onToggle: () => void;
}) {
  const salt = SALTS.find(item => item.id === bottle.saltId);
  return (
    <div
      data-testid={`lotus-bottle-${bottle.id}`}
      data-enabled={enabled ? 'true' : 'false'}
      className={`flex gap-3 rounded-2xl border p-3 transition lg:flex-col ${
        enabled ? 'border-slate-600/60 bg-slate-900/50' : 'border-slate-800 bg-slate-950/40'
      }`}
    >
      <div className={`flex shrink-0 items-center justify-center self-center rounded-xl bg-white px-3 py-2 transition lg:self-stretch ${enabled ? '' : 'opacity-40 grayscale'}`}>
        <img
          src={BOTTLE_PHOTOS[bottle.id]}
          alt={`Lotus ${bottle.label} bottle`}
          className="h-24 w-auto object-contain"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className={`text-sm font-semibold ${enabled ? 'text-white' : 'text-slate-500'}`}>{bottle.label}</div>
            <div className="text-[11px] text-slate-400">
              <SaltName saltId={bottle.saltId}>{salt?.formula}</SaltName>
              {' · '}+{perDrop >= 10 ? perDrop.toFixed(0) : perDrop.toFixed(1)} {bottle.adds === 'gh' ? 'GH' : 'KH'} a drop
            </div>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={enabled}
            aria-label={`Use Lotus ${bottle.label}`}
            data-testid={`lotus-use-${bottle.id}`}
            className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
              enabled
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-slate-700 bg-slate-950/40 text-slate-500 hover:border-indigo-300/50 hover:text-indigo-200'
            }`}
          >
            {enabled ? 'Use' : 'Not used'}
          </button>
        </div>
        <Stepper
          value={drops}
          display={value => String(Math.round(value))}
          motion="roll"
          unit={drops === 1 ? 'drop' : 'drops'}
          label={`${bottle.label} drops`}
          onStep={onStep}
          onCommit={onCommit}
          canDecrease={drops > 0}
          canIncrease={drops < LOTUS_MAX_DROPS}
          size="md"
          testId={`lotus-drops-${bottle.id}`}
        />
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  target,
  unit = 'ppm',
  testId,
}: {
  label: string;
  value: number;
  target: number | null;
  unit?: string;
  testId: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700/60 bg-slate-900/50 px-3 py-2" data-testid={testId}>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="text-lg font-semibold tabular-nums text-white" data-testid={`${testId}-value`}>{formatPpm(value)}</span>
        {target !== null
          ? <span className="text-[11px] tabular-nums text-slate-500">/ {formatPpm(target)}</span>
          : <span className="text-[10px] text-slate-500">{unit}</span>}
      </div>
    </div>
  );
}
