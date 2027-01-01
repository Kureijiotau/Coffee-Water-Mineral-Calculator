import { describe, expect, it } from 'vitest';
import {
  ALL_LOTUS_ENABLED,
  NO_LOTUS_DROPS,
  bestLotusMatch,
  lotusBottleList,
  lotusHardnessPerDrop,
  lotusIons,
  lotusMatchScore,
  lotusOfficialDrops,
  lotusSaltTargets,
  rescaleLotusDrops,
  sanitizeLotusDrops,
} from './lotusDrops';
import { lotusPublishedDrops } from './lotusConcentrate';
import { LOTUS_RECIPES, lotusIonTargetsExact } from './lotusRecipes';
import { computeGH, computeIonTotals, computeKH } from './waterData';

describe('Lotus drops', () => {
  it('uses Lotus’s published strength: a Straight drop in 450 mL is 10 GH or 5 KH', () => {
    expect(lotusHardnessPerDrop('magnesium', 'straight', 0.45)).toBeCloseTo(10, 1);
    expect(lotusHardnessPerDrop('calcium', 'straight', 0.45)).toBeCloseTo(10, 1);
    expect(lotusHardnessPerDrop('potassium', 'straight', 0.45)).toBeCloseTo(5, 1);
    expect(lotusHardnessPerDrop('sodium', 'straight', 0.45)).toBeCloseTo(5, 1);
    // A Round drop is bigger: 0.56 Round drops do the work of one Straight drop.
    expect(lotusHardnessPerDrop('calcium', 'round', 0.45)).toBeCloseTo(10 / 0.56, 1);
    // Twice the water halves what a drop adds.
    expect(lotusHardnessPerDrop('calcium', 'straight', 0.9)).toBeCloseTo(5, 1);
  });

  it('gives the same ions as Lotus’s own recipe table', () => {
    const recipe = LOTUS_RECIPES.find(item => item.id === 'lotus-simple-and-sweet')!;
    const drops = lotusPublishedDrops(recipe, 'straight');
    const ions = lotusIons({
      magnesium: drops.magnesium,
      calcium: drops.calcium,
      potassium: drops.potassium,
      sodium: drops.sodium,
    }, 'straight', 0.45);
    const expected = lotusIonTargetsExact(recipe.publishedInputs);
    for (const id of ['magnesium', 'calcium', 'potassium', 'sodium', 'chloride', 'bicarbonate'] as const) {
      expect(ions[id]).toBeCloseTo(expected[id], 1);
    }
    expect(ions.sulfate).toBe(0);
  });

  it('turns drops into the salt targets the other tabs use', () => {
    const targets = lotusSaltTargets({ ...NO_LOTUS_DROPS, magnesium: 3, sodium: 2 }, 'straight', 0.45);
    expect(Object.keys(targets).sort()).toEqual(['mgcl2', 'nahco3']);
    const ions = computeIonTotals(targets, {}, 1);
    expect(computeGH(ions)).toBeCloseTo(30, 1);
    expect(computeKH(ions)).toBeCloseTo(10, 1);
  });

  it('matches every Lotus recipe exactly, with its published drops', () => {
    for (const recipe of LOTUS_RECIPES) {
      const target = lotusIonTargetsExact(recipe.publishedInputs);
      const match = bestLotusMatch(target, ALL_LOTUS_ENABLED, 'straight', 0.45);
      const published = lotusPublishedDrops(recipe, 'straight');
      const exact = ['magnesium', 'calcium', 'potassium', 'sodium'].every(id => {
        const raw = Number(recipe.publishedInputs[id as keyof typeof recipe.publishedInputs])
          * (id === 'potassium' || id === 'sodium' ? 2 : 1) / 10;
        return Number.isInteger(Math.round(raw * 1e6) / 1e6);
      });
      if (exact) {
        expect(match.score, recipe.name).toBeCloseTo(1, 3);
        expect(match.drops, recipe.name).toEqual({
          magnesium: published.magnesium,
          calcium: published.calcium,
          potassium: published.potassium,
          sodium: published.sodium,
        });
      } else {
        // Rao's inputs fall between whole drops; the match stays close.
        expect(match.score, recipe.name).toBeGreaterThan(0.9);
      }
    }
  });

  it('gives the drops Lotus’s own calculator gives: rounded to whole drops for the batch and tip', () => {
    const recipe = (id: string) => LOTUS_RECIPES.find(item => item.id === id)!.publishedInputs;
    // Ultra Light asks for 1.5 Magnesium drops in 450 mL; Lotus rounds it to 2.
    expect(lotusOfficialDrops(recipe('lotus-ultra-light'), 'straight', 0.45))
      .toEqual({ magnesium: 2, calcium: 2, potassium: 2, sodium: 0 });
    expect(lotusOfficialDrops(recipe('lotus-light-and-bright'), 'straight', 1))
      .toEqual({ magnesium: 0, calcium: 13, potassium: 11, sodium: 0 });
    expect(lotusOfficialDrops(recipe('lotus-light-and-bright'), 'round', 0.45))
      .toEqual({ magnesium: 0, calcium: 3, potassium: 3, sodium: 0 });
    expect(lotusOfficialDrops(recipe('lotus-god-shot'), 'straight', 0.9))
      .toEqual({ magnesium: 7, calcium: 4, potassium: 5, sodium: 4 });
  });

  it('matches every Lotus recipe 100% with Lotus’s own drops, at any batch and tip', () => {
    for (const recipe of LOTUS_RECIPES) {
      for (const liters of [0.45, 0.9, 1, 2.5]) {
        for (const tip of ['straight', 'round'] as const) {
          const official = lotusOfficialDrops(recipe.publishedInputs, tip, liters);
          const match = bestLotusMatch(lotusIons(official, tip, liters), ALL_LOTUS_ENABLED, tip, liters);
          expect(match.drops, `${recipe.name} ${liters} L ${tip}`).toEqual(official);
          expect(match.score).toBeCloseTo(1, 9);
        }
      }
    }
  });

  it('scales the drops with the batch and the tip', () => {
    const recipe = LOTUS_RECIPES.find(item => item.id === 'lotus-light-and-bright')!;
    const target = lotusIonTargetsExact(recipe.publishedInputs);
    expect(bestLotusMatch(target, ALL_LOTUS_ENABLED, 'straight', 0.9).drops)
      .toEqual({ magnesium: 0, calcium: 12, potassium: 10, sodium: 0 });
    expect(bestLotusMatch(target, ALL_LOTUS_ENABLED, 'round', 0.45).drops)
      .toEqual({ magnesium: 0, calcium: 3, potassium: 3, sodium: 0 });
    expect(rescaleLotusDrops({ magnesium: 0, calcium: 6, potassium: 5, sodium: 0 }, 2))
      .toEqual({ magnesium: 0, calcium: 12, potassium: 10, sodium: 0 });
  });

  it('only uses enabled bottles, letting another bottle carry the buffer', () => {
    const target = lotusIonTargetsExact({ magnesium: 0, calcium: 60, potassium: 25, sodium: 0 });
    const match = bestLotusMatch(
      target,
      { magnesium: true, calcium: true, potassium: false, sodium: true },
      'straight',
      0.45,
    );
    expect(match.drops.potassium).toBe(0);
    expect(match.drops.calcium).toBe(6);
    // Sodium stands in for potassium to keep the KH.
    expect(match.drops.sodium).toBe(5);
    expect(match.score).toBeLessThan(1);
  });

  it('scores missing and extra minerals, by charge', () => {
    const target = { magnesium: 10, sulfate: 39.5 };
    expect(lotusMatchScore(target, target)).toBeCloseTo(1, 6);
    expect(lotusMatchScore({}, target)).toBe(0);
    // Lotus has no sulfate: matching the magnesium brings chloride instead.
    const match = bestLotusMatch(target, ALL_LOTUS_ENABLED, 'straight', 1);
    expect(match.drops.magnesium).toBeGreaterThan(0);
    const ions = lotusIons(match.drops, 'straight', 1);
    expect(ions.magnesium).toBeCloseTo(10, 0);
    expect(match.score).toBeGreaterThan(0.3);
    expect(match.score).toBeLessThan(0.4);
  });

  it('names the bottles a recipe uses', () => {
    expect(lotusBottleList({ magnesium: 2, calcium: 0, potassium: 1, sodium: 3 }))
      .toBe('Magnesium, Potassium and Sodium');
    expect(lotusBottleList({ ...NO_LOTUS_DROPS, calcium: 4 })).toBe('Calcium');
    expect(lotusBottleList(NO_LOTUS_DROPS)).toBe('');
  });

  it('cleans stored drops', () => {
    expect(sanitizeLotusDrops({ magnesium: '3', calcium: -2, potassium: 2.6, sodium: 'x' }))
      .toEqual({ magnesium: 3, calcium: 0, potassium: 3, sodium: 0 });
  });
});
