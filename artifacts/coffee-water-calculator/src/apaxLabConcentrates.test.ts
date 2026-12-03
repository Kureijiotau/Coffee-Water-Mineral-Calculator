import { describe, expect, it } from 'vitest';
import {
  APAX_CONCENTRATE_DENSITY_G_PER_ML,
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
  getApaxReferenceDose,
} from './apaxLabConcentrates';
import { SALTS } from './waterData';

function expectWithinTenth(actual: number, expected: number) {
  expect(Math.abs(actual - expected), `${actual} vs ${expected}`).toBeLessThanOrEqual(0.1);
}

describe('Apax-inspired concentrate recipes', () => {
  it('uses the four product names from the local reconstruction sources', () => {
    expect(APAX_LAB_RECIPES.map(recipe => recipe.name)).toEqual([
      'Tony',
      'Jamie',
      'Lily',
      'Connie',
    ]);
  });

  it('uses the final labelled salt amounts in the specified order for a 100 mL bottle', () => {
    const expected: Record<string, Array<[string, string, number, boolean]>> = {
      'apax-lab-tonik': [
        ['mgcl2', 'Hexahydrate', 3288.4, false], ['cacl2', 'Dihydrate', 768.3, false],
        ['nacl', 'Anhydrous', 340, true], ['nahco3', 'Anhydrous', 290, true], ['khco3', 'Anhydrous', 110, false],
      ],
      'apax-lab-jamm': [
        ['mgcl2', 'Hexahydrate', 1751, false], ['cacl2', 'Dihydrate', 887.5, false],
        ['kcl', 'Anhydrous', 430, true], ['khco3', 'Anhydrous', 420, true], ['nahco3', 'Anhydrous', 230, false],
      ],
      'apax-lab-konflux': [
        ['cacl2', 'Dihydrate', 1046.5, false], ['kcl', 'Anhydrous', 500, true],
        ['nacl', 'Anhydrous', 490, true], ['silica', '38 drops at 12.5 mg SiO₂/drop', 475, true],
        ['khco3', 'Anhydrous', 470, true], ['nahco3', 'Anhydrous', 310, true],
      ],
      'apax-lab-lylac': [
        ['mgso4', 'Heptahydrate (Epsom)', 1699.6, true], ['mgcl2', 'Hexahydrate', 1708.3, true],
        ['kcl', 'Anhydrous', 500, true], ['khco3', 'Anhydrous', 470, true],
        ['nahco3', 'Anhydrous', 320, true], ['nacl', 'Anhydrous', 50, true],
      ],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const actual = getApaxBatchIngredients(recipe, 100).map((ingredient, index) => {
        const definition = recipe.ingredients[index];
        return [
          ingredient.saltId,
          ingredient.formLabel ?? '',
          ingredient.massMg,
          Boolean((definition as { rulePicked?: boolean } | undefined)?.rulePicked),
        ];
      });
      expect(actual).toEqual(expected[recipe.id]);
    }
  });

  it('keeps the supplied anhydrous equivalents as cross-checks for the hydrate weights', () => {
    for (const recipe of APAX_LAB_RECIPES) {
      for (const ingredient of recipe.ingredients) {
        if (ingredient.kind !== 'salt') continue;
        const salt = SALTS.find(item => item.id === ingredient.saltId)!;
        const form = salt.hydrationForms[ingredient.formIdx];
        const anhydrousEquivalent = ingredient.bottleMgPer100Ml * salt.anhydrousMass / form.molarMass;
        expectWithinTenth(anhydrousEquivalent, ingredient.labScaleAnhydrousMgPerL);
      }
    }
  });

  it('scales Konflux silica mass and fractional drop counts with bottle volume', () => {
    const konflux = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')!;
    const expected = [
      [100, 475, '38 drops at 12.5 mg SiO₂/drop'],
      [60, 285, '22.8 drops at 12.5 mg SiO₂/drop'],
      [75, 356.25, '28.5 drops at 12.5 mg SiO₂/drop'],
    ] as const;

    for (const [volume, mass, label] of expected) {
      const silica = getApaxBatchIngredients(konflux, volume).find(ingredient => ingredient.saltId === 'silica');
      expect(silica?.massMg).toBeCloseTo(mass, 6);
      expect(silica?.formLabel).toBe(label);
    }
  });

  it('matches the clone ion totals from the Apax recipe sheet (lab scale, mg/L)', () => {
    // HCO₃, SO₄, Na, K, Ca, Mg, Cl from the sheet's "Clone ions" table (bottle ÷ 10).
    const expected: Record<string, number[]> = {
      'apax-lab-tonik': [277.7, 0, 213.1, 43.0, 209.5, 393.1, 1723.6],
      'apax-lab-jamm': [423.0, 0, 62.9, 389.5, 242.0, 209.3, 1243.2],
      'apax-lab-konflux': [511.6, 0, 277.6, 445.8, 285.3, 0, 1039.7],
      'apax-lab-lylac': [518.9, 662.4, 107.2, 445.8, 0, 371.8, 863.9],
    };
    const ionIds = ['bicarbonate', 'sulfate', 'sodium', 'potassium', 'calcium', 'magnesium', 'chloride'] as const;

    for (const recipe of APAX_LAB_RECIPES) {
      const { ions } = getApaxConcentrateStrength(recipe);
      ionIds.forEach((ionId, index) => {
        expect(Math.abs(ions[ionId] / 10 - expected[recipe.id][index]), `${recipe.id} ${ionId}`).toBeLessThanOrEqual(0.15);
      });
    }
  });

  it('matches 3 g/L brew-water targets using each product density', () => {
    // Cup TDS, GH and KH at 3 g/L from the sheet's "Cup values" table (TDS shown to the nearest 1).
    const expected: Record<string, [number, number, number]> = {
      'apax-lab-tonik': [84, 63.0, 6.7],
      'apax-lab-jamm': [76, 43.3, 10.2],
      'apax-lab-konflux': [76, 21.1, 12.4],
      'apax-lab-lylac': [87, 45.0, 12.5],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const strength = getApaxConcentrateStrength(recipe);
      const stockMlPerLitre = 3 / APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id];
      expect(Math.abs(strength.ionTdsPpm * stockMlPerLitre / 1000 - expected[recipe.id][0])).toBeLessThanOrEqual(0.5);
      expectWithinTenth(strength.ghPpmAsCaco3 * stockMlPerLitre / 1000, expected[recipe.id][1]);
      expectWithinTenth(strength.khPpmAsCaco3 * stockMlPerLitre / 1000, expected[recipe.id][2]);
    }
  });

  it('matches the grams per litre needed for 100 ppm ion TDS using product density', () => {
    const expected: Record<string, number> = {
      'apax-lab-tonik': 3.56,
      'apax-lab-jamm': 3.95,
      'apax-lab-konflux': 3.97,
      'apax-lab-lylac': 3.44,
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const strength = getApaxConcentrateStrength(recipe);
      const gramsPerLitre = 100_000 * APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id] / strength.ionTdsPpm;
      expectWithinTenth(gramsPerLitre, expected[recipe.id]);
    }
  });

  it('converts the 3 g/L reference dose to volume and user-calibrated drops', () => {
    const tonik = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-tonik')!;
    const density = APAX_CONCENTRATE_DENSITY_G_PER_ML[tonik.id];
    const dropsPerGram = 15;
    const dose = getApaxReferenceDose(tonik, density * dropsPerGram);
    expect(dose.massG).toBe(3);
    expect(dose.volumeMl).toBeCloseTo(3 / density, 10);
    expect(dose.drops).toBeCloseTo(45, 10);
  });

  it('excludes Konflux silica from headline TDS while retaining its separate contribution', () => {
    const konflux = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')!;
    const strength = getApaxConcentrateStrength(konflux);
    expect(strength.tdsPpm).toBeCloseTo(strength.ionTdsPpm, 10);
    expect(strength.tdsIncludingSilicaPpm).toBeCloseTo(strength.ionTdsPpm + 4750, 6);
  });

  it('preserves the recipe’s specified silica amount without changing other recipes', () => {
    expect(APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')?.ingredients
      .filter(ingredient => ingredient.kind === 'silica')).toHaveLength(1);
    expect(APAX_LAB_RECIPES.filter(recipe => recipe.id !== 'apax-lab-konflux')
      .every(recipe => recipe.ingredients.every(ingredient => ingredient.kind !== 'silica'))).toBe(true);
  });
});
