import { describe, expect, it } from 'vitest';
import {
  buildApaxRecommendedDoseLine,
  buildDiyRecipeRecommendedDoseLine,
  calculateDiyRecipeMixerResult,
  calculateSingleSaltMixerResult,
  formatDropCountWithOptionalGrams,
  resolveBottleDropMassG,
} from './concentrateDoseModel';

describe('concentrateDoseModel', () => {
  it('shows grams only when a bottle drop count is above 50', () => {
    expect(formatDropCountWithOptionalGrams({ drops: 50, gramsPerDrop: 0.05 })).toBe('50 drops');
    expect(formatDropCountWithOptionalGrams({ drops: 51, gramsPerDrop: 0.05 })).toBe('51 drops (2.55 g)');
    expect(formatDropCountWithOptionalGrams({ drops: 200, gramsPerDrop: 0.05 })).toBe('200 drops (10.00 g)');
    expect(formatDropCountWithOptionalGrams({ drops: 52, gramsPerDrop: 0.05, exactGrams: 2.6136 })).toBe('52 drops (2.61 g)');
  });

  it('rounds dose grams in the 0.01 g steps of a kitchen scale', () => {
    expect(formatDropCountWithOptionalGrams({
      drops: 52,
      gramsPerDrop: 0.05,
      exactGrams: 2.64,
    })).toBe('52 drops (2.64 g)');
    expect(formatDropCountWithOptionalGrams({
      drops: 53,
      gramsPerDrop: 0.05,
      exactGrams: 2.66,
    })).toBe('53 drops (2.66 g)');
  });

  it('adds the grams to weigh when whole drops miss the dose by more than 10%', () => {
    // 0.12 g is 2.4 drops: 2 drops would be 17% short.
    expect(formatDropCountWithOptionalGrams({ drops: 2, gramsPerDrop: 0.05, exactGrams: 0.12 })).toBe('2 drops (0.12 g)');
    // 10.4 drops: 10 drops is 4% short, close enough.
    expect(formatDropCountWithOptionalGrams({ drops: 10, gramsPerDrop: 0.05, exactGrams: 0.52 })).toBe('10 drops');
    // Less than half a drop: weigh it.
    expect(formatDropCountWithOptionalGrams({ drops: 0, gramsPerDrop: 0.05, exactGrams: 0.015 })).toBe('weigh 0.015 g');
  });

  it('builds the DIY From a recipe recommended-dose line scaled to mixer water volume', () => {
    // Holy Water, GH + KH, 1:100, 300 mL, 20 drops/mL
    const line = buildDiyRecipeRecommendedDoseLine({
      brewVolumeMl: 300,
      bottles: [
        { id: 'hardness', name: 'Hardness', doseGPerLiter: 8.712, gramsPerDrop: 0.05 },
        { id: 'alkalinity', name: 'Alkalinity', doseGPerLiter: 1.288, gramsPerDrop: 0.05 },
      ],
    });
    expect(line).toBe('Hardness 52 drops (2.61 g), Alkalinity 8 drops');
  });

  it('builds the Apax 3 g/L recommended-dose line using bottle density or measured stock drop mass', () => {
    const estimated = buildApaxRecommendedDoseLine({
      bottleName: 'Tonik',
      brewVolumeMl: 1000,
      dropsPerMl: 20,
      densityGPerMl: 1.0192,
    });
    // 3 g / 1.0192 g/mL * 20 drops/mL = 58.87 -> 59 drops (3.0 g)
    expect(estimated).toBe('Tonik 59 drops (3.00 g)');

    const smallBrew = buildApaxRecommendedDoseLine({
      bottleName: 'Tonik',
      brewVolumeMl: 450,
      dropsPerMl: 20,
      densityGPerMl: 1.0192,
    });
    // 1.35 g / 1.0192 * 20 = 26.49 -> 26 drops (no grams because <= 50)
    expect(smallBrew).toBe('Tonik 26 drops');

    const measured = buildApaxRecommendedDoseLine({
      bottleName: 'Tonik',
      brewVolumeMl: 1000,
      dropsPerMl: 20,
      densityGPerMl: 1.0192,
      measuredGramsPerDrop: 0.05,
    });
    expect(measured).toBe('Tonik 60 drops (3.00 g)');
  });

  it('resolves finished-stock drop mass when valid and marks estimates otherwise', () => {
    expect(resolveBottleDropMassG({
      dropsPerMl: 20,
      densityGPerMl: 1.0192,
      measurement: { dropsInput: '100', weightInput: '5.1' },
    })).toEqual({
      gramsPerDrop: 0.051,
      measured: true,
    });

    expect(resolveBottleDropMassG({
      dropsPerMl: 20,
      densityGPerMl: 1,
      measurement: { dropsInput: '', weightInput: '' },
    })).toEqual({
      gramsPerDrop: 0.05,
      measured: false,
    });
  });

  it('computes finished-water GH, KH, TDS, and ions from DIY recipe mixer drops', () => {
    const result = calculateDiyRecipeMixerResult({
      brewVolumeMl: 1000,
      bottles: [
        {
          id: 'mgso4',
          totalStockMassG: 100,
          gramsPerDrop: 0.05,
          drops: 200, // 10 g of stock
          salts: [{ saltId: 'mgso4', formIdx: 1, physicalMassMg: 2464.7 }], // 10x of 246.47 mg/L Epsom -> 100 ppm GH
        },
      ],
    });
    // 10 g of stock joins 1 L of brewing water: 1.01 L in the cup.
    expect(result.ghPpmAsCaco3).toBeCloseTo(99.1, 1);
    expect(result.khPpmAsCaco3).toBe(0);
    expect(result.ions.magnesium).toBeCloseTo(24.3 / 1.01, 1);
    expect(result.ions.sulfate).toBeCloseTo(96.0 / 1.01, 0);
  });

  it('computes finished-water GH, KH, TDS, and ions from Single salt mixer drops', () => {
    const result = calculateSingleSaltMixerResult({
      brewVolumeMl: 1000,
      totalStockMassG: 100,
      gramsPerDrop: 0.05,
      drops: 10, // 0.5 g of stock
      saltId: 'mgso4',
      formIdx: 1,
      physicalMassMg: 4929.4, // 20x of 246.47 mg -> 0.5g/100g * 4929.4 = 24.647 mg Epsom -> 10 ppm GH
    });
    expect(result.ghPpmAsCaco3).toBeCloseTo(10, 1);
    expect(result.khPpmAsCaco3).toBe(0);
  });
});
