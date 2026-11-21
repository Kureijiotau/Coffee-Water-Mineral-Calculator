export const MIN_CONCENTRATE_BOTTLE_VOLUME_ML = 10;
export const MAX_CONCENTRATE_BOTTLE_VOLUME_ML = 500;
export const DEFAULT_CUSTOM_BOTTLE_VOLUME_ML = 150;

export function isValidConcentrateBottleVolumeMl(value: unknown): value is number {
  return typeof value === 'number'
    && Number.isInteger(value)
    && value >= MIN_CONCENTRATE_BOTTLE_VOLUME_ML
    && value <= MAX_CONCENTRATE_BOTTLE_VOLUME_ML;
}

export function parseCustomBottleVolumeMl(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const volumeMl = Number(trimmed);
  return isValidConcentrateBottleVolumeMl(volumeMl) ? volumeMl : null;
}

export function normalizeConcentrateBottleVolumeMl(value: unknown, fallback: number): number {
  return isValidConcentrateBottleVolumeMl(value) ? value : fallback;
}
