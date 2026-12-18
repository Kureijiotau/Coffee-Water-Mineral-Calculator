import type { IonId } from '@/waterData';
import { ACTIVE_ION_IDS } from '@/waterData';
import { getAccountSyncStorageKey, writeAccountSyncStorageValue } from './accountSyncStorage';

export type IonicTargetValues = Partial<Record<IonId, number>>;

/** One water poured into a saved recipe, as the water card holds it. */
export interface WatermancerRecipeWater {
  id: string;
  name: string;
  ions: Record<string, string>;
  metadata: Record<string, string>;
  volumeMl: string;
  sourceLocalId?: string;
}

/** The waters and salts a profile was saved from, so picking the profile puts them back. */
export interface WatermancerProfileRecipe {
  liters: string;
  volumeUnit: 'liters' | 'gallons';
  mineralWaters: WatermancerRecipeWater[];
  additionWaters: WatermancerRecipeWater[];
  /** Each salt in the mix: mg of the form weighed, for the whole batch. */
  salts: Record<string, { mg: number; formIdx: number }>;
  silicaDrops?: number;
}

export interface WatermancerProfile {
  id: string;
  name: string;
  targets: IonicTargetValues;
  /** Final readings from the recipe that produced this saved target profile. */
  finishedIons?: IonicTargetValues;
  /** The waters and salts behind those readings, when the profile was saved from a mix. */
  recipe?: WatermancerProfileRecipe;
  source?: string;
  sourceUrl?: string;
  details?: string;
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
    && Object.values(value as object).every(item => typeof item === 'string');
}

function readRecipeWaters(value: unknown): WatermancerRecipeWater[] | null {
  if (!Array.isArray(value)) return null;
  const waters: WatermancerRecipeWater[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const water = item as Partial<WatermancerRecipeWater>;
    if (
      typeof water.id !== 'string' || typeof water.name !== 'string' || typeof water.volumeMl !== 'string'
      || !isStringRecord(water.ions) || !isStringRecord(water.metadata)
    ) return null;
    waters.push({
      id: water.id,
      name: water.name,
      ions: { ...water.ions },
      metadata: { ...water.metadata },
      volumeMl: water.volumeMl,
      ...(typeof water.sourceLocalId === 'string' ? { sourceLocalId: water.sourceLocalId } : {}),
    });
  }
  return waters;
}

/** A stored recipe, or undefined when it is missing or not one this app wrote. */
export function readWatermancerProfileRecipe(value: unknown): WatermancerProfileRecipe | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const recipe = value as Partial<WatermancerProfileRecipe>;
  const mineralWaters = readRecipeWaters(recipe.mineralWaters);
  const additionWaters = readRecipeWaters(recipe.additionWaters ?? []);
  if (
    typeof recipe.liters !== 'string'
    || (recipe.volumeUnit !== 'liters' && recipe.volumeUnit !== 'gallons')
    || !mineralWaters || !additionWaters
    || !recipe.salts || typeof recipe.salts !== 'object'
  ) return undefined;
  const salts: WatermancerProfileRecipe['salts'] = {};
  for (const [saltId, dose] of Object.entries(recipe.salts)) {
    const mg = Number(dose?.mg);
    const formIdx = Number(dose?.formIdx);
    if (!Number.isFinite(mg) || mg < 0 || !Number.isInteger(formIdx) || formIdx < 0) return undefined;
    salts[saltId] = { mg, formIdx };
  }
  const silicaDrops = Number(recipe.silicaDrops);
  return {
    liters: recipe.liters,
    volumeUnit: recipe.volumeUnit,
    mineralWaters,
    additionWaters,
    salts,
    ...(Number.isFinite(silicaDrops) && silicaDrops > 0 ? { silicaDrops } : {}),
  };
}

export function hasWatermancerFinalReadingDrift(
  profile: Pick<WatermancerProfile, 'targets'> | null | undefined,
  finalIons: IonicTargetValues,
): boolean {
  if (!profile) return false;

  return ACTIVE_ION_IDS.some(id => {
    const finalReading = finalIons[id] ?? 0;
    const target = profile.targets[id] ?? 0;
    if (!Number.isFinite(finalReading) || !Number.isFinite(target)) return false;
    return Number(finalReading.toFixed(4)) !== Number(target.toFixed(4));
  });
}

export function overwriteWatermancerProfileWithFinalReadings(
  profile: WatermancerProfile,
  finalIons: IonicTargetValues,
  recipe?: WatermancerProfileRecipe,
): WatermancerProfile {
  const finalReadings = Object.fromEntries(
    ACTIVE_ION_IDS.map(id => {
      const reading = Number(finalIons[id] ?? 0);
      return [id, Number.isFinite(reading) ? Math.max(reading, 0) : 0];
    }),
  ) as IonicTargetValues;

  const { recipe: _oldRecipe, ...rest } = profile;
  return {
    ...rest,
    targets: finalReadings,
    finishedIons: finalReadings,
    ...(recipe ? { recipe } : {}),
  };
}

