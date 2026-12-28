// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type TrafficLevel, type IonId, computeGH, computeKH, ION_MAP, ACTIVE_ION_IDS, type WaterProfile, classifyIon, AIKI_DEFAULT_PROFILE } from '@/waterData';
import { type WaterMetadata } from '@/localWaters';
import { StableNumberInput } from './components/StableNumberInput';
import { type RatioSwapKey, ionVisualStyle } from './WatermancerIonProfileCard';
import { completeIonTotals } from './watermancerSolver';
import { fmt } from './calculatorControls';

const TRAFFIC_STYLES: Record<TrafficLevel, { dot: string; text: string; border: string; bg: string; label: string }> = {
  green:  { dot: 'bg-emerald-400', text: 'text-emerald-300', border: 'border-emerald-500/40', bg: 'bg-emerald-500/10', label: 'In range' },
  yellow: { dot: 'bg-amber-400',   text: 'text-amber-300',   border: 'border-amber-500/40',   bg: 'bg-amber-500/10',   label: 'Elevated' },
  red:    { dot: 'bg-rose-400',    text: 'text-rose-300',    border: 'border-rose-500/40',    bg: 'bg-rose-500/10',    label: 'Too high' },
};

const WATER_METADATA_FIELDS: { key: keyof WaterMetadata; label: string; unit: string }[] = [
  { key: 'silica', label: 'Silica (SiO₂)', unit: 'mg/L' },
  { key: 'ph', label: 'pH', unit: '' },
  { key: 'tds', label: 'TDS', unit: 'mg/L' },
  { key: 'alkalinity', label: 'Alkalinity', unit: 'mg/L as CaCO₃' },
];

export function numericIons(ions: Record<string, number | string | undefined>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(ions).flatMap(([id, value]) => {
      const parsed = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(parsed) && parsed >= 0 ? [[id, parsed]] : [];
    }),
  );
}

export function HardnessBalanceScale({ gh, kh }: { gh: number; kh: number }) {
  const totalHardness = gh + kh;
  const khShare = totalHardness > 0 ? kh / totalHardness : 0.4;
  const angle = Math.max(-12, Math.min(12, (khShare - 0.4) * 45));
  const balanceLabel = angle < -1
    ? 'GH-heavy balance, tipped left'
    : angle > 1
      ? 'KH-heavy balance, tipped right'
      : 'Balanced around a 60% GH and 40% KH mix';

  return (
    <span
      className="inline-flex h-4 w-4 items-center justify-center text-indigo-300"
      title={balanceLabel}
      aria-label={balanceLabel}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path d="M10 5.5v10" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M7.25 17h5.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <path
          d="M10 15.5 8.2 17.8h3.6L10 15.5Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        <g
          style={{
            transformOrigin: '10px 5px',
            transform: `rotate(${angle}deg)`,
            transition: 'transform 500ms ease-out',
          }}
        >
          <path d="M3 5h14" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M3.8 5.5 2.4 10.5M16.2 5.5l1.4 5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
          <path d="M1.4 10.5h3.2M15.4 10.5h3.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M1.4 10.5c.35 1.25 1.05 1.8 1.6 1.8s1.25-.55 1.6-1.8M15.4 10.5c.35 1.25 1.05 1.8 1.6 1.8s1.25-.55 1.6-1.8" stroke="currentColor" strokeWidth="0.85" strokeLinecap="round" />
        </g>
        <circle cx="10" cy="5" r="1.35" fill="currentColor" />
      </svg>
    </span>
  );
}

export function WaterMetadataFields({
  metadata,
  onChange,
}: {
  metadata: Partial<Record<keyof WaterMetadata, string>>;
  onChange: (metadata: Partial<Record<keyof WaterMetadata, string>>) => void;
}) {
  return (
    <details className="rounded-lg border border-slate-700/50 bg-slate-900/25">
      <summary className="cursor-pointer select-none px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-300">
        Reported water metadata
      </summary>
      <div className="grid grid-cols-2 gap-2 border-t border-slate-700/40 p-3 sm:grid-cols-4">
        {WATER_METADATA_FIELDS.map(field => (
          <label key={field.key} className="block">
            <span className="mb-1 block text-[10px] text-slate-500">
              {field.label}{field.unit ? ` (${field.unit})` : ''}
            </span>
            <StableNumberInput
              inputMode="decimal"
              min="0"
              step={field.key === 'ph' ? '0.01' : 'any'}
              value={metadata[field.key] ?? ''}
              onChange={e => onChange({ ...metadata, [field.key]: e.target.value })}
              placeholder="—"
              className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm text-slate-100 placeholder-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60"
            />
          </label>
        ))}
      </div>
    </details>
  );
}

