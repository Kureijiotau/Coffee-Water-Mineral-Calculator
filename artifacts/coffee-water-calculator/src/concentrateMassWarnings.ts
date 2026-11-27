import {
  checkConcentrate,
  computeGH,
  computeIonTotals,
  computeKH,
  getSaltSolubilityLimitGPer100Ml,
  IONS,
  SALTS,
  ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH,
  ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR,
  type ConcentrateWarning,
} from './waterData';
import {
  buildMassStockPlan,
  computeRecipeMassStrengthForPhysicalSaltPpm,
  physicalSaltCaCo3EquivalentFactor,
  recipeStockSaltMasses,
  type StockDropCalibration,
} from './concentrateMass';
import { computeCalciteSaturation } from './calciteSaturation';

export function planSingleSaltDropTarget(input: {
  saltTargets: Record<string, number>;
  formIdxBySaltId: Record<string, number>;
  targetValue: number;
  targetBasis: 'salt-mg' | 'caco3';
  totalStockMassG: number;
  finalWaterMassKg: number;
  calibration: StockDropCalibration;
  compositionKey: string;
  tipKey: string;
  lowerUnsafeDefault?: boolean;
}) {
  const activeSaltIds = Object.entries(input.saltTargets)
    .filter(([, target]) => Number.isFinite(target) && target > 0)
    .map(([saltId]) => saltId);
  if (activeSaltIds.length !== 1 || !Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    return { valid: false as const, reason: 'Enter a positive target for one active salt.', maxSafeTarget: null, lowered: false };
  }

  const saltId = activeSaltIds[0];
  const equivalentFactor = input.targetBasis === 'caco3'
    ? physicalSaltCaCo3EquivalentFactor(saltId, input.formIdxBySaltId[saltId] ?? 0)
    : 1;
  if (!Number.isFinite(equivalentFactor) || equivalentFactor <= 0) {
    return { valid: false as const, reason: 'This salt has no supported CaCO₃-equivalent conversion.', maxSafeTarget: null, lowered: false };
  }

  const buildAt = (targetValue: number) => {
    const physicalTarget = input.targetBasis === 'caco3' ? targetValue / equivalentFactor : targetValue;
    const strength = computeRecipeMassStrengthForPhysicalSaltPpm({
      saltTargets: input.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: input.totalStockMassG,
      calibration: input.calibration,
      finalWaterMassKg: input.finalWaterMassKg,
      compositionKey: input.compositionKey,
      tipKey: input.tipKey,
      physicalSaltPpmPerDrop: physicalTarget,
    });
    if (!strength.valid) return { valid: false as const, reason: strength.reason, strength: null };
    const errors = checkMassConcentrate({
      strength: strength.strength,
      saltTargets: input.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: input.totalStockMassG,
    }).filter(warning => warning.severity === 'error');
    return errors.length
      ? { valid: false as const, reason: errors[0].message, strength: strength.strength }
      : { valid: true as const, reason: '', strength: strength.strength };
  };

  const requested = buildAt(input.targetValue);
  if (requested.valid) {
    return {
      valid: true as const,
      targetValue: input.targetValue,
      strength: requested.strength,
      maxSafeTarget: input.targetValue,
      lowered: false,
      reason: '',
    };
  }

  let low = 0;
  let high = input.targetValue;
  for (let index = 0; index < 48; index += 1) {
    const middle = (low + high) / 2;
    if (middle > 0 && buildAt(middle).valid) low = middle;
    else high = middle;
  }
  let maxSafeTarget = Math.floor((low + Number.EPSILON) * 100) / 100;
  while (maxSafeTarget > 0 && !buildAt(maxSafeTarget).valid) {
    maxSafeTarget = Math.round((maxSafeTarget - 0.01) * 100) / 100;
  }
  if (maxSafeTarget <= 0) {
    return { valid: false as const, reason: requested.reason, maxSafeTarget: null, lowered: false };
  }
  if (!input.lowerUnsafeDefault) {
    return {
      valid: false as const,
      reason: `This target exceeds the existing hard safety check. The highest target it allows is ${maxSafeTarget}.`,
      maxSafeTarget,
      lowered: false,
    };
  }

  const lowered = buildAt(maxSafeTarget);
  if (!lowered.valid || lowered.strength === null) {
    return { valid: false as const, reason: lowered.reason, maxSafeTarget, lowered: false };
  }
  return {
    valid: true as const,
    targetValue: maxSafeTarget,
    strength: lowered.strength,
    maxSafeTarget,
    lowered: true,
    reason: requested.reason,
  };
}

