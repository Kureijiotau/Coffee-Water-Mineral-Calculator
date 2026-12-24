/**
 * Post-brew: brew with RO / distilled water, then add the recipe's minerals to the cup.
 * The brewed coffee takes the place of the recipe's purified water, so every other pour
 * (mineral waters, salts, a concentrate) scales by coffee ÷ purified water. The cup then
 * holds the recipe's proportions exactly, the added waters included.
 */
export function postBrewScale(cupG: number, purifiedWaterMl: number): number | null {
  return Number.isFinite(cupG) && cupG > 0 && Number.isFinite(purifiedWaterMl) && purifiedWaterMl > 0
    ? cupG / purifiedWaterMl
    : null;
}

export type CupDrops = {
  /** Drops the dose works out to, before rounding. */
  exact: number;
  /** Whole drops to add (at least one). */
  drops: number;
  /** How far the whole drops land from the dose, in percent (+ is stronger). */
  offPercent: number;
};

/** Whole drops for a dose in grams, and how far rounding moves the cup. */
export function cupDrops(grams: number, gramsPerDrop: number): CupDrops | null {
  if (!(grams > 0) || !(gramsPerDrop > 0)) return null;
  const exact = grams / gramsPerDrop;
  const drops = Math.max(1, Math.round(exact));
  return { exact, drops, offPercent: (drops / exact - 1) * 100 };
}

/** Rounding a drop count further than this from the dose suggests weighing instead. */
export const CUP_DROP_WEIGH_PERCENT = 10;

/** About what 250 g of water and 15 g of coffee leave in the cup. */
export const DEFAULT_POST_BREW_CUP_G = 220;

const CUP_STORAGE_KEY = 'watermancer.post-brew-cup-g.v1';
const MODE_STORAGE_KEY = 'watermancer.post-brew-mode.v1';

export function loadPostBrewCupG(): number {
  try {
    const value = Number(window.localStorage.getItem(CUP_STORAGE_KEY));
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_POST_BREW_CUP_G;
  } catch {
    return DEFAULT_POST_BREW_CUP_G;
  }
}

export function savePostBrewCupG(cupG: number): void {
  try {
    if (Number.isFinite(cupG) && cupG > 0) window.localStorage.setItem(CUP_STORAGE_KEY, String(cupG));
  } catch { /* storage unavailable */ }
}

export function loadPostBrewMode(): boolean {
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function savePostBrewMode(on: boolean): void {
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, on ? 'on' : 'off');
  } catch { /* storage unavailable */ }
}
