import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Beaker,
  CircleHelp,
  Download,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Target,
  Trash2,
  Undo2,
  Upload,
  Waves,
  X,
} from 'lucide-react';
import { ACTIVE_ION_IDS, IONS, ION_MAP, SALTS, type IonId } from '@/waterData';
import type { LocalWater, WaterMetadata } from '@/localWaters';
import { EMPIRICAL_WATERS } from './empiricalWaters';
import {
  groupWaterMixerSources,
  loadImportedWaterMixSources,
  migrateWaterMixSourceSnapshot,
  normalizeWaterMixSourceSnapshot,
  saveImportedWaterMixSources,
  dedupeWaterMixSourceSnapshots,
  type WaterMixSourceSnapshot,
} from './waterMixer';
import {
  addMixerPart,
  bottleGramsFromInput,
  calculateMixerBlend,
  emptyMixerBlendState,
  formatBottleDose,
  formatVolumeInUnit,
  loadMixerDraft,
  mixerBlendSource,
  mixerBlendStateFrom,
  mixerTargetCloseness,
  mixerTargetFrom,
  mixerTargetGaps,
  newBottlePart,
  newLiquidPart,
  removeMixerPart,
  saveMixerDraft,
  serializeMixerBlendFile,
  stepBottleDose,
  stepLiquidVolume,
  unitToMl,
  updateMixerPart,
  MAX_FINISHED_ML,
  MAX_MIXER_BLEND_NAME_LENGTH,
  MAX_MIXER_PARTS,
  MIXER_VOLUME_UNITS,
  MIXER_VOLUME_UNIT_LABELS,
  type MixerBlend,
  type MixerBlendResult,
  type MixerBlendState,
  type MixerBottlePart,
  type MixerLiquidKind,
  type MixerPart,
  type MixerVolumeUnit,
} from './mixerBlend';
import { useMixerBlends } from './mixerBlendStore';
import { BOTTLE_ORIGIN_LABELS, bottleCalibrationShort, bottleCalibrationText, type ShelfBottle } from './bottleShelf';
import { useBottleShelf } from './bottleShelfStore';
import { ConcentrateGuidedTour } from './ConcentrateGuidedTour.tsx';
import { MIXER_TOUR_STEPS, hasSeenMixerTour, rememberMixerTour } from './mixerGuidedTour';
import type { WaterMixerImportResult } from './waterMixerImport';
import { buildRecipeShareCardSvg, embedWaterRecipeJsonInPng, rasterizeRecipeShareCard, type RecipeShareCardInput } from './waterRecipeImage';
import { recipeFilenameSlug } from './recipes';
import { StableNumberInput } from './components/StableNumberInput';
import { WatermancerCompactReadings } from './WatermancerCompactReadings';
import { TasteCupPanel } from './TasteCup';
import type { WatermancerMetricSource } from './WatermancerMetricSummary';
import { computeWatermancerMetricValues } from './watermancerMetricValues';
import { PASTED_TEXT_NAME, RECIPE_IMPORT_ACCEPT } from './recipeImport';
import { compactDockRatioReadings, formatLiveIonPpm, useCustomIonRatioPair, type RatioSwapKey } from './compactDockReadings';

export type WaterMixerDatabaseWater = {
  id: string | number;
  name: string;
  ions: LocalWater['ions'];
  metadata?: WaterMetadata;
  provenance?: string;
  sourceId?: string | number;
};

export type WaterMixerSavedSource = WaterMixSourceSnapshot & {
  id?: string;
  provenance?: string;
  group?: 'watermancer' | 'alchemist' | 'built-in' | 'mixer';
};

export type WaterMixerProps = {
  /** Finished recipes for the Recipes picker and the target picker. */
  savedSources?: WaterMixerSavedSource[];
  /** Mineral waters the user saved on this device. */
  localWaters?: WaterMixerDatabaseWater[];
  communityWaters?: WaterMixerDatabaseWater[];
  databaseLoading?: boolean;
  databaseError?: string | null;
  onLoadCommunityWaters?: () => void | Promise<unknown>;
  onImportRecipeFile?: (file: File) => Promise<WaterMixerImportResult>;
  /** A recipe pasted or dropped onto the page. */
  droppedFile?: File | null;
  onDroppedFileTaken?: () => void;
  /** Opens the Concentrates tab, where bottles are saved to My bottles. */
  onOpenConcentrates?: () => void;
};

type PickerOption = {
  key: string;
  name: string;
  detail?: string;
  source?: WaterMixSourceSnapshot;
  bottle?: ShelfBottle;
};

type PickerGroup = { id: string; label: string; options: PickerOption[] };

type Notice = { tone: 'ok' | 'warn' | 'error'; text: string };

const DOCK_PINNED_STORAGE_KEY = 'cwm.mixerDockPinned';
const HIGHLIGHT_MS = 1800;

const SECTION_COPY: Record<MixerLiquidKind | 'bottle', { title: string; testId: string }> = {
  water: { title: 'Mineral waters', testId: 'mixer-section-water' },
  recipe: { title: 'Recipes', testId: 'mixer-section-recipe' },
  bottle: { title: 'Concentrates', testId: 'mixer-section-bottle' },
};

function databaseSnapshot(water: WaterMixerDatabaseWater, sourceId: string, provenance: string): WaterMixSourceSnapshot {
  return normalizeWaterMixSourceSnapshot({
    name: water.name.trim() || 'Unnamed water',
    sourceKind: 'database',
    sourceId,
    provenance: water.provenance ?? provenance,
    ions: Object.fromEntries(ACTIVE_ION_IDS.map(id => [id, Number(water.ions[id] ?? 0)])) as Record<IonId, number>,
    ...(water.metadata ? { metadata: water.metadata } : {}),
  });
}

