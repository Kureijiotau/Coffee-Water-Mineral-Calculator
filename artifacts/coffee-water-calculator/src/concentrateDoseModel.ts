import {
  IONS,
  SALTS,
  computeGH,
  computeIonTotals,
  computeKH,
  computeSaltTargetPpm,
  type IonId,
} from './waterData';
import type { LotusStockDropMeasurement } from './lotusConcentrate';
import { CUP_DROP_WEIGH_PERCENT } from './postBrewCup';

export const OVER_FIFTY_DROPS_THRESHOLD = 50;

export function parsePositiveDropMeasurement(
  measurement?: LotusStockDropMeasurement | null,
): { drops: number; weightG: number; gramsPerDrop: number } | null {
  if (!measurement) return null;
  const drops = Number(measurement.dropsInput);
  const weightG = Number(measurement.weightInput);
  if (!Number.isFinite(drops) || drops <= 0 || !Number.isFinite(weightG) || weightG <= 0) {
    return null;
  }
  return { drops, weightG, gramsPerDrop: weightG / drops };
}

export function resolveBottleDropMassG({
  dropsPerMl,
  densityGPerMl = 1,
  measurement,
}: {
  dropsPerMl: number;
  densityGPerMl?: number;
  measurement?: LotusStockDropMeasurement | null;
}): { gramsPerDrop: number; measured: boolean } {
  const parsed = parsePositiveDropMeasurement(measurement);
  if (parsed) {
    return { gramsPerDrop: parsed.gramsPerDrop, measured: true };
  }
  const safeDropsPerMl = Number.isFinite(dropsPerMl) && dropsPerMl > 0 ? dropsPerMl : 20;
  const safeDensity = Number.isFinite(densityGPerMl) && densityGPerMl > 0 ? densityGPerMl : 1;
  return {
    gramsPerDrop: safeDensity / safeDropsPerMl,
    measured: false,
  };
}

/** Whole drops further than this from the exact dose also show the grams to weigh instead. */
export const DROP_ROUNDING_WEIGH_FRACTION = CUP_DROP_WEIGH_PERCENT / 100;

/** Grams to weigh, in the 0.01 g steps of a kitchen scale. */
export function roundDoseGrams(grams: number): number {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  return Math.round(grams * 100) / 100;
}

/** "2.61", or "0.012" below 0.1 g where a 0.01 g step would be 10% or more of the dose. */
export function formatDoseGrams(grams: number): string {
  if (!Number.isFinite(grams) || grams <= 0) return '0';
  return grams < 0.1 ? grams.toFixed(3) : roundDoseGrams(grams).toFixed(2);
}

export function formatDropCountWithOptionalGrams({
  drops,
  gramsPerDrop,
  exactGrams,
}: {
  drops: number;
  gramsPerDrop: number;
  exactGrams?: number;
}): string {
  const safeDrops = Number.isFinite(drops) && drops > 0 ? Math.round(drops) : 0;
  const unit = safeDrops === 1 ? 'drop' : 'drops';
  const hasExactGrams = exactGrams !== undefined && Number.isFinite(exactGrams) && exactGrams > 0;
  const exactDrops = hasExactGrams && gramsPerDrop > 0 ? exactGrams / gramsPerDrop : safeDrops;
  // Whole drops can miss a small dose badly (2 drops for 2.4 is 17% short): then show the grams too.
  const roundingOff = exactDrops > 0 && Math.abs(safeDrops - exactDrops) / exactDrops > DROP_ROUNDING_WEIGH_FRACTION;
  if (safeDrops <= OVER_FIFTY_DROPS_THRESHOLD && !roundingOff) {
    return `${safeDrops} ${unit}`;
  }
  const grams = formatDoseGrams(hasExactGrams ? exactGrams : safeDrops * gramsPerDrop);
  if (safeDrops === 0) return `weigh ${grams} g`;
  return `${safeDrops} ${unit} (${grams} g)`;
}

export function buildDiyRecipeRecommendedDoseLine({
  brewVolumeMl,
  bottles,
}: {
  brewVolumeMl: number;
  bottles: Array<{
    id: string;
    name: string;
    doseGPerLiter: number;
    gramsPerDrop: number;
  }>;
}): string {
  const liters = Number.isFinite(brewVolumeMl) && brewVolumeMl > 0 ? brewVolumeMl / 1000 : 0;
  return bottles
    .filter(bottle => Number.isFinite(bottle.doseGPerLiter) && bottle.doseGPerLiter > 0 && bottle.gramsPerDrop > 0)
    .map(bottle => {
      const massG = bottle.doseGPerLiter * liters;
      const drops = Math.round(massG / bottle.gramsPerDrop);
      return `${bottle.name} ${formatDropCountWithOptionalGrams({
        drops,
        gramsPerDrop: bottle.gramsPerDrop,
        exactGrams: massG,
      })}`;
    })
    .join(', ');
}

