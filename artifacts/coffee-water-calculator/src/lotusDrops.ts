// The Lotus drops calculator: whole drops of the four official Lotus bottles, using Lotus's own
// published dropper math (see docs/decisions/lotus-drops-calculator.md).
import {
  ACTIVE_ION_IDS,
  SALTS,
  computeGH,
  computeIonMeqPerL,
  computeIonTotals,
  computeKH,
  type IonId,
} from './waterData';
import {
  LOTUS_BREW_VOLUME_ML,
  LOTUS_DROPPER_DEFINITIONS,
  lotusStyleFactor,
  type LotusDropperStyle,
} from './lotusConcentrate';
import { lotusIonTargetsExact, type LotusIonInput } from './lotusRecipes';

export type LotusBottleId = 'magnesium' | 'calcium' | 'potassium' | 'sodium';
export type LotusDrops = Record<LotusBottleId, number>;
export type LotusEnabled = Record<LotusBottleId, boolean>;

export type LotusBottle = {
  id: LotusBottleId;
  label: string;
  saltId: string;
  ionId: IonId;
  /** What one drop mostly adds: hardness (GH) or buffer (KH). */
  adds: 'gh' | 'kh';
};

/** The four official bottles, in Lotus's order. The optional Epsom bottle is not a Lotus product. */
export const LOTUS_BOTTLES: LotusBottle[] = LOTUS_DROPPER_DEFINITIONS
  .filter(dropper => !dropper.isBonus)
  .map(dropper => ({
    id: dropper.id as LotusBottleId,
    label: dropper.label,
    saltId: dropper.saltId,
    ionId: dropper.ionId,
    adds: dropper.id === 'potassium' || dropper.id === 'sodium' ? 'kh' : 'gh',
  }));

export const LOTUS_BOTTLE_IDS: LotusBottleId[] = LOTUS_BOTTLES.map(bottle => bottle.id);
export const NO_LOTUS_DROPS: LotusDrops = { magnesium: 0, calcium: 0, potassium: 0, sodium: 0 };
export const ALL_LOTUS_ENABLED: LotusEnabled = { magnesium: true, calcium: true, potassium: true, sodium: true };
export const LOTUS_MAX_DROPS = 999;

// Lotus's recipe math: a recipe "input" of 1 is input × (2 for K and Na) × 450 / 4500 Straight drops
// in 450 mL, and gives lotusIonTargetsExact({[bottle]: 1}) in mg/L.
function straightDropsPerInput(id: LotusBottleId): number {
  return (id === 'potassium' || id === 'sodium' ? 2 : 1) * (LOTUS_BREW_VOLUME_ML / 4500);
}

/** mg of the bottle's cation that one drop carries (a Round drop is bigger than a Straight one). */
export function lotusCationMgPerDrop(id: LotusBottleId, tip: LotusDropperStyle): number {
  const input: LotusIonInput = { magnesium: 0, calcium: 0, potassium: 0, sodium: 0, [id]: 1 };
  const mgPerL = lotusIonTargetsExact(input)[id];
  return mgPerL * (LOTUS_BREW_VOLUME_ML / 1000) / straightDropsPerInput(id) / lotusStyleFactor(tip);
}

function cationFraction(bottle: LotusBottle): number {
  const salt = SALTS.find(item => item.id === bottle.saltId);
  return salt?.ions.find(contribution => contribution.ionId === bottle.ionId)?.fraction ?? 0;
}

const safeLiters = (liters: number) => (Number.isFinite(liters) && liters > 0 ? liters : 1);
const wholeDrops = (value: number) => (
  Number.isFinite(value) ? Math.min(LOTUS_MAX_DROPS, Math.max(0, Math.round(value))) : 0
);

/**
 * The drops Lotus's own recipe calculator gives (lotuscoffeeproducts.com/pages/product-instructions):
 * ppm × mL ÷ 4500, doubled for Potassium and Sodium, × 0.56 for a Round tip, each rounded to a whole drop.
 * For Lotus's own recipes these drops are the recipe at that batch and tip.
 */
