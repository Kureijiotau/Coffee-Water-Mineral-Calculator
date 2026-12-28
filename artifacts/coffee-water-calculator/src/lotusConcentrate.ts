import { SALTS, getMassStockDissolvingLimit, type IonId } from './waterData';
import {
  LOTUS_RECIPES,
  lotusIonTargetsExact,
  type LotusRecipe,
} from './lotusRecipes';

export type LotusDropperStyle = 'round' | 'straight';
export type LotusDropperId = 'magnesium' | 'calcium' | 'potassium' | 'sodium' | 'bonus-epsom';
export interface LotusDropperCalibration {
  dropsInput: string;
  weightInput: string;
  style?: LotusDropperStyle;
}

export type LotusStyleCalibrationInputs = Partial<
  Record<LotusDropperStyle, LotusDropperCalibration>
>;

export interface LotusCalibrationLegacyCandidate {
  id: string;
  label: string;
  calibration: LotusDropperCalibration;
}

export interface LotusCalibrationMigration {
  calibrations: LotusStyleCalibrationInputs;
  conflicts: Partial<Record<LotusDropperStyle, LotusCalibrationLegacyCandidate[]>>;
  unassigned: LotusCalibrationLegacyCandidate[];
  legacyInputs: Record<string, LotusDropperCalibration>;
}

export const LOTUS_BREW_VOLUME_ML = 450;
export const LOTUS_BOTTLE_VOLUME_ML = 59;
// Fallback for per-drop estimates when a user has not measured their own tip.
export const LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML = 20;
/**
 * Published average drop masses, converted to mg. The Round value is from
 * Lotus's drop-weight study; the Straight value is from its product page.
 * These support a mass-balance estimate but do not disclose exact stock
 * concentrations or salt hydration forms.
 */
export const LOTUS_SOURCE_DROP_MASS_MG: Record<LotusDropperStyle, number> = {
  round: 71.6,
  straight: 40,
};
export const LOTUS_STYLE_FACTORS: Record<LotusDropperStyle, number> = {
  round: 0.56,
  straight: 1,
};

type LotusDropperDefinition = {
  id: LotusDropperId;
  label: string;
  saltId: string;
  ionId: IonId;
  inputKey: keyof LotusRecipe['publishedInputs'];
  isBonus?: boolean;
};

export const LOTUS_DROPPER_DEFINITIONS: LotusDropperDefinition[] = [
  { id: 'magnesium', label: 'Magnesium', saltId: 'mgcl2', ionId: 'magnesium', inputKey: 'magnesium' },
  { id: 'calcium', label: 'Calcium', saltId: 'cacl2', ionId: 'calcium', inputKey: 'calcium' },
  { id: 'potassium', label: 'Potassium', saltId: 'khco3', ionId: 'potassium', inputKey: 'potassium' },
  { id: 'sodium', label: 'Sodium', saltId: 'nahco3', ionId: 'sodium', inputKey: 'sodium' },
  { id: 'bonus-epsom', label: 'Bonus Epsom', saltId: 'mgso4', ionId: 'magnesium', inputKey: 'magnesium', isBonus: true },
];

export function lotusMeasuredDropsPerMl(
  calibration?: LotusDropperCalibration,
): number | null {
  const drops = Number(calibration?.dropsInput);
  const waterWeight = Number(calibration?.weightInput);
  if (
    !Number.isFinite(drops)
    || drops <= 0
    || !Number.isFinite(waterWeight)
    || waterWeight <= 0
  ) {
    return null;
  }
  return drops / waterWeight;
}

export function hasAnyDiyDropperCalibration(
  calibrations: LotusStyleCalibrationInputs | undefined,
): boolean {
  return (['straight', 'round'] as const).some(
    style => lotusMeasuredDropsPerMl(calibrations?.[style]) !== null,
  );
}

