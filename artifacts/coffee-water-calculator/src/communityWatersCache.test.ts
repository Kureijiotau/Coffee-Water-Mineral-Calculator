import { describe, expect, it } from 'vitest';
import {
  COMMUNITY_WATERS_CACHE_KEY,
  COMMUNITY_WATERS_STALE_MS,
  isCommunityWatersCacheStale,
  readCommunityWatersCache,
  writeCommunityWatersCache,
} from './communityWatersCache';
import type { CommunityWater } from './calculatorScreenShared';

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
  };
}

const evian: CommunityWater = { id: 1, name: 'Evian', ions: { calcium: 80, magnesium: 26 }, shared: 'yes' };

describe('community waters cache', () => {
  it('keeps the last catalog on the device and reads it back', () => {
    const storage = memoryStorage();
    writeCommunityWatersCache([evian], 1_000, storage);
    expect(readCommunityWatersCache(storage)).toEqual({ at: 1_000, waters: [evian] });
  });

  it('ignores an empty list, broken JSON and entries that are not waters', () => {
    const storage = memoryStorage();
    writeCommunityWatersCache([], 1_000, storage);
    expect(readCommunityWatersCache(storage)).toBeNull();
    storage.setItem(COMMUNITY_WATERS_CACHE_KEY, '{not json');
    expect(readCommunityWatersCache(storage)).toBeNull();
    storage.setItem(COMMUNITY_WATERS_CACHE_KEY, JSON.stringify({ at: 5, waters: [{ name: 3 }, evian] }));
    expect(readCommunityWatersCache(storage)?.waters).toEqual([evian]);
  });

  it('calls a missing or 12-hour-old catalog stale', () => {
    expect(isCommunityWatersCacheStale(null)).toBe(true);
    expect(isCommunityWatersCacheStale({ at: 0, waters: [evian] }, COMMUNITY_WATERS_STALE_MS)).toBe(false);
    expect(isCommunityWatersCacheStale({ at: 0, waters: [evian] }, COMMUNITY_WATERS_STALE_MS + 1)).toBe(true);
  });
});
