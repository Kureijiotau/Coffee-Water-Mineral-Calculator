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

function MineralAnalysisIonRow({
  id,
  value,
  isTargetPreview = false,
}: {
  id: IonId | 'lactate';
  value: number;
  isTargetPreview?: boolean;
}) {
  const isSupplementalLactate = id === 'lactate';
  const ion = isSupplementalLactate ? SUPPLEMENTAL_ION_MAP.lactate : ION_MAP[id];
  const style = isSupplementalLactate
    ? {
      '--ion-light-fg': '#0d6170',
      '--ion-border': 'rgba(13, 97, 112, 0.15)',
    } as CSSProperties
    : ionVisualStyle(id);
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[#0d6170]/15 py-2.5 last:border-b-0"
      style={{ ...style, borderBottomColor: 'var(--ion-border)' }}
    >
      <div className="min-w-0">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 font-mono text-[13px] font-bold tracking-tight text-[color:var(--ion-light-fg)]" title={ion.name}>{ion.formula}</span>
          <span className="truncate text-[11px] font-semibold tracking-tight text-[#173f49]">{ion.name}</span>
        </div>
        <div className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#47737a]/80">
          {isTargetPreview ? 'target concentration' : 'final concentration'}
        </div>
      </div>
      <div className="text-right">
        <div className="font-mono text-lg font-bold leading-none tabular-nums text-[color:var(--ion-light-fg)]">
          {value.toFixed(1)}
        </div>
        <div className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-[#47737a]">mg/L</div>
      </div>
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
  const otherModeledIonRows = additionalIonRows.filter(row => row.category === 'Other modeled ions');
  const supplementalIonRows = additionalIonRows.filter(row => row.category === 'Supplemental ions');
  const summary = [
    ['TDS', tds, 'ppm'],
    ['GH', gh, 'ppm'],
    ['KH', kh, 'ppm'],
  ] as const;
  // One decimal everywhere, matching the review card and the readings strip.
  const ghKhRatio = kh > 0 ? `${(gh / kh).toFixed(1)}:1` : '—';

  return (
    <aside
      className="relative overflow-hidden rounded-[1.35rem] border border-[#7cc3c5] bg-[#e9f3ee] text-[#173f49] shadow-[0_24px_70px_-35px_rgba(0,0,0,0.9)]"
      data-light-surface
      aria-label={isTargetPreview ? 'Target profile mineral preview' : 'Final mineral contribution'}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent 0, transparent 7px, rgba(13,97,112,0.12) 8px), repeating-linear-gradient(90deg, transparent 0, transparent 7px, rgba(13,97,112,0.08) 8px)',
        }}
      />
      <div className="relative p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#0d6170] pb-3">
          <div>
            <div className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#47737a]">
              {isTargetPreview ? 'Target profile' : 'Water profile'}
            </div>
            <h2 className="font-['Georgia'] text-lg font-bold tracking-tight text-[#173f49]">Mineral analysis</h2>
          </div>
          <div className="text-right">
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0d6170]">
              {isTargetPreview ? 'Target preview' : 'Current mix'}
            </div>
            <div className="mt-0.5 text-[9px] text-[#47737a]">
              {isTargetPreview ? 'selected profile targets' : 'final contribution'}
            </div>
          </div>
        </div>

        <div className="border-b border-[#0d6170]/35 py-3 text-center">
          <div className="mx-auto max-w-full truncate font-['Georgia'] text-2xl font-bold tracking-tight text-[#0d6170]" title={displayRecipeName}>
            {displayRecipeName}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2 text-[9px] text-[#47737a]">
            <span className="h-px w-6 bg-[#0d6170]/35" />
            <span>{isTargetPreview ? 'target profile · preview' : 'per litre of finished water'}</span>
            <span className="h-px w-6 bg-[#0d6170]/35" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-5 border-b border-[#0d6170]/35 py-3.5">
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">
              <span>Cations</span>
              <span className="h-px flex-1 bg-[#0d6170]/20" />
            </div>
            {RECIPE_CARD_CATION_ION_IDS.map(id => (
              <MineralAnalysisIonRow key={id} id={id} value={ionReadings[id] ?? 0} isTargetPreview={isTargetPreview} />
            ))}
          </div>
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">
              <span>Anions</span>
              <span className="h-px flex-1 bg-[#0d6170]/20" />
            </div>
            {RECIPE_CARD_ANION_ION_IDS.map(id => (
              <MineralAnalysisIonRow key={id} id={id} value={ionReadings[id] ?? 0} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        </div>

        {otherModeledIonRows.length > 0 && (
          <div className="border-b border-[#0d6170]/35 py-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">Other modeled ions</div>
            {otherModeledIonRows.map(row => (
              <MineralAnalysisIonRow key={row.id} id={row.id} value={row.value} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        )}

        {supplementalIonRows.length > 0 && (
          <div className="border-b border-[#0d6170]/35 py-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">Supplemental ions</div>
            {supplementalIonRows.map(row => (
              <MineralAnalysisIonRow key={row.id} id={row.id} value={row.value} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 border-b border-[#0d6170]/35 py-3 text-center">
          {summary.map(([label, value, unit]) => (
            <div
              key={label}
              className="rounded-lg border border-[#0d6170]/20 bg-white/40 px-2 py-2"
            >
              <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#47737a]">
                {label === 'TDS' ? (isTargetPreview ? 'Target TDS' : 'Approx. TDS') : label}
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0d6170]">{value.toFixed(1)}</div>
              <div className="text-[8px] uppercase tracking-wider text-[#47737a]">{unit}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 text-[9px] text-[#47737a]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold uppercase tracking-[0.12em]">
              Estimated {isTargetPreview ? 'target' : 'final'} TDS: <span className="font-mono text-sm tabular-nums text-[#0d6170]">{tds.toFixed(1)}</span> ppm
            </span>
            <span className="font-semibold uppercase tracking-[0.12em]">
              GH:KH ratio: <span className="font-mono text-sm tabular-nums text-[#0d6170]">{ghKhRatio}</span>
            </span>
          </div>
          <span className="font-mono font-bold uppercase tracking-[0.12em]">mg/L = ppm</span>
        </div>
      </div>
    </aside>
  );
}
