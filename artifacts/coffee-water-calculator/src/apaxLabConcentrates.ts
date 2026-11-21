import { computeGH, computeIonTotals, computeKH, IONS, SALTS, type IonId } from './waterData';
import { recipeStockSaltMasses } from './concentrateMass';

type ApaxSaltIngredient = {
  kind: 'salt';
  saltId: string;
  anhydrousMgPerKg: number;
  formIdx: number;
};

type ApaxSilicaIngredient = {
  kind: 'silica';
  mgPerKg: number;
};

export type ApaxLabIngredientDefinition = ApaxSaltIngredient | ApaxSilicaIngredient;

export type ApaxLabRecipe = {
  id: string;
  name: string;
  ingredients: ApaxLabIngredientDefinition[];
};

export type ApaxBatchIngredient = {
  id: string;
  saltId: string;
  name: string;
  formLabel?: string;
  massMg: number;
};

export type ApaxConcentrateStrength = {
  ions: Record<IonId, number>;
  ghPpmAsCaco3: number;
  khPpmAsCaco3: number;
  ionTdsPpm: number;
  tdsPpm: number;
};

// These are reconstructed salt amounts for 1 L of recipe water, represented
// numerically as mg/kg for the 1 g/mL estimate. Apax bottles are prepared at 10×.
const APAX_BOTTLE_STRENGTH_MULTIPLIER = 10;

// Recipe values come from the local Watermancer reconstruction, not official
// product formulas. Keep them at recipe strength here; scale only bottle output.
export const APAX_LAB_RECIPES: ApaxLabRecipe[] = [
  {
    id: 'apax-lab-tonik',
    name: 'Tonik',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', anhydrousMgPerKg: 1540, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', anhydrousMgPerKg: 580, formIdx: 1 },
      { kind: 'salt', saltId: 'nacl', anhydrousMgPerKg: 400, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', anhydrousMgPerKg: 200, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', anhydrousMgPerKg: 110, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-jamm',
    name: 'Jamm',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', anhydrousMgPerKg: 820, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', anhydrousMgPerKg: 670, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', anhydrousMgPerKg: 500, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', anhydrousMgPerKg: 350, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', anhydrousMgPerKg: 230, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-lylac',
    name: 'Lylac',
    ingredients: [
      { kind: 'salt', saltId: 'mgso4', anhydrousMgPerKg: 1080, formIdx: 1 },
      { kind: 'salt', saltId: 'mgcl2', anhydrousMgPerKg: 600, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', anhydrousMgPerKg: 570, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', anhydrousMgPerKg: 380, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', anhydrousMgPerKg: 250, formIdx: 0 },
      { kind: 'salt', saltId: 'nacl', anhydrousMgPerKg: 100, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-konflux',
    name: 'Konflux',
    ingredients: [
      { kind: 'salt', saltId: 'cacl2', anhydrousMgPerKg: 790, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', anhydrousMgPerKg: 600, formIdx: 0 },
      { kind: 'salt', saltId: 'nacl', anhydrousMgPerKg: 500, formIdx: 0 },
      { kind: 'silica', mgPerKg: 250 },
      { kind: 'salt', saltId: 'khco3', anhydrousMgPerKg: 350, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', anhydrousMgPerKg: 300, formIdx: 0 },
    ],
  },
];

export function getApaxBatchIngredients(recipe: ApaxLabRecipe, batchMassG: number): ApaxBatchIngredient[] {
  if (!Number.isFinite(batchMassG) || batchMassG <= 0) return [];

  const saltTargets: Record<string, number> = {};
  const forms: Record<string, number> = {};
  for (const ingredient of recipe.ingredients) {
    if (ingredient.kind !== 'salt') continue;
    saltTargets[ingredient.saltId] = ingredient.anhydrousMgPerKg;
    forms[ingredient.saltId] = ingredient.formIdx;
  }
  const bottleEquivalentMassG = batchMassG * APAX_BOTTLE_STRENGTH_MULTIPLIER;
  const masses = new Map(recipeStockSaltMasses(saltTargets, forms, bottleEquivalentMassG / 1000)
    .map(row => [row.saltId, row.physicalMassMg]));

  return recipe.ingredients.map((ingredient, index) => {
    if (ingredient.kind === 'silica') {
      const silicaMassMg = ingredient.mgPerKg * bottleEquivalentMassG / 1000;
      return {
        id: `silica-${index}`,
        saltId: 'silica',
        name: 'Colloidal Silica (SiO₂)',
        formLabel: `${Number((silicaMassMg / 12.5).toFixed(1))} drops at 12.5 mg/drop`,
        massMg: silicaMassMg,
      };
    }
    const salt = SALTS.find(item => item.id === ingredient.saltId);
    const form = salt?.hydrationForms[ingredient.formIdx];
    if (!salt || !form) {
      throw new Error(`Apax-inspired recipe "${recipe.name}" references an unknown salt form.`);
    }
    return {
      id: `${ingredient.saltId}-${index}`,
      saltId: ingredient.saltId,
      name: salt.name,
      formLabel: form.label,
      massMg: masses.get(ingredient.saltId) ?? 0,
    };
  });
}

export function getApaxConcentrateStrength(recipe: ApaxLabRecipe): ApaxConcentrateStrength {
  const saltTargets = Object.fromEntries(recipe.ingredients
    .filter((ingredient): ingredient is ApaxSaltIngredient => ingredient.kind === 'salt')
    .map(ingredient => [
      ingredient.saltId,
      ingredient.anhydrousMgPerKg * APAX_BOTTLE_STRENGTH_MULTIPLIER,
    ]));
  const ions = computeIonTotals(saltTargets, {}, 1);
  const ionTdsPpm = IONS.reduce((sum, ion) => sum + ions[ion.id], 0);
  const silica = recipe.ingredients.reduce(
    (sum, ingredient) => sum
      + (ingredient.kind === 'silica' ? ingredient.mgPerKg * APAX_BOTTLE_STRENGTH_MULTIPLIER : 0),
    0,
  );

  return {
    ions,
    ghPpmAsCaco3: computeGH(ions),
    khPpmAsCaco3: computeKH(ions),
    ionTdsPpm,
    tdsPpm: ionTdsPpm + silica,
  };
}
