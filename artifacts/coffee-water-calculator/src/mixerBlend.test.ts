import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { IonId } from './waterData';
import {
  addMixerPart,
  bottleGramsFromInput,
  calculateMixerBlend,
  convertLegacyMixRecipe,
  deleteMixerBlend,
  emptyMixerBlendCollection,
  emptyMixerBlendState,
  formatBottleDose,
  formatVolumeInUnit,
  legacyMixToState,
  loadLegacyMixerBlends,
  loadMixerDraft,
  mergeMixerBlendCollections,
  mixerBlendSource,
  mixerBlendStateFrom,
  mixerTargetCloseness,
  mixerTargetFrom,
  mixerTargetGaps,
  newBottlePart,
  newLiquidPart,
  parseMixerBlendFile,
  readMixerBlendState,
  saveMixerBlend,
  saveMixerDraft,
  serializeMixerBlendFile,
  stepBottleDose,
  stepLiquidVolume,
  syncMixerBottleDrops,
  unitToMl,
  type MixerBlendState,
  type MixerBottle,
} from './mixerBlend';
import { normalizeWaterMixSourceSnapshot, WATER_MIXER_STORAGE_KEY, type WaterMixRecipe, type WaterMixSourceSnapshot } from './waterMixer';

function water(name: string, ions: Partial<Record<IonId, number>>, extra: Partial<WaterMixSourceSnapshot> = {}): WaterMixSourceSnapshot {
  return normalizeWaterMixSourceSnapshot({ name, sourceKind: 'database', sourceId: `db:${name}`, ions, ...extra });
}

const calciumBottle: MixerBottle = {
  shelfId: 'bottle-calcium',
  name: 'Tony',
  origin: 'diy-single',
  saltIds: ['cacl2'],
  ionMgPerG: { calcium: 10, chloride: 17.7 },
  gramsPerDrop: 0.05,
  dropsMeasured: true,
};

function state(overrides: Partial<MixerBlendState> = {}): MixerBlendState {
  return { ...emptyMixerBlendState(), ...overrides };
}

class MemoryStorage {
  private items = new Map<string, string>();
  getItem(key: string) { return this.items.get(key) ?? null; }
  setItem(key: string, value: string) { this.items.set(key, String(value)); }
  removeItem(key: string) { this.items.delete(key); }
  clear() { this.items.clear(); }
}

describe('amounts', () => {
  it('starts as 1 L with nothing in it and no target', () => {
    expect(emptyMixerBlendState()).toEqual({ name: '', finishedMl: 1000, unit: 'l', parts: [], target: null });
  });

  it('converts and shows volumes in the chosen unit', () => {
    expect(unitToMl(1, 'gal')).toBeCloseTo(3785.41, 2);
    expect(formatVolumeInUnit(1250, 'l')).toBe('1.25');
    expect(formatVolumeInUnit(1250, 'ml')).toBe('1250');
    expect(formatVolumeInUnit(3785.411784, 'gal')).toBe('1');
  });

  it('steps pours by 10 mL, 0.01 L or 0.01 gal, moving an off-step value onto the step first', () => {
    expect(stepLiquidVolume(250, 'ml', 1)).toBe(260);
    expect(stepLiquidVolume(123, 'ml', 1)).toBe(130);
    expect(stepLiquidVolume(123, 'ml', -1)).toBe(120);
    expect(stepLiquidVolume(5, 'ml', -1)).toBe(0);
    expect(stepLiquidVolume(0, 'ml', -1)).toBe(0);
    expect(stepLiquidVolume(500, 'l', 1)).toBeCloseTo(510, 6);
    expect(stepLiquidVolume(0, 'gal', 1)).toBeCloseTo(37.854, 2);
  });

  it('steps a bottle by one drop or 0.1 g and switches units without changing the dose', () => {
    const part = { ...newBottlePart(calciumBottle, 'drops', 0.35), id: 'p' };
    expect(formatBottleDose(part)).toBe('7');
    expect(stepBottleDose(part, 1)).toBeCloseTo(0.4, 9);
    expect(stepBottleDose(part, -1)).toBeCloseTo(0.3, 9);
    const inGrams = { ...part, unit: 'g' as const };
    expect(formatBottleDose(inGrams)).toBe('0.35');
    expect(stepBottleDose(inGrams, 1)).toBeCloseTo(0.4, 9);
    expect(stepBottleDose(inGrams, -1)).toBeCloseTo(0.3, 9);
    expect(stepBottleDose({ ...inGrams, grams: 0.05 }, -1)).toBe(0);
  });

  it('reads a typed dose in the row’s unit', () => {
    expect(bottleGramsFromInput(7, 'drops', 0.05)).toBeCloseTo(0.35, 9);
    expect(bottleGramsFromInput(1.2, 'g', 0.05)).toBe(1.2);
    expect(bottleGramsFromInput(-3, 'g', 0.05)).toBe(0);
  });
});