export function getDiyDropperRateForStyle(
  style: LotusDropperStyle,
  nominalStraightDropsPerMl: number,
  calibrations?: Partial<Record<LotusDropperStyle, LotusDropperCalibration>>,
): number {
  return lotusMeasuredDropsPerMl(calibrations?.[style])
    ?? lotusDropsPerMl(style, nominalStraightDropsPerMl);
}

export type DiyDropperCalibrationResolution = {
  calibration: LotusDropperCalibration | null;
  dropsPerMl: number;
  source: 'guide' | 'manual' | 'assumed' | 'awaiting-guide';
};

export function resolveDiyDropperCalibration(
  style: LotusDropperStyle,
  guideCalibrations: Partial<Record<LotusDropperStyle, LotusDropperCalibration>> | undefined,
  manualCalibration: LotusDropperCalibration | undefined,
  nominalStraightDropsPerMl: number,
): DiyDropperCalibrationResolution {
  const savedCalibration = guideCalibrations?.[style];
  const savedRate = lotusMeasuredDropsPerMl(savedCalibration);
  if (savedCalibration && savedRate !== null) {
    return {
      calibration: savedCalibration,
      dropsPerMl: getDiyDropperRateForStyle(style, nominalStraightDropsPerMl, guideCalibrations),
      source: 'guide',
    };
  }

  const hasAnyGuideCalibration = Object.values(guideCalibrations ?? {}).some(
    calibration => lotusMeasuredDropsPerMl(calibration) !== null,
  );
  if (hasAnyGuideCalibration) {
    return {
      calibration: null,
      dropsPerMl: lotusDropsPerMl(style, nominalStraightDropsPerMl),
      source: 'awaiting-guide',
    };
  }

  const manualRate = lotusMeasuredDropsPerMl(manualCalibration);
  if (manualCalibration && manualRate !== null) {
    return { calibration: manualCalibration, dropsPerMl: manualRate, source: 'manual' };
  }

  return {
    calibration: null,
    dropsPerMl: lotusDropsPerMl(style, nominalStraightDropsPerMl),
    source: 'assumed',
  };
}

function calibrationSignature(calibration: LotusDropperCalibration): string {
  const measuredRate = lotusMeasuredDropsPerMl(calibration);
  if (measuredRate !== null) {
    return `valid:${measuredRate}`;
  }
  return `partial:${calibration.dropsInput.trim()}:${calibration.weightInput.trim()}`;
}

function lotusCalibrationCandidate(
  id: string,
  calibration: LotusDropperCalibration,
): LotusCalibrationLegacyCandidate {
  return {
    id,
    label: LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.id === id)?.label ?? id,
    calibration,
  };
}

export function migrateLotusCalibrationInputs(
  inputs: Record<string, LotusDropperCalibration>,
): LotusCalibrationMigration {
  const calibrations: LotusStyleCalibrationInputs = {};
  const conflicts: LotusCalibrationMigration['conflicts'] = {};
  const unassigned: LotusCalibrationLegacyCandidate[] = [];
  const legacyInputs: Record<string, LotusDropperCalibration> = {};
  const candidatesByStyle: Record<LotusDropperStyle, LotusCalibrationLegacyCandidate[]> = {
    round: [],
    straight: [],
  };

  for (const [id, calibration] of Object.entries(inputs)) {
    if (id === 'round' || id === 'straight') {
      calibrations[id] = { ...calibration, style: id };
      continue;
    }

    const candidate = lotusCalibrationCandidate(id, calibration);
    legacyInputs[id] = calibration;
    if (calibration.style === 'round' || calibration.style === 'straight') {
      candidatesByStyle[calibration.style].push(candidate);
    } else {
      unassigned.push(candidate);
    }
  }

  for (const style of ['round', 'straight'] as const) {
    if (calibrations[style]) continue;
    const candidates = candidatesByStyle[style];
    if (candidates.length === 0) continue;

    const validCandidates = candidates.filter(
      candidate => lotusMeasuredDropsPerMl(candidate.calibration) !== null,
    );
    const comparableCandidates = validCandidates.length > 0
      ? validCandidates
      : candidates;
    const signatures = new Set(
      comparableCandidates.map(candidate => calibrationSignature(candidate.calibration)),
    );

    if (signatures.size === 1) {
      const selected = comparableCandidates[0];
      calibrations[style] = { ...selected.calibration, style };
      for (const candidate of comparableCandidates) {
        delete legacyInputs[candidate.id];
      }
    } else {
      conflicts[style] = comparableCandidates;
    }
  }

  return { calibrations, conflicts, unassigned, legacyInputs };
}