export function computeSingleSaltSafeCap(input: {
  saltTargets: Record<string, number>;
  formIdxBySaltId: Record<string, number>;
  targetBasis: 'salt-mg' | 'caco3';
  totalStockMassG: number;
  finalWaterMassKg: number;
  calibration: StockDropCalibration;
  compositionKey: string;
  tipKey: string;
}): {
  safeCapTarget: number;
  safeCapStrength: number;
  limitingReason: string;
} | null {
  const activeSaltIds = Object.entries(input.saltTargets)
    .filter(([, target]) => Number.isFinite(target) && target > 0)
    .map(([saltId]) => saltId);
  if (activeSaltIds.length !== 1) return null;
  const saltId = activeSaltIds[0];
  const salt = SALTS.find(item => item.id === saltId);
  if (!salt) return null;
  const equivalentFactor = input.targetBasis === 'caco3'
    ? physicalSaltCaCo3EquivalentFactor(saltId, input.formIdxBySaltId[saltId] ?? salt.defaultFormIdx ?? 0)
    : 1;
  if (!Number.isFinite(equivalentFactor) || equivalentFactor <= 0) return null;

  const evalAt = (targetValue: number) => {
    const physicalTarget = input.targetBasis === 'caco3' ? targetValue / equivalentFactor : targetValue;
    const strength = computeRecipeMassStrengthForPhysicalSaltPpm({
      saltTargets: input.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: input.totalStockMassG,
      calibration: input.calibration,
      finalWaterMassKg: input.finalWaterMassKg,
      compositionKey: input.compositionKey,
      tipKey: input.tipKey,
      physicalSaltPpmPerDrop: physicalTarget,
    });
    if (!strength.valid) return { ok: false, reason: 'dissolving' as const, strength: 0 };
    if (strength.strength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH) {
      return { ok: false, reason: 'model-cap' as const, strength: strength.strength };
    }
    const hasError = checkMassConcentrate({
      strength: strength.strength,
      saltTargets: input.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: input.totalStockMassG,
    }).some(warning => warning.severity === 'error');
    return hasError
      ? { ok: false, reason: 'dissolving' as const, strength: strength.strength }
      : { ok: true, reason: null, strength: strength.strength };
  };

  let low = 0;
  let high = 1;
  while (high < 10_000 && evalAt(high).ok) {
    low = high;
    high *= 2;
  }
  for (let i = 0; i < 48; i += 1) {
    const mid = (low + high) / 2;
    if (mid > 0 && evalAt(mid).ok) low = mid;
    else high = mid;
  }
  let safeCapTarget = Math.floor((low + 1e-9) * 10) / 10;
  if (safeCapTarget <= 0) {
    safeCapTarget = Math.floor((low + 1e-9) * 100) / 100;
  }
  while (safeCapTarget > 0 && !evalAt(safeCapTarget).ok) {
    safeCapTarget = Math.round((safeCapTarget - 0.01) * 100) / 100;
  }
  if (safeCapTarget <= 0) return null;
  const okEval = evalAt(safeCapTarget);
  const nextFail = evalAt(safeCapTarget + 0.1);
  const limitingReason = nextFail.reason === 'model-cap'
    ? 'limited by ×500 model cap'
    : `limited by ${salt.name.toLowerCase()}`;
  return {
    safeCapTarget,
    safeCapStrength: okEval.strength,
    limitingReason,
  };
}

export const DISSOLVING_SAFETY_FACTOR = 0.85;
export const SLOW_DISSOLVE_THRESHOLD_FACTOR = 0.5;

