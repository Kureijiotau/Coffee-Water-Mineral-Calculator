import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeftRight, Calculator, ChevronLeft, ChevronRight, ExternalLink, FlaskConical, ListChecks } from 'lucide-react';
import robertAsamiLogo from '@assets/robert-asami-logo-transparent.png';
import { SALTS, getSaltColorTokens } from './waterData';
import { HelpTip } from './HelpTip';
import { US_GALLON_IN_LITERS } from './volumeUnits';
import { SaltIonBadges } from './calculatorShared';
import {
  DAYS,
  DAY5_MGCL2_TARGET,
  DAY5_NAHCO3_TARGET,
  WEEK1_INTRO,
  WEEK1_NEXT_STEPS,
  type Week1Ingredient,
  type Week1Recipe,
} from './week1GuideRecipes';

export { DAYS, equivalentSaltTarget } from './week1GuideRecipes';
export type { Week1Day, Week1Recipe } from './week1GuideRecipes';

type Week1GuideProps = {
  onApplyRecipe: (recipe: Week1Recipe) => void;
  /** Opens Concentrates with this day's recipe ready to bottle. */
  onMakeConcentrate?: (recipe: Week1Recipe) => void;
  /** Opens the app's recipe card (weigh steps, share image) for this day. */
  onOpenRecipeCard?: (recipe: Week1Recipe) => void;
};

const GUIDE_URL = 'https://www.robertasami.com/water#rasamifilter';
const STORAGE_KEY = 'watermancer.week1-guide.v1';
const NEXT_STEPS_TAB = DAYS.length + 1;
const BATCH_PRESETS = [
  { label: '1 L', liters: 1 },
  { label: '2 L', liters: 2 },
  { label: '4 L', liters: 4 },
  { label: '1 gal', liters: US_GALLON_IN_LITERS },
];

type GuideRow = Week1Ingredient & { swappable?: 'magnesium' | 'buffer'; swapped?: boolean };

type SavedGuide = { tab: number; liters: number; forms: Record<string, number> };

/** Most people own calcium chloride dihydrate, so the guide weighs that unless you pick another form. */
const DEFAULT_FORMS: Record<string, number> = { cacl2: 1 };

function readSaved(): SavedGuide {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<SavedGuide>;
    const forms = Object.fromEntries(Object.entries(saved.forms ?? {}).filter(([saltId, formIdx]) => (
      Number.isInteger(formIdx) && SALTS.find(salt => salt.id === saltId)?.hydrationForms[formIdx] !== undefined
    )));
    return {
      tab: Number.isInteger(saved.tab) && saved.tab! >= 1 && saved.tab! <= NEXT_STEPS_TAB ? saved.tab! : 1,
      liters: Number.isFinite(saved.liters) && saved.liters! > 0 ? saved.liters! : 1,
      forms: { ...DEFAULT_FORMS, ...forms },
    };
  } catch {
    return { tab: 1, liters: 1, forms: { ...DEFAULT_FORMS } };
  }
}

/** Short form names for the picker: "Anhydrous (pellets)" -> "Anhydrous". */
const shortFormLabel = (label: string) => label.replace(/\s*\(.*\)\s*$/, '');

const physicalGrams = (saltId: string, formIdx: number, anhydrousMgPerL: number) => {
  const salt = SALTS.find(item => item.id === saltId)!;
  return anhydrousMgPerL * salt.hydrationForms[formIdx].molarMass / salt.anhydrousMass / 1000;
};
const formatGrams = (grams: number) => `${grams < 1 ? grams.toFixed(3) : grams.toFixed(2)} g`;
const formatLiters = (liters: number) => {
  const preset = BATCH_PRESETS.find(item => Math.abs(item.liters - liters) < 1e-9);
  return preset ? preset.label : `${Number(liters.toFixed(2))} L`;
};

