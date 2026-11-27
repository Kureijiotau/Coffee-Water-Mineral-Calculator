import { describe, expect, it } from 'vitest';
import { APAX_LAB_RECIPES, getApaxBatchIngredients } from './apaxLabConcentrates';
import { buildApaxPreparationPlan } from './apaxLabPreparation';

describe('Apax preparation plan', () => {
  it('weighs the finished bottle from product density and adds salts in the specified order', () => {
    const tonik = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-tonik')!;
    const plan = buildApaxPreparationPlan(tonik, 100, 12.5);

    expect(plan.targetBottleMassG).toBeCloseTo(101.92, 2);
    expect(plan.waterMassG).toBeCloseTo(
      plan.targetBottleMassG - getApaxBatchIngredients(tonik, 100).reduce((sum, item) => sum + item.massMg / 1000, 0),
      8,
    );
    expect(plan.firstWaterPortionG).toBeCloseTo(plan.waterMassG * 0.8, 1);
    expect(plan.steps[0]).toContain('tare it');
    expect(plan.steps[1]).toContain('80%');
    expect(plan.steps[2]).toContain('Magnesium Chloride');
    expect(plan.steps[3]).toContain('Calcium Chloride');
    expect(plan.steps[4]).toContain('Sodium Chloride');
    expect(plan.steps[5]).toContain('Sodium Bicarbonate');
    expect(plan.steps[6]).toContain('Potassium Bicarbonate');
    expect(plan.steps.at(-2)).toContain('101.9 g');
    expect(plan.steps.at(-1)).toBe('Pray it all dissolves 🙏');
  });

  it('uses the editable silica dose and keeps the fractional drop amount in the steps', () => {
    const konflux = APAX_LAB_RECIPES.find(recipe => recipe.id === 'apax-lab-konflux')!;
    const plan = buildApaxPreparationPlan(konflux, 100, 25);
    const silica = getApaxBatchIngredients(konflux, 100, 25).find(item => item.saltId === 'silica');

    expect(silica?.massMg).toBeCloseTo(437.5, 6);
    expect(silica?.formLabel).toContain('17.5 drops at 25 mg SiO₂/drop');
    expect(plan.steps.find(step => step.includes('Eidon Ionic Minerals'))).toContain('17.5 drops');
    expect(plan.steps).toContain('Add water until the total contents weigh 101.5 g.');
  });
});
