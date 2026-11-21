import { describe, expect, it } from 'vitest';
import {
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
} from './apaxLabConcentrates';
import { concentrateStockIonMgPerDrop } from './fixedConcentrateMix';
import { IONS } from './waterData';

describe('Apax-inspired concentrate recipes', () => {
  it('uses the four product names from the local reconstruction sources', () => {
    expect(APAX_LAB_RECIPES.map(recipe => recipe.name)).toEqual([
      'Tonik',
      'Jamm',
      'Lylac',
      'Konflux',
    ]);
  });

  it('prepares each bottle at ten times the 1 L recipe concentration', () => {
    const tonik = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-tonik')!;
    const at100g = getApaxBatchIngredients(tonik, 100);
    const mgcl2At100g = at100g.find(ingredient => ingredient.saltId === 'mgcl2')!;

    expect(mgcl2At100g.formLabel).toBe('Hexahydrate');
    expect(mgcl2At100g.massMg / 328.8).toBeCloseTo(10, 1);
  });

  it('scales concentrate GH, KH, and TDS tenfold from the recipe values', () => {
    const expected: Record<string, [number, number, number]> = {
      'apax-lab-tonik': [2142, 174, 2830],
      'apax-lab-jamm': [1466, 312, 2570],
      'apax-lab-lylac': [1529, 339, 2980],
      'apax-lab-konflux': [712, 354, 2790],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const [gh, kh, tds] = expected[recipe.id];
      const strength = getApaxConcentrateStrength(recipe);
      expect(strength.ghPpmAsCaco3 / (gh * 10)).toBeCloseTo(1, 1);
      expect(strength.khPpmAsCaco3 / (kh * 10)).toBeCloseTo(1, 1);
      expect(strength.tdsPpm / (tds * 10)).toBeCloseTo(1, 1);
    }
  });

  it('scales colloidal silica with the ten-times Conflate bottle', () => {
    const conflate = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')!;
    const silica = getApaxBatchIngredients(conflate, 100)
      .find(ingredient => ingredient.saltId === 'silica');
    expect(silica?.massMg).toBe(250);
    expect(silica?.name).toMatch(/silica/i);
    expect(silica?.formLabel).toBe('20 drops at 12.5 mg/drop');
    expect(getApaxBatchIngredients(conflate, 1000).find(ingredient => ingredient.saltId === 'silica')?.formLabel)
      .toBe('200 drops at 12.5 mg/drop');
    expect(getApaxConcentrateStrength(conflate).tdsPpm)
      .toBeCloseTo(getApaxConcentrateStrength(conflate).ionTdsPpm + 2500, 6);
  });

  it('delivers about 1.8 mg/L per drop into 1 L at a 16 drops/mL calibration', () => {
    const tonik = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-tonik')!;
    const stock = getApaxConcentrateStrength(tonik);
    const ionsPerDrop = concentrateStockIonMgPerDrop(stock.ions, 16);
    const totalIonMgPerDrop = IONS.reduce((sum, ion) => sum + ionsPerDrop[ion.id], 0);

    expect(totalIonMgPerDrop).toBeCloseTo(1.76875, 5);
  });
});
