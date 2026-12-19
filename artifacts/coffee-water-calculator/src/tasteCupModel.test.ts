import { describe, expect, it } from 'vitest';
import { TASTE_CUP_ALL_ROUNDER, TASTE_CUP_GUIDE_WINDOW, readTasteCup } from './tasteCupModel';
import { computeIonTotals, type IonId } from './waterData';
import { computeWatermancerMetricValues } from './watermancerMetricValues';

// Daily driver's finished water (Evian plus its salts), as the Watermancer final mixture reports it.
const DAILY_DRIVER: Partial<Record<IonId, number>> = {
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
    expect(starter.juiciness).toBeLessThan(0.3);

    const salted = readTasteCup(STARTER_PLUS_TABLE_SALT);
    expect(salted.juiciness).toBeGreaterThan(starter.juiciness + 0.3);
    expect(salted.dryness).toBeLessThan(starter.dryness);
    expect(salted.sweetness).toBeGreaterThan(starter.sweetness);
    expect(salted.acidity).toBeGreaterThan(starter.acidity);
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

  it("stays within one grade step of the owner's grades of 20 test waters", () => {
    const gaps: string[] = [];
    let total = 0;
    for (const [name, ions, grades] of OWNER_GRADES) {
      const cup = readTasteCup(ions);
      const scores = [cup.sweetness, cup.juiciness, cup.acidity, cup.body, cup.dryness].map(v => Math.round(v * 10));
      scores.forEach((score, i) => {
        total += Math.abs(score - grades[i]);
        if (Math.abs(score - grades[i]) > 2) gaps.push(`${name}: ${'SJABD'[i]} ${score}, graded ${grades[i]}`);
      });
    }
    expect(gaps).toEqual([]);
    expect(total / (OWNER_GRADES.length * 5)).toBeLessThan(0.5);
  });

  it("moves the way the owner tasted when one salt is added to Daily driver", () => {
    const base = readTasteCup(DAILY_DRIVER);
    const plus = (extra: Record<string, number>) => readTasteCup(addIons(DAILY_DRIVER, computeIonTotals(extra, {}, 1)));
    const calciumChloride = plus({ cacl2: 5 * CACL2_PER_DIHYDRATE });
    expect(calciumChloride.sweetness).toBeGreaterThan(base.sweetness);
    expect(calciumChloride.acidity).toBeLessThan(base.acidity);
    expect(plus({ mgcl2: 5 * MGCL2_PER_HEXAHYDRATE }).acidity).toBeGreaterThan(base.acidity);
    const bicarbonate = plus({ khco3: 10 });
    expect(bicarbonate.acidity).toBeLessThan(base.acidity);
    expect(bicarbonate.sweetness).toBeLessThan(base.sweetness);
    expect(bicarbonate.juiciness).toBeLessThan(base.juiciness);
    expect(plus({ nacl: 5 }).sweetness).toBeLessThanOrEqual(base.sweetness);
  });
});

type Ions = Partial<Record<IonId, number>>;
const MGCL2_PER_HEXAHYDRATE = 95.205 / 203.3;
const CACL2_PER_DIHYDRATE = 110.978 / 147.01;
const GYPSUM_PER_DIHYDRATE = 136.138 / 172.17;
const addIons = (a: Ions, b: Ions): Ions => {
  const out: Ions = { ...a };
  for (const [id, value] of Object.entries(b) as [IonId, number][]) out[id] = (out[id] ?? 0) + value;
  return out;
};
const scaled = (a: Ions, factor: number): Ions =>
  Object.fromEntries(Object.entries(a).map(([id, value]) => [id, value * factor])) as Ions;
const salts = (anhydrousMgPerL: Record<string, number>): Ions => computeIonTotals(anhydrousMgPerL, {}, 1);

/**
 * The owner's grades (sweetness, juiciness, acidity, body, dryness, 0–10) from three rounds of calibration in
 * December 2026: they nudged the model's scores up or down by one step (2 points) or two (4 points). Salts
 * are anhydrous mg per litre; crystal forms are converted.
 */
