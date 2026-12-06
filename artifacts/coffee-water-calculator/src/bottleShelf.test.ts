import { describe, expect, it } from 'vitest';
import {
  addBottle,
  bottleCalibrationShort,
  bottleCalibrationText,
  bottleDropCalibration,
  emptyBottleShelf,
  findOutdatedShelfBottle,
  findShelfBottleLike,
  ionMgPerGramFromDrop,
  ionMgPerGramFromSalts,
  mergeBottleShelves,
  readBottleShelf,
  removeBottle,
  renameBottle,
  shelfDraft,
  sortedShelfBottles,
  updateBottleDrop,
  type BottleDraft,
} from './bottleShelf';
import { mergeAccountSyncWithRemote, mergeFirstDeviceAccountData, emptyAccountSyncData } from './accountSyncMerge';
import type { AccountSyncLocalData, DiyConcentrateStoredInputs } from './accountSyncStorage';
import type { AccountSyncData } from '@workspace/api-client-react';

const NOW = new Date('2026-12-05T10:00:00.000Z');
const LATER = new Date('2026-12-05T11:00:00.000Z');

function draft(overrides: Partial<BottleDraft> = {}): BottleDraft {
  return {
    name: 'Calcium bottle',
    origin: 'diy-single',
    saltIds: ['cacl2'],
    ionMgPerG: { calcium: 10, chloride: 17.7 },
    gramsPerDrop: 0.05,
    dropsMeasured: false,
    ...overrides,
  };
}

describe('bottle contents', () => {
  it('works out ion milligrams per gram from the salt weighed into the bottle', () => {
    // 14.7008 g of calcium chloride dihydrate is 11.0978 g anhydrous: 0.1 mol.
    const ions = ionMgPerGramFromSalts([{ saltId: 'cacl2', formIdx: 1, physicalMassMg: 14700.8 }], 100);
    expect(ions.calcium).toBeCloseTo(40.078, 3);
    expect(ions.chloride).toBeCloseTo(70.9, 3);
    expect(ions.sodium).toBeUndefined();
  });

  it('adds up salts that share an ion', () => {
    const ions = ionMgPerGramFromSalts([
      { saltId: 'nacl', formIdx: 0, physicalMassMg: 5844 },
      { saltId: 'kcl', formIdx: 0, physicalMassMg: 7455.1 },
    ], 100);
    expect(ions.sodium).toBeCloseTo(22.99, 3);
    expect(ions.potassium).toBeCloseTo(39.098, 3);
    expect(ions.chloride).toBeCloseTo(70.9, 3);
  });

  it('gives nothing for a bottle with no weight', () => {
    expect(ionMgPerGramFromSalts([{ saltId: 'nacl', formIdx: 0, physicalMassMg: 1000 }], 0)).toEqual({});
  });

  it('turns milligrams per drop into milligrams per gram', () => {
    expect(ionMgPerGramFromDrop({ magnesium: 0.5, sulfate: 0 }, 0.05)).toEqual({ magnesium: 10 });
    expect(ionMgPerGramFromDrop({ magnesium: 0.5 }, 0)).toEqual({});
  });

  it('offers no draft while the bottle holds nothing or the drop weight is unusable', () => {
    expect(shelfDraft(draft({ ionMgPerG: {} }))).toBeUndefined();
    expect(shelfDraft(draft({ gramsPerDrop: 0 }))).toBeUndefined();
    expect(shelfDraft(draft({ gramsPerDrop: 2 }))).toBeUndefined();
    expect(shelfDraft(draft({ ionMgPerG: {}, silicaMgPerG: 3 }))?.silicaMgPerG).toBe(3);
    expect(shelfDraft(draft({ name: '   ' }))?.name).toBe('Bottle');
    expect(shelfDraft(draft({ saltIds: ['cacl2', 'not-a-salt'] }))?.saltIds).toEqual(['cacl2']);
  });
});

