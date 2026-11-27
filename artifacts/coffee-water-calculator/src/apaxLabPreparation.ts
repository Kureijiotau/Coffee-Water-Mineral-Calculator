import {
  APAX_CONCENTRATE_DENSITY_G_PER_ML,
  getApaxBatchIngredients,
  type ApaxLabRecipe,
} from './apaxLabConcentrates';

const grams = (value: number, precision: number) => Number(value.toFixed(precision)).toString();

export type ApaxPreparationPlan = {
  valid: boolean;
  targetBottleMassG: number;
  waterMassG: number;
  firstWaterPortionG: number;
  steps: string[];
};

/** Last Apax step; the app shows the praying-frog emote right after it. */
export const APAX_PRAY_STEP = 'Pray it all dissolves';

export function buildApaxPreparationPlan(
  recipe: ApaxLabRecipe,
  bottleVolumeMl: number,
  silicaMgPerDrop: number,
): ApaxPreparationPlan {
  const density = APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id];
  const targetBottleMassG = bottleVolumeMl * density;
  const ingredients = getApaxBatchIngredients(recipe, bottleVolumeMl, silicaMgPerDrop);
  const saltMassG = ingredients.reduce((sum, ingredient) => sum + ingredient.massMg / 1000, 0);
  const waterMassG = targetBottleMassG - saltMassG;
  const requiresSilicaDose = recipe.ingredients.some(ingredient => ingredient.kind === 'silica');
  const valid = Number.isFinite(targetBottleMassG)
    && targetBottleMassG > 0
    && Number.isFinite(waterMassG)
    && waterMassG > 0
    && (!requiresSilicaDose || (Number.isFinite(silicaMgPerDrop) && silicaMgPerDrop > 0));
  const firstWaterPortionG = valid ? Math.round(waterMassG * 0.8 * 10) / 10 : 0;
  if (!valid) return { valid: false, targetBottleMassG, waterMassG, firstWaterPortionG, steps: [] };

  const chlorideAndSulfate = ingredients.filter(item =>
    item.saltId !== 'silica' && ['mgcl2', 'cacl2', 'kcl', 'nacl', 'mgso4'].includes(item.saltId),
  );
  const bicarbonates = ingredients.filter(item =>
    item.saltId !== 'silica' && !['mgcl2', 'cacl2', 'kcl', 'nacl', 'mgso4'].includes(item.saltId),
  );
  const silica = ingredients.filter(item => item.saltId === 'silica');
  const steps = [
    'Place the empty bottle on the scale and tare it.',
    `Add about ${grams(firstWaterPortionG, 1)} g of distilled or RO water (about 80% of the water).`,
    ...[...chlorideAndSulfate, ...bicarbonates].map(item =>
      `Add ${grams(item.massMg / 1000, 3)} g ${item.name}, then shake until dissolved.`,
    ),
    ...silica.map(item => `Add ${item.formLabel!.split(' drops')[0]} drops of Eidon Ionic Minerals Silica, liquid concentrate (${grams(item.massMg, 1)} mg SiO₂).`),
    `Add water until the total contents weigh ${grams(targetBottleMassG, 1)} g.`,
    APAX_PRAY_STEP,
  ];
  return { valid, targetBottleMassG, waterMassG, firstWaterPortionG, steps };
}
