import { describe, expect, it } from 'vitest';
import { calculateSingleSaltTargetExplanation } from './singleSaltTargetExplanation';
import { SALTS } from './waterData';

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
    expect(saltBasis.ppmAdded).toBeCloseTo(0.812, 2);
    expect(saltBasis.ppmKind).toBe('GH');

    const hardnessBasis = calculateSingleSaltTargetExplanation({
      saltId: 'mgso4',
      formIdx: 1,
      targetValue: 2,
      targetBasis: 'caco3',
    });
    expect(hardnessBasis.available).toBe(true);
    expect(hardnessBasis.saltMassMg).toBeCloseTo(4.926, 2);
    expect(hardnessBasis.ppmAdded).toBe(2);
  });

  it('uses KH for bicarbonate salts', () => {
    const bicarbonate = calculateSingleSaltTargetExplanation({
      saltId: 'khco3',
      formIdx: 0,
      targetValue: 2,
      targetBasis: 'salt-mg',
    });
    expect(bicarbonate.ppmKind).toBe('KH');
    // 2 mg KHCO3 (100.115 g/mol) is 0.01998 mmol HCO3-, 1.0 mg/L as CaCO3 (50.04 per eq).
    expect(bicarbonate.ppmAdded).toBeCloseTo(2 * 50.0435 / 100.115, 3);
  });

  it('counts sodium or potassium for chlorides, which add no GH or KH', () => {
    const sodium = calculateSingleSaltTargetExplanation({ saltId: 'nacl', formIdx: 0, targetValue: 2, targetBasis: 'salt-mg' });
    expect(sodium.available).toBe(true);
    expect(sodium.ppmKind).toBe('Na');
    expect(sodium.ppmIon).toBe('sodium');
    expect(sodium.ppmAdded).toBeCloseTo(2 * 22.99 / 58.44, 6);

    const potassium = calculateSingleSaltTargetExplanation({ saltId: 'kcl', formIdx: 0, targetValue: 2, targetBasis: 'caco3' });
    expect(potassium.ppmKind).toBe('K');
    expect(potassium.ppmAdded).toBe(2);
    expect(potassium.saltMassMg).toBeCloseTo(2 * 74.551 / 39.098, 6);
  });

  it('gives every selectable salt and form a ppm-per-drop reading', () => {
    for (const salt of SALTS) {
      salt.hydrationForms.forEach((_form, formIdx) => {
        const reading = calculateSingleSaltTargetExplanation({ saltId: salt.id, formIdx, targetValue: 5, targetBasis: 'caco3' });
        expect(reading.available, `${salt.id} form ${formIdx}`).toBe(true);
        // Round trip: the salt that gives 5 ppm, read back on the mg basis, gives 5 ppm again.
        const back = calculateSingleSaltTargetExplanation({ saltId: salt.id, formIdx, targetValue: reading.saltMassMg, targetBasis: 'salt-mg' });
        expect(back.ppmAdded, `${salt.id} form ${formIdx}`).toBeCloseTo(5, 9);
      });
    }
  });

  it('matches textbook GH factors as CaCO3', () => {
    // CaCO3-equivalent ppm per mg in 1 L = n(cation) x 100.087 / molar mass of the weighed form.
    const ghPerMg = (saltId: string, formIdx: number) => calculateSingleSaltTargetExplanation({ saltId, formIdx, targetValue: 1, targetBasis: 'salt-mg' }).ppmAdded;
    expect(ghPerMg('cacl2', 1)).toBeCloseTo(100.087 / 147.01, 2);
    expect(ghPerMg('mgcl2', 1)).toBeCloseTo(100.087 / 203.30, 2);
    expect(ghPerMg('mgso4', 1)).toBeCloseTo(100.087 / 246.47, 2);
    expect(ghPerMg('caso4', 1)).toBeCloseTo(100.087 / 172.17, 2);
  });
});
