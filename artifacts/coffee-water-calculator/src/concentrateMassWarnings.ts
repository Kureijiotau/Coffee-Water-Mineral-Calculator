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
import { buildMassStockPlan, recipeStockSaltMasses } from './concentrateMass';

export function checkMassConcentrate(input: {
  strength: number; saltTargets: Record<string, number>; formIdxBySaltId: Record<string, number>; totalStockMassG: number;
}): ConcentrateWarning[] {
  if (Object.entries(input.saltTargets).some(([id, target]) => target > 0 && ['mgoh2', 'caco3'].includes(id)))
    return [{ severity: 'error', saltNames: [], message: 'SodaStream bicarbonate salts require the separate carbonation workflow; do not prepare them as ordinary dropper stocks.' }];
  const salts = recipeStockSaltMasses(input.saltTargets, input.formIdxBySaltId, input.strength);
  const plan = buildMassStockPlan({ totalStockMassG: input.totalStockMassG, salts });
  if (!plan.valid) return [{ severity: 'error', saltNames: [], message: plan.reason }];
  // This is solvent-water volume only, NOT stock volume. Reactive-pair tests
  // conservatively use this as their disclosed approximate volume denominator.
  const estimatedSolventWaterMl = plan.waterMassG;
  const warnings = checkConcentrate(Math.max(input.strength, 1.000001), input.saltTargets, input.formIdxBySaltId, estimatedSolventWaterMl)
    .filter(w => !/Measurement|precision|mL.*dose|dosing/i.test(w.message));
  for (const row of salts) {
    const salt = SALTS.find(s => s.id === row.saltId)!;
    const formIdx = input.formIdxBySaltId[row.saltId] ?? salt.defaultFormIdx ?? 0;
    const limit = getSaltSolubilityLimitGPer100Ml(row.saltId, formIdx);
    if (limit !== null && row.physicalMassMg / 1000 / plan.waterMassG * 100 > limit)
      warnings.push({ severity: 'error', saltNames: [salt.name], message: `${salt.name} exceeds its estimated solubility per 100 g water. Reduce strength or increase target stock weight.` });
  }
  warnings.push({ severity: 'info', saltNames: [], message: 'Solubility uses calculated water mass (plain water ≈ 1 g/mL). Reactive-pair/precipitation checks use that solvent volume as a conservative estimate; finished-stock density is not measured.' });
  return warnings;
}
export function recommendMassConcentrateStrength(input: {
  saltTargets: Record<string, number>; formIdxBySaltId: Record<string, number>; totalStockMassG: number; gramsPerDrop: number;
}): number | null {
  if (![input.totalStockMassG, input.gramsPerDrop].every(v => Number.isFinite(v) && v > 0)) return null;
  const concern = (strength: number) => checkMassConcentrate({ ...input, strength }).some(w => w.severity !== 'info');
  if (concern(1)) return null;
  let low = 1;
  let high = Math.min(ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH, Math.floor(input.totalStockMassG * 0.1 / input.gramsPerDrop));
  if (high < 1) return null;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (concern(mid)) high = mid - 1; else low = mid;
  }
  return Math.max(1, Math.floor(low * ALL_IN_ONE_CONCENTRATE_SAFETY_FACTOR));
}

export type DiyRecipeDilutionGroup = {
  id: string;
  saltIds: string[];
  totalStockMassG: number;
};

