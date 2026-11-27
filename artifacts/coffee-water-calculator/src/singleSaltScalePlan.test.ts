import { describe, expect, it } from 'vitest';
import { planSingleSaltTenthGramBatch } from './singleSaltScalePlan';

describe('single-salt 0.1 g batch plan', () => {
  it('grows the batch until salt, stock total and one-litre dose are weighable within 2%', () => {
    const plan = planSingleSaltTenthGramBatch({
      saltMassG: 0.677,
      totalStockMassG: 103.52,
      doseGPerLiter: 10,
    });

    expect(plan).not.toBeNull();
    expect(plan!.saltMassG).toBeGreaterThanOrEqual(0.1);
    expect(plan!.saltMassG * 10).toBeCloseTo(Math.round(plan!.saltMassG * 10), 8);
    expect(plan!.totalStockMassG * 10).toBeCloseTo(Math.round(plan!.totalStockMassG * 10), 8);
    expect(plan!.doseGPerLiter * 10).toBeCloseTo(Math.round(plan!.doseGPerLiter * 10), 8);
    const targetSaltPerLiter = 10 * 0.677 / 103.52;
    const deliveredSaltPerLiter = plan!.doseGPerLiter * plan!.saltMassG / plan!.totalStockMassG;
    expect(Math.abs(deliveredSaltPerLiter / targetSaltPerLiter - 1) * 100).toBeLessThanOrEqual(2);
    expect(plan!.largestDifferencePercent).toBeLessThanOrEqual(2);
  });

  it('keeps the normal stock dimensions unchanged when the scale option is off', () => {
    expect(planSingleSaltTenthGramBatch({
      saltMassG: 0.677,
      totalStockMassG: 103.52,
      doseGPerLiter: 10,
      enabled: false,
    })).toBeNull();
  });
});
