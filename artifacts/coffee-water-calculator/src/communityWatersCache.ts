import type { CommunityWater } from './calculatorScreenShared';

/**
 * The last community water catalog, kept on the device so the browser opens at once
 * and refreshes quietly behind it.
 */
export const COMMUNITY_WATERS_CACHE_KEY = 'watermancer.communityWaters.v1';

/** After this long the app refreshes the catalog in the background, even if nobody opens it. */
export const COMMUNITY_WATERS_STALE_MS = 12 * 60 * 60 * 1000;

export type CommunityWatersCache = { at: number; waters: CommunityWater[] };

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

function deviceStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function isCommunityWater(value: unknown): value is CommunityWater {
  if (!value || typeof value !== 'object') return false;
  const water = value as Partial<CommunityWater>;
  return typeof water.name === 'string'
    && typeof water.shared === 'string'
    && Boolean(water.ions) && typeof water.ions === 'object' && !Array.isArray(water.ions);
}

export function readCommunityWatersCache(storage: ReadableStorage | undefined = deviceStorage()): CommunityWatersCache | null {
  try {
    const raw = storage?.getItem(COMMUNITY_WATERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CommunityWatersCache>;
    if (typeof parsed.at !== 'number' || !Array.isArray(parsed.waters)) return null;
    const waters = parsed.waters.filter(isCommunityWater);
    return waters.length > 0 ? { at: parsed.at, waters } : null;
  } catch {
    return null;
  }
}

export function writeCommunityWatersCache(
  waters: CommunityWater[],
  now = Date.now(),
  storage: WritableStorage | undefined = deviceStorage(),
): void {
  if (waters.length === 0) return;
  try {
    storage?.setItem(COMMUNITY_WATERS_CACHE_KEY, JSON.stringify({ at: now, waters }));
  } catch {
    // A full or blocked storage only costs the instant open next time.
  }
}

export function isCommunityWatersCacheStale(cache: CommunityWatersCache | null, now = Date.now()): boolean {
  return !cache || now - cache.at > COMMUNITY_WATERS_STALE_MS;
}