export default function Week1Guide({ onApplyRecipe, onMakeConcentrate, onOpenRecipeCard }: Week1GuideProps) {
  const [initial] = useState(readSaved);
  const [activeTab, setActiveTab] = useState(initial.tab);
  const [liters, setLiters] = useState(initial.liters);
  const [customLiters, setCustomLiters] = useState(() => (
    BATCH_PRESETS.some(item => Math.abs(item.liters - initial.liters) < 1e-9) ? '' : String(initial.liters)
  ));
  const [magnesiumSwapped, setMagnesiumSwapped] = useState(false);
  const [bufferSwapped, setBufferSwapped] = useState(false);
  // The hydration form you own, per salt; it applies to every day.
  const [forms, setForms] = useState<Record<string, number>>(initial.forms);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isNextSteps = activeTab === NEXT_STEPS_TAB;
  const day = DAYS[Math.min(activeTab, DAYS.length) - 1];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tab: activeTab, liters, forms }));
    } catch {
      // Storage can be unavailable; the guide simply opens on Day 1 next time.
    }
  }, [activeTab, forms, liters]);

  const rows: GuideRow[] = useMemo(() => day.ingredients.map(ingredient => {
    if (day.day !== 5) return ingredient;
    if (ingredient.saltId === 'mgso4') {
      return magnesiumSwapped
        ? { saltId: 'mgcl2', formIdx: 1, name: 'magnesium chloride flakes', breakdown: ingredient.breakdown,
          grams: physicalGrams('mgcl2', 1, DAY5_MGCL2_TARGET), swappable: 'magnesium', swapped: true }
        : { ...ingredient, swappable: 'magnesium' };
    }
    if (ingredient.saltId === 'khco3') {
      return bufferSwapped
        ? { saltId: 'nahco3', formIdx: 0, name: 'sodium bicarbonate', breakdown: ingredient.breakdown,
          grams: physicalGrams('nahco3', 0, DAY5_NAHCO3_TARGET), swappable: 'buffer', swapped: true }
        : { ...ingredient, swappable: 'buffer' };
    }
    return ingredient;
  }), [bufferSwapped, day, magnesiumSwapped]);

  const swapped = day.day === 5 && (magnesiumSwapped || bufferSwapped);
  const recipe = (): Week1Recipe => {
    const targets = { ...day.targets };
    const formIdx = { ...day.formIdx };
    if (day.day === 5 && magnesiumSwapped) {
      delete targets.mgso4; delete formIdx.mgso4;
      targets.mgcl2 = DAY5_MGCL2_TARGET; formIdx.mgcl2 = 1;
    }
    if (day.day === 5 && bufferSwapped) {
      delete targets.khco3; delete formIdx.khco3;
      targets.nahco3 = DAY5_NAHCO3_TARGET; formIdx.nahco3 = 0;
    }
    for (const saltId of Object.keys(formIdx)) {
      if (forms[saltId] !== undefined) formIdx[saltId] = forms[saltId];
    }
    return {
      id: `robert-asami-week1-day-${day.day}${swapped ? '-swapped' : ''}`,
      name: `${day.title}${swapped ? ' (swapped)' : ''}`,
      targets,
      formIdx,
      liters,
    };
  };

  const goTo = (tab: number, focus = false) => {
    const next = Math.max(1, Math.min(NEXT_STEPS_TAB, tab));
    setActiveTab(next);
    if (focus) tabRefs.current[next - 1]?.focus();
  };
  const onTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: activeTab + 1, ArrowLeft: activeTab - 1, Home: 1, End: NEXT_STEPS_TAB };
    if (!(event.key in moves)) return;
    event.preventDefault();
    goTo(moves[event.key], true);
  };

  const showBatch = Math.abs(liters - 1) > 1e-9;

  return (
    <section id="brewer-week1-guide" tabIndex={-1} className="scroll-mt-6 bg-slate-950/40 p-4 focus:outline-none sm:p-6" data-testid="week1-guide">
      <header className="flex flex-wrap items-center gap-3">
        <a href={GUIDE_URL} target="_blank" rel="noreferrer" aria-label="Visit Robert Asami's Week 1 water guide"
          className="rounded-lg border border-slate-600/50 bg-slate-900/60 px-2.5 py-1.5 transition hover:border-slate-400/60">
          <img src={robertAsamiLogo} alt="Robert Asami" className="block h-6 w-auto" />
        </a>
        <h2 id="week1-title" className="text-lg font-semibold text-white sm:text-xl">Rasami’s week 1 filter recipes</h2>
        <span className="ml-auto">
          <HelpTip
            testId="week1-guide-help"
            label="About these recipes"
            align="right"
            text="Use distilled or RO water. GH/KH are ppm as CaCO₃. Grams are per 1 L, as published; pick a batch to scale them."
          />
        </span>
      </header>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">{WEEK1_INTRO}</p>

      <div className="mt-4 flex items-stretch gap-1.5">
        <button type="button" onClick={() => goTo(activeTab - 1)} disabled={activeTab === 1} aria-label="Previous day"
          className="hidden w-9 shrink-0 place-items-center rounded-xl border border-slate-700/70 bg-slate-900/60 text-slate-300 transition hover:border-slate-500 disabled:opacity-30 sm:grid">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div role="tablist" aria-label="Week 1 days" onKeyDown={onTabKeyDown} className="grid min-w-0 flex-1 grid-cols-8 gap-1.5">
          {[...DAYS.map(item => ({ tab: item.day, name: `Day ${item.day}`, short: String(item.day), bottom: item.header.split(/[,/]/).slice(0, 2).join('/') })),
            { tab: NEXT_STEPS_TAB, name: 'Next steps', short: 'Next', bottom: 'steps' }].map(item => {
            const selected = activeTab === item.tab;
            return <button
              key={item.tab}
              ref={element => { tabRefs.current[item.tab - 1] = element; }}
              type="button"
              role="tab"
              id={`week1-tab-${item.tab}`}
              aria-selected={selected}
              aria-label={item.name}
              aria-controls="week1-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => goTo(item.tab)}
              data-testid={`week1-tab-${item.tab}`}
              className={`min-w-0 rounded-xl border px-1 py-2 text-center transition ${selected
                ? 'border-cyan-200/60 bg-cyan-300/15 text-white'
                : 'border-slate-700/70 bg-slate-900/50 text-slate-400 hover:border-slate-500 hover:text-slate-200'}`}
            >
              <span className="block text-sm font-semibold sm:hidden">{item.short}</span>
              <span className="hidden text-sm font-semibold sm:block">{item.name === 'Next steps' ? 'Next' : item.name}</span>
              <span className={`mt-0.5 hidden truncate text-[10px] tabular-nums sm:block ${selected ? 'text-cyan-100' : 'text-slate-500'}`}>{item.bottom}</span>
            </button>;
          })}
        </div>
        <button type="button" onClick={() => goTo(activeTab + 1)} disabled={activeTab === NEXT_STEPS_TAB} aria-label="Next day"
          className="hidden w-9 shrink-0 place-items-center rounded-xl border border-slate-700/70 bg-slate-900/60 text-slate-300 transition hover:border-slate-500 disabled:opacity-30 sm:grid">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div role="tabpanel" id="week1-panel" aria-labelledby={`week1-tab-${activeTab}`} className="mt-4 rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4 sm:p-5">
        {isNextSteps ? (
          <div data-testid="week1-next-steps">
            <h3 className="text-base font-semibold text-white">Next steps</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{WEEK1_NEXT_STEPS.opinions}</p>
            <p className="mt-3 text-sm font-semibold text-slate-200">{WEEK1_NEXT_STEPS.thingsToTryLead}</p>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-300">
              {WEEK1_NEXT_STEPS.thingsToTry.map(item => <li key={item}>{item}</li>)}
            </ul>
          </div>
        ) : <>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 id="week1-recipe-title" className="text-base font-semibold text-white sm:text-lg">{day.title}</h3>
            <span className="rounded-full border border-slate-600/60 px-2 py-0.5 text-[10px] text-slate-400">{day.subtitle}</span>
            <span className="ml-auto text-xl font-semibold tabular-nums text-cyan-100 sm:text-2xl" data-testid="week1-header">{day.header}</span>
          </div>
          <p className="mt-3 border-l-2 border-cyan-200/30 pl-3 text-sm leading-relaxed text-slate-300" data-testid="week1-description">{day.description}</p>
          {day.source && <a href={day.source.href} target="_blank" rel="noreferrer" data-testid="week1-source"
            className="mt-2 inline-flex items-center gap-1 text-xs text-cyan-200 underline decoration-cyan-200/40 underline-offset-2 hover:text-cyan-100">
            Source: {day.source.text} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>}

          <table className="mt-4 w-full text-sm" aria-label={`Day ${day.day} recipe`}>
            <thead>
              <tr className="border-b border-slate-700/60 text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-2 font-semibold">Mineral</th>
                <th className="py-2 pr-2 font-semibold">Per salt</th>
                <th className="py-2 pr-2 text-right font-semibold">1 L</th>
                {showBatch && <th className="py-2 text-right font-semibold text-cyan-200">{formatLiters(liters)}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const salt = SALTS.find(item => item.id === row.saltId)!;
                const colors = getSaltColorTokens(salt);
                // Same salt in the cup whatever the form; only the weight changes.
                const formIdx = forms[row.saltId] ?? row.formIdx;
                const grams = row.grams * salt.hydrationForms[formIdx].molarMass / salt.hydrationForms[row.formIdx].molarMass;
                const formChanged = formIdx !== row.formIdx;
                const swapLabel = row.swappable === 'magnesium'
                  ? (row.swapped ? 'Use Epsom salt instead' : 'Swap Epsom salt for magnesium chloride')
                  : (row.swapped ? 'Restore published potassium bicarbonate' : 'Optional Watermancer swap: potassium bicarbonate for sodium bicarbonate');
                return <tr key={`${row.saltId}-${row.name}`} className="border-b border-slate-800/80 last:border-b-0" data-testid={`week1-row-${row.saltId}`}>
                  <td className="py-2.5 pr-2 align-top">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {/* With a form picker beside it, the name drops "anhydrous"; the picker shows the form. */}
                      <span className="font-semibold" style={{ color: colors.primary }}>{salt.hydrationForms.length > 1 ? row.name.replace(/\s+anhydrous$/i, '') : row.name}</span>
                      {salt.hydrationForms.length > 1
                        ? <select
                          value={formIdx}
                          onChange={event => setForms(previous => ({ ...previous, [row.saltId]: Number(event.target.value) }))}
                          aria-label={`${salt.name} form`}
                          data-testid={`week1-form-${row.saltId}`}
                          className={`min-h-8 rounded-md border bg-slate-950/60 px-1 py-0.5 text-[11px] outline-none sm:min-h-0 ${formChanged ? 'border-amber-300/50 text-amber-100' : 'border-slate-700/70 text-slate-400'}`}
                        >
                          {salt.hydrationForms.map((form, index) => <option key={form.label} value={index}>{shortFormLabel(form.label)}</option>)}
                        </select>
                        : <SaltIonBadges salt={salt} className="text-[11px]" />}
                      {row.swappable && <button type="button" aria-label={swapLabel} title={swapLabel}
                        onClick={() => (row.swappable === 'magnesium' ? setMagnesiumSwapped : setBufferSwapped)(previous => !previous)}
                        className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${row.swapped
                          ? 'border-emerald-300/50 bg-emerald-400/10 text-emerald-100'
                          : 'border-slate-600/70 text-slate-300 hover:border-slate-400'}`}>
                        <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                        {row.swappable === 'magnesium' ? (row.swapped ? 'Epsom' : 'MgCl₂') : (row.swapped ? 'KHCO₃' : 'NaHCO₃')}
                      </button>}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-2 align-top tabular-nums text-slate-300">{row.breakdown}</td>
                  <td className="whitespace-nowrap py-2.5 pr-2 text-right align-top tabular-nums text-slate-100" data-testid={`week1-grams-${row.saltId}`}>
                    {formatGrams(grams)}
                    {formChanged && !row.swapped && <span className="block text-[10px] text-slate-500">Robert: {formatGrams(row.grams)} {shortFormLabel(salt.hydrationForms[row.formIdx].label).toLowerCase()}</span>}
                    {row.remark && !formChanged && <span className="block whitespace-normal text-[10px] text-slate-500">{row.remark}</span>}
                  </td>
                  {showBatch && <td className="whitespace-nowrap py-2.5 text-right align-top font-semibold tabular-nums text-cyan-100" data-testid={`week1-batch-${row.saltId}`}>{formatGrams(grams * liters)}</td>}
                </tr>;
              })}
            </tbody>
          </table>
          {day.doseNote && <p className="mt-2 text-xs italic text-slate-400">{day.doseNote}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-700/60 pt-4">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Batch size">
              {BATCH_PRESETS.map(preset => {
                const active = !customLiters && Math.abs(preset.liters - liters) < 1e-9;
                return <button key={preset.label} type="button" aria-pressed={active}
                  onClick={() => { setLiters(preset.liters); setCustomLiters(''); }}
                  className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:px-2.5 ${active
                    ? 'border-cyan-200/60 bg-cyan-300/15 text-white'
                    : 'border-slate-700/70 text-slate-400 hover:border-slate-500 hover:text-slate-200'}`}>
                  {preset.label}
                </button>;
              })}
              <label className={`flex min-h-9 items-center gap-1 rounded-lg border px-2 py-1 text-xs sm:min-h-0 ${customLiters ? 'border-cyan-200/60 bg-cyan-300/15' : 'border-slate-700/70'}`}>
                <input value={customLiters} inputMode="decimal" placeholder="Other" aria-label="Batch size in liters"
                  onChange={event => {
                    setCustomLiters(event.target.value);
                    const next = Number(event.target.value);
                    if (Number.isFinite(next) && next > 0) setLiters(next);
                  }}
                  className="w-14 self-stretch bg-transparent text-white outline-none placeholder:text-slate-500" />
                <span className="text-slate-500">L</span>
              </label>
            </div>
            <div className="ml-auto flex flex-wrap gap-2">
              <button type="button" onClick={() => onApplyRecipe(recipe())}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-cyan-200/60 bg-cyan-300 px-3.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-200">
                <Calculator className="h-4 w-4" aria-hidden="true" /> Use in Calculator
              </button>
              {onOpenRecipeCard && <button type="button" onClick={() => onOpenRecipeCard(recipe())}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-emerald-200/50 bg-emerald-400/15 px-3.5 text-xs font-bold text-emerald-50 transition hover:bg-emerald-400/25">
                <ListChecks className="h-4 w-4" aria-hidden="true" /> Recipe card
              </button>}
              {onMakeConcentrate && <button type="button" onClick={() => onMakeConcentrate(recipe())}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-fuchsia-200/40 bg-fuchsia-400/15 px-3.5 text-xs font-bold text-fuchsia-50 transition hover:bg-fuchsia-400/25">
                <FlaskConical className="h-4 w-4" aria-hidden="true" /> Make a concentrate
              </button>}
            </div>
          </div>
        </>}
      </div>
    </section>
  );
}
