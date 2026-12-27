import { useRef, useState, type CSSProperties, type FormEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ChevronDown, Coffee, Droplets, LockKeyhole, Send, X } from 'lucide-react';
import { BREW_METHODS } from './brewMethods';
import { IonName, SaltName, WaterWord } from './ChemColor';
import { formatLiveIonPpm } from './compactDockReadings';
import { brewMethodTone } from './coffeeGradeColors';
import { BrewMethodIcon } from './GradingIcons';
import { HelpTip } from './HelpTip';
import {
  captureTasteRecipe, checkTasteRecipe, checkTasteSubmission, INTENSITIES, ROAST_LEVELS, SENSES,
  type Sense, type TasteRecipe, type TasteRecipeInput, type TasteSubmission,
} from './tasteFeedback';
import { IONS, SALTS } from './waterData';

const api = import.meta.env.VITE_API_URL ?? '';
const preview = import.meta.env.DEV && !api;
const field = 'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-600/80 bg-slate-950/60 px-3 py-2 text-base font-normal text-slate-100 placeholder:text-slate-500 focus:border-cyan-300/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/15 sm:text-sm';
const label = 'block text-[13px] font-semibold text-slate-300';
const primary = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400';
const colors: Record<Sense, string> = {
  sweetness: '#fb82b6', juiciness: '#ff966e', acidity: '#f9d253', body: '#73b5ff',
  dryness: '#e2d6be', bitterness: '#d4a373', clarity: '#a5f3fc',
};
// The inbox also shows senses the form has dropped (aroma), so these take any name.
export const senseTitle = (sense: string) => sense[0].toUpperCase() + sense.slice(1);
const title = senseTitle;
export const senseColor = (sense: string) => colors[sense as Sense] ?? '#cbd5e1';
const amount = (value: number) => value > 0 && value < 0.001 ? '<0.001' : Number(value.toFixed(3)).toString();
const volume = (ml: number) => ml >= 1000 ? amount(ml / 1000) + ' L' : amount(ml) + ' mL';

export function RecipeDetails({ recipe }: { recipe: TasteRecipe }) {
  const { batchMl, pureWaterMl, waters, salts, finalIons, silicaDrops } = recipe;
  return (
    <details className="group mt-2 rounded-xl border border-cyan-300/15 bg-cyan-400/[0.045] text-xs text-slate-300">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 font-medium text-cyan-100 hover:text-cyan-200 [&::-webkit-details-marker]:hidden">
        <Droplets className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden />
        <span>{volume(batchMl)} batch · Ingredients &amp; ions</span>
        <ChevronDown className="ml-auto h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 px-3 pb-3 tabular-nums">
        {waters.map((water, index) => (
          <div className="contents" key={index}>
            <dt className="break-words"><WaterWord>{water.name || 'Mineral water'}</WaterWord></dt>
            <dd className="text-right">{volume(water.volumeMl)}</dd>
          </div>
        ))}
        {pureWaterMl > 0.000001 && <>
          <dt>RO / distilled <WaterWord /></dt><dd className="text-right">{volume(pureWaterMl)}</dd>
        </>}
        {salts.map(({ id, formIdx, mg }) => (
          <div className="contents" key={id}>
            <dt><SaltName saltId={id} /><span className="block text-[11px] text-slate-400">{SALTS.find(s => s.id === id)?.hydrationForms[formIdx].label}</span></dt>
            <dd className="text-right">{amount(mg)} mg</dd>
          </div>
        ))}
        {silicaDrops > 0 && <><dt>Silica</dt><dd className="text-right">{silicaDrops} drops</dd></>}
      </dl>
      <div className="mx-3 border-t border-slate-600/60 py-3">
        <div className="mb-2 font-semibold">Final ions · mg/L</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 tabular-nums">
          {IONS.filter(ion => finalIons[ion.id] > 0).map(({ id }) => (
            <div key={id} className="flex justify-between gap-1"><IonName ionId={id} formula />{formatLiveIonPpm(finalIons[id])}</div>
          ))}
        </div>
      </div>
    </details>
  );
}

function IntensitySlider({ sense, value, choose }: { sense: Sense; value?: number; choose: (value: number) => void }) {
  const color = colors[sense];
  const last = INTENSITIES.length - 1;
  const text = value === undefined ? 'Not set' : INTENSITIES[value];
  return (
    <div className="md:mb-3 md:last:mb-0">
      <span className="flex items-center justify-between gap-2 text-[13px] font-semibold">
        <span style={{ color }}>{title(sense)}</span>
        <span className={value === undefined ? 'text-xs font-normal text-slate-400' : 'text-xs text-slate-200'}>{text}</span>
      </span>
      <input
        type="range" min={0} max={last} step={1} value={value ?? 0}
        aria-label={title(sense)} aria-valuetext={text} data-unset={value === undefined ? '' : undefined}
        className="cva-range block h-10 w-full cursor-pointer rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
        style={{
          '--cva-muted': color + '55',
          '--cva-active': value === undefined ? '#475569' : color,
          '--cva-progress': ((value ?? 0) / last) * 100 + '%',
        } as CSSProperties}
        onChange={event => choose(event.currentTarget.valueAsNumber)}
        // A deliberate tap or key at the minimum doesn't fire a change event.
        onPointerUp={event => {
          if (event.button === 0 && value === undefined) choose(event.currentTarget.valueAsNumber);
        }}
        onKeyDown={event => {
          if (value === undefined && ['Home', 'ArrowLeft', 'ArrowDown', ' '].includes(event.key)) {
            event.preventDefault();
            choose(0);
          }
        }}
      />
    </div>
  );
}