function sourceInputMultiplier(dropperId: LotusDropperId): number {
  return dropperId === 'potassium' || dropperId === 'sodium' ? 2 : 1;
}

export function lotusStyleFactor(style: LotusDropperStyle): number {
  return LOTUS_STYLE_FACTORS[style];
}

export function lotusDropsPerMl(
  style: LotusDropperStyle,
  straightDropsPerMl = LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
): number {
  const safeStraightDropsPerMl = Number.isFinite(straightDropsPerMl) && straightDropsPerMl > 0
    ? straightDropsPerMl
    : LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML;
  return safeStraightDropsPerMl * lotusStyleFactor(style);
}

export function lotusStraightBaselineFromMeasuredRate(
  measuredDropsPerMl: number,
  measuredStyle: LotusDropperStyle,
  fallback = LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
): number {
  const safeFallback = Number.isFinite(fallback) && fallback > 0
    ? fallback
    : LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML;
  return Number.isFinite(measuredDropsPerMl) && measuredDropsPerMl > 0
    ? measuredDropsPerMl / lotusStyleFactor(measuredStyle)
    : safeFallback;
}

export function lotusPublishedDrops(
  recipe: LotusRecipe,
  style: LotusDropperStyle,
): Record<LotusDropperId, number> {
  const styleFactor = lotusStyleFactor(style);
  const volumeFactor = LOTUS_BREW_VOLUME_ML / 4500;
  return Object.fromEntries(
    LOTUS_DROPPER_DEFINITIONS.filter(dropper => !dropper.isBonus).map(dropper => [
      dropper.id,
      Math.round(
        Number(recipe.publishedInputs[dropper.inputKey] ?? 0)
        * sourceInputMultiplier(dropper.id)
        * volumeFactor
        * styleFactor,
      ),
    ]),
  ) as Record<LotusDropperId, number>;
}

function hydrationIonFraction(saltId: string, ionId: IonId): number {
  const salt = SALTS.find(item => item.id === saltId);
  if (!salt) return 0;
  const form = salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
  const anhydrousFraction = salt.ions.find(contribution => contribution.ionId === ionId)?.fraction ?? 0;
  return anhydrousFraction * salt.anhydrousMass / form.molarMass;
}

function lotusSaltToWaterRatio(saltMgPerDrop: number, style: LotusDropperStyle): number {
  const waterMgPerDrop = LOTUS_SOURCE_DROP_MASS_MG[style] - saltMgPerDrop;
  if (!Number.isFinite(waterMgPerDrop) || waterMgPerDrop <= 0) {
    throw new RangeError(`Inferred salt mass must be below the published ${style} drop mass.`);
  }
  return saltMgPerDrop / waterMgPerDrop;
}

export interface LotusStockPlan {
  id: LotusDropperId;
  isBonus: boolean;
  label: string;
  saltId: string;
  saltName: string;
  saltFormula: string;
  hydrationForm: string;
  hydrationMolarMass: number;
  ionId: IonId;
  dropsPerMl: number;
  /** mg of salt per g of added water. */
  saltMgPerMl: number;
  /** mg of salt per g of finished stock (salt + water), which is what a drop carries. */
  saltMgPerStockG: number;
  saltMgPerDrop: number;
  ionPpmPerDrop: number;
  lotusReferenceSaltMgPerDrop: number;
  lotusReferenceIonPpmPerDrop: number;
  stockVolumeMl: number;
  saltMassMg: number;
  saltMassG: number;
}

