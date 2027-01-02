// Batch size and mineral waters. Every change goes through App's own water handlers, so the readings are the full
// site's. A mineral water is part of the recipe unless "Water covers the recipe" is on (then the salts are cut back).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Droplet, FileUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ION_MAP, type IonId } from '../waterData';
import { EMPIRICAL_WATERS } from '../empiricalWaters';
import { newLocalWaterId, type LocalWater } from '../localWaters';
import { metadataToNumbers, metadataToStrings, type CommunityWater } from '../calculatorScreenShared';
import { RECIPE_IMPORT_ACCEPT } from '../recipeImport';
import { litersToVolumeInput, volumeToLiters } from '../calculatorControls';
import { createVolumeInputValues, updateVolumeInputValue, type VolumeUnit } from '../volumeUnits';
import type { MineralWaterEntry } from '../watermancerSolver';
import { HelpTip } from '../HelpTip';
import type { PhoneStudioModel, PhoneWaterInput } from './phoneModel';
import { formatAmount, formatIon, stepBatch, stepWaterMl } from './phoneFormat';
import { MAIN_IONS, shortIonLabel } from './PhoneReadings';
import { Sheet, Stepper } from './ui';

const numeric = (value: string | undefined) => {
  const parsed = parseFloat(value ?? '');
  return Number.isFinite(parsed) ? parsed : 0;
};

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
const matches = (name: string, query: string) => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const text = fold(name);
  return words.every(word => text.includes(word));
};

/** The ions a water is known for, biggest first. */
function IonSummary({ ions, limit = 4 }: { ions: Partial<Record<string, number>>; limit?: number }) {
  const ranked = MAIN_IONS
    .map(id => ({ id, value: Number(ions[id] ?? 0) }))
    .filter(item => item.value > 0.05)
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
  if (ranked.length === 0) return <span className="text-[12px] text-slate-500">No ions yet</span>;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-0.5 text-[12px] tabular-nums">
      {ranked.map(item => (
        <span key={item.id} style={{ color: ION_MAP[item.id].color.foreground }}>
          {shortIonLabel(item.id)} {formatAmount(item.value, 1)}
        </span>
      ))}
    </span>
  );
}

const entryIons = (entry: MineralWaterEntry) => Object.fromEntries(
  Object.entries(entry.ions).map(([id, value]) => [id, numeric(value)]),
) as Partial<Record<string, number>>;

const toWaterInput = (water: { name: string; ions: Record<string, number>; metadata?: LocalWater['metadata'] }, sourceLocalId: string): PhoneWaterInput => ({
  name: water.name || undefined,
  ions: Object.fromEntries(
    Object.entries(water.ions).filter(([, value]) => Number(value) > 0).map(([id, value]) => [id, String(value)]),
  ) as Partial<Record<IonId, string>>,
  metadata: water.metadata ? metadataToStrings(water.metadata) : undefined,
  sourceLocalId,
});

function BatchCard({ model }: { model: PhoneStudioModel }) {
  const { liters, unit } = model.batch;
  const remembered = useRef(createVolumeInputValues('1'));
  const shown = numeric(litersToVolumeInput(liters, unit));
  const setShown = (value: number | null) => {
    if (value === null || !(value > 0)) return;
    model.actions.changeLiters(String(volumeToLiters(formatAmount(value, 4), unit)));
  };
  const switchUnit = (next: VolumeUnit) => {
    if (next === unit) return;
    // Like the full site: each unit keeps its own last batch, so flipping back and forth is lossless.
    remembered.current = updateVolumeInputValue(remembered.current, unit, litersToVolumeInput(liters, unit));
    model.actions.changeUnit(next);
    model.actions.changeLiters(String(volumeToLiters(remembered.current[next], next)));
  };
  return (
    <div className="rounded-[26px] border border-white/[0.06] bg-slate-800/70 p-3.5" data-testid="phone-batch">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-white">
          <Droplet className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          Batch
        </span>
        <div className="flex rounded-full bg-slate-900/80 p-1" role="group" aria-label="Volume unit">
          {(['liters', 'gallons'] as const).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => switchUnit(option)}
              aria-pressed={unit === option}
              className={`h-8 min-w-12 rounded-full px-3 text-[13px] font-semibold transition-colors ${unit === option ? 'bg-cyan-500 text-slate-950' : 'text-slate-400'}`}
            >
              {option === 'liters' ? 'L' : 'gal'}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2">
        <Stepper
          value={shown}
          display={value => formatAmount(value, 3)}
          unit={unit === 'liters' ? 'L' : 'gal'}
          label="Batch volume"
          onStep={direction => setShown(stepBatch(shown, direction))}
          onCommit={setShown}
          canDecrease={shown > 0.25}
          size="md"
          accent="cyan"
          testId="phone-batch-volume"
        />
      </div>
    </div>
  );
}