export function WaterHardnessRatioFooter({
  ions,
  swappedRatios,
  onSwapRatio,
}: {
  ions: Partial<Record<IonId, string>>;
  swappedRatios: Record<RatioSwapKey, boolean>;
  onSwapRatio: (key: RatioSwapKey) => void;
}) {
  const waterIons = completeIonTotals(
    numericIons(ions) as Partial<Record<IonId, number>>,
  );
  const gh = computeGH(waterIons);
  const kh = computeKH(waterIons);
  const ghKhFirst = swappedRatios['gh-kh'] ? kh : gh;
  const ghKhSecond = swappedRatios['gh-kh'] ? gh : kh;
  const ratio = ghKhSecond > 0 && Number.isFinite(ghKhFirst / ghKhSecond)
    ? `${(ghKhFirst / ghKhSecond).toFixed(1)} : 1`
    : '—';
  const monovalentTotal = (waterIons.sodium ?? 0) + (waterIons.potassium ?? 0);
  const divalentTotal = (waterIons.magnesium ?? 0) + (waterIons.calcium ?? 0);
  const monovalentPercentValue = divalentTotal > 0 && Number.isFinite(monovalentTotal / divalentTotal)
    ? (monovalentTotal / divalentTotal) * 100
    : null;
  const monovalentPercent = monovalentPercentValue == null
    ? '—'
    : `${monovalentPercentValue.toFixed(1)}%`;
  const monovalentPercentClass = monovalentPercentValue != null && monovalentPercentValue > 50
    ? 'text-rose-300'
    : monovalentPercentValue != null && monovalentPercentValue > 30
      ? 'text-amber-300'
      : 'text-slate-300';
  const ratioSummaries = [
    { first: 'magnesium' as const, second: 'calcium' as const, label: 'Mg:Ca' },
    { first: 'chloride' as const, second: 'sulfate' as const, label: 'Cl:SO₄' },
  ].map(({ first, second, label }, index) => {
    const key = (['mg-ca', 'cl-so4'] as const)[index];
    const displayedFirst = swappedRatios[key] ? second : first;
    const displayedSecond = swappedRatios[key] ? first : second;
    const firstValue = waterIons[displayedFirst] ?? 0;
    const secondValue = waterIons[displayedSecond] ?? 0;
    return {
      key,
      first: displayedFirst,
      second: displayedSecond,
      label: swappedRatios[key]
        ? `${ION_MAP[second].formula}:${ION_MAP[first].formula}`
        : label,
      ratio: secondValue > 0 && Number.isFinite(firstValue / secondValue)
        ? `${(firstValue / secondValue).toFixed(1)} : 1`
        : '—',
    };
  });

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-700/40 pt-2"
      aria-label={`Water hardness balance: GH ${fmt(gh)} ppm, KH ${kh > 0 ? `${fmt(kh)} ppm` : 'not available'}, ratio ${ratio}`}
    >
      <button
        type="button"
        onClick={() => onSwapRatio('gh-kh')}
        className="rounded px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 transition hover:bg-sky-500/10 hover:text-slate-300"
        title="Swap GH and KH"
      >
        {swappedRatios['gh-kh'] ? 'KH : GH' : 'GH : KH'} balance
      </button>
      <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
        <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle('magnesium')}>
          GH {fmt(gh)}
        </span>
        <span className="text-slate-600">:</span>
        <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle('bicarbonate')}>
          KH {kh > 0 ? fmt(kh) : '—'}
        </span>
        <span className="text-slate-600">·</span>
        <span className="text-slate-500">
          Ratio <span className="font-semibold text-sky-300">{ratio}</span>
        </span>
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-700/30 pt-1.5 text-[11px] tabular-nums">
        {ratioSummaries.map(({ key, first, second, ratio: relationshipRatio }) => (
          <button
            key={key}
            type="button"
            onClick={() => onSwapRatio(key)}
            className="rounded px-1 text-slate-500 transition hover:bg-sky-500/10 hover:text-slate-300"
            title={`Swap ${ION_MAP[first].formula} and ${ION_MAP[second].formula}`}
          >
            <span style={{ color: ION_MAP[first].color.foreground }}>{ION_MAP[first].formula}</span>
            <span className="text-slate-500">:</span>
            <span style={{ color: ION_MAP[second].color.foreground }}>{ION_MAP[second].formula}</span>{' '}
            <span className="font-semibold text-sky-300">{relationshipRatio}</span>
          </button>
        ))}
        <span className="rounded px-1 text-slate-500">
          <span style={{ color: ION_MAP.sodium.color.foreground }}>Na</span>
          <span> + </span>
          <span style={{ color: ION_MAP.potassium.color.foreground }}>K</span>
          <span className="mx-1">relative to</span>
          <span style={{ color: ION_MAP.magnesium.color.foreground }}>Mg</span>
          <span> + </span>
          <span style={{ color: ION_MAP.calcium.color.foreground }}>Ca</span>
          <span className={`ml-1 font-semibold ${monovalentPercentClass}`}>{monovalentPercent}</span>
          <span className="ml-1 text-[10px]">({fmt(monovalentTotal)} ppm)</span>
        </span>
      </div>
    </div>
  );
}