export type DiyRecipeDilutionPlan = {
  dilutionParts: number;
  maxSafeDilutionParts: number;
  limitingReason: string;
  cautions: string[];
  wasClamped: boolean;
  safe: boolean;
  batchScale: number;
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
      totalStockMassG: baseStockMass * batchScale,
      salts: salts.map(salt => ({
        saltId: salt.saltId,
        physicalMassMg: salt.physicalMassMg,
      })),
      saltTargets: targets,
    };
  });

  const isMixingCaution = (warning: ConcentrateWarning) =>
    warning.severity === 'warning' && warning.message.startsWith('Total dissolved solids at');
  const isHardConstraint = (warning: ConcentrateWarning) =>
    warning.severity !== 'info' && !isMixingCaution(warning);
  const isSafeAt = (parts: number) => buildGroupsAt(parts).every(group => {
    const stock = buildMassStockPlan({ totalStockMassG: group.totalStockMassG, salts: group.salts });
    if (!stock.valid || group.strength > ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH) return false;
    return !checkMassConcentrate({
      strength: group.strength,
      saltTargets: group.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: group.totalStockMassG,
    }).some(isHardConstraint);
  });

  const maxByModelStrength = Math.min(...baseSaltMassByGroup.map(({ group, baseSaltMassMg }) =>
    ALL_IN_ONE_CONCENTRATE_MAX_STRENGTH * 1000 * baseSaltMassMg / (group.totalStockMassG * totalBaseSaltMassMg),
  ));
  const searchHigh = Math.max(1, Math.min(1_000_000, Math.floor(maxByModelStrength)));
  let low = 0;
  let high = searchHigh;
  while (low < high) {
    const midpoint = Math.ceil((low + high) / 2);
    if (isSafeAt(midpoint)) low = midpoint;
    else high = midpoint - 1;
  }
  const maxSafeDilutionParts = low;
  const requestedParts = Number.isFinite(input.dilutionParts) && input.dilutionParts > 0
    ? Math.round(input.dilutionParts)
    : 1;
  const dilutionParts = maxSafeDilutionParts > 0
    ? Math.min(Math.max(1, requestedParts), maxSafeDilutionParts)
    : 1;
  const wasClamped = dilutionParts !== requestedParts;
  const safe = maxSafeDilutionParts > 0 && isSafeAt(dilutionParts);
  const nextUnsafeParts = maxSafeDilutionParts + 1;
  const nextWarnings = buildGroupsAt(nextUnsafeParts).flatMap(group =>
    checkMassConcentrate({
      strength: group.strength,
      saltTargets: group.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: group.totalStockMassG,
    }).filter(isHardConstraint),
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

  const initialGroups = buildGroupsAt(dilutionParts);
  const minimumSaltMassMg = Number.isFinite(input.minimumSaltMassMg) && (input.minimumSaltMassMg ?? 0) > 0
    ? input.minimumSaltMassMg!
    : 100;
  const batchScale = input.scaleSmallSaltBatch
    ? Math.max(1, ...initialGroups.flatMap(group => group.salts.map(salt =>
      minimumSaltMassMg / salt.physicalMassMg,
    )))
    : 1;
  const plannedGroups = buildGroupsAt(dilutionParts, batchScale);
  const cautions = plannedGroups.flatMap(group =>
    checkMassConcentrate({
      strength: group.effectiveStrength,
      saltTargets: group.saltTargets,
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: group.totalStockMassG,
    }).filter(isMixingCaution).map(() =>
      `Caution at 1 part to ${dilutionParts} parts water: this bottle may dissolve slowly or require heat. A weaker stock will mix more readily.`,
    ),
  );
  const doseGPerLiterFor = (group: (typeof plannedGroups)[number]) => {
    const targetSaltMassMg = recipeStockSaltMasses(group.saltTargets, input.formIdxBySaltId, 1)
      .reduce((sum, salt) => sum + salt.physicalMassMg, 0);
    const stockSaltMassMg = group.salts.reduce((sum, salt) => sum + salt.physicalMassMg, 0);
    return group.totalStockMassG * targetSaltMassMg / stockSaltMassMg;
  };
  const ions = computeIonTotals(activeTargets, {}, 1);
  return {
    dilutionParts,
    maxSafeDilutionParts,
    limitingReason,
    cautions: [...new Set(cautions)],
    wasClamped,
    safe,
    batchScale,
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
    })),
    totalDoseGPerLiter: plannedGroups.reduce((sum, group) => sum + doseGPerLiterFor(group), 0),
  };
}
