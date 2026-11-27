import { describe, expect, it } from 'vitest';
import { calculateSingleSaltTargetExplanation } from './singleSaltTargetExplanation';

describe('single-salt target explanation', () => {
  it('uses the selected hydrated salt to compare salt mass and hardness', () => {
    const saltBasis = calculateSingleSaltTargetExplanation({
      saltId: 'mgso4',
      formIdx: 1,
      targetValue: 2,
      targetBasis: 'salt-mg',
    });
    expect(saltBasis.available).toBe(true);
    expect(saltBasis.saltMassMg).toBe(2);
    expect(saltBasis.hardnessCaCo3Mg).toBeCloseTo(0.812, 2);
    expect(saltBasis.hardnessKind).toBe('GH');

    const hardnessBasis = calculateSingleSaltTargetExplanation({
      saltId: 'mgso4',
      formIdx: 1,
      targetValue: 2,
      targetBasis: 'caco3',
    });
    expect(hardnessBasis.available).toBe(true);
    expect(hardnessBasis.saltMassMg).toBeCloseTo(4.926, 2);
    expect(hardnessBasis.hardnessCaCo3Mg).toBe(2);
  });

  it('uses KH for bicarbonate salts and has no hardness conversion for sodium chloride', () => {
    const bicarbonate = calculateSingleSaltTargetExplanation({
      saltId: 'khco3',
      formIdx: 0,
      targetValue: 2,
      targetBasis: 'salt-mg',
    });
    expect(bicarbonate.hardnessKind).toBe('KH');
    expect(bicarbonate.hardnessCaCo3Mg).toBeCloseTo(1, 2);
    expect(calculateSingleSaltTargetExplanation({
      saltId: 'nacl',
      formIdx: 0,
      targetValue: 2,
      targetBasis: 'salt-mg',
    }).available).toBe(false);
  });
});