export function buildApaxRecommendedDoseLine({
  bottleName,
  brewVolumeMl,
  dropsPerMl,
  densityGPerMl,
  measuredGramsPerDrop,
}: {
  bottleName: string;
  brewVolumeMl: number;
  dropsPerMl: number;
  densityGPerMl: number;
  measuredGramsPerDrop?: number | null;
}): string {
  const liters = Number.isFinite(brewVolumeMl) && brewVolumeMl > 0 ? brewVolumeMl / 1000 : 0;
  const massG = 3 * liters;
  const gramsPerDrop = measuredGramsPerDrop && measuredGramsPerDrop > 0
    ? measuredGramsPerDrop
    : densityGPerMl / (dropsPerMl > 0 ? dropsPerMl : 20);
  const drops = gramsPerDrop > 0 ? Math.round(massG / gramsPerDrop) : 0;
  return `${bottleName} ${formatDropCountWithOptionalGrams({
    drops,
    gramsPerDrop,
    exactGrams: massG,
  })}`;
}

export interface ConcentrateMixerFinishedWater {
  ghPpmAsCaco3: number;
  khPpmAsCaco3: number;
  tdsPpm: number;
  ions: Partial<Record<IonId, number>>;
}

const EMPTY_IONS: Partial<Record<IonId, number>> = {
  calcium: 0,
  magnesium: 0,
  sodium: 0,
  potassium: 0,
  bicarbonate: 0,
  chloride: 0,
  sulfate: 0,
  citrates: 0,
};

export function calculateDiyRecipeMixerResult({
  brewVolumeMl,
  bottles,
}: {
  brewVolumeMl: number;
  bottles: Array<{
    id: string;
    totalStockMassG: number;
    gramsPerDrop: number;
    drops: number;
    salts: Array<{ saltId: string; formIdx: number; physicalMassMg: number }>;
  }>;
}): ConcentrateMixerFinishedWater {
  const brewLiters = Number.isFinite(brewVolumeMl) && brewVolumeMl > 0 ? brewVolumeMl / 1000 : 0;
  if (brewLiters <= 0) {
    return { ghPpmAsCaco3: 0, khPpmAsCaco3: 0, tdsPpm: 0, ions: { ...EMPTY_IONS } };
  }
  // The drops join the brewing water, so readings are for brewing water plus dose (1 g ≈ 1 mL).
  const doseLiters = bottles.reduce((sum, bottle) => {
    const drops = Number.isFinite(bottle.drops) && bottle.drops > 0 ? bottle.drops : 0;
    return bottle.gramsPerDrop > 0 ? sum + drops * bottle.gramsPerDrop / 1000 : sum;
  }, 0);
  const liters = brewLiters + doseLiters;

  const anhydrousTargets: Record<string, number> = {};
  for (const bottle of bottles) {
    const drops = Number.isFinite(bottle.drops) && bottle.drops > 0 ? bottle.drops : 0;
    if (drops <= 0 || bottle.totalStockMassG <= 0 || bottle.gramsPerDrop <= 0) continue;
    const doseMassG = drops * bottle.gramsPerDrop;
    const stockFraction = doseMassG / bottle.totalStockMassG;
    for (const salt of bottle.salts) {
      if (!Number.isFinite(salt.physicalMassMg) || salt.physicalMassMg <= 0) continue;
      const saltInfo = SALTS.find(item => item.id === salt.saltId);
      if (!saltInfo) continue;
      const form = saltInfo.hydrationForms[salt.formIdx]
        ?? saltInfo.hydrationForms[saltInfo.defaultFormIdx ?? 0]
        ?? saltInfo.hydrationForms[0];
      const physicalDeliveredMg = salt.physicalMassMg * stockFraction;
      const anhydrousMgPerL = computeSaltTargetPpm(
        physicalDeliveredMg,
        liters,
        form.molarMass,
        saltInfo.anhydrousMass,
      );
      anhydrousTargets[salt.saltId] = (anhydrousTargets[salt.saltId] ?? 0) + anhydrousMgPerL;
    }
  }

  if (Object.keys(anhydrousTargets).length === 0) {
    return { ghPpmAsCaco3: 0, khPpmAsCaco3: 0, tdsPpm: 0, ions: { ...EMPTY_IONS } };
  }

  const totals = computeIonTotals(anhydrousTargets, {}, 1);
  const gh = computeGH(totals);
  const kh = computeKH(totals);
  const tds = IONS.reduce((sum, ion) => sum + (totals[ion.id] ?? 0), 0);
  const ions: Partial<Record<IonId, number>> = {
    calcium: totals.calcium ?? 0,
    magnesium: totals.magnesium ?? 0,
    sodium: totals.sodium ?? 0,
    potassium: totals.potassium ?? 0,
    bicarbonate: totals.bicarbonate ?? 0,
    chloride: totals.chloride ?? 0,
    sulfate: totals.sulfate ?? 0,
    citrates: totals.citrates ?? 0,
  };
  return {
    ghPpmAsCaco3: gh,
    khPpmAsCaco3: kh,
    tdsPpm: tds,
    ions,
  };
}

export function calculateSingleSaltMixerResult({
  brewVolumeMl,
  totalStockMassG,
  gramsPerDrop,
  drops,
  saltId,
  formIdx,
  physicalMassMg,
}: {
  brewVolumeMl: number;
  totalStockMassG: number;
  gramsPerDrop: number;
  drops: number;
  saltId: string;
  formIdx: number;
  physicalMassMg: number;
}): ConcentrateMixerFinishedWater {
  return calculateDiyRecipeMixerResult({
    brewVolumeMl,
    bottles: [
      {
        id: saltId,
        totalStockMassG,
        gramsPerDrop,
        drops,
        salts: [{ saltId, formIdx, physicalMassMg }],
      },
    ],
  });
}
