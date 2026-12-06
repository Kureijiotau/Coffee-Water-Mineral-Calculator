import { useEffect, useState } from 'react';
import { BookmarkPlus, Check, ChevronDown, Droplet, RefreshCw, Trash2 } from 'lucide-react';
import { SaltName } from './ChemColor';
import {
  BOTTLE_ORIGIN_LABELS,
  MAX_BOTTLE_NAME_LENGTH,
  bottleCalibrationText,
  findOutdatedShelfBottle,
  findShelfBottleLike,
  type BottleDraft,
  type ShelfBottle,
} from './bottleShelf';
import { useBottleShelf } from './bottleShelfStore';
import { HelpTip } from './HelpTip';

type Shelf = ReturnType<typeof useBottleShelf>;

/** True when the drop weight is a guess rather than weighed. */
const dropIsGuess = (draft: Pick<BottleDraft, 'calibration' | 'dropsMeasured'>) =>
  draft.calibration ? draft.calibration.source === 'default' : !draft.dropsMeasured;

function CalibrationLine({ draft, testId }: { draft: BottleDraft; testId?: string }) {
  return (
    <span className="mt-1 block text-[10px] leading-snug text-slate-400" data-testid={testId}>
      <Droplet className="mr-1 inline h-3 w-3 align-[-2px] text-cyan-200/80" aria-hidden="true" />
      {bottleCalibrationText(draft)}
      {dropIsGuess(draft) && (
        <span className="block text-amber-200/90">Weigh drops for exact drop doses. Doses in grams don’t depend on the drop.</span>
      )}
    </span>
  );
}

/** How long "In My bottles as …" stays up after a save. */
export const SAVED_NOTE_MS = 5000;

/**
 * Saves one Concentrates bottle to My bottles, with the dropper tip and weighing
 * behind its drop. After a save it confirms for a few seconds, then gets out of
 * the way; a bottle already on the shelf shows nothing.
 */
