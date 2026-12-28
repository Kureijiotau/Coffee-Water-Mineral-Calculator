import {
  checkConcentrate,
  computeGH,
  computeIonTotals,
  computeKH,
  getMassStockDissolvingLimit,
  IONS,
  SALTS,
  ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH,
  ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR,
  type ConcentrateWarning,
} from './waterData';
import {
  buildMassStockPlan,
  computeRecipeMassStrengthForPhysicalSaltPpm,
  saltFormIdx,
  singleSaltPpmPerDropFactor,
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
    return { valid: false as const, reason: 'Enter a positive target for one active salt.', maxSafeTarget: null, lowered: false, requestedStrength: null };
  }

  const saltId = activeSaltIds[0];
  const equivalentFactor = input.targetBasis === 'caco3'
    ? singleSaltPpmPerDropFactor(saltId, saltFormIdx(input.formIdxBySaltId, saltId))
    : 1;
  if (!Number.isFinite(equivalentFactor) || equivalentFactor <= 0) {
    return { valid: false as const, reason: 'This salt has no supported CaCO₃-equivalent conversion.', maxSafeTarget: null, lowered: false, requestedStrength: null };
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
      fixedConcentration: true,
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
      requestedStrength: requested.strength,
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
    return { valid: false as const, reason: requested.reason, maxSafeTarget: null, lowered: false, requestedStrength: requested.strength };
  }
  if (!input.lowerUnsafeDefault) {
    return {
      valid: false as const,
      reason: `This target exceeds the existing hard safety check. The highest target it allows is ${maxSafeTarget}.`,
      maxSafeTarget,
      lowered: false,
      requestedStrength: requested.strength,
    };
  }

  const lowered = buildAt(maxSafeTarget);
  if (!lowered.valid || lowered.strength === null) {
    return { valid: false as const, reason: lowered.reason, maxSafeTarget, lowered: false, requestedStrength: requested.strength };
  }
  return {
    valid: true as const,
    targetValue: maxSafeTarget,
    strength: lowered.strength,
    maxSafeTarget,
    lowered: true,
    reason: requested.reason,
    requestedStrength: requested.strength,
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
  if (getMassStockDissolvingLimit(saltId, input.formIdxBySaltId[saltId] ?? salt.defaultFormIdx ?? 0)?.reliable === false) {
    return null;
  }
  const equivalentFactor = input.targetBasis === 'caco3'
    ? singleSaltPpmPerDropFactor(saltId, input.formIdxBySaltId[saltId] ?? salt.defaultFormIdx ?? 0)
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
    const warnings = checkMassConcentrate({
      strength: strength.strength,
      saltTargets: input.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: input.totalStockMassG,
    });
    if (warnings.some(warning => warning.severity === 'error')) {
      return { ok: false, reason: 'dissolving' as const, strength: strength.strength };
    }
    const pairWarning = warnings.find(isSolidFormingPairWarning);
    return pairWarning
      ? { ok: false, reason: 'pair' as const, strength: strength.strength }
      : { ok: true, reason: null, strength: strength.strength };
  };

  let low = 0;
  let high = 1;
  while (high < 100_000_000 && evalAt(high).ok) {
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
  let limitingReason = `limited by ${salt.name.toLowerCase()}`;
  if (evalAt(safeCapTarget + 0.1).reason === 'pair') {
    let pairLow = 0;
    let pairHigh = safeCapTarget + 0.1;
    for (let i = 0; i < 48; i += 1) {
      const mid = (pairLow + pairHigh) / 2;
      const target = input.targetBasis === 'caco3' ? mid / equivalentFactor : mid;
      const strength = computeRecipeMassStrengthForPhysicalSaltPpm({
        saltTargets: input.saltTargets,
        formIdxBySaltId: input.formIdxBySaltId,
        totalStockMassG: input.totalStockMassG,
        calibration: input.calibration,
        finalWaterMassKg: input.finalWaterMassKg,
        compositionKey: input.compositionKey,
        tipKey: input.tipKey,
        physicalSaltPpmPerDrop: target,
      });
      if (!strength.valid) {
        pairHigh = mid;
        continue;
      }
      const pairAppears = checkMassConcentrate({
        strength: strength.strength,
        saltTargets: input.saltTargets,
        formIdxBySaltId: input.formIdxBySaltId,
        totalStockMassG: input.totalStockMassG,
      }).some(isSolidFormingPairWarning);
      if (pairAppears) pairHigh = mid;
      else pairLow = mid;
    }
    safeCapTarget = Math.min(safeCapTarget, Math.floor(pairLow * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR * 10) / 10);
    limitingReason = `limited by ${salt.name.toLowerCase()} solid-forming pair`;
  }
  return {
    safeCapTarget,
    safeCapStrength: okEval.strength,
    limitingReason,
  };
}

