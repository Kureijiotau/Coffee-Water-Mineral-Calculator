import { useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle, Trash2, X } from 'lucide-react';
import { IonName, SaltName } from './ChemColor';
import { HelpTip } from './HelpTip';
import {
  checkDraft, draftFromReading, draftLiters, draftSaltTarget, needsBatchSize,
  type DraftField, type DraftSalt, type RecipeDraft, type ReviewedRecipe,
} from './recipeDraft';
import { hasRecipe, readRecipePicture, readRecipeText, type RecipeReading, type SaltUnit } from './recipeTextParser';
import { readPicture } from './textReader';
import { ION_MAP, SALTS, type IonId } from './waterData';

export type ReviewDestination = 'alchemist' | 'watermancer' | 'mixer' | 'water';

export interface RecipeReviewDialogProps {
  source: { picture: File } | { text: string };
  /** Where the primary button goes. The Mixer takes a recipe only as a whole. */
  from: ReviewDestination;
  /** Called with QR contents from a Watermancer card. True when one of them restored the recipe. */
  onCode: (code: string) => boolean;
  onUse: (recipe: ReviewedRecipe, destination: ReviewDestination) => void;
  onClose: () => void;
}

const MAIN_IONS: IonId[] = ['calcium', 'magnesium', 'sodium', 'potassium', 'chloride', 'sulfate', 'bicarbonate'];
const UNIT_LABELS: Record<SaltUnit, string> = {
  g: 'g', mg: 'mg', 'g/L': 'g/L', 'mg/L': 'mg/L', ppm: 'ppm (anhydrous)',
};
const CONCENTRATE_TDS = 1500;

const field = 'min-h-9 rounded-lg border bg-slate-950/50 px-2 text-sm text-slate-100 outline-none transition focus:border-sky-300/70';
const tone = (check: boolean) => (check ? 'border-amber-300/70 ring-1 ring-amber-300/30' : 'border-slate-600/60');