export function SaveBottleButton({ draft, shelf, testId, className = '' }: {
  draft: BottleDraft;
  shelf: Shelf;
  testId?: string;
  className?: string;
}) {
  const [error, setError] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  useEffect(() => {
    if (!justSaved) return;
    const timer = window.setTimeout(() => setJustSaved(false), SAVED_NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [justSaved]);
  const existing = findShelfBottleLike(shelf.shelf, draft);
  const outdated = existing ? undefined : findOutdatedShelfBottle(shelf.shelf, draft);
  const save = () => {
    try {
      shelf.save(draft);
      setError('');
      setJustSaved(true);
    } catch {
      setError('My bottles is full. Delete one first.');
    }
  };
  const frame = `${className} block rounded-lg border px-2.5 py-2`;

  if (existing) {
    if (!justSaved) return null;
    return (
      <span role="status" className={`${frame} border-emerald-300/25 bg-emerald-400/[0.06]`} data-testid={testId ? `${testId}-saved` : undefined}>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-100">
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> In My bottles as “{existing.name}” · ready for the Mixer
        </span>
        <CalibrationLine draft={existing} testId={testId ? `${testId}-calibration` : undefined} />
      </span>
    );
  }

  if (outdated) {
    return (
      <span className={`${frame} border-amber-300/30 bg-amber-400/[0.06]`} data-testid={testId ? `${testId}-outdated` : undefined}>
        <span className="block text-[11px] font-semibold text-amber-100">
          “{outdated.name}” in My bottles has a different drop weight.
        </span>
        <span className="mt-0.5 block text-[10px] text-slate-400">
          Saved: {bottleCalibrationText(outdated)} (1 drop = {Number(outdated.gramsPerDrop.toFixed(4))} g)
        </span>
        <span className="mt-0.5 block text-[10px] text-slate-400">
          Now: {bottleCalibrationText(draft)} (1 drop = {Number(draft.gramsPerDrop.toFixed(4))} g)
        </span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { shelf.updateDrop(outdated.id, draft); setError(''); setJustSaved(true); }}
            data-testid={testId ? `${testId}-update` : undefined}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-emerald-200/60 bg-emerald-400 px-3 text-xs font-bold text-slate-950 transition hover:bg-emerald-300"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Update “{outdated.name}”
          </button>
          <button
            type="button"
            onClick={save}
            data-testid={testId}
            aria-label={`Save ${draft.name} to My bottles as a new bottle`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-500/70 bg-slate-900/70 px-3 text-xs font-semibold text-slate-100 transition hover:border-emerald-200/50"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" /> Save as a new bottle
          </button>
        </span>
        {error && <span role="alert" className="mt-1 block text-[10px] text-amber-200">{error}</span>}
      </span>
    );
  }

  return (
    <span className={`${frame} border-emerald-300/30 bg-emerald-400/[0.05]`}>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 text-[11px] text-slate-300">Made this bottle? Save it to dose it in the Mixer.</span>
        <button
          type="button"
          onClick={save}
          data-testid={testId}
          aria-label={`Save ${draft.name} to My bottles`}
          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-200/60 bg-emerald-400 px-3 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-950/40 transition hover:bg-emerald-300 sm:w-auto"
        >
          <BookmarkPlus className="h-4 w-4" aria-hidden="true" /> Save to My bottles
        </button>
      </span>
      <CalibrationLine draft={draft} testId={testId ? `${testId}-calibration` : undefined} />
      {error && <span role="alert" className="mt-1 block text-[10px] text-amber-200">{error}</span>}
    </span>
  );
}

function ShelfBottleRow({ bottle, onRename, onDelete }: {
  bottle: ShelfBottle;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
  const [draftName, setDraftName] = useState(bottle.name);
  const [confirming, setConfirming] = useState(false);
  const commit = () => {
    const trimmed = draftName.trim();
    if (!trimmed) setDraftName(bottle.name);
    else if (trimmed !== bottle.name) onRename(trimmed);
  };
  return (
    <li className="grid gap-2 rounded-xl border border-slate-700/60 bg-slate-950/35 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" data-testid={`shelf-bottle-${bottle.id}`}>
      <div className="min-w-0">
        <input
          value={draftName}
          maxLength={MAX_BOTTLE_NAME_LENGTH}
          onChange={event => setDraftName(event.target.value)}
          onBlur={commit}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') { setDraftName(bottle.name); event.currentTarget.blur(); }
          }}
          aria-label={`Name of bottle ${bottle.name}`}
          data-testid="shelf-bottle-name"
          className="min-h-9 w-full rounded-lg border border-transparent bg-transparent px-1 text-sm font-semibold text-slate-100 outline-none hover:border-slate-700 focus:border-cyan-300 focus:bg-slate-900/70"
        />
        <p className="mt-0.5 px-1 text-[10px] text-slate-400">
          {BOTTLE_ORIGIN_LABELS[bottle.origin]} ·{' '}
          {bottle.saltIds.map((saltId, index) => (
            <span key={saltId}>{index > 0 && ', '}<SaltName saltId={saltId} /></span>
          ))}
        </p>
        <p className="mt-0.5 px-1 text-[10px] text-slate-400" data-testid="shelf-bottle-calibration">
          {bottleCalibrationText(bottle)} · 1 drop = {Number(bottle.gramsPerDrop.toFixed(4))} g
        </p>
      </div>
      {confirming ? (
        <span className="flex items-center gap-1.5 text-[10px] text-slate-300">
          Delete?
          <button type="button" onClick={onDelete} data-testid="shelf-bottle-delete-confirm" className="min-h-8 rounded-md border border-rose-300/40 bg-rose-400/15 px-2 font-semibold text-rose-100 hover:bg-rose-400/25">Delete</button>
          <button type="button" onClick={() => setConfirming(false)} className="min-h-8 rounded-md border border-slate-600 px-2 font-semibold text-slate-300 hover:text-slate-100">Keep</button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${bottle.name} from My bottles`}
          data-testid="shelf-bottle-delete"
          className="inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-lg text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </li>
  );
}

/** My bottles in the Concentrates tab: rename or delete saved bottles. */
export function BottleShelfPanel() {
  const shelf = useBottleShelf();
  return (
    <details className="group rounded-2xl border border-cyan-300/20 bg-slate-900/60 p-4 shadow-lg sm:p-5" data-testid="bottle-shelf-panel">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 marker:hidden">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-100">My bottles</span>
          <span className="rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-cyan-100" data-testid="bottle-shelf-count">{shelf.bottles.length}</span>
          {/* A click on the tip must not open or close the panel. */}
          <span onClick={event => event.preventDefault()}>
            <HelpTip
              testId="bottle-shelf-help"
              label="My bottles explanation"
              text="Bottles saved here can be dosed in the Mixer by drops or grams. Each keeps the dropper tip and weighing behind its drop, so use the same tip when you dose by drops. Save one with the green “Save to My bottles” button under each bottle in Mix brewing water."
            />
          </span>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      {shelf.bottles.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400" data-testid="bottle-shelf-empty">No bottles yet. Use the green “Save to My bottles” button under each bottle in Mix brewing water, further down this page.</p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {shelf.bottles.map(bottle => (
            <ShelfBottleRow
              key={`${bottle.id}:${bottle.name}`}
              bottle={bottle}
              onRename={name => shelf.rename(bottle.id, name)}
              onDelete={() => shelf.remove(bottle.id)}
            />
          ))}
        </ul>
      )}
    </details>
  );
}