describe('the shelf', () => {
  it('adds a bottle once and points to it when the same contents are saved again', () => {
    const first = addBottle(emptyBottleShelf(), draft(), NOW);
    expect(first.added).toBe(true);
    expect(first.bottle.createdAt).toBe(NOW.toISOString());
    const again = addBottle(first.shelf, draft({ name: 'Another name' }), LATER);
    expect(again.added).toBe(false);
    expect(again.bottle.id).toBe(first.bottle.id);
    expect(again.shelf.records).toHaveLength(1);
  });

  it('numbers a new bottle whose name is taken', () => {
    const first = addBottle(emptyBottleShelf(), draft(), NOW);
    const second = addBottle(first.shelf, draft({ ionMgPerG: { calcium: 20, chloride: 35.4 } }), NOW);
    const third = addBottle(second.shelf, draft({ ionMgPerG: { calcium: 30, chloride: 53.1 } }), NOW);
    expect(second.bottle.name).toBe('Calcium bottle 2');
    expect(third.bottle.name).toBe('Calcium bottle 3');
  });

  it('treats a different drop weight as a different bottle', () => {
    const first = addBottle(emptyBottleShelf(), draft(), NOW);
    expect(addBottle(first.shelf, draft({ gramsPerDrop: 0.04 }), NOW).added).toBe(true);
  });

  it('renames a bottle and dates the change after its last edit', () => {
    const { shelf, bottle } = addBottle(emptyBottleShelf(), draft(), NOW);
    const renamed = renameBottle(shelf, bottle.id, '  Tony  ', NOW);
    expect(renamed.records[0].name).toBe('Tony');
    expect(Date.parse(renamed.records[0].updatedAt)).toBeGreaterThan(Date.parse(bottle.updatedAt));
    expect(renameBottle(shelf, bottle.id, '   ', NOW)).toBe(shelf);
  });

  it('leaves a deletion marker so the delete reaches other devices', () => {
    const { shelf, bottle } = addBottle(emptyBottleShelf(), draft(), NOW);
    const removed = removeBottle(shelf, bottle.id, LATER);
    expect(removed.records).toEqual([]);
    expect(removed.deletions).toEqual([{ id: bottle.id, deletedAt: LATER.toISOString() }]);
  });

  it('sorts bottles by name for display', () => {
    let shelf = emptyBottleShelf();
    shelf = addBottle(shelf, draft({ name: 'zinc-free' }), NOW).shelf;
    shelf = addBottle(shelf, draft({ name: 'Alpha', ionMgPerG: { calcium: 1 } }), NOW).shelf;
    expect(sortedShelfBottles(shelf).map(bottle => bottle.name)).toEqual(['Alpha', 'zinc-free']);
  });
});