describe('the blend', () => {
  it('tops up the rest with 0 TDS water', () => {
    const mix = state({ parts: [newLiquidPart('water', water('Spring', { calcium: 40, bicarbonate: 120 }), 250)] });
    const result = calculateMixerBlend(mix);
    expect(result.topUpMl).toBe(750);
    expect(result.finalIons.calcium).toBeCloseTo(10, 9);
    expect(result.finalIons.bicarbonate).toBeCloseTo(30, 9);
    expect(result.tds).toBeCloseTo(40, 9);
    expect(result.canFinish).toBe(true);
  });

  it('adds any number of waters, recipes and bottles, counting bottle grams toward the total', () => {
    const mix = state({
      parts: [
        newLiquidPart('water', water('Spring', { calcium: 40 }), 200),
        newLiquidPart('water', water('Soft', { magnesium: 10 }), 300),
        newLiquidPart('recipe', water('Jug', { sodium: 20 }, { sourceKind: 'saved-recipe', sourceId: 'jug' }), 100),
        newBottlePart(calciumBottle, 'drops', 0.5),
      ],
    });
    const result = calculateMixerBlend(mix);
    expect(result.liquidMl).toBe(600);
    expect(result.bottleMl).toBe(0.5);
    expect(result.topUpMl).toBeCloseTo(399.5, 9);
    // 8 mg + 5 mg of calcium in one liter.
    expect(result.finalIons.calcium).toBeCloseTo(13, 9);
    expect(result.finalIons.magnesium).toBeCloseTo(3, 9);
    expect(result.finalIons.sodium).toBeCloseTo(2, 9);
    expect(result.finalIons.chloride).toBeCloseTo(8.85, 9);
  });

  it('flags pours over the finished amount and reads the jug as it really is', () => {
    const mix = state({ finishedMl: 500, parts: [newLiquidPart('water', water('Spring', { calcium: 40 }), 600)] });
    const result = calculateMixerBlend(mix);
    expect(result.overMl).toBe(100);
    expect(result.topUpMl).toBe(0);
    expect(result.canFinish).toBe(false);
    expect(result.finalIons.calcium).toBeCloseTo(40, 9);
  });

  it('cannot finish an empty mix', () => {
    expect(calculateMixerBlend(state()).canFinish).toBe(false);
    expect(calculateMixerBlend(state({ parts: [newLiquidPart('water', water('Spring', { calcium: 40 }), 0)] })).canFinish).toBe(false);
  });

  it('reports silica only when every poured water says how much it has', () => {
    const withSilica = water('Spring', { calcium: 40 }, { metadata: { silica: 20 } });
    const without = water('Soft', { magnesium: 10 });
    expect(calculateMixerBlend(state({ parts: [newLiquidPart('water', withSilica, 500)] })).finalMetadata).toEqual({ silica: 10 });
    expect(calculateMixerBlend(state({
      parts: [newLiquidPart('water', withSilica, 500), newLiquidPart('water', without, 100)],
    })).finalMetadata).toBeUndefined();
  });
});

describe('rows', () => {
  it('points to the existing row when the same pick is added again', () => {
    const first = addMixerPart(state(), newLiquidPart('water', water('Spring', { calcium: 40 }), 100));
    const again = addMixerPart(first.state, newLiquidPart('water', water('Spring', { calcium: 40 }), 0));
    expect(again.added).toBe(false);
    expect(again.partId).toBe(first.partId);
    expect(again.state.parts).toHaveLength(1);
    const bottleOnce = addMixerPart(first.state, newBottlePart(calciumBottle));
    expect(addMixerPart(bottleOnce.state, newBottlePart(calciumBottle)).partId).toBe(bottleOnce.partId);
  });

  it('treats the same reading as a water and as a recipe as two different rows', () => {
    const first = addMixerPart(state(), newLiquidPart('water', water('Spring', { calcium: 40 })));
    expect(addMixerPart(first.state, newLiquidPart('recipe', water('Spring', { calcium: 40 }))).added).toBe(true);
  });
});

