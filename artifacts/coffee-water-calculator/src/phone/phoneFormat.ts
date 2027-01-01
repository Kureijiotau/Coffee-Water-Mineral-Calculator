// Number formatting and stepper sizes for the phone studio. Display only: the recipe math stays in App.

const round = (value: number, decimals: number) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

/** A number with at most `maxDecimals` places and no trailing zeros ("12.5", "40", "0.25"). */
export function formatAmount(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = round(value, maxDecimals);
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** An ion reading in mg/L: one decimal, whole numbers from 1000 up. */
export function formatIon(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return value >= 1000 ? String(Math.round(value)) : value.toFixed(1);
}

/** What to put on the scale: milligrams below a gram, grams from there. */
export function formatWeigh(mg: number): { value: string; unit: 'mg' | 'g' } {
  if (!Number.isFinite(mg) || mg <= 0) return { value: '0', unit: 'mg' };
  if (mg < 10) return { value: mg.toFixed(2), unit: 'mg' };
  if (mg < 1000) return { value: mg.toFixed(1), unit: 'mg' };
  const grams = mg / 1000;
  return { value: grams.toFixed(grams < 10 ? 3 : 2), unit: 'g' };
}

/**
 * One tap up or down: to the next whole number above or below the value as it reads on screen (`decimals`
 * places), never below 0. 12.3 goes to 13 or 12; 12 goes to 13 or 11.
 */
export function stepWhole(value: number, direction: 1 | -1, decimals = 2): number {
  const current = Number.isFinite(value) && value > 0 ? round(value, decimals) : 0;
  return Math.max(0, direction === 1 ? Math.floor(current) + 1 : Math.ceil(current) - 1);
}

/** Decimals a salt's weight in mg shows with, like the scale reading: two below 10 mg, then one. */
export const saltMgDecimals = (mg: number) => (mg < 10 ? 2 : 1);

/** The next mineral-water volume (mL) one tap up or down: 1 mL at a time, kept between 0 and the batch. */
export function stepWaterMl(value: number, direction: 1 | -1, maxMl: number): number {
  const ceiling = Number.isFinite(maxMl) && maxMl > 0 ? maxMl : Infinity;
  return Math.min(ceiling, stepWhole(value, direction, 0));
}

/** The next batch size (in the shown unit) one tap up or down, never below a quarter. */
export function stepBatch(value: number, direction: 1 | -1): number {
  const step = 0.25;
  const current = Number.isFinite(value) && value > 0 ? value : step;
  const next = direction === 1
    ? Math.floor(round(current / step, 6)) * step + step
    : Math.ceil(round(current / step, 6)) * step - step;
  return Math.max(step, round(next, 3));
}

/** Parses what was typed into a number field; commas count as decimal points. Empty or invalid gives null. */
export function parseTyped(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : null;
}