/** The first "Saved profile N" that no saved profile is called yet. */
export function nextSavedProfileName(profiles: readonly Pick<WatermancerProfile, 'name'>[]): string {
  const taken = new Set(profiles.map(profile => profile.name.trim().toLowerCase()));
  let number = 1;
  while (taken.has(`saved profile ${number}`)) number += 1;
  return `Saved profile ${number}`;
}

/** The name itself, or "Name 2", "Name 3"… when a saved profile already has it. */
export function freeProfileName(name: string, profiles: readonly Pick<WatermancerProfile, 'name'>[]): string {
  const taken = new Set(profiles.map(profile => profile.name.trim().toLowerCase()));
  const base = name.trim();
  if (!taken.has(base.toLowerCase())) return base;
  let number = 2;
  while (taken.has(`${base} ${number}`.toLowerCase())) number += 1;
  return `${base} ${number}`;
}

/** The first profile whose ion values are these, to the hundredth of a mg/L shown on screen. */
export function findProfileWithSameIons<T extends { targets: IonicTargetValues }>(
  profiles: readonly T[],
  ions: IonicTargetValues,
): T | undefined {
  const hundredths = (value: number | undefined) => {
    const number = Number(value ?? 0);
    return Number.isFinite(number) ? Math.round(Math.max(number, 0) * 100) : 0;
  };
  return profiles.find(profile => ACTIVE_ION_IDS.every(
    id => hundredths(profile.targets[id]) === hundredths(ions[id]),
  ));
}

export const WATERMANCER_PROFILES_STORAGE_KEY = 'cwm.watermancerProfiles';

function readProfiles(): WatermancerProfile[] {
  try {
    const stored = JSON.parse(
      localStorage.getItem(getAccountSyncStorageKey(WATERMANCER_PROFILES_STORAGE_KEY)) ?? '[]',
    ) as unknown;
    if (!Array.isArray(stored)) return [];
    const profiles = stored.flatMap(item => {
      if (!item || typeof item !== 'object') return [];
      const profile = item as Partial<WatermancerProfile>;
      if (typeof profile.id !== 'string' || typeof profile.name !== 'string' || !profile.targets) return [];
      const targets = Object.fromEntries(
        ACTIVE_ION_IDS.flatMap(id => {
          const value = Number(profile.targets?.[id]);
          return Number.isFinite(value) && value >= 0 ? [[id, value]] : [];
        }),
      ) as IonicTargetValues;
      const finishedIons = Object.fromEntries(
        ACTIVE_ION_IDS.flatMap(id => {
          const value = Number(profile.finishedIons?.[id]);
          return Number.isFinite(value) && value >= 0 ? [[id, value]] : [];
        }),
      ) as IonicTargetValues;
      const recipe = readWatermancerProfileRecipe(profile.recipe);
      return [{
        id: profile.id,
        name: profile.name,
        targets,
        ...(Object.keys(finishedIons).length > 0 ? { finishedIons } : {}),
        ...(recipe ? { recipe } : {}),
        ...(typeof profile.source === 'string' && profile.source.trim() ? { source: profile.source.trim() } : {}),
        ...(typeof profile.sourceUrl === 'string' && profile.sourceUrl.trim() ? { sourceUrl: profile.sourceUrl.trim() } : {}),
        ...(typeof profile.details === 'string' && profile.details.trim() ? { details: profile.details.trim() } : {}),
      }];
    });
    return profiles;
  } catch {
    return [];
  }
}

export function loadWatermancerProfiles(): WatermancerProfile[] {
  return readProfiles();
}

export function saveWatermancerProfiles(
  profiles: WatermancerProfile[],
  notifyLocalChange = true,
): void {
  writeAccountSyncStorageValue(
    WATERMANCER_PROFILES_STORAGE_KEY,
    JSON.stringify(profiles),
    notifyLocalChange,
  );
}

export function createWatermancerProfile(
  name: string,
  targets: IonicTargetValues,
  metadata?: Pick<WatermancerProfile, 'source' | 'sourceUrl' | 'details' | 'finishedIons' | 'recipe'>,
): WatermancerProfile {
  return {
    id: `watermancer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    targets: Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, Math.max(Number(targets[id] ?? 0), 0)]),
    ) as IonicTargetValues,
    ...(metadata?.finishedIons
      ? {
        finishedIons: Object.fromEntries(
          ACTIVE_ION_IDS.map(id => [id, Math.max(Number(metadata.finishedIons?.[id] ?? 0), 0)]),
        ) as IonicTargetValues,
      }
      : {}),
    ...(metadata?.recipe ? { recipe: metadata.recipe } : {}),
    ...(metadata?.source?.trim() ? { source: metadata.source.trim() } : {}),
    ...(metadata?.sourceUrl?.trim() ? { sourceUrl: metadata.sourceUrl.trim() } : {}),
    ...(metadata?.details?.trim() ? { details: metadata.details.trim() } : {}),
  };
}