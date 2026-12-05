import { useState } from 'react';
import { BookmarkPlus, Check, ChevronDown, Trash2 } from 'lucide-react';
import { SaltName } from './ChemColor';
import {
  BOTTLE_ORIGIN_LABELS,
  MAX_BOTTLE_NAME_LENGTH,
  findShelfBottleLike,
  type BottleDraft,
  type ShelfBottle,
} from './bottleShelf';
import { useBottleShelf } from './bottleShelfStore';
import { HelpTip } from './HelpTip';

type Shelf = ReturnType<typeof useBottleShelf>;

/** Saves one Concentrates bottle to My bottles, or says it is already there. */
export function SaveBottleButton({ draft, shelf, testId }: { draft: BottleDraft; shelf: Shelf; testId?: string }) {
  const [error, setError] = useState('');
  const existing = findShelfBottleLike(shelf.shelf, draft);
  if (existing) {
    return (
      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-200" data-testid={testId ? `${testId}-saved` : undefined}>
        <Check className="h-3 w-3" aria-hidden="true" /> In My bottles as “{existing.name}”
      </span>
    );
  }
  return (
    <span className="mt-1 block">
      <button
        type="button"
        onClick={() => {
          try {
            shelf.save(draft);
            setError('');
          } catch {
            setError('My bottles is full. Delete one first.');
          }
        }}
        data-testid={testId}
        aria-label={`Save ${draft.name} to My bottles`}
        className="inline-flex min-h-8 items-center gap-1 rounded-md border border-cyan-300/25 bg-cyan-400/[0.06] px-2 text-[10px] font-semibold text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-400/15"
      >
        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" /> Save to My bottles
      </button>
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
          {' '}· {bottle.dropsMeasured ? 'measured drops' : 'estimated drops'}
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
              text="Bottles saved here can be dosed in the Mixer by drops or grams. Save one with “Save to My bottles” under a bottle in Mix brewing water."
            />
          </span>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      {shelf.bottles.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400" data-testid="bottle-shelf-empty">No bottles yet. Use “Save to My bottles” under a bottle in Mix brewing water.</p>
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