export function lotusOfficialDrops(input: LotusIonInput, tip: LotusDropperStyle, liters: number): LotusDrops {
  const ml = Math.round(safeLiters(liters) * 1000 * 1e6) / 1e6;
  const conversion = ml / 4500;
  const style = lotusStyleFactor(tip);
  return Object.fromEntries(LOTUS_BOTTLE_IDS.map(id => {
    const ppm = Number(input[id]) || 0;
    const multiplier = id === 'potassium' || id === 'sodium' ? 2 : 1;
    return [id, wholeDrops(multiplier * ppm * conversion * style)];
  })) as LotusDrops;
}

/** The drops as salt targets (mg/L of anhydrous salt), the unit every other tab uses. */
export function lotusSaltTargets(
  drops: LotusDrops,
  tip: LotusDropperStyle,
  liters: number,
): Record<string, number> {
  const targets: Record<string, number> = {};
  for (const bottle of LOTUS_BOTTLES) {
    const count = wholeDrops(drops[bottle.id]);
    const fraction = cationFraction(bottle);
    if (count <= 0 || fraction <= 0) continue;
    const cationMgPerL = count * lotusCationMgPerDrop(bottle.id, tip) / safeLiters(liters);
    targets[bottle.saltId] = cationMgPerL / fraction;
  }
  return targets;
}

export function lotusIons(drops: LotusDrops, tip: LotusDropperStyle, liters: number): Record<IonId, number> {
  return computeIonTotals(lotusSaltTargets(drops, tip, liters), {}, 1);
}

/** GH or KH (ppm as CaCO₃) that one drop adds to the batch. */
export function lotusHardnessPerDrop(id: LotusBottleId, tip: LotusDropperStyle, liters: number): number {
  const ions = lotusIons({ ...NO_LOTUS_DROPS, [id]: 1 }, tip, liters);
  return id === 'potassium' || id === 'sodium' ? computeKH(ions) : computeGH(ions);
}

// Carbonate and bicarbonate both carry KH; score them as one.
function scoredMeq(ions: Partial<Record<IonId, number>>): Map<string, number> {
  const meq = new Map<string, number>();
  const ids = new Set<IonId>([...ACTIVE_ION_IDS, 'carbonate', ...(Object.keys(ions) as IonId[])]);
  for (const id of ids) {
    const value = computeIonMeqPerL(id, Number(ions[id] ?? 0));
    if (value <= 0) continue;
    const key = id === 'carbonate' ? 'bicarbonate' : id;
    meq.set(key, (meq.get(key) ?? 0) + value);
  }
  return meq;
}

/**
 * How much of a recipe the water matches, 0 to 1. Each mineral counts by its charge (meq/L), and
 * the score is the overlap of the two waters over their union, so both missing and extra minerals
 * lower it. Equal waters score 1.
 */
export function lotusMatchScore(
  actual: Partial<Record<IonId, number>>,
  target: Partial<Record<IonId, number>>,
): number {
  const a = scoredMeq(actual);
  const t = scoredMeq(target);
  let overlap = 0;
  let union = 0;
  for (const key of new Set([...a.keys(), ...t.keys()])) {
    const x = a.get(key) ?? 0;
    const y = t.get(key) ?? 0;
    overlap += Math.min(x, y);
    union += Math.max(x, y);
  }
  return union > 0 ? overlap / union : 0;
}

export function hasLotusTarget(target: Partial<Record<IonId, number>>): boolean {
  return scoredMeq(target).size > 0;
}

export type LotusMatch = {
  drops: LotusDrops;
  score: number;
};

function totalDrops(drops: LotusDrops): number {
  return LOTUS_BOTTLE_IDS.reduce((sum, id) => sum + drops[id], 0);
}

/**
 * The whole drops of the enabled bottles that best match a recipe: the highest score, then the
 * closest GH and KH, then the fewest drops. A pattern search from each bottle's own cation share,
 * with single and paired moves, so one bottle can stand in for a missing one.
 */