export function computeMinimumWaterAndBottleG(input: {
  salts: Array<{ saltId: string; physicalMassMg: number }>;
  formIdxBySaltId: Record<string, number>;
}): {
  minWaterMassG: number;
  minStockMassG: number;
  limitingSaltName: string | null;
} {
  let totalSaltMassG = 0;
  let minWaterMassG = 0;
  let limitingSaltName: string | null = null;

  for (const row of input.salts) {
    if (!Number.isFinite(row.physicalMassMg) || row.physicalMassMg <= 0) continue;
    const salt = SALTS.find(s => s.id === row.saltId);
    const physicalMassG = row.physicalMassMg / 1000;
    totalSaltMassG += physicalMassG;
    if (!salt) continue;
    const formIdx = input.formIdxBySaltId[row.saltId] ?? salt.defaultFormIdx ?? 0;
    const limit = getSaltSolubilityLimitGPer100Ml(row.saltId, formIdx);
    if (limit !== null && limit > 0) {
      const safeLimit = limit * DISSOLVING_SAFETY_FACTOR;
      const neededWaterG = (physicalMassG * 100) / safeLimit;
      if (neededWaterG > minWaterMassG) {
        minWaterMassG = neededWaterG;
        limitingSaltName = salt.name;
      }
    }
  }

  return {
    minWaterMassG,
    minStockMassG: totalSaltMassG + minWaterMassG,
    limitingSaltName,
  };
}

export function shouldShowDropperPrecisionTip(input: {
  totalStockMassG: number;
  strength: number;
  gramsPerDrop: number | null;
}): boolean {
  if (!Number.isFinite(input.totalStockMassG) || input.totalStockMassG <= 0) return false;
  if (!Number.isFinite(input.strength) || input.strength <= 0) return false;
  if (input.gramsPerDrop === null || !Number.isFinite(input.gramsPerDrop) || input.gramsPerDrop <= 0) return false;
  const doseFor100MlG = (input.totalStockMassG * 0.1) / input.strength;
  return doseFor100MlG < input.gramsPerDrop;
}

