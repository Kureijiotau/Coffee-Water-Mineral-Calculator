import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Droplet, RotateCcw, Scale } from 'lucide-react';
import { ConcentrateIonRows } from './ConcentrateIonRows';
import {
  formatDropCountWithOptionalGrams,
  parsePositiveDropMeasurement,
  type ConcentrateMixerFinishedWater,
} from './concentrateDoseModel';
import type { LotusStockDropMeasurement } from './lotusConcentrate';
import type { BottleDraft } from './bottleShelf';
import { useBottleShelf } from './bottleShelfStore';
import { SaveBottleButton } from './BottleShelfControls';

export const DEFAULT_MIXER_BREW_VOLUME_ML = 450;
const ML_PER_GALLON = 3785.411784;

export type ConcentrateDoseBottleRow = {
  id: string;
  label: string;
  /** Salt or ion color for single-salt bottles; mixed bottles stay neutral. */
  color?: string;
  sublabel?: string;
  gramsPerDrop: number;
  measured?: boolean;
  rowTestId?: string;
  inputTestId?: string;
  gramsTestId?: string;
  /** Grams of the bottle instead of drops (single salt dosed by weight). */
  doseUnit?: 'drops' | 'grams';
  /** Second line under the label, e.g. what this dose adds. */
  note?: string;
  noteTestId?: string;
  /** What the bottle holds, so it can be saved to My bottles for the Mixer. */
  shelfBottle?: BottleDraft;
};

const GRAM_STEP = 0.1;

export type ConcentrateDoseFinishedStockItem = {
  id: string;
  label: string;
  measurement?: LotusStockDropMeasurement;
  onChange: (next: LotusStockDropMeasurement) => void;
};

export function formatMixerBrewVolume(brewVolumeMl: number, unit: 'mL' | 'L' | 'Gal'): string {
  if (unit === 'L') return `${Number((brewVolumeMl / 1000).toFixed(2))} L`;
  if (unit === 'Gal') return `${Number((brewVolumeMl / ML_PER_GALLON).toFixed(3))} Gal`;
  return `${Math.round(brewVolumeMl)} mL`;
}

