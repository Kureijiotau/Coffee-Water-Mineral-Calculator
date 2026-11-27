import { computeGH, computeIonTotals, computeKH, IONS, SALTS, type IonId } from './waterData';

type ApaxSaltIngredient = {
  kind: 'salt';
  saltId: string;
  bottleMgPer100Ml: number;
  labScaleAnhydrousMgPerL: number;
  formIdx: number;
  rulePicked?: true;
};

type ApaxSilicaIngredient = {
  kind: 'silica';
  bottleMgPer100Ml: number;
  rulePicked: true;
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
  rulePicked: boolean;
  labScaleAnhydrousMgPerL?: number;
};

export type ApaxConcentrateStrength = {
  ions: Record<IonId, number>;
  ghPpmAsCaco3: number;
  khPpmAsCaco3: number;
  ionTdsPpm: number;
  tdsPpm: number;
  tdsIncludingSilicaPpm: number;
};

// Bottle amounts are local Watermancer reconstructions, not official formulas.
// The lab-scale anhydrous values are retained as cross-checks only; calculations
// use the provided bottle mass and its selected hydration form.
export const APAX_LAB_RECIPES: ApaxLabRecipe[] = [
  {
    id: 'apax-lab-tonik',
    name: 'Tonik',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 3288.4, labScaleAnhydrousMgPerL: 1540, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 768.3, labScaleAnhydrousMgPerL: 580, formIdx: 1 },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 400, labScaleAnhydrousMgPerL: 400, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 200, labScaleAnhydrousMgPerL: 200, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 110, labScaleAnhydrousMgPerL: 110, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-jamm',
    name: 'Jamm',
    ingredients: [
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 1751, labScaleAnhydrousMgPerL: 820, formIdx: 1 },
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 887.5, labScaleAnhydrousMgPerL: 670, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 460, labScaleAnhydrousMgPerL: 460, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 380, labScaleAnhydrousMgPerL: 380, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 230, labScaleAnhydrousMgPerL: 230, formIdx: 0 },
    ],
  },
  {
    id: 'apax-lab-lylac',
    name: 'Lylac',
    ingredients: [
      { kind: 'salt', saltId: 'mgso4', bottleMgPer100Ml: 1843, labScaleAnhydrousMgPerL: 900, formIdx: 1, rulePicked: true },
      { kind: 'salt', saltId: 'mgcl2', bottleMgPer100Ml: 1601.5, labScaleAnhydrousMgPerL: 750, formIdx: 1, rulePicked: true },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 560, labScaleAnhydrousMgPerL: 560, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 390, labScaleAnhydrousMgPerL: 390, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 320, labScaleAnhydrousMgPerL: 320, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 50, labScaleAnhydrousMgPerL: 50, formIdx: 0, rulePicked: true },
    ],
  },
  {
    id: 'apax-lab-konflux',
    name: 'Konflux',
    ingredients: [
      { kind: 'salt', saltId: 'cacl2', bottleMgPer100Ml: 1046.5, labScaleAnhydrousMgPerL: 790, formIdx: 1 },
      { kind: 'salt', saltId: 'kcl', bottleMgPer100Ml: 560, labScaleAnhydrousMgPerL: 560, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nacl', bottleMgPer100Ml: 490, labScaleAnhydrousMgPerL: 490, formIdx: 0, rulePicked: true },
      { kind: 'silica', bottleMgPer100Ml: 437.5, rulePicked: true },
      { kind: 'salt', saltId: 'khco3', bottleMgPer100Ml: 390, labScaleAnhydrousMgPerL: 390, formIdx: 0, rulePicked: true },
      { kind: 'salt', saltId: 'nahco3', bottleMgPer100Ml: 310, labScaleAnhydrousMgPerL: 310, formIdx: 0, rulePicked: true },
    ],
  },
];

export const APAX_CONCENTRATE_DENSITY_G_PER_ML: Record<string, number> = {
  'apax-lab-tonik': 1.0192,
  'apax-lab-jamm': 1.0161,
  'apax-lab-konflux': 1.0151,
  'apax-lab-lylac': 1.0208,
};

export function getApaxReferenceDose(recipe: ApaxLabRecipe, dropsPerMl: number) {
  const densityGPerMl = APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id];
  const massG = 3;
  const volumeMl = massG / densityGPerMl;
  const calibratedDropsPerMl = Number.isFinite(dropsPerMl) && dropsPerMl > 0 ? dropsPerMl : 0;
  return { massG, densityGPerMl, volumeMl, drops: volumeMl * calibratedDropsPerMl };
}

export function getApaxBatchIngredients(recipe: ApaxLabRecipe, bottleVolumeMl: number, silicaMgPerDrop = 12.5): ApaxBatchIngredient[] {
  if (!Number.isFinite(bottleVolumeMl) || bottleVolumeMl <= 0) return [];

  return recipe.ingredients.map((ingredient, index) => {
    if (ingredient.kind === 'silica') {
      const silicaMassMg = ingredient.bottleMgPer100Ml * bottleVolumeMl / 100;
      const validSilicaDose = Number.isFinite(silicaMgPerDrop) && silicaMgPerDrop > 0;
      const silicaDrops = validSilicaDose ? silicaMassMg / silicaMgPerDrop : Number.NaN;
      return {
        id: `silica-${index}`,
        saltId: 'silica',
        name: 'Colloidal Silica (SiO₂)',
        formLabel: validSilicaDose
          ? `${Number(silicaDrops.toFixed(3))} drops at ${Number(silicaMgPerDrop.toFixed(3))} mg SiO₂/drop`
          : 'Set a positive SiO₂ dose per drop',
        massMg: silicaMassMg,
        rulePicked: true,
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
      rulePicked: ingredient.rulePicked === true,
      labScaleAnhydrousMgPerL: ingredient.labScaleAnhydrousMgPerL,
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
          * 10 // 100 mL recipe weight converted to a per-litre concentration.
          * salt.anhydrousMass
          / form.molarMass,
      ];
    }));
  const ions = computeIonTotals(saltTargets, {}, 1);
  const ionTdsPpm = IONS.reduce((sum, ion) => sum + ions[ion.id], 0);
  const silicaPerLitre = recipe.ingredients.reduce(
    (sum, ingredient) => sum
      + (ingredient.kind === 'silica' ? ingredient.bottleMgPer100Ml * 10 : 0),
    0,
  );

  return {
    ions,
    ghPpmAsCaco3: computeGH(ions),
    khPpmAsCaco3: computeKH(ions),
    ionTdsPpm,
    tdsPpm: ionTdsPpm,
    tdsIncludingSilicaPpm: ionTdsPpm + silicaPerLitre,
  };
}
