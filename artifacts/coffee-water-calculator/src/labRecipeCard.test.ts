import { describe, expect, it } from 'vitest';
import { matchSaltsToIons } from './labRecipeCard';
import { computeIonTotals } from './waterData';

describe('matchSaltsToIons', () => {
  it('finds the salts again for a water made from them', () => {
    const salts = { mgso4: 10, cacl2: 8, nahco3: 15, kcl: 2 };
    const match = matchSaltsToIons(computeIonTotals(salts, {}, 1));
    expect(match.misses).toEqual([]);
    for (const [id, ppm] of Object.entries(salts)) expect(match.saltTargets[id]).toBeCloseTo(ppm, 3);
    expect(Object.keys(match.saltTargets)).toHaveLength(4);
  });

  it('says which ions the salts cannot reach, as V87 asks for more bicarbonate than its sodium and potassium carry', () => {
    const match = matchSaltsToIons({ calcium: 1.7, magnesium: 4.5, sodium: 3, potassium: 1.2, bicarbonate: 12.4, chloride: 11.4, sulfate: 4.7 });
    expect(match.misses.map(miss => miss.id)).toEqual(['bicarbonate', 'chloride']);
    expect(match.ions.bicarbonate).toBeCloseTo(10.61, 1);
    expect(match.saltTargets).not.toHaveProperty('caco3');
    // GH and TDS come from the matched salts, not the targets.
    expect(match.gh).toBeCloseTo(2.497 * match.ions.calcium + 4.118 * match.ions.magnesium, 1);
  });

  it('leaves out a salt too small to weigh', () => {
    const match = matchSaltsToIons({ magnesium: 3, sulfate: 11.86, potassium: 0.01, chloride: 0.009 });
    expect(match.saltTargets).not.toHaveProperty('kcl');
    expect(match.saltTargets.mgso4).toBeCloseTo(14.86, 1);
  });
});
