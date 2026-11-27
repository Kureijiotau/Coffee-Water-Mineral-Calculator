import { computeGH, computeIonTotals, computeKH, IONS, type IonId } from './waterData';
import { lotusMassStockPlan, LOTUS_DROPPER_DEFINITIONS } from './lotusConcentrate';

export type IonPpmProfile = Partial<Record<IonId, number>>;
export type IonMgProfile = Partial<Record<IonId, number>>;

export type FixedConcentrateMixBottle = {
  id: string;
  drops: number;
  ionsMgPerDrop: IonMgProfile;
  otherTdsMgPerDrop?: number;
};

export type FixedConcentrateMixResult = {
  valid: boolean;
  ions: Record<IonId, number>;
  ghPpmAsCaco3: number;
  khPpmAsCaco3: number;
  tdsPpm: number;
};

function emptyIonProfile(): Record<IonId, number> {
  return Object.fromEntries(IONS.map(ion => [ion.id, 0])) as Record<IonId, number>;
}

function validPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Model the prepared bottle from the existing finished-mass plan (mL ≈ g estimate). */
export function lotusFinishedStockIonPpm(
  dropper: typeof LOTUS_DROPPER_DEFINITIONS[number],
  bottleVolumeMl: number,
  actualStockPlan?: { valid: boolean; anhydrousEquivalentMassMg?: number; totalStockMassG?: number },
): Record<IonId, number> {
  const plan = actualStockPlan ?? lotusMassStockPlan(dropper, bottleVolumeMl);
  if (!plan.valid || !Number.isFinite(plan.anhydrousEquivalentMassMg)
    || !Number.isFinite(plan.totalStockMassG) || plan.totalStockMassG! <= 0) return emptyIonProfile();
  return computeIonTotals({
    [dropper.saltId]: plan.anhydrousEquivalentMassMg! / (plan.totalStockMassG! / 1000),
  }, {}, 1);
}

/** Convert stock ion ppm (mg/L) to ion mass per drop, assuming 1 mL ≈ 1 g. */
export function concentrateStockIonMgPerDrop(
  stockIonPpm: IonPpmProfile,
  dropsPerMl: number,
): Record<IonId, number> {
  const result = emptyIonProfile();
  if (!validPositive(dropsPerMl)) return result;

  for (const ion of IONS) {
    const stockValue = stockIonPpm[ion.id] ?? 0;
    if (Number.isFinite(stockValue) && stockValue > 0) {
      result[ion.id] = stockValue / (1000 * dropsPerMl);
    }
  }
  return result;
}

/** Combine manually measured bottle drops into a brewing-water ion profile. */
export function calculateConcentrateMix({
  waterVolumeMl,
  bottles,
}: {
  waterVolumeMl: number;
  bottles: FixedConcentrateMixBottle[];
}): FixedConcentrateMixResult {
  const ions = emptyIonProfile();
  if (!validPositive(waterVolumeMl)) {
    return { valid: false, ions, ghPpmAsCaco3: 0, khPpmAsCaco3: 0, tdsPpm: 0 };
  }

  const waterVolumeL = waterVolumeMl / 1000;
  let nonIonTdsMg = 0;
  for (const bottle of bottles) {
    if (!validPositive(bottle.drops)) continue;
    for (const ion of IONS) {
      const amount = bottle.ionsMgPerDrop[ion.id] ?? 0;
      if (Number.isFinite(amount) && amount > 0) {
        ions[ion.id] += amount * bottle.drops / waterVolumeL;
      }
    }
    const otherTds = bottle.otherTdsMgPerDrop ?? 0;
    if (Number.isFinite(otherTds) && otherTds > 0) {
      nonIonTdsMg += otherTds * bottle.drops;
    }
  }

  const ionTdsPpm = IONS.reduce((total, ion) => total + ions[ion.id], 0);
  return {
    valid: true,
    ions,
    ghPpmAsCaco3: computeGH(ions),
    khPpmAsCaco3: computeKH(ions),
    tdsPpm: ionTdsPpm + nonIonTdsMg / waterVolumeL,
  };
}
