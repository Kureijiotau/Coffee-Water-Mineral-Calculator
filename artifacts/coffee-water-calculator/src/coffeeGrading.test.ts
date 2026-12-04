import { describe, expect, it } from 'vitest';
import {
  COFFEE_GRADE_STORAGE_KEY,
  CVA_SECTIONS,
  buildCoffeeWaterOptions,
  createCoffeeGrade,
  createCoffeeGradeDeletionMarker,
  createStartingScores,
  cvaScore,
  loadCoffeeGradeCollection,
  replaceCoffeeGradeCollection,
  retireWaterTastings,
  saveCoffeeGradeCollection,
  sortCoffeeGradesByName,
  sortCoffeeGradesNewestFirst,
  sortCoffeeWaterOptionsByName,
  updateCoffeeGrade,
  type CoffeeGradeDraft,
  type CoffeeGradeStorage,
  type CvaScores,
} from './coffeeGrading';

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