function WaterCard({
  entry,
  batchMl,
  onVolume,
  onEdit,
  highlight,
}: {
  entry: MineralWaterEntry;
  batchMl: number;
  onVolume: (ml: number) => void;
  onEdit: () => void;
  highlight: boolean;
}) {
  const ml = numeric(entry.volumeMl);
  const max = Math.max(batchMl, ml, 1);
  const cardRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (highlight) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlight]);
  return (
    <li
      ref={cardRef}
      className={`phone-card-in rounded-[26px] border bg-slate-800/70 p-3.5 ${highlight ? 'phone-pulse border-cyan-400/50' : 'border-white/[0.06]'}`}
      data-testid="phone-water"
      data-water-id={entry.id}
    >
      <button type="button" onClick={onEdit} className="flex w-full items-start gap-3 rounded-2xl text-left active:bg-white/[0.03]" aria-label={`Edit ${entry.name || 'water'}`}>
        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15">
          <Droplet className="h-[18px] w-[18px] text-cyan-300" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-white">{entry.name.trim() || 'Unnamed water'}</span>
          <IonSummary ions={entryIons(entry)} />
        </span>
        <Pencil className="mt-1 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      </button>
      <div className="mt-2.5">
        <Stepper
          value={ml}
          display={value => formatAmount(value, 0)}
          unit="mL"
          label={`${entry.name || 'Water'} amount`}
          onStep={direction => onVolume(stepWaterMl(ml, direction, batchMl))}
          onCommit={value => onVolume(value ?? 0)}
          canDecrease={ml > 0}
          canIncrease={ml < batchMl}
          size="md"
          accent="cyan"
          motion="roll"
          testId={`phone-water-volume-${entry.id}`}
        />
        <input
          type="range"
          min={0}
          max={max}
          step={1}
          value={Math.min(ml, max)}
          onChange={event => onVolume(Number(event.target.value))}
          aria-label={`${entry.name || 'Water'} amount in mL`}
          className="phone-range mt-1 w-full"
          style={{ ['--fill' as string]: `${Math.min(100, (ml / max) * 100)}%` }}
        />
        {ml <= 0 && <p className="text-center text-[12px] text-cyan-300/80">Set how much goes in</p>}
      </div>
    </li>
  );
}

export function WatersSection({ model, onAdd, onEdit, highlightId }: {
  model: PhoneStudioModel;
  onAdd: () => void;
  onEdit: (id: string) => void;
  highlightId: string | null;
}) {
  const { entries, additions } = model.waters;
  const batchMl = model.batch.ml;
  return (
    <section aria-labelledby="phone-water-title" className="px-3" data-testid="phone-waters-section">
      <div className="flex items-center justify-between px-1 pb-2 pt-6">
        <h2 id="phone-water-title" className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Water
          <HelpTip
            testId="phone-water-help"
            label="About water"
            align="left"
            text="The batch is the finished water. Mineral water you add is part of the recipe: the salts go in as written and purified water (RO or distilled) fills the rest. Turn on Water covers the recipe to cut the salts back by what the mineral water already brings."
          />
        </h2>
      </div>
      <BatchCard model={model} />
      {(entries.length > 0 || additions.length > 0) && (
        <ul className="mt-2.5 space-y-2.5">
          {entries.map(entry => (
            <WaterCard
              key={entry.id}
              entry={entry}
              batchMl={batchMl}
              highlight={highlightId === entry.id}
              onVolume={ml => model.actions.updateWater(entry.id, { volumeMl: formatAmount(ml, 1) })}
              onEdit={() => onEdit(entry.id)}
            />
          ))}
          {additions.map(entry => (
            <WaterCard
              key={entry.id}
              entry={entry}
              batchMl={batchMl}
              highlight={highlightId === entry.id}
              onVolume={ml => model.actions.updateAddition(entry.id, { volumeMl: formatAmount(ml, 1) })}
              onEdit={() => onEdit(entry.id)}
            />
          ))}
        </ul>
      )}
      <div className="mt-2.5 flex items-center justify-between rounded-2xl bg-slate-900/60 px-4 py-3" data-testid="phone-rest-water">
        <span className="text-[13px] text-slate-400">Purified water</span>
        <span className="text-[15px] font-semibold tabular-nums text-slate-200">{formatAmount(model.batch.restMl, 0)} mL</span>
      </div>
      {(entries.length > 0 || additions.length > 0) && model.waters.canCoverSalts && (
        <CoverSwitch on={model.waters.coversSalts} onChange={model.actions.setWaterCoversSalts} />
      )}
      {model.batch.overfill && (
        <p className="mt-2 rounded-2xl bg-amber-500/10 px-4 py-2.5 text-[13px] text-amber-200">The waters add up to more than the batch, so they are scaled down to fit.</p>
      )}
      <button
        type="button"
        onClick={onAdd}
        data-testid="phone-add-water"
        className="phone-press mt-2.5 flex h-14 w-full items-center justify-center gap-2 rounded-[22px] border border-cyan-400/25 bg-cyan-500/10 text-[15px] font-semibold text-cyan-200 active:bg-cyan-500/20"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        Add mineral water
      </button>
    </section>
  );
}