/**
 * Estimate stock strength from Lotus's published average drop masses and
 * recipe outputs. Average the Straight and Round salt:water mass ratios so
 * user calibration and active tip style cannot change the salt mass to weigh.
 */
export function lotusStockPlan(
  dropper: typeof LOTUS_DROPPER_DEFINITIONS[number],
  style: LotusDropperStyle,
  stockVolumeMl = LOTUS_BOTTLE_VOLUME_ML,
  straightDropsPerMl = LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
): LotusStockPlan {
  const salt = SALTS.find(item => item.id === dropper.saltId) ?? SALTS[0];
  const form = salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
  const ionFraction = hydrationIonFraction(dropper.saltId, dropper.ionId);
  const sourceIonFactor = lotusIonTargetsExact({ magnesium: 1, calcium: 1, potassium: 1, sodium: 1 })[dropper.inputKey];
  const safeStockVolumeMl = Number.isFinite(stockVolumeMl) && stockVolumeMl > 0 ? stockVolumeMl : LOTUS_BOTTLE_VOLUME_ML;
  const dropsPerMl = lotusDropsPerMl(style, straightDropsPerMl);
  const sourceStraightDrops = sourceInputMultiplier(dropper.id)
    * (LOTUS_BREW_VOLUME_ML / 4500);
  const sourceIonMgPerDrop = sourceStraightDrops > 0
    ? sourceIonFactor * (LOTUS_BREW_VOLUME_ML / 1000) / sourceStraightDrops
    : 0;
  const sourceSaltMgPerDrop = ionFraction > 0 ? sourceIonMgPerDrop / ionFraction : 0;
  const lotusReferenceSaltMgPerDrop = sourceSaltMgPerDrop / lotusStyleFactor(style);
  const lotusReferenceIonPpmPerDrop = sourceIonMgPerDrop
    / (LOTUS_BREW_VOLUME_ML / 1000)
    / lotusStyleFactor(style);
  const sourceRoundSaltMgPerDrop = sourceSaltMgPerDrop / lotusStyleFactor('round');
  const lotusModelRatio = (
    lotusSaltToWaterRatio(sourceSaltMgPerDrop, 'straight')
    + lotusSaltToWaterRatio(sourceRoundSaltMgPerDrop, 'round')
  ) / 2;
  // A DIY bottle must stay dissolved: the Lotus-model sodium (baking soda) ratio is above what
  // dissolves at 20 °C, so it is held to 85% of the limit, like every DIY bottle.
  const safeGPer100GWater = getMassStockDissolvingLimit(dropper.saltId, salt.defaultFormIdx ?? 0)?.safeLimitGPer100GWater;
  const saltToWaterRatio = safeGPer100GWater !== undefined && Number.isFinite(safeGPer100GWater)
    ? Math.min(lotusModelRatio, safeGPer100GWater / 100)
    : lotusModelRatio;
  // The target volume field is used as grams of water in the mixing steps, so
  // saltMgPerMl is mg of salt per g of added water (about 1 g per mL).
  const saltMgPerMl = saltToWaterRatio * 1000;
  const saltMassMg = saltMgPerMl * safeStockVolumeMl;
  // A drop is finished stock (salt + water), so per-drop values use mg per g of stock.
  const saltMgPerStockG = saltToWaterRatio / (1 + saltToWaterRatio) * 1000;
  const saltMgPerDrop = dropsPerMl > 0 ? saltMgPerStockG / dropsPerMl : 0;
  const ionMgPerDrop = saltMgPerDrop * ionFraction;
  const ionPpmPerDrop = ionMgPerDrop / (LOTUS_BREW_VOLUME_ML / 1000);

  return {
    id: dropper.id,
    isBonus: Boolean(dropper.isBonus),
    label: dropper.label,
    saltId: dropper.saltId,
    saltName: salt.name,
    saltFormula: salt.formula,
    hydrationForm: form.label,
    hydrationMolarMass: form.molarMass,
    ionId: dropper.ionId,
    dropsPerMl,
    saltMgPerMl,
    saltMgPerStockG,
    saltMgPerDrop,
    ionPpmPerDrop,
    lotusReferenceSaltMgPerDrop,
    lotusReferenceIonPpmPerDrop,
    stockVolumeMl: safeStockVolumeMl,
    saltMassMg,
    saltMassG: saltMassMg / 1000,
  };
}

