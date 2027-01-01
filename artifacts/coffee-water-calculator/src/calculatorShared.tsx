// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { SALTS, type IonId, computeIonTotals, getSaltColorTokens, ION_MAP, SUPPLEMENTAL_ION_MAP } from '@/waterData';
import { type VolumeUnit, US_GALLON_IN_LITERS } from './volumeUnits';
import { type CSSProperties } from 'react';
import { ionVisualStyle } from './WatermancerIonProfileCard';
import { type RecipeCardAdditionalIonRow, RECIPE_CARD_CATION_ION_IDS, RECIPE_CARD_ANION_ION_IDS } from './waterRecipeImage';

export type SaltRow = { target: string; formIdx: number };

export function mergeRecipeStepTargets(
  activeTargets: Record<string, number>,
  suggestedTargets: Record<string, number>,
): Record<string, number> {
  return Object.fromEntries(
    SALTS.map(salt => {
      const activeTarget = Number(activeTargets[salt.id] ?? 0);
      const suggestedTarget = Number(suggestedTargets[salt.id] ?? 0);
      return [salt.id, activeTarget > 0 ? activeTarget : Math.max(suggestedTarget, 0)];
    }),
  );
}

export function computeModeledTds(
  saltTargets: Record<string, number>,
  baseIons: Partial<Record<IonId, number>> = {},
  dilution = 1,
): number {
  const finalIons = computeIonTotals(saltTargets, baseIons, dilution);
  return Object.values(finalIons).reduce((total, ppm) => total + ppm, 0);
}

export const num = (s: string): number => {
  const v = parseFloat(s);
  return !Number.isFinite(v) || v < 0 ? 0 : v;
};

export function volumeUnitShortLabel(unit: VolumeUnit): string {
  return unit === 'gallons' ? 'gal' : 'L';
}

/** Keep fractional mg and mL when resizing an already weighed Watermancer recipe. */
export function formatBatchAmount(value: number, decimals = 3): string {
  return String(Number(value.toFixed(decimals)));
}

export function formatVolumeValue(liters: number, unit: VolumeUnit): string {
  const value = unit === 'gallons' ? liters / US_GALLON_IN_LITERS : liters;
  return value.toFixed(2).replace(/\.?0+$/, '');
}

export function saltVisualStyle(salt: typeof SALTS[number]): CSSProperties {
  const color = getSaltColorTokens(salt);
  return {
    borderColor: color.border,
    backgroundImage: `linear-gradient(135deg, ${color.primarySoft}, ${color.secondarySoft})`,
    boxShadow: `inset 3px 0 0 ${color.primary}, inset -3px 0 0 ${color.secondary}`,
  };
}