export function checkMassConcentrate(input: {
  strength: number; saltTargets: Record<string, number>; formIdxBySaltId: Record<string, number>; totalStockMassG: number;
}): ConcentrateWarning[] {
  if (Object.entries(input.saltTargets).some(([id, target]) => target > 0 && ['mgoh2', 'caco3'].includes(id)))
    return [{ severity: 'error', saltNames: [], message: 'SodaStream bicarbonate salts require the separate carbonation workflow; do not prepare them as ordinary dropper stocks.' }];
  const salts = recipeStockSaltMasses(input.saltTargets, input.formIdxBySaltId, input.strength);
  const plan = buildMassStockPlan({ totalStockMassG: input.totalStockMassG, salts });
  const minReq = computeMinimumWaterAndBottleG({ salts, formIdxBySaltId: input.formIdxBySaltId });
  if (!plan.valid) {
    const detail = minReq.minWaterMassG > 0
      ? ` Needs at least ${(Math.ceil(minReq.minWaterMassG * 10) / 10).toFixed(1)} g of water (smallest bottle for this: ${Math.ceil(minReq.minStockMassG)} g).`
      : '';
    return [{ severity: 'error', saltNames: minReq.limitingSaltName ? [minReq.limitingSaltName] : [], message: `${plan.reason}${detail}` }];
  }
  // This is solvent-water volume only, NOT stock volume. Reactive-pair tests
  // conservatively use this as their disclosed approximate volume denominator.
  // Exclude checkConcentrate's per-salt solubility check (which compares crystal
  // mass against anhydrous table values), its bottle-size-independent TDS note,
  // its measurement precision note, and its stock-separation info note.
  const estimatedSolventWaterMl = plan.waterMassG;
  const warnings = checkConcentrate(Math.max(input.strength, 1.000001), input.saltTargets, input.formIdxBySaltId, estimatedSolventWaterMl)
    .filter(w =>
      !/exceeds its solubility limit/i.test(w.message)
      && !/^Total dissolved solids at/i.test(w.message)
      && !/Measurement|precision|mL.*dose|dosing/i.test(w.message)
      && !/For safety, prepare at least 2 separate stocks/i.test(w.message),
    );
  for (const row of salts) {
    if (!Number.isFinite(row.physicalMassMg) || row.physicalMassMg <= 0) continue;
    const salt = SALTS.find(s => s.id === row.saltId);
    if (!salt) continue;
    const formIdx = input.formIdxBySaltId[row.saltId] ?? salt.defaultFormIdx ?? 0;
    const limit = getSaltSolubilityLimitGPer100Ml(row.saltId, formIdx);
    if (limit === null || limit <= 0) continue;
    const physicalMassG = row.physicalMassMg / 1000;
    const gPer100GWater = (physicalMassG / plan.waterMassG) * 100;
    const safeLimit = limit * DISSOLVING_SAFETY_FACTOR;
    if (gPer100GWater > safeLimit) {
      const neededWaterG = Math.ceil(((physicalMassG * 100) / safeLimit) * 10) / 10;
      const minBottleG = Math.ceil(plan.totalSaltMassMg / 1000 + neededWaterG);
      warnings.push({
        severity: 'error',
        saltNames: [salt.name],
        message: `${salt.name} exceeds 85% of its dissolving limit at 20 °C (${gPer100GWater.toFixed(1)} vs ${safeLimit.toFixed(1)} g per 100 g water) — needs at least ${neededWaterG.toFixed(1)} g of water (smallest bottle: ${minBottleG} g).`,
      });
    } else if (gPer100GWater > limit * SLOW_DISSOLVE_THRESHOLD_FACTOR) {
      warnings.push({
        severity: 'warning',
        saltNames: [salt.name],
        message: `${salt.name} is above 50% of its dissolving limit in this bottle's water (${gPer100GWater.toFixed(1)} of ${limit.toFixed(1)} g per 100 g water) — may dissolve slowly or require gentle warming.`,
      });
    }
  }
  warnings.push({ severity: 'info', saltNames: [], message: 'Solubility uses calculated water mass (plain water ≈ 1 g/mL) at ~20 °C; a cold bottle can form crystals. Reactive-pair checks use that solvent volume as a conservative estimate.' });
  const order = { error: 0, warning: 1, info: 2 };
  warnings.sort((a, b) => order[a.severity] - order[b.severity]);
  return warnings;
}
export function recommendMassConcentrateStrength(input: {
  saltTargets: Record<string, number>; formIdxBySaltId: Record<string, number>; totalStockMassG: number; gramsPerDrop: number;
}): number | null {
  if (![input.totalStockMassG, input.gramsPerDrop].every(v => Number.isFinite(v) && v > 0)) return null;
  const isSlowDissolveOnly = (w: ConcentrateWarning) =>
    w.severity === 'warning' && /above 50% of its dissolving limit/i.test(w.message);
  const hasBlockingError = (strength: number) =>
    checkMassConcentrate({ ...input, strength }).some(w => w.severity === 'error');
  const hasPairConcern = (strength: number) =>
    checkMassConcentrate({ ...input, strength }).some(w => w.severity !== 'info' && !isSlowDissolveOnly(w));
  if (hasBlockingError(1)) return null;
  // Rule C: the dropper rule ("at least one drop per 0.1 L") is advice only and never lowers the safe cap.
  let low = 1;
  let high = ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (hasBlockingError(mid)) high = mid - 1; else low = mid;
  }
  // Rule B already includes the 15% safety margin (85% of dissolving limit).
  // Apply the 15% margin only to non-solubility reactive-pair concerns.
  let pairLow = 1;
  let pairHigh = low;
  if (hasPairConcern(low)) {
    while (pairLow < pairHigh) {
      const mid = Math.ceil((pairLow + pairHigh) / 2);
      if (hasPairConcern(mid)) pairHigh = mid - 1; else pairLow = mid;
    }
    return Math.max(1, Math.floor(pairLow * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR));
  }
  return Math.max(1, low);
}

export type DiyRecipeDilutionGroup = {
  id: string;
  saltIds: string[];
  totalStockMassG: number;
};

export type DiyRecipeDilutionPlan = {
  dilutionParts: number;
  maxSafeDilutionParts: number;
  safeCapDilutionParts: number;
  safeCapLimitingReason: string;
  limitingReason: string;
  cautions: string[];
  wasClamped: boolean;
  safe: boolean;
  batchScale: number;
  scaleSmallSaltBatch: boolean;
  maxConcentrationDifferencePercent: number;
  drinkingWater: {
    ions: ReturnType<typeof computeIonTotals>;
    gh: number;
    kh: number;
    tds: number;
  };
  groups: Array<{
    id: string;
    strength: number;
    effectiveStrength: number;
    batchScale: number;
    totalStockMassG: number;
    unroundedTotalStockMassG: number;
    doseGPerLiter: number;
    salts: Array<{ saltId: string; physicalMassMg: number }>;
  }>;
  totalDoseGPerLiter: number;
};