export function bestLotusMatch(
  target: Partial<Record<IonId, number>>,
  enabled: LotusEnabled,
  tip: LotusDropperStyle,
  liters: number,
): LotusMatch {
  const ids = LOTUS_BOTTLE_IDS.filter(id => enabled[id]);
  const targetGh = computeGH({
    magnesium: Number(target.magnesium ?? 0),
    calcium: Number(target.calcium ?? 0),
  } as Record<IonId, number>);
  const targetKh = computeKH(target);
  const evaluate = (drops: LotusDrops) => {
    const ions = lotusIons(drops, tip, liters);
    return {
      score: lotusMatchScore(ions, target),
      hardnessGap: Math.abs(computeGH(ions) - targetGh) + Math.abs(computeKH(ions) - targetKh),
      drops: totalDrops(drops),
    };
  };
  type Rated = ReturnType<typeof evaluate>;
  const better = (a: Rated, b: Rated) => {
    if (Math.abs(a.score - b.score) > 1e-9) return a.score > b.score;
    if (Math.abs(a.hardnessGap - b.hardnessGap) > 1e-6) return a.hardnessGap < b.hardnessGap;
    return a.drops < b.drops;
  };

  const seed: LotusDrops = { ...NO_LOTUS_DROPS };
  for (const bottle of LOTUS_BOTTLES) {
    if (!enabled[bottle.id]) continue;
    const perDrop = lotusCationMgPerDrop(bottle.id, tip);
    seed[bottle.id] = wholeDrops(Number(target[bottle.ionId] ?? 0) * safeLiters(liters) / perDrop);
  }

  const biggest = Math.max(1, ...ids.map(id => seed[id]));
  const search = (start: LotusDrops) => {
    let best = { ...start };
    let rated = evaluate(best);
    for (let step = 2 ** Math.ceil(Math.log2(biggest)); step >= 1; step = Math.floor(step / 2)) {
      for (let guard = 0; guard < 400; guard += 1) {
        let improved: { drops: LotusDrops; rated: Rated } | null = null;
        const consider = (drops: LotusDrops) => {
          const next = evaluate(drops);
          if (better(next, improved?.rated ?? rated)) improved = { drops, rated: next };
        };
        for (const id of ids) {
          for (const direction of [1, -1]) {
            const value = best[id] + direction * step;
            if (value >= 0 && value <= LOTUS_MAX_DROPS) consider({ ...best, [id]: value });
          }
        }
        for (const up of ids) {
          for (const down of ids) {
            if (up === down || best[down] < step || best[up] + step > LOTUS_MAX_DROPS) continue;
            consider({ ...best, [up]: best[up] + step, [down]: best[down] - step });
          }
        }
        if (!improved) break;
        const found = improved as { drops: LotusDrops; rated: Rated };
        best = found.drops;
        rated = found.rated;
      }
    }
    return { drops: best, rated };
  };

  const fromSeed = search(seed);
  const fromEmpty = search({ ...NO_LOTUS_DROPS });
  const winner = better(fromEmpty.rated, fromSeed.rated) ? fromEmpty : fromSeed;
  return { drops: winner.drops, score: winner.rated.score };
}

export function sameLotusDrops(a: LotusDrops, b: LotusDrops): boolean {
  return LOTUS_BOTTLE_IDS.every(id => a[id] === b[id]);
}

/** "Magnesium, Calcium and Sodium". */
export function lotusBottleList(drops: LotusDrops): string {
  const names = LOTUS_BOTTLES.filter(bottle => drops[bottle.id] > 0).map(bottle => bottle.label);
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Drops for the same water in another batch or with the other tip. */
export function rescaleLotusDrops(drops: LotusDrops, factor: number): LotusDrops {
  return Object.fromEntries(
    LOTUS_BOTTLE_IDS.map(id => [id, wholeDrops(drops[id] * factor)]),
  ) as LotusDrops;
}

export function sanitizeLotusDrops(value: unknown): LotusDrops {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(
    LOTUS_BOTTLE_IDS.map(id => [id, wholeDrops(Number(record[id] ?? 0))]),
  ) as LotusDrops;
}

export function sanitizeLotusEnabled(value: unknown): LotusEnabled {
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return Object.fromEntries(
    LOTUS_BOTTLE_IDS.map(id => [id, record[id] !== false]),
  ) as LotusEnabled;
}
