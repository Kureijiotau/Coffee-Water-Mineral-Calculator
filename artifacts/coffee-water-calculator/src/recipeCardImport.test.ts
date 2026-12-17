import { describe, expect, it } from 'vitest';
import {
  positiveSaltIdsFromRows,
  restoreRecipeSaltRows,
} from './App';
import { checkDraft, draftFromReading } from './recipeDraft';
import { readRecipeText } from './recipeTextParser';
import { parseRecipeFile, serializeRecipeFile } from './recipes';
import { createWatermancerProfile, type IonicTargetValues } from './watermancerProfiles';
import { SALTS } from './waterData';

describe('Watermancer recipe-card imports', () => {
  it('restores source-water volumes, positive salt selection, targets, and hydration forms together', () => {
    const recipe = parseRecipeFile(serializeRecipeFile({
      name: 'Spring balance',
      salts: {
        mgso4: { target: '12.5', formIdx: 1 },
        nacl: { target: '4', formIdx: 0 },
        cacl2: { target: '0', formIdx: 0 },
      },
      finishedWaterIons: { calcium: 20, magnesium: 12 },
      sourceWaters: {
        liters: '1.25',
        volumeUnit: 'liters',
        mineralWaters: [{
          name: 'Spring source',
          ions: { calcium: '24', magnesium: '3' },
          metadata: { tds: '80' },
          volumeMl: '900',
        }],
        additionWaters: [{
          name: 'RO',
          ions: {},
          metadata: {},
          volumeMl: '350',
        }],
      },
    }));

    expect(recipe).not.toBeNull();
    if (!recipe) return;

    const rows = restoreRecipeSaltRows(recipe);

    expect(recipe.sourceWaters?.liters).toBe('1.25');
    expect(recipe.sourceWaters?.mineralWaters[0]?.volumeMl).toBe('900');
    expect(recipe.sourceWaters?.additionWaters[0]?.volumeMl).toBe('350');
    expect(positiveSaltIdsFromRows(rows)).toEqual(['mgso4', 'nacl']);
    expect(rows[SALTS.findIndex(salt => salt.id === 'mgso4')]).toEqual({
      target: '12.5',
      formIdx: 1,
    });
    expect(rows[SALTS.findIndex(salt => salt.id === 'nacl')]).toEqual({
      target: '4',
      formIdx: 0,
    });
    expect(rows[SALTS.findIndex(salt => salt.id === 'cacl2')]).toMatchObject({
      target: '0',
    });
  });

  it('opens a card for water that needs no salts', () => {
    const card = serializeRecipeFile({
      name: 'RO over calcite',
      salts: {},
      finishedWaterIons: { calcium: 28, bicarbonate: 86 },
      sourceWaters: {
        liters: '1',
        volumeUnit: 'liters',
        mineralWaters: [{
          name: 'Calcite', ions: { calcium: '28', bicarbonate: '86' }, metadata: {}, volumeMl: '1000',
        }],
        additionWaters: [],
      },
    });
    const recipe = parseRecipeFile(card);
    expect(recipe).toMatchObject({ name: 'RO over calcite', salts: {} });
    expect(recipe?.sourceWaters?.mineralWaters).toHaveLength(1);
    // With neither waters nor readings there is nothing to open.
    expect(parseRecipeFile(serializeRecipeFile({ name: 'Empty', salts: {} }))).toBeNull();
  });

  it('keeps the salt inventory out of an ion-only recipe', () => {
    const check = checkDraft(draftFromReading(readRecipeText('Ca 31\nMg 7\nHCO3 24'), 'Final readings only'));
    expect(check.recipe.salts).toEqual({});
    const profile = createWatermancerProfile(check.recipe.name, check.recipe.ions as IonicTargetValues);
    expect(profile.targets).toMatchObject({ calcium: 31, magnesium: 7, bicarbonate: 24, potassium: 0 });
  });
});