/**
 * Turn one shared "1 part stock to N parts water" setting into proportioned
 * bottle plans. Each bottle contributes its recipe share to the same final
 * water, while the existing mass-stock checks enforce precipitation limits.
 */
export function buildDiyRecipeDilutionPlan(input: {
  saltTargets: Record<string, number>;
  formIdxBySaltId: Record<string, number>;
  groups: DiyRecipeDilutionGroup[];
  dilutionParts: number;
  minimumSaltMassMg?: number;
  scaleSmallSaltBatch?: boolean;
}): DiyRecipeDilutionPlan | null {
  const activeTargets = Object.fromEntries(
    Object.entries(input.saltTargets).filter(([, target]) => Number.isFinite(target) && target > 0),
  );
  const activeSaltIds = Object.keys(activeTargets);
  if (!activeSaltIds.length || !input.groups.length) return null;

  const groups = input.groups
    .map(group => ({
      ...group,
      saltIds: group.saltIds.filter(id => activeTargets[id] !== undefined),
    }))
    .filter(group => group.saltIds.length > 0);
  const coveredSaltIds = new Set(groups.flatMap(group => group.saltIds));
  if (activeSaltIds.some(id => !coveredSaltIds.has(id))) return null;

  const baseSaltMassByGroup = groups.map(group => {
    const targets = Object.fromEntries(group.saltIds.map(id => [id, activeTargets[id]]));
    const salts = recipeStockSaltMasses(targets, input.formIdxBySaltId, 1);
    return { group, targets, baseSaltMassMg: salts.reduce((sum, salt) => sum + salt.physicalMassMg, 0) };
  });
  const totalBaseSaltMassMg = baseSaltMassByGroup.reduce((sum, row) => sum + row.baseSaltMassMg, 0);
  if (!Number.isFinite(totalBaseSaltMassMg) || totalBaseSaltMassMg <= 0
    || baseSaltMassByGroup.some(row => !Number.isFinite(row.baseSaltMassMg) || row.baseSaltMassMg <= 0
      || !Number.isFinite(row.group.totalStockMassG) || row.group.totalStockMassG <= 0)) return null;

  const buildGroupsAt = (parts: number, batchScale = 1) => baseSaltMassByGroup.map(({ group, targets, baseSaltMassMg }) => {
    const baseStockMass = group.totalStockMassG;
    const strength = baseStockMass * parts * totalBaseSaltMassMg / (1000 * baseSaltMassMg);
    const effectiveStrength = strength * batchScale;
    const salts = recipeStockSaltMasses(targets, input.formIdxBySaltId, effectiveStrength);
    return {
      id: group.id,
      strength,
      effectiveStrength,
      batchScale,
      totalStockMassG: baseStockMass * batchScale,
      unroundedTotalStockMassG: baseStockMass * batchScale,
      saltDifferencePercent: 0,
      requestedDoseGPerLiter: baseStockMass / effectiveStrength,
      salts: salts.map(salt => ({
        saltId: salt.saltId,
        physicalMassMg: salt.physicalMassMg,
      })),
      saltTargets: targets,
    };
  });

  const isMixingCaution = (warning: ConcentrateWarning) =>
    warning.severity === 'warning' && /above 50% of its dissolving limit/i.test(warning.message);
  const isHardConstraint = (warning: ConcentrateWarning) =>
    warning.severity !== 'info' && !isMixingCaution(warning);
  const minimumSaltMassMg = 100;
  const prepareAt = (parts: number) => {
    const initial = buildGroupsAt(parts);
    const roundTenth = (value: number) => Math.round(value * 10) / 10;
    const optimiseTenthGramBatch = (group: (typeof initial)[number]) => {
      const baseStockMassG = group.totalStockMassG;
      const requestedDoseGPerLiter = baseStockMassG / group.strength;
      const doseGPerLiter = Math.max(0.1, roundTenth(requestedDoseGPerLiter));
      const targetSaltGPerLiter = group.salts.map(salt => ({
        saltId: salt.saltId,
        gramsPerLiter: salt.physicalMassMg / 1000 / group.strength,
      }));
      const cannotDissolve = group.salts.reduce((sum, salt) => sum + salt.physicalMassMg, 0) / 1000 >= baseStockMassG;
      let nominalBatchMassG = roundTenth(baseStockMassG);

      // Grow the usual batch in measurable 0.1 g steps until every rounded
      // salt can be delivered within 2% using a 0.1 g dose.
      while (true) {
        const batchScale = nominalBatchMassG / baseStockMassG;
        const effectiveStrength = group.strength * batchScale;
        const salts = group.salts.map(salt => ({
          ...salt,
          physicalMassMg: Math.max(minimumSaltMassMg, Math.round(salt.physicalMassMg * batchScale / 100) * 100),
        }));
        const nominalSaltTotalG = salts.reduce((sum, salt) => sum + salt.physicalMassMg / 1000, 0);

        const stockRatios = salts.map(salt => {
          const target = targetSaltGPerLiter.find(item => item.saltId === salt.saltId)!.gramsPerLiter;
          return doseGPerLiter * salt.physicalMassMg / 1000 / target;
        });
        const idealStockMassG = stockRatios.length
          ? (Math.min(...stockRatios) + Math.max(...stockRatios)) / 2
          : nominalBatchMassG;
        const firstStockTenth = Math.max(
          Math.ceil((nominalSaltTotalG + 0.1) * 10),
          Math.floor(idealStockMassG * 10) - 1,
        );
        const candidates = [firstStockTenth, firstStockTenth + 1, firstStockTenth + 2, firstStockTenth + 3]
          .map(tenths => tenths / 10)
          .filter(stockMassG => stockMassG > nominalSaltTotalG);
        let selectedStockMassG = candidates[0] ?? roundTenth(nominalSaltTotalG + 0.1);
        let selectedDifferencePercent = Number.POSITIVE_INFINITY;
        for (const stockMassG of candidates) {
          const maxDifferencePercent = Math.max(...salts.map(salt => {
            const target = targetSaltGPerLiter.find(item => item.saltId === salt.saltId)!.gramsPerLiter;
            const delivered = doseGPerLiter * salt.physicalMassMg / 1000 / stockMassG;
            return Math.abs(delivered / target - 1) * 100;
          }));
          if (maxDifferencePercent < selectedDifferencePercent) {
            selectedDifferencePercent = maxDifferencePercent;
            selectedStockMassG = stockMassG;
          }
        }

        if (selectedDifferencePercent <= 2 || cannotDissolve) {
          const preparedGroup = {
            ...group,
            strength: group.strength,
            effectiveStrength,
            totalStockMassG: selectedStockMassG,
            // Persist the nominal enlarged batch separately; it is the stable
            // basis used to rebuild this plan after account sync/reload.
            unroundedTotalStockMassG: nominalBatchMassG,
            doseGPerLiter,
            salts,
            saltTargets: Object.fromEntries(salts.map(salt => {
              const definition = SALTS.find(item => item.id === salt.saltId)!;
              const formIdx = input.formIdxBySaltId[salt.saltId] ?? definition.defaultFormIdx ?? 0;
              return [salt.saltId, salt.physicalMassMg / effectiveStrength
                * definition.anhydrousMass / definition.hydrationForms[formIdx].molarMass];
            })),
            saltDifferencePercent: selectedDifferencePercent,
            requestedDoseGPerLiter,
          };
          return { group: preparedGroup, batchScale, differencePercent: selectedDifferencePercent };
        }
        nominalBatchMassG = roundTenth(nominalBatchMassG + 0.1);
      }
    };
    if (!input.scaleSmallSaltBatch) {
      return {
        groups: initial.map(group => ({ ...group, doseGPerLiter: group.unroundedTotalStockMassG / group.effectiveStrength })),
        batchScale: 1,
        maxConcentrationDifferencePercent: 0,
      };
    }
    const preparedGroups = initial.map(optimiseTenthGramBatch);
    return {
      groups: preparedGroups.map(row => row.group),
      batchScale: Math.max(...preparedGroups.map(row => row.batchScale)),
      maxConcentrationDifferencePercent: Math.max(...preparedGroups.map(row => row.differencePercent)),
    };
  };
  const warningsForGroup = (group: { effectiveStrength: number; saltTargets: Record<string, number>; totalStockMassG: number }) => checkMassConcentrate({
    strength: group.effectiveStrength,
    saltTargets: group.saltTargets,
    formIdxBySaltId: input.formIdxBySaltId,
    totalStockMassG: group.totalStockMassG,
  });
  const isChemicallySafeAt = (parts: number) => {
    const unroundedGroups = buildGroupsAt(parts);
    return !unroundedGroups.some(group => group.strength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH
      || warningsForGroup(group).some(isHardConstraint));
  };
  const isSafeAt = (parts: number) => {
    // Chemistry determines the hard strength ceiling. The 0.1 g scale option
    // adds a separate feasibility check; it must not redefine the limit.
    if (!isChemicallySafeAt(parts)) return false;
    return prepareAt(parts).groups.every(group => {
      const stock = buildMassStockPlan({ totalStockMassG: group.totalStockMassG, salts: group.salts });
      if (!stock.valid || (input.scaleSmallSaltBatch && group.saltDifferencePercent > 2)) return false;
      return !warningsForGroup(group).some(isHardConstraint);
    });
  };

  const maxByModelStrength = Math.min(...baseSaltMassByGroup.map(({ group, baseSaltMassMg }) =>
    ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH * 1000 * baseSaltMassMg / (group.totalStockMassG * totalBaseSaltMassMg),
  ));
  const searchHigh = Math.max(1, Math.min(1_000_000, Math.floor(maxByModelStrength)));
  let low = 0;
  let high = searchHigh;
  while (low < high) {
    const midpoint = Math.ceil((low + high) / 2);
    if (isChemicallySafeAt(midpoint)) low = midpoint;
    else high = midpoint - 1;
  }
  const maxSafeDilutionParts = low;
  const requestedParts = Number.isFinite(input.dilutionParts) && input.dilutionParts > 0
    ? Math.round(input.dilutionParts)
    : 1;
  let dilutionParts = maxSafeDilutionParts > 0
    ? Math.min(Math.max(1, requestedParts), maxSafeDilutionParts)
    : 1;
  // Rounding can make the safe curve uneven at a step boundary. Never expose
  // an unsafe rounded preparation even if an earlier point in the search passed.
  while (dilutionParts > 1 && !isSafeAt(dilutionParts)) dilutionParts--;
  const wasClamped = dilutionParts !== requestedParts;
  const safe = maxSafeDilutionParts > 0 && isSafeAt(dilutionParts);
  const nextUnsafeParts = maxSafeDilutionParts + 1;
  const nextUnsafeGroups = buildGroupsAt(nextUnsafeParts);
  const nextWarnings = nextUnsafeGroups.flatMap(group =>
    warningsForGroup(group).filter(isHardConstraint),
  );
  const firstWarning = nextWarnings[0];
  const limitingReason = firstWarning
    ? firstWarning.message
      .replace(/(?:—\s*)?max safe:\s*×[\d.]+/gi, '')
      .replace(/\s+(?:at\s+)?×[\d.]+/gi, '')
      .replace(/\d+\.\d+/g, value => String(Number(Number(value).toFixed(2))))
      .replace(/\bppm\b/gi, 'mg/L').replace(/\s+/g, ' ').trim()
    : maxSafeDilutionParts > 0
      ? 'The modeled stock-strength cap prevents a stronger bottle.'
      : 'This recipe has no safe dilution under the current precipitation checks.';

  // Rule D: Safe cap = strongest setting where Rule B, no chalk (15% margin),
  // other solid-forming pair checks (15% margin), and ×500 model cap all hold.
  const isSolubilityError = (warning: ConcentrateWarning) =>
    warning.severity === 'error' && /exceeds 85% of its dissolving limit/i.test(warning.message);
  const isOtherPairCheck = (warning: ConcentrateWarning) =>
    warning.severity !== 'info' && !isMixingCaution(warning) && !isSolubilityError(warning);

  let safeCapDilutionParts = maxSafeDilutionParts;
  let safeCapLimitingReason = firstWarning?.saltNames.length
    ? `limited by ${firstWarning.saltNames.join(' + ').toLowerCase()}`
    : nextUnsafeGroups.some(group => group.strength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH)
      ? 'limited by ×500 model cap'
      : 'limited by dissolving limit';

  if (maxSafeDilutionParts > 0) {
    // 1. Other solid-forming pair checks with 15% margin
    const hasPairAt = (parts: number) => buildGroupsAt(parts).some(group =>
      warningsForGroup(group).some(isOtherPairCheck),
    );
    if (hasPairAt(nextUnsafeParts)) {
      let pLow = 0;
      let pHigh = nextUnsafeParts;
      for (let i = 0; i < 32; i += 1) {
        const mid = (pLow + pHigh) / 2;
        if (mid > 0 && !hasPairAt(mid)) pLow = mid;
        else pHigh = mid;
      }
      const pairCap = Math.max(1, Math.floor(pLow * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR));
      if (pairCap < safeCapDilutionParts) {
        safeCapDilutionParts = pairCap;
        const pairWarn = buildGroupsAt(nextUnsafeParts).flatMap(g => warningsForGroup(g).filter(isOtherPairCheck))[0];
        safeCapLimitingReason = pairWarn?.saltNames.length
          ? `limited by ${pairWarn.saltNames.join(' + ').toLowerCase()}`
          : 'limited by precipitation check';
      }
    }

    // 2. Calcite (chalk) check with 15% margin: at most floor(0.85 * chalkOnset)
    const hasChalkAt = (parts: number) => buildGroupsAt(parts).some(group => {
      const totalSaltG = group.salts.reduce((sum, s) => sum + s.physicalMassMg / 1000, 0);
      const addedWaterMassG = group.totalStockMassG - totalSaltG;
      if (addedWaterMassG <= 0) return false;
      const result = computeCalciteSaturation({
        salts: group.salts.map(s => ({
          saltId: s.saltId,
          formIdx: input.formIdxBySaltId[s.saltId],
          physicalMassMg: s.physicalMassMg,
        })),
        addedWaterMassG,
      });
      return result.applicable && result.chalkCanForm;
    });
    if (hasChalkAt(maxSafeDilutionParts)) {
      let cLow = 0;
      let cHigh = maxSafeDilutionParts;
      for (let i = 0; i < 40; i += 1) {
        const mid = (cLow + cHigh) / 2;
        if (mid > 0 && !hasChalkAt(mid)) cLow = mid;
        else cHigh = mid;
      }
      const chalkCap = Math.max(1, Math.floor(cLow * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR));
      if (chalkCap < safeCapDilutionParts) {
        safeCapDilutionParts = chalkCap;
        safeCapLimitingReason = 'limited by chalk';
      }
    }
  }

  const prepared = prepareAt(dilutionParts);
  const { groups: plannedGroups, batchScale, maxConcentrationDifferencePercent } = prepared;
  const cautions = plannedGroups.flatMap(group =>
    warningsForGroup(group).filter(isMixingCaution).map(warning => warning.message),
  );
  const doseGPerLiterFor = (group: (typeof plannedGroups)[number]) => group.doseGPerLiter;
  const deliveredTargets: Record<string, number> = {};
  for (const group of plannedGroups) {
    const dose = doseGPerLiterFor(group);
    for (const salt of group.salts) {
      const definition = SALTS.find(item => item.id === salt.saltId)!;
      const formIdx = input.formIdxBySaltId[salt.saltId] ?? definition.defaultFormIdx ?? 0;
      deliveredTargets[salt.saltId] = salt.physicalMassMg / group.totalStockMassG * dose
        * definition.anhydrousMass / definition.hydrationForms[formIdx].molarMass;
    }
  }
  const ions = computeIonTotals(deliveredTargets, {}, 1);
  return {
    dilutionParts,
    maxSafeDilutionParts,
    safeCapDilutionParts,
    safeCapLimitingReason,
    limitingReason,
    cautions: [...new Set(cautions)],
    wasClamped,
    safe,
    batchScale,
    scaleSmallSaltBatch: Boolean(input.scaleSmallSaltBatch),
    maxConcentrationDifferencePercent,
    drinkingWater: {
      ions,
      gh: computeGH(ions),
      kh: computeKH(ions),
      tds: IONS.reduce((sum, ion) => sum + ions[ion.id], 0),
    },
    groups: plannedGroups.map(group => ({
      id: group.id,
      strength: group.strength,
      effectiveStrength: group.effectiveStrength,
      batchScale: group.batchScale,
      totalStockMassG: group.totalStockMassG,
      unroundedTotalStockMassG: group.unroundedTotalStockMassG,
      doseGPerLiter: doseGPerLiterFor(group),
      salts: group.salts,
    })),
    totalDoseGPerLiter: plannedGroups.reduce((sum, group) => sum + doseGPerLiterFor(group), 0),
  };
}
