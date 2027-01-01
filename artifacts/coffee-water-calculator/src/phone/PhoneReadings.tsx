// The live readings of the water being made: a bar that stays on screen while you edit, and a sheet with the
// full composition. Numbers come straight from App (see PhoneStudioModel.readings).
import { ChevronDown } from 'lucide-react';
import { ION_MAP, classifyIon, computeGH, computeKH, findIonOvershoots, type IonId, type TrafficLevel, type WaterProfile } from '../waterData';
import { HelpTip } from '../HelpTip';
import { IonName } from '../ChemColor';
import { TasteCupMini, TasteCupPanel, useTasteCupHidden } from '../TasteCup';
import type { PhoneStudioModel } from './phoneModel';
import { formatIon } from './phoneFormat';
import { AnimatedNumber, Sheet, useChangePulse } from './ui';

export const MAIN_IONS: IonId[] = ['calcium', 'magnesium', 'sodium', 'potassium', 'bicarbonate', 'chloride', 'sulfate'];

export const shortIonLabel = (id: IonId) => (id === 'citrates' ? 'Cit' : (ION_MAP[id]?.formula ?? id).replace(/[⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+$/u, ''));

const LEVEL_BAR: Record<TrafficLevel, string> = {
  green: 'bg-emerald-400',
  yellow: 'bg-amber-400',
  red: 'bg-rose-500',
};

/** What the bar needs: the finished water and its TDS; with a profile, each ion gets its range color. */
type BarReadings = { finished: Record<IonId, number>; tds: number; profile?: WaterProfile };

const shownIons = (readings: BarReadings) => [
  ...MAIN_IONS,
  ...(readings.finished.citrates > 0.05 ? (['citrates'] as IonId[]) : []),
];

function IonChip({ id, value, level }: { id: IonId; value: number; level: TrafficLevel | null }) {
  const pulse = useChangePulse(Math.round(value * 10));
  const color = ION_MAP[id].color;
  return (
    <div
      className={`flex min-w-0 flex-col items-center rounded-xl px-0.5 pb-1.5 pt-1 ${pulse ? 'phone-pulse' : ''}`}
      style={{ background: value > 0 ? color.soft : 'rgb(30 41 59 / 0.5)', ['--pulse-color' as string]: color.shadow }}
      data-testid={`phone-ion-${id}`}
    >
      <span className="text-[10px] font-semibold leading-4" style={{ color: value > 0 ? color.foreground : 'rgb(100 116 139)' }}>
        {shortIonLabel(id)}
      </span>
      <AnimatedNumber
        value={value}
        format={formatIon}
        className={`text-[13px] font-semibold leading-4 ${value > 0 ? 'text-white' : 'text-slate-500'}`}
      />
      <span className={`mt-1 h-[3px] w-5 rounded-full ${level ? LEVEL_BAR[level] : 'bg-slate-700'}`} aria-hidden="true" />
    </div>
  );
}

function Metric({ label, value, testId }: { label: string; value: number; testId: string }) {
  const pulse = useChangePulse(Math.round(value * 10));
  return (
    <span className={`flex items-baseline gap-1 rounded-lg px-1 transition-colors ${pulse ? 'bg-white/10' : ''}`}>
      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</span>
      <AnimatedNumber value={value} format={formatIon} className="text-[17px] font-semibold text-white" />
      <span className="sr-only" data-testid={testId}>{formatIon(value)}</span>
    </span>
  );
}

export function ReadingsBar({ readings, onOpen, onOpenTaste, openLabel = "Open the water's full composition" }: {
  readings: BarReadings;
  onOpen: () => void;
  /** Opens the big taste cup. Without it the bar shows no cup. */
  onOpenTaste?: () => void;
  openLabel?: string;
}) {
  const { finished, profile } = readings;
  const ions = shownIons(readings);
  const cupHidden = useTasteCupHidden() || !onOpenTaste;
  return (
    <div className="relative px-3 pb-2.5 pt-2">
      {/* The whole bar opens the composition; the cup in its corner opens the taste cup. */}
      <button
        type="button"
        onClick={onOpen}
        data-testid="phone-readings"
        aria-label={openLabel}
        className="absolute inset-0 active:bg-white/[0.03]"
      />
      <div className="pointer-events-none relative flex min-h-[34px] items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <Metric label="GH" value={computeGH(finished)} testId="phone-gh" />
          <Metric label="KH" value={computeKH(finished)} testId="phone-kh" />
          <Metric label="TDS" value={readings.tds} testId="phone-tds" />
        </div>
        {cupHidden ? (
          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-cyan-300/90">
            Details
            <ChevronDown className="h-3.5 w-3.5 -rotate-90" aria-hidden="true" />
          </span>
        ) : (
          <button
            type="button"
            onClick={onOpenTaste}
            data-testid="phone-taste-button"
            aria-label="How this water may taste"
            className="pointer-events-auto -my-1 -mr-1 rounded-xl py-1 pl-1 pr-1.5 active:bg-white/10"
          >
            <TasteCupMini ions={finished} />
          </button>
        )}
      </div>
      <div className="pointer-events-none relative mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${ions.length}, minmax(0, 1fr))` }}>
        {ions.map(id => (
          <IonChip
            key={id}
            id={id}
            value={finished[id] ?? 0}
            level={profile && (finished[id] ?? 0) > 0.05 ? classifyIon(finished[id] ?? 0, profile.ranges[id]) : null}
          />
        ))}
      </div>
    </div>
  );
}

/** The big animated taste cup for the finished water, the same one the full site shows. */
export function TasteSheet({ open, onClose, readings }: { open: boolean; onClose: () => void; readings: PhoneStudioModel['readings'] }) {
  return (
    <Sheet open={open} onClose={onClose} title="Taste" testId="phone-taste">
      {open && <TasteCupPanel ions={readings.finished} className="border-none bg-transparent p-0" />}
    </Sheet>
  );
}

function CompositionRow({ id, readings }: { id: IonId; readings: PhoneStudioModel['readings'] }) {
  const total = readings.finished[id] ?? 0;
  const fromSalts = Math.min(total, Math.max(0, readings.fromSalts[id] ?? 0));
  const fromWater = Math.max(0, total - fromSalts);
  const range = readings.profile.ranges[id];
  const scale = Math.max(range ? range.yellowMax * 1.35 : 0, total * 1.08, 1);
  const pct = (value: number) => `${Math.min(100, (value / scale) * 100)}%`;
  const color = ION_MAP[id].color;
  const level = total > 0.05 && range ? classifyIon(total, range) : null;
  return (
    <li className="py-2.5" data-testid={`phone-composition-${id}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-baseline gap-2 text-[15px] font-medium">
          <IonName ionId={id} />
          <span className="text-xs text-slate-500">{ION_MAP[id].formula}</span>
        </span>
        <span className="flex items-baseline gap-1">
          <AnimatedNumber value={total} format={formatIon} className="text-[17px] font-semibold text-white" />
          <span className="text-[11px] text-slate-500">mg/L</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-800">
        {range && (
          <>
            <span className="absolute inset-y-0 left-0 bg-emerald-400/10" style={{ width: pct(range.greenMax) }} aria-hidden="true" />
            <span className="absolute inset-y-0 bg-amber-400/10" style={{ left: pct(range.greenMax), width: `calc(${pct(range.yellowMax)} - ${pct(range.greenMax)})` }} aria-hidden="true" />
          </>
        )}
        <span
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out"
          style={{ width: pct(fromSalts), background: color.bar }}
          aria-hidden="true"
        />
        {fromWater > 0 && (
          <span
            className="absolute inset-y-0 rounded-full transition-[left,width] duration-300 ease-out"
            style={{
              left: pct(fromSalts),
              width: pct(fromWater),
              background: `repeating-linear-gradient(135deg, ${color.bar} 0 4px, ${color.soft} 4px 7px)`,
            }}
            aria-hidden="true"
          />
        )}
      </div>
      {readings.hasWater && total > 0.05 && (
        <p className="mt-1 text-[11px] text-slate-500">
          Salts {formatIon(fromSalts)} · Water {formatIon(fromWater)}
          {level === 'red' ? <span className="text-rose-300"> · high</span> : null}
        </p>
      )}
    </li>
  );
}

/** Once the taste cup is hidden, the composition is where it comes back from. */
function ShowCupAgain({ ions }: { ions: PhoneStudioModel['readings']['finished'] }) {
  const hidden = useTasteCupHidden();
  return hidden ? <TasteCupPanel ions={ions} className="mt-4 flex justify-center" /> : null;
}

export function CompositionSheet({ open, onClose, readings }: { open: boolean; onClose: () => void; readings: PhoneStudioModel['readings'] }) {
  const { finished } = readings;
  const ions = shownIons(readings);
  const gh = computeGH(finished);
  const kh = computeKH(finished);
  const overshoots = readings.hasWater ? findIonOvershoots(finished, readings.recipe, 0.5) : [];
  return (
    <Sheet open={open} onClose={onClose} title="Composition" testId="phone-composition" tall>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'GH', value: gh, unit: 'as CaCO₃' },
          { label: 'KH', value: kh, unit: 'as CaCO₃' },
          { label: 'TDS', value: readings.tds, unit: 'mg/L' },
        ].map(metric => (
          <div key={metric.label} className="rounded-2xl bg-slate-800/80 px-3 py-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{metric.label}</p>
            <AnimatedNumber value={metric.value} format={formatIon} className="block text-xl font-semibold text-white" />
            <p className="text-[10px] text-slate-500">{metric.unit}</p>
          </div>
        ))}
      </div>
      {gh > 0 && kh > 0 && (
        <p className="mt-2 text-center text-xs text-slate-400">GH : KH = {(gh / kh).toFixed(2)}</p>
      )}
      {overshoots.length > 0 && (
        <div className="mt-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100" data-testid="phone-overshoots">
          <span className="font-semibold">Water adds more than the recipe:</span>{' '}
          {overshoots.map((item, index) => (
            <span key={item.id}>
              {index > 0 ? ' · ' : ''}
              <IonName ionId={item.id}>{shortIonLabel(item.id)}</IonName> +{formatIon(item.amount)}
            </span>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span className="flex items-center gap-3">
          {readings.hasWater ? (
            <>
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-slate-300" /> Salts</span>
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full" style={{ background: 'repeating-linear-gradient(135deg, rgb(203 213 225) 0 3px, transparent 3px 5px)' }} /> Water</span>
            </>
          ) : (
            <span>mg/L in the finished water</span>
          )}
        </span>
        <span className="flex items-center gap-1">
          {readings.profile.name}
          <HelpTip
            testId="phone-ranges-help"
            label="About the colors"
            align="right"
            text={`Shaded zones are ${readings.profile.name}'s ranges: green is comfortable, amber is elevated, past that is high. Striped parts of a bar come from the mineral water.`}
          />
        </span>
      </div>
      <ul className="mt-1 divide-y divide-white/5">
        {ions.map(id => <CompositionRow key={id} id={id} readings={readings} />)}
      </ul>
      <ShowCupAgain ions={finished} />
    </Sheet>
  );
}