describe('aiming for a target', () => {
  const target = mixerTargetFrom(water('Goal', { calcium: 20, magnesium: 10 }));

  it('shows what is still needed and what is over', () => {
    const result = calculateMixerBlend(state({ parts: [newLiquidPart('water', water('Spring', { calcium: 40, sodium: 8 }), 600)] }));
    const gaps = mixerTargetGaps(result.finalIons, target.ions);
    expect(gaps.find(gap => gap.ionId === 'calcium')).toMatchObject({ actual: 24, over: 4, needed: 0 });
    expect(gaps.find(gap => gap.ionId === 'magnesium')).toMatchObject({ actual: 0, needed: 10, over: 0 });
    expect(gaps.find(gap => gap.ionId === 'sodium')).toMatchObject({ target: 0, over: 4.8 });
  });

  it('scores closeness from 0 to 100', () => {
    expect(mixerTargetCloseness(target.ions, target.ions)).toBe(100);
    const half = { ...target.ions, calcium: 10, magnesium: 5 };
    expect(mixerTargetCloseness(half, target.ions)).toBeCloseTo(50, 9);
    expect(mixerTargetCloseness({ ...target.ions, calcium: 200 }, target.ions)).toBe(0);
    expect(mixerTargetCloseness(target.ions, mixerTargetFrom(water('Empty', {})).ions)).toBeNull();
  });
});

describe('remembering the mix on this device', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  it('keeps the mix in progress across visits', () => {
    const mix = state({
      name: 'Morning',
      unit: 'gal',
      finishedMl: unitToMl(1, 'gal'),
      parts: [newLiquidPart('water', water('Spring', { calcium: 40 }), 500), newBottlePart(calciumBottle, 'g', 0.4)],
      target: mixerTargetFrom(water('Goal', { calcium: 20 })),
    });
    saveMixerDraft(mix);
    expect(loadMixerDraft()).toEqual(mix);
  });

  it('starts fresh when nothing usable is stored', () => {
    expect(loadMixerDraft()).toEqual(emptyMixerBlendState());
    localStorage.setItem('cwm.mixerDraft', '{"unit":"cups"}');
    expect(loadMixerDraft()).toEqual(emptyMixerBlendState());
  });

  it('drops broken rows and keeps the good ones', () => {
    const good = newLiquidPart('water', water('Spring', { calcium: 40 }), 500);
    const read = readMixerBlendState({
      name: '', finishedMl: 1000, unit: 'l', target: null,
      parts: [good, { id: 'x', kind: 'salt' }, { ...newBottlePart(calciumBottle), grams: -1 }],
    });
    expect(read?.parts).toEqual([good]);
  });
});

describe('saved blends', () => {
  const NOW = new Date('2026-12-05T10:00:00.000Z');
  const LATER = new Date('2026-12-05T11:00:00.000Z');
  const mix = state({ parts: [newLiquidPart('water', water('Spring', { calcium: 40 }), 250), newBottlePart(calciumBottle, 'drops', 0.5)] });

  it('saves every row and reopens them', () => {
    const saved = saveMixerBlend(emptyMixerBlendCollection(), '  Morning  ', mix, NOW);
    expect(saved?.blend.name).toBe('Morning');
    expect(saved?.blend.finalIons.calcium).toBeCloseTo(15, 9);
    const reopened = mixerBlendStateFrom(saved!.blend);
    expect(reopened.parts).toEqual(mix.parts);
    expect(reopened.name).toBe('Morning');
  });

  it('replaces a blend saved under the same name', () => {
    const first = saveMixerBlend(emptyMixerBlendCollection(), 'Morning', mix, NOW)!;
    const changed = { ...mix, finishedMl: 500 };
    const second = saveMixerBlend(first.collection, 'morning', changed, NOW)!;
    expect(second.replaced).toBe(true);
    expect(second.collection.records).toHaveLength(1);
    expect(second.blend.id).toBe(first.blend.id);
    expect(Date.parse(second.blend.updatedAt)).toBeGreaterThan(Date.parse(first.blend.updatedAt));
  });

  it('refuses to save without a name or while over the finished amount', () => {
    expect(saveMixerBlend(emptyMixerBlendCollection(), ' ', mix, NOW)).toBeNull();
    expect(saveMixerBlend(emptyMixerBlendCollection(), 'Over', { ...mix, finishedMl: 100 }, NOW)).toBeNull();
  });

  it('pours a saved blend from its jug as a recipe', () => {
    const { blend } = saveMixerBlend(emptyMixerBlendCollection(), 'Morning', mix, NOW)!;
    const source = mixerBlendSource(blend);
    expect(source.sourceKind).toBe('saved-recipe');
    expect(source.ions.calcium).toBeCloseTo(15, 9);
  });

  it('syncs deletes and saves from two devices', () => {
    const phone = saveMixerBlend(emptyMixerBlendCollection(), 'Phone', mix, NOW)!;
    const laptop = saveMixerBlend(emptyMixerBlendCollection(), 'Laptop', mix, NOW)!;
    const merged = mergeMixerBlendCollections(phone.collection, laptop.collection);
    expect(merged.records.map(blend => blend.name).sort()).toEqual(['Laptop', 'Phone']);
    const deleted = deleteMixerBlend(merged, phone.blend.id, LATER);
    expect(mergeMixerBlendCollections(deleted, phone.collection).records.map(blend => blend.name)).toEqual(['Laptop']);
  });

  describe('from the old two-water Mixer', () => {
    const legacy: WaterMixRecipe = {
      id: 'mix-old',
      name: 'Old blend',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      sourceA: water('Spring', { calcium: 40 }),
      sourceB: normalizeWaterMixSourceSnapshot({ name: 'Jug', sourceKind: 'saved-recipe', sourceId: 'jug', ions: { magnesium: 10 } }),
      volumeAMl: 300,
      volumeBMl: 200,
      finalIons: normalizeWaterMixSourceSnapshot({ name: 'Old blend', ions: { calcium: 24, magnesium: 4, chloride: 5 } }).ions,
      saltTargets: { cacl2: 3 },
    };

    it('turns water A and B into rows and keeps the old readings and salts', () => {
      const blend = convertLegacyMixRecipe(legacy)!;
      expect(blend.finishedMl).toBe(500);
      expect(blend.unit).toBe('ml');
      expect(blend.parts.map(part => [part.kind, part.kind !== 'bottle' && part.volumeMl])).toEqual([['water', 300], ['recipe', 200]]);
      expect(blend.finalIons.chloride).toBe(5);
      expect(blend.legacySaltTargets).toEqual({ cacl2: 3 });
    });

    it('reads the old blends stored on this device', () => {
      Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
      try {
        expect(loadLegacyMixerBlends()).toEqual(emptyMixerBlendCollection());
        localStorage.setItem(WATER_MIXER_STORAGE_KEY, JSON.stringify([legacy]));
        expect(loadLegacyMixerBlends().records.map(blend => blend.name)).toEqual(['Old blend']);
      } finally {
        Reflect.deleteProperty(globalThis, 'localStorage');
      }
    });

    it('opens an old Mixer file as rows', () => {
      const restored = legacyMixToState(legacy)!;
      expect(restored.finishedMl).toBe(500);
      expect(restored.parts).toHaveLength(2);
    });
  });
});

