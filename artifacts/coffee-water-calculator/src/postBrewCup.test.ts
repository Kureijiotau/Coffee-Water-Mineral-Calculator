import { describe, expect, it } from 'vitest';
import { cupDrops, postBrewScale } from './postBrewCup';
import { DAILY_DRIVER } from './signatureRecipes';

describe('post-brew cup', () => {
  it('scales Daily driver to a 250 g cup with the coffee in place of the purified water', () => {
    const evianMl = Number(DAILY_DRIVER.sourceWaters!.mineralWaters[0].volumeMl);
    const scale = postBrewScale(250, 1000 - evianMl)!;
    // 34 g Evian and 1 g master concentrate per litre, the rest distilled (966 mL).
    expect(evianMl * scale).toBeCloseTo(8.80, 2);
    expect(1 * scale).toBeCloseTo(0.2588, 4);
    // The cup holds Evian and concentrate in the recipe's own ratio to the water.
    expect((evianMl * scale) / (250 + evianMl * scale)).toBeCloseTo(evianMl / 1000, 6);
    const drops = cupDrops(1 * scale, 1 / 11)!;
    expect(drops.exact).toBeCloseTo(2.847, 3);
    expect(drops.drops).toBe(3);
    expect(drops.offPercent).toBeCloseTo(5.4, 1);
  });

  it('reports how far whole drops land from a small dose', () => {
    const drops = cupDrops(0.228, 1 / 11)!;
    expect(drops.drops).toBe(3);
    expect(drops.offPercent).toBeGreaterThan(10);
    expect(cupDrops(0.01, 0.09)!.drops).toBe(1);
  });

  it('needs a cup and some purified water to replace', () => {
    expect(postBrewScale(0, 966)).toBeNull();
    expect(postBrewScale(220, 0)).toBeNull();
    expect(cupDrops(0.2, 0)).toBeNull();
  });
});
