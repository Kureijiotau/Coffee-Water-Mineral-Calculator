import { IONS, computeIonTotals, type IonId } from './waterData';
import type { ShelfBottle } from './bottleShelf';

/** A saved bottle that can stand in for the dry salts, and how much of it to add. */
export type SavedConcentrateDose = {
  bottleName: string;
  grams: number;
  drops: number;
  /** The bottle's saved drop weight, for doses other than this batch (such as one cup). */
  gramsPerDrop: number;
};

/** How far apart the bottle's ion amounts may be, as a share, and still count as the same salts. */
const MATCH_TOLERANCE = 0.03;
const ION_IDS = IONS.map(ion => ion.id);

/**
 * Finds a bottle in My bottles that holds the same salts, in the same proportions, as these salt
 * targets (mg/L of anhydrous salt), and how much of it doses `liters` of finished water.
 * A bottle that holds anything else (another ion, or silica) is not a match.
 */
export function savedConcentrateDose(
  saltTargets: Record<string, number>,
  liters: number,
  bottles: ShelfBottle[],
): SavedConcentrateDose | undefined {
  if (!(liters > 0)) return undefined;
  const saltIons = computeIonTotals(saltTargets, {}, 1) as Partial<Record<IonId, number>>;
  const needed = ION_IDS.filter(id => (saltIons[id] ?? 0) > 1e-6);
  if (needed.length === 0) return undefined;
  for (const bottle of bottles) {
    if ((bottle.silicaMgPerG ?? 0) > 0 || !(bottle.gramsPerDrop > 0)) continue;
    const held = ION_IDS.filter(id => (bottle.ionMgPerG[id] ?? 0) > 1e-9);
    if (held.length !== needed.length || held.some(id => !needed.includes(id))) continue;
    const grams = needed.map(id => (saltIons[id]! * liters) / bottle.ionMgPerG[id]!);
    const mean = grams.reduce((sum, value) => sum + value, 0) / grams.length;
    if (!(mean > 0) || grams.some(value => Math.abs(value - mean) / mean > MATCH_TOLERANCE)) continue;
    return { bottleName: bottle.name, grams: mean, drops: Math.max(1, Math.round(mean / bottle.gramsPerDrop)), gramsPerDrop: bottle.gramsPerDrop };
  }
  return undefined;
}

/** "1.00 g · 20 drops" */
export function formatSavedConcentrateDose(dose: SavedConcentrateDose): string {
  return `${dose.grams.toFixed(2)} g · ${dose.drops} ${dose.drops === 1 ? 'drop' : 'drops'}`;
}