describe('recipe card file', () => {
  it('restores the whole blend from a card', () => {
    const mix = state({
      name: 'Card blend',
      parts: [newLiquidPart('water', water('Spring', { calcium: 40 }), 250), newBottlePart(calciumBottle, 'g', 0.2)],
      target: mixerTargetFrom(water('Goal', { calcium: 20 })),
    });
    const text = serializeMixerBlendFile(mix, calculateMixerBlend(mix));
    expect(parseMixerBlendFile(JSON.parse(text))).toEqual(mix);
  });

  it('ignores files that are not a Mixer card', () => {
    expect(parseMixerBlendFile({ kind: 'coffee-water-recipe', version: 1 })).toBeNull();
    expect(parseMixerBlendFile({ kind: 'coffee-water-mix', version: 1, parts: [] })).toBeNull();
  });
});

describe('syncMixerBottleDrops', () => {
  const dropsRow = { ...newBottlePart({ ...calciumBottle, gramsPerDrop: 0.05, dropsMeasured: false }, 'drops', 0.5), id: 'drops-row' };
  const gramsRow = { ...newBottlePart({ ...calciumBottle, gramsPerDrop: 0.05, dropsMeasured: false }, 'g', 1.2), id: 'grams-row' };
  const mix = state({ parts: [dropsRow, gramsRow] });

  it('takes the weighed drop from My bottles and keeps a drop row at the same drop count', () => {
    const next = syncMixerBottleDrops(mix, [{ id: 'bottle-calcium', gramsPerDrop: 0.04, dropsMeasured: true }]);
    const [drops, grams] = next.parts as typeof mix.parts;
    expect(drops.kind === 'bottle' && drops.bottle.gramsPerDrop).toBe(0.04);
    expect(drops.kind === 'bottle' && drops.bottle.dropsMeasured).toBe(true);
    expect(drops.kind === 'bottle' && drops.grams).toBeCloseTo(0.4, 10); // still 10 drops
    expect(grams.kind === 'bottle' && grams.grams).toBe(1.2); // a weighed dose stays weighed
  });

  it('returns the same state when the drop has not changed or the bottle is gone', () => {
    expect(syncMixerBottleDrops(mix, [{ id: 'bottle-calcium', gramsPerDrop: 0.05, dropsMeasured: false }])).toBe(mix);
    expect(syncMixerBottleDrops(mix, [])).toBe(mix);
  });
});