/** Off: the mineral water is part of the recipe. On: it covers part of it, so the salts are cut back. */
function CoverSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      data-testid="phone-water-covers"
      className="phone-press mt-2.5 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-slate-900/60 px-4 py-2.5 text-left active:bg-white/5"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium text-slate-200">Water covers the recipe</span>
        <span className="block text-[12px] text-slate-400">{on ? 'Salts cut back by what it brings' : 'Salts go in as written, on top of it'}</span>
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-cyan-500' : 'bg-slate-700'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

type WaterTab = 'mine' | 'reference' | 'community';

export function AddWaterSheet({ open, onClose, model, onAdded }: {
  open: boolean;
  onClose: () => void;
  model: PhoneStudioModel;
  /** The water now in the recipe (a new entry, or the one already there). */
  onAdded: (entry: MineralWaterEntry, openEditor?: boolean) => void;
}) {
  const { saved, community, entries } = model.waters;
  const [tab, setTab] = useState<WaterTab>(saved.length > 0 ? 'mine' : 'reference');
  const [query, setQuery] = useState('');
  const loadCommunity = model.actions.loadCommunityWaters;
  useEffect(() => {
    if (open && tab === 'community') loadCommunity();
  }, [open, tab, loadCommunity]);
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const inRecipe = (sourceLocalId: string) => entries.some(entry => entry.sourceLocalId === sourceLocalId);
  const finish = (entry: MineralWaterEntry, sourceLocalId?: string, openEditor = false) => {
    // A water already in the recipe is not added twice; point at the one that is there.
    const existing = sourceLocalId ? entries.find(item => item.sourceLocalId === sourceLocalId) : undefined;
    onAdded(existing ?? entry, openEditor);
  };

  const addSaved = (water: LocalWater) => {
    const input = toWaterInput(water, String(water.id));
    finish(model.actions.addWater(input), input.sourceLocalId);
  };
  const addReference = (water: typeof EMPIRICAL_WATERS[number]) => {
    // The same entry the full site's reference list makes.
    const sourceLocalId = `reference:${water.id}`;
    const ions = Object.fromEntries(
      Object.entries(water.ions).filter(([, value]) => Number(value) > 0).map(([id, value]) => [id, String(value)]),
    ) as Partial<Record<IonId, string>>;
    finish(model.actions.addWater({ name: water.name, ions, metadata: { tds: String(water.metadata.tds ?? '') }, sourceLocalId }), sourceLocalId);
  };
  const addCommunity = (water: CommunityWater) => {
    let local = saved.find(item => item.sourceId === water.id);
    if (!local) {
      local = { id: newLocalWaterId(), name: water.name || `Water #${water.id}`, ions: water.ions, metadata: water.metadata, sourceId: water.id };
      model.actions.saveLocalWaters([...saved, local]);
    }
    const input = toWaterInput(local, String(local.id));
    finish(model.actions.addWater(input), input.sourceLocalId);
  };
  const addBlank = () => onAdded(model.actions.addWater({ name: '' }), true);

  const communityList = useMemo(() => {
    const list = community.waters.filter(water => matches(water.name || '', query));
    return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '')).slice(0, 80);
  }, [community.waters, query]);
  const savedList = saved.filter(water => matches(water.name, query));
  const referenceList = EMPIRICAL_WATERS.filter(water => matches(water.name, query));

  const row = (key: string, name: string, ions: Partial<Record<string, number>>, added: boolean, onPick: () => void, testId?: string) => (
    <li key={key}>
      <button
        type="button"
        onClick={onPick}
        data-testid={testId}
        className="phone-press flex min-h-[62px] w-full items-center gap-3 rounded-2xl bg-slate-800/80 px-4 py-2.5 text-left active:bg-slate-700"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-white">{name || 'Unnamed water'}</span>
          <IonSummary ions={ions} />
        </span>
        {added ? (
          <Check className="h-5 w-5 shrink-0 text-emerald-300" aria-label="In the recipe" />
        ) : (
          <Plus className="h-5 w-5 shrink-0 text-cyan-300" aria-hidden="true" />
        )}
      </button>
    </li>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Add mineral water" testId="phone-add-water-sheet" tall>
      <div className="sticky top-0 z-10 -mx-4 bg-slate-900 px-4 pb-2">
        <div className="flex h-11 items-center gap-2 rounded-2xl bg-slate-800 px-3">
          <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search"
            aria-label="Search waters"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-slate-500"
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-slate-800/70 p-1" role="tablist" aria-label="Water lists">
          {([
            ['mine', 'My waters'],
            ['reference', 'Reference'],
            ['community', 'Community'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              data-testid={`phone-water-tab-${value}`}
              className={`h-9 rounded-xl text-[13px] font-semibold transition-colors ${tab === value ? 'bg-slate-600 text-white' : 'text-slate-400'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={addBlank}
        data-testid="phone-add-water-blank"
        className="phone-press mb-2 mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-600 text-[14px] font-medium text-slate-300 active:bg-white/5"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Type in a label
      </button>
      {tab === 'mine' && (
        savedList.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-slate-400">{saved.length === 0 ? 'No saved waters yet. Waters you save show up here.' : 'Nothing matches.'}</p>
        ) : (
          <ul className="space-y-1.5">
            {savedList.map(water => row(water.id, water.name, water.ions, inRecipe(String(water.id)), () => addSaved(water), 'phone-saved-water'))}
          </ul>
        )
      )}
      {tab === 'reference' && (
        <ul className="space-y-1.5">
          {referenceList.map(water => row(water.id, water.name, water.ions as Record<string, number>, inRecipe(`reference:${water.id}`), () => addReference(water), 'phone-reference-water'))}
        </ul>
      )}
      {tab === 'community' && (
        community.loading && community.waters.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-slate-400">Loading…</p>
        ) : community.error && community.waters.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-amber-200">{community.error}</p>
        ) : communityList.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-slate-400">Nothing matches.</p>
        ) : (
          <ul className="space-y-1.5">
            {communityList.map(water => {
              const local = saved.find(item => item.sourceId === water.id);
              return row(`c-${water.id}`, water.name || `Water #${water.id}`, water.ions, local ? inRecipe(String(local.id)) : false, () => addCommunity(water), 'phone-community-water');
            })}
          </ul>
        )
      )}
    </Sheet>
  );
}

export function EditWaterSheet({ entryId, onClose, model }: { entryId: string | null; onClose: () => void; model: PhoneStudioModel }) {
  const { entries, additions, saved } = model.waters;
  const isAddition = Boolean(entryId && additions.some(item => item.id === entryId));
  const entry = entryId ? [...entries, ...additions].find(item => item.id === entryId) : undefined;
  // Keep the last entry so the sheet can slide away after a remove.
  const lastEntry = useRef<MineralWaterEntry | undefined>(entry);
  if (entry) lastEntry.current = entry;
  const shown = entry ?? lastEntry.current;
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const update = (patch: Partial<MineralWaterEntry>) => {
    if (!entry) return;
    if (isAddition) model.actions.updateAddition(entry.id, patch);
    else model.actions.updateWater(entry.id, patch);
  };

  const savedTwin = shown ? saved.find(water => String(water.id) === shown.sourceLocalId) : undefined;
  const ionsAsNumbers = shown ? Object.fromEntries(
    Object.entries(shown.ions).filter(([, value]) => numeric(value) > 0).map(([id, value]) => [id, numeric(value)]),
  ) as Record<string, number> : {};
  const sameAsSaved = (water: LocalWater) => shown
    && water.name === shown.name.trim()
    && MAIN_IONS.every(id => Math.abs((water.ions[id] ?? 0) - (ionsAsNumbers[id] ?? 0)) < 0.05);
  const isSaved = Boolean(savedTwin && sameAsSaved(savedTwin));
  const canSave = Boolean(shown && shown.name.trim() && Object.keys(ionsAsNumbers).length > 0);

  const saveToMine = () => {
    if (!shown || !canSave) return;
    const record = { name: shown.name.trim(), ions: ionsAsNumbers, metadata: metadataToNumbers(shown.metadata) };
    if (savedTwin) {
      model.actions.saveLocalWaters(saved.map(water => water.id === savedTwin.id ? { ...water, ...record } : water));
      return;
    }
    const twin = saved.find(water => sameAsSaved(water));
    if (twin) {
      update({ sourceLocalId: String(twin.id) });
      return;
    }
    const id = newLocalWaterId();
    model.actions.saveLocalWaters([...saved, { id, ...record }]);
    update({ sourceLocalId: id });
  };

  return (
    <Sheet open={Boolean(entry)} onClose={onClose} title="Mineral water" testId="phone-edit-water" tall>
      {shown && (
        <div className="space-y-4 pb-2">
          <label className="block">
            <span className="text-[12px] font-medium uppercase tracking-wide text-slate-400">Name</span>
            <input
              type="text"
              value={shown.name}
              onChange={event => update({ name: event.target.value })}
              placeholder="e.g. Volvic"
              data-testid="phone-water-name"
              className="mt-1 h-12 w-full rounded-2xl bg-slate-800 px-4 text-base text-white outline-none ring-cyan-400/50 placeholder:text-slate-500 focus:ring-2"
            />
          </label>
          <div>
            <span className="text-[12px] font-medium uppercase tracking-wide text-slate-400">From the label · mg/L</span>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {MAIN_IONS.map(id => (
                <label key={id} className="flex h-12 items-center gap-2 rounded-2xl bg-slate-800 px-3 ring-cyan-400/50 focus-within:ring-2">
                  <span className="w-12 shrink-0 text-[13px] font-semibold" style={{ color: ION_MAP[id].color.foreground }}>{shortIonLabel(id)}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={shown.ions[id] ?? ''}
                    onChange={event => update({ ions: { ...shown.ions, [id]: event.target.value.replace(',', '.') } })}
                    placeholder="0"
                    aria-label={`${ION_MAP[id].name} in mg/L`}
                    data-testid={`phone-water-ion-${id}`}
                    className="h-full min-w-0 flex-1 bg-transparent text-right text-base tabular-nums text-white outline-none placeholder:text-slate-600"
                  />
                </label>
              ))}
            </div>
            {Object.keys(ionsAsNumbers).length > 0 && (
              <p className="mt-2 text-[12px] text-slate-500">
                Sum {formatIon(Object.values(ionsAsNumbers).reduce((total, value) => total + value, 0))} mg/L
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={importing}
              className="phone-press flex h-12 items-center justify-center gap-2 rounded-2xl bg-slate-800 text-[14px] font-medium text-slate-200 active:bg-slate-700 disabled:opacity-50"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              {importing ? 'Reading…' : 'Fill from file'}
            </button>
            <button
              type="button"
              onClick={saveToMine}
              disabled={!canSave || isSaved}
              data-testid="phone-water-save-mine"
              className={`phone-press flex h-12 items-center justify-center gap-2 rounded-2xl text-[14px] font-medium disabled:cursor-default ${
                isSaved ? 'bg-emerald-500/10 text-emerald-300' : 'bg-sky-500/15 text-sky-200 active:bg-sky-500/25 disabled:opacity-40'
              }`}
            >
              {isSaved ? <><Check className="h-4 w-4" aria-hidden="true" />In My waters</> : savedTwin ? 'Update My waters' : 'Save to My waters'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={RECIPE_IMPORT_ACCEPT}
            className="hidden"
            onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file || !entry) return;
              setImporting(true);
              void model.actions.importWaterFile(entry.id, file).finally(() => setImporting(false));
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (!entry) return;
              if (isAddition) model.actions.removeAddition(entry.id);
              else model.actions.removeWater(entry.id);
              onClose();
            }}
            data-testid="phone-water-remove"
            className="phone-press flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[14px] font-medium text-rose-300 active:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Remove from recipe
          </button>
        </div>
      )}
    </Sheet>
  );
}
