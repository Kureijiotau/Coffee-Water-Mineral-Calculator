import { beforeEach, describe, expect, it } from 'vitest';
import {
  findProfileWithSameIons,
  freeProfileName,
  nextSavedProfileName,
  hasWatermancerFinalReadingDrift,
  loadWatermancerProfiles,
  overwriteWatermancerProfileWithFinalReadings,
  readWatermancerProfileRecipe,
  WATERMANCER_PROFILES_STORAGE_KEY,
  type WatermancerProfile,
  type WatermancerProfileRecipe,
} from './watermancerProfiles';

const storage: Record<string, string> = {};

const localStorageMock = {
  getItem(key: string): string | null {
    return Object.prototype.hasOwnProperty.call(storage, key) ? storage[key] : null;
  },
  setItem(key: string, value: string): void {
    storage[key] = value;
  },
  removeItem(key: string): void {
    delete storage[key];
  },
  clear(): void {
    Object.keys(storage).forEach(key => delete storage[key]);
  },
};

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

describe('Watermancer profile persistence', () => {
  beforeEach(() => localStorageMock.clear());

  it('does not add bundled profiles for new users', () => {
    expect(loadWatermancerProfiles()).toEqual([]);
    expect(storage['cwm.watermancerProfiles']).toBeUndefined();
  });

  it('keeps existing stored profiles available', () => {
    const storedProfile = {
      id: 'saved-profile',
      name: 'Saved profile',
      targets: { calcium: 40, magnesium: 8 },
    };
    localStorageMock.setItem('cwm.watermancerProfiles', JSON.stringify([storedProfile]));

    expect(loadWatermancerProfiles()).toEqual([storedProfile]);
  });
});

describe('Watermancer final-reading overwrite', () => {
  it('detects differences at the precision shown in the live readings', () => {
    const profile = { targets: { calcium: 40, magnesium: 8 } };

    expect(hasWatermancerFinalReadingDrift(profile, { calcium: 40.00004, magnesium: 8 })).toBe(false);
    expect(hasWatermancerFinalReadingDrift(profile, { calcium: 40.0001, magnesium: 8 })).toBe(true);
    expect(hasWatermancerFinalReadingDrift(profile, { calcium: 40, magnesium: 8.0001 })).toBe(true);
    expect(hasWatermancerFinalReadingDrift(profile, { calcium: 40, magnesium: 8 })).toBe(false);
  });

  it('replaces targets and finished readings while preserving profile metadata', () => {
    const profile: WatermancerProfile = {
      id: 'saved-profile',
      name: 'Saved profile',
      targets: { calcium: 40, sodium: 5 },
      finishedIons: { calcium: 39 },
      source: 'Recipe source',
      sourceUrl: 'https://example.com/recipe',
      details: 'Saved notes',
    };

    const updated = overwriteWatermancerProfileWithFinalReadings(profile, {
      calcium: 42,
      magnesium: 9,
    });

    expect(updated).toMatchObject({
      id: 'saved-profile',
      name: 'Saved profile',
      source: 'Recipe source',
      sourceUrl: 'https://example.com/recipe',
      details: 'Saved notes',
      targets: { calcium: 42, magnesium: 9, sodium: 0 },
      finishedIons: { calcium: 42, magnesium: 9, sodium: 0 },
    });
  });
});
describe('Saving and importing profiles', () => {
  it('names a profile with no name of its own', () => {
    expect(nextSavedProfileName([])).toBe('Saved profile 1');
    expect(nextSavedProfileName([{ name: 'Saved profile 1' }, { name: 'saved profile 2 ' }, { name: 'Light' }]))
      .toBe('Saved profile 3');
    expect(nextSavedProfileName([{ name: 'Saved profile 2' }])).toBe('Saved profile 1');
  });

  it('keeps two profiles from sharing a name', () => {
    expect(freeProfileName(' Calcite ', [{ name: 'Hard' }])).toBe('Calcite');
    expect(freeProfileName('Calcite', [{ name: 'calcite' }, { name: 'Calcite 2' }])).toBe('Calcite 3');
  });

  it('finds a profile with the same ion values as shown on screen', () => {
    const profiles = [
      { name: 'Hard', targets: { calcium: 40, magnesium: 10 } },
      { name: 'Calcite', targets: { calcium: 28.02, bicarbonate: 86.41, sodium: 1.5 } },
    ];
    expect(findProfileWithSameIons(profiles, { calcium: 28.0213, bicarbonate: 86.4099, sodium: 1.5, magnesium: 0 })?.name)
      .toBe('Calcite');
    expect(findProfileWithSameIons(profiles, { calcium: 28.03, bicarbonate: 86.41, sodium: 1.5 })).toBeUndefined();
    // Every ion counts, including one the other profile leaves out.
    expect(findProfileWithSameIons(profiles, { calcium: 40, magnesium: 10, sodium: 0.1 })).toBeUndefined();
  });
});

describe('Profiles saved with their waters and salts', () => {
  const recipe: WatermancerProfileRecipe = {
    liters: '1',
    volumeUnit: 'liters',
    mineralWaters: [{
      id: 'water-1',
      name: 'Evian',
      ions: { calcium: '80', bicarbonate: '360' },
      metadata: { tds: '345' },
      volumeMl: '200',
    }],
    additionWaters: [],
    salts: { mgso4: { mg: 61.5, formIdx: 1 }, nahco3: { mg: 12, formIdx: 0 } },
    silicaDrops: 2,
  };

  beforeEach(() => localStorageMock.clear());

  it('keeps the recipe through storage', () => {
    localStorageMock.setItem(WATERMANCER_PROFILES_STORAGE_KEY, JSON.stringify([
      { id: 'p1', name: 'Evian + salts', targets: { calcium: 16 }, recipe },
    ]));
    expect(loadWatermancerProfiles()[0].recipe).toEqual(recipe);
  });

  it('drops a recipe it cannot use, and keeps the profile', () => {
    localStorageMock.setItem(WATERMANCER_PROFILES_STORAGE_KEY, JSON.stringify([
      { id: 'p1', name: 'Broken', targets: { calcium: 16 }, recipe: { ...recipe, salts: { mgso4: { mg: -1, formIdx: 0 } } } },
    ]));
    const [profile] = loadWatermancerProfiles();
    expect(profile.name).toBe('Broken');
    expect(profile.recipe).toBeUndefined();
    expect(readWatermancerProfileRecipe({ ...recipe, volumeUnit: 'cups' })).toBeUndefined();
    expect(readWatermancerProfileRecipe({ ...recipe, mineralWaters: [{ name: 'no id' }] })).toBeUndefined();
  });

  it('reads recipes saved before added waters were kept', () => {
    const { additionWaters: _unused, ...older } = recipe;
    expect(readWatermancerProfileRecipe(older)?.additionWaters).toEqual([]);
  });

  it('updates the recipe along with the final readings', () => {
    const profile: WatermancerProfile = { id: 'p1', name: 'Mix', targets: { calcium: 1 }, recipe };
    const changed = { ...recipe, salts: {} };
    expect(overwriteWatermancerProfileWithFinalReadings(profile, { calcium: 2 }, changed).recipe).toEqual(changed);
    expect(overwriteWatermancerProfileWithFinalReadings(profile, { calcium: 2 }).recipe).toBeUndefined();
  });
});