export function ConcentrateDoseSection({
  sectionTestId,
  mixerTestId,
  brewVolumeSectionTestId,
  brewVolumeValueTestId,
  brewVolumeSliderTestId,
  brewVolumeInputTestId,
  brewVolumeInputAriaLabel,
  volumeUnitsAriaLabel,
  recommendedDoseLine,
  recommendedDoseTestId,
  subtitle,
  dropperSetup,
  finishedStockItems,
  brewVolumeMl,
  volumeUnit,
  onChangeBrewVolumeMl,
  onChangeVolumeUnit,
  onResetBrewVolume,
  bottles,
  dropInputs,
  onChangeDropInput,
  finishedWater,
  finishedStrengthTestId,
  finishedIonsTestId,
  extraIonRow,
  roundFinishedReadings = false,
  formatFinishedValue,
  beforeMixer,
}: {
  sectionTestId?: string;
  mixerTestId: string;
  brewVolumeSectionTestId?: string;
  brewVolumeValueTestId?: string;
  brewVolumeSliderTestId?: string;
  brewVolumeInputTestId?: string;
  brewVolumeInputAriaLabel?: string;
  volumeUnitsAriaLabel: string;
  recommendedDoseLine?: string | null;
  recommendedDoseTestId?: string;
  subtitle: string;
  dropperSetup?: ReactNode;
  finishedStockItems?: ConcentrateDoseFinishedStockItem[];
  brewVolumeMl: number;
  volumeUnit: 'mL' | 'L' | 'Gal';
  onChangeBrewVolumeMl: (nextMl: number) => void;
  onChangeVolumeUnit: (nextUnit: 'mL' | 'L' | 'Gal') => void;
  onResetBrewVolume: () => void;
  bottles: ConcentrateDoseBottleRow[];
  dropInputs: Record<string, string>;
  onChangeDropInput: (bottleId: string, nextValue: string) => void;
  finishedWater: ConcentrateMixerFinishedWater;
  finishedStrengthTestId: string;
  finishedIonsTestId: string;
  extraIonRow?: ReactNode;
  roundFinishedReadings?: boolean;
  formatFinishedValue?: (value: number) => string;
  beforeMixer?: ReactNode;
}) {
  const safeBrewVolumeMl = Number.isFinite(brewVolumeMl) && brewVolumeMl > 0 ? brewVolumeMl : DEFAULT_MIXER_BREW_VOLUME_ML;
  const displayedVolumeScale = volumeUnit === 'L' ? 1000 : volumeUnit === 'Gal' ? ML_PER_GALLON : 1;
  const displayedVolume = safeBrewVolumeMl / displayedVolumeScale;
  const volumeText = formatMixerBrewVolume(safeBrewVolumeMl, volumeUnit);
  const clampedSliderMl = Math.min(2000, Math.max(50, safeBrewVolumeMl));
  // Open the ion breakdown by itself once the first drop goes in; the user can still close it.
  const hasDrops = bottles.some(bottle => Number(dropInputs[bottle.id]) > 0);
  const [breakdownOpen, setBreakdownOpen] = useState(hasDrops);
  const hadDrops = useRef(hasDrops);
  useEffect(() => {
    if (hasDrops && !hadDrops.current) setBreakdownOpen(true);
    hadDrops.current = hasDrops;
  }, [hasDrops]);

  const formatMetric = (value: number) => {
    if (formatFinishedValue) return formatFinishedValue(value);
    if (roundFinishedReadings) return Math.round(value).toLocaleString();
    return Number(value.toFixed(1)).toLocaleString(undefined, { maximumFractionDigits: 1 });
  };

  const adjustDrops = (bottleId: string, delta: number) => {
    const current = Number(dropInputs[bottleId] ?? '0');
    const safeCurrent = Number.isFinite(current) && current >= 0 ? Math.floor(current) : 0;
    onChangeDropInput(bottleId, String(Math.max(0, safeCurrent + delta)));
  };
  const adjustGrams = (bottleId: string, delta: number) => {
    const current = Number(dropInputs[bottleId] ?? '0');
    const safeCurrent = Number.isFinite(current) && current >= 0 ? current : 0;
    onChangeDropInput(bottleId, String(Math.max(0, Math.round((safeCurrent + delta) * 10) / 10)));
  };

  const shelf = useBottleShelf();
  const anyMeasuredStock = (finishedStockItems ?? []).some(item => parsePositiveDropMeasurement(item.measurement) !== null);
  const allMeasuredStock = (finishedStockItems?.length ?? 0) > 0
    && (finishedStockItems ?? []).every(item => parsePositiveDropMeasurement(item.measurement) !== null);

  return (
    <div className="space-y-4" data-concentrate-section="dose" data-testid={sectionTestId}>
      {dropperSetup}

      {finishedStockItems && finishedStockItems.length > 0 && (
        <details
          className="rounded-xl border border-slate-700/60 bg-slate-900/45 p-3"
          data-testid="concentrate-finished-stock-calibration"
        >
          <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-200 marker:hidden">
            <span className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-cyan-200" aria-hidden="true" />
              Weigh drops from this bottle (optional)
            </span>
            <span
              className="rounded-full border border-slate-700/70 bg-slate-950/50 px-2.5 py-0.5 text-[10px] font-medium text-slate-300"
              data-testid="concentrate-finished-stock-status"
            >
              {allMeasuredStock
                ? 'Measured concentrate drops'
                : anyMeasuredStock
                  ? 'Partially measured · remaining bottles are estimates'
                  : 'Drop figures are estimates'}
            </span>
          </summary>
          <div className="mt-3 space-y-2.5 border-t border-slate-700/50 pt-3">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Count drops of your finished concentrate onto a scale and enter both numbers. Without a saved weight, drop figures are estimates from your dropper calibration.
            </p>
            <div className="grid gap-2">
              {finishedStockItems.map(item => {
                const parsed = parsePositiveDropMeasurement(item.measurement);
                const dropsInput = item.measurement?.dropsInput ?? '';
                const weightInput = item.measurement?.weightInput ?? '';
                return (
                  <div
                    key={item.id}
                    className="grid gap-2 rounded-xl border border-slate-700/60 bg-slate-950/35 p-3 sm:grid-cols-[minmax(0,1fr)_96px_110px] sm:items-end"
                    data-testid={`finished-stock-calibration-${item.id}`}
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-slate-100">{item.label}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        {parsed
                          ? `Measured: ${parsed.gramsPerDrop.toFixed(4)} g/drop (${(1 / parsed.gramsPerDrop).toFixed(1)} drops/g)`
                          : 'Estimate only until weighed'}
                      </span>
                    </div>
                    <label className="text-[10px] font-medium text-slate-400">
                      Drops
                      <input
                        type="number"
                        min="1"
                        step="1"
                        inputMode="numeric"
                        aria-label={`Measured drops from ${item.label}`}
                        data-testid={`finished-stock-drops-${item.id}`}
                        className="mt-1 min-h-10 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 text-sm font-semibold tabular-nums text-white outline-none focus:border-cyan-300"
                        value={dropsInput}
                        onChange={event => item.onChange({ dropsInput: event.target.value, weightInput })}
                      />
                    </label>
                    <label className="text-[10px] font-medium text-slate-400">
                      Weight (g)
                      <input
                        type="number"
                        min="0.001"
                        step="0.01"
                        inputMode="decimal"
                        aria-label={`Measured weight in grams for ${item.label}`}
                        data-testid={`finished-stock-weight-${item.id}`}
                        className="mt-1 min-h-10 w-full rounded-lg border border-slate-700/70 bg-slate-900/70 px-2.5 text-sm font-semibold tabular-nums text-white outline-none focus:border-cyan-300"
                        value={weightInput}
                        onChange={event => item.onChange({ dropsInput, weightInput: event.target.value })}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </details>
      )}

      {beforeMixer}

      <section
        className="space-y-3 rounded-2xl border border-violet-300/20 bg-gradient-to-br from-violet-400/[0.07] via-slate-800/75 to-cyan-400/[0.04] p-4 shadow-xl sm:p-5"
        data-testid={mixerTestId}
      >
        {recommendedDoseLine && (
          <p
            className="rounded-xl border border-cyan-300/25 bg-cyan-400/[0.08] px-3 py-2 text-xs font-semibold text-cyan-100"
            data-testid={recommendedDoseTestId ?? 'concentrate-recommended-dose-line'}
          >
            Recommended dose for {volumeText}: <span className="tabular-nums text-white">{recommendedDoseLine}</span>
          </p>
        )}

        <div data-testid={brewVolumeSectionTestId} className="space-y-3 rounded-xl border border-slate-700/50 bg-slate-950/30 p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Droplet className="h-4 w-4 text-violet-200" aria-hidden="true" /> Mix brewing water
              </h3>
              <p className="mt-1 text-[10px] text-slate-400">{subtitle}</p>
            </div>
            <strong
              className="text-sm tabular-nums text-violet-100"
              data-testid={brewVolumeValueTestId}
            >
              {volumeText}
            </strong>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/35 p-1"
              role="group"
              aria-label={volumeUnitsAriaLabel}
            >
              {(['mL', 'L', 'Gal'] as const).map(unit => (
                <button
                  key={unit}
                  type="button"
                  aria-pressed={volumeUnit === unit}
                  onClick={() => onChangeVolumeUnit(unit)}
                  className={`min-h-10 rounded-md px-3 py-2 text-[10px] font-semibold transition ${
                    volumeUnit === unit
                      ? 'bg-cyan-300/20 text-cyan-100 ring-1 ring-cyan-200/30'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {brewVolumeInputTestId && (
                <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span>mL</span>
                  <input
                    aria-label={brewVolumeInputAriaLabel ?? 'Brewing water in mL'}
                    data-testid={brewVolumeInputTestId}
                    type="number"
                    min="1"
                    step="25"
                    className="min-h-10 w-20 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-center text-xs font-semibold tabular-nums text-white outline-none focus:border-cyan-300"
                    value={Math.round(safeBrewVolumeMl)}
                    onChange={event => {
                      const next = Number(event.target.value);
                      if (Number.isFinite(next) && next > 0) onChangeBrewVolumeMl(next);
                    }}
                  />
                </label>
              )}
              <button
                type="button"
                aria-label="Reset brew volume"
                onClick={onResetBrewVolume}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-900/60 px-3 py-2 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-200/40 hover:text-cyan-100"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          <input
            type="range"
            aria-label="Final brewing water volume"
            aria-valuetext={volumeText}
            data-testid={brewVolumeSliderTestId}
            min={50 / displayedVolumeScale}
            max={2000 / displayedVolumeScale}
            step={10 / displayedVolumeScale}
            value={clampedSliderMl / displayedVolumeScale}
            onChange={event => onChangeBrewVolumeMl(Number(event.target.value) * displayedVolumeScale)}
            className="h-10 w-full cursor-pointer accent-cyan-300"
          />
          <div className="flex justify-between text-[9px] tabular-nums text-slate-500">
            <span>50 mL</span>
            <span className="text-cyan-100/65">Brewing water</span>
            <span>2 L</span>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {bottles.map(bottle => {
            const rawValue = dropInputs[bottle.id] ?? '0';
            const byGrams = bottle.doseUnit === 'grams';
            const unitWord = byGrams ? 'grams' : 'drops';
            const numericDrops = Number(rawValue);
            const safeDrops = Number.isFinite(numericDrops) && numericDrops > 0 ? numericDrops : 0;
            const overFiftyLabel = !byGrams && safeDrops > 50
              ? formatDropCountWithOptionalGrams({
                  drops: safeDrops,
                  gramsPerDrop: bottle.gramsPerDrop,
                })
              : null;
            return (
              <div
                key={bottle.id}
                className="grid min-w-0 grid-cols-1 items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5 text-sm text-slate-200 sm:grid-cols-[minmax(0,1fr)_150px] sm:gap-3"
                data-testid={bottle.rowTestId}
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-slate-200" style={bottle.color ? { color: bottle.color } : undefined}>{bottle.label}</span>
                  {bottle.sublabel && <span className="block text-[9px] text-amber-200/70">{bottle.sublabel}</span>}
                  {overFiftyLabel && (
                    <span
                      className="mt-0.5 block text-[10px] font-semibold tabular-nums text-cyan-200"
                      data-testid={bottle.gramsTestId ?? `mixer-grams-${bottle.id}`}
                    >
                      {overFiftyLabel}
                    </span>
                  )}
                  {bottle.note && (
                    <span className="mt-0.5 block text-[10px] font-semibold tabular-nums text-cyan-200" data-testid={bottle.noteTestId}>
                      {bottle.note}
                    </span>
                  )}
                </span>
                <span className="grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-center gap-1" role="group" aria-label={`Dose of ${bottle.label}`}>
                  <button
                    type="button"
                    aria-label={`Decrease ${unitWord} of ${bottle.label}`}
                    className="h-11 rounded-lg border border-slate-600/70 bg-slate-900/70 text-lg font-semibold text-slate-200 hover:border-violet-300/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                    onClick={() => byGrams ? adjustGrams(bottle.id, -GRAM_STEP) : adjustDrops(bottle.id, -1)}
                  >
                    −
                  </button>
                  <span className="relative min-w-0">
                    <input
                      aria-label={`${byGrams ? 'Grams' : 'Drops'} of ${bottle.label}`}
                      data-testid={bottle.inputTestId}
                      className={`h-11 w-full min-w-0 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-center text-sm font-semibold tabular-nums text-white outline-none focus:border-violet-300 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${byGrams ? 'pr-5' : ''}`}
                      type="number"
                      min="0"
                      step={byGrams ? String(GRAM_STEP) : '1'}
                      inputMode={byGrams ? 'decimal' : 'numeric'}
                      value={rawValue}
                      onChange={event => onChangeDropInput(bottle.id, event.target.value)}
                    />
                    {byGrams && <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-slate-400" aria-hidden="true">g</span>}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${unitWord} of ${bottle.label}`}
                    className="h-11 rounded-lg border border-slate-600/70 bg-slate-900/70 text-lg font-semibold text-slate-200 hover:border-violet-300/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                    onClick={() => byGrams ? adjustGrams(bottle.id, GRAM_STEP) : adjustDrops(bottle.id, 1)}
                  >
                    +
                  </button>
                </span>
                {bottle.shelfBottle && (
                  <SaveBottleButton
                    draft={bottle.shelfBottle}
                    shelf={shelf}
                    testId={`save-bottle-${bottle.id}`}
                    className="min-w-0 sm:col-span-2"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="grid gap-2 sm:grid-cols-3" data-testid={finishedStrengthTestId}>
          <div className="rounded-lg border border-orange-300/20 bg-slate-950/30 p-2.5 text-xs text-orange-100">
            GH · finished mix <strong className="block text-sm tabular-nums">{formatMetric(finishedWater.ghPpmAsCaco3)} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-teal-300/20 bg-slate-950/30 p-2.5 text-xs text-teal-100">
            KH · finished mix <strong className="block text-sm tabular-nums">{formatMetric(finishedWater.khPpmAsCaco3)} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-cyan-300/20 bg-slate-950/30 p-2.5 text-xs text-cyan-100">
            TDS · finished mix <strong className="block text-sm tabular-nums">{formatMetric(finishedWater.tdsPpm)} mg/L</strong>
          </div>
        </div>

        <details
          className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2"
          data-testid="concentrate-ion-breakdown"
          open={breakdownOpen}
          onToggle={event => setBreakdownOpen(event.currentTarget.open)}
        >
          <summary className="min-h-9 cursor-pointer text-xs font-semibold text-slate-200">Finished-mix ion breakdown</summary>
          <div className="mt-2">
            <ConcentrateIonRows values={finishedWater.ions} unit="mg/L" testId={finishedIonsTestId} />
            {extraIonRow}
          </div>
        </details>
      </section>
    </div>
  );
}
