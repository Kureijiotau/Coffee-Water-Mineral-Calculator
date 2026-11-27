import { describe, expect, it } from 'vitest';
import { APAX_CONCENTRATE_DENSITY_G_PER_ML, APAX_LAB_RECIPES } from './apaxLabConcentrates';
import { buildCalciteWarning, computeCalciteSaturation, findMaxChalkFreeCalciumSaltMg } from './calciteSaturation';
import { recipeStockSaltMasses } from './concentrateMass';

describe('computeCalciteSaturation', () => {
  it('matches Apax Tonik neat bottle target (pH 7.40 ±0.1, SI +1.9 ±0.2)', () => {
    const tonik = APAX_LAB_RECIPES.find(r => r.id === 'apax-lab-tonik')!;
    const salts = tonik.ingredients
      .filter((i): i is Extract<typeof i, { kind: 'salt' }> => i.kind === 'salt')
      .map(i => ({ saltId: i.saltId, formIdx: i.formIdx, physicalMassMg: i.bottleMgPer100Ml }));
    const totalSaltG = salts.reduce((sum, s) => sum + s.physicalMassMg / 1000, 0);
    const addedWaterMassG = 100 * APAX_CONCENTRATE_DENSITY_G_PER_ML[tonik.id] - totalSaltG;

    const result = computeCalciteSaturation({ salts, addedWaterMassG });
    expect(result.applicable).toBe(true);
    expect(result.chalkCanForm).toBe(true);
    expect(result.pH).toBeGreaterThanOrEqual(7.3);
    expect(result.pH).toBeLessThanOrEqual(7.5);
    expect(result.si).toBeGreaterThanOrEqual(1.7);
    expect(result.si).toBeLessThanOrEqual(2.1);
  });

  it('matches 0.01 g NaHCO3 per 100 g water chalk-free CaCl2.2H2O target (~8.4 mg ±25%)', () => {
    const limit = findMaxChalkFreeCalciumSaltMg({
      salts: [
        { saltId: 'nahco3', formIdx: 0, physicalMassMg: 10 },
        { saltId: 'cacl2', formIdx: 1, physicalMassMg: 50 },
      ],
      addedWaterMassG: 100,
    });
    expect(limit).not.toBeNull();
    expect(limit!.maxCalciumSaltMg).toBeGreaterThanOrEqual(8.4 * 0.75);
    expect(limit!.maxCalciumSaltMg).toBeLessThanOrEqual(8.4 * 1.25);
  });

  it('matches 0.1 g NaHCO3 per 100 g water chalk-free CaCl2.2H2O target (~1.2 mg ±25%)', () => {
    const limit = findMaxChalkFreeCalciumSaltMg({
      salts: [
        { saltId: 'nahco3', formIdx: 0, physicalMassMg: 100 },
        { saltId: 'cacl2', formIdx: 1, physicalMassMg: 50 },
      ],
      addedWaterMassG: 100,
    });
    expect(limit).not.toBeNull();
    expect(limit!.maxCalciumSaltMg).toBeGreaterThanOrEqual(1.2 * 0.75);
    expect(limit!.maxCalciumSaltMg).toBeLessThanOrEqual(1.2 * 1.25);
  });

  it('matches Kimoi Water All-in-one chalk onset (~1:7.1 ±15%, safe cap ~1:6)', () => {
    const saltTargets = { mgcl2: 9.5, mgso4: 6, cacl2: 11.1, nacl: 10, nahco3: 16.8 };
    const forms = { mgcl2: 1, mgso4: 1, cacl2: 1, nacl: 0, nahco3: 0 };
    const totalStockMassG = 100;
    const siAtParts = (parts: number) => {
      const strength = totalStockMassG * parts / 1000;
      const salts = recipeStockSaltMasses(saltTargets, forms, strength).map(s => ({
        saltId: s.saltId,
        formIdx: forms[s.saltId as keyof typeof forms] ?? 0,
        physicalMassMg: s.physicalMassMg,
      }));
      const totalSaltG = salts.reduce((sum, s) => sum + s.physicalMassMg / 1000, 0);
      return computeCalciteSaturation({ salts, addedWaterMassG: totalStockMassG - totalSaltG }).si;
    };
    let low = 0.1;
    let high = 50;
    for (let i = 0; i < 40; i += 1) {
      const mid = 0.5 * (low + high);
      if (siAtParts(mid) <= 0) low = mid;
      else high = mid;
    }
    const onset = 0.5 * (low + high);
    expect(onset).toBeGreaterThanOrEqual(7.1 * 0.85);
    expect(onset).toBeLessThanOrEqual(7.1 * 1.15);
    expect(Math.floor(onset * 0.85)).toBeGreaterThanOrEqual(5);
    expect(Math.floor(onset * 0.85)).toBeLessThanOrEqual(7);
  });

  it('matches 10.40 g CaCl2.2H2O + 7.85 g NaHCO3 in a 100 g bottle (SI about +4)', () => {
    const result = computeCalciteSaturation({
      salts: [
        { saltId: 'cacl2', formIdx: 1, physicalMassMg: 10400 },
        { saltId: 'nahco3', formIdx: 0, physicalMassMg: 7850 },
      ],
      addedWaterMassG: 100 - 10.4 - 7.85,
    });
    expect(result.applicable).toBe(true);
    expect(result.chalkCanForm).toBe(true);
    expect(result.si).toBeGreaterThan(3.5);
    expect(result.si).toBeLessThan(4.5);
  });

  it('builds the shared DIY and Apax warning details from the bottle water mass', () => {
    const salts = [
      { saltId: 'cacl2', formIdx: 1, physicalMassMg: 768.3 },
      { saltId: 'nahco3', formIdx: 0, physicalMassMg: 200 },
      { saltId: 'khco3', formIdx: 0, physicalMassMg: 110 },
    ];
    const warning = buildCalciteWarning({
      salts,
      addedWaterMassG: 96.9,
      mode: 'apax',
    });
    expect(warning).not.toBeNull();
    expect(warning?.body).toMatch(/^Chalk can form in this bottle\./);
    expect(warning?.detail).toContain('These copies are expected to settle some chalk.');
    expect(warning?.detail).toContain('only about');
    expect(warning?.detail).toContain('g of water');
    expect(warning?.detail).not.toContain('Chalk-free up to');
    const diyWarning = buildCalciteWarning({
      salts,
      addedWaterMassG: 96.9,
      mode: 'diy',
      chalkFreeUpToParts: 7.1,
    });
    expect(diyWarning?.detail).toContain('Chalk-free up to about 1 part to 7.1.');
    expect(diyWarning?.detail).toContain('Use separate calcium and bicarbonate bottles');
  });
});
