import { describe, expect, it } from 'vitest';
import { TASTE_CUP_ALL_ROUNDER, TASTE_CUP_GUIDE_WINDOW, readTasteCup } from './tasteCupModel';
import { computeIonTotals } from './waterData';
import { computeWatermancerMetricValues } from './watermancerMetricValues';

// Daily driver's finished water (Evian plus its salts), as the Watermancer final mixture reports it.
const DAILY_DRIVER = {
  magnesium: 4.838, calcium: 2.72, sodium: 2.188, potassium: 1.0829,
  bicarbonate: 12.24, sulfate: 4.7631, chloride: 12.3539,
};
// What most beginners have at home, per litre: 40 mg of Epsom crystals (MgSO₄·7H₂O) and 20 mg of baking soda
// (about 40 mg/L of minerals), then 15 mg of table salt on top.
const EPSOM_ANHYDROUS_PER_CRYSTAL = 120.365 / 246.47;
const STARTER = computeIonTotals({ mgso4: 40 * EPSOM_ANHYDROUS_PER_CRYSTAL, nahco3: 20 }, {}, 1);
const STARTER_PLUS_TABLE_SALT = computeIonTotals({ mgso4: 40 * EPSOM_ANHYDROUS_PER_CRYSTAL, nahco3: 20, nacl: 15 }, {}, 1);

describe('taste cup', () => {
  it('centres on an all-rounder that sits inside the Watermancer Guide ranges', () => {
    const a = TASTE_CUP_ALL_ROUNDER;
    expect(a.magnesium).toBeGreaterThanOrEqual(4.5);
    expect(a.calcium).toBeLessThanOrEqual(2.1);
    expect(a.sodium).toBeGreaterThanOrEqual(1.6);
    expect(a.sodium).toBeLessThanOrEqual(3.4);
    expect(a.potassium).toBeLessThanOrEqual(1.5);
    expect(a.bicarbonate).toBeGreaterThanOrEqual(11);
    expect(a.bicarbonate).toBeLessThanOrEqual(12.5);
    expect(a.sulfate).toBeLessThanOrEqual(7);
    expect(a.chloride + a.sulfate).toBeLessThan(20);
    const total = Object.values(a).reduce((sum, v) => sum + v, 0);
    expect(total).toBeGreaterThanOrEqual(TASTE_CUP_GUIDE_WINDOW.low);
    expect(total).toBeLessThanOrEqual(TASTE_CUP_GUIDE_WINDOW.high);
  });

  it('reads distilled water as hollow, with no notes', () => {
    const cup = readTasteCup({});
    expect(cup.word).toBe('Hollow');
    expect(cup.totalMgL).toBe(0);
    for (const note of [cup.sweetness, cup.juiciness, cup.acidity, cup.body, cup.dryness, cup.mud]) expect(note).toBeLessThan(0.01);
  });

  it('reads Daily driver as clear and juicy', () => {
    const cup = readTasteCup(DAILY_DRIVER);
    expect(cup.word).toBe('Clear, juicy');
    expect(cup.balance).toBeGreaterThan(0.9);
    expect(cup.mud).toBe(0);
    expect(cup.dryness).toBeLessThan(0.05);
  });

  it('reads Epsom and baking soda alone as dry, and table salt on top brings juiciness', () => {
    const starter = readTasteCup(STARTER);
    expect(starter.word).toBe('Dry');
    expect(starter.juiciness).toBe(0);

    const salted = readTasteCup(STARTER_PLUS_TABLE_SALT);
    expect(salted.juiciness).toBeGreaterThan(0.9);
    expect(salted.dryness).toBeLessThan(starter.dryness);
    expect(salted.sweetness).toBeGreaterThan(starter.sweetness);
    expect(salted.acidity).toBeGreaterThan(starter.acidity);
    expect(salted.word).toBe('Juicy');
  });

  it('turns muddy when there are far too many minerals, and sooner when unbalanced', () => {
    const triple = Object.fromEntries(Object.entries(DAILY_DRIVER).map(([id, v]) => [id, v * 3]));
    expect(readTasteCup(triple).mud).toBeLessThan(0.55);
    const quadruple = Object.fromEntries(Object.entries(DAILY_DRIVER).map(([id, v]) => [id, v * 4]));
    expect(readTasteCup(quadruple).word).toBe('Muddy');

    const lopsided = { magnesium: 20, sulfate: 80, bicarbonate: 20 };
    const balancedSameTotal = Object.fromEntries(Object.entries(DAILY_DRIVER).map(([id, v]) => [id, v * 120 / 40.19]));
    expect(readTasteCup(lopsided).muddyFrom).toBeLessThan(readTasteCup(balancedSameTotal).muddyFrom);
  });

  it('softens acidity as alkalinity rises', () => {
    const low = readTasteCup({ ...DAILY_DRIVER, bicarbonate: 8 });
    const high = readTasteCup({ ...DAILY_DRIVER, bicarbonate: 40 });
    expect(high.acidity).toBeLessThan(low.acidity * 0.5);
  });

  it('adds every ion to the total, matching the modeled TDS', () => {
    const ions = { ...DAILY_DRIVER, citrates: 3, carbonate: 1.5, phosphates: 0.5 };
    expect(readTasteCup(ions).totalMgL).toBeCloseTo(computeWatermancerMetricValues(ions).tds, 6);
    // Ions the all-rounder lacks count against balance.
    expect(readTasteCup(ions).balance).toBeLessThan(readTasteCup(DAILY_DRIVER).balance);
  });

  it('ignores negative and non-finite amounts', () => {
    const cup = readTasteCup({ ...DAILY_DRIVER, sodium: -5, calcium: Number.NaN });
    expect(Number.isFinite(cup.totalMgL)).toBe(true);
    expect(cup.totalMgL).toBeCloseTo(DAILY_DRIVER.magnesium + DAILY_DRIVER.potassium + DAILY_DRIVER.bicarbonate + DAILY_DRIVER.sulfate + DAILY_DRIVER.chloride, 6);
  });
});