/**
 * Homemade stock, in total finished grams. Source ratios are salt/water,
 * so converting to total mass requires r/(1+r), not treating total as water.
 * Commercial recipe references above deliberately remain unchanged.
 */
export function lotusMassStockPlan(dropper: LotusDropperDefinition, totalStockMassG: number) {
  if (!Number.isFinite(totalStockMassG) || totalStockMassG <= 0)
    return { valid: false as const, reason: 'Enter a positive finished stock weight.' };
  const reference = lotusStockPlan(dropper, 'straight', 100);
  const ratio = reference.saltMassG / 100;
  const saltMassG = totalStockMassG * ratio / (1 + ratio);
  const waterMassG = totalStockMassG - saltMassG;
  const salt = SALTS.find(s => s.id === dropper.saltId)!;
  return { valid: true as const, saltMassG, waterMassG, totalStockMassG,
    saltMgPerStockG: saltMassG * 1000 / totalStockMassG,
    anhydrousEquivalentMassMg: saltMassG * 1000 * salt.anhydrousMass / reference.hydrationMolarMass };
}

export type LotusRecipeStockId = 'magnesium' | 'calcium' | 'potassium' | 'sodium';

export interface LotusStockDropMeasurement {
  dropsInput: string;
  weightInput: string;
}

export type LotusRecipeDropMassSource = 'stock-measurement' | 'calibration' | 'default-rate';

export function lotusMeasuredStockDropMassG(
  measurement?: LotusStockDropMeasurement,
): number | null {
  const drops = Number(measurement?.dropsInput);
  const weightG = Number(measurement?.weightInput);
  if (
    !measurement
    || measurement.dropsInput.trim() === ''
    || measurement.weightInput.trim() === ''
    || !Number.isFinite(drops)
    || drops <= 0
    || !Number.isFinite(weightG)
    || weightG <= 0
  ) return null;
  return weightG / drops;
}

export interface LotusDiyRecipeDosePlan {
  counts: Record<LotusRecipeStockId, number>;
  dropMassSource: LotusRecipeDropMassSource | 'mixed';
  stockDropMassSources: Record<LotusRecipeStockId, LotusRecipeDropMassSource>;
}

/**
 * Extrapolate a published Lotus ion target into whole drops of Watermancer's
 * modeled DIY stocks. Each valid finished-stock measurement is preferred, then
 * the calibrated plain-water drop, then the tip's default drop rate: the same
 * drop the bottle cards and the mixer use, so the counts and the mixer agree.
 */
