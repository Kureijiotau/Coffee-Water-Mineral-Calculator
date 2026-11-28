import { describe, expect, it } from 'vitest';
import { ROBERT_ASAMI_RECIPES } from './externalRecipes';
import { SALTS, computeGH, computeIonTotals, computeKH, computeSaltMg } from './waterData';

const targetsOf = (salts: Record<string, { target: string }>) =>
  Object.fromEntries(Object.entries(salts).map(([id, entry]) => [id, Number(entry.target)]));

describe('Watering Hole recipes', () => {
  it('rebuild each published GH and KH from the published grams', () => {
    for (const recipe of ROBERT_ASAMI_RECIPES) {
      const ions = computeIonTotals(targetsOf(recipe.salts), {}, 1);
      for (const [label, published, actual] of [
        ['GH', recipe.publishedGh, computeGH(ions)],
        ['KH', recipe.publishedKh, computeKH(ions)],
      ] as const) {
        if (published === undefined) continue;
        const tolerance = Math.max(1, published * 0.03);
        expect(Math.abs(actual - published), `${recipe.name} ${label} ${actual.toFixed(2)} vs ${published}`).toBeLessThanOrEqual(tolerance);
      }
    }
  });

  it('tells you to weigh exactly the published crystals', () => {
    const holyWater = ROBERT_ASAMI_RECIPES.find(recipe => recipe.id === 'roberta-holy-water')!;
    const epsom = SALTS.find(salt => salt.id === 'mgso4')!;
    const entry = holyWater.salts.mgso4;
    expect(computeSaltMg(Number(entry.target), 1, epsom.hydrationForms[entry.formIdx].molarMass, epsom.anhydrousMass)).toBeCloseTo(152, 1);
    const terebat = ROBERT_ASAMI_RECIPES.find(recipe => recipe.id === 'roberta-terebat')!;
    const mgcl2 = SALTS.find(salt => salt.id === 'mgcl2')!;
    expect(computeSaltMg(Number(terebat.salts.mgcl2.target), 1, mgcl2.hydrationForms[1].molarMass, mgcl2.anhydrousMass)).toBeCloseTo(40, 1);
    // Same recipe as Kimoi's Terebat Water: 20 GH, 6 KH.
    const ions = computeIonTotals(targetsOf(terebat.salts), {}, 1);
    expect(computeGH(ions)).toBeCloseTo(19.7, 1);
    expect(computeKH(ions)).toBeCloseTo(6, 0);
  });

  it('uses unique ids and only salts the app knows', () => {
    const ids = ROBERT_ASAMI_RECIPES.map(recipe => recipe.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const recipe of ROBERT_ASAMI_RECIPES) {
      for (const [saltId, entry] of Object.entries(recipe.salts)) {
        const salt = SALTS.find(item => item.id === saltId);
        expect(salt?.hydrationForms[entry.formIdx], `${recipe.name} ${saltId}`).toBeDefined();
        expect(Number(entry.target)).toBeGreaterThan(0);
      }
    }
  });
});