function nameFromFile(file: File): string {
  const name = file.name.replace(/(?:\.water)?\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
  // A camera's or screenshot's file name is no name; a blank one is filled in on saving.
  return /^(?:img|image|screenshot|screen shot|photo|dsc|pxl|\d)/i.test(name) ? '' : name;
}

export default function RecipeReviewDialog({ source, from, onCode, onUse, onClose }: RecipeReviewDialogProps) {
  const picture = 'picture' in source ? source.picture : null;
  const [pictureUrl, setPictureUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [reading, setReading] = useState<RecipeReading | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const callbacks = useRef({ onCode, onClose });
  callbacks.current = { onCode, onClose };

  useEffect(() => {
    if (!picture) return;
    const url = URL.createObjectURL(picture);
    setPictureUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [picture]);

  useEffect(() => {
    const controller = new AbortController();
    const show = (found: RecipeReading, name: string) => {
      setReading(found);
      setDraft(draftFromReading(found, name));
    };
    if ('text' in source) {
      show(readRecipeText(source.text), '');
      return;
    }
    readPicture(source.picture, setProgress, controller.signal).then(({ lines, codes }) => {
      if (controller.signal.aborted) return;
      if (codes.some(code => callbacks.current.onCode(code))) {
        callbacks.current.onClose();
        return;
      }
      show(readRecipePicture(lines), nameFromFile(source.picture));
    }).catch(() => {
      if (controller.signal.aborted) return;
      setFailed(true);
      show(readRecipeText(''), nameFromFile(source.picture));
    });
    return () => controller.abort(new Error('closed'));
  }, [source]);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') callbacks.current.onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const check = useMemo(() => (draft ? checkDraft(draft) : null), [draft]);
  const patch = (change: Partial<RecipeDraft>) => setDraft(current => (current ? { ...current, ...change } : current));
  const patchSalt = (index: number, change: Partial<DraftSalt>, settles: DraftField) => setDraft(current => (current ? {
    ...current,
    salts: current.salts.map((item, at) => (at === index
      ? { ...item, ...change, check: item.check.filter(name => name !== settles) }
      : item)),
  } : current));

  const hasSalts = Boolean(check && Object.keys(check.recipe.salts).length);
  const hasIons = Boolean(check && Object.values(check.recipe.ions).some(value => (value ?? 0) > 0));
  const ready = Boolean(check?.saltsReady);
  const batchMissing = Boolean(draft && needsBatchSize(draft));
  const ionIds = draft
    ? [...MAIN_IONS, ...(Object.keys(draft.ions) as IonId[]).filter(id => !MAIN_IONS.includes(id))]
    : MAIN_IONS;

  const destinations: { id: ReviewDestination; label: string; enabled: boolean }[] = from === 'mixer'
    ? [{ id: 'mixer', label: 'Add to mix', enabled: ready && hasIons }]
    : from === 'water'
      ? [{ id: 'water', label: 'Fill in the water', enabled: ready && hasIons }]
      : [
      { id: 'alchemist', label: 'Open in Alchemist', enabled: ready && hasSalts },
      { id: 'watermancer', label: 'Open in Watermancer', enabled: ready && hasIons },
    ];
  const primary = destinations.find(item => item.id === from && item.enabled) ?? destinations.find(item => item.enabled);

  const notes: { key: string; warn: boolean; text: string }[] = [];
  if (reading && draft && check) {
    if (failed) notes.push({ key: 'failed', warn: true, text: 'This picture would not open here. Type the recipe in, or try another picture.' });
    else if (!hasRecipe(reading)) notes.push({ key: 'empty', warn: true, text: 'No amounts could be read. Type them in, or try a closer, sharper picture.' });
    if (batchMissing) notes.push({ key: 'batch', warn: true, text: 'How much water are these weights for? Set the batch size.' });
    if (reading.unsupported.length) {
      notes.push({ key: 'unsupported', warn: true, text: `Left out, not in the app: ${reading.unsupported.join(', ')}.` });
    }
    if (check.tooHigh.length) {
      const { id, fromSalts, read } = check.tooHigh[0];
      notes.push({
        key: 'high',
        warn: true,
        text: `These salts give ${ION_MAP[id].name.toLowerCase()} ${fromSalts.toFixed(1)}, but the recipe says ${read}. Check the amounts, crystal form and batch size.`,
      });
    }
    if (reading.tds !== null && check.tds > 0 && Math.abs(check.tds - reading.tds) > Math.max(5, reading.tds * 0.12)) {
      notes.push({
        key: 'tds',
        warn: true,
        text: `The recipe says TDS ${Number(reading.tds.toFixed(1))}, but this adds up to ${check.tds.toFixed(0)}. Look for a missing or misread number.`,
      });
    }
    if (check.tds > CONCENTRATE_TDS || (reading.mentionsConcentrate && reading.salts.length > 0)) {
      notes.push({ key: 'concentrate', warn: true, text: 'This looks like a concentrate, not brewing water. Use the amounts for the finished water.' });
    }
    if (Object.keys(check.recipe.baseIons).length) {
      notes.push({ key: 'base', warn: false, text: 'The salts don’t explain all the ions, so the rest comes in as source water.' });
    }
    if (!hasSalts && hasIons && MAIN_IONS.some(id => !draft.ions[id]?.trim())) {
      notes.push({ key: 'blank', warn: false, text: 'Ions left blank count as 0.' });
    }
    if (reading.kh !== null && !reading.salts.length && !reading.ions.bicarbonate) {
      notes.push({ key: 'kh', warn: false, text: `KH ${Number(reading.kh.toFixed(1))} is filled in as bicarbonate.` });
    }
    if (reading.gh !== null && !hasSalts && !reading.ions.calcium && !reading.ions.magnesium) {
      notes.push({ key: 'gh', warn: false, text: `GH ${Number(reading.gh.toFixed(1))} doesn’t say how much is calcium or magnesium. Split it yourself.` });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-4"
      role="presentation"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-review-title"
        data-testid="recipe-review"
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-sky-400/25 bg-slate-800 shadow-2xl outline-none sm:max-h-[calc(100dvh-2rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-700/50 px-4 py-3 sm:px-5">
          <h2 id="recipe-review-title" className="flex items-center gap-2 text-base font-semibold text-slate-100">
            Check the recipe
            <HelpTip
              testId="recipe-review-help"
              label="About this screen"
              align="left"
              text="Read on your own device; nothing is sent anywhere. Amber marks what was hard to read or had to be assumed. Anything not found stays blank."
            />
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-100">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 sm:p-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <div className="min-w-0 md:sticky md:top-0 md:self-start">
            {picture ? (
              <a href={pictureUrl ?? undefined} target="_blank" rel="noreferrer" aria-label="Open the picture full size" className="relative block overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950/60">
                {pictureUrl && !failed && (
                  <img src={pictureUrl} alt="The recipe being imported" className="mx-auto max-h-[34dvh] w-auto max-w-full object-contain md:max-h-[68dvh]" />
                )}
              </a>
            ) : (
              <pre className="max-h-[34dvh] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-700/60 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300 md:max-h-[68dvh]">
                {'text' in source ? source.text : ''}
              </pre>
            )}
          </div>

          {!draft || !check ? (
            <div role="status" className="flex min-h-40 flex-col items-center justify-center gap-3 text-sm text-slate-300">
              <LoaderCircle className="h-6 w-6 animate-spin text-sky-300 motion-reduce:animate-none" aria-hidden="true" />
              {progress > 0 ? `Reading ${Math.round(progress * 100)}%` : 'Reading the picture'}
            </div>
          ) : (
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <label className="min-w-40 flex-1 text-xs text-slate-400">
                  Name
                  <input value={draft.name} onChange={event => patch({ name: event.target.value })} data-testid="review-name" className={`${field} ${tone(false)} mt-1 w-full`} />
                </label>
                <div className="text-xs text-slate-400">
                  <label htmlFor="review-volume">Batch size</label>
                  <div className="mt-1 flex gap-1">
                    <input
                      id="review-volume"
                      inputMode="decimal"
                      value={draft.volume}
                      onChange={event => patch({ volume: event.target.value })}
                      data-testid="review-volume"
                      className={`${field} ${tone(batchMissing)} w-20`}
                    />
                    <select
                      aria-label="Batch size unit"
                      value={draft.volumeUnit}
                      onChange={event => patch({ volumeUnit: event.target.value as RecipeDraft['volumeUnit'] })}
                      className={`${field} ${tone(false)}`}
                    >
                      <option value="liters">L</option>
                      <option value="gallons">gal</option>
                    </select>
                  </div>
                </div>
              </div>

              <section aria-label="Salts">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Salts</h3>
                <ul className="mt-2 space-y-2">
                  {draft.salts.map((item, index) => {
                    const info = SALTS.find(candidate => candidate.id === item.saltId)!;
                    const target = draftSaltTarget(item, draftLiters(draft));
                    return (
                      <li key={item.saltId} data-testid={`review-salt-${item.saltId}`} className="rounded-xl border border-slate-700/60 bg-slate-900/40 p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <SaltName saltId={item.saltId} className="text-sm font-semibold" />
                          <span className="flex items-center gap-2 text-xs tabular-nums text-slate-400">
                            {target === null ? '' : `${Number(target.toFixed(1))} ppm`}
                            <button
                              type="button"
                              aria-label={`Remove ${info.name}`}
                              onClick={() => patch({ salts: draft.salts.filter((_, at) => at !== index) })}
                              className="rounded p-1 text-slate-500 transition hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <input
                            aria-label={`${info.name} amount`}
                            inputMode="decimal"
                            value={item.amount}
                            onChange={event => patchSalt(index, { amount: event.target.value }, 'amount')}
                            className={`${field} ${tone(item.check.includes('amount') || !item.amount.trim())} w-24 tabular-nums`}
                          />
                          <select
                            aria-label={`${info.name} unit`}
                            value={item.unit}
                            onChange={event => patchSalt(index, { unit: event.target.value as SaltUnit }, 'unit')}
                            className={`${field} ${tone(!item.unit)}`}
                          >
                            {!item.unit && <option value="">unit?</option>}
                            {(Object.keys(UNIT_LABELS) as SaltUnit[]).map(unit => <option key={unit} value={unit}>{UNIT_LABELS[unit]}</option>)}
                          </select>
                          {info.hydrationForms.length > 1 && (
                            <select
                              aria-label={`${info.name} crystal form`}
                              value={item.formIdx}
                              onChange={event => patchSalt(index, { formIdx: Number(event.target.value) }, 'form')}
                              onBlur={() => patchSalt(index, {}, 'form')}
                              className={`${field} ${tone(item.check.includes('form'))} min-w-0 basis-full sm:flex-1 sm:basis-0`}
                            >
                              {info.hydrationForms.map((form, at) => <option key={form.label} value={at}>{form.label}</option>)}
                            </select>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <select
                  aria-label="Add a salt"
                  value=""
                  data-testid="review-add-salt"
                  onChange={event => {
                    const info = SALTS.find(item => item.id === event.target.value);
                    if (!info) return;
                    patch({ salts: [...draft.salts, { saltId: info.id, amount: '', unit: draft.salts[0]?.unit || 'g', formIdx: info.defaultFormIdx ?? 0, check: [] }] });
                  }}
                  className="mt-2 min-h-9 rounded-lg border border-dashed border-slate-600 bg-transparent px-2 text-xs text-slate-300"
                >
                  <option value="">+ Add a salt</option>
                  {SALTS.filter(info => !draft.salts.some(item => item.saltId === info.id)).map(info => (
                    <option key={info.id} value={info.id}>{info.name}</option>
                  ))}
                </select>
              </section>

              <section aria-label="Ions in the finished water">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ions in the finished water, mg/L</h3>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ionIds.map(id => (
                    <label key={id} className="text-xs">
                      <IonName ionId={id} />
                      <input
                        inputMode="decimal"
                        value={draft.ions[id] ?? ''}
                        placeholder={hasSalts ? (check.recipe.ions[id] ?? 0).toFixed(1) : ''}
                        onChange={event => patch({
                          ions: { ...draft.ions, [id]: event.target.value },
                          checkIons: draft.checkIons.filter(item => item !== id),
                        })}
                        data-testid={`review-ion-${id}`}
                        className={`${field} ${tone(draft.checkIons.includes(id))} mt-1 w-full tabular-nums placeholder:text-slate-600`}
                      />
                    </label>
                  ))}
                </div>
              </section>

              {notes.length > 0 && (
                <ul className="space-y-1 text-xs leading-relaxed" data-testid="review-notes">
                  {notes.map(note => <li key={note.key} className={note.warn ? 'text-amber-200' : 'text-slate-400'}>{note.text}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-700/50 px-4 py-3 sm:px-5">
          <button type="button" onClick={onClose} className="hidden min-h-10 rounded-lg px-4 text-sm text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-200 sm:block">
            Cancel
          </button>
          {destinations.map(item => (
            <button
              key={item.id}
              type="button"
              disabled={!item.enabled}
              data-testid={`review-use-${item.id}`}
              onClick={() => {
                if (!check) return;
                onUse(reading?.tds ? { ...check.recipe, statedTds: reading.tds } : check.recipe, item.id);
              }}
              className={`min-h-10 rounded-lg border px-3 text-sm sm:px-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${item.id === primary?.id
                ? 'border-sky-300/60 bg-sky-400/20 text-sky-50 hover:bg-sky-400/30'
                : 'border-slate-600 bg-slate-900/60 text-slate-300 hover:border-slate-400'}`}
            >
              {item.label}
            </button>
          ))}
        </footer>
      </div>
    </div>
  );
}
