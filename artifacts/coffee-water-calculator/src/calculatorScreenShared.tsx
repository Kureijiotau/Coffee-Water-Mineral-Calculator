// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { lazy } from 'react';
import { computeSaltMg, type IonId, ION_MAP, IONS } from '@/waterData';
import { type WatermancerIonSourcePreference } from './watermancerPlan';
import { type VolumeUnit } from './volumeUnits';
import { type WaterMetadata } from '@/localWaters';

export const LabelScanner = lazy(() => import('./LabelScanner'));

export function computeRecipeStockSaltMassMg(
  targetPpm: number,
  strength: number,
  hydrationMass: number,
  anhydrousMass: number,
): number {
  if (
    !Number.isFinite(targetPpm) || targetPpm <= 0
    || !Number.isFinite(strength) || strength <= 0
  ) {
    return 0;
  }
  return computeSaltMg(targetPpm, 1, hydrationMass, anhydrousMass) * strength;
}
export const WATERMANCER_ION_SOURCE_OPTIONS: Array<{
  value: WatermancerIonSourcePreference;
  label: string;
}> = [
  { value: 'water-only', label: 'Water only' },
  { value: 'water-then-salt', label: 'Water then salt' },
  { value: 'salt-only', label: 'Salt only' },
  { value: 'dont-care', label: 'Optimized' },
];

export function volumeUnitLabel(unit: VolumeUnit): string {
  return unit === 'gallons' ? 'gallons' : 'liters';
}

export function VolumeUnitToggle({
  unit,
  onToggle,
  className = '',
}: {
  unit: VolumeUnit;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`rounded-md border border-cyan-300/25 bg-cyan-400/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 transition hover:border-cyan-200/50 hover:bg-cyan-400/20 focus:outline-none focus:ring-2 focus:ring-cyan-300/60 ${className}`}
      aria-label={`Switch volume units to ${unit === 'liters' ? 'gallons' : 'liters'}`}
      title={`Switch to ${unit === 'liters' ? 'gallons' : 'liters'}`}
    >
      {volumeUnitLabel(unit)}
    </button>
  );
}

export const API_BASE: string = import.meta.env.VITE_API_URL ?? '';

export function metadataToStrings(metadata?: WaterMetadata): Partial<Record<keyof WaterMetadata, string>> {
  if (!metadata) return {};
  return Object.fromEntries(
    Object.entries(metadata)
      .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
      .map(([key, value]) => [key, String(value)]),
  ) as Partial<Record<keyof WaterMetadata, string>>;
}

export function metadataToNumbers(metadata: Partial<Record<keyof WaterMetadata, string>>): WaterMetadata | undefined {
  const values: WaterMetadata = {};
  for (const [key, rawValue] of Object.entries(metadata) as [keyof WaterMetadata, string | undefined][]) {
    const value = parseFloat(rawValue ?? '');
    if (Number.isFinite(value) && value >= 0) values[key] = value;
  }
  return Object.keys(values).length > 0 ? values : undefined;
}

export interface CommunityWater {
  id: number;
  name: string;
  ions: Record<string, number>;
  shared: string;
  metadata?: WaterMetadata;
}

export const COMMUNITY_BROWSER_ION_IDS: IonId[] = [
  'magnesium', 'bicarbonate', 'sodium', 'calcium', 'sulfate', 'chloride', 'potassium',
];

export const communityBrowserIonLabel = (id: IonId): string => ION_MAP[id]?.formula ?? id;

export function communityBrowserNote(water: CommunityWater): { text: string; ionIds: IonId[] } {
  const ranked = COMMUNITY_BROWSER_ION_IDS
    .map(id => ({ id, value: Number(water.ions[id] ?? 0) }))
    .sort((a, b) => b.value - a.value);
  const top = ranked[0];
  const second = ranked[1];
  if (!top || top.value <= 0) return { text: 'low mineral canvas', ionIds: ['bicarbonate'] };
  if (top.id === 'bicarbonate' && second?.id === 'magnesium') return { text: 'high Mg + buffer', ionIds: ['magnesium', 'bicarbonate'] };
  if (top.id === 'sodium' && second?.id === 'chloride') return { text: 'high sodium + chloride', ionIds: ['sodium', 'chloride'] };
  if (top.id === 'sulfate' && second?.id === 'calcium') return { text: 'sulfate + body', ionIds: ['sulfate', 'calcium'] };
  if (top.id === 'calcium' && second?.id === 'sulfate') return { text: 'calcium + sulfate', ionIds: ['calcium', 'sulfate'] };
  return {
    text: `high ${ION_MAP[top.id].name.toLowerCase()}`,
    ionIds: second && second.value > 0 ? [top.id, second.id] : [top.id],
  };
}

export const COMPARISON_ION_IDS: IonId[] = [
  'sodium', 'potassium', 'magnesium', 'calcium', 'chloride', 'sulfate', 'bicarbonate',
];

export const COMPARISON_ION_LABELS = Object.fromEntries(
  IONS.map(ion => [ion.id, ion.formula]),
) as Record<IonId, string>;

export function formatIonDeviation(value: number): string {
  const rounded = Math.abs(value) >= 10 ? Math.round(Math.abs(value)) : Number(Math.abs(value).toFixed(1));
  if (rounded === 0) return '0';
  return `${value > 0 ? '+' : '−'}${rounded}`;
}

export function MineralWaterBeaker({ active }: { active: boolean }) {
  return (
    <span
      className={`mineral-water-beaker inline-flex h-4 w-4 items-center justify-center ${active ? 'is-active' : ''}`}
      title={active ? 'Mineral water is contributing to this recipe' : 'No mineral water added yet'}
      aria-label={active ? 'Mineral water is contributing to this recipe' : 'No mineral water added yet'}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path d="M7 2.5h6M8 2.5v3.1L4.5 14a2.5 2.5 0 0 0 2.25 3.5h6.5A2.5 2.5 0 0 0 15.5 14L12 5.6V2.5" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5.55 12.25h8.9l1.05 2.1a2.15 2.15 0 0 1-1.93 3.15H6.43A2.15 2.15 0 0 1 4.5 14.35l1.05-2.1Z" fill="currentColor" fillOpacity={active ? 0.26 : 0.08} />
        <path className="mineral-water-liquid" d="M5.7 12.35c1.2-.65 2.1.65 3.25 0s2.05.65 3.25 0 2.05.65 3.15 0l.85 1.9a2.05 2.05 0 0 1-1.85 3H6.65a2.05 2.05 0 0 1-1.85-3l.9-1.9Z" fill="currentColor" fillOpacity={active ? 0.55 : 0.16} />
        <path d="M5.7 12.35c1.2-.65 2.1.65 3.25 0s2.05.65 3.25 0 2.05.65 3.15 0" stroke="currentColor" strokeOpacity={active ? 0.9 : 0.35} strokeWidth="0.85" strokeLinecap="round" />
      </svg>
    </span>
  );
}