/** Quick picks for a single-salt bottle dosed by weight: mg of anhydrous salt in each gram of the bottle. */
export const SALT_PER_GRAM_PRESETS = [10, 20, 50] as const;

/**
 * Strength (one-liter recipe equivalents) that puts `saltMgPerStockG` mg of anhydrous salt in each
 * gram of the bottle. The anhydrous amount is what stays round; hydrated crystals only weigh more.
 */
export function strengthForSaltMgPerStockG(input: {
  targetMgPerL: number;
  saltMgPerStockG: number;
  totalStockMassG: number;
}): number {
  const { targetMgPerL, saltMgPerStockG, totalStockMassG } = input;
  if (![targetMgPerL, saltMgPerStockG, totalStockMassG].every(value => Number.isFinite(value) && value > 0)) {
    return Number.NaN;
  }
  return saltMgPerStockG * totalStockMassG / targetMgPerL;
}

/**
 * Strongest salt-per-gram bottle (mg of anhydrous salt per gram) that passes the hard checks,
 * chiefly 85% of the dissolving limit. The bottle size does not matter: the concentration is fixed.
 * Returns null when no strength passes.
 */
export function maxSaltMgPerStockG(saltId: string, formIdx: number): number | null {
  const bottleG = 100;
  const passes = (saltMgPerStockG: number) => !checkMassConcentrate({
    strength: saltMgPerStockG * bottleG,
    saltTargets: { [saltId]: 1 },
    formIdxBySaltId: { [saltId]: formIdx },
    totalStockMassG: bottleG,
    fixedConcentration: true,
  }).some(warning => warning.severity === 'error');
  let low = 0;
  let high = 1000;
  if (!passes(0.001)) return null;
  for (let index = 0; index < 48; index += 1) {
    const middle = (low + high) / 2;
    if (passes(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/** A round default that fits under `max`: 10 when it fits, else the largest whole (or one-digit) amount. */
export function defaultSaltMgPerStockG(max: number | null): number | null {
  if (max === null || !(max > 0)) return null;
  if (max >= SALT_PER_GRAM_PRESETS[0]) return SALT_PER_GRAM_PRESETS[0];
  if (max >= 1) return Math.floor(max);
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return Number((Math.floor(max / magnitude) * magnitude).toPrecision(1));
}

export const DISSOLVING_SAFETY_FACTOR = 0.85;
/** Two significant figures below 10 g, so a gypsum limit reads 0.17, not 0.2. */
const limitText = (grams: number) => grams < 10 ? String(Number(grams.toPrecision(2))) : grams.toFixed(1);
export const SLOW_DISSOLVE_THRESHOLD_FACTOR = 0.5;

export function isSolidFormingPairWarning(warning: ConcentrateWarning): boolean {
  // Matches both the raw checkConcentrate messages and the rewritten copy from solidFormingPairCopy.
  return /gypsum|calcium citrate|calcium and carbonate|calcium carbonate|calcite|magnesium and carbonate|magnesium carbonate|magnesium and bicarbonate|magnesium hydroxide|Mg\(OH\)₂/i
    .test(warning.message);
}

function solidFormingPairCopy(warning: ConcentrateWarning): string {
  const source = warning.message;
  if (/gypsum|calcium and sulfate/i.test(source)) {
    return 'Gypsum can form over time, taking calcium and sulfate out of solution. Shake before each dose; settled gypsum may be slow to redissolve.';
  }
  if (/calcium citrate/i.test(source)) {
    return 'Calcium citrate can form over time, taking calcium and citrate out of solution. Shake before each dose; settled solids may be slow to redissolve.';
  }
  if (/magnesium and carbonate|MgCO₃/i.test(source)) {
    return 'Magnesium carbonate can form over time, taking magnesium and alkalinity out of solution. Shake before each dose; settled solids may be slow to redissolve.';
  }
  if (/magnesium and bicarbonate|magnesium hydroxide|Mg\(OH\)₂/i.test(source)) {
    return 'Magnesium hydroxide can form over time, taking magnesium and alkalinity out of solution. Shake before each dose; settled solids may be slow to redissolve.';
  }
  return 'Calcium carbonate can form over time, taking calcium and alkalinity out of solution. Shake before each dose; settled chalk may be slow to redissolve.';
}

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
    const limit = getMassStockDissolvingLimit(row.saltId, formIdx);
    if (limit !== null && limit.limitGPer100MlWater > 0) {
      const safeLimit = limit.safeLimitGPer100GWater;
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

/** Molar masses of the singly charged ions that 1:1 salts share. */
const MONOVALENT_ION_MOLAR_MASS: Partial<Record<string, number>> = {
  sodium: 22.990,
  potassium: 39.098,
  chloride: 35.450,
  bicarbonate: 61.017,
};

/**
 * In a mixed bottle a 1:1 salt (NaHCO₃, KHCO₃, NaCl, KCl) holds less when another salt brings one
 * of its ions: sodium from NaCl pushes NaHCO₃ out of solution. Its ion product (mol per kg of
 * water, every salt counted, crystal water as solvent) must stay under its own product at 85% of
 * saturation. Salts with doubly charged ions stay on the per-salt check: without activity
 * corrections a product would badly overstate how soon they crash out.
 */
export function sharedIonErrors(
  salts: Array<{ saltId: string; physicalMassMg: number }>,
  formIdxBySaltId: Record<string, number>,
  addedWaterG: number,
  fixedConcentration?: boolean,
): ConcentrateWarning[] {
  const rows = salts.flatMap(row => {
    const salt = SALTS.find(item => item.id === row.saltId);
    if (!salt || !Number.isFinite(row.physicalMassMg) || row.physicalMassMg <= 0) return [];
    const form = salt.hydrationForms[saltFormIdx(formIdxBySaltId, row.saltId)] ?? salt.hydrationForms[0];
    const crystalG = row.physicalMassMg / 1000;
    const anhydrousG = form ? crystalG * salt.anhydrousMass / form.molarMass : crystalG;
    return [{ salt, anhydrousG, crystalWaterG: crystalG - anhydrousG }];
  });
  if (rows.length < 2) return [];
  const crystalWaterG = rows.reduce((sum, row) => sum + row.crystalWaterG, 0);
  const solventKg = (addedWaterG + crystalWaterG) / 1000;
  if (!(solventKg > 0)) return [];
  const ionMolal: Record<string, number> = {};
  for (const row of rows) {
    for (const ion of row.salt.ions) {
      const ionMass = MONOVALENT_ION_MOLAR_MASS[ion.ionId];
      if (ionMass) ionMolal[ion.ionId] = (ionMolal[ion.ionId] ?? 0) + row.anhydrousG * ion.fraction / ionMass / solventKg;
    }
  }
  const errors: ConcentrateWarning[] = [];
  for (const row of rows) {
    const ionIds = row.salt.ions.map(ion => ion.ionId);
    if (ionIds.length !== 2 || !ionIds.every(id => MONOVALENT_ION_MOLAR_MASS[id])) continue;
    const limit = getMassStockDissolvingLimit(row.salt.id, 0);
    if (!limit?.reliable) continue;
    const safeMolal = limit.limitGPer100MlWater * limit.safetyFactor * 10 / row.salt.anhydrousMass;
    const ownMolal = row.anhydrousG / row.salt.anhydrousMass / solventKg;
    if (ownMolal > safeMolal) continue; // the per-salt check already reports it
    const product = (ionMolal[ionIds[0]] ?? 0) * (ionMolal[ionIds[1]] ?? 0);
    if (product <= safeMolal ** 2 * (1 + 1e-9)) continue;
    const partners = rows.filter(other => other !== row && other.salt.ions.some(ion => ionIds.includes(ion.ionId)));
    const shared = ionIds.filter(id => partners.some(other => other.salt.ions.some(ion => ion.ionId === id)))
      .map(id => (IONS.find(ion => ion.id === id)?.name ?? id).toLowerCase());
    // Every molality falls with the water, so the product falls with its square.
    const neededWaterG = Math.ceil((solventKg * 1000 * Math.sqrt(product) / safeMolal - crystalWaterG) * 10) / 10;
    errors.push({
      severity: 'error',
      saltNames: [row.salt.name, ...partners.map(other => other.salt.name)],
      message: `${row.salt.name} exceeds 85% of its dissolving limit next to ${partners.map(other => other.salt.name).join(' and ')}, which share${partners.length === 1 ? 's' : ''} its ${shared.join(' and ')}${fixedConcentration ? '' : ` — needs at least ${neededWaterG.toFixed(1)} g of water`}.`,
    });
  }
  return errors;
}

export function checkMassConcentrate(input: {
  strength: number; saltTargets: Record<string, number>; formIdxBySaltId: Record<string, number>; totalStockMassG: number;
  fixedConcentration?: boolean;
  enforceModelCap?: boolean;
}): ConcentrateWarning[] {
  if (Object.entries(input.saltTargets).some(([id, target]) => target > 0 && ['mgoh2', 'caco3'].includes(id)))
    return [{ severity: 'error', saltNames: [], message: 'SodaStream bicarbonate salts require the separate carbonation workflow; do not prepare them as ordinary dropper stocks.' }];
  if (input.enforceModelCap && input.strength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH) {
    return [{
      severity: 'error',
      saltNames: [],
      message: `Recipe strength exceeds the ×${ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH} model cap.`,
    }];
  }
  const salts = recipeStockSaltMasses(input.saltTargets, input.formIdxBySaltId, input.strength);
  const plan = buildMassStockPlan({ totalStockMassG: input.totalStockMassG, salts });
  const minReq = computeMinimumWaterAndBottleG({ salts, formIdxBySaltId: input.formIdxBySaltId });
  if (!plan.valid) {
    const detail = !input.fixedConcentration && minReq.minWaterMassG > 0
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
    )
    .map(warning => isSolidFormingPairWarning(warning)
      ? { ...warning, severity: 'warning' as const, message: solidFormingPairCopy(warning) }
      : warning);
  for (const row of salts) {
    if (!Number.isFinite(row.physicalMassMg) || row.physicalMassMg <= 0) continue;
    const salt = SALTS.find(s => s.id === row.saltId);
    if (!salt) continue;
    const formIdx = input.formIdxBySaltId[row.saltId] ?? salt.defaultFormIdx ?? 0;
    const limit = getMassStockDissolvingLimit(row.saltId, formIdx);
    if (!limit || limit.limitGPer100MlWater <= 0) continue;
    const physicalMassG = row.physicalMassMg / 1000;
    const gPer100GWater = (physicalMassG / plan.waterMassG) * 100;
    const safeLimit = limit.safeLimitGPer100GWater;
    if (gPer100GWater > safeLimit) {
      const neededWaterG = Math.ceil(((physicalMassG * 100) / safeLimit) * 10) / 10;
      const minBottleG = Math.ceil(plan.totalSaltMassMg / 1000 + neededWaterG);
      warnings.push({
        severity: 'error',
        saltNames: [salt.name],
        message: limit.reliable
          ? `${salt.name} exceeds 85% of its dissolving limit at 20 °C (${limitText(gPer100GWater)} vs ${limitText(safeLimit)} g per 100 g water)${input.fixedConcentration ? '' : ` — needs at least ${neededWaterG.toFixed(1)} g of water (smallest bottle: ${minBottleG} g)`}.`
          : `${salt.name} is above the unsupported ceiling of ${limitText(safeLimit)} g per 100 g water (${limitText(gPer100GWater)} g per 100 g water). Reduce the salt amount.`,
      });
    } else if (limit.reliable && gPer100GWater > limit.limitGPer100MlWater * SLOW_DISSOLVE_THRESHOLD_FACTOR) {
      warnings.push({
        severity: 'warning',
        saltNames: [salt.name],
        message: `${salt.name} is above 50% of its dissolving limit in this bottle's water (${limitText(gPer100GWater)} of ${limitText(limit.limitGPer100MlWater)} g per 100 g water) — may dissolve slowly or require gentle warming.`,
      });
    }
    if (!limit.reliable) {
      warnings.push({
        severity: 'warning',
        saltNames: [salt.name],
        message: 'No reliable dissolving limit for this salt. Check that it dissolves completely.',
      });
    }
  }
  warnings.push(...sharedIonErrors(salts, input.formIdxBySaltId, plan.waterMassG, input.fixedConcentration));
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
    checkMassConcentrate({ ...input, strength }).some(isSolidFormingPairWarning);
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
  chalkOnsetDilutionParts: number | null;
  cautions: string[];
  wasClamped: boolean;
  safe: boolean;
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
    totalStockMassG: number;
    doseGPerLiter: number;
    salts: Array<{ saltId: string; physicalMassMg: number }>;
    solidWarnings: string[];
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

  const buildGroupsAt = (parts: number) => baseSaltMassByGroup.map(({ group, targets, baseSaltMassMg }) => {
    const totalStockMassG = group.totalStockMassG;
    // strength: litres of brewing water one bottle doses (sets the dose).
    const strength = totalStockMassG * parts * totalBaseSaltMassMg / (1000 * baseSaltMassMg);
    // The dose's own water ends up in the cup too (1 part concentrate + N parts water),
    // so each bottle carries (N + 1) / N of its salt and the finished cup matches the recipe.
    const effectiveStrength = strength * (parts + 1) / parts;
    const salts = recipeStockSaltMasses(targets, input.formIdxBySaltId, effectiveStrength);
    return {
      id: group.id,
      strength,
      effectiveStrength,
      totalStockMassG,
      doseGPerLiter: totalStockMassG / strength,
      salts: salts.map(salt => ({
        saltId: salt.saltId,
        physicalMassMg: salt.physicalMassMg,
      })),
      saltTargets: targets,
    };
  });

  const isMixingCaution = (warning: ConcentrateWarning) =>
    warning.severity === 'warning' && /above 50% of its dissolving limit/i.test(warning.message);
  const isHardConstraint = (warning: ConcentrateWarning) => warning.severity === 'error';
  const warningsForGroup = (group: { effectiveStrength: number; saltTargets: Record<string, number>; totalStockMassG: number }) => checkMassConcentrate({
    strength: group.effectiveStrength,
    saltTargets: group.saltTargets,
    formIdxBySaltId: input.formIdxBySaltId,
    totalStockMassG: group.totalStockMassG,
  });
  const isChemicallySafeAt = (parts: number) => {
    const unroundedGroups = buildGroupsAt(parts);
    return !unroundedGroups.some(group => group.effectiveStrength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH
      || warningsForGroup(group).some(isHardConstraint));
  };
  const isSafeAt = (parts: number) => {
    if (!isChemicallySafeAt(parts)) return false;
    return buildGroupsAt(parts).every(group => {
      const stock = buildMassStockPlan({ totalStockMassG: group.totalStockMassG, salts: group.salts });
      return stock.valid && !warningsForGroup(group).some(isHardConstraint);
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
  const isOtherPairCheck = (warning: ConcentrateWarning) =>
    isSolidFormingPairWarning(warning) && warning.severity !== 'info';

  let safeCapDilutionParts = maxSafeDilutionParts;
  let safeCapLimitingReason = firstWarning?.saltNames.length
    ? `limited by ${firstWarning.saltNames.join(' + ').toLowerCase()}`
    : nextUnsafeGroups.some(group => group.effectiveStrength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH)
      ? 'limited by ×500 model cap'
      : 'limited by dissolving limit';
  let chalkOnsetDilutionParts: number | null = null;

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
      chalkOnsetDilutionParts = (cLow + cHigh) / 2;
      const chalkCap = Math.max(1, Math.floor(cLow * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR));
      if (chalkCap < safeCapDilutionParts) {
        safeCapDilutionParts = chalkCap;
        safeCapLimitingReason = 'limited by chalk';
      }
    }
  }

  const plannedGroups = buildGroupsAt(dilutionParts);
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
  // Readings are for the finished cup: 1 L of brewing water plus the dose (1 g ≈ 1 mL).
  const finishedLiters = 1 + plannedGroups.reduce((sum, group) => sum + doseGPerLiterFor(group), 0) / 1000;
  for (const saltId of Object.keys(deliveredTargets)) deliveredTargets[saltId] /= finishedLiters;
  const ions = computeIonTotals(deliveredTargets, {}, 1);
  return {
    dilutionParts,
    maxSafeDilutionParts,
    safeCapDilutionParts,
    safeCapLimitingReason,
    limitingReason,
    chalkOnsetDilutionParts,
    cautions: [...new Set(cautions)],
    wasClamped,
    safe,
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
      totalStockMassG: group.totalStockMassG,
      doseGPerLiter: doseGPerLiterFor(group),
      salts: group.salts,
      solidWarnings: warningsForGroup(group)
        .filter(isSolidFormingPairWarning)
        .map(warning => warning.message),
    })),
    totalDoseGPerLiter: plannedGroups.reduce((sum, group) => sum + doseGPerLiterFor(group), 0),
  };
}
