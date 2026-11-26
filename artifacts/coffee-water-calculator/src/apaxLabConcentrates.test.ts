import { describe, expect, it } from 'vitest';
import {
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
} from './apaxLabConcentrates';
import { SALTS } from './waterData';

describe('Apax-inspired concentrate recipes', () => {
  it('uses the four product names from the local reconstruction sources', () => {
    expect(APAX_LAB_RECIPES.map(recipe => recipe.name)).toEqual([
      'Tonik',
      'Jamm',
      'Lylac',
      'Konflux',
    ]);
  });

  it('uses the researched hydrated salt amounts for a 100 mL bottle', () => {
    const expected: Record<string, Array<[string, string, number]>> = {
      'apax-lab-konflux': [
        ['cacl2', 'Dihydrate', 1046], ['kcl', 'Anhydrous', 700], ['nacl', 'Anhydrous', 600],
        ['khco3', 'Anhydrous', 200], ['nahco3', 'Anhydrous', 150],
      ],
      'apax-lab-tonik': [
        ['mgcl2', 'Hexahydrate', 3288], ['cacl2', 'Dihydrate', 768],
        ['nacl', 'Anhydrous', 400], ['nahco3', 'Anhydrous', 200], ['khco3', 'Anhydrous', 110],
      ],
      'apax-lab-jamm': [
        ['mgcl2', 'Hexahydrate', 1751], ['cacl2', 'Dihydrate', 888], ['kcl', 'Anhydrous', 520],
        ['khco3', 'Anhydrous', 300], ['nahco3', 'Anhydrous', 230],
      ],
      'apax-lab-lylac': [
        ['mgso4', 'Heptahydrate (Epsom)', 1843], ['mgcl2', 'Hexahydrate', 1602],
        ['kcl', 'Anhydrous', 700], ['khco3', 'Anhydrous', 200],
        ['nahco3', 'Anhydrous', 160], ['nacl', 'Anhydrous', 160],
      ],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const actual = getApaxBatchIngredients(recipe, 100)
        .filter(ingredient => ingredient.saltId !== 'silica')
        .map(ingredient => [ingredient.saltId, ingredient.formLabel, ingredient.massMg]);
      expect(actual).toEqual(expected[recipe.id]);
    }
  });

  it('keeps the lab-scale anhydrous values as hydrate-weight cross-checks', () => {
    for (const recipe of APAX_LAB_RECIPES) {
      for (const ingredient of recipe.ingredients) {
        if (ingredient.kind !== 'salt') continue;
        const salt = SALTS.find(item => item.id === ingredient.saltId)!;
        const form = salt.hydrationForms[ingredient.formIdx];
        const anhydrousEquivalent = ingredient.bottleMgPer100Ml * salt.anhydrousMass / form.molarMass;
        expect(anhydrousEquivalent).toBeCloseTo(ingredient.labScaleAnhydrousMgPerL, 0);
      }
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

  it('matches the 3 g/L sanity values when silica is excluded from TDS', () => {
    const expected: Record<string, [number, number, number, number]> = {
      'apax-lab-konflux': [73.19, 21.36, 5.68, 4.10],
      'apax-lab-tonik': [84.89, 64.25, 5.22, 3.53],
      'apax-lab-jamm': [76.21, 44.00, 8.61, 3.94],
      'apax-lab-lylac': [86.11, 46.11, 5.86, 3.48],
    };
    for (const recipe of APAX_LAB_RECIPES) {
      const strength = getApaxConcentrateStrength(recipe);
      // For this comparison only, 3 g of concentrate is treated as 3 mL
      // (density 1.00 g/mL). The 100 ppm dose refers to salt-ion TDS.
      const actual = [
        strength.ionTdsPpm * 0.003,
        strength.ghPpmAsCaco3 * 0.003,
        strength.khPpmAsCaco3 * 0.003,
        100_000 / strength.ionTdsPpm,
      ];
      actual.forEach((value, index) => {
        expect(value).toBeCloseTo(expected[recipe.id][index], 2);
      });
    }
  });

});
