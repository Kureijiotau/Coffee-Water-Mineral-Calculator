import { describe, expect, it } from 'vitest';
import {
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
} from './apaxLabConcentrates';

describe('Apax-inspired concentrate recipes', () => {
  it('uses the four product names from the local reconstruction sources', () => {
    expect(APAX_LAB_RECIPES.map(recipe => recipe.name)).toEqual([
      'Tonik',
      'Jamm',
      'Lylac',
      'Konflux',
    ]);
  });

  it('scales hydrated salt amounts from the 1 kg reference recipe by batch mass', () => {
    const tonik = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-tonik')!;
    const at100g = getApaxBatchIngredients(tonik, 100);
    const at200g = getApaxBatchIngredients(tonik, 200);
    const mgcl2At100g = at100g.find(ingredient => ingredient.saltId === 'mgcl2')!;
    const mgcl2At200g = at200g.find(ingredient => ingredient.saltId === 'mgcl2')!;

    expect(mgcl2At100g.formLabel).toBe('Hexahydrate');
    expect(mgcl2At100g.massMg).toBeCloseTo(328.8, 0);
    expect(mgcl2At200g.massMg).toBeCloseTo(mgcl2At100g.massMg * 2, 6);
  });

  it('matches the reconstruction GH, KH, and TDS as concentrate strength', () => {
    const expected: Record<string, [number, number, number]> = {
      'apax-lab-tonik': [2142, 174, 2830],
      'apax-lab-jamm': [1466, 312, 2570],
      'apax-lab-lylac': [1529, 339, 2980],
      'apax-lab-konflux': [712, 354, 2790],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const [gh, kh, tds] = expected[recipe.id];
      const strength = getApaxConcentrateStrength(recipe);
      expect(strength.ghPpmAsCaco3).toBeCloseTo(gh, 0);
      expect(strength.khPpmAsCaco3).toBeCloseTo(kh, 0);
      expect(strength.tdsPpm).toBeCloseTo(tds, 0);
    }
  });

  it('includes colloidal silica in the Conflate bottle and its TDS', () => {
    const conflate = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')!;
    const silica = getApaxBatchIngredients(conflate, 100)
      .find(ingredient => ingredient.saltId === 'silica');
    expect(silica?.massMg).toBe(25);
    expect(silica?.name).toMatch(/silica/i);
    expect(silica?.formLabel).toBe('2 drops at 12.5 mg/drop');
    expect(getApaxBatchIngredients(conflate, 1000).find(ingredient => ingredient.saltId === 'silica')?.formLabel)
      .toBe('20 drops at 12.5 mg/drop');
    expect(getApaxConcentrateStrength(conflate).tdsPpm)
      .toBeCloseTo(getApaxConcentrateStrength(conflate).ionTdsPpm + 250, 6);
  });
});
