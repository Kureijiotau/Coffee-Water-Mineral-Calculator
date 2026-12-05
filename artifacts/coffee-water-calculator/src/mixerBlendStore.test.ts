import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AccountSyncData } from '@workspace/api-client-react';
import {
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
  setAccountSyncScope,
  type AccountSyncLocalData,
  type DiyConcentrateStoredInputs,
} from './accountSyncStorage';
import { emptyAccountSyncData, mergeAccountSyncWithRemote, mergeFirstDeviceAccountData } from './accountSyncMerge';
import {
  deleteMixerBlend,
  emptyMixerBlendCollection,
  emptyMixerBlendState,
  newLiquidPart,
  saveMixerBlend,
  type MixerBlendCollection,
} from './mixerBlend';
import { loadMixerBlends, saveMixerBlends } from './mixerBlendStore';
import { normalizeWaterMixSourceSnapshot, WATER_MIXER_STORAGE_KEY, type WaterMixRecipe } from './waterMixer';

class MemoryStorage {
  private items = new Map<string, string>();
  getItem(key: string) { return this.items.get(key) ?? null; }
  setItem(key: string, value: string) { this.items.set(key, String(value)); }
  removeItem(key: string) { this.items.delete(key); }
  clear() { this.items.clear(); }
}

const NOW = new Date('2026-12-05T10:00:00.000Z');
const LATER = new Date('2026-12-05T11:00:00.000Z');

const spring = normalizeWaterMixSourceSnapshot({ name: 'Spring', sourceKind: 'database', sourceId: 'db:spring', ions: { calcium: 40 } });
const mix = { ...emptyMixerBlendState(), parts: [newLiquidPart('water', spring, 250)] };

function blendsNamed(...names: string[]): MixerBlendCollection {
  return names.reduce(
    (collection, name) => saveMixerBlend(collection, name, mix, NOW)!.collection,
    emptyMixerBlendCollection(),
  );
}

const names = (collection: MixerBlendCollection | undefined) =>
  collection?.records.map(blend => blend.name).sort() ?? [];

describe('saved blends on this device', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
  });
  afterEach(() => {
    setAccountSyncScope(null);
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('keeps blends in the synced Concentrates record without touching its other settings', () => {
    saveDiyConcentrateInputs({ calibrationDropsInput: '100' }, false);
    expect(saveMixerBlends(blendsNamed('Morning'))).toBe(true);
    const stored = loadDiyConcentrateInputs();
    expect(stored.calibrationDropsInput).toBe('100');
    expect(names(stored.mixerBlends)).toEqual(['Morning']);
    expect(names(loadMixerBlends())).toEqual(['Morning']);
  });

  it('brings over the old Mixer’s blends once, so deleting them later sticks', () => {
    const legacy: WaterMixRecipe = {
      id: 'mix-old',
      name: 'Old blend',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      sourceA: spring,
      sourceB: spring,
      volumeAMl: 300,
      volumeBMl: 200,
      finalIons: spring.ions,
    };
    localStorage.setItem(WATER_MIXER_STORAGE_KEY, JSON.stringify([legacy]));
    const converted = loadMixerBlends();
    expect(names(converted)).toEqual(['Old blend']);
    expect(names(loadDiyConcentrateInputs().mixerBlends)).toEqual(['Old blend']);

    saveMixerBlends(deleteMixerBlend(converted, 'mix-old', LATER));
    expect(loadMixerBlends().records).toEqual([]);
  });

  it('keeps each account’s blends apart on a shared device', () => {
    setAccountSyncScope('user-a');
    saveMixerBlends(blendsNamed('A’s blend'));
    setAccountSyncScope('user-b');
    expect(loadMixerBlends().records).toEqual([]);
    setAccountSyncScope('user-a');
    expect(names(loadMixerBlends())).toEqual(['A’s blend']);
  });

  it('reads stored dates in the one form the account returns them in', () => {
    const blends = blendsNamed('Morning');
    const offset = {
      ...blends,
      records: blends.records.map(blend => ({ ...blend, createdAt: '2026-12-05T12:00:00+02:00' })),
    };
    saveDiyConcentrateInputs({ mixerBlends: offset }, false);
    expect(loadMixerBlends().records[0].createdAt).toBe('2026-12-05T10:00:00.000Z');
  });
});

describe('syncing saved blends', () => {
  it('keeps both devices’ blends through an account sync, whichever settings win', () => {
    const baseline: AccountSyncData = { ...emptyAccountSyncData(), diyConcentrateInputs: { desiredPpmInput: '500' } };
    const remote: AccountSyncData = {
      ...baseline,
      revision: 2,
      diyConcentrateInputs: { desiredPpmInput: '600', mixerBlends: blendsNamed('Laptop') } as AccountSyncData['diyConcentrateInputs'],
    };
    const local: AccountSyncLocalData = {
      alchemistProfiles: [],
      watermancerProfiles: [],
      diyConcentrateInputs: { desiredPpmInput: '700', mixerBlends: blendsNamed('Phone') },
      waterTastingCollection: { records: [], deletions: [] },
    };
    const merged = mergeAccountSyncWithRemote(baseline, local, remote);
    expect(names((merged.diyConcentrateInputs as DiyConcentrateStoredInputs).mixerBlends)).toEqual(['Laptop', 'Phone']);
  });

  it('carries a delete made on this device to the account', () => {
    const shared = blendsNamed('Morning', 'Evening');
    const morning = shared.records.find(blend => blend.name === 'Morning')!;
    const baseline: AccountSyncData = {
      ...emptyAccountSyncData(),
      diyConcentrateInputs: { mixerBlends: shared } as AccountSyncData['diyConcentrateInputs'],
    };
    const local: AccountSyncLocalData = {
      alchemistProfiles: [],
      watermancerProfiles: [],
      diyConcentrateInputs: { mixerBlends: deleteMixerBlend(shared, morning.id, LATER) },
      waterTastingCollection: { records: [], deletions: [] },
    };
    const merged = mergeAccountSyncWithRemote(baseline, local, { ...baseline, revision: 2 });
    const blends = (merged.diyConcentrateInputs as DiyConcentrateStoredInputs).mixerBlends;
    expect(names(blends)).toEqual(['Evening']);
    expect(blends?.deletions.map(marker => marker.id)).toEqual([morning.id]);
  });

  it('adds blends saved as a guest to the account without taking the guest’s other settings', () => {
    const base = { alchemistProfiles: [], watermancerProfiles: [], waterTastingCollection: null };
    const merged = mergeFirstDeviceAccountData(
      { ...base, diyConcentrateInputs: { desiredPpmInput: '500', mixerBlends: blendsNamed('Account') } },
      { ...base, diyConcentrateInputs: { desiredPpmInput: '900', mixerBlends: blendsNamed('Guest') } },
    );
    expect(merged.diyConcentrateInputs?.desiredPpmInput).toBe('500');
    expect(names(merged.diyConcentrateInputs?.mixerBlends)).toEqual(['Account', 'Guest']);
  });
});
