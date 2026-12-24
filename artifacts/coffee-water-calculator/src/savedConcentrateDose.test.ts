import { describe, expect, it } from 'vitest';
import { ionMgPerGramFromSalts, type ShelfBottle } from './bottleShelf';
import { DAILY_DRIVER } from './signatureRecipes';
import { formatSavedConcentrateDose, savedConcentrateDose } from './savedConcentrateDose';

const targets = Object.fromEntries(Object.entries(DAILY_DRIVER.salts).map(([id, entry]) => [id, Number(entry.target)]));

function bottle(name: string, gramsBySalt: Record<string, number>, extra: Partial<ShelfBottle> = {}): ShelfBottle {
  const salts = Object.entries(gramsBySalt).map(([saltId, grams]) => ({
    saltId,
    formIdx: DAILY_DRIVER.salts[saltId]?.formIdx ?? 0,
    physicalMassMg: grams * 1000,
  }));
  return {
    id: name,
    name,
    origin: 'diy-recipe',
    saltIds: Object.keys(gramsBySalt),
    ionMgPerG: ionMgPerGramFromSalts(salts, 250),
    gramsPerDrop: 0.05,
    dropsMeasured: false,
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
    ...extra,
  };
}

// The master concentrate as written on the card: 250 g bottle, 1 g per litre.
const master = bottle('Daily driver · master concentrate', { mgso4: 2.75, mgcl2: 6, nacl: 1.25, kcl: 0.5 });

describe('savedConcentrateDose', () => {
  it('finds the saved master concentrate and doses 1 g per litre', () => {
    const dose = savedConcentrateDose(targets, 1, [master])!;
    expect(dose.bottleName).toBe('Daily driver · master concentrate');
    expect(dose.grams).toBeCloseTo(1, 2);
    expect(dose.drops).toBe(20);
    expect(formatSavedConcentrateDose(dose)).toBe('1.00 g · 20 drops');
    expect(dose.gramsPerDrop).toBe(master.gramsPerDrop);
  });

  it('scales with the batch', () => {
    expect(savedConcentrateDose(targets, 2.5, [master])!.grams).toBeCloseTo(2.5, 2);
  });

  it('skips bottles with other proportions, other salts or silica', () => {
    const moreSalt = bottle('Salty', { mgso4: 2.75, mgcl2: 6, nacl: 2.5, kcl: 0.5 });
    const withCalcium = bottle('With calcium', { mgso4: 2.75, mgcl2: 6, nacl: 1.25, kcl: 0.5, cacl2: 1 });
    const withSilica = { ...master, id: 'silica', name: 'With silica', silicaMgPerG: 2 };
    expect(savedConcentrateDose(targets, 1, [moreSalt, withCalcium, withSilica])).toBeUndefined();
    expect(savedConcentrateDose(targets, 1, [moreSalt, master])!.bottleName).toBe('Daily driver · master concentrate');
  });

  it('gives nothing without salts or water', () => {
    expect(savedConcentrateDose({}, 1, [master])).toBeUndefined();
    expect(savedConcentrateDose(targets, 0, [master])).toBeUndefined();
  });
});