export function MineralWaterContributionSummary({
  ions,
  volumeMl,
  batchMl,
}: {
  ions: Partial<Record<IonId, string>>;
  volumeMl: number;
  batchMl: number;
}) {
  const sourceTotals = completeIonTotals(
    numericIons(ions) as Partial<Record<IonId, number>>,
  );
  const batchFraction = batchMl > 0 ? Math.max(volumeMl, 0) / batchMl : 0;
  const totals = completeIonTotals(
    Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, (sourceTotals[id] ?? 0) * batchFraction]),
    ) as Partial<Record<IonId, number>>,
  );
  const minerals: IonId[] = ['calcium', 'magnesium', 'sodium', 'potassium', 'bicarbonate'];
  const gh = computeGH(totals);
  const kh = computeKH(totals);

  return (
    <div className="rounded-lg border border-cyan-400/15 bg-slate-950/25 px-3 py-2.5">
      <div className="mb-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Mineral contribution
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] tabular-nums">
        {minerals.map(id => (
          <span key={id} className="inline-flex items-center gap-1" style={ionVisualStyle(id)}>
            <span className="font-semibold text-[color:var(--ion-fg)]">{ION_MAP[id].name}</span>
            <span className="text-slate-300">{(totals[id] ?? 0).toFixed(1)} ppm</span>
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-800/80 pt-2 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1 text-amber-200">
          <span className="font-semibold text-amber-300">GH</span>
          <span className="text-slate-300">{fmt(gh)} ppm</span>
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-200">
          <span className="font-semibold text-emerald-300">KH</span>
          <span className="text-slate-300">{fmt(kh)} ppm</span>
        </span>
        <span className="text-[10px] text-slate-500">as CaCO₃ in final batch</span>
      </div>
    </div>
  );
}

export function IonWatchDisclosure({
  ions,
  activeProfile,
}: {
  ions: Partial<Record<IonId, number>>;
  activeProfile: WaterProfile;
}) {
  const flaggedIons = ACTIVE_ION_IDS
    .map(id => {
      const ion = ION_MAP[id];
      const ppm = ions[id] ?? 0;
      const level = classifyIon(ppm, activeProfile.ranges[id]);
      return { id, ion, ppm, level };
    })
    .filter(item => item.level !== 'green');
  const watchLevel: TrafficLevel = flaggedIons.some(item => item.level === 'red')
    ? 'red'
    : flaggedIons.some(item => item.level === 'yellow')
      ? 'yellow'
      : 'green';

  return (
    <details data-testid="ion-watch-disclosure" className="group border-t border-indigo-400/15 bg-indigo-500/[0.035]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-xs text-slate-300 hover:bg-indigo-500/[0.06] sm:px-6 [&::-webkit-details-marker]:hidden">
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-500/10"
          aria-label={`Ion status: ${TRAFFIC_STYLES[watchLevel].label}`}
          title={`Ion status: ${TRAFFIC_STYLES[watchLevel].label}`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              watchLevel === 'green'
                ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.95)]'
                : watchLevel === 'yellow'
                  ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]'
                  : 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.95)]'
            }`}
          />
        </span>
        <span className="font-semibold">{activeProfile.name} ion check</span>
        <span className="text-slate-500">
          {flaggedIons.length === 0
            ? 'All monitored ions in range'
            : `${flaggedIons.length} ion${flaggedIons.length === 1 ? '' : 's'} to review`}
        </span>
        <span className="ml-auto text-slate-500 transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-2 border-t border-indigo-400/10 px-4 py-3 sm:px-6">
        <p className="text-[11px] leading-relaxed text-slate-500">
          Based on the final source-water-plus-salts mixture and {activeProfile.name} guidance.{' '}
          {activeProfile.id === AIKI_DEFAULT_PROFILE.id && (
            <a
              href="https://discord.com/channels/1194136643637096508/1423022322465505380/1504865270882373775"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 transition hover:text-indigo-200"
            >
              View Aiki&apos;s original Discord post
            </a>
          )}
        </p>
        {flaggedIons.length === 0 ? (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-[11px] text-emerald-200">
            No elevated or out-of-range ions detected.
          </p>
        ) : (
          flaggedIons.map(({ id, ion, ppm, level }) => {
            const style = TRAFFIC_STYLES[level];
            const range = activeProfile.ranges[id];
            return (
              <div
                key={id}
                className={`rounded-lg border ${style.border} ${style.bg} px-3 py-2.5`}
                style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className={`text-xs font-semibold ${style.text}`}>
                    <span className="text-[color:var(--ion-fg)]" title={ion.name}>{ion.formula}</span> · {style.label}
                  </span>
                  <span className={`font-mono text-[11px] ${style.text}`}>
                    {ppm.toFixed(1)} ppm · preferred &lt;{range.greenMax}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {ion.flagNotes[level]}
                </p>
              </div>
            );
          })
        )}
    </div>
    </details>
  );
}