export function SaltIonBadges({
  salt,
  className = '',
}: {
  salt: typeof SALTS[number];
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`} aria-label={`Ions in ${salt.name}`}>
      {salt.ions.map(({ ionId }, index) => (
        <span key={ionId} className="inline-flex items-center gap-1" title={ION_MAP[ionId].name}>
          {index > 0 && <span className="text-slate-600">+</span>}
          <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle(ionId)}>
            {ION_MAP[ionId].formula}
          </span>
        </span>
      ))}
    </span>
  );
}

/** Shared with the Mineral analysis panel, so the whole recipe card reads as one piece. */
export const STEP_CARD = 'flex gap-3 rounded-[1.35rem] border border-slate-700/60 bg-slate-800/70 p-4';
export const STEP_NUMBER = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-950/70 text-xs font-bold text-slate-200 ring-1 ring-slate-600/60';
export const STEP_TITLE = 'text-base font-bold text-white';
export const STEP_EYEBROW = 'text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500';
export const STEP_ROW = 'flex items-center justify-between gap-3 border-b border-slate-700/45 py-2 last:border-b-0';
export const STEP_ROW_BLOCK = 'border-b border-slate-700/45 py-2 last:border-b-0';
export const STEP_AMOUNT = 'shrink-0 text-right text-[17px] font-extrabold leading-none tabular-nums text-white';

/** Neutral tokens for rows without an ion color of their own (lactate). */
const NEUTRAL_ION_FG = '#cbd5e1';

function ionRowColor(id: IonId | 'lactate'): string {
  return id === 'lactate' ? NEUTRAL_ION_FG : ION_MAP[id].color.foreground;
}

function MineralAnalysisIonRow({
  id,
  value,
  maximum,
}: {
  id: IonId | 'lactate';
  value: number;
  /** The largest reading on the card; bars are drawn against it. */
  maximum: number;
}) {
  const ion = id === 'lactate' ? SUPPLEMENTAL_ION_MAP.lactate : ION_MAP[id];
  const color = ionRowColor(id);
  const width = maximum > 0 ? Math.min(100, Math.max(0, (value / maximum) * 100)) : 0;
  return (
    <div className="border-b border-slate-700/45 py-2 last:border-b-0" data-testid={`mineral-analysis-${id}`}>
      <div className="flex items-baseline gap-2">
        <span className="text-sm font-semibold text-slate-100">{ion.name}</span>
        <span className="text-[11px] font-bold" style={{ color }}>{ion.formula}</span>
        <span className="ml-auto text-[15px] font-extrabold tabular-nums text-white">
          {value.toFixed(1)}
          <span className="ml-1 text-[9px] font-semibold text-slate-500">mg/L</span>
        </span>
      </div>
      <div className="mt-1.5 h-[7px] overflow-hidden rounded-full bg-slate-950/80" aria-hidden>
        <div
          className="h-full rounded-full"
          style={{
            width: `${width}%`,
            background: `linear-gradient(90deg, ${color}8c, ${color})`,
            boxShadow: `0 0 12px ${color}59`,
          }}
        />
      </div>
    </div>
  );
}

function MineralAnalysisGroup({ label, rows, maximum }: {
  label: string;
  rows: Array<{ id: IonId | 'lactate'; value: number }>;
  maximum: number;
}) {
  return (
    <div className="mt-3.5">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">{label}</div>
      {rows.map(row => <MineralAnalysisIonRow key={row.id} id={row.id} value={row.value} maximum={maximum} />)}
    </div>
  );
}

export function MineralAnalysisLabel({
  recipeName,
  ionReadings,
  additionalIonRows = [],
  tds,
  gh,
  kh,
  isTargetPreview = false,
}: {
  recipeName: string;
  ionReadings: Record<IonId, number>;
  additionalIonRows?: RecipeCardAdditionalIonRow[];
  tds: number;
  gh: number;
  kh: number;
  isTargetPreview?: boolean;
}) {
  const displayRecipeName = recipeName.trim() && recipeName !== 'Custom'
    ? recipeName
    : 'Mineral recipe';
  const cations = RECIPE_CARD_CATION_ION_IDS.map(id => ({ id, value: ionReadings[id] ?? 0 }));
  const anions = RECIPE_CARD_ANION_ION_IDS.map(id => ({ id, value: ionReadings[id] ?? 0 }));
  const otherModeled = additionalIonRows.filter(row => row.category === 'Other modeled ions');
  const supplemental = additionalIonRows.filter(row => row.category === 'Supplemental ions');
  const maximum = Math.max(0, ...[...cations, ...anions, ...additionalIonRows].map(row => row.value));
  // One decimal everywhere, matching the review card and the readings strip.
  const ghKhRatio = kh > 0 ? `${(gh / kh).toFixed(1)} : 1` : '—';
  // GH takes the colors of the ions it counts, KH the color of bicarbonate.
  const ghFrom = ION_MAP.calcium.color.foreground;
  const ghTo = ION_MAP.magnesium.color.foreground;
  const khColor = ION_MAP.bicarbonate.color.foreground;

  return (
    <aside
      className="rounded-[1.35rem] border border-slate-700/60 bg-slate-800/70 p-4 text-slate-200 shadow-[0_24px_70px_-35px_rgba(0,0,0,0.9)] sm:p-5"
      aria-label={isTargetPreview ? 'Target profile mineral preview' : 'Final mineral contribution'}
      data-testid="mineral-analysis"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
            Mineral analysis{isTargetPreview ? ' · target preview' : ''}
          </h2>
          <div className="mt-0.5 truncate text-lg font-bold text-white" title={displayRecipeName}>{displayRecipeName}</div>
          <div className="text-[10px] text-slate-500">{isTargetPreview ? 'selected profile targets' : 'per litre of finished water'}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">{isTargetPreview ? 'Target TDS' : 'TDS'}</div>
          <div className="text-[26px] font-extrabold leading-none tabular-nums text-white" data-testid="mineral-analysis-tds">{tds.toFixed(1)}</div>
          <div className="mt-0.5 text-[10px] text-slate-500">mg/L</div>
        </div>
      </div>

      <MineralAnalysisGroup label="Cations" rows={cations} maximum={maximum} />
      <MineralAnalysisGroup label="Anions" rows={anions} maximum={maximum} />
      {otherModeled.length > 0 && <MineralAnalysisGroup label="Other modeled ions" rows={otherModeled} maximum={maximum} />}
      {supplemental.length > 0 && <MineralAnalysisGroup label="Supplemental ions" rows={supplemental} maximum={maximum} />}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] overflow-hidden rounded-2xl border border-slate-700/45" data-testid="mineral-analysis-hardness">
        <div className="min-w-0 px-3.5 py-3" style={{ background: `linear-gradient(120deg, ${ghFrom}4d, ${ghTo}1a)` }}>
          <div className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: ghFrom }}>GH</div>
          <div className="text-[28px] font-extrabold leading-tight tabular-nums text-white" data-testid="mineral-analysis-gh">{gh.toFixed(1)}</div>
          <div className="text-[10px] text-slate-300/70">hardness</div>
        </div>
        <div className="grid place-items-center bg-slate-950 px-2.5 text-center">
          <div>
            <div className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-500">GH : KH</div>
            <div className="whitespace-nowrap text-base font-extrabold tabular-nums text-white" data-testid="mineral-analysis-ratio">{ghKhRatio}</div>
          </div>
        </div>
        <div className="min-w-0 px-3.5 py-3 text-right" style={{ background: `linear-gradient(240deg, ${khColor}47, ${khColor}0f)` }}>
          <div className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: khColor }}>KH</div>
          <div className="text-[28px] font-extrabold leading-tight tabular-nums text-white" data-testid="mineral-analysis-kh">{kh.toFixed(1)}</div>
          <div className="text-[10px] text-slate-300/70">buffer</div>
        </div>
      </div>
      <div className="mt-2 text-right text-[9px] text-slate-500">GH and KH in mg/L as CaCO₃</div>
    </aside>
  );
}