function BrewMethods({ method, choose }: { method: string; choose: (method: string) => void }) {
  return (
    <fieldset>
      <legend className={label}>Brew method</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {BREW_METHODS.map(item => {
          const tone = brewMethodTone(item)!;
          const active = method === item;
          return (
            <label key={item} className="flex-auto cursor-pointer">
              <input className="peer sr-only" type="radio" name="method" required checked={active} onChange={() => choose(item)} value={item} />
              <span
                className="relative flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors hover:brightness-125 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan-200"
                style={{
                  color: active ? tone.selectedText : tone.text,
                  backgroundColor: active ? tone.selectedFill : tone.fill,
                  borderColor: active ? tone.selectedBorder : tone.border,
                  boxShadow: active ? '0 0 0 1px ' + tone.selectedBorder : undefined,
                }}
              >
                <BrewMethodIcon method={item} className="h-4 w-4 shrink-0" />{item}
                {active && <Check className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-cyan-200 p-0.5 text-slate-950" aria-hidden />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

type Props = { input: TasteRecipeInput; onClose: () => void };

export default function TasteFeedbackDialog({ input, onClose }: Props) {
  const [recipe] = useState(() => checkTasteRecipe(captureTasteRecipe(input)));
  const [name, setName] = useState(input.name);
  const [grinder, setGrinder] = useState('');
  const [method, setMethod] = useState('');
  const [roast, setRoast] = useState('');
  const [notes, setNotes] = useState('');
  const [intensities, setIntensities] = useState<Partial<Record<Sense, number>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<TasteSubmission | null>(null);
  const previous = useRef<{ body: string; id: string } | null>(null);
  const trigger = useRef(document.activeElement);
  const heading = useRef<HTMLHeadingElement>(null);
  const answered = SENSES.filter(sense => intensities[sense] !== undefined).length;
  const complete = recipe.ok && name.trim() && grinder.trim() && method && roast && answered === SENSES.length;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!complete || busy || !recipe.ok) return;
    const draft = { name, grinder, method, roast, notes, intensities, recipe: recipe.value };
    const body = JSON.stringify(draft);
    if (previous.current?.body !== body) {
      // A local phone preview over HTTP has no randomUUID and never reaches the API.
      previous.current = { body, id: preview ? '00000000-0000-4000-8000-000000000000' : crypto.randomUUID() };
    }
    const checked = checkTasteSubmission({ ...draft, id: previous.current.id });
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    const { prediction: _prediction, ...submission } = checked.value;
    setError('');
    if (preview) {
      setReceipt(submission);
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(api + '/api/taste-feedback', {
        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submission), signal: AbortSignal.timeout(15000),
      });
      if (response.status === 204) setReceipt(submission);
      else if (response.status === 400) setError('Check the recipe and brew details, then try again.');
      else setError('Couldn’t confirm delivery. Your answers are here to retry.');
    } catch {
      setError('Check your connection and try again. Your answers are still here.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-[3px]" />
        <Dialog.Content
          className={'fixed left-1/2 top-1/2 z-[111] flex max-h-[94dvh] w-[calc(100%-1rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-slate-600/75 bg-[#101b30] text-slate-100 shadow-2xl outline-none ' + (recipe.ok && !receipt ? 'max-w-[810px]' : 'max-w-md')}
          onOpenAutoFocus={event => { event.preventDefault(); heading.current?.focus(); }}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (trigger.current instanceof HTMLElement) trigger.current.focus({ preventScroll: true });
          }}
        >
          <header className="flex shrink-0 items-center gap-3 border-b border-slate-700/80 bg-gradient-to-r from-cyan-400/[0.07] to-transparent p-4 sm:px-6 sm:py-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200 max-[370px]:hidden">
              <Coffee className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <Dialog.Title ref={heading} tabIndex={-1} className="text-lg font-bold leading-tight tracking-tight outline-none sm:text-xl">
                {receipt ? (preview ? 'Submission preview' : 'Thanks for sharing') : 'How did it taste?'}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-snug text-slate-300">
                {receipt ? (preview ? 'Nothing was sent or saved.' : 'Your tasting was sent privately to the Watermancer owner.')
                  : 'Help improve the taste cup with your brew.'}
              </Dialog.Description>
            </div>
            <Dialog.Close disabled={busy} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-700/50 hover:text-white">
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </header>
          {!recipe.ok || receipt ? (
            <div className="overflow-y-auto p-5" role="status">
              {!recipe.ok && <p className="text-sm leading-relaxed text-slate-300">{recipe.error}</p>}
              {receipt && preview && (
                <div className="break-words">
                  <h3 className="font-semibold">{receipt.name}</h3>
                  <p className="mt-1 text-sm text-slate-300">{receipt.method} · {receipt.grinder} · {receipt.roast} roast</p>
                  <RecipeDetails recipe={receipt.recipe} />
                  <dl className="my-4 space-y-2 text-sm">
                    {SENSES.map(sense => (
                      <div key={sense} className="flex justify-between">
                        <dt style={{ color: colors[sense] }}>{title(sense)}</dt>
                        <dd>{INTENSITIES[receipt.intensities[sense]]}</dd>
                      </div>
                    ))}
                  </dl>
                  {receipt.notes && <p className="whitespace-pre-wrap text-sm text-slate-300">{receipt.notes}</p>}
                </div>
              )}
              <div className="mt-5 flex items-center justify-end gap-4">
                {preview && receipt && <button className="text-sm font-semibold text-cyan-200" onClick={() => setReceipt(null)}>Edit</button>}
                <Dialog.Close className={primary}>{receipt ? 'Done' : 'Back to calculator'}</Dialog.Close>
              </div>
            </div>
          ) : (
            <form className="flex min-h-0 flex-col" onSubmit={submit}>
              <div className="min-h-0 overflow-y-auto overscroll-contain">
                <fieldset disabled={busy} className="grid min-w-0 gap-5 p-4 md:grid-cols-2 md:gap-x-6 md:gap-y-4 md:p-6">
                  <div className="min-w-0 space-y-4">
                    <div>
                      <label className={label}>Recipe name
                        <input className={field} required value={name} maxLength={120} onChange={event => setName(event.target.value)} placeholder="Name your recipe" />
                      </label>
                      <RecipeDetails recipe={recipe.value} />
                    </div>
                    <BrewMethods method={method} choose={setMethod} />
                    <div className="grid grid-cols-[1.15fr_1fr] gap-3 max-[360px]:grid-cols-1">
                      <label className={label}>Grinder
                        <input required className={field} value={grinder} maxLength={120} onChange={event => setGrinder(event.target.value)} placeholder="Make and model" />
                      </label>
                      <label className={label}>Roast level
                        <select required className={field + ' [color-scheme:dark]'} value={roast} onChange={event => setRoast(event.target.value)}>
                          <option value="" disabled>Select roast</option>
                          {ROAST_LEVELS.map(level => <option key={level}>{level}</option>)}
                        </select>
                      </label>
                    </div>
                  </div>
                  <section aria-label="Intensity" className="min-w-0 border-t border-slate-700/80 pt-4 md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">Intensity</h3>
                      <HelpTip label="About intensity" testId="taste-intensity-help" align="right"
                        text="Choose how much you perceived, from not perceptible to very strong. Body is the weight in your mouth. Clarity is how clean and distinct the flavors are." />
                      <span className="ml-auto text-xs tabular-nums text-slate-400" aria-live="polite">{answered} of {SENSES.length} set</span>
                    </div>
                    <div className="mb-3 mt-1 flex justify-between text-[11px] text-slate-400">
                      <span>Not perceptible</span><span>Very strong</span>
                    </div>
                    {SENSES.map(sense => (
                      <IntensitySlider key={sense} sense={sense} value={intensities[sense]}
                        choose={value => setIntensities(current => ({ ...current, [sense]: value }))} />
                    ))}
                  </section>
                  <label className={label + ' md:col-start-1 md:row-start-2'}>Notes <span className="font-normal text-slate-400">(optional)</span>
                    <textarea className={field + ' min-h-20 resize-y'} rows={3} maxLength={1500} value={notes} onChange={event => setNotes(event.target.value)} placeholder="Anything else about this cup?" />
                  </label>
                </fieldset>
              </div>
              <footer className="shrink-0 border-t border-slate-700/80 bg-slate-950/25 px-4 py-3 sm:px-6 sm:py-4">
                {error && <p className="mb-2 text-sm text-rose-300" role="alert">{error}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs text-slate-400">
                    <LockKeyhole className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    {preview ? 'Local preview only' : 'Private to the Watermancer owner'}
                  </p>
                  <button className={primary + ' max-[480px]:w-full'} disabled={!complete || busy}>
                    {!preview && <Send className="h-4 w-4" aria-hidden />}
                    {busy ? 'Sending…' : preview ? 'Preview submission' : 'Send tasting'}
                  </button>
                </div>
              </footer>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
