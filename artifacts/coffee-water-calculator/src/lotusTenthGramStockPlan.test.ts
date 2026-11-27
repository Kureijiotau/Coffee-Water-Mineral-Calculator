import { describe, expect, it } from 'vitest';
import { planLotusTenthGramStock } from './lotusTenthGramStockPlan';

describe('Lotus 0.1 g stock plan', () => {
  it('rounds salt and total stock while keeping the fixed stock strength within 2%', () => {
    const plan = planLotusTenthGramStock({
      saltMassG: 0.14,
      totalStockMassG: 60,
      bottleVolumeMl: 60,
    });

    expect(plan.saltMassG).toBeGreaterThanOrEqual(0.1);
    expect(plan.saltMassG * 10).toBeCloseTo(Math.round(plan.saltMassG * 10), 8);
    expect(plan.totalStockMassG * 10).toBeCloseTo(Math.round(plan.totalStockMassG * 10), 8);
    expect(plan.totalStockMassG).toBeGreaterThan(60);
    expect(plan.waterMassG).toBeCloseTo(plan.totalStockMassG - plan.saltMassG, 8);
    expect(plan.largestDifferencePercent).toBeLessThanOrEqual(2);
    expect(plan.needsLargerBottle).toBe(true);
  });
});
