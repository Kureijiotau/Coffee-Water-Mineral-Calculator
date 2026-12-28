import { IONS, computeIonTotals, type IonId } from './waterData';
import type { ShelfBottle } from './bottleShelf';
import { CUP_DROP_WEIGH_PERCENT } from './postBrewCup';

/** A saved bottle that can stand in for the dry salts, and how much of it to add. */
export type SavedConcentrateDose = {
  bottleName: string;
  grams: number;
  /** Whole drops, or null when no whole count lands within CUP_DROP_WEIGH_PERCENT (weigh it instead). */
  drops: number | null;
  /** Drops the dose works out to, before rounding. */
  exactDrops: number;
  /** The bottle's saved drop weight, for doses other than this batch (such as one cup). */
  gramsPerDrop: number;
};

/** How far apart the bottle's ion amounts may be, as a share, and still count as the same salts. */
const MATCH_TOLERANCE = 0.005;
const ION_IDS = IONS.map(ion => ion.id);

/**
 * Finds a bottle in My bottles that holds the same salts, in the same proportions, as these salt
 * targets (mg/L of anhydrous salt), and how much of it doses `liters` of water.
 * The dose's own water joins the batch, so it is sized for the finished volume (water + dose):
 * c·g = T·(L + g/1000) → g = T·L / (c − T/1000), with c in mg of ion per g of bottle.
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
    const grams = needed.map(id => {
      const target = saltIons[id]!;
      const perGram = bottle.ionMgPerG[id]! - target / 1000;
      return perGram > 0 ? (target * liters) / perGram : Number.NaN;
    });
    if (grams.some(value => !(value > 0))) continue;
    const mean = grams.reduce((sum, value) => sum + value, 0) / grams.length;
    if (grams.some(value => Math.abs(value - mean) / mean > MATCH_TOLERANCE)) continue;
    const exactDrops = mean / bottle.gramsPerDrop;
    const wholeDrops = Math.round(exactDrops);
    const offPercent = wholeDrops > 0 ? Math.abs(wholeDrops / exactDrops - 1) * 100 : Number.POSITIVE_INFINITY;
    return {
      bottleName: bottle.name,
      grams: mean,
      drops: offPercent <= CUP_DROP_WEIGH_PERCENT ? wholeDrops : null,
      exactDrops,
      gramsPerDrop: bottle.gramsPerDrop,
    };
  }
  return undefined;
}

/** "1.00 g · 20 drops", or "0.130 g" to weigh when whole drops would miss by more than 10%. */
export function formatSavedConcentrateDose(dose: SavedConcentrateDose): string {
  return dose.drops === null
    ? `${dose.grams.toFixed(3)} g`
    : `${dose.grams.toFixed(2)} g · ${dose.drops} ${dose.drops === 1 ? 'drop' : 'drops'}`;
}
