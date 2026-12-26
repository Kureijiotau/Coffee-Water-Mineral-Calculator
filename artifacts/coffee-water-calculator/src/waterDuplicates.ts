/**
 * Catches a water that is already there: the same name, or the same minerals under
 * another name. The API keeps a copy of this check for community shares in
 * artifacts/api-server/src/lib/waterDuplicates.ts; waterDuplicates.test.ts checks both agree.
 */

/** Ions may differ by up to this many ppm and still count as the same water... */
export const DUPLICATE_ION_PPM = 1.5;
/** ...or by this share of the larger value, so hard waters get a few ppm of slack. */
export const DUPLICATE_ION_SHARE = 0.03;
/** Both waters must list at least this many of the same ions to be called identical. */
const MIN_SHARED_IONS = 3;

export type DuplicateReason = 'name' | 'composition';
export type WaterLike = { name: string; ions: Record<string, number | string | undefined> };
export type WaterDuplicate<T> = { water: T; reason: DuplicateReason };

/** Lower case, no accents or punctuation, single spaces; drops a trailing source tag such as "— madensulari.com". */
export function normalizeWaterName(name: string): string {
  return name
    .replace(/\s+[—–-]\s+[a-z0-9-]+(?:\.[a-z0-9-]+)+\s*$/i, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function ppm(value: number | string | undefined): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** True when every ion matches within the slack above (a missing ion counts as 0). */
export function sameComposition(a: WaterLike['ions'], b: WaterLike['ions']): boolean {
  let shared = 0;
  for (const ion of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = ppm(a[ion]);
    const right = ppm(b[ion]);
    if (Math.abs(left - right) > Math.max(DUPLICATE_ION_PPM, DUPLICATE_ION_SHARE * Math.max(left, right))) return false;
    if (left > 0 && right > 0) shared += 1;
  }
  return shared >= MIN_SHARED_IONS;
}

/** The first water in the pool with the same name, else the first with the same minerals. */
export function findDuplicateWater<T extends WaterLike>(candidate: WaterLike, pool: readonly T[]): WaterDuplicate<T> | null {
  const name = normalizeWaterName(candidate.name);
  if (name) {
    const byName = pool.find(water => normalizeWaterName(water.name) === name);
    if (byName) return { water: byName, reason: 'name' };
  }
  const byMinerals = pool.find(water => sameComposition(candidate.ions, water.ions));
  return byMinerals ? { water: byMinerals, reason: 'composition' } : null;
}

/** Every pair of duplicates inside one list, for checking a catalog. */
export function findDuplicatePairs<T extends WaterLike>(waters: readonly T[]): Array<[T, T, DuplicateReason]> {
  const pairs: Array<[T, T, DuplicateReason]> = [];
  waters.forEach((water, index) => {
    const earlier = findDuplicateWater(water, waters.slice(0, index));
    if (earlier) pairs.push([earlier.water, water, earlier.reason]);
  });
  return pairs;
}
