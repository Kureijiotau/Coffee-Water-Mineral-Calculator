import { describe, expect, it } from 'vitest';
import {
  COFFEE_GRADE_STORAGE_KEY,
  CVA_FLAVOR_TAGS,
  CVA_SECTIONS,
  buildCoffeeWaterOptions,
  createCoffeeGrade,
  createCoffeeGradeDeletionMarker,
  createStartingScores,
  cvaExample,
  cvaScore,
  flavorTagDescendantIds,
  loadCoffeeGradeCollection,
  replaceCoffeeGradeCollection,
  retireWaterTastings,
  saveCoffeeGradeCollection,
  scoreBand,
  sortCoffeeGradesByName,
  sortCoffeeGradesNewestFirst,
  sortCoffeeWaterOptionsByName,
  updateCoffeeGrade,
  type CoffeeGradeDraft,
  type CoffeeGradeStorage,
  type CvaFlavorTag,
  type CvaScores,
} from './coffeeGrading';

function everyFlavorTag(tags: readonly CvaFlavorTag[] = CVA_FLAVOR_TAGS): CvaFlavorTag[] {
  return tags.flatMap(tag => [tag, ...everyFlavorTag(tag.children ?? [])]);
}

function makeStorage(initial?: unknown): CoffeeGradeStorage & { values: Record<string, string> } {
  const values: Record<string, string> = {};
  if (initial !== undefined) values[COFFEE_GRADE_STORAGE_KEY] = JSON.stringify(initial);
  return {
    values,
    getItem: key => Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null,
    setItem: (key, value) => {
      values[key] = value;
    },
  };
}

function scores(values: number[]): CvaScores {
  return Object.fromEntries(CVA_SECTIONS.map(({ id }, index) => [id, values[index]])) as CvaScores;
}

function draft(overrides: Partial<CoffeeGradeDraft> = {}): CoffeeGradeDraft {
  return { coffee: {}, scores: createStartingScores(), flavorTags: [], ...overrides };
}

const legacyTasting = {
  id: 'water-tasting-legacy',
  profileSourceId: 'saved:water',
  profileNameSnapshot: 'Bright Water',
  coffee: {},
  descriptorIds: [],
  ratings: { clarity: 6 },
  createdAt: '2026-09-01T09:00:00.000Z',
  updatedAt: '2026-09-01T09:00:00.000Z',
};

const cvaTasting = {
  id: 'water-tasting-cva',
  profileSourceId: 'saved:water',
  profileNameSnapshot: 'Bright Water',
  coffee: { name: 'Kenya' },
  descriptorIds: [],
  scoringVersion: 2,
  descriptive: {},
  affective: { overall: 7 },
  createdAt: '2026-10-01T09:00:00.000Z',
  updatedAt: '2026-10-01T09:00:00.000Z',
};

describe('CVA score', () => {
  it('matches the SCA equation at the ends and the middle of the scale', () => {
    expect(cvaScore(createStartingScores())).toBe(79);
    expect(cvaScore(scores([9, 9, 9, 9, 9, 9, 9, 9]))).toBe(100);
    expect(cvaScore(scores([1, 1, 1, 1, 1, 1, 1, 1]))).toBe(58);
  });

  it('rounds to the nearest quarter point', () => {
    // Sum 41: 0.65625 × 41 + 52.75 = 79.65625.
    expect(cvaScore(scores([6, 5, 5, 5, 5, 5, 5, 5]))).toBe(79.75);
    // Sum 57: 90.15625.
    expect(cvaScore(scores([7, 8, 7, 6, 8, 7, 6, 8]))).toBe(90.25);
    // Sum 42: 80.3125 is nearer 80.25.
    expect(cvaScore(scores([6, 6, 5, 5, 5, 5, 5, 5]))).toBe(80.25);
    // Sum 44: 81.625 sits halfway; halves round up.
    expect(cvaScore(scores([6, 6, 6, 5, 5, 5, 5, 6]))).toBe(81.75);
  });

  it('takes 4 off a defective cup', () => {
    expect(cvaScore(createStartingScores(), 'phenolic')).toBe(75);
  });
});

