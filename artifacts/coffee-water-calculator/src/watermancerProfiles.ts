import type { IonId } from '@/waterData';
import { ACTIVE_ION_IDS } from '@/waterData';
import { getAccountSyncStorageKey, writeAccountSyncStorageValue } from './accountSyncStorage';

export type IonicTargetValues = Partial<Record<IonId, number>>;

export interface WatermancerProfile {
  id: string;
  name: string;
  targets: IonicTargetValues;
  /** Final readings from the recipe that produced this saved target profile. */
  finishedIons?: IonicTargetValues;
  source?: string;
  sourceUrl?: string;
  details?: string;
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
): WatermancerProfile {
  const finalReadings = Object.fromEntries(
    ACTIVE_ION_IDS.map(id => {
      const reading = Number(finalIons[id] ?? 0);
      return [id, Number.isFinite(reading) ? Math.max(reading, 0) : 0];
    }),
  ) as IonicTargetValues;

  return {
    ...profile,
    targets: finalReadings,
    finishedIons: finalReadings,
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
      return [{
        id: profile.id,
        name: profile.name,
        targets,
        ...(Object.keys(finishedIons).length > 0 ? { finishedIons } : {}),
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
  metadata?: Pick<WatermancerProfile, 'source' | 'sourceUrl' | 'details' | 'finishedIons'>,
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
    ...(metadata?.source?.trim() ? { source: metadata.source.trim() } : {}),
    ...(metadata?.sourceUrl?.trim() ? { sourceUrl: metadata.sourceUrl.trim() } : {}),
    ...(metadata?.details?.trim() ? { details: metadata.details.trim() } : {}),
  };
}