export function calculateLotusDiyRecipeDoses(
  recipe: LotusRecipe,
  style: LotusDropperStyle,
  brewVolumeMl: number,
  calibration?: LotusDropperCalibration,
  stockMeasurements?: Partial<Record<LotusRecipeStockId, LotusStockDropMeasurement>>,
  fallbackStraightDropsPerMl = LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
): LotusDiyRecipeDosePlan {
  if (!Number.isFinite(brewVolumeMl) || brewVolumeMl <= 0) {
    throw new RangeError('Brew-water volume must be a positive finite number.');
  }

  const measuredDropsPerMl = lotusMeasuredDropsPerMl(calibration);
  const hasCalibration = measuredDropsPerMl !== null;
  const dropMassG = hasCalibration
    ? 1 / measuredDropsPerMl
    : 1 / lotusDropsPerMl(style, fallbackStraightDropsPerMl);
  const targetIons = lotusIonTargetsExact(recipe.publishedInputs);
  const counts: Record<LotusRecipeStockId, number> = {
    magnesium: 0,
    calcium: 0,
    potassium: 0,
    sodium: 0,
  };
  const stockDropMassSources: Record<LotusRecipeStockId, LotusRecipeDropMassSource> = {
    magnesium: hasCalibration ? 'calibration' : 'default-rate',
    calcium: hasCalibration ? 'calibration' : 'default-rate',
    potassium: hasCalibration ? 'calibration' : 'default-rate',
    sodium: hasCalibration ? 'calibration' : 'default-rate',
  };

  for (const dropper of LOTUS_DROPPER_DEFINITIONS) {
    if (dropper.isBonus) continue;
    const stockPlan = lotusMassStockPlan(dropper, 1);
    if (!stockPlan.valid) {
      throw new Error(`Unable to calculate the ${dropper.label} DIY stock strength.`);
    }

    const targetIonMg = targetIons[dropper.inputKey] * (brewVolumeMl / 1000);
    const measurement = stockMeasurements?.[dropper.id as LotusRecipeStockId];
    const measuredStockDropMassG = lotusMeasuredStockDropMassG(measurement);
    const activeDropMassG = measuredStockDropMassG ?? dropMassG;
    const stockId = dropper.id as LotusRecipeStockId;
    if (measuredStockDropMassG !== null) stockDropMassSources[stockId] = 'stock-measurement';
    if (targetIonMg <= 0) continue;

    const ionFraction = hydrationIonFraction(dropper.saltId, dropper.ionId);
    const ionMgPerDrop = stockPlan.saltMgPerStockG * activeDropMassG * ionFraction;
    if (!Number.isFinite(ionMgPerDrop) || ionMgPerDrop <= 0) {
      throw new Error(`Unable to calculate the ${dropper.label} DIY stock dose.`);
    }
    counts[stockId] = Math.round(targetIonMg / ionMgPerDrop);
  }

  const uniqueSources = new Set(Object.values(stockDropMassSources));
  return {
    counts,
    dropMassSource: uniqueSources.size === 1 ? [...uniqueSources][0] : 'mixed',
    stockDropMassSources,
  };
}

export function lotusCalibratedStockPlan(
  dropper: typeof LOTUS_DROPPER_DEFINITIONS[number],
  style: LotusDropperStyle,
  stockVolumeMl: number,
  fallbackStraightDropsPerMl: number,
  calibration?: LotusDropperCalibration,
): LotusStockPlan {
  const measuredDropsPerMl = lotusMeasuredDropsPerMl(calibration) ?? 0;
  const referencePlan = lotusStockPlan(dropper, style, stockVolumeMl, fallbackStraightDropsPerMl);
  if (measuredDropsPerMl <= 0 || referencePlan.dropsPerMl <= 0) return referencePlan;

  // The tip style and its calibration identify the physical drop size. They
  // must not change the chemistry of the stock bottle or the salt mass to
  // weigh. Adjust only the per-drop values to match the measured drop rate.
  const saltMgPerDrop = referencePlan.saltMgPerStockG / measuredDropsPerMl;
  const ionFraction = hydrationIonFraction(dropper.saltId, dropper.ionId);
  return {
    ...referencePlan,
    dropsPerMl: measuredDropsPerMl,
    saltMgPerDrop,
    ionPpmPerDrop: saltMgPerDrop * ionFraction / (LOTUS_BREW_VOLUME_ML / 1000),
  };
}

export function lotusRecipeDosing(
  recipe: LotusRecipe,
  style: LotusDropperStyle,
): Record<LotusDropperId, number> {
  return lotusPublishedDrops(recipe, style);
}

export function lotusRecipeById(id: string): LotusRecipe {
  return LOTUS_RECIPES.find(recipe => recipe.id === id) ?? LOTUS_RECIPES[0];
}