describe('score band', () => {
  it('calls 87–88 solid specialty and flags 90 and up as rare', () => {
    const allSevens = Object.fromEntries(CVA_SECTIONS.map(({ id }) => [id, 7])) as CvaScores;
    expect(cvaScore(allSevens)).toBe(89.5);
    expect(scoreBand(87.5)).toEqual({ label: 'Solid specialty', rare: false });
    expect(scoreBand(89.5).rare).toBe(false);
    const oneEight = { ...allSevens, flavor: 8 };
    expect(cvaScore(oneEight)).toBe(90.25);
    expect(scoreBand(cvaScore(oneEight))).toEqual({ label: 'Outstanding · rare', rare: true });
    expect(scoreBand(79).label).toBe('Below specialty');
    expect(scoreBand(82).label).toBe('Specialty');
  });
});

describe('slider examples', () => {
  it('gives every part a short, different example for each score', () => {
    for (const { id } of CVA_SECTIONS) {
      const examples = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(value => cvaExample(id, value));
      expect(new Set(examples).size, id).toBe(9);
      for (const example of examples) expect(example.length, `${id}: ${example}`).toBeLessThanOrEqual(26);
    }
    expect(cvaExample('mouthfeel', 9)).toBe('plush, like syrup');
    expect(cvaExample('mouthfeel', 6)).toBe('smooth and round');
  });
});