function readNumber(raw: string): number | null {
  if (raw.trim() === '') return 0;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function modeledTds(ions: Record<IonId, number>): number {
  return IONS.reduce((sum, ion) => sum + (ions[ion.id] ?? 0), 0);
}

function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

// ── Picker ─────────────────────────────────────────────────────────────────

function AddPicker({
  kind,
  buttonLabel,
  groups,
  emptyText,
  onPick,
  footer,
  pickVerb = 'Add',
}: {
  kind: string;
  buttonLabel: string;
  groups: PickerGroup[];
  emptyText: ReactNode;
  onPick: (option: PickerOption) => void;
  footer?: (close: () => void) => ReactNode;
  pickVerb?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const close = () => {
    setOpen(false);
    setQuery('');
  };
  const needle = query.trim().toLocaleLowerCase();
  const total = groups.reduce((count, group) => count + group.options.length, 0);
  const filtered = groups
    .map(group => ({
      ...group,
      options: needle
        ? group.options.filter(option => `${option.name} ${option.detail ?? ''}`.toLocaleLowerCase().includes(needle))
        : group.options,
    }))
    .filter(group => group.options.length > 0);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        data-testid={`mixer-add-${kind}`}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-cyan-300/30 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-400/15"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {buttonLabel}
      </button>
      {open && (
        <div
          className="mt-2 rounded-xl border border-slate-700/70 bg-slate-950/70 p-3"
          data-testid={`mixer-picker-${kind}`}
          onKeyDown={event => {
            if (event.key === 'Escape') close();
          }}
        >
          <div className="flex items-center gap-2">
            {total > 0 && (
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search {buttonLabel.toLocaleLowerCase()}</span>
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  autoFocus
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  data-testid={`mixer-picker-search-${kind}`}
                  placeholder="Search"
                  className="app-control w-full rounded-lg border border-slate-700 bg-slate-950/70 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-600"
                />
              </label>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Close list"
              className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {filtered.length === 0 ? (
            <p className="mt-3 rounded-lg border border-dashed border-slate-700 px-3 py-3 text-xs text-slate-400" data-testid={`mixer-picker-empty-${kind}`}>
              {total === 0 ? emptyText : 'Nothing matches this search.'}
            </p>
          ) : (
            <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-slate-800">
              {filtered.map(group => (
                <div key={group.id} role="group" aria-label={group.label}>
                  <div className="sticky top-0 z-[1] border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    {group.label}
                  </div>
                  {group.options.map(option => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        onPick(option);
                        close();
                      }}
                      data-testid={`mixer-option-${kind}`}
                      aria-label={`${pickVerb} ${option.name}`}
                      className="flex w-full items-center justify-between gap-3 border-b border-slate-800/70 px-3 py-2.5 text-left last:border-b-0 hover:bg-slate-800/70"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-slate-200">{option.name}</span>
                        {option.detail && <span className="block truncate text-[10px] text-slate-500">{option.detail}</span>}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-cyan-300">{pickVerb}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
          {footer?.(close)}
        </div>
      )}
    </div>
  );
}

function ManualWaterForm({ onAdd }: { onAdd: (source: WaterMixSourceSnapshot) => void }) {
  const [name, setName] = useState('');
  const [readings, setReadings] = useState<Partial<Record<IonId, string>>>({});
  const values = ACTIVE_ION_IDS.map(id => readNumber(readings[id] ?? ''));
  const usable = values.every(value => value !== null) && values.some(value => (value ?? 0) > 0);
  return (
    <div className="mt-3 rounded-lg border border-slate-700/70 bg-slate-900/50 p-3" data-testid="mixer-manual-water">
      <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        Water name
        <input
          value={name}
          onChange={event => setName(event.target.value)}
          data-testid="mixer-manual-name"
          placeholder="Tap water"
          className="app-control mt-1 w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 text-sm font-normal normal-case tracking-normal text-slate-200 placeholder:text-slate-600"
        />
      </label>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
        {ACTIVE_ION_IDS.map(id => (
          <label key={id} className="min-w-0 text-[10px] text-slate-500">
            <span className="flex items-center justify-between gap-1">
              <span className="truncate" style={{ color: ION_MAP[id].color.foreground }}>{ION_MAP[id].name}</span>
              <span className="font-mono text-[9px] text-slate-600">mg/L</span>
            </span>
            <StableNumberInput
              value={readings[id] ?? ''}
              onValueChange={value => setReadings(current => ({ ...current, [id]: value }))}
              data-testid={`mixer-manual-ion-${id}`}
              aria-label={`${ION_MAP[id].name} reading in milligrams per liter`}
              className="app-control mt-1 w-full rounded-md border border-slate-700 bg-slate-950/70 px-2 font-mono text-xs tabular-nums text-slate-200"
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        disabled={!usable}
        onClick={() => {
          const ions = Object.fromEntries(ACTIVE_ION_IDS.map((id, index) => [id, values[index] ?? 0])) as Record<IonId, number>;
          onAdd(normalizeWaterMixSourceSnapshot({
            name: name.trim() || 'My water',
            sourceKind: 'manual',
            sourceId: `manual:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            provenance: 'Entered readings',
            ions,
          }));
        }}
        data-testid="mixer-manual-add"
        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cyan-300 px-3 text-xs font-bold text-slate-950 hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add this water
      </button>
      {!usable && <p className="mt-2 text-[10px] text-slate-500">Enter at least one reading. Leave the rest empty for 0.</p>}
    </div>
  );
}

// ── Rows ───────────────────────────────────────────────────────────────────

function PartRow({
  part,
  unit,
  name,
  highlighted,
  rowRef,
  onChange,
  onRemove,
}: {
  part: MixerPart;
  unit: MixerVolumeUnit;
  name: string;
  highlighted: boolean;
  rowRef: (element: HTMLLIElement | null) => void;
  onChange: (part: MixerPart) => void;
  onRemove: () => void;
}) {
  const isBottle = part.kind === 'bottle';
  const amount = isBottle ? formatBottleDose(part) : formatVolumeInUnit(part.volumeMl, unit);
  const unitText = isBottle
    ? part.unit === 'drops' ? (amount === '1' ? 'drop' : 'drops') : 'g'
    : MIXER_VOLUME_UNIT_LABELS[unit];
  const step = (direction: 1 | -1) => onChange(isBottle
    ? { ...part, grams: stepBottleDose(part, direction) }
    : { ...part, volumeMl: stepLiquidVolume(part.volumeMl, unit, direction) });
  const typed = (raw: string) => {
    const value = readNumber(raw);
    if (value === null) return;
    onChange(isBottle
      ? { ...part, grams: bottleGramsFromInput(value, part.unit, part.bottle.gramsPerDrop) }
      : { ...part, volumeMl: Math.min(MAX_FINISHED_ML, unitToMl(value, unit)) });
  };
  const detail = isBottle
    ? `${BOTTLE_ORIGIN_LABELS[part.bottle.origin]} · 1 drop = ${formatLiveIonPpm(part.bottle.gramsPerDrop)} g`
    : `${part.source.provenance ?? (part.kind === 'water' ? 'Mineral water' : 'Recipe')} · ${formatLiveIonPpm(Number(modeledTds(part.source.ions).toFixed(1)))} mg/L TDS`;

  return (
    <li
      ref={rowRef}
      data-testid="mixer-part"
      data-part-kind={part.kind}
      data-highlighted={highlighted ? 'true' : undefined}
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2.5 transition-colors duration-300 sm:grid-cols-[minmax(0,1fr)_auto_auto] ${highlighted ? 'border-cyan-300/60 bg-cyan-500/15 ring-1 ring-cyan-300/40' : 'border-slate-700/60 bg-slate-950/35'}`}
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-100" data-testid="mixer-part-name">{name}</p>
        <p className="truncate text-[10px] text-slate-500">{detail}</p>
        {isBottle && (
          <p
            className={`text-[10px] leading-snug ${dropIsGuess(part.bottle) ? 'text-amber-200/90' : 'text-slate-400'}`}
            data-testid="mixer-part-calibration"
          >
            {bottleCalibrationText(part.bottle)}
            {dropIsGuess(part.bottle) && part.unit === 'drops' ? ' · grams are more exact' : ''}
          </p>
        )}
      </div>
      <div className="order-3 col-span-2 flex items-center gap-1.5 sm:order-none sm:col-span-1">
        <button
          type="button"
          onClick={() => step(-1)}
          onContextMenu={event => event.preventDefault()}
          aria-label={`Less ${name}`}
          data-testid="mixer-part-decrease"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-600 bg-slate-900 text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-100 active:scale-95"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <StableNumberInput
          value={amount}
          onValueChange={typed}
          aria-label={`${name} amount in ${unitText}`}
          data-testid="mixer-part-amount"
          className="app-control h-10 w-20 rounded-lg border border-slate-600 bg-slate-950 px-2 text-center font-mono text-sm font-semibold tabular-nums text-slate-100"
        />
        {isBottle ? (
          <button
            type="button"
            onClick={() => onChange({ ...(part as MixerBottlePart), unit: part.unit === 'drops' ? 'g' : 'drops' })}
            aria-label={part.unit === 'drops' ? `Show ${name} in grams` : `Show ${name} in drops`}
            title="Switch between drops and grams"
            data-testid="mixer-part-unit"
            className="min-h-10 min-w-12 rounded-lg border border-violet-300/30 bg-violet-400/10 px-2 text-xs font-semibold text-violet-100 transition hover:border-violet-200/60"
          >
            {unitText}
          </button>
        ) : (
          <span className="min-w-8 text-xs font-semibold text-slate-400" data-testid="mixer-part-unit-label">{unitText}</span>
        )}
        <button
          type="button"
          onClick={() => step(1)}
          onContextMenu={event => event.preventDefault()}
          aria-label={`More ${name}`}
          data-testid="mixer-part-increase"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-600 bg-slate-900 text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-100 active:scale-95"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${name}`}
        data-testid="mixer-part-remove"
        className="order-2 inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-lg sm:order-none text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
}

function Section({
  number,
  title,
  description,
  testId,
  children,
}: {
  number: number;
  title: string;
  description: ReactNode;
  testId: string;
  children: ReactNode;
}) {
  return (
    <section className="app-card rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 shadow-xl shadow-slate-950/20 sm:p-5" data-jump={title} data-testid={testId}>
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 font-mono text-xs font-bold text-cyan-100 ring-1 ring-cyan-300/25">{number}</span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-100">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

// ── Readings breakdown ─────────────────────────────────────────────────────

function MixerBreakdown({ mix, result, closeness }: { mix: MixerBlendState; result: MixerBlendResult; closeness: number | null }) {
  const target = mix.target;
  const gaps = target ? mixerTargetGaps(result.finalIons, target.ions) : [];
  return (
    <section
      id="watermancer-ion-breakdown"
      className="app-card rounded-2xl border border-cyan-300/25 bg-slate-900/80 p-4 sm:p-5"
      data-testid="mixer-breakdown"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-100">Full breakdown</h2>
        <span className="text-[10px] text-slate-500">
          {target ? `Aiming for ${target.name}${closeness !== null ? ` · ${formatPercent(closeness)} close` : ''}` : 'mg/L in the finished water'}
        </span>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-xs tabular-nums">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="py-1.5 pr-2 font-semibold">Ion</th>
              <th className="py-1.5 pr-2 text-right font-semibold">Now</th>
              {target && <th className="py-1.5 pr-2 text-right font-semibold">Target</th>}
              {target && <th className="py-1.5 pr-2 text-right font-semibold">Still needed</th>}
              {target && <th className="py-1.5 text-right font-semibold">Over</th>}
            </tr>
          </thead>
          <tbody>
            {ACTIVE_ION_IDS.filter(id => id !== 'citrates' || result.finalIons[id] > 0 || (target?.ions[id] ?? 0) > 0).map(id => {
              const gap = gaps.find(item => item.ionId === id);
              return (
                <tr key={id} className="border-t border-slate-800" data-testid={`mixer-breakdown-${id}`}>
                  <td className="py-1.5 pr-2 font-semibold" style={{ color: ION_MAP[id].color.foreground }}>{ION_MAP[id].name}</td>
                  <td className="py-1.5 pr-2 text-right text-slate-100">{formatLiveIonPpm(Number(result.finalIons[id].toFixed(2)))}</td>
                  {target && <td className="py-1.5 pr-2 text-right text-slate-400">{formatLiveIonPpm(Number((target.ions[id] ?? 0).toFixed(2)))}</td>}
                  {target && <td className="py-1.5 pr-2 text-right text-amber-200" data-testid={`mixer-needed-${id}`}>{gap && gap.needed > 0.005 ? formatLiveIonPpm(Number(gap.needed.toFixed(2))) : '—'}</td>}
                  {target && <td className="py-1.5 text-right text-rose-300" data-testid={`mixer-over-${id}`}>{gap && gap.over > 0.005 ? formatLiveIonPpm(Number(gap.over.toFixed(2))) : '—'}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-xs">
        <div><span className="block text-[9px] uppercase tracking-wider text-slate-500">GH</span><strong className="font-mono text-slate-100">{formatLiveIonPpm(Number(result.gh.toFixed(1)))}</strong> <span className="text-[9px] text-slate-600">as CaCO₃</span></div>
        <div><span className="block text-[9px] uppercase tracking-wider text-slate-500">KH</span><strong className="font-mono text-slate-100">{formatLiveIonPpm(Number(result.kh.toFixed(1)))}</strong> <span className="text-[9px] text-slate-600">as CaCO₃</span></div>
        <div><span className="block text-[9px] uppercase tracking-wider text-slate-500">Modeled TDS</span><strong className="font-mono text-slate-100" data-testid="mixer-breakdown-tds">{formatLiveIonPpm(Number(result.tds.toFixed(1)))}</strong> <span className="text-[9px] text-slate-600">mg/L</span></div>
      </div>
      {result.finalMetadata?.silica !== undefined && (
        <p className="mt-2 text-[10px] text-slate-400">Silica (SiO₂): {formatLiveIonPpm(Number(result.finalMetadata.silica.toFixed(2)))} mg/L</p>
      )}
    </section>
  );
}

/** True when the bottle's drop weight is a guess rather than weighed. */
function dropIsGuess(bottle: ShelfBottle | MixerBottlePart['bottle']): boolean {
  return bottle.calibration ? bottle.calibration.source === 'default' : !bottle.dropsMeasured;
}

// ── Recipe card ────────────────────────────────────────────────────────────

function bottleDoseLabel(part: MixerBottlePart): string {
  const drops = formatBottleDose({ ...part, unit: 'drops' });
  const grams = formatBottleDose({ ...part, unit: 'g' });
  return part.unit === 'drops'
    ? `${drops} ${drops === '1' ? 'drop' : 'drops'} (${grams} g)`
    : `${grams} g (≈${drops} ${drops === '1' ? 'drop' : 'drops'})`;
}

/** The 0 TDS top-up, named as the other recipe cards name it. */
const PURIFIED_WATER_LABEL = 'RO / distilled water';
const PURIFIED_WATER_NAME = 'Add purified water';

function finishSentence(result: MixerBlendResult, volume: (ml: number) => string): string {
  return `Stir and check it is clear before brewing. Makes ${volume(result.finishedMl)}.`;
}

function buildMixerCardInput(
  mix: MixerBlendState,
  result: MixerBlendResult,
  closeness: number | null,
  bottleName: (part: MixerBottlePart) => string,
): RecipeShareCardInput {
  const unitLabel = MIXER_VOLUME_UNIT_LABELS[mix.unit];
  const volume = (ml: number) => `${formatVolumeInUnit(ml, mix.unit)} ${unitLabel}`;
  const liters = result.totalMl / 1000;
  const liquids = mix.parts.filter((part): part is Exclude<MixerPart, MixerBottlePart> => part.kind !== 'bottle' && part.volumeMl > 0);
  const bottles = mix.parts.filter((part): part is MixerBottlePart => part.kind === 'bottle' && part.grams > 0);
  return {
    recipeName: mix.name.trim() || 'Mixer blend',
    batchLabel: `${volume(result.finishedMl)} finished water`,
    // The top-up comes first with the other waters, as on the other recipe cards.
    waterSteps: [
      ...(result.topUpMl > 0
        ? [{ label: PURIFIED_WATER_LABEL, name: PURIFIED_WATER_NAME, amount: volume(result.topUpMl) }]
        : []),
      ...liquids.map(part => ({
        label: part.kind === 'water' ? 'Mineral water' : 'Recipe, from the jug',
        name: part.source.name,
        amount: volume(part.volumeMl),
      })),
    ],
    saltTitle: bottles.length > 0 ? 'Add from your bottles' : 'No bottles in this mix',
    saltIntro: bottles.length > 0 ? 'Add each bottle dose after pouring.' : '',
    emptySaltText: 'This mix uses only poured waters and recipes.',
    saltSteps: bottles.map(part => ({
      name: bottleName(part),
      formula: BOTTLE_ORIGIN_LABELS[part.bottle.origin],
      form: bottleCalibrationShort(part.bottle),
      amount: bottleDoseLabel(part),
      contributionPpm: liters > 0
        ? Object.values(part.bottle.ionMgPerG).reduce((sum, mgPerG) => sum + (mgPerG ?? 0) * part.grams, 0) / liters
        : 0,
      contributionLabel: 'mg/L added',
    })),
    finalStep: [
      finishSentence(result, volume),
      mix.target ? `Aimed for ${mix.target.name}${closeness !== null ? `: ${formatPercent(closeness)} close` : ''}.` : '',
    ].filter(Boolean).join(' '),
    tdsTarget: mix.target ? modeledTds(mix.target.ions) : 0,
    analysis: {
      source: 'final-mixture',
      ions: ACTIVE_ION_IDS.map(id => ({
        id,
        name: ION_MAP[id].name,
        formula: ION_MAP[id].formula,
        value: result.finalIons[id] ?? 0,
        category: ['calcium', 'magnesium', 'sodium', 'potassium'].includes(id)
          ? 'Cations' as const
          : ['bicarbonate', 'chloride', 'sulfate'].includes(id)
            ? 'Anions' as const
            : 'Other modeled ions' as const,
      })),
      tds: result.tds,
      gh: result.gh,
      kh: result.kh,
    },
    ...(mix.target ? {
      profile: {
        name: mix.target.name,
        source: 'Aimed for in the Mixer',
        ...(closeness !== null ? { details: `${formatPercent(closeness)} close to this target` } : {}),
        targets: ACTIVE_ION_IDS
          .filter(id => (mix.target?.ions[id] ?? 0) > 0)
          .map(id => ({ id, name: ION_MAP[id].name, formula: ION_MAP[id].formula, value: mix.target?.ions[id] ?? 0 })),
      },
    } : {}),
  };
}

function MixerRecipeCardModal({
  mix,
  result,
  closeness,
  bottleName,
  onClose,
}: {
  mix: MixerBlendState;
  result: MixerBlendResult;
  closeness: number | null;
  bottleName: (part: MixerBottlePart) => string;
  onClose: () => void;
}) {
  const cardInput = useMemo(() => buildMixerCardInput(mix, result, closeness, bottleName), [bottleName, closeness, mix, result]);
  const model = useMemo(() => buildRecipeShareCardSvg(cardInput), [cardInput]);
  const previewUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(model.svg)}`;
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const recipeName = cardInput.recipeName;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      const blob = await rasterizeRecipeShareCard(model.svg, model.width, model.height, 'png', 2);
      const packagedPng = embedWaterRecipeJsonInPng(await blob.arrayBuffer(), serializeMixerBlendFile({ ...mix, name: recipeName }, result));
      const url = URL.createObjectURL(new Blob([packagedPng], { type: 'image/png' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${recipeFilenameSlug(recipeName)}.WATER.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error('[watermancer] mixer share-card export failed', error);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  let stepNumber = 0;
  const liquids = mix.parts.filter((part): part is Exclude<MixerPart, MixerBottlePart> => part.kind !== 'bottle' && part.volumeMl > 0);
  const bottles = mix.parts.filter((part): part is MixerBottlePart => part.kind === 'bottle' && part.grams > 0);
  const unitLabel = MIXER_VOLUME_UNIT_LABELS[mix.unit];
  const volume = (ml: number) => `${formatVolumeInUnit(ml, mix.unit)} ${unitLabel}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-4" onClick={onClose} role="presentation">
      <div className="flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-sky-400/25 bg-slate-800 shadow-2xl sm:max-h-[calc(100dvh-2rem)]" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Mixer recipe card" data-testid="mixer-card">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-700/50 bg-gradient-to-r from-sky-500/15 to-emerald-500/10 px-4 py-3 sm:px-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Step-by-step</div>
            <h2 className="mt-1 text-lg font-bold text-slate-100">{recipeName}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-100" aria-label="Close Mixer recipe card">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid items-start gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0">
              <ol className="space-y-2.5" data-testid="mixer-card-steps">
                {(liquids.length > 0 || result.topUpMl > 0) && (
                  <li className="flex gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100">{++stepNumber}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-slate-200">Pour</div>
                      <div className="mt-2 space-y-1.5">
                        {result.topUpMl > 0 && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300/25 bg-emerald-400/[0.07] px-2 py-1.5 text-emerald-100" data-testid="mixer-card-purified-water">
                            <span className="min-w-0 truncate text-xs font-semibold">{PURIFIED_WATER_LABEL}</span>
                            <span className="shrink-0 font-mono text-sm font-bold">{volume(result.topUpMl)}</span>
                          </div>
                        )}
                        {liquids.map(part => (
                          <div key={part.id} className="flex items-center justify-between gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/[0.07] px-2 py-1.5 text-cyan-100">
                            <span className="min-w-0 truncate text-xs font-semibold">{part.source.name}</span>
                            <span className="shrink-0 font-mono text-sm font-bold">{volume(part.volumeMl)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </li>
                )}
                {bottles.length > 0 && (
                  <li className="flex gap-3 rounded-xl border border-violet-400/15 bg-slate-900/35 p-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-400/20 text-xs font-bold text-violet-100">{++stepNumber}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-slate-200">Add from your bottles</div>
                      <div className="mt-2 space-y-1.5">
                        {bottles.map(part => (
                          <div key={part.id} className="flex items-center justify-between gap-2 rounded-lg border border-violet-300/25 bg-violet-400/[0.07] px-2 py-1.5 text-violet-100" data-testid="mixer-card-bottle">
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-semibold">{bottleName(part)}</span>
                              <span className="block text-[10px] font-normal text-violet-200/75">{bottleCalibrationShort(part.bottle)}</span>
                            </span>
                            <span className="shrink-0 font-mono text-sm font-bold">{bottleDoseLabel(part)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </li>
                )}
                <li className="flex gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-100">{++stepNumber}</span>
                  <div>
                    <div className="text-sm font-medium text-slate-200">Stir</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-slate-400">Stir and check it is clear before brewing.</div>
                    <div className="mt-2 font-mono text-sm font-bold text-emerald-200">{volume(result.finishedMl)} total</div>
                  </div>
                </li>
              </ol>
              {mix.target && (
                <p className="mt-3 rounded-lg border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-100" data-testid="mixer-card-target">
                  Aimed for <strong>{mix.target.name}</strong>{closeness !== null ? ` · ${formatPercent(closeness)} close` : ''}
                </p>
              )}
              <button type="button" onClick={handleSave} disabled={isSaving} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-sky-200/70 bg-sky-400 px-4 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-950/30 transition hover:-translate-y-0.5 hover:bg-sky-300 disabled:cursor-wait disabled:opacity-60" data-testid="button-save-mixer-recipe-image">
                <Download className="h-5 w-5" aria-hidden="true" /> {isSaving ? 'Saving share card…' : 'Save Recipe Image'}
              </button>
              {saveError && <p className="mt-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[10px] text-amber-100" role="status">Couldn’t create the share-card image in this browser. Try again.</p>}
              <p className="mt-1.5 text-center text-[10px] text-slate-500">Import this PNG into the Mixer later to get every row back.</p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950/35 p-2 sm:p-3">
              <img src={previewUrl} alt={`${recipeName} Mixer recipe card preview`} className="h-auto w-full rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

function legacySaltNote(salts: Record<string, number> | undefined): string {
  if (!salts || Object.keys(salts).length === 0) return '';
  const names = Object.keys(salts).map(saltId => SALTS.find(salt => salt.id === saltId)?.name ?? saltId);
  return ` The old Mixer also added ${names.join(', ')} to this blend. The Mixer now only mixes ready-made solutions, so the rows leave those salts out; picked as a recipe, the blend keeps its saved readings.`;
}

export default function WaterMixer({
  savedSources = [],
  localWaters = [],
  communityWaters = [],
  databaseLoading = false,
  databaseError = null,
  onLoadCommunityWaters,
  onImportRecipeFile,
  droppedFile,
  onDroppedFileTaken,
  onOpenConcentrates,
}: WaterMixerProps) {
  const [mix, setMix] = useState<MixerBlendState>(loadMixerDraft);
  const [undo, setUndo] = useState<{ label: string; state: MixerBlendState } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [importedSources, setImportedSources] = useState<WaterMixSourceSnapshot[]>(() => loadImportedWaterMixSources());
  const [isImporting, setIsImporting] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  // The tour opens by itself on the first visit; the header button opens it again.
  const [tourOpen, setTourOpen] = useState(() => !hasSeenMixerTour());
  const tourTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeTour = (reason: 'skip' | 'missing-target') => {
    if (reason === 'skip') rememberMixerTour();
    setTourOpen(false);
    window.requestAnimationFrame(() => tourTriggerRef.current?.focus({ preventScroll: true }));
  };
  const [pendingDelete, setPendingDelete] = useState<MixerBlend | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [dockPinned, setDockPinned] = useState(() => {
    try {
      return localStorage.getItem(DOCK_PINNED_STORAGE_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [metricSource, setMetricSource] = useState<WatermancerMetricSource>('final-mixture');
  const [ionRelationshipView, setIonRelationshipView] = useState<'combined' | 'pairwise'>('combined');
  const [swappedRatios, setSwappedRatios] = useState<Record<RatioSwapKey, boolean>>({ 'gh-kh': false, 'mg-ca': false, 'cl-so4': false });
  const importInputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const breakdownRef = useRef<HTMLDivElement>(null);
  const shelf = useBottleShelf();
  const blendStore = useMixerBlends();

  useEffect(() => {
    saveMixerDraft(mix);
  }, [mix]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCK_PINNED_STORAGE_KEY, dockPinned ? 'true' : 'false');
    } catch {
      // The dock still works when storage is unavailable.
    }
  }, [dockPinned]);

  useEffect(() => {
    if (!highlightId) return;
    rowRefs.current.get(highlightId)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const timer = window.setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  useEffect(() => {
    if (breakdownOpen) breakdownRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [breakdownOpen]);

  const result = useMemo(() => calculateMixerBlend(mix), [mix]);
  const closeness = mix.target ? mixerTargetCloseness(result.finalIons, mix.target.ions) : null;
  const unitLabel = MIXER_VOLUME_UNIT_LABELS[mix.unit];
  const volume = (ml: number) => `${formatVolumeInUnit(ml, mix.unit)} ${unitLabel}`;
  const shelfById = useMemo(() => new Map(shelf.bottles.map(bottle => [bottle.id, bottle])), [shelf.bottles]);
  const bottleName = useMemo(
    () => (part: MixerBottlePart) => shelfById.get(part.bottle.shelfId)?.name ?? part.bottle.name,
    [shelfById],
  );
  const partName = (part: MixerPart) => part.kind === 'bottle' ? bottleName(part) : part.source.name;

  // Pickers
  const waterGroups = useMemo<PickerGroup[]>(() => [
    {
      id: 'saved',
      label: 'My saved waters',
      options: localWaters.map(water => ({
        key: `local:${water.id}`,
        name: water.name || 'Saved water',
        detail: 'My saved water',
        source: databaseSnapshot(water, `local:${water.id}`, 'My saved water'),
      })),
    },
    {
      id: 'built-in',
      label: 'Built-in waters',
      options: EMPIRICAL_WATERS.map(water => ({
        key: `reference:${water.id}`,
        name: water.name,
        detail: water.hardnessAlkalinity,
        source: databaseSnapshot({ ...water, ions: water.ions as Record<string, number> }, `reference:${water.id}`, 'Built-in water'),
      })),
    },
    {
      id: 'community',
      label: 'Community waters',
      options: communityWaters.map(water => ({
        key: `community:${water.id}`,
        name: water.name || `Water #${water.id}`,
        detail: 'Community water',
        source: databaseSnapshot(water, `community:${water.id}`, 'Community water'),
      })),
    },
  ].filter(group => group.options.length > 0), [communityWaters, localWaters]);

  const recipeGroups = useMemo<PickerGroup[]>(() => {
    const toOption = (source: WaterMixSourceSnapshot & { id?: string; provenance?: string }): PickerOption => ({
      key: source.sourceId ?? source.id ?? source.name,
      name: source.name,
      detail: source.provenance,
      source,
    });
    return [
      ...groupWaterMixerSources(savedSources.map(source => migrateWaterMixSourceSnapshot(source))).map(group => ({
        id: group.id,
        label: group.label,
        options: group.sources.map(toOption),
      })),
      { id: 'blends', label: 'Saved Mixer blends', options: blendStore.blends.map(blend => toOption(mixerBlendSource(blend))) },
      { id: 'imported', label: 'Imported recipes', options: importedSources.map(source => toOption({ ...source, provenance: source.provenance ?? 'Imported recipe' })) },
    ].filter(group => group.options.length > 0);
  }, [blendStore.blends, importedSources, savedSources]);

  const bottleGroups = useMemo<PickerGroup[]>(() => shelf.bottles.length > 0
    ? [{
      id: 'shelf',
      label: 'My bottles',
      options: shelf.bottles.map(bottle => ({
        key: bottle.id,
        name: bottle.name,
        detail: `${BOTTLE_ORIGIN_LABELS[bottle.origin]} · ${bottleCalibrationShort(bottle)}`,
        bottle,
      })),
    }]
    : [], [shelf.bottles]);

  // Changes
  const replaceMix = (next: MixerBlendState, label: string, message?: Notice) => {
    if (mix.parts.length > 0 || mix.target) setUndo({ label, state: mix });
    else setUndo(null);
    setMix(next);
    setNotice(message ?? null);
  };

  const addPart = (part: MixerPart) => {
    const outcome = addMixerPart(mix, part);
    if (!outcome.partId) {
      setNotice({ tone: 'warn', text: `A mix holds up to ${MAX_MIXER_PARTS} parts. Remove one first.` });
      return;
    }
    if (outcome.added) {
      setMix(outcome.state);
      setNotice(null);
    } else {
      setNotice({ tone: 'ok', text: `${partName(part)} is already in the mix. Its row is highlighted.` });
    }
    setHighlightId(outcome.partId);
  };

  const pickLiquid = (kind: MixerLiquidKind) => (option: PickerOption) => {
    if (option.source) addPart(newLiquidPart(kind, option.source));
  };

  const rememberImportedSource = (source: WaterMixSourceSnapshot) => {
    setImportedSources(previous => {
      const next = dedupeWaterMixSourceSnapshots([source, ...previous]);
      saveImportedWaterMixSources(next);
      return next;
    });
  };

  useEffect(() => {
    if (!droppedFile) return;
    onDroppedFileTaken?.();
    void handleImportFile(droppedFile);
  }, [droppedFile]);

  const handleImportFile = async (file: File) => {
    if (!onImportRecipeFile) return;
    setNotice(null);
    setIsImporting(true);
    try {
      const parsed = await onImportRecipeFile(file);
      if ('cancelled' in parsed) return;
      if ('error' in parsed) {
        // Something unrelated pasted onto the page is not an import gone wrong.
        if (file.name !== PASTED_TEXT_NAME) setNotice({ tone: 'error', text: parsed.error });
      } else if ('blend' in parsed) {
        replaceMix(parsed.blend, 'Import', {
          tone: 'ok',
          text: `Opened the Mixer card “${parsed.blend.name || 'Mixer blend'}” with all ${parsed.blend.parts.length} parts.`,
        });
      } else {
        const source = normalizeWaterMixSourceSnapshot({
          ...parsed.source,
          sourceKind: 'saved-recipe',
          sourceId: parsed.source.sourceId ?? `import-${Date.now().toString(36)}`,
          provenance: parsed.provenance ?? parsed.source.provenance ?? 'Imported recipe',
        });
        rememberImportedSource(source);
        const outcome = addMixerPart(mix, newLiquidPart('recipe', source));
        if (outcome.added) setMix(outcome.state);
        if (outcome.partId) setHighlightId(outcome.partId);
        const roNote = parsed.legacySaltTargets ? ' Its salts were worked out over 0 TDS water.' : '';
        setNotice({ tone: 'ok', text: `Added “${source.name}” as a recipe row. Set how much to pour.${roNote}` });
      }
    } catch {
      setNotice({ tone: 'error', text: 'Could not read that recipe file.' });
    } finally {
      setIsImporting(false);
    }
  };

  const handleSave = () => {
    const outcome = blendStore.save(mix.name, mix);
    if (outcome === null) {
      setNotice({ tone: 'warn', text: mix.name.trim() ? 'This mix can’t be saved yet: pour something and stay within the finished amount.' : 'Give the blend a name first.' });
      return;
    }
    if (outcome === 'storage-failed') {
      setNotice({ tone: 'error', text: 'This browser would not store the blend. Try again.' });
      return;
    }
    setMix(current => ({ ...current, name: outcome.blend.name }));
    setNotice({ tone: 'ok', text: outcome.replaced ? `Updated “${outcome.blend.name}”.` : `Saved “${outcome.blend.name}”. It is now in the Recipes list too.` });
  };

  const reopen = (blend: MixerBlend) => {
    replaceMix(mixerBlendStateFrom(blend), 'Reopen', {
      tone: blend.legacySaltTargets ? 'warn' : 'ok',
      text: `Reopened “${blend.name}”.${legacySaltNote(blend.legacySaltTargets)}`,
    });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const removed = blendStore.remove(pendingDelete.id);
    setNotice(removed
      ? { tone: 'ok', text: `Deleted “${pendingDelete.name}”.` }
      : { tone: 'error', text: `Couldn’t delete “${pendingDelete.name}” from this browser.` });
    setPendingDelete(null);
  };

  const sectionParts = (kind: MixerLiquidKind | 'bottle') => mix.parts.filter(part => part.kind === kind);
  const renderRows = (kind: MixerLiquidKind | 'bottle') => {
    const parts = sectionParts(kind);
    if (parts.length === 0) return null;
    return (
      <ul className="grid gap-2" aria-label={SECTION_COPY[kind].title}>
        {parts.map(part => (
          <PartRow
            key={part.id}
            part={part}
            unit={mix.unit}
            name={partName(part)}
            highlighted={highlightId === part.id}
            rowRef={element => {
              if (element) rowRefs.current.set(part.id, element);
              else rowRefs.current.delete(part.id);
            }}
            onChange={next => setMix(current => updateMixerPart(current, part.id, () => next))}
            onRemove={() => setMix(current => removeMixerPart(current, part.id))}
          />
        ))}
      </ul>
    );
  };

  // Dock
  const completeFinal = result.finalIons;
  const targetIons = mix.target?.ions ?? {};
  const dockRatios = compactDockRatioReadings(completeFinal, swappedRatios);
  const customRatio = useCustomIonRatioPair(completeFinal.citrates > 0);
  const canFinish = result.canFinish;

  return (
    <main
      className={`app-page-stack mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col gap-4 px-4 py-6 text-slate-200 sm:px-6 ${dockPinned ? 'pb-36' : ''}`}
      data-testid="workspace-water-mixer"
    >
      <header className="relative overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-900/75 px-5 py-6 shadow-2xl shadow-slate-950/40 sm:px-7">
        <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">
              <FlaskConical className="h-4 w-4" aria-hidden="true" /> Mix ready-made solutions
            </div>
            <h1 className="text-3xl font-black tracking-tight text-slate-50 sm:text-4xl">Mixer</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
              Pour mineral waters and recipes, add drops from your bottles, and the rest is topped up with 0 TDS water. Each click shows its effect in the readings below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              ref={tourTriggerRef}
              type="button"
              onClick={() => setTourOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={tourOpen}
              data-testid="mixer-tour-trigger"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-900/60 px-3 text-xs font-semibold text-slate-300 transition hover:border-cyan-200/50 hover:text-cyan-100"
            >
              <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" /> Mixer tour
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              disabled={!onImportRecipeFile || isImporting}
              data-testid="button-import-mixer-recipe"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-300/15 disabled:cursor-wait disabled:opacity-50"
              aria-label="Import recipe into Mixer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" /> {isImporting ? 'Reading' : 'Import recipe'}
            </button>
            <button
              type="button"
              onClick={() => replaceMix(emptyMixerBlendState(), 'Reset', { tone: 'ok', text: 'Started a new mix: 1 L, no parts, no target.' })}
              data-testid="mixer-reset"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-600 bg-slate-900/60 px-3 text-xs font-semibold text-slate-300 transition hover:border-rose-300/50 hover:text-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
            <input
              ref={importInputRef}
              type="file"
              className="hidden"
              accept={RECIPE_IMPORT_ACCEPT}
              data-testid="input-import-mixer-recipe"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void handleImportFile(file);
              }}
            />
          </div>
        </div>
      </header>

      {(notice || undo) && (
        <div
          role="status"
          data-testid="status-mixer-import"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${notice?.tone === 'error' ? 'border-rose-300/30 bg-rose-300/10 text-rose-100' : notice?.tone === 'warn' ? 'border-amber-300/30 bg-amber-300/10 text-amber-100' : 'border-emerald-300/30 bg-emerald-300/10 text-emerald-100'}`}
        >
          <p className="min-w-0 flex-1">{notice?.text ?? `${undo?.label} replaced your previous mix.`}</p>
          <span className="flex shrink-0 gap-2">
            {undo && (
              <button
                type="button"
                onClick={() => {
                  setMix(undo.state);
                  setUndo(null);
                  setNotice({ tone: 'ok', text: 'Your previous mix is back.' });
                }}
                data-testid="mixer-undo"
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-current/30 px-2 font-semibold"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> Undo {undo.label.toLocaleLowerCase()}
              </button>
            )}
            <button type="button" onClick={() => { setNotice(null); setUndo(null); }} aria-label="Dismiss message" className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/10">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        </div>
      )}

      <Section number={1} title="Finished amount" description="How much water you want in the end." testId="mixer-section-amount">
        <div className="flex flex-wrap items-center gap-2">
          <StableNumberInput
            value={formatVolumeInUnit(mix.finishedMl, mix.unit)}
            onValueChange={raw => {
              const value = readNumber(raw);
              if (value !== null) setMix(current => ({ ...current, finishedMl: Math.min(MAX_FINISHED_ML, unitToMl(value, current.unit)) }));
            }}
            aria-label={`Finished amount in ${unitLabel}`}
            data-testid="mixer-finished-amount"
            className="app-control h-11 w-32 rounded-lg border border-slate-600 bg-slate-950 px-3 font-mono text-lg font-semibold tabular-nums text-slate-100"
          />
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950/60 p-0.5" role="group" aria-label="Volume unit">
            {MIXER_VOLUME_UNITS.map(unit => (
              <button
                key={unit}
                type="button"
                onClick={() => setMix(current => ({ ...current, unit }))}
                aria-pressed={mix.unit === unit}
                data-testid={`mixer-unit-${unit}`}
                className={`min-h-9 min-w-11 rounded-md px-2 text-xs font-semibold transition ${mix.unit === unit ? 'bg-cyan-500/25 text-cyan-50' : 'text-slate-400 hover:text-slate-100'}`}
              >
                {MIXER_VOLUME_UNIT_LABELS[unit]}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400" data-testid="mixer-amount-summary">
          Parts {volume(result.usedMl)} · {result.overMl > 0
            ? <strong className="text-rose-300">{volume(result.overMl)} over</strong>
            : <>top up {volume(result.topUpMl)}</>}
        </p>
      </Section>

      <Section number={2} title={SECTION_COPY.water.title} description="Bottled or tap waters with known readings." testId={SECTION_COPY.water.testId}>
        {renderRows('water')}
        <AddPicker
          kind="water"
          buttonLabel="Add mineral water"
          groups={waterGroups}
          emptyText="No waters to pick yet. Load community waters or enter readings."
          onPick={pickLiquid('water')}
          footer={close => (
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-800 pt-3">
              <div className="flex flex-wrap gap-2">
                {onLoadCommunityWaters && (
                  <button
                    type="button"
                    onClick={() => void onLoadCommunityWaters()}
                    disabled={databaseLoading}
                    data-testid="mixer-load-community"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-200 hover:border-cyan-300/60 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Waves className="h-3.5 w-3.5" aria-hidden="true" /> {databaseLoading ? 'Loading community waters' : 'Load community waters'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setManualOpen(open => !open)}
                  aria-expanded={manualOpen}
                  data-testid="mixer-enter-readings"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-600 px-3 text-xs font-semibold text-slate-300 hover:text-slate-100"
                >
                  Enter readings
                </button>
              </div>
              {databaseError && <p className="text-xs text-amber-300" data-testid="mixer-community-error">{databaseError}</p>}
              {manualOpen && (
                <ManualWaterForm onAdd={source => {
                  addPart(newLiquidPart('water', source));
                  setManualOpen(false);
                  close();
                }} />
              )}
            </div>
          )}
        />
      </Section>

      <Section number={3} title={SECTION_COPY.recipe.title} description="A recipe you already made, poured from its jug." testId={SECTION_COPY.recipe.testId}>
        {renderRows('recipe')}
        <AddPicker
          kind="recipe"
          buttonLabel="Add recipe"
          groups={recipeGroups}
          emptyText="No recipes with finished readings yet."
          onPick={pickLiquid('recipe')}
        />
      </Section>

      <Section
        number={4}
        title={SECTION_COPY.bottle.title}
        description={<>Drops or grams from your concentrate bottles. Tap the unit to switch. Bottle doses count toward the total as 1 g ≈ 1 mL.</>}
        testId={SECTION_COPY.bottle.testId}
      >
        {renderRows('bottle')}
        {shelf.bottles.length === 0 ? (
          <p className="mt-1 rounded-lg border border-dashed border-slate-700 px-3 py-3 text-xs text-slate-400" data-testid="mixer-shelf-empty">
            My bottles is empty. Save a bottle with the green “Save to My bottles” button under it in Mix brewing water, in{' '}
            {onOpenConcentrates
              ? <button type="button" onClick={onOpenConcentrates} data-testid="mixer-open-concentrates" className="font-semibold text-cyan-200 underline underline-offset-2 hover:text-cyan-100">Concentrates</button>
              : 'Concentrates'}.
          </p>
        ) : (
          <AddPicker
            kind="bottle"
            buttonLabel="Add bottle"
            groups={bottleGroups}
            emptyText="My bottles is empty."
            onPick={option => {
              if (option.bottle) {
                const { id, createdAt: _created, updatedAt: _updated, ...contents } = option.bottle;
                addPart(newBottlePart({ ...contents, shelfId: id }));
              }
            }}
          />
        )}
      </Section>

      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm ${result.overMl > 0 ? 'border-rose-300/40 bg-rose-500/10' : 'border-emerald-300/25 bg-emerald-500/[0.06]'}`}
        data-testid="mixer-topup"
      >
        <span className="flex items-center gap-2 text-slate-200">
          <Beaker className="h-4 w-4 text-emerald-200" aria-hidden="true" /> 0 TDS water, to top up
        </span>
        {result.overMl > 0 ? (
          <strong className="font-mono text-rose-200" role="alert" data-testid="mixer-over">{volume(result.overMl)} over</strong>
        ) : (
          <strong className="font-mono text-emerald-100" data-testid="mixer-topup-amount">{volume(result.topUpMl)}</strong>
        )}
      </div>

      <TasteCupPanel ions={result.finalIons} />

      <section className="app-card rounded-2xl border border-amber-300/20 bg-slate-900/70 p-4 sm:p-5" data-jump="Target recipe" data-testid="mixer-section-target">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
              <Target className="h-4 w-4 text-amber-200" aria-hidden="true" /> Aim for a recipe <span className="text-xs font-normal text-slate-500">(optional)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">The readings show how far each ion is from it. You adjust the amounts yourself.</p>
          </div>
          {mix.target && (
            <button
              type="button"
              onClick={() => setMix(current => ({ ...current, target: null }))}
              data-testid="mixer-target-clear"
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-600 px-2 text-xs font-semibold text-slate-300 hover:text-slate-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear target
            </button>
          )}
        </div>
        {mix.target && (
          <p className="mt-3 text-sm text-amber-100" data-testid="mixer-target-name">
            {mix.target.name}
            {closeness !== null && <span className="ml-2 font-mono text-xs text-amber-200/80" data-testid="mixer-target-closeness">{formatPercent(closeness)} close</span>}
          </p>
        )}
        <AddPicker
          kind="target"
          buttonLabel={mix.target ? 'Change target' : 'Choose a target'}
          groups={recipeGroups}
          emptyText="No recipes with finished readings yet."
          pickVerb="Aim for"
          onPick={option => {
            if (option.source) setMix(current => ({ ...current, target: mixerTargetFrom(option.source!) }));
          }}
        />
      </section>

      <section className="app-card rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4 sm:p-5" data-jump="Finish" data-testid="mixer-section-finish">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Blend name
            <input
              value={mix.name}
              maxLength={MAX_MIXER_BLEND_NAME_LENGTH}
              onChange={event => setMix(current => ({ ...current, name: event.target.value }))}
              onKeyDown={event => {
                if (event.key === 'Enter' && canFinish) handleSave();
              }}
              data-testid="mixer-blend-name"
              placeholder="Morning blend"
              className="app-control mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 text-sm font-normal normal-case tracking-normal text-slate-100 placeholder:text-slate-600"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={!canFinish || !mix.name.trim()}
              data-testid="mixer-save"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-4 text-xs font-bold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-300/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-4 w-4" aria-hidden="true" /> Save blend
            </button>
            <button
              type="button"
              onClick={() => setCardOpen(true)}
              disabled={!canFinish}
              data-testid="mixer-open-card"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-violet-300/30 bg-violet-300/10 px-4 text-xs font-bold text-violet-100 transition hover:border-violet-200/60 hover:bg-violet-300/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> Recipe card
            </button>
          </div>
        </div>
        {!canFinish && (
          <p className="mt-2 text-[11px] text-slate-500" data-testid="mixer-finish-hint">
            {result.overMl > 0 ? 'Pour less or raise the finished amount to save or make a card.' : 'Pour something to save or make a card.'}
          </p>
        )}
      </section>

      {blendStore.blends.length > 0 && (
        <section className="app-card rounded-2xl border border-slate-700/70 bg-slate-900/60 p-4" data-jump="Saved blends" data-testid="mixer-saved-blends">
          <div className="flex items-center justify-between gap-3 border-b border-slate-700/60 pb-3">
            <h2 className="text-sm font-bold text-slate-100">Saved blends</h2>
            <span className="font-mono text-[10px] text-slate-500">{blendStore.blends.length} saved</span>
          </div>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {blendStore.blends.map(blend => (
              <li key={blend.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-700/60 bg-slate-950/35 px-3 py-2.5" data-testid="mixer-saved-blend">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-200">{blend.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {formatVolumeInUnit(blend.finishedMl, blend.unit)} {MIXER_VOLUME_UNIT_LABELS[blend.unit]} · {blend.parts.length} {blend.parts.length === 1 ? 'part' : 'parts'}
                  </p>
                </div>
                {pendingDelete?.id === blend.id ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-[10px] text-slate-300">
                    Delete?
                    <button type="button" onClick={confirmDelete} data-testid="mixer-delete-blend-confirm" className="min-h-8 rounded-md border border-rose-300/40 bg-rose-400/15 px-2 font-semibold text-rose-100 hover:bg-rose-400/25">Delete</button>
                    <button type="button" onClick={() => setPendingDelete(null)} className="min-h-8 rounded-md border border-slate-600 px-2 font-semibold text-slate-300 hover:text-slate-100">Keep</button>
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-1.5">
                    <button type="button" onClick={() => reopen(blend)} data-testid="mixer-reopen-blend" aria-label={`Reopen ${blend.name}`} className="min-h-8 rounded-md border border-violet-300/25 bg-violet-300/10 px-2.5 text-[10px] font-bold uppercase tracking-wider text-violet-200 hover:border-violet-200/60">Reopen</button>
                    <button type="button" onClick={() => setPendingDelete(blend)} data-testid="mixer-delete-blend" aria-label={`Delete ${blend.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-400/10 hover:text-rose-300">
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {breakdownOpen && (
        <div ref={breakdownRef}>
          <MixerBreakdown mix={mix} result={result} closeness={closeness} />
        </div>
      )}

      <div data-testid="mixer-dock">
        <WatermancerCompactReadings
          actualIons={result.finalIons}
          targetIons={targetIons}
          targetMetrics={computeWatermancerMetricValues(targetIons)}
          finalMetrics={computeWatermancerMetricValues(result.finalIons)}
          metricSource={mix.target ? metricSource : 'final-mixture'}
          onMetricSourceChange={setMetricSource}
          targetLabel={mix.target ? mix.target.name : 'No'}
          previewRatios={false}
          followEnabled={dockPinned}
          onToggleFollow={() => setDockPinned(pinned => !pinned)}
          ratios={dockRatios.ratios}
          monovalentRatio={dockRatios.monovalentRatio}
          ionRelationshipView={ionRelationshipView}
          onIonRelationshipViewChange={setIonRelationshipView}
          pairwiseIonRatios={dockRatios.pairwiseIonRatios}
          customIonRatioPair={customRatio.pair}
          customIonRatioValues={completeFinal}
          onCycleCustomIonRatioSide={customRatio.cycleSide}
          onSwapRatio={key => setSwappedRatios(current => ({ ...current, [key]: !current[key] }))}
          expanded={breakdownOpen}
          onToggleExpanded={() => setBreakdownOpen(open => !open)}
          onOpenRecipeSteps={canFinish ? () => setCardOpen(true) : undefined}
          tourTargetId="mixer-readings"
        />
      </div>

      {tourOpen && (
        <ConcentrateGuidedTour
          steps={MIXER_TOUR_STEPS}
          tourTitle="Mixer tour"
          testIdPrefix="mixer-guided-tour"
          onClose={closeTour}
          onFinish={() => {
            rememberMixerTour();
            setTourOpen(false);
            window.requestAnimationFrame(() => tourTriggerRef.current?.focus({ preventScroll: true }));
          }}
        />
      )}

      {cardOpen && canFinish && (
        <MixerRecipeCardModal
          mix={mix}
          result={result}
          closeness={closeness}
          bottleName={bottleName}
          onClose={() => setCardOpen(false)}
        />
      )}
    </main>
  );
}
