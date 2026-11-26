import { computeGH, computeIonTotals, computeKH, IONS, SALTS, type IonId } from './waterData';

type ApaxSaltIngredient = {
  kind: 'salt';
  saltId: string;
  bottleMgPer100Ml: number;
  labScaleAnhydrousMgPerL: number;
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

// The researched hydrate weights are stored directly as mg per 100 mL bottle.
// The 10× factor is used only to express that bottle strength per litre.
const APAX_BOTTLE_STRENGTH_MULTIPLIER = 10;

// Bottle amounts are local Watermancer reconstructions, not official formulas.
// The lab-scale anhydrous values are retained as cross-checks only; calculations
// use the provided bottle mass and its selected hydration form.
export const APAX_LAB_RECIPES: ApaxLabRecipe[] = [
  {
    id: 'apax-lab-tonik',
    name: 'Tonik',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 3288, labScaleAnhydrousMgPerL: 1540, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 768, labScaleAnhydrousMgPerL: 580, formIdx: 1 },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 400, labScaleAnhydrousMgPerL: 400, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 200, labScaleAnhydrousMgPerL: 200, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 110, labScaleAnhydrousMgPerL: 110, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-jamm',
    name: 'Jamm',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 1751, labScaleAnhydrousMgPerL: 820, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 888, labScaleAnhydrousMgPerL: 670, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 520, labScaleAnhydrousMgPerL: 520, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 300, labScaleAnhydrousMgPerL: 300, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 230, labScaleAnhydrousMgPerL: 230, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-lylac',
    name: 'Lylac',
    ingredients: [
      { kind: 'salt', saltId: 'mgso4', bottleMgPer100Ml: 1843, labScaleAnhydrousMgPerL: 900, formIdx: 1 },
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 1602, labScaleAnhydrousMgPerL: 750, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 700, labScaleAnhydrousMgPerL: 700, formIdx: 0 },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 200, labScaleAnhydrousMgPerL: 200, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 160, labScaleAnhydrousMgPerL: 160, formIdx: 0 },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 160, labScaleAnhydrousMgPerL: 160, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-konflux',
    name: 'Konflux',
    ingredients: [
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 1046, labScaleAnhydrousMgPerL: 790, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 700, labScaleAnhydrousMgPerL: 700, formIdx: 0 },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 600, labScaleAnhydrousMgPerL: 600, formIdx: 0 },
      { kind: 'silica', mgPerKg: 250 },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 200, labScaleAnhydrousMgPerL: 200, formIdx: 0 },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 150, labScaleAnhydrousMgPerL: 150, formIdx: 0 },
    ],
  },
];

export function getApaxBatchIngredients(recipe: ApaxLabRecipe, bottleVolumeMl: number): ApaxBatchIngredient[] {
  if (!Number.isFinite(bottleVolumeMl) || bottleVolumeMl <= 0) return [];

  const bottleEquivalentMassG = bottleVolumeMl * APAX_BOTTLE_STRENGTH_MULTIPLIER;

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
      massMg: ingredient.bottleMgPer100Ml * bottleVolumeMl / 100,
    };
  });
}

export function getApaxConcentrateStrength(recipe: ApaxLabRecipe): ApaxConcentrateStrength {
  const saltTargets = Object.fromEntries(recipe.ingredients
    .filter((ingredient): ingredient is ApaxSaltIngredient => ingredient.kind === 'salt')
    .map(ingredient => {
      const salt = SALTS.find(item => item.id === ingredient.saltId);
      const form = salt?.hydrationForms[ingredient.formIdx];
      if (!salt || !form) {
        throw new Error(`Apax-inspired recipe "${recipe.name}" references an unknown salt form.`);
      }
      return [
        ingredient.saltId,
        ingredient.bottleMgPer100Ml
          * APAX_BOTTLE_STRENGTH_MULTIPLIER
          * salt.anhydrousMass
          / form.molarMass,
      ];
    }));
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
