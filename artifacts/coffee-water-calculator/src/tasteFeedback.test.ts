import { describe, expect, it } from 'vitest';
import { readTasteCup } from './tasteCupModel';
import { computeIonTotals, SALTS } from './waterData';
import {
  captureTasteRecipe, checkTasteRecipe, checkTasteSubmission, SENSES,
  type TasteRecipeInput, type TasteSubmission,
} from './tasteFeedback';

const inputs: TasteRecipeInput = {
  name: 'Test batch',
  batchMl: 2000,
  watermancer: true,
  waters: [
    { name: 'Spring', volumeMl: '500', ions: { calcium: '8' } },
    { name: 'Second', volumeMl: '250', ions: { calcium: '16' } },
    { name: 'Unused', volumeMl: '', ions: { calcium: '100' } },
  ],
  rows: SALTS.map(salt => ({ formIdx: salt.defaultFormIdx ?? 0 })),
  targets: { mgso4: 120.365 },
  silicaDrops: 2,
  finalIons: computeIonTotals({ mgso4: 120.365 }, { calcium: 4 }, 1),
};
const recipe = captureTasteRecipe(inputs);
const submission: TasteSubmission = {
  id: 'b45416fb-d88d-49d7-8611-dc75bab6b036',
  name: 'Test batch', recipe, method: 'Pour-over', grinder: 'Hand mill', roast: 'Light',
  intensities: { sweetness: 0, juiciness: 1, acidity: 2, body: 3, dryness: 4, bitterness: 5, clarity: 6 },
};

describe('tasting feedback', () => {
  it('keeps only measured ingredients, preserves crystal mass and recalculates the cup', () => {
    expect(recipe.waters).toHaveLength(2);
    expect(recipe.pureWaterMl).toBe(1250);
    expect(recipe.salts[0].mg).toBeCloseTo(2 * 246.474, 8);
    const result = checkTasteSubmission({ ...submission, name: '  Test batch  ' });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    expect(result.value.recipe.finalIons.calcium).toBe(4);
    expect(result.value.recipe.finalIons.magnesium).toBeCloseTo(24.305, 8);
    expect(result.value.recipe.finalIons.sulfate).toBeCloseTo(96.06, 8);
    expect(result.value.name).toBe('Test batch');
    expect(result.value.prediction).toEqual(readTasteCup(result.value.recipe.finalIons));
    expect(result.value.intensities.sweetness).toBe(0);
  });

  it('accepts a mineral water blend alone or salts in pure water', () => {
    expect(checkTasteRecipe({ ...recipe, salts: [], finalIons: computeIonTotals({}, { calcium: 4 }, 1) }).ok).toBe(true);
    expect(checkTasteRecipe(captureTasteRecipe({
      ...inputs, waters: [], finalIons: computeIonTotals(inputs.targets, {}, 1),
    })).ok).toBe(true);
  });

  it('rejects unweighed targets, empty batches and wrong water, salt or ion values', () => {
    const zero = computeIonTotals({}, {}, 1);
    const dose = recipe.salts[0];
    for (const changes of [
      { waters: [], salts: [], pureWaterMl: 2000, finalIons: zero },
      { waters: [], salts: [], pureWaterMl: 2000 },
      { batchMl: 0 }, { pureWaterMl: 1300 }, { pureWaterMl: 0 },
      { batchMl: 500, pureWaterMl: 0 }, { salts: [dose, dose] },
      { waters: [{ ...recipe.waters[0], ions: zero }, recipe.waters[1]] },
      { salts: [{ ...dose, id: 'unknown' }] }, { salts: [{ ...dose, formIdx: 0 }] },
      { salts: [{ ...dose, formIdx: 99 }] }, { salts: [{ ...dose, mg: dose.mg / 2 }] },
      { salts: [{ ...dose, mg: NaN }] }, { finalIons: zero },
      { finalIons: { ...recipe.finalIons, magnesium: -1 } },
      { finalIons: { ...recipe.finalIons, chloride: 0.001 } },
      { finalIons: { ...recipe.finalIons, calcium: undefined } },
      { finalIons: { ...recipe.finalIons, unknown: 12 } },
    ]) {
      expect(checkTasteSubmission({ ...submission, recipe: { ...recipe, ...changes } }).ok).toBe(false);
    }
  });

  it('requires deliberate answers including zero and the midpoint, with no grades or client predictions', () => {
    for (const sense of SENSES) {
      for (const value of [null, undefined, -1, 3.2, 7, '0']) {
        const intensities = { ...submission.intensities, [sense]: value };
        expect(checkTasteSubmission({ ...submission, intensities }).ok).toBe(false);
      }
    }
    for (const changes of [
      { id: '' }, { name: '  ' }, { grinder: ' ' }, { method: '' }, { roast: undefined },
      { notes: 'a'.repeat(1501) }, { score: 9 }, { prediction: {} },
    ]) expect(checkTasteSubmission({ ...submission, ...changes }).ok).toBe(false);
    expect(checkTasteSubmission({ ...submission, notes: 'Cooled for five minutes.' }).ok).toBe(true);
  });
});