describe('flavor tags', () => {
  it('keeps the CVA form families and words, with their saved ids', () => {
    expect(CVA_FLAVOR_TAGS.map(tag => tag.id)).toEqual([
      'floral', 'fruity', 'sour-fermented', 'green-vegetative', 'other', 'roasted', 'nutty-cocoa', 'spice', 'sweet',
    ]);
    const words = (id: string) => CVA_FLAVOR_TAGS.find(tag => tag.id === id)?.children?.map(child => child.id) ?? [];
    expect(words('fruity').slice(0, 3)).toEqual(['berry', 'dried-fruit', 'citrus-fruit']);
    expect(words('sour-fermented')).toEqual(['sour', 'fermented']);
    expect(words('other')).toEqual(['chemical', 'musty-earthy', 'woody']);
    expect(words('roasted')).toEqual(['cereal', 'burnt', 'tobacco']);
    expect(words('nutty-cocoa')).toEqual(['nutty', 'cocoa']);
    expect(words('sweet').slice(0, 2)).toEqual(['vanilla', 'brown-sugar']);
  });

  it('opens every family into words and every word into notes, three levels deep', () => {
    for (const family of CVA_FLAVOR_TAGS) {
      expect(family.hint, family.id).toBeTruthy();
      expect(family.children?.length, family.id).toBeGreaterThan(0);
      for (const word of family.children ?? []) {
        expect(word.hint, word.id).toBeTruthy();
        expect(word.children?.length, word.id).toBeGreaterThan(0);
        for (const leaf of word.children ?? []) expect(leaf.children, leaf.id).toBeUndefined();
      }
    }
    expect(everyFlavorTag().filter(tag => !tag.children).length).toBeGreaterThan(400);
    const fruitWords = CVA_FLAVOR_TAGS.find(tag => tag.id === 'fruity')?.children?.map(child => child.label) ?? [];
    expect(fruitWords).toEqual(expect.arrayContaining(['Melon', 'Asian fruit', 'Latin American fruit']));
    const sweetWords = CVA_FLAVOR_TAGS.find(tag => tag.id === 'sweet')?.children?.map(child => child.label) ?? [];
    expect(sweetWords).toEqual(expect.arrayContaining(['Candy', 'Soda / drinks', 'Dairy / creamy', 'Bakery / dessert']));
  });

  it('gives every tag its own id and fits the account API', () => {
    const ids = everyFlavorTag().map(tag => tag.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('lists everything under a tag, so picking it off clears its words and notes', () => {
    const sweet = CVA_FLAVOR_TAGS.find(tag => tag.id === 'sweet')!;
    const under = flavorTagDescendantIds(sweet);
    expect(under).toContain('brown-sugar');
    expect(under).toContain('panela');
    expect(under).not.toContain('sweet');
    expect(under).not.toContain('jasmine');
  });

  it('keeps the newer notes on a saved grade, up to the account limit', () => {
    expect(createCoffeeGrade(draft({ flavorTags: ['sweet', 'brown-sugar', 'panela'] }), new Date(), 'g').flavorTags)
      .toEqual(['sweet', 'brown-sugar', 'panela']);
    const all = everyFlavorTag().map(tag => tag.id);
    expect(createCoffeeGrade(draft({ flavorTags: all }), new Date(), 'g').flavorTags).toHaveLength(100);
  });
});

describe('coffee grade records', () => {
  it('trims text, drops empty fields and unknown flavors, and keeps the water name', () => {
    const record = createCoffeeGrade(draft({
      coffee: { name: '  Ethiopia Guji ', brewMethod: '' },
      flavorTags: ['fruity', 'berry', 'berry', 'not-a-flavor'],
      water: { sourceId: 'saved:abc', name: ' Bright Water ' },
      notes: '   ',
      defect: 'moldy',
    }), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');

    expect(record).toEqual({
      id: 'coffee-grade-1',
      scoringVersion: 3,
      coffee: { name: 'Ethiopia Guji' },
      scores: createStartingScores(),
      defect: 'moldy',
      flavorTags: ['fruity', 'berry'],
      water: { sourceId: 'saved:abc', name: 'Bright Water' },
      createdAt: '2026-12-04T10:00:00.000Z',
      updatedAt: '2026-12-04T10:00:00.000Z',
    });
  });

  it('keeps the first save time and always moves the edit time forward', () => {
    const record = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    const edited = updateCoffeeGrade(record, draft({ coffee: { name: 'Kenya' } }), new Date('2026-12-04T09:00:00.000Z'));
    expect(edited.createdAt).toBe(record.createdAt);
    expect(Date.parse(edited.updatedAt)).toBeGreaterThan(Date.parse(record.updatedAt));
    expect(edited.coffee).toEqual({ name: 'Kenya' });
  });

  it('dates a deletion after the last edit', () => {
    const record = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    expect(createCoffeeGradeDeletionMarker(record, new Date('2026-12-01T00:00:00.000Z')))
      .toEqual({ id: 'coffee-grade-1', deletedAt: '2026-12-04T10:00:00.001Z' });
  });

  it('sorts newest first', () => {
    const older = createCoffeeGrade(draft(), new Date('2026-12-01T10:00:00.000Z'), 'a');
    const newer = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'b');
    expect(sortCoffeeGradesNewestFirst([older, newer]).map(record => record.id)).toEqual(['b', 'a']);
  });

  it('sorts by coffee name with unnamed cups last', () => {
    const at = new Date('2026-12-04T10:00:00.000Z');
    const unnamed = createCoffeeGrade(draft(), at, 'unnamed');
    const kenya = createCoffeeGrade(draft({ coffee: { name: 'kenya' } }), at, 'kenya');
    const brazil = createCoffeeGrade(draft({ coffee: { name: 'Brazil' } }), at, 'brazil');
    expect(sortCoffeeGradesByName([unnamed, kenya, brazil]).map(record => record.id))
      .toEqual(['brazil', 'kenya', 'unnamed']);
  });
});

describe('coffee grade storage', () => {
  it('saves and loads a collection', () => {
    const storage = makeStorage();
    const empty = loadCoffeeGradeCollection(storage);
    expect(empty).toEqual({ ok: true, collection: { records: [], deletions: [] } });

    const record = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    const collection = { records: [record], deletions: [] };
    expect(saveCoffeeGradeCollection(collection, { records: [], deletions: [] }, storage)).toEqual({ ok: true });
    expect(loadCoffeeGradeCollection(storage)).toEqual({ ok: true, collection });
  });

  it('refuses to save over a collection that changed since it was read', () => {
    const record = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    const storage = makeStorage({ version: 2, records: [record], deletions: [] });
    expect(saveCoffeeGradeCollection({ records: [], deletions: [] }, { records: [], deletions: [] }, storage))
      .toEqual({ ok: false, error: 'changed-data' });
  });

  it('refuses a grade the account API would reject', () => {
    const record = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    const tooLong = { ...record, coffee: { name: 'x'.repeat(201) } };
    const outOfRange = { ...record, scores: { ...record.scores, overall: 10 } };
    for (const bad of [tooLong, outOfRange]) {
      expect(saveCoffeeGradeCollection({ records: [bad], deletions: [] }, { records: [], deletions: [] }, makeStorage()))
        .toEqual({ ok: false, error: 'invalid-records' });
    }
  });

  it('reports unreadable data instead of overwriting it', () => {
    const storage = makeStorage();
    storage.values[COFFEE_GRADE_STORAGE_KEY] = '{not json';
    expect(loadCoffeeGradeCollection(storage)).toEqual({ ok: false, error: 'invalid-data' });
    expect(replaceCoffeeGradeCollection({ records: [], deletions: [] }, storage))
      .toEqual({ ok: false, error: 'invalid-data' });
    expect(storage.values[COFFEE_GRADE_STORAGE_KEY]).toBe('{not json');
  });
});

describe('retiring water tastings', () => {
  it('turns both old formats into deletions, writes that back, and keeps coffee grades', () => {
    const grade = createCoffeeGrade(draft(), new Date('2026-12-04T10:00:00.000Z'), 'coffee-grade-1');
    const storage = makeStorage({ version: 2, records: [legacyTasting, grade, cvaTasting], deletions: [] });

    const loaded = loadCoffeeGradeCollection(storage);

    const expected = {
      records: [grade],
      deletions: [
        { id: 'water-tasting-legacy', deletedAt: '2026-12-04T00:00:00.000Z' },
        { id: 'water-tasting-cva', deletedAt: '2026-12-04T00:00:00.000Z' },
      ],
    };
    expect(loaded).toEqual({ ok: true, collection: expected });
    expect(JSON.parse(storage.values[COFFEE_GRADE_STORAGE_KEY])).toEqual({ version: 2, ...expected });
  });

  it('reads the first format, a bare list, too', () => {
    const loaded = loadCoffeeGradeCollection(makeStorage([legacyTasting]));
    expect(loaded).toEqual({
      ok: true,
      collection: { records: [], deletions: [{ id: 'water-tasting-legacy', deletedAt: '2026-12-04T00:00:00.000Z' }] },
    });
  });

  it('dates the deletion after a tasting edited on an old copy of the app after the retirement', () => {
    const lateEdit = { ...cvaTasting, updatedAt: '2026-12-10T08:00:00.000Z' };
    expect(retireWaterTastings([lateEdit], []).deletions)
      .toEqual([{ id: 'water-tasting-cva', deletedAt: '2026-12-10T08:00:00.001Z' }]);
  });

  it('makes the same marker on every device and keeps a later existing deletion', () => {
    const first = retireWaterTastings([cvaTasting], []);
    const second = retireWaterTastings([cvaTasting], []);
    expect(first).toEqual(second);
    const later = { id: 'water-tasting-cva', deletedAt: '2027-01-01T00:00:00.000Z' };
    expect(retireWaterTastings([cvaTasting], [later]).deletions).toEqual([later]);
  });
});

describe('water choices', () => {
  it('groups Alchemist before Watermancer and sorts by name without the Recipe prefix', () => {
    const options = buildCoffeeWaterOptions(
      [{ sourceId: 'alchemist:b', name: 'Recipe · Zeta' }, { sourceId: 'alchemist:a', name: 'Alpha' }],
      [{ sourceId: 'saved:x', name: 'Profile · Beta' }],
    );
    expect(sortCoffeeWaterOptionsByName(options).map(option => option.name))
      .toEqual(['Alpha', 'Recipe · Zeta', 'Profile · Beta']);
  });

  it('refuses a repeated source', () => {
    expect(() => buildCoffeeWaterOptions(
      [{ sourceId: 'same', name: 'A' }],
      [{ sourceId: 'same', name: 'B' }],
    )).toThrow(/Duplicate/);
  });
});