describe('how a bottle’s drop was calibrated', () => {
  it('prefers drops of the bottle itself, then the tip’s water weighing, then the usual drop', () => {
    expect(bottleDropCalibration('round', { drops: 20, weightG: 1.1 }, { drops: 20, weightG: 1 }))
      .toEqual({ tip: 'round', source: 'bottle', drops: 20, weightG: 1.1 });
    expect(bottleDropCalibration('straight', null, { drops: 20, weightG: 1 }))
      .toEqual({ tip: 'straight', source: 'dropper', drops: 20, weightG: 1 });
    expect(bottleDropCalibration('straight', { drops: 0, weightG: 1 }, null))
      .toEqual({ tip: 'straight', source: 'default' });
  });

  it('describes the calibration for the shelf and the recipe card', () => {
    const bottle = draft({ calibration: { tip: 'straight', source: 'bottle', drops: 20, weightG: 1.02 }, dropsMeasured: true });
    expect(bottleCalibrationText(bottle)).toBe('Straight tip · 20 drops of this bottle weighed 1.02 g');
    expect(bottleCalibrationShort(bottle)).toBe('straight tip, weighed drops');
    expect(bottleCalibrationText(draft({ calibration: { tip: 'round', source: 'dropper', drops: 25, weightG: 1 } })))
      .toBe('Round tip · drop size from water: 25 drops weighed 1 g');
    expect(bottleCalibrationText(draft({ calibration: { tip: 'round', source: 'default' } })))
      .toBe('Round tip · usual drop size, not weighed');
    expect(bottleCalibrationShort(draft({ calibration: { tip: 'round', source: 'default' } }))).toBe('round tip, estimated drops');
    // Bottles saved before the tip was kept still say what they can.
    expect(bottleCalibrationText(draft())).toBe('Estimated drops · dropper tip not recorded');
  });

  it('keeps a usable calibration and drops a broken one without losing the bottle', () => {
    expect(shelfDraft(draft({ calibration: { tip: 'round', source: 'dropper', drops: 20, weightG: 1 } }))?.calibration)
      .toEqual({ tip: 'round', source: 'dropper', drops: 20, weightG: 1 });
    const broken = { ...draft(), calibration: { tip: 'bent', source: 'bottle' } } as unknown as BottleDraft;
    const kept = shelfDraft(broken);
    expect(kept?.name).toBe('Calcium bottle');
    expect(kept && 'calibration' in kept).toBe(false);
    const stored = readBottleShelf({ records: [{ ...draft(), id: 'bottle-a', createdAt: NOW.toISOString(), updatedAt: NOW.toISOString(), calibration: { tip: 'straight', source: 'bottle', drops: -1, weightG: 1 } }], deletions: [] });
    expect(stored?.records[0].calibration).toEqual({ tip: 'straight', source: 'bottle' });
  });

  it('treats the same mix from another tip as another bottle', () => {
    const straight = draft({ calibration: { tip: 'straight', source: 'default' } });
    const { shelf } = addBottle(emptyBottleShelf(), straight, NOW);
    const round = draft({ calibration: { tip: 'round', source: 'default' } });
    expect(findShelfBottleLike(shelf, round)).toBeUndefined();
    expect(findOutdatedShelfBottle(shelf, round)).toBeUndefined();
    expect(addBottle(shelf, round, NOW).added).toBe(true);
  });

  it('offers to update a saved bottle once its drops are weighed, keeping its name', () => {
    const before = draft({ calibration: { tip: 'straight', source: 'default' } });
    const saved = addBottle(emptyBottleShelf(), before, NOW);
    const shelf = renameBottle(saved.shelf, saved.bottle.id, 'Kitchen calcium', NOW);
    const weighed = draft({ gramsPerDrop: 0.06, dropsMeasured: true, calibration: { tip: 'straight', source: 'bottle', drops: 25, weightG: 1.5 } });
    expect(findShelfBottleLike(shelf, weighed)).toBeUndefined();
    const outdated = findOutdatedShelfBottle(shelf, weighed);
    expect(outdated?.id).toBe(saved.bottle.id);

    const updated = updateBottleDrop(shelf, saved.bottle.id, weighed, LATER);
    const bottle = updated.records[0];
    expect(bottle).toMatchObject({ name: 'Kitchen calcium', gramsPerDrop: 0.06, dropsMeasured: true, calibration: weighed.calibration });
    expect(bottle.updatedAt).toBe(LATER.toISOString());
    expect(findShelfBottleLike(updated, weighed)?.id).toBe(saved.bottle.id);
    expect(findOutdatedShelfBottle(updated, weighed)).toBeUndefined();
  });

  it('offers an update when a bottle saved without a tip gets one', () => {
    const { shelf, bottle } = addBottle(emptyBottleShelf(), draft(), NOW);
    expect(findOutdatedShelfBottle(shelf, draft({ calibration: { tip: 'round', source: 'default' } }))?.id).toBe(bottle.id);
  });
});

