import { describe, expect, it } from 'vitest';
import { calculateConcentrateMix, concentrateStockIonMgPerDrop } from './fixedConcentrateMix';
import { lotusFinishedStockIonPpm } from './fixedConcentrateMix';
import { LOTUS_DROPPER_DEFINITIONS, lotusMassStockPlan } from './lotusConcentrate';
import { computeIonTotals, SALTS } from './waterData';

describe('fixed-concentrate dose math', () => {
  it('uses the Lotus finished-stock salt fraction, not salt per gram of water, for bottle strength', () => {
    const dropper = LOTUS_DROPPER_DEFINITIONS[0];
    const salt = SALTS.find(item => item.id === dropper.saltId)!;
    const form = salt.hydrationForms[salt.defaultFormIdx ?? 0];
    const plan = lotusMassStockPlan(dropper, 100);
    if (!plan.valid) throw new Error('Expected valid stock plan');
    const expected = computeIonTotals({
      [salt.id]: plan.anhydrousEquivalentMassMg / 0.1,
    }, {}, 1);
    const stock = lotusFinishedStockIonPpm(dropper, 100);
    expect(stock.magnesium).toBeCloseTo(expected.magnesium, 8);
    expect(stock.chloride).toBeCloseTo(expected.chloride, 8);
    expect(stock.magnesium).toBeCloseTo(lotusFinishedStockIonPpm(dropper, 60).magnesium, 8);
    expect(form.molarMass).toBeGreaterThan(salt.anhydrousMass);
  });
  it('converts stock ion concentration to calibrated mass per drop', () => {
    const ions = concentrateStockIonMgPerDrop(
      { magnesium: 1000, chloride: 500 },
      20,
    );

    expect(ions.magnesium).toBeCloseTo(0.05, 8);
    expect(ions.chloride).toBeCloseTo(0.025, 8);
    expect(ions.calcium).toBe(0);
  });

  it('mixes only the manually entered drops and reports finished-water ions and hardness', () => {
    const result = calculateConcentrateMix({
      waterVolumeMl: 500,
      bottles: [
        {
          id: 'lotus-magnesium',
          drops: 3,
          ionsMgPerDrop: { magnesium: 0.1, chloride: 0.25 },
        },
        {
          id: 'lotus-calcium',
          drops: 2,
          ionsMgPerDrop: { calcium: 0.2, bicarbonate: 0.1 },
          otherTdsMgPerDrop: 0.05,
        },
        {
          id: 'unused-bottle',
          drops: 0,
          ionsMgPerDrop: { sodium: 9 },
        },
      ],
    });

    expect(result.valid).toBe(true);
    expect(result.ions.magnesium).toBeCloseTo(0.6, 8);
    expect(result.ions.chloride).toBeCloseTo(1.5, 8);
    expect(result.ions.calcium).toBeCloseTo(0.8, 8);
    expect(result.ions.bicarbonate).toBeCloseTo(0.4, 8);
    expect(result.ions.sodium).toBe(0);
    expect(result.ghPpmAsCaco3).toBeCloseTo(4.4684, 8);
    expect(result.khPpmAsCaco3).toBeCloseTo(0.328, 8);
    expect(result.tdsPpm).toBeCloseTo(3.5, 8);
  });

  it('returns an invalid empty mix for non-positive brewing water volume', () => {
    const result = calculateConcentrateMix({
      waterVolumeMl: 0,
      bottles: [{ id: 'apax-tonik', drops: 10, ionsMgPerDrop: { calcium: 0.1 } }],
    });

    expect(result.valid).toBe(false);
    expect(result.ions.calcium).toBe(0);
    expect(result.tdsPpm).toBe(0);
  });
});
