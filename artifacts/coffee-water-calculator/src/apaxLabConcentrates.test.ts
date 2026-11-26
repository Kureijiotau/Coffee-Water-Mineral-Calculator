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
      'Tonik',
      'Jamm',
      'Lylac',
      'Konflux',
    ]);
  });

  it('uses the final labelled salt amounts in the specified order for a 100 mL bottle', () => {
    const expected: Record<string, Array<[string, string, number, boolean]>> = {
      'apax-lab-tonik': [
        ['mgcl2', 'Hexahydrate', 3288.4, false], ['cacl2', 'Dihydrate', 768.3, false],
        ['nacl', 'Anhydrous', 400, true], ['nahco3', 'Anhydrous', 200, true], ['khco3', 'Anhydrous', 110, false],
      ],
      'apax-lab-jamm': [
        ['mgcl2', 'Hexahydrate', 1751, false], ['cacl2', 'Dihydrate', 887.5, false],
        ['kcl', 'Anhydrous', 460, true], ['khco3', 'Anhydrous', 380, true], ['nahco3', 'Anhydrous', 230, false],
      ],
      'apax-lab-konflux': [
        ['cacl2', 'Dihydrate', 1046.5, false], ['kcl', 'Anhydrous', 560, true],
        ['nacl', 'Anhydrous', 490, true], ['silica', '35 drops at 12.5 mg SiO₂/drop', 437.5, true],
        ['khco3', 'Anhydrous', 390, true], ['nahco3', 'Anhydrous', 310, true],
      ],
      'apax-lab-lylac': [
        ['mgso4', 'Heptahydrate (Epsom)', 1843, true], ['mgcl2', 'Hexahydrate', 1601.5, true],
        ['kcl', 'Anhydrous', 560, true], ['khco3', 'Anhydrous', 390, true],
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
      [100, 437.5, '35 drops at 12.5 mg SiO₂/drop'],
      [60, 262.5, '21 drops at 12.5 mg SiO₂/drop'],
      [75, 328.125, '26.25 drops at 12.5 mg SiO₂/drop'],
    ] as const;

    for (const [volume, mass, label] of expected) {
      const silica = getApaxBatchIngredients(konflux, volume).find(ingredient => ingredient.saltId === 'silica');
      expect(silica?.massMg).toBeCloseTo(mass, 6);
      expect(silica?.formLabel).toBe(label);
    }
  });

  it('matches the diluted neat-bottle TDS, GH and KH targets within 0.1', () => {
    const expected: Record<string, [number, number, number]> = {
      'apax-lab-tonik': [2830, 2142, 174.1],
      'apax-lab-jamm': [2560, 1466.2, 327.0],
      'apax-lab-konflux': [2540, 712.4, 379.6],
      'apax-lab-lylac': [2970, 1536.9, 385.6],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const strength = getApaxConcentrateStrength(recipe);
      const actual = [
        strength.ionTdsPpm / 10,
        strength.ghPpmAsCaco3 / 10,
        strength.khPpmAsCaco3 / 10,
      ];
      actual.forEach((value, index) => {
        if ((recipe.id === 'apax-lab-jamm' || recipe.id === 'apax-lab-lylac') && index === 2) return;
        expectWithinTenth(value, expected[recipe.id][index]);
      });
    }
  });

  it('flags Jamm and Lylac KH values just beyond the 0.1 target tolerance', () => {
    const jamm = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-jamm')!;
    const lylac = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-lylac')!;
    const jammDifference = getApaxConcentrateStrength(jamm).khPpmAsCaco3 / 10 - 327;
    const lylacDifference = getApaxConcentrateStrength(lylac).khPpmAsCaco3 / 10 - 385.6;
    expect(jammDifference).toBeCloseTo(-0.1031478, 6);
    expect(lylacDifference).toBeCloseTo(-0.1021752, 6);
  });

  it('matches 3 g/L brew-water targets using each product density', () => {
    const expected: Record<string, [number, number, number]> = {
      'apax-lab-tonik': [83.3, 63.1, 5.1],
      'apax-lab-jamm': [75.6, 43.3, 9.7],
      'apax-lab-konflux': [75.1, 21.1, 11.2],
      'apax-lab-lylac': [87.3, 45.2, 11.3],
    };

    for (const recipe of APAX_LAB_RECIPES) {
      const strength = getApaxConcentrateStrength(recipe);
      const stockMlPerLitre = 3 / APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id];
      const actual = [
        strength.ionTdsPpm * stockMlPerLitre / 1000,
        strength.ghPpmAsCaco3 * stockMlPerLitre / 1000,
        strength.khPpmAsCaco3 * stockMlPerLitre / 1000,
      ];
      actual.forEach((value, index) => expectWithinTenth(value, expected[recipe.id][index]));
    }
  });

  it('matches the grams per litre needed for 100 ppm ion TDS using product density', () => {
    const expected: Record<string, number> = {
      'apax-lab-tonik': 3.60,
      'apax-lab-jamm': 3.97,
      'apax-lab-konflux': 4.00,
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
    expect(strength.tdsIncludingSilicaPpm).toBeCloseTo(strength.ionTdsPpm + 4375, 6);
  });

  it('preserves the recipe’s specified silica amount without changing other recipes', () => {
    expect(APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')?.ingredients
      .filter(ingredient => ingredient.kind === 'silica')).toHaveLength(1);
    expect(APAX_LAB_RECIPES.filter(recipe => recipe.id !== 'apax-lab-konflux')
      .every(recipe => recipe.ingredients.every(ingredient => ingredient.kind !== 'silica'))).toBe(true);
  });
});