describe('reading a stored shelf', () => {
  it('keeps valid bottles and drops broken ones', () => {
    const { bottle } = addBottle(emptyBottleShelf(), draft(), NOW);
    const shelf = readBottleShelf({
      records: [
        bottle,
        { ...bottle, id: 'bad-origin', origin: 'pharmacy' },
        { ...bottle, id: 'bad-ion', ionMgPerG: { unobtanium: 3 } },
        { ...bottle, id: 'bad-drop', gramsPerDrop: 0 },
        'junk',
      ],
      deletions: [{ id: 'gone', deletedAt: NOW.toISOString() }, { id: 'no-date' }],
    });
    expect(shelf?.records.map(item => item.id)).toEqual([bottle.id]);
    expect(shelf?.deletions).toEqual([{ id: 'gone', deletedAt: NOW.toISOString() }]);
  });

  it('reads an unusable shelf as missing', () => {
    expect(readBottleShelf(undefined)).toBeUndefined();
    expect(readBottleShelf({ records: 'nope', deletions: [] })).toBeUndefined();
  });
});

describe('syncing the shelf', () => {
  it('keeps bottles saved on two devices', () => {
    const phone = addBottle(emptyBottleShelf(), draft({ name: 'Phone bottle' }), NOW);
    const laptop = addBottle(emptyBottleShelf(), draft({ name: 'Laptop bottle', ionMgPerG: { magnesium: 5 } }), NOW);
    const merged = mergeBottleShelves(phone.shelf, laptop.shelf);
    expect(merged?.records.map(bottle => bottle.name).sort()).toEqual(['Laptop bottle', 'Phone bottle']);
  });

  it('lets a later delete win over the saved bottle', () => {
    const { shelf, bottle } = addBottle(emptyBottleShelf(), draft(), NOW);
    const merged = mergeBottleShelves(shelf, removeBottle(shelf, bottle.id, LATER));
    expect(merged?.records).toEqual([]);
    expect(merged?.deletions.map(marker => marker.id)).toEqual([bottle.id]);
  });

  it('keeps both devices’ bottles through an account sync, whichever settings win', () => {
    const phone = addBottle(emptyBottleShelf(), draft({ name: 'Phone bottle' }), NOW).shelf;
    const laptop = addBottle(emptyBottleShelf(), draft({ name: 'Laptop bottle', ionMgPerG: { magnesium: 5 } }), NOW).shelf;
    const baseline: AccountSyncData = { ...emptyAccountSyncData(), diyConcentrateInputs: { desiredPpmInput: '500' } };
    const remote: AccountSyncData = {
      ...baseline,
      revision: 2,
      diyConcentrateInputs: { desiredPpmInput: '600', bottleShelf: laptop } as AccountSyncData['diyConcentrateInputs'],
    };
    const local: AccountSyncLocalData = {
      alchemistProfiles: [],
      watermancerProfiles: [],
      diyConcentrateInputs: { desiredPpmInput: '700', bottleShelf: phone } as DiyConcentrateStoredInputs,
      waterTastingCollection: { records: [], deletions: [] },
    };
    const merged = mergeAccountSyncWithRemote(baseline, local, remote);
    const names = (merged.diyConcentrateInputs as DiyConcentrateStoredInputs).bottleShelf?.records
      .map(bottle => bottle.name).sort();
    expect(names).toEqual(['Laptop bottle', 'Phone bottle']);
  });

  it('adds bottles saved as a guest to the account without taking the guest’s other settings', () => {
    const guestShelf = addBottle(emptyBottleShelf(), draft({ name: 'Guest bottle' }), NOW).shelf;
    const base = { alchemistProfiles: [], watermancerProfiles: [], waterTastingCollection: null };
    const merged = mergeFirstDeviceAccountData(
      { ...base, diyConcentrateInputs: { desiredPpmInput: '500' } as DiyConcentrateStoredInputs },
      { ...base, diyConcentrateInputs: { desiredPpmInput: '900', bottleShelf: guestShelf } as DiyConcentrateStoredInputs },
    );
    expect(merged.diyConcentrateInputs?.desiredPpmInput).toBe('500');
    expect(merged.diyConcentrateInputs?.bottleShelf?.records.map(bottle => bottle.name)).toEqual(['Guest bottle']);
  });
});