const OWNER_GRADES: [string, Ions, [number, number, number, number, number]][] = [
  ['Daily driver', DAILY_DRIVER, [8, 10, 8, 5, 0]],
  ['Epsom + baking soda', STARTER, [1, 2, 6, 3, 8]],
  ['Epsom + baking soda + table salt', STARTER_PLUS_TABLE_SALT, [3, 6, 8, 7, 6]],
  ['Four salts', salts({ mgcl2: 25 * MGCL2_PER_HEXAHYDRATE, cacl2: 10 * CACL2_PER_DIHYDRATE, nacl: 5, khco3: 20 }), [6, 8, 8, 6, 0]],
  ['Calcium-forward', salts({ cacl2: 40 * CACL2_PER_DIHYDRATE, mgcl2: 15 * MGCL2_PER_HEXAHYDRATE, nahco3: 20 }), [6, 6, 3, 10, 0]],
  ['Sulfate-heavy', salts({ mgso4: 60 * EPSOM_ANHYDROUS_PER_CRYSTAL, caso4: 30 * GYPSUM_PER_DIHYDRATE, khco3: 15 }), [2, 2, 7, 5, 10]],
  ['Low buffer', salts({ mgcl2: 30 * MGCL2_PER_HEXAHYDRATE, mgso4: 15 * EPSOM_ANHYDROUS_PER_CRYSTAL, nahco3: 5 }), [1, 7, 7, 1, 4]],
  ['Daily driver x2', scaled(DAILY_DRIVER, 2), [4, 6, 2, 10, 0]],
  ['Daily driver + 10 mg CaCl2·2H2O', addIons(DAILY_DRIVER, salts({ cacl2: 10 * CACL2_PER_DIHYDRATE })), [9, 7, 6, 7, 0]],
  ['Daily driver + 15 mg MgCl2·6H2O', addIons(DAILY_DRIVER, salts({ mgcl2: 15 * MGCL2_PER_HEXAHYDRATE })), [5, 8, 10, 7, 0]],
  ['Half Daily driver', scaled(DAILY_DRIVER, 0.5), [1, 3, 4, 2, 1]],
  ['MgCl2 + KHCO3', salts({ mgcl2: 40 * MGCL2_PER_HEXAHYDRATE, khco3: 20 }), [3, 6, 10, 5, 0]],
  ['CaCl2 + KHCO3', salts({ cacl2: 30 * CACL2_PER_DIHYDRATE, khco3: 20 }), [7, 7, 2, 6, 0]],
  ['Sodium only', salts({ nacl: 25, nahco3: 20 }), [2, 3, 4, 6, 0]],
  ['Gypsum + baking soda', salts({ caso4: 40 * GYPSUM_PER_DIHYDRATE, nahco3: 25 }), [3, 0, 1, 5, 10]],
  ['Strong all-round', salts({ cacl2: 60 * CACL2_PER_DIHYDRATE, mgso4: 60 * EPSOM_ANHYDROUS_PER_CRYSTAL, nahco3: 50 }), [1, 2, 2, 10, 10]],
  ['Daily driver + 5 mg table salt', addIons(DAILY_DRIVER, salts({ nacl: 5 })), [7, 8, 9, 6, 0]],
  ['Daily driver + 10 mg MgCl2·6H2O', addIons(DAILY_DRIVER, salts({ mgcl2: 10 * MGCL2_PER_HEXAHYDRATE })), [6, 8, 9, 6, 0]],
  ['Daily driver + 5 mg CaCl2·2H2O', addIons(DAILY_DRIVER, salts({ cacl2: 5 * CACL2_PER_DIHYDRATE })), [9, 7, 8, 6, 0]],
  ['Daily driver + 10 mg KHCO3', addIons(DAILY_DRIVER, salts({ khco3: 10 })), [4, 5, 4, 7, 0]],
];
