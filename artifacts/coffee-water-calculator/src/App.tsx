import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DependencyList, type ReactNode, type SVGProps } from 'react';
import { createPortal } from 'react-dom';
import { ConcentrateGoalCards } from './ConcentrateGoalCards';
import pepeImage from '@assets/ez_1785735003821.png';
import roundedDropperImage from '@assets/rounded_1786763676557.jpg';
import straightDropperImage from '@assets/straight_1786763676557.jpg';
import watermancerMarkImage from '@assets/image_1787373159788.png';
import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import robertAsamiLogo from '@assets/robert-asami-logo-transparent.png';
import kappMemeGif from '@assets/Kapp_1787058386404.gif';
import kappMemeLastFrame from '@assets/Kapp_1787058386404_last.png';
import { Droplet, FlaskConical, Gauge, Info, AlertTriangle, Scale, Download, Check, Save, Share2, Upload, Import, Trash2, Layers, X, RotateCcw, Plus, Minus, ListChecks, Sparkles, Pin, PinOff, BottleWine, Beaker, Pipette, Ruler, Calculator as CalculatorIcon, Coffee, ChevronDown, ChevronLeft, Pencil, ScanLine, CircleHelp } from 'lucide-react';
import { GiSaltShaker } from 'react-icons/gi';
import { SiDiscord } from 'react-icons/si';
import {
  SALTS, MEME_SALT_IDS, IONS, ACTIVE_ION_IDS, ION_MAP, AIKI_DEFAULT_PROFILE, WATERMANCER_SENSORY_PROFILE, RECIPES, CACO3_FACTOR, WATERMANCER_SALT_ORDER, classifyIon, computeSaltMg, computeSaltTargetPpm,
  computeIonTotals, computeSaltIonPpmTotal, computeSupplementalIonTotals, computeNaClTargetForSodiumGap, computeGH, computeKH, checkConcentrate, getSaltSolubilityLimitGPer100Ml, findStrongestSafeConcentrateStrength, findRecommendedAllInOneConcentrateStrength, findConcentrateLimitingConstraint, splitIntoStockGroups, getSaltColorTokens, CONCENTRATE_MINIMUM_DOSE_LITERS, CONCENTRATE_MINIMUM_WHOLE_DROPS,
  SUPPLEMENTAL_ION_MAP, type IonId, type SupplementalIonId, type TrafficLevel, type WaterProfile, type RangeSet,
  type SaltRecipe, type SaltRecipeEntry, type ConcentrateWarning, type StockGroup,
} from '@/waterData';
import {
  loadSavedRecipes, saveSavedRecipes, serializeRecipeFile, parseRecipeFile, newRecipeId, recipeFilenameSlug,
} from '@/recipes';
import { loadLocalWaters, saveLocalWaters, newLocalWaterId, type LocalWater, type WaterMetadata } from '@/localWaters';
import type { Week1Recipe } from './Week1Guide';
import {
  ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP,
  ROBERT_ASAMI_WEEK1_SALT_RECIPES,
} from './week1GuideRecipes';
import BrewerPrepMethodSelector, { type BrewerPrepMethod } from './BrewerPrepMethodSelector';
import { DeferredPanelBoundary, DeferredPanelFallback } from './components/DeferredPanelBoundary';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { StableNumberInput } from './components/StableNumberInput';
import { ConcentrateGuidedTour, type ConcentrateTourCloseReason } from './ConcentrateGuidedTour.tsx';
import { GuidedTourIllustration } from './GuidedTourIllustration';
import SaltUnitsExplainer from './SaltUnitsExplainer';
import {
  getCalculatorTourSteps,
  getCalculatorTourLabel,
  hasSeenCalculatorTour,
  rememberCalculatorTour,
  type CalculatorTourMode,
} from './calculatorGuidedTour';
import MilligramTooltip, { MilligramTooltipText, formatMilligramsAsGrams } from './MilligramTooltip';
import WatermancerIonCrafting from './WatermancerIonCrafting';
import {
  createVolumeInputValues,
  US_GALLON_IN_LITERS,
  updateVolumeInputValue,
  volumeInputToLiters,
  type VolumeUnit,
} from './volumeUnits';
export { US_GALLON_IN_LITERS, type VolumeUnit } from './volumeUnits';
import {
  HardnessCard as SharedHardnessCard,
  SimpleMetricCard as SharedSimpleMetricCard,
  TdsCard as SharedTdsCard,
} from './components/MetricCards';
import {
  loadProfiles, saveProfiles, saveActiveProfileId, PROFILES_KEY,
  saveNerdLevel, loadCalculatorMode, saveCalculatorMode,
  type NerdLevel,
  type CalculatorMode,
} from '@/profiles';
import {
  createWaterPlan,
  isAutoSavedWaterPlan,
  isValidWaterPlan,
  resolveWaterPlanCalculatorMode,
  loadWaterPlans,
  parseWaterRecipeFile,
  parseWaterPlanFile,
  saveWaterPlans,
  serializeWaterRecipeFile,
  serializeWaterPlanFile,
  type WaterPlan,
  type WaterPlanConcentrateSnapshot,
  type WaterPlanSnapshot,
  type WaterRecipeProfileShare,
  WATER_PLAN_AUTOSAVE_NAME,
} from './waterPlans';
import {
  createWatermancerProfile, loadWatermancerProfiles, saveWatermancerProfiles, WATERMANCER_PROFILES_STORAGE_KEY,
  hasWatermancerFinalReadingDrift, overwriteWatermancerProfileWithFinalReadings,
  type IonicTargetValues, type WatermancerProfile,
} from './watermancerProfiles';
import {
  deduplicateWatermancerProfiles,
  mergeProfileCollections,
  mergeWatermancerProfileCollections,
  remapSavedWatermancerTargetSource,
  sameProfileCollection,
} from './profileSync';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  getAccountSyncStorageKey,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
  withDiyLotusCalibration,
  type DiyConcentrateStoredInputs,
} from './accountSyncStorage';
import {
  createDefaultConcentrateWorkspaceState,
  readConcentrateWorkspaceState,
  type ConcentrateGoal,
  type ConcentrateRecipeHandoff,
  type ConcentrateWorkspaceStateV1,
  type FixedBottleVolumeMl,
} from './concentrateWorkspaceState';
import { WatermancerCompactReadings } from './WatermancerCompactReadings';
import { WatermancerIonRelationshipDisplay } from './WatermancerIonRelationshipDisplay';
import { WatermancerCustomIonRatio } from './WatermancerCustomIonRatio.tsx';
import { WatermancerBicarbonateEquivalent } from './WatermancerBicarbonateEquivalent';
import { WatermancerMetricSummary, type WatermancerMetricSource } from './WatermancerMetricSummary';
import {
  computeWatermancerMetricValues,
  hasModeledWatermancerIons,
  resolveWatermancerRecipeAnalysis,
  type WatermancerMetricValues,
} from './watermancerMetricValues';
import { createIonRatioDraftFromTargets, DEFAULT_ION_RATIO_DRAFT, mergeDirectIonTargets, type IonRatioDraft } from './ionRatios';
import {
  advanceCustomIonRatioPair,
  DEFAULT_CUSTOM_ION_RATIO_PAIR,
  loadCustomIonRatioPair,
  normalizeCustomIonRatioPair,
  saveCustomIonRatioPair,
} from './watermancerCustomIonRatio';
import {
  DEFAULT_WATERMANCER_STRENGTH_PERCENT,
  normalizeWatermancerStrengthPercent,
  scaleWatermancerTargets,
  unscaleWatermancerTargets,
  watermancerTargetStrengthMultiplier,
} from './watermancerTargetScaling';
import {
  buildRecipeCardAdditionalIonRows,
  embedWaterRecipeJsonInPng,
  extractWaterRecipeJsonFromPng,
  buildRecipeShareCardSvg,
  createRecipeShareCardModel,
  getRecipeImageMimeType,
  isPngImageBytes,
  rasterizeRecipeShareCard,
  RECIPE_CARD_ANION_ION_IDS,
  RECIPE_CARD_CATION_ION_IDS,
  type RecipeCardAdditionalIonRow,
} from './waterRecipeImage';
import { ROBERT_ASAMI_RECIPES, type ExternalRecipe } from './externalRecipes';
import { WATERING_HOLE_WATER_RECIPES, type WateringHoleWaterRecipe } from './wateringHoleWaterRecipes';
import { LOTUS_RECIPES, type LotusRecipe, lotusIonTargetsForWatermancer } from './lotusRecipes';
import {
  getOptionalSaltRecipeGroup,
  getOptionalSaltRecipes,
  getOptionalSaltSilicaTargetPpm,
} from './optionalSaltRecipes';
import { buildBrewerSaltGroups, type BrewerSaltGroupId } from './brewerSaltGroups';
import { LotusInlineStockPreparation } from './LotusInlineStockPreparation';
import { readConcentrateStockRecord, type MassConcentratePlanSnapshot } from './concentrateStockStorage';
import {
  getDiyDropperRateForStyle,
  resolveDiyDropperCalibration,
  LOTUS_BREW_VOLUME_ML,
  LOTUS_BOTTLE_VOLUME_ML,
  LOTUS_DROPPER_DEFINITIONS,
  LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
  lotusCalibratedStockPlan,
  lotusDropsPerMl,
  lotusMeasuredDropsPerMl,
  migrateLotusCalibrationInputs,
  type LotusCalibrationLegacyCandidate,
  type LotusCalibrationMigration,
  type LotusDropperCalibration,
  type LotusDropperId,
  type LotusDropperStyle,
} from './lotusConcentrate';
import { EMPIRICAL_WATERS } from './empiricalWaters';
// Explicit extension: on case-insensitive file systems (Windows, macOS) './WaterMixer'
// would resolve to waterMixer.ts before WaterMixer.tsx.
import type { WaterMixerDatabaseWater, WaterMixerSavedSource } from './WaterMixer.tsx';
import { saltRecipeToWaterMixerSource } from './waterMixerRecipeSources';
import { buildWaterTastingProfileOptions } from './waterTasting';
import { readWaterMixerImportFile, type WaterMixerImportResult } from './waterMixerImport';
import {
  recipeCardIonTargets,
  recipeCardRecord,
  recipeCardSaltRecipe,
  scanRecipeCardImage,
} from './recipeCardReader';
import {
  LEGACY_WATER_PAYLOAD_VERSION,
  migrateLegacyWaterPayload,
} from './legacyWaterRecovery';
import {
  decodeWaterRecipeSharePayload,
  WATER_RECIPE_SHARE_PARAM,
  type WaterRecipeSharePayload,
} from './waterRecipeShare';
import {
  normalizeWatermancerIonSourcePreferences,
  type WatermancerIonSourcePreference,
  type WatermancerMatchRecommendation,
  type WatermancerRouteCandidate,
  type WatermancerStrategy,
  type WatermancerSaltObjective,
  type WatermancerMatchingMode,
  type WatermancerSolverResult,
  type WatermancerPlan,
} from './watermancerPlan';
import { evaluateWatermancerRatios, type WatermancerRatioEvaluation } from './watermancerRatios';
import {
  completeIonTotals,
  computeWatermancerBottledIons,
  computeWatermancerFinalIons,
  formatWatermancerSaltDoseMg,
  watermancerRouteDeviations,
  watermancerDeviationBeyondPolicy,
  autoFillWaterVolumes,
  cloneWatermancerPlan,
  cloneWatermancerWaters,
  cloneWatermancerRouteCandidate,
  translateSaltTargetsToIonTargets,
  computeSaltGapOptionPpm,
  buildWatermancerPrecisionRecommendation,
  computeConcentrateStockSaltMassMg,
  computeConcentrateSaltMgPerDrop,
  computeConcentrateDropsForSaltMass,
  roundWatermancerSaltTargetToWholeMg,
  autoCraftSaltTargets,
  watermancerRouteMatchesCurrentInputs,
  isWatermancerActionSnapshotCurrent,
  watermancerRouteWaterInputs,
  selectWatermancerRouteCandidate,
  executeWatermancerRouteCandidate,
  craftGlacialStyleWatermancerMatch,
  recalculateWatermancerRouteAtCurrentVolumes,
  totalWatermancerDeviation,
  totalWatermancerAbsoluteDeviation,
  applyWatermancerBestMatchDeviationMode,
  selectBestWatermancerMatchCandidate,
  findBestWatermancerMatch,
  solveWatermancerRoutes,
  type MineralWaterEntry,
  type WatermancerRouteInputs,
  type AutoCraftPreset,
  type WatermancerBestMatchDeviationMode,
} from './watermancerSolver';
type AutoCraftObjective = WatermancerSaltObjective;
export {
  completeIonTotals,
  computeWatermancerBottledIons,
  computeWatermancerFinalIons,
  autoFillWaterVolumes,
  cloneWatermancerPlan,
  cloneWatermancerWaters,
  cloneWatermancerRouteCandidate,
  translateSaltTargetsToIonTargets,
  computeSaltGapOptionPpm,
  buildWatermancerPrecisionRecommendation,
  computeConcentrateStockSaltMassMg,
  computeConcentrateSaltMgPerDrop,
  computeConcentrateDropsForSaltMass,
  roundWatermancerSaltTargetToWholeMg,
  autoCraftSaltTargets,
  watermancerRouteMatchesCurrentInputs,
  isWatermancerActionSnapshotCurrent,
  watermancerRouteWaterInputs,
  selectWatermancerRouteCandidate,
  executeWatermancerRouteCandidate,
  craftGlacialStyleWatermancerMatch,
  recalculateWatermancerRouteAtCurrentVolumes,
  totalWatermancerDeviation,
  totalWatermancerAbsoluteDeviation,
  applyWatermancerBestMatchDeviationMode,
  selectBestWatermancerMatchCandidate,
  findBestWatermancerMatch,
  solveWatermancerRoutes,
  formatWatermancerSaltDoseMg,
  watermancerRouteDeviations,
  watermancerDeviationBeyondPolicy,
};
export type {
  MineralWaterEntry,
  WatermancerRouteInputs,
  AutoCraftPreset,
  WatermancerBestMatchDeviationMode,
};
import {
  createWatermancerWorkerClient,
  isLatestWatermancerWorkerRequest,
  type WatermancerWorkerClient,
} from './watermancerWorkerClient';
import {
  loadProfilePickerSortMode,
  saveProfilePickerSortMode,
  sortSavedProfileGroups,
  type ProfilePickerSortMode,
} from './savedProfileSorting';
import {
  EIDON_SILICA_LABEL_BASIS,
  watermancerSilicaDoseMg,
  watermancerSilicaDropsForTarget,
  watermancerSilicaPpm as calculateWatermancerSilicaPpm,
} from './watermancerSilica';

const Week1Guide = lazy(() => import('./Week1Guide'));
const OPTIONAL_SALT_RECIPES = getOptionalSaltRecipes();
const OPTIONAL_SALT_RECIPE_PICKER_GROUP = getOptionalSaltRecipeGroup();
const BUILT_IN_SALT_RECIPES = [
  ...RECIPES,
  ...ROBERT_ASAMI_WEEK1_SALT_RECIPES,
  ...OPTIONAL_SALT_RECIPES,
];

const WatermancerGuide = lazy(() => import('./WatermancerGuide'));
const WaterMixer = lazy(() => import('./WaterMixer.tsx'));
const WaterTastingTab = lazy(() => import('./WaterTastingTab').then(module => ({
  default: module.WaterTastingTab,
})));
const IonRatioTable = lazy(() => import('./IonRatioTable').then(module => ({
  default: module.IonRatioTable,
})));
const LabelScanner = lazy(() => import('./LabelScanner'));
// Concentrates load only when that tab is opened, keeping them out of the first download.
const MassConcentrateWorkspace = lazy(() => import('./MassConcentrateWorkspace').then(module => ({
  default: module.MassConcentrateWorkspace,
})));
const ApaxLabConcentrateTab = lazy(() => import('./ApaxLabConcentrateTab'));
const WATER_RECIPE_IMAGE_SIZE = 256;

async function createWaterRecipePreviewPng(sourceUrl: string, title: string): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error('Could not load the Watermancer image.');
  const sourceBlob = await response.blob();
  const sourceUrlObject = URL.createObjectURL(sourceBlob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not decode the Watermancer image.'));
      element.src = sourceUrlObject;
    });
    const canvas = document.createElement('canvas');
    canvas.width = WATER_RECIPE_IMAGE_SIZE;
    canvas.height = WATER_RECIPE_IMAGE_SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create the profile image canvas.');

    context.drawImage(image, 0, 0, WATER_RECIPE_IMAGE_SIZE, WATER_RECIPE_IMAGE_SIZE);

    const words = title.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let currentLine = '';
    const maxTextWidth = WATER_RECIPE_IMAGE_SIZE - 20;
    const maxLines = 3;
    const lineHeight = 25;
    context.font = '700 20px system-ui, sans-serif';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (currentLine && context.measureText(candidate).width > maxTextWidth) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
      if (lines.length === maxLines - 1) break;
    }
    if (lines.length < maxLines && currentLine) lines.push(currentLine);
    if (lines.length === 0) lines.push('Water recipe');
    if (lines.length > maxLines) lines.length = maxLines;
    const lastLine = lines[lines.length - 1] ?? '';
    if (words.length > 0 && !lastLine.endsWith('…')) {
      const displayedWords = lines.join(' ').split(/\s+/).length;
      if (displayedWords < words.length) {
        let shortened = lastLine;
        while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxTextWidth) {
          shortened = shortened.slice(0, -1);
        }
        lines[lines.length - 1] = `${shortened}…`;
      }
    }

    const bandHeight = Math.max(54, lines.length * lineHeight + 14);
    context.fillStyle = 'rgba(2, 6, 23, 0.82)';
    context.fillRect(0, 0, WATER_RECIPE_IMAGE_SIZE, bandHeight);
    context.fillStyle = '#ffffff';
    context.textAlign = 'center';
    context.textBaseline = 'top';
    lines.forEach((line, index) => {
      context.fillText(line, WATER_RECIPE_IMAGE_SIZE / 2, 7 + index * lineHeight);
    });

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the profile image.'));
      }, 'image/png');
    });
    return new Uint8Array(await pngBlob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(sourceUrlObject);
  }
}

export type SaltRow = { target: string; formIdx: number };

export function restoreRecipeSaltRows(recipe: Pick<SaltRecipe, 'salts'>): SaltRow[] {
  return SALTS.map(salt => {
    const entry = recipe.salts[salt.id];
    if (entry) return { target: normalizeSaltTarget(entry.target), formIdx: entry.formIdx };
    return { target: '', formIdx: salt.defaultFormIdx ?? 0 };
  });
}

export function positiveSaltIdsFromRows(rows: SaltRow[]): string[] {
  return SALTS
    .filter((_, index) => num(rows[index]?.target ?? '') > 0)
    .map(salt => salt.id);
}
export type { ConcentrateRecipeHandoff } from './concentrateWorkspaceState';

export function buildSaltRecipeEntries(
  rows: SaltRow[],
  liveTargets?: Record<string, number>,
): Record<string, SaltRecipeEntry> {
  const entries: Record<string, SaltRecipeEntry> = {};
  SALTS.forEach((salt, index) => {
    const row = rows[index];
    const target = liveTargets
      ? Math.max(0, Number(liveTargets[salt.id] ?? 0))
      : Math.max(0, Number(row?.target ?? 0) || 0);
    if (target <= 0) return;
    entries[salt.id] = {
      target: String(target),
      formIdx: row?.formIdx ?? salt.defaultFormIdx ?? 0,
    };
  });
  return entries;
}

type ConcentrateStrategy = 'gh-kh' | 'all-in-one' | 'individual';
type ConcentratePlanSnapshot = {
  strategy: ConcentrateStrategy;
  strategyLabel: string;
  strength: number;
  physicalSaltPpmPerDropInput: string | null;
  maxSafeStrength: number | null;
  dropperStyle: LotusDropperStyle;
  straightDropsPerMl: number;
  measuredDropsPerMl: number | null;
  calibrationDrops?: number | null;
  calibrationWeightG?: number | null;
  activeDropsPerMl: number;
  finalLiters: number;
  totalSaltMgPerMl: number;
  totalSaltMgPerDrop: number;
  saltEquivalentPpmPerDrop: number;
  dropsPerLiter: number;
  batchDrops: number;
  groups: Array<{
    id: string;
    name: string;
    volumeMl: number;
    strength: number;
    maxSafeStrength: number;
    saltIds: string[];
  }>;
};

const ION_TOOLTIP_KEYWORDS = /\b(acid(?:ity|ic)?|sweet(?:ness)?|dull|bitter|dry|smooth(?:er)?|full(?:er)?|sour|metallic|salty|brackish|chalky|harsh|clear|bright|flavor)\b/gi;

function renderIonTooltipText(text: string): ReactNode {
  return text.split(ION_TOOLTIP_KEYWORDS).map((part, index) =>
    index % 2 === 1
      ? <strong key={`${part}-${index}`} className="font-semibold text-cyan-200">{part}</strong>
      : part,
  );
}

export function computeRecipeStockSaltMassMg(
  targetPpm: number,
  strength: number,
  hydrationMass: number,
  anhydrousMass: number,
): number {
  if (
    !Number.isFinite(targetPpm) || targetPpm <= 0
    || !Number.isFinite(strength) || strength <= 0
  ) {
    return 0;
  }
  return computeSaltMg(targetPpm, 1, hydrationMass, anhydrousMass) * strength;
}

const DIY_CACO3_EQUIVALENT_MOLAR_MASS = 100.0869;
const DIY_EQUIVALENT_CATION_MOLAR_MASSES: Partial<Record<IonId, number>> = {
  calcium: 40.078,
  magnesium: 24.305,
  sodium: 22.990,
  potassium: 39.098,
};
const DIY_EQUIVALENT_CATION_MASSES: Partial<Record<IonId, number>> = {
  calcium: DIY_CACO3_EQUIVALENT_MOLAR_MASS,
  magnesium: DIY_CACO3_EQUIVALENT_MOLAR_MASS,
  sodium: DIY_CACO3_EQUIVALENT_MOLAR_MASS / 2,
  potassium: DIY_CACO3_EQUIVALENT_MOLAR_MASS / 2,
};

function diyCaCo3EquivalentPerAnhydrousGram(salt: typeof SALTS[number]): number {
  const cation = salt.ions.find(contribution => (
    DIY_EQUIVALENT_CATION_MOLAR_MASSES[contribution.ionId] != null
  ));
  if (!cation) return 0;
  const cationMolarMass = DIY_EQUIVALENT_CATION_MOLAR_MASSES[cation.ionId] ?? 0;
  const equivalentMolarMass = DIY_EQUIVALENT_CATION_MASSES[cation.ionId] ?? 0;
  return cationMolarMass > 0 && equivalentMolarMass > 0
    ? cation.fraction * equivalentMolarMass / cationMolarMass
    : 0;
}

function diyCaCo3EquivalentPerPhysicalGram(
  salt: typeof SALTS[number],
  hydrationMolarMass: number,
): number {
  if (!Number.isFinite(hydrationMolarMass) || hydrationMolarMass <= 0) return 0;
  return diyCaCo3EquivalentPerAnhydrousGram(salt)
    * salt.anhydrousMass
    / hydrationMolarMass;
}

export function computeDiyConcentrateStrengthForCaCo3PpmPerDrop({
  saltId,
  targetPpm,
  stockWeightG,
  dropWeightG,
  finalLiters,
  caCo3PpmPerDrop,
}: {
  saltId: string;
  targetPpm: number;
  stockWeightG: number;
  dropWeightG: number;
  finalLiters: number;
  caCo3PpmPerDrop: number;
}): number {
  const salt = SALTS.find(item => item.id === saltId);
  const caCo3EquivalentPerAnhydrousGram = salt
    ? diyCaCo3EquivalentPerAnhydrousGram(salt)
    : 0;
  if (
    !salt
    || !Number.isFinite(targetPpm) || targetPpm <= 0
    || !Number.isFinite(stockWeightG) || stockWeightG <= 0
    || !Number.isFinite(dropWeightG) || dropWeightG <= 0
    || !Number.isFinite(finalLiters) || finalLiters <= 0
    || !Number.isFinite(caCo3PpmPerDrop) || caCo3PpmPerDrop <= 0
    || caCo3EquivalentPerAnhydrousGram <= 0
  ) {
    return 0;
  }
  const caCo3PpmPerDropAtStrengthOne = targetPpm
    * caCo3EquivalentPerAnhydrousGram
    * dropWeightG
    / stockWeightG
    / finalLiters;
  return caCo3PpmPerDropAtStrengthOne > 0
    ? caCo3PpmPerDrop / caCo3PpmPerDropAtStrengthOne
    : 0;
}

export function computeDiyDropsPerMlFromCalibration(
  measuredDrops: number,
  measuredWeightG: number,
): number {
  return Number.isFinite(measuredDrops)
    && measuredDrops > 0
    && Number.isFinite(measuredWeightG)
    && measuredWeightG > 0
    ? measuredDrops / measuredWeightG
    : 0;
}

function computeDiyCaCo3PpmPerDrop({
  salt,
  formMolarMass,
  targetPpm,
  strength,
  stockVolumeMl,
  dropsPerMl,
  finalLiters,
}: {
  salt: typeof SALTS[number];
  formMolarMass: number;
  targetPpm: number;
  strength: number;
  stockVolumeMl: number;
  dropsPerMl: number;
  finalLiters: number;
}): number {
  if (
    !Number.isFinite(targetPpm) || targetPpm <= 0
    || !Number.isFinite(strength) || strength <= 0
    || !Number.isFinite(stockVolumeMl) || stockVolumeMl <= 0
    || !Number.isFinite(dropsPerMl) || dropsPerMl <= 0
    || !Number.isFinite(finalLiters) || finalLiters <= 0
  ) {
    return 0;
  }
  const physicalSaltMgPerDrop = targetPpm
    * strength
    * formMolarMass
    / salt.anhydrousMass
    / stockVolumeMl
    / dropsPerMl;
  return physicalSaltMgPerDrop
    * diyCaCo3EquivalentPerPhysicalGram(salt, formMolarMass)
    / finalLiters;
}

export type RecipeConcentrateSaltDropContribution = {
  saltId: string;
  saltName: string;
  targetPpm: number;
  formLabel: string;
  saltMgPerMl: number;
  saltMgPerDrop: number;
  ionPpmPerDrop: Partial<Record<IonId, number>>;
};

export type RecipeConcentrateDropEquivalents = {
  valid: boolean;
  totalSaltMgPerMl: number;
  totalSaltEquivalentMgPerMl: number;
  totalSaltMgPerDrop: number;
  saltEquivalentPpmPerDrop: number;
  dropsPerLiter: number;
  batchDrops: number;
  ionPpmPerDrop: Partial<Record<IonId, number>>;
  perSalt: RecipeConcentrateSaltDropContribution[];
};

export function computeRecipeConcentrateStrengthForPhysicalSaltPpm({
  saltTargets,
  formIdxBySaltId = {},
  stockVolumeMl = 1000,
  dropsPerMl,
  finalLiters,
  physicalSaltPpmPerDrop,
}: {
  saltTargets: Record<string, number>;
  formIdxBySaltId?: Record<string, number>;
  stockVolumeMl?: number;
  dropsPerMl: number;
  finalLiters: number;
  physicalSaltPpmPerDrop: number;
}): number {
  if (
    !Number.isFinite(physicalSaltPpmPerDrop)
    || physicalSaltPpmPerDrop <= 0
    || !Number.isFinite(stockVolumeMl)
    || stockVolumeMl <= 0
    || !Number.isFinite(finalLiters)
    || finalLiters <= 0
  ) {
    return 0;
  }
  const strengthOne = computeRecipeConcentrateDropEquivalents({
    saltTargets,
    formIdxBySaltId,
    strength: 1,
    stockVolumeMl,
    dropsPerMl,
    finalLiters,
  });
  const physicalPpmAtStrengthOne = strengthOne.valid
    ? strengthOne.totalSaltMgPerDrop / finalLiters
    : 0;
  return physicalPpmAtStrengthOne > 0 && Number.isFinite(physicalPpmAtStrengthOne)
    ? physicalSaltPpmPerDrop / physicalPpmAtStrengthOne
    : 0;
}

/**
 * Convert a recipe's canonical salt targets into physical drop equivalents.
 * Salt mass includes the selected hydration form; ion mass remains based on
 * the canonical anhydrous-equivalent target so recipe proportions are kept.
 */
export function computeRecipeConcentrateDropEquivalents({
  saltTargets,
  formIdxBySaltId = {},
  strength,
  stockVolumeMl = 1000,
  dropsPerMl,
  finalLiters,
}: {
  saltTargets: Record<string, number>;
  formIdxBySaltId?: Record<string, number>;
  strength: number;
  stockVolumeMl?: number;
  dropsPerMl: number;
  finalLiters: number;
}): RecipeConcentrateDropEquivalents {
  const validInputs = Number.isFinite(strength) && strength > 0
    && Number.isFinite(stockVolumeMl) && stockVolumeMl > 0
    && Number.isFinite(dropsPerMl) && dropsPerMl > 0
    && Number.isFinite(finalLiters) && finalLiters > 0;
  const activeSalts = SALTS.flatMap(salt => {
    const target = Number(saltTargets[salt.id] ?? 0);
    if (!Number.isFinite(target) || target <= 0) return [];
    const requestedFormIdx = formIdxBySaltId[salt.id];
    const formIdx = Number.isInteger(requestedFormIdx)
      ? requestedFormIdx
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
    if (!form) return [];
    return [{ salt, target, form }];
  });
  if (!validInputs || activeSalts.length === 0) {
    return {
      valid: false,
      totalSaltMgPerMl: 0,
      totalSaltEquivalentMgPerMl: 0,
      totalSaltMgPerDrop: 0,
      saltEquivalentPpmPerDrop: 0,
      dropsPerLiter: 0,
      batchDrops: 0,
      ionPpmPerDrop: {},
      perSalt: [],
    };
  }

  const perSalt = activeSalts.map(({ salt, target, form }) => {
    const saltMgPerMl = target * strength * form.molarMass / salt.anhydrousMass / stockVolumeMl;
    const saltMgPerDrop = saltMgPerMl / dropsPerMl;
    const ionPpmPerDrop = Object.fromEntries(
      salt.ions.map(contribution => [
        contribution.ionId,
        target * strength * contribution.fraction / stockVolumeMl / dropsPerMl / finalLiters,
      ]),
    ) as Partial<Record<IonId, number>>;
    return {
      saltId: salt.id,
      saltName: salt.name,
      targetPpm: target,
      formLabel: form.label,
      saltMgPerMl,
      saltMgPerDrop,
      ionPpmPerDrop,
    };
  });
  const totalSaltMgPerMl = perSalt.reduce((total, row) => total + row.saltMgPerMl, 0);
  const totalSaltEquivalentMgPerMl = activeSalts.reduce(
    (total, { target }) => total + target * strength / stockVolumeMl,
    0,
  );
  const totalSaltMgPerDrop = totalSaltMgPerMl / dropsPerMl;
  const saltEquivalentMgPerDrop = totalSaltEquivalentMgPerMl / dropsPerMl;
  const ionPpmPerDrop = Object.fromEntries(
    IONS.map(ion => [
      ion.id,
      perSalt.reduce((total, row) => total + (row.ionPpmPerDrop[ion.id] ?? 0), 0),
    ]),
  ) as Partial<Record<IonId, number>>;

  return {
    valid: true,
    totalSaltMgPerMl,
    totalSaltEquivalentMgPerMl,
    totalSaltMgPerDrop,
    saltEquivalentPpmPerDrop: saltEquivalentMgPerDrop / finalLiters,
    dropsPerLiter: stockVolumeMl / strength * dropsPerMl,
    batchDrops: stockVolumeMl / strength * dropsPerMl * finalLiters,
    ionPpmPerDrop,
    perSalt,
  };
}

export function mergeRecipeStepTargets(
  activeTargets: Record<string, number>,
  suggestedTargets: Record<string, number>,
): Record<string, number> {
  return Object.fromEntries(
    SALTS.map(salt => {
      const activeTarget = Number(activeTargets[salt.id] ?? 0);
      const suggestedTarget = Number(suggestedTargets[salt.id] ?? 0);
      return [salt.id, activeTarget > 0 ? activeTarget : Math.max(suggestedTarget, 0)];
    }),
  );
}

export function selectRecipePreparationTargets(
  mode: NerdLevel,
  brewerTargets: Record<string, number>,
  alchemistTargets: Record<string, number>,
  watermancerTargets: Record<string, number>,
): Record<string, number> {
  if (mode === 'brewer') return brewerTargets;
  if (mode === 'watermancer') return watermancerTargets;
  return alchemistTargets;
}

export function computeModeledTds(
  saltTargets: Record<string, number>,
  baseIons: Partial<Record<IonId, number>> = {},
  dilution = 1,
): number {
  const finalIons = computeIonTotals(saltTargets, baseIons, dilution);
  return Object.values(finalIons).reduce((total, ppm) => total + ppm, 0);
}

type BrewerFlavorInput = {
  brightness: number;
  body: number;
  juiciness: number;
  sweetness: number;
};
type MagnesiumPreference = 'original' | 'chlorides' | 'sulfates';
type WatermancerTargetSourceId = 'safe-profile' | 'salt-table' | `profile:${string}` | `saved:${string}` | `recipe:${string}` | `external:${string}` | `watering-hole:${string}` | `lotus:${string}` | `reference:${string}`;
type WatermancerComparisonProfile = {
  id: string;
  name: string;
  targets: Partial<Record<IonId, number>>;
};
type AppTab = 'calculator' | 'water-tasting' | 'guide' | 'watermancer-guide' | 'concentrates' | 'ion-ratios' | 'mixer';
type ConcentrateMode = 'builder' | 'lotus';

// Ratio matching remains implemented for saved/imported sessions, but the
// controls stay hidden until the target-value workflow is ready to expose it.
const SHOW_WATERMANCER_RATIO_CONTROLS = false;

const DEFAULT_WATER_PLAN_CONCENTRATE: WaterPlanConcentrateSnapshot = {
  mode: 'builder',
  saltId: 'mgso4',
  formIdx: 0,
  strengthInput: '5',
  totalStockMassInput: '50',
  calibrationDrops: '100',
  calibrationStockMass: '5',
  targetSaltMass: '40',
  doseDrops: '1',
  doseLiters: '1',
  dropperStyle: 'straight',
  straightDropsPerMlInput: String(LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML),
  recipeConcentratePlan: null,
};

export type WatermancerBestMatchPreview = {
  route: WatermancerRouteCandidate;
  strategy: WatermancerStrategy;
  saltObjective: WatermancerSaltObjective;
  priorityPreset: Exclude<AutoFillPriorityPreset, 'custom'>;
  deviationMode: WatermancerBestMatchDeviationMode;
  totalDeviation: number;
  status: 'matched' | 'partial';
  explanation: string;
  inputSignature: string;
};

export function watermancerBestMatchPreviewIsCurrent(
  preview: Pick<WatermancerBestMatchPreview, 'inputSignature'> | null,
  currentInputSignature: string,
): boolean {
  return Boolean(preview && preview.inputSignature === currentInputSignature);
}

type OvershootSettings = {
  enabled: boolean;
  allowedIons: IonId[];
  limits: Partial<Record<IonId, number>>;
};
const WATERMANCER_ION_SOURCE_STORAGE_KEY = 'coffee-water-watermancer-ion-source-preferences';
const WATERMANCER_TARGET_SOURCE_STORAGE_KEY = 'coffee-water-watermancer-target-source';
const WATERMANCER_FEEDBACK_ENABLED_STORAGE_KEY = 'coffee-water-watermancer-ion-feedback-enabled';
const WATERMANCER_FOLLOW_ENABLED_STORAGE_KEY = 'coffee-water-watermancer-follow-enabled';
const WATERMANCER_RESULT_DOCK_STORAGE_KEY = 'coffee-water-watermancer-result-dock';
const WATERMANCER_FEEDBACK_BEFORE_FOLLOW_STORAGE_KEY = 'coffee-water-watermancer-feedback-before-follow';
const WATERMANCER_READINGS_VIEW_STORAGE_KEY = 'coffee-water-watermancer-readings-view';
const WATERMANCER_COMPACT_FOLLOW_STORAGE_KEY = 'coffee-water-watermancer-compact-follow';
const WATERMANCER_ION_SOURCE_OPTIONS: Array<{
  value: WatermancerIonSourcePreference;
  label: string;
}> = [
  { value: 'water-only', label: 'Water only' },
  { value: 'water-then-salt', label: 'Water then salt' },
  { value: 'salt-only', label: 'Salt only' },
  { value: 'dont-care', label: 'Optimized' },
];

function loadWatermancerTargetSource(): WatermancerTargetSourceId {
  try {
    const stored = localStorage.getItem(WATERMANCER_TARGET_SOURCE_STORAGE_KEY);
    if (
      stored === 'safe-profile'
      || stored === 'salt-table'
      || stored?.startsWith('profile:')
      || stored?.startsWith('saved:')
      || stored?.startsWith('recipe:')
      || stored?.startsWith('external:')
      || stored?.startsWith('watering-hole:')
      || stored?.startsWith('lotus:')
      || stored?.startsWith('reference:')
    ) {
      return stored as WatermancerTargetSourceId;
    }
  } catch {
    // Use the default source when localStorage is unavailable.
  }
  return 'safe-profile';
}

export function normalizeWatermancerTargetSourceForSavedItems(
  source: WatermancerTargetSourceId,
  savedProfiles: Array<{ id: string }>,
  savedRecipes: Array<{ id: string }>,
): WatermancerTargetSourceId {
  const [prefix, id] = source.split(':', 2);
  if (!id) return source;
  if (prefix === 'recipe' && savedProfiles.some(profile => profile.id === id)) {
    return `saved:${id}` as WatermancerTargetSourceId;
  }
  if (prefix === 'saved' && savedRecipes.some(recipe => recipe.id === id)) {
    return `recipe:${id}` as WatermancerTargetSourceId;
  }
  return source;
}

function loadWatermancerIonSourcePreferences(): Record<IonId, WatermancerIonSourcePreference> {
  try {
    const stored = JSON.parse(
      localStorage.getItem(WATERMANCER_ION_SOURCE_STORAGE_KEY) ?? 'null',
    ) as Partial<Record<IonId, WatermancerIonSourcePreference>> | null;
    return normalizeWatermancerIonSourcePreferences(stored ?? undefined);
  } catch {
    return normalizeWatermancerIonSourcePreferences();
  }
}

function loadWatermancerBooleanPreference(key: string, fallback: boolean): boolean {
  try {
    const stored = localStorage.getItem(key);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
  } catch {
    // Use the default when localStorage is unavailable.
  }
  return fallback;
}

function loadWatermancerReadingsView(): 'compact' | 'classic' {
  try {
    return localStorage.getItem(WATERMANCER_READINGS_VIEW_STORAGE_KEY) === 'classic'
      ? 'classic'
      : 'compact';
  } catch {
    return 'compact';
  }
}

function loadWatermancerResultDock(): 'center' | 'left' | 'right' {
  try {
    const stored = localStorage.getItem(WATERMANCER_RESULT_DOCK_STORAGE_KEY);
    if (stored === 'left' || stored === 'right' || stored === 'center') return stored;
  } catch {
    // Use the default position when localStorage is unavailable.
  }
  return 'center';
}

function HoldStepperButton({
  onStep,
  disabled,
  label,
  children,
  className,
}: {
  onStep: () => void;
  disabled: boolean;
  label: string;
  children: ReactNode;
  className: string;
}) {
  const HOLD_REPEAT_INTERVAL_MS = 90;
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const clearHold = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => clearHold, [clearHold]);

  const startHold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    suppressClickRef.current = true;
    onStepRef.current();
    clearHold();
    timeoutRef.current = window.setTimeout(() => {
      intervalRef.current = window.setInterval(() => onStepRef.current(), HOLD_REPEAT_INTERVAL_MS);
    }, 350);
  };

  const finishHold = (event?: React.PointerEvent<HTMLButtonElement>) => {
    clearHold();
    if (
      event
      && event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <button
      type="button"
      onContextMenu={event => event.preventDefault()}
      onPointerDown={startHold}
      onPointerUp={finishHold}
      onPointerCancel={event => {
        finishHold(event);
        suppressClickRef.current = false;
      }}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        onStep();
      }}
      disabled={disabled}
      className={`adjustment-stepper-button volume-input ${className}`}
      aria-label={label}
    >
      {children}
    </button>
  );
}

const DEFAULT_BREWER_FLAVOR: BrewerFlavorInput = {
  brightness: 70,
  body: 35,
  juiciness: 65,
  sweetness: 55,
};

function brewerRangeValue(value: number, greenMax: number, yellowMax: number): number {
  const clamped = Math.max(0, Math.min(100, value));
  if (clamped <= 60) return greenMax * 0.98 * (clamped / 60);
  if (clamped <= 75) {
    return greenMax + (yellowMax - greenMax) * ((clamped - 60) / 15);
  }
  return yellowMax + Math.max(0.01, yellowMax * 0.31 * ((clamped - 75) / 25));
}

function brewerSliderStatus(value: number): { label: string; className: string } {
  if (value <= 60) return { label: 'Safe', className: 'text-emerald-300' };
  if (value <= 75) return { label: 'Elevated', className: 'text-amber-300' };
  return { label: 'Out of range', className: 'text-rose-300' };
}

function ionTotalsForSaltRecipe(recipe: SaltRecipe): Record<IonId, number> {
  if (recipe.finishedWaterIons) {
    return Object.fromEntries(
      IONS.map(({ id }) => [id, Number(recipe.finishedWaterIons?.[id] ?? 0)]),
    ) as Record<IonId, number>;
  }
  const saltTargets = Object.fromEntries(
    Object.entries(recipe.salts).map(([saltId, entry]) => [saltId, num(entry.target)]),
  );
  return computeIonTotals(saltTargets, {}, 1);
}

const BREWER_SALT_IDS = new Set(['mgso4', 'cacl2', 'nahco3', 'kcl', 'nacl']);
const WATERMANCER_SALT_IDS = new Set(['mgcit', 'cacit']);

function nerdLevelForRecipe(recipe: SaltRecipe): NerdLevel {
  const activeSaltIds = Object.entries(recipe.salts)
    .filter(([, entry]) => num(entry.target) > 0)
    .map(([saltId]) => saltId);
  if (activeSaltIds.every(saltId => BREWER_SALT_IDS.has(saltId))) return 'brewer';
  if (activeSaltIds.some(saltId => WATERMANCER_SALT_IDS.has(saltId))) return 'watermancer';
  return 'alchemist';
}

function shouldEscalateNerdLevel(current: NerdLevel, required: NerdLevel): boolean {
  const rank: Record<NerdLevel, number> = {
    brewer: 1,
    alchemist: 2,
    watermancer: 3,
  };
  return rank[required] > rank[current];
}

function brewerSliderFromIon(value: number, greenMax: number, yellowMax: number): number {
  const safeMax = greenMax * 0.98;
  if (value <= safeMax) return Math.max(0, Math.min(60, (value / safeMax) * 60));
  if (value <= yellowMax) {
    return 60 + ((value - safeMax) / (yellowMax - safeMax)) * 15;
  }
  return Math.min(100, 75 + ((value - yellowMax) / Math.max(yellowMax * 0.31, 0.01)) * 25);
}

function brewerFlavorFromRecipe(recipe: SaltRecipe): BrewerFlavorInput | null {
  const activeSaltIds = Object.entries(recipe.salts)
    .filter(([, entry]) => num(entry.target) > 0)
    .map(([saltId]) => saltId);
  if (activeSaltIds.length === 0 || !activeSaltIds.every(saltId => BREWER_SALT_IDS.has(saltId))) return null;

  const targets = Object.fromEntries(
    activeSaltIds.map(saltId => [saltId, num(recipe.salts[saltId].target)]),
  );
  const ions = computeIonTotals(targets, {}, 1);
  return {
    brightness: Math.round(brewerSliderFromIon(ions.sulfate, ION_MAP.sulfate.greenMax, ION_MAP.sulfate.yellowMax)),
    body: Math.round(brewerSliderFromIon(ions.calcium, ION_MAP.calcium.greenMax, ION_MAP.calcium.yellowMax)),
    juiciness: Math.round(brewerSliderFromIon(ions.magnesium, ION_MAP.magnesium.greenMax, ION_MAP.magnesium.yellowMax)),
    sweetness: Math.round(brewerSliderFromIon(ions.bicarbonate, ION_MAP.bicarbonate.greenMax, ION_MAP.bicarbonate.yellowMax)),
  };
}

function brewerSaltSuggestion(flavor: BrewerFlavorInput): Record<string, number> {
  // Each Brewer control is normalized against Aiki's actual ion ranges:
  // 0–60 = green band, 60–75 = yellow band, 75–100 = beyond yellow.
  // Epsom and calcium chloride are constrained by both ions they contribute.
  const magnesium = brewerRangeValue(flavor.juiciness, ION_MAP.magnesium.greenMax, ION_MAP.magnesium.yellowMax);
  const sulfate = brewerRangeValue(flavor.brightness, ION_MAP.sulfate.greenMax, ION_MAP.sulfate.yellowMax);
  const calcium = brewerRangeValue(flavor.body, ION_MAP.calcium.greenMax, ION_MAP.calcium.yellowMax);
  const bicarbonate = brewerRangeValue(flavor.sweetness, ION_MAP.bicarbonate.greenMax, ION_MAP.bicarbonate.yellowMax);
  const chloride = brewerRangeValue(
    Math.max(flavor.body, flavor.sweetness * 0.7),
    ION_MAP.chloride.greenMax,
    ION_MAP.chloride.yellowMax,
  );
  const mgso4Fraction = 24.305 / 120.365;
  const sulfateFraction = 96.06 / 120.365;
  const calciumFraction = 40.078 / 110.978;
  const calciumChlorideFraction = 70.90 / 110.978;
  const epsomTarget = Math.min(
    magnesium / mgso4Fraction,
    sulfate / sulfateFraction,
  );
  const calciumChlorideTarget = Math.min(
    calcium / calciumFraction,
    chloride / calciumChlorideFraction,
  );

  return {
    mgso4: Number(epsomTarget.toFixed(2)),
    cacl2: Number(calciumChlorideTarget.toFixed(2)),
    nahco3: Number((bicarbonate / (61.017 / 84.007)).toFixed(2)),
    nacl: Number(Math.max(0, (chloride - calciumChlorideTarget * calciumChlorideFraction) / (35.45 / 58.44)).toFixed(2)),
  };
}

function defaultBrewerRows(): SaltRow[] {
  const defaultTargets = brewerSaltSuggestion(DEFAULT_BREWER_FLAVOR);
  return SALTS.map(salt => ({
    target: defaultTargets[salt.id] ? String(defaultTargets[salt.id]) : '',
    formIdx: salt.defaultFormIdx ?? 0,
  }));
}

let _mwId = 0;
const newMwId = () => `mw_${++_mwId}_${Date.now()}`;

const TRAFFIC_STYLES: Record<TrafficLevel, { dot: string; text: string; border: string; bg: string; label: string }> = {
  green:  { dot: 'bg-emerald-400', text: 'text-emerald-300', border: 'border-emerald-500/40', bg: 'bg-emerald-500/10', label: 'In range' },
  yellow: { dot: 'bg-amber-400',   text: 'text-amber-300',   border: 'border-amber-500/40',   bg: 'bg-amber-500/10',   label: 'Elevated' },
  red:    { dot: 'bg-rose-400',    text: 'text-rose-300',    border: 'border-rose-500/40',    bg: 'bg-rose-500/10',    label: 'Too high' },
};

const num = (s: string): number => {
  const v = parseFloat(s);
  return !Number.isFinite(v) || v < 0 ? 0 : v;
};

export function volumeToLiters(value: string | number, unit: VolumeUnit): number {
  return volumeInputToLiters(value, unit);
}

function waterPlanToMixerSource(
  plan: WaterPlan,
  catalogWaters: WaterMixerDatabaseWater[] = [],
): WaterMixerSavedSource {
  const snapshot = plan.snapshot;
  const batchMl = volumeToLiters(snapshot.liters, snapshot.volumeUnit) * 1000;
  const entries: MineralWaterEntry[] = [...snapshot.mineralWaters, ...snapshot.additionWaters].map(entry => ({
    id: entry.id,
    name: entry.name,
    ions: Object.keys(entry.ions).some(id => Number(entry.ions[id] ?? '') > 0)
      ? entry.ions
      : Object.fromEntries(
        Object.entries(catalogWaters.find(water =>
          (entry.sourceLocalId && String(water.id) === entry.sourceLocalId)
          || water.name.trim().toLocaleLowerCase() === entry.name.trim().toLocaleLowerCase()
        )?.ions ?? {}).map(([id, value]) => [id, String(value)]),
      ),
    metadata: Object.keys(entry.metadata).length > 0
      ? entry.metadata
      : Object.fromEntries(
        Object.entries(catalogWaters.find(water =>
          (entry.sourceLocalId && String(water.id) === entry.sourceLocalId)
          || water.name.trim().toLocaleLowerCase() === entry.name.trim().toLocaleLowerCase()
        )?.metadata ?? {}).map(([key, value]) => [key, String(value)]),
      ),
    volumeMl: entry.volumeMl,
    sourceLocalId: entry.sourceLocalId,
  }));
  const savedSaltTargets = Object.fromEntries(
    SALTS.map((salt, index) => [salt.id, num(snapshot.rows[index]?.target ?? '')]),
  );
  const legacyMigration = migrateLegacyWaterPayload({
    kind: 'coffee-water-plan',
    version: snapshot.version,
    name: plan.name,
    ...(snapshot.finishedIons
      ? { ions: snapshot.finishedIons }
      : { saltTargets: savedSaltTargets }),
  });
  return {
    id: `plan:${plan.id}`,
    name: plan.name,
    sourceKind: 'saved-recipe',
    sourceId: `plan:${plan.id}`,
    ions: legacyMigration?.ions
      ?? (snapshot.finishedIons
      ? Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, Math.max(Number(snapshot.finishedIons?.[id] ?? 0), 0)]),
      ) as Record<IonId, number>
      : computeWatermancerFinalIons(entries, batchMl, savedSaltTargets)),
    provenance: snapshot.nerdLevel === 'watermancer' ? 'Saved Watermancer session' : 'Saved Alchemist session',
    group: snapshot.nerdLevel === 'watermancer' ? 'watermancer' : 'alchemist',
  };
}

function watermancerProfileToMixerSource(profile: WatermancerProfile): WaterMixerSavedSource {
  const legacyMigration = migrateLegacyWaterPayload({
    kind: 'watermancer-profile',
    version: LEGACY_WATER_PAYLOAD_VERSION,
    name: profile.name,
    ions: profile.finishedIons ?? profile.targets,
  });
  return {
    id: `watermancer-profile:${profile.id}`,
    name: profile.name,
    sourceKind: 'saved-recipe',
    sourceId: `watermancer-profile:${profile.id}`,
    ions: legacyMigration?.ions ?? Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, Math.max(Number(profile.finishedIons?.[id] ?? profile.targets[id] ?? 0), 0)]),
    ) as Record<IonId, number>,
    provenance: profile.source
      ? `Watermancer saved profile · ${profile.source}`
      : 'Watermancer saved profile',
    group: 'watermancer',
  };
}

export function litersToVolumeInput(liters: string | number, unit: VolumeUnit): string {
  const parsed = typeof liters === 'number' ? liters : parseFloat(liters);
  if (!Number.isFinite(parsed) || parsed < 0) return '';
  if (unit === 'liters') return String(liters);
  return String(parsed / US_GALLON_IN_LITERS);
}

function volumeUnitLabel(unit: VolumeUnit): string {
  return unit === 'gallons' ? 'gallons' : 'liters';
}

function volumeUnitShortLabel(unit: VolumeUnit): string {
  return unit === 'gallons' ? 'gal' : 'L';
}

function formatVolumeValue(liters: number, unit: VolumeUnit): string {
  const value = unit === 'gallons' ? liters / US_GALLON_IN_LITERS : liters;
  return value.toFixed(2).replace(/\.?0+$/, '');
}

function VolumeUnitToggle({
  unit,
  onToggle,
  className = '',
}: {
  unit: VolumeUnit;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`rounded-md border border-cyan-300/25 bg-cyan-400/10 px-2 py-1 text-[10px] font-semibold text-cyan-200 transition hover:border-cyan-200/50 hover:bg-cyan-400/20 focus:outline-none focus:ring-2 focus:ring-cyan-300/60 ${className}`}
      aria-label={`Switch volume units to ${unit === 'liters' ? 'gallons' : 'liters'}`}
      title={`Switch to ${unit === 'liters' ? 'gallons' : 'liters'}`}
    >
      {volumeUnitLabel(unit)}
    </button>
  );
}

function VolumeInput({
  liters,
  unit,
  onChangeLiters,
  onUnitChangeLiters,
  ariaLabel,
  placeholder,
  className,
  showStepper = false,
}: {
  liters: number;
  unit: VolumeUnit;
  onChangeLiters: (value: string) => void;
  onUnitChangeLiters?: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  className: string;
  showStepper?: boolean;
}) {
  const [inputValues, setInputValues] = useState(() =>
    createVolumeInputValues(litersToVolumeInput(liters, 'liters')),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const inputValuesRef = useRef(inputValues);
  inputValuesRef.current = inputValues;
  const onChangeLitersRef = useRef(onChangeLiters);
  onChangeLitersRef.current = onChangeLiters;
  const onUnitChangeLitersRef = useRef(onUnitChangeLiters);
  onUnitChangeLitersRef.current = onUnitChangeLiters;
  const previousUnitRef = useRef(unit);
  const hasInitializedRef = useRef(false);
  const pendingUnitSyncLitersRef = useRef<number | null>(null);
  const notifyUnitValue = (value: string) => {
    (onUnitChangeLitersRef.current ?? onChangeLitersRef.current)(value);
  };

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      previousUnitRef.current = unit;
      const nextLiters = volumeToLiters(inputValuesRef.current[unit], unit);
      pendingUnitSyncLitersRef.current = nextLiters;
      notifyUnitValue(String(nextLiters));
      return;
    }

    if (previousUnitRef.current !== unit) {
      previousUnitRef.current = unit;
      const nextLiters = volumeToLiters(inputValuesRef.current[unit], unit);
      pendingUnitSyncLitersRef.current = nextLiters;
      notifyUnitValue(String(nextLiters));
      return;
    }

    if (pendingUnitSyncLitersRef.current !== null) {
      const pendingLiters = pendingUnitSyncLitersRef.current;
      pendingUnitSyncLitersRef.current = null;
      if (Number(liters) === pendingLiters) return;
    }

    if (inputRef.current === document.activeElement) return;
    setInputValues(previous => updateVolumeInputValue(
      previous,
      unit,
      litersToVolumeInput(liters, unit),
    ));
  }, [liters, unit]);

  const stepValue = (direction: -1 | 1) => {
    const currentValue = Number(inputValues[unit]) || 0;
    const nextValue = Math.max(0, Number((currentValue + direction * 0.1).toFixed(2)));
    const nextInput = String(nextValue);
    setInputValues(previous => updateVolumeInputValue(previous, unit, nextInput));
    onChangeLiters(String(volumeToLiters(nextInput, unit)));
  };

  const input = (
    <StableNumberInput
      ref={inputRef}
      inputMode="decimal"
      min="0"
      step="0.1"
      value={inputValues[unit]}
      onChange={event => {
        const nextValue = event.target.value;
        setInputValues(previous => updateVolumeInputValue(previous, unit, nextValue));
        if (!nextValue.trim()) {
          onChangeLiters('');
          return;
        }
        if (!nextValue.endsWith('.') && Number.isFinite(Number(nextValue))) {
          onChangeLiters(String(volumeToLiters(nextValue, unit)));
        }
      }}
      onKeyDown={event => {
        if (event.key === 'e' || event.key === 'E' || event.key === '+' || event.key === '-') {
          event.preventDefault();
          return;
        }
        if (!showStepper) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          stepValue(event.key === 'ArrowUp' ? 1 : -1);
        }
      }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={`volume-input ${className}`}
    />
  );

  if (!showStepper) return input;

  return (
    <div className="grid grid-cols-[2rem_minmax(0,4.5rem)_2rem] items-center gap-1">
      <button
        type="button"
        onClick={() => stepValue(-1)}
        onContextMenu={event => event.preventDefault()}
        disabled={liters <= 0}
        aria-label={`Decrease ${ariaLabel}`}
        title="Decrease by 0.1"
        className="adjustment-stepper-button group flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-300/20 bg-slate-950/40 text-cyan-200/70 transition-all hover:border-cyan-200/60 hover:bg-cyan-400/15 hover:text-cyan-100 active:scale-90 active:bg-cyan-300/25 disabled:cursor-not-allowed disabled:opacity-25 focus:outline-none focus:ring-2 focus:ring-cyan-300/60"
      >
        <Minus className="h-3.5 w-3.5 transition-transform group-active:scale-75" aria-hidden="true" />
      </button>
      {input}
      <button
        type="button"
        onClick={() => stepValue(1)}
        onContextMenu={event => event.preventDefault()}
        aria-label={`Increase ${ariaLabel}`}
        title="Increase by 0.1"
        className="adjustment-stepper-button group flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-400/10 text-cyan-100 transition-all hover:border-cyan-200/70 hover:bg-cyan-400/25 hover:shadow-[0_0_16px_rgba(34,211,238,0.18)] active:scale-90 active:bg-cyan-300/30 focus:outline-none focus:ring-2 focus:ring-cyan-300/60"
      >
        <Plus className="h-3.5 w-3.5 transition-transform group-active:scale-75" aria-hidden="true" />
      </button>
    </div>
  );
}

const normalizeSaltTarget = (value: string | number): string => {
  const raw = String(value);
  if (!raw.trim()) return '';
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return '';
  return String(Math.max(0, parsed));
};

const fmt = (n: number): string => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

const API_BASE: string = import.meta.env.VITE_API_URL ?? '';

const DEFAULT_AUTO_FILL_DEVIATION_PPM = 1;
const AUTO_FILL_SOURCE_PRIORITY: IonId[] = [
  'calcium',
  'magnesium',
  'sodium',
  'potassium',
  'chloride',
  'sulfate',
  'citrates',
  'bicarbonate',
];

type AutoFillPriorityPreset = 'mineral-first' | 'bicarbonate-first' | 'balanced-gh-kh' | 'custom';

const AUTO_FILL_PRIORITY_PRESETS: Record<Exclude<AutoFillPriorityPreset, 'custom'>, { label: string; ions: IonId[] }> = {
  'mineral-first': {
    label: 'Mineral-first',
    ions: AUTO_FILL_SOURCE_PRIORITY,
  },
  'bicarbonate-first': {
    label: 'Bicarbonate-first',
    ions: ['bicarbonate', 'calcium', 'magnesium', 'sodium', 'potassium', 'chloride', 'sulfate', 'citrates'],
  },
  'balanced-gh-kh': {
    label: 'Balanced GH / KH',
    ions: ['calcium', 'magnesium', 'bicarbonate', 'sodium', 'potassium', 'chloride', 'sulfate', 'citrates'],
  },
};
const AUTO_FILL_SETTINGS_STORAGE_KEY = 'coffee-water-auto-fill-settings';
const WATERMANCER_OVERSHOOT_STORAGE_KEY = 'coffee-water-watermancer-overshoot-policy';
const DROPPER_CALIBRATION_STORAGE_KEY = 'coffee-water-dropper-calibration';
const DROPPER_CALIBRATION_ACKNOWLEDGED_KEY = 'coffee-water-dropper-calibration-acknowledged';
const GUIDE_CALIBRATION_INPUTS_STORAGE_KEY = 'coffee-water-guide-calibration-inputs';
const DEFAULT_DROPS_PER_ML = 20;
/** Smallest physical salt dose considered by Watermancer. */
const WATERMANCER_MIN_SALT_MG = 1;
const DEFAULT_OVERSHOOT_SETTINGS: OvershootSettings = {
  enabled: true,
  allowedIons: [...ACTIVE_ION_IDS],
  limits: Object.fromEntries(ACTIVE_ION_IDS.map(id => [id, 0])),
};

function loadDropsPerMl(): number {
  try {
    const parsed = Number(localStorage.getItem(DROPPER_CALIBRATION_STORAGE_KEY));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DROPS_PER_ML;
  } catch {
    return DEFAULT_DROPS_PER_ML;
  }
}

function loadDropperCalibrationAcknowledged(): boolean {
  try {
    return localStorage.getItem(DROPPER_CALIBRATION_ACKNOWLEDGED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadHasSavedDropperCalibration(): boolean {
  try {
    return localStorage.getItem(DROPPER_CALIBRATION_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

function loadGuideCalibrationInputs(): Pick<DiyConcentrateStoredInputs, 'calibrationDropsInput' | 'calibrationWeightInput'> {
  try {
    const stored = JSON.parse(localStorage.getItem(GUIDE_CALIBRATION_INPUTS_STORAGE_KEY) ?? 'null') as Partial<DiyConcentrateStoredInputs> | null;
    return {
      calibrationDropsInput: typeof stored?.calibrationDropsInput === 'string' ? stored.calibrationDropsInput : '',
      calibrationWeightInput: typeof stored?.calibrationWeightInput === 'string' ? stored.calibrationWeightInput : '',
    };
  } catch {
    return { calibrationDropsInput: '', calibrationWeightInput: '' };
  }
}
function normalizeAutoFillPriority(priority: unknown): IonId[] {
  const valid = Array.isArray(priority)
    ? priority.filter((id): id is IonId => typeof id === 'string' && ACTIVE_ION_IDS.includes(id as IonId))
    : [];
  return [...new Set([...valid, ...AUTO_FILL_SOURCE_PRIORITY])];
}

function normalizeOvershootAllowedIons(value: unknown): IonId[] {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is IonId => typeof id === 'string' && ACTIVE_ION_IDS.includes(id as IonId)))]
    : [];
}

function normalizeOvershootLimits(value: unknown): Partial<Record<IonId, number>> {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([id]) => ACTIVE_ION_IDS.includes(id as IonId))
      .map(([id, raw]) => {
        const parsed = Number(raw);
        return [id, Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0];
      }),
  ) as Partial<Record<IonId, number>>;
}

function loadOvershootSettings(): OvershootSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(WATERMANCER_OVERSHOOT_STORAGE_KEY) ?? 'null') as Partial<{
      enabled: boolean;
      allowedIons: unknown;
      limits: unknown;
    }> | null;
    if (!stored) return DEFAULT_OVERSHOOT_SETTINGS;
    const storedLimits = normalizeOvershootLimits(stored.limits);
    const storedAllowed = normalizeOvershootAllowedIons(stored.allowedIons);
    const isLegacyDefault = stored.enabled === false
      && storedAllowed.length === 0
      && Object.keys(storedLimits).length === 0;
    const isLockedHalfPpmDefault = stored.enabled === true
      && storedAllowed.length === ACTIVE_ION_IDS.length
      && ACTIVE_ION_IDS.every(id => storedLimits[id] === 0.5);
    if (isLegacyDefault || isLockedHalfPpmDefault) return DEFAULT_OVERSHOOT_SETTINGS;
    return {
      enabled: stored.enabled === true,
      allowedIons: storedAllowed,
      limits: storedLimits,
    };
  } catch {
    return DEFAULT_OVERSHOOT_SETTINGS;
  }
}

function loadAutoFillSettings(): {
  preset: AutoFillPriorityPreset;
  customPriority: IonId[];
  deviationPpm: number;
} {
  const fallback = {
    preset: 'mineral-first' as AutoFillPriorityPreset,
    customPriority: [...AUTO_FILL_SOURCE_PRIORITY],
    deviationPpm: DEFAULT_AUTO_FILL_DEVIATION_PPM,
  };
  try {
    const stored = JSON.parse(localStorage.getItem(AUTO_FILL_SETTINGS_STORAGE_KEY) ?? 'null') as Partial<typeof fallback> | null;
    if (!stored) return fallback;
    const preset = stored.preset === 'bicarbonate-first' || stored.preset === 'balanced-gh-kh' || stored.preset === 'custom'
      ? stored.preset
      : fallback.preset;
    const parsedDeviation = Number(stored.deviationPpm);
    return {
      preset,
      customPriority: normalizeAutoFillPriority(stored.customPriority),
      deviationPpm: Number.isFinite(parsedDeviation) ? Math.max(0, Math.min(100, Math.round(parsedDeviation))) : fallback.deviationPpm,
    };
  } catch {
    return fallback;
  }
}

const WATER_METADATA_FIELDS: { key: keyof WaterMetadata; label: string; unit: string }[] = [
  { key: 'silica', label: 'Silica (SiO₂)', unit: 'mg/L' },
  { key: 'ph', label: 'pH', unit: '' },
  { key: 'tds', label: 'TDS', unit: 'mg/L' },
  { key: 'alkalinity', label: 'Alkalinity', unit: 'mg/L as CaCO₃' },
];

function metadataToStrings(metadata?: WaterMetadata): Partial<Record<keyof WaterMetadata, string>> {
  if (!metadata) return {};
  return Object.fromEntries(
    Object.entries(metadata)
      .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
      .map(([key, value]) => [key, String(value)]),
  ) as Partial<Record<keyof WaterMetadata, string>>;
}

function WaterVolumeStepper({
  value,
  onChange,
  accent = 'sky',
}: {
  value: string;
  onChange: (value: string) => void;
  accent?: 'sky' | 'indigo';
}) {
  const HOLD_REPEAT_INTERVAL_MS = 100;
  const repeatTimeoutRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);
  const currentValue = Math.max(0, Math.round(num(value)));
  const currentValueRef = useRef(currentValue);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    currentValueRef.current = currentValue;
  }, [currentValue]);

  const stopRepeating = useCallback(() => {
    if (repeatTimeoutRef.current !== null) window.clearTimeout(repeatTimeoutRef.current);
    if (repeatIntervalRef.current !== null) window.clearInterval(repeatIntervalRef.current);
    repeatTimeoutRef.current = null;
    repeatIntervalRef.current = null;
  }, []);

  const adjust = useCallback((delta: number) => {
    const nextValue = Math.max(0, currentValueRef.current + delta);
    currentValueRef.current = nextValue;
    onChangeRef.current(String(nextValue));
  }, []);

  const startRepeating = useCallback((delta: number) => {
    stopRepeating();
    adjust(delta);
    repeatTimeoutRef.current = window.setTimeout(() => {
      repeatIntervalRef.current = window.setInterval(() => adjust(delta), HOLD_REPEAT_INTERVAL_MS);
    }, 350);
  }, [adjust, stopRepeating]);

  useEffect(() => stopRepeating, [stopRepeating]);

  const buttonTone = accent === 'indigo'
    ? 'border-indigo-400/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/25'
    : 'border-sky-400/40 bg-sky-500/10 text-sky-200 hover:bg-sky-500/25';

  return (
    <div className="flex items-center gap-2" aria-label="Water volume adjustment">
      <button
        type="button"
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          startRepeating(-1);
        }}
        onPointerUp={stopRepeating}
        onPointerCancel={stopRepeating}
        className={`adjustment-stepper-button flex h-8 w-8 items-center justify-center rounded-lg border text-lg font-semibold leading-none transition ${buttonTone}`}
        aria-label="Decrease water volume by 1 mL"
        title="Decrease by 1 mL (hold to repeat)"
      >
        −
      </button>
      <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-slate-300">{fmt(currentValue)} mL</span>
      <button
        type="button"
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          startRepeating(1);
        }}
        onPointerUp={stopRepeating}
        onPointerCancel={stopRepeating}
        className={`adjustment-stepper-button flex h-8 w-8 items-center justify-center rounded-lg border text-lg font-semibold leading-none transition ${buttonTone}`}
        aria-label="Increase water volume by 1 mL"
        title="Increase by 1 mL (hold to repeat)"
      >
        +
      </button>
    </div>
  );
}

function metadataToNumbers(metadata: Partial<Record<keyof WaterMetadata, string>>): WaterMetadata | undefined {
  const values: WaterMetadata = {};
  for (const [key, rawValue] of Object.entries(metadata) as [keyof WaterMetadata, string | undefined][]) {
    const value = parseFloat(rawValue ?? '');
    if (Number.isFinite(value) && value >= 0) values[key] = value;
  }
  return Object.keys(values).length > 0 ? values : undefined;
}

interface CommunityWater {
  id: number;
  name: string;
  ions: Record<string, number>;
  shared: string;
  metadata?: WaterMetadata;
}

const COMMUNITY_BROWSER_ION_IDS: IonId[] = [
  'magnesium', 'bicarbonate', 'sodium', 'calcium', 'sulfate', 'chloride', 'potassium',
];

const communityBrowserIonLabel = (id: IonId): string => ION_MAP[id]?.formula ?? id;

function communityBrowserNote(water: CommunityWater): { text: string; ionIds: IonId[] } {
  const ranked = COMMUNITY_BROWSER_ION_IDS
    .map(id => ({ id, value: Number(water.ions[id] ?? 0) }))
    .sort((a, b) => b.value - a.value);
  const top = ranked[0];
  const second = ranked[1];
  if (!top || top.value <= 0) return { text: 'low mineral canvas', ionIds: ['bicarbonate'] };
  if (top.id === 'bicarbonate' && second?.id === 'magnesium') return { text: 'high Mg + buffer', ionIds: ['magnesium', 'bicarbonate'] };
  if (top.id === 'sodium' && second?.id === 'chloride') return { text: 'high sodium + chloride', ionIds: ['sodium', 'chloride'] };
  if (top.id === 'sulfate' && second?.id === 'calcium') return { text: 'sulfate + body', ionIds: ['sulfate', 'calcium'] };
  if (top.id === 'calcium' && second?.id === 'sulfate') return { text: 'calcium + sulfate', ionIds: ['calcium', 'sulfate'] };
  return {
    text: `high ${ION_MAP[top.id].name.toLowerCase()}`,
    ionIds: second && second.value > 0 ? [top.id, second.id] : [top.id],
  };
}

type WaterComparisonSource = {
  key: string;
  name: string;
  ions: Record<string, number>;
  databaseId?: number;
  metadata?: WaterMetadata;
};

const COMPARISON_ION_IDS: IonId[] = [
  'sodium', 'potassium', 'magnesium', 'calcium', 'chloride', 'sulfate', 'bicarbonate',
];

const COMPARISON_ION_LABELS = Object.fromEntries(
  IONS.map(ion => [ion.id, ion.formula]),
) as Record<IonId, string>;

type IonVisualStyle = CSSProperties & Record<`--ion-${string}`, string>;

function ionVisualStyle(id: IonId): IonVisualStyle {
  const color = ION_MAP[id].color;
  return {
    '--ion-fg': color.foreground,
    '--ion-light-fg': color.lightForeground,
    '--ion-soft': color.soft,
    '--ion-border': color.border,
    '--ion-bar': color.bar,
    '--ion-shadow': color.shadow,
  };
}

function saltVisualStyle(salt: typeof SALTS[number]): CSSProperties {
  const color = getSaltColorTokens(salt);
  return {
    borderColor: color.border,
    backgroundImage: `linear-gradient(135deg, ${color.primarySoft}, ${color.secondarySoft})`,
    boxShadow: `inset 3px 0 0 ${color.primary}, inset -3px 0 0 ${color.secondary}`,
  };
}

function concentrateRecipeSaltVisualStyle(salt: typeof SALTS[number]): CSSProperties {
  return {
    ...saltVisualStyle(salt),
    borderColor: 'rgb(255 255 255 / 0.12)',
    boxShadow: 'none',
  };
}

function SaltIonBadges({
  salt,
  className = '',
}: {
  salt: typeof SALTS[number];
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`} aria-label={`Ions in ${salt.name}`}>
      {salt.ions.map(({ ionId }, index) => (
        <span key={ionId} className="inline-flex items-center gap-1" title={ION_MAP[ionId].name}>
          {index > 0 && <span className="text-slate-600">+</span>}
          <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle(ionId)}>
            {ION_MAP[ionId].formula}
          </span>
        </span>
      ))}
    </span>
  );
}

function numericIons(ions: Record<string, number | string | undefined>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(ions).flatMap(([id, value]) => {
      const parsed = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(parsed) && parsed >= 0 ? [[id, parsed]] : [];
    }),
  );
}

function waterIonSignature(ions: Record<string, number>): string {
  return COMPARISON_ION_IDS
    .map(id => `${id}:${(ions[id] ?? 0).toFixed(4)}`)
    .join('|');
}

function waterIonDistance(source: Record<string, number>, candidate: Record<string, number>): number {
  const distances = COMPARISON_ION_IDS.map(id => {
    const sourceValue = source[id] ?? 0;
    const candidateValue = candidate[id] ?? 0;
    // Normalize each ion independently so sodium/bicarbonate do not dominate
    // the comparison merely because their concentrations are larger.
    return Math.abs(candidateValue - sourceValue) / Math.max(sourceValue, candidateValue, 10);
  });
  return distances.reduce((sum, value) => sum + value, 0) / distances.length;
}

function formatIonDeviation(value: number): string {
  const rounded = Math.abs(value) >= 10 ? Math.round(Math.abs(value)) : Number(Math.abs(value).toFixed(1));
  if (rounded === 0) return '0';
  return `${value > 0 ? '+' : '−'}${rounded}`;
}

function formatLiveIonPpm(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toFixed(4).replace(/\.?0+$/, '');
}

function createInactiveWatermancerResult(plan: WatermancerPlan): WatermancerSolverResult {
  const finalIons = completeIonTotals({});
  const primaryPlan: WatermancerRouteCandidate = {
    id: 'inactive',
    kind: 'primary',
    label: 'Watermancer inactive',
    explanation: 'Watermancer calculations are paused outside Watermancer mode.',
    plan,
    baseWaters: [],
    additionWaters: [],
    saltTargets: {},
    finalIons,
    deviations: watermancerRouteDeviations(finalIons, plan.targetIons),
    overshoots: [],
    score: 0,
  };
  return {
    primaryPlan,
    alternatives: [],
    status: 'blocked',
    finalIons,
    deviations: primaryPlan.deviations,
    overshoots: [],
    explanation: 'Watermancer calculations are paused outside Watermancer mode.',
  };
}

function WaterPlanManager({
  plans,
  open,
  onOpen,
  onClose,
  onSave,
  onRestore,
  onDuplicate,
  onRename,
  onDelete,
  onImport,
}: {
  plans: WaterPlan[];
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSave: (name: string) => WaterPlan | null;
  onRestore: (plan: WaterPlan) => void;
  onDuplicate: (plan: WaterPlan) => WaterPlan;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onImport: (plan: WaterPlan) => void;
}) {
  const [name, setName] = useState('');
  const [restoreId, setRestoreId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');
  const [importError, setImportError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    const plan = onSave(name);
    if (plan) setName('');
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const imported = parseWaterPlanFile(await file.text());
    if (!imported) {
      setImportError(true);
      return;
    }
    setImportError(false);
    onImport(imported);
  };

  const handleExport = (plan: WaterPlan) => {
    const blob = new Blob([serializeWaterPlanFile(plan)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'water-plan'}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/20 bg-black/15 px-2.5 py-2 text-xs font-semibold text-white/85 transition hover:border-white/40 hover:bg-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-transparent sm:min-h-0 sm:py-1.5"
        aria-label={`Open saved calculator sessions${plans.length ? `, ${plans.length} saved` : ''}`}
        title="Save and restore the entire calculator session"
      >
        <Save className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Sessions</span>
        {plans.length > 0 && (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] tabular-nums text-white/80">
            {plans.length}
          </span>
        )}
      </button>

      {open && createPortal(
        <div
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          role="presentation"
          onClick={onClose}
        >
          <section
            className="my-2 flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-300/25 bg-slate-900 shadow-2xl shadow-slate-950/70 sm:my-0 sm:max-h-[calc(100dvh-3rem)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="water-plans-title"
            onClick={event => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3 border-b border-cyan-300/15 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-transparent px-4 py-4 sm:px-5">
              <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200/70">Reusable sessions</div>
              <h2 id="water-plans-title" className="mt-1 text-lg font-semibold text-white">Saved calculator sessions</h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400">
                Save the entire calculator session — workspace, recipe, waters, targets, salts, and settings — as a reusable snapshot.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                aria-label="Close saved water plans"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>

            <div className="space-y-3 overflow-y-auto p-4 sm:p-5">
              <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/80">Save current session as a new snapshot</div>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') handleSave();
                    }}
                    placeholder="e.g. Bright washed coffee session"
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-700/70 bg-slate-950/50 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/30"
                    aria-label="New calculator session name"
                  />
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!name.trim()}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save session
                  </button>
                </div>
              </div>

              {importError && (
                <div className="rounded-lg border border-rose-400/25 bg-rose-500/[0.08] px-3 py-2 text-[11px] text-rose-200">
                  That file is not a valid Coffee Water plan.
                </div>
              )}

              {plans.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/25 px-4 py-8 text-center">
                  <div className="text-sm font-semibold text-slate-300">No saved sessions yet</div>
                  <p className="mt-1 text-xs text-slate-500">Name the current session above to keep it as a reusable snapshot.</p>
                </div>
              ) : (
                <div className="space-y-2">
                   {plans.map(plan => {
                     const autoSaved = isAutoSavedWaterPlan(plan);
                     return (
                     <article
                       key={plan.id}
                       className={`water-plan-card rounded-xl border p-3 ${
                         autoSaved
                           ? 'water-plan-card--autosaved border-sky-300/35 bg-sky-500/[0.07]'
                           : 'border-slate-700/70 bg-slate-950/35'
                       }`}
                     >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                         <div className="flex min-w-0 items-start gap-2.5">
                           <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                             autoSaved
                               ? 'border-sky-300/35 bg-sky-400/15 text-sky-200'
                               : 'border-indigo-300/25 bg-indigo-400/10 text-indigo-200'
                           }`}>
                             <Save className="h-3.5 w-3.5" aria-hidden="true" />
                           </div>
                           <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="truncate text-sm font-semibold text-slate-100">{plan.name}</div>
                             {autoSaved && (
                              <span className="shrink-0 rounded-full border border-sky-300/30 bg-sky-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sky-200">
                                 Live draft
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] uppercase tracking-wider text-slate-500">
                             {autoSaved ? 'Continuously saved' : `${plan.snapshot.nerdLevel} · Reusable snapshot`} · Updated {new Date(plan.updatedAt).toLocaleDateString()}
                          </div>
                           </div>
                        </div>
                         <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                          {renameId === plan.id ? (
                            <>
                              <input
                                type="text"
                                value={renameName}
                                onChange={event => setRenameName(event.target.value)}
                                onKeyDown={event => {
                                  if (event.key === 'Enter' && renameName.trim()) {
                                    onRename(plan.id, renameName);
                                    setRenameId(null);
                                  }
                                }}
                                className="min-h-9 w-40 rounded-lg border border-sky-300/40 bg-slate-950/70 px-2.5 text-[11px] text-slate-100 outline-none focus:ring-2 focus:ring-sky-300/30"
                                aria-label={`Rename ${plan.name}`}
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!renameName.trim()) return;
                                  onRename(plan.id, renameName);
                                  setRenameId(null);
                                }}
                                disabled={!renameName.trim()}
                                className="inline-flex min-h-9 items-center rounded-lg bg-sky-500/20 px-2.5 text-[11px] font-semibold text-sky-100 ring-1 ring-sky-300/30 transition hover:bg-sky-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenameId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : restoreId === plan.id ? (
                            <>
                              <span className="mr-1 text-[10px] text-amber-200">Replace current setup?</span>
                              <button
                                type="button"
                                onClick={() => onRestore(plan)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-amber-500/20 px-2.5 text-[11px] font-semibold text-amber-100 ring-1 ring-amber-300/30 transition hover:bg-amber-500/30"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => setRestoreId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : deleteId === plan.id ? (
                            <>
                              <span className="mr-1 text-[10px] text-rose-200">Delete this plan?</span>
                              <button
                                type="button"
                                onClick={() => {
                                  onDelete(plan.id);
                                  setDeleteId(null);
                                }}
                                className="inline-flex min-h-9 items-center rounded-lg bg-rose-500/20 px-2.5 text-[11px] font-semibold text-rose-100 ring-1 ring-rose-300/30 transition hover:bg-rose-500/30"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteId(null)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-400 transition hover:bg-slate-800 hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setRestoreId(plan.id)}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 text-[11px] font-semibold text-cyan-100 ring-1 ring-cyan-300/25 transition hover:bg-cyan-500/25"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => onDuplicate(plan)}
                                className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-300 transition hover:bg-slate-800 hover:text-white"
                              >
                                Duplicate
                              </button>
                               {!autoSaved && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenameId(plan.id);
                                    setRenameName(plan.name);
                                    setRestoreId(null);
                                    setDeleteId(null);
                                  }}
                                  className="inline-flex min-h-9 items-center rounded-lg border border-slate-700/70 px-2.5 text-[11px] text-slate-300 transition hover:bg-slate-800 hover:text-white"
                                >
                                  Rename
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleExport(plan)}
                                className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-700/70 px-2.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                                aria-label={`Export ${plan.name}`}
                                title="Export plan"
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                               {!autoSaved && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteId(plan.id)}
                                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-700/70 px-2.5 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                                  aria-label={`Delete ${plan.name}`}
                                  title="Delete plan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                     </article>
                     );
                   })}
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 px-4 py-3 sm:px-5">
              <span className="text-[10px] text-slate-500">Plans stay in this browser unless exported.</span>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImport}
                  className="hidden"
                  aria-label="Import a water plan file"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-700/70 px-2.5 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Import plan
                </button>
              </div>
            </footer>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}

type RecipePickerOption = {
  value: string;
  label: string;
};

type RecipePickerGroup = {
  label: string;
  options: RecipePickerOption[];
  accent: 'cyan' | 'violet' | 'emerald' | 'amber';
};

const PROFILE_PICKER_SORT_OPTIONS: Array<{
  mode: ProfilePickerSortMode;
  label: string;
}> = [
  { mode: 'name-asc', label: 'Name · A–Z' },
  { mode: 'newest-first', label: 'Date added · Newest first' },
  { mode: 'oldest-first', label: 'Date added · Oldest first' },
];

function sortProfilePickerGroups(
  groups: RecipePickerGroup[],
  sortMode: ProfilePickerSortMode,
  savedValues: string[],
): RecipePickerGroup[] {
  return sortSavedProfileGroups(groups, sortMode, savedValues);
}

function MineralRecipePicker({
  value,
  groups,
  onChange,
  sortMode,
  sortableValues = [],
  onSortModeChange,
}: {
  value: string;
  groups: RecipePickerGroup[];
  onChange: (value: string) => void;
  sortMode: ProfilePickerSortMode;
  sortableValues?: string[];
  onSortModeChange?: (mode: ProfilePickerSortMode) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const sortButtonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    width: 240,
    maxHeight: 360,
    openAbove: false,
  });
  const options = useMemo(() => groups.flatMap(group => group.options), [groups]);
  const selectedOption = options.find(option => option.value === value) ?? options[0];
  const [sorting, setSorting] = useState(false);
  const canSort = Boolean(onSortModeChange)
    && options.some(option => sortableValues.includes(option.value));

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const belowSpace = window.innerHeight - rect.bottom - 12;
    const aboveSpace = rect.top - 12;
    const openAbove = belowSpace < 240 && aboveSpace > belowSpace;
    const maxHeight = Math.max(180, Math.min(360, openAbove ? aboveSpace : belowSpace));
    setMenuPosition({
      top: openAbove ? rect.top - maxHeight - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 260),
      maxHeight,
      openAbove,
    });
  };

  useEffect(() => {
    const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
    setActiveIndex(selectedIndex);
  }, [value, options]);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleViewportChange = () => updatePosition();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);
    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) setSorting(false);
  }, [open]);

  const selectOption = (option: RecipePickerOption) => {
    onChange(option.value);
    setSorting(false);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const delta = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
      const nextIndex = event.key === 'Home'
        ? 0
        : event.key === 'End'
        ? options.length - 1
        : Math.min(options.length - 1, Math.max(0, activeIndex + delta));
      setActiveIndex(nextIndex);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        const option = options[activeIndex];
        if (option) selectOption(option);
      }
    }
  };

  const accentStyles = {
    cyan: 'text-cyan-200',
    violet: 'text-violet-200',
    emerald: 'text-emerald-200',
    amber: 'text-amber-200',
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Select mineral recipe"
        onClick={() => setOpen(previous => !previous)}
        onKeyDown={handleKeyDown}
        className={`inline-flex h-10 max-w-[260px] items-center gap-2 rounded-xl border px-3 text-left text-[11px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-300/70 ${
          open
            ? 'border-cyan-300/70 bg-indigo-900/80 text-white shadow-lg shadow-cyan-950/30'
            : 'border-indigo-300/35 bg-gradient-to-r from-indigo-950/80 via-slate-900/80 to-cyan-950/70 text-indigo-100 hover:border-cyan-300/60 hover:text-white'
        }`}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{selectedOption?.label ?? 'Custom'}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-cyan-300 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          role="dialog"
          aria-label={sorting ? 'Sort saved profiles' : 'Mineral recipes'}
          onKeyDown={event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (sorting) {
              setSorting(false);
              sortButtonRef.current?.focus();
            } else {
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
          className="fixed z-[100] overflow-y-auto rounded-2xl border border-cyan-300/30 bg-slate-950/95 p-1.5 shadow-2xl shadow-indigo-950/60 ring-1 ring-white/10 backdrop-blur-xl"
          style={{
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
          }}
        >
          {canSort && (
            <button
              ref={sortButtonRef}
              type="button"
              onClick={() => setSorting(true)}
              aria-expanded={sorting}
              aria-haspopup="dialog"
              className="mb-1 flex w-full items-center gap-2 rounded-xl border border-indigo-300/20 bg-indigo-500/10 px-2.5 py-2 text-left text-[11px] font-semibold text-indigo-100 transition hover:border-cyan-300/40 hover:bg-cyan-500/10 hover:text-white"
            >
              <ListChecks className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span>Sort saved</span>
            </button>
          )}
          {sorting ? (
            <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/[0.06] p-2">
              <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                  Sort saved profiles
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSorting(false);
                    sortButtonRef.current?.focus();
                  }}
                  className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  Done
                </button>
              </div>
              <div role="radiogroup" aria-label="Saved profile sort order" className="space-y-1">
                {PROFILE_PICKER_SORT_OPTIONS.map(option => (
                  <button
                    key={option.mode}
                    type="button"
                    role="radio"
                    aria-checked={sortMode === option.mode}
                    onClick={() => onSortModeChange?.(option.mode)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] transition ${
                      sortMode === option.mode
                        ? 'bg-cyan-400/15 text-cyan-50 ring-1 ring-cyan-300/35'
                        : 'text-slate-300 hover:bg-indigo-400/10 hover:text-white'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full border ${
                      sortMode === option.mode
                        ? 'border-cyan-200 bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.7)]'
                        : 'border-slate-500'
                    }`} aria-hidden="true" />
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div role="listbox" aria-label="Mineral recipes">
              {groups.map(group => (
                <div key={group.label} role="group" aria-label={group.label} className="mb-1.5 last:mb-0">
                  <div className={`flex items-center gap-2 px-2.5 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.18em] ${accentStyles[group.accent]}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" aria-hidden="true" />
                    {group.label}
                  </div>
                  {group.options.map(option => {
                    const optionIndex = options.findIndex(item => item.value === option.value);
                    const selected = option.value === value;
                    const active = optionIndex === activeIndex;
                    return (
                      <button
                        key={option.value}
                        ref={element => { optionRefs.current[optionIndex] = element; }}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActiveIndex(optionIndex)}
                        onClick={() => selectOption(option)}
                        className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] transition ${
                          selected
                            ? 'bg-cyan-400/15 text-cyan-50 ring-1 ring-cyan-300/35'
                            : active
                            ? 'bg-indigo-400/15 text-indigo-50'
                            : 'text-slate-300 hover:bg-indigo-400/10 hover:text-white'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${selected ? 'bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.9)]' : 'bg-slate-700'}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

function useDebouncedPersistence(
  persist: () => void,
  dependencies: DependencyList,
  delayMs = 250,
  skipNextChangeRef?: { current: boolean },
) {
  const persistRef = useRef(persist);
  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef(false);
  persistRef.current = persist;

  const flush = useCallback(() => {
    if (skipNextChangeRef?.current) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      pendingRef.current = false;
      return;
    }
    if (!pendingRef.current) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingRef.current = false;
    try {
      persistRef.current();
    } catch {
      // Storage can throw in privacy mode or when quota is exhausted. A
      // persistence failure must never interrupt calculator interaction.
    }
  }, []);

  useEffect(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (skipNextChangeRef?.current) {
      skipNextChangeRef.current = false;
      pendingRef.current = false;
      timerRef.current = null;
      return;
    }
    pendingRef.current = true;
    timerRef.current = window.setTimeout(flush, delayMs);
  }, [...dependencies, skipNextChangeRef]);

  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);
}

function App() {
  const [liters, setLiters] = useState('1');
  const [rows, setRows] = useState<SaltRow[]>(
    SALTS.map(s => ({ target: '', formIdx: s.defaultFormIdx ?? 0 })),
  );
  const [targetInputDrafts, setTargetInputDrafts] = useState<Record<string, string>>({});
  const [directDoseInputDrafts, setDirectDoseInputDrafts] = useState<Record<string, string>>({});
  const directDoseInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [showAdvancedHydrationForms, setShowAdvancedHydrationForms] = useState(false);
  const [showMemeSalts, setShowMemeSalts] = useState(false);
  const [memeSaltFlashNonce, setMemeSaltFlashNonce] = useState(0);
  // Keep calculations/rendering safe across hot reloads and older in-memory
  // state when a new salt is added to the shared catalog.
  const safeRows = useMemo(
    () => SALTS.map((salt, index) => rows[index] ?? {
      target: '',
      formIdx: salt.defaultFormIdx ?? 0,
    }),
    [rows],
  );
  const mineralRecipeSaltRows = useMemo(
    () => WATERMANCER_SALT_ORDER.map(saltId => {
      const index = SALTS.findIndex(salt => salt.id === saltId);
      return {
        salt: SALTS[index],
        index,
      };
    }),
    [],
  );
  const brewerSaltGroups = useMemo(
    () => buildBrewerSaltGroups(mineralRecipeSaltRows),
    [mineralRecipeSaltRows],
  );
  const concentrateDiySaltForms = useMemo(
    () => Object.fromEntries(SALTS.map((salt, index) => [salt.id, safeRows[index].formIdx])),
    [safeRows],
  );
  const [mineralWaters, setMineralWaters] = useState<MineralWaterEntry[]>([]);
  const [additionWaters, setAdditionWaters] = useState<MineralWaterEntry[]>([]);
  const [watermancerFollowEnabled, setWatermancerFollowEnabled] = useState(
    () => loadWatermancerBooleanPreference(WATERMANCER_FOLLOW_ENABLED_STORAGE_KEY, false),
  );
  const [watermancerReadingsView, setWatermancerReadingsView] = useState<'compact' | 'classic'>(() => (
    loadWatermancerBooleanPreference(WATERMANCER_FOLLOW_ENABLED_STORAGE_KEY, false)
      ? 'classic'
      : loadWatermancerReadingsView()
  ));
  const [watermancerCompactFollowEnabled, setWatermancerCompactFollowEnabled] = useState(
    () => loadWatermancerBooleanPreference(WATERMANCER_COMPACT_FOLLOW_STORAGE_KEY, true),
  );
  const [watermancerCompactBreakdownExpanded, setWatermancerCompactBreakdownExpanded] = useState(false);
  const [watermancerResultDock, setWatermancerResultDock] = useState<'center' | 'left' | 'right'>(
    () => loadWatermancerResultDock(),
  );
  const [watermancerFeedbackEnabled, setWatermancerFeedbackEnabled] = useState(
    () => watermancerFollowEnabled
      ? false
      : loadWatermancerBooleanPreference(WATERMANCER_FEEDBACK_ENABLED_STORAGE_KEY, true),
  );
  const watermancerFeedbackBeforeFollowRef = useRef<boolean | null>(
    watermancerFollowEnabled
      ? loadWatermancerBooleanPreference(WATERMANCER_FEEDBACK_BEFORE_FOLLOW_STORAGE_KEY, false)
      : null,
  );
  const [watermancerSpotlightIonIds, setWatermancerSpotlightIonIds] = useState<IonId[]>([]);
  const watermancerSpotlightTimerRef = useRef<number | null>(null);
  const clearWatermancerFeedback = useCallback(() => {
    if (watermancerSpotlightTimerRef.current !== null) {
      window.clearTimeout(watermancerSpotlightTimerRef.current);
      watermancerSpotlightTimerRef.current = null;
    }
    setWatermancerSpotlightIonIds([]);
  }, []);
  const spotlightWatermancerIons = useCallback((ionIds: IonId[]) => {
    if (!watermancerFeedbackEnabled || watermancerReadingsView !== 'classic') return;
    const nextIonIds = ACTIVE_ION_IDS.filter(id => ionIds.includes(id));
    if (nextIonIds.length === 0) return;
    if (watermancerSpotlightTimerRef.current !== null) {
      window.clearTimeout(watermancerSpotlightTimerRef.current);
    }
    setWatermancerSpotlightIonIds(nextIonIds);
    watermancerSpotlightTimerRef.current = window.setTimeout(() => {
      setWatermancerSpotlightIonIds([]);
      watermancerSpotlightTimerRef.current = null;
    }, 3200);
  }, [watermancerFeedbackEnabled, watermancerReadingsView]);
  useEffect(() => () => {
    if (watermancerSpotlightTimerRef.current !== null) {
      window.clearTimeout(watermancerSpotlightTimerRef.current);
    }
  }, []);
  const toggleWatermancerFeedback = () => {
    if (watermancerFollowEnabled) return;
    const next = !watermancerFeedbackEnabled;
    setWatermancerFeedbackEnabled(next);
    if (!next) {
      clearWatermancerFeedback();
    }
  };
  const toggleWatermancerFollow = () => {
    const next = !watermancerFollowEnabled;
    setWatermancerFollowEnabled(next);
    if (next) {
      watermancerFeedbackBeforeFollowRef.current = watermancerFeedbackEnabled;
      setWatermancerFeedbackEnabled(false);
      clearWatermancerFeedback();
    } else {
      const previousFeedbackEnabled = watermancerFeedbackBeforeFollowRef.current;
      watermancerFeedbackBeforeFollowRef.current = null;
      if (previousFeedbackEnabled !== null) {
        setWatermancerFeedbackEnabled(previousFeedbackEnabled);
      }
    }
  };
  const toggleWatermancerCompactFollow = () => {
    setWatermancerCompactFollowEnabled(current => !current);
  };
  const selectWatermancerReadingsView = (view: 'compact' | 'classic') => {
    if (view === watermancerReadingsView) return;
    if (view === 'compact' && watermancerFollowEnabled) {
      toggleWatermancerFollow();
    }
    if (view === 'compact') {
      clearWatermancerFeedback();
      setWatermancerCompactBreakdownExpanded(false);
    }
    setWatermancerReadingsView(view);
  };
  const [magnesiumPreference, setMagnesiumPreference] = useState<MagnesiumPreference>('original');
  const [autoFillPriorityPreset, setAutoFillPriorityPreset] = useState<AutoFillPriorityPreset>(() => loadAutoFillSettings().preset);
  const [autoFillCustomPriority, setAutoFillCustomPriority] = useState<IonId[]>(() => loadAutoFillSettings().customPriority);
  const [autoFillDeviationPpm, setAutoFillDeviationPpm] = useState(() => loadAutoFillSettings().deviationPpm);
  const [overshootSettings, setOvershootSettings] = useState<OvershootSettings>(() => loadOvershootSettings());
  const [brewerDropsPerMl, setBrewerDropsPerMl] = useState(() => loadDropsPerMl());
  const guideExportRef = useRef<HTMLElement | null>(null);
  const [guideJpgStatus, setGuideJpgStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [brewerFlavor, setBrewerFlavor] = useState<BrewerFlavorInput>(DEFAULT_BREWER_FLAVOR);
  const [brewerRecipeOverride, setBrewerRecipeOverride] = useState<Week1Recipe | null>(null);
  const [brewerRecipeHandoffToken, setBrewerRecipeHandoffToken] = useState(0);
  const [externalRecipeId, setExternalRecipeId] = useState('custom');
  const [watermancerMatchMode, setWatermancerMatchMode] = useState<'automatic' | 'manual'>('automatic');
  const [watermancerManualRoute, setWatermancerManualRoute] = useState<WatermancerRouteCandidate | null>(null);
  const watermancerMatchModeRef = useRef<'automatic' | 'manual'>('automatic');
  const watermancerAutomaticRouteRef = useRef<WatermancerRouteCandidate | null>(null);
  function enterWatermancerManualMode() {
    if (nerdLevel !== 'watermancer' || watermancerMatchModeRef.current === 'manual') return;
    const route = watermancerAutomaticRouteRef.current;
    if (route) setWatermancerManualRoute(cloneWatermancerRouteCandidate(route));
    watermancerMatchModeRef.current = 'manual';
    setWatermancerMatchMode('manual');
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerBestMatchMessage(null);
  }
  const addMineralWater = (partial?: { name?: string; ions?: Partial<Record<IonId, string>>; metadata?: Partial<Record<keyof WaterMetadata, string>>; volumeMl?: string; sourceLocalId?: string }) => {
    enterWatermancerManualMode();
    const entry: MineralWaterEntry = {
      id: newMwId(),
      name: partial?.name ?? '',
      ions: partial?.ions ?? {},
      metadata: partial?.metadata ?? {},
      volumeMl: partial?.volumeMl ?? '0',
      sourceLocalId: partial?.sourceLocalId,
    };
    setMineralWaters(prev => {
      const duplicateSourceWater = entry.sourceLocalId && prev.some(existing =>
        existing.sourceLocalId === entry.sourceLocalId
        || (
          existing.name.trim() === entry.name.trim()
          && ACTIVE_ION_IDS.every(id => Math.abs(num(existing.ions[id] ?? '') - num(entry.ions[id] ?? '')) < 0.5)
        )
      );
      if (duplicateSourceWater) {
        return prev;
      }
      return [...prev, entry];
    });
    return entry;
  };
  const handleScannedMineralWater = (ions: Partial<Record<IonId, string>>) => {
    addMineralWater({
      name: 'Scanned mineral water',
      ions,
      volumeMl: '0',
    });
  };
  const addReferenceWater = (water: typeof EMPIRICAL_WATERS[number]) => {
    const ions: Partial<Record<IonId, string>> = {};
    for (const [id, value] of Object.entries(water.ions)) {
      if (value > 0) ions[id as IonId] = String(value);
    }
    addMineralWater({
      name: water.name,
      ions,
      metadata: { tds: String(water.metadata.tds ?? '') },
      sourceLocalId: `reference:${water.id}`,
    });
  };
  const updateMineralWater = (id: string, patch: Partial<MineralWaterEntry>) => {
    enterWatermancerManualMode();
    setMineralWaters(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
  };
  const removeMineralWater = (id: string) => {
    enterWatermancerManualMode();
    setMineralWaters(prev => prev.filter(e => e.id !== id));
  };
  const addAdditionWater = (partial?: { name?: string; ions?: Partial<Record<IonId, string>>; metadata?: Partial<Record<keyof WaterMetadata, string>>; volumeMl?: string }) => {
    enterWatermancerManualMode();
    const entry: MineralWaterEntry = {
      id: newMwId(),
      name: partial?.name ?? '',
      ions: partial?.ions ?? {},
      metadata: partial?.metadata ?? {},
      volumeMl: partial?.volumeMl ?? '0',
    };
    setAdditionWaters(prev => [...prev, entry]);
    return entry;
  };
  const updateAdditionWater = (id: string, patch: Partial<MineralWaterEntry>) => {
    enterWatermancerManualMode();
    setAdditionWaters(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
  };
  const removeAdditionWater = (id: string) => {
    enterWatermancerManualMode();
    setAdditionWaters(prev => prev.filter(e => e.id !== id));
  };
  const watermancerWaterVolumeBaselineRef = useRef(
    new Map<string, { volume: number; ionValues: Record<IonId, number> }>(),
  );
  useEffect(() => {
    const entries = [...mineralWaters, ...additionWaters];
    const nextBaseline = new Map(
      entries.map(entry => [
        entry.id,
        {
          volume: Math.max(0, num(entry.volumeMl)),
          ionValues: Object.fromEntries(
            ACTIVE_ION_IDS.map(id => [id, num(entry.ions[id] ?? '')]),
          ) as Record<IonId, number>,
        },
      ] as const),
    );
    const adjustedIonIds = new Set<IonId>();
    for (const [id, next] of nextBaseline) {
      const previous = watermancerWaterVolumeBaselineRef.current.get(id);
      if (previous) {
        if (next.volume !== previous.volume) {
          ACTIVE_ION_IDS.forEach(ionId => {
            if (previous.ionValues[ionId] > 0 || next.ionValues[ionId] > 0) {
              adjustedIonIds.add(ionId);
            }
          });
        }
        if (next.volume > 0) {
          ACTIVE_ION_IDS.forEach(ionId => {
            if (next.ionValues[ionId] !== previous.ionValues[ionId]) {
              adjustedIonIds.add(ionId);
            }
          });
        }
      } else if (next.volume > 0) {
        ACTIVE_ION_IDS.forEach(ionId => {
          if (next.ionValues[ionId] > 0) adjustedIonIds.add(ionId);
        });
      }
    }
    watermancerWaterVolumeBaselineRef.current = nextBaseline;
    if (adjustedIonIds.size > 0) {
      spotlightWatermancerIons([...adjustedIonIds]);
    }
  }, [additionWaters, mineralWaters, spotlightWatermancerIons]);
  useDebouncedPersistence(() => {
    localStorage.setItem(AUTO_FILL_SETTINGS_STORAGE_KEY, JSON.stringify({
      preset: autoFillPriorityPreset,
      customPriority: autoFillCustomPriority,
      deviationPpm: autoFillDeviationPpm,
    }));
  }, [autoFillPriorityPreset, autoFillCustomPriority, autoFillDeviationPpm]);
  useDebouncedPersistence(() => {
    localStorage.setItem(WATERMANCER_OVERSHOOT_STORAGE_KEY, JSON.stringify(overshootSettings));
  }, [overshootSettings]);
  useDebouncedPersistence(() => {
    localStorage.setItem(DROPPER_CALIBRATION_STORAGE_KEY, String(brewerDropsPerMl));
  }, [brewerDropsPerMl]);
  useDebouncedPersistence(() => {
    localStorage.setItem(WATERMANCER_FEEDBACK_ENABLED_STORAGE_KEY, String(watermancerFeedbackEnabled));
    localStorage.setItem(WATERMANCER_FOLLOW_ENABLED_STORAGE_KEY, String(watermancerFollowEnabled));
    localStorage.setItem(WATERMANCER_READINGS_VIEW_STORAGE_KEY, watermancerReadingsView);
    localStorage.setItem(WATERMANCER_COMPACT_FOLLOW_STORAGE_KEY, String(watermancerCompactFollowEnabled));
    localStorage.setItem(WATERMANCER_RESULT_DOCK_STORAGE_KEY, watermancerResultDock);
    if (watermancerFollowEnabled && watermancerFeedbackBeforeFollowRef.current !== null) {
      localStorage.setItem(
        WATERMANCER_FEEDBACK_BEFORE_FOLLOW_STORAGE_KEY,
        String(watermancerFeedbackBeforeFollowRef.current),
      );
    } else {
      localStorage.removeItem(WATERMANCER_FEEDBACK_BEFORE_FOLLOW_STORAGE_KEY);
    }
  }, [watermancerCompactFollowEnabled, watermancerFeedbackEnabled, watermancerFollowEnabled, watermancerReadingsView, watermancerResultDock]);

  // ── Local waters (curated by user, stored in localStorage) ──
  const [localWaters, setLocalWaters] = useState<LocalWater[]>(() => loadLocalWaters());
  const [editingSavedWaterIds, setEditingSavedWaterIds] = useState<Set<string>>(() => new Set());
  const saveWaters = useCallback((waters: LocalWater[]) => {
    setLocalWaters(waters);
    saveLocalWaters(waters);
  }, []);

  // ── Community waters browser (on-demand from API) ──
  const [communityModalOpen, setCommunityModalOpen] = useState(false);
  const [communityWaters, setCommunityWaters] = useState<CommunityWater[]>([]);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityLoadError, setCommunityLoadError] = useState<string | null>(null);
  const [communityWatersLoaded, setCommunityWatersLoaded] = useState(false);
  const communityWatersRequestRef = useRef<Promise<CommunityWater[]> | null>(null);
  const [communityShareStatus, setCommunityShareStatus] = useState<Record<string, 'sharing' | 'shared' | 'error'>>({});
  const [communitySearch, setCommunitySearch] = useState('');
  const [communitySortIon, setCommunitySortIon] = useState<IonId | 'name'>('magnesium');
  const [communitySortDescending, setCommunitySortDescending] = useState(true);
  const [waterComparisonOpen, setWaterComparisonOpen] = useState(false);
  const [alchemistMineralWaterOpen, setAlchemistMineralWaterOpen] = useState(false);
  const [selectedWaterComparisonKey, setSelectedWaterComparisonKey] = useState('');
  const loadCommunityWaters = useCallback((): Promise<CommunityWater[]> => {
    if (communityWatersRequestRef.current) return communityWatersRequestRef.current;
    const request = (async () => {
      setCommunityLoading(true);
      try {
        const resp = await fetch(`${API_BASE}/api/waters`);
        if (!resp.ok) throw new Error(`Water catalog request failed (${resp.status})`);
        const data = await resp.json();
        const waters = Array.isArray(data.waters) ? data.waters as CommunityWater[] : [];
        setCommunityWaters(waters);
        setCommunityLoadError(null);
        return waters;
      } catch {
        setCommunityLoadError('The community water catalog is unavailable right now.');
        return [];
      }
      finally {
        setCommunityWatersLoaded(true);
        setCommunityLoading(false);
      }
    })();
    communityWatersRequestRef.current = request;
    void request.finally(() => {
      if (communityWatersRequestRef.current === request) {
        communityWatersRequestRef.current = null;
      }
    });
    return request;
  }, []);
  const openCommunityModal = () => {
    setCommunityModalOpen(true);
  };
  useEffect(() => {
    if (communityModalOpen) void loadCommunityWaters();
  }, [communityModalOpen, loadCommunityWaters]);
  const communityVisibleWaters = useMemo(() => {
    const query = communitySearch.trim().toLowerCase();
    return communityWaters
      .filter(w => w.shared === 'yes')
      .filter(w => !query || w.name.toLowerCase().includes(query))
      .slice()
      .sort((a, b) => {
        if (communitySortIon === 'name') return (communitySortDescending ? 1 : -1) * a.name.localeCompare(b.name);
        const delta = Number(b.ions[communitySortIon] ?? 0) - Number(a.ions[communitySortIon] ?? 0);
        return delta === 0
          ? a.name.localeCompare(b.name)
          : (communitySortDescending ? 1 : -1) * delta;
      });
  }, [communityWaters, communitySearch, communitySortIon, communitySortDescending]);

  // Profile + settings state
  const [profiles, setProfilesState] = useState<WaterProfile[]>(() => loadProfiles());
  const profilesRef = useRef(profiles);
  const persistedProfilesRef = useRef(profiles);
  const profilesDirtyRef = useRef(false);
  const skipProfilesPersistenceRef = useRef(false);
  const setProfiles = useCallback((
    action: WaterProfile[] | ((previous: WaterProfile[]) => WaterProfile[]),
  ) => {
    const next = typeof action === 'function' ? action(profilesRef.current) : action;
    profilesRef.current = next;
    profilesDirtyRef.current = true;
    skipProfilesPersistenceRef.current = false;
    setProfilesState(next);
  }, []);
  const [activeProfileId, setActiveProfileId] = useState<string>(AIKI_DEFAULT_PROFILE.id);
  const [showBrewerSteps, setShowBrewerSteps] = useState<'dry' | 'dropper' | null>(null);
  const [recipeStepsPromptDismissed, setRecipeStepsPromptDismissed] = useState(false);
  const [appTab, setAppTab] = useState<AppTab>('calculator');
  const [calculatorMode, setCalculatorMode] = useState<CalculatorMode>(() => loadCalculatorMode());
  const [calculatorTourMode, setCalculatorTourMode] = useState<CalculatorTourMode | null>(null);
  const calculatorTourTriggerRef = useRef<HTMLButtonElement | null>(null);
  const attemptedCalculatorToursRef = useRef(new Set<CalculatorTourMode>());
  const [concentrateWorkspaceState, setConcentrateWorkspaceState] = useState<ConcentrateWorkspaceStateV1>(
    () => readConcentrateWorkspaceState(loadDiyConcentrateInputs().concentrateWorkspaceState)
      ?? createDefaultConcentrateWorkspaceState(),
  );
  const concentrateWorkspaceStateRef = useRef(concentrateWorkspaceState);
  const updateConcentrateWorkspaceState = useCallback((
    action: ConcentrateWorkspaceStateV1 | ((previous: ConcentrateWorkspaceStateV1) => ConcentrateWorkspaceStateV1),
  ) => {
    const next = typeof action === 'function'
      ? action(concentrateWorkspaceStateRef.current)
      : action;
    concentrateWorkspaceStateRef.current = next;
    setConcentrateWorkspaceState(next);
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: next,
    });
  }, []);
  const [ionRatioSeedDraft, setIonRatioSeedDraft] = useState<IonRatioDraft | null>(null);
  const [prepMethod, setPrepMethod] = useState<BrewerPrepMethod>('dropper');
  const [savedPlans, setSavedPlans] = useState<WaterPlan[]>(() => loadWaterPlans());
  const [plansOpen, setPlansOpen] = useState(false);
  const concentrateRecipeHandoff = concentrateWorkspaceState.diyRecipe.handoff;
  const [concentrateSnapshot, setConcentrateSnapshot] = useState<WaterPlanConcentrateSnapshot>(DEFAULT_WATER_PLAN_CONCENTRATE);
  const [pendingConcentrateRestore, setPendingConcentrateRestore] = useState<WaterPlanConcentrateSnapshot | null>(null);
  const updateConcentratePlan = useCallback((
    workflow: 'recipe' | 'stock-builder' | 'lotus',
    plan: MassConcentratePlanSnapshot,
  ) => {
    updateConcentrateWorkspaceState(previous => workflow === 'recipe'
      ? { ...previous, diyRecipe: { ...previous.diyRecipe, plan } }
      : workflow === 'stock-builder'
        ? { ...previous, diyStockBuilder: plan }
        : { ...previous, lotusDrops: plan });
  }, [updateConcentrateWorkspaceState]);
  const saveRecipeConcentratePlan = useCallback((plan: MassConcentratePlanSnapshot) => {
    updateConcentratePlan('recipe', plan);
  }, [updateConcentratePlan]);
  const saveStockBuilderPlan = useCallback((plan: MassConcentratePlanSnapshot) => {
    updateConcentratePlan('stock-builder', plan);
  }, [updateConcentratePlan]);
  const saveLotusDropsPlan = useCallback((plan: MassConcentratePlanSnapshot) => {
    updateConcentratePlan('lotus', plan);
  }, [updateConcentratePlan]);
  const changeDiyConcentrateMode = useCallback((mode: 'recipe' | 'stock-builder') => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, selectedGoal: 'diy', diyMode: mode }));
  }, [updateConcentrateWorkspaceState]);
  const selectDiySavedRecipe = useCallback((recipeId: string | null) => {
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      diyRecipe: { selectedRecipeId: recipeId, handoff: null, plan: null },
    }));
  }, [updateConcentrateWorkspaceState]);
  const updateApaxConcentrate = useCallback((apaxLab: ConcentrateWorkspaceStateV1['apaxLab']) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, apaxLab }));
  }, [updateConcentrateWorkspaceState]);
  const updateApaxMixer = useCallback((apaxMixer: NonNullable<ConcentrateWorkspaceStateV1['apaxMixer']>) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, apaxMixer }));
  }, [updateConcentrateWorkspaceState]);
  const updateLotusMixer = useCallback((lotusMixer: NonNullable<ConcentrateWorkspaceStateV1['lotusMixer']>) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, lotusMixer }));
  }, [updateConcentrateWorkspaceState]);
  const updateDiyRecipeMixer = useCallback((diyRecipeMixer: NonNullable<ConcentrateWorkspaceStateV1['diyRecipeMixer']>) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, diyRecipeMixer }));
  }, [updateConcentrateWorkspaceState]);
  const updateDiySingleSaltMixer = useCallback((diySingleSaltMixer: NonNullable<ConcentrateWorkspaceStateV1['diySingleSaltMixer']>) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, diySingleSaltMixer }));
  }, [updateConcentrateWorkspaceState]);
  const updateLotusBottleVolume = useCallback((lotusBottleVolumeMl: FixedBottleVolumeMl) => {
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      lotusBottleVolumeMl,
      ...(lotusBottleVolumeMl === 60 || lotusBottleVolumeMl === 100
        ? {}
        : { lotusCustomBottleVolumeMl: lotusBottleVolumeMl }),
    }));
  }, [updateConcentrateWorkspaceState]);
  const updateLotusScaleReadsTenth = useCallback((lotusScaleReadsTenth: boolean) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, lotusScaleReadsTenth }));
  }, [updateConcentrateWorkspaceState]);
  const clearDiyRecipeSelection = useCallback(() => {
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
    }));
  }, [updateConcentrateWorkspaceState]);
  const consumeConcentrateRestore = useCallback(() => setPendingConcentrateRestore(null), []);
  useEffect(() => {
    const restoreWorkspaceState = () => {
      const stored = readConcentrateWorkspaceState(loadDiyConcentrateInputs().concentrateWorkspaceState);
      if (!stored) return;
      concentrateWorkspaceStateRef.current = stored;
      setConcentrateWorkspaceState(stored);
    };
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, restoreWorkspaceState);
    return () => window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, restoreWorkspaceState);
  }, []);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('liters');
  const [nerdLevel, setNerdLevel] = useState<NerdLevel>(() => (
    calculatorMode === 'watermancer' ? 'watermancer' : 'alchemist'
  ));
  const [watermancerTargetSource, setWatermancerTargetSource] = useState<WatermancerTargetSourceId>(
    () => loadWatermancerTargetSource(),
  );
  const watermancerTargetSourceRef = useRef(watermancerTargetSource);
  watermancerTargetSourceRef.current = watermancerTargetSource;
  const [watermancerTargetOverride, setWatermancerTargetOverride] = useState<IonicTargetValues | null>(null);
  const [watermancerStrengthPercent, setWatermancerStrengthPercent] = useState(
    DEFAULT_WATERMANCER_STRENGTH_PERCENT,
  );
  const [watermancerImportedRecipeName, setWatermancerImportedRecipeName] = useState<string | null>(null);
  const [watermancerUsedSaltIds, setWatermancerUsedSaltIds] = useState<string[]>([]);
  const [showWatermancerMemeSalts, setShowWatermancerMemeSalts] = useState(false);
  const [watermancerMemeSaltFlashNonce, setWatermancerMemeSaltFlashNonce] = useState(0);
  const [autoCraftPreset, setAutoCraftPreset] = useState<AutoCraftPreset>('closest-match');
  const [watermancerSaltObjective, setWatermancerSaltObjective] = useState<AutoCraftObjective>('balanced');
  const [watermancerMatchingMode, setWatermancerMatchingMode] = useState<WatermancerMatchingMode>('target-values');
  const [watermancerRatioSwaps, setWatermancerRatioSwaps] = useState<Record<RatioSwapKey, boolean>>({
    'gh-kh': false,
    'mg-ca': false,
    'cl-so4': false,
  });
  const swapWatermancerRatio = (key: RatioSwapKey) => {
    setWatermancerRatioSwaps(previous => ({ ...previous, [key]: !previous[key] }));
  };
  const [watermancerRecalculationNonce, setWatermancerRecalculationNonce] = useState(0);
  const [watermancerBestMatchDeviationMode, setWatermancerBestMatchDeviationMode] = useState<WatermancerBestMatchDeviationMode | null>(null);
  const [watermancerIonSourcePreferences, setWatermancerIonSourcePreferences] = useState<Record<IonId, WatermancerIonSourcePreference>>(
    () => loadWatermancerIonSourcePreferences(),
  );
  useDebouncedPersistence(() => {
    localStorage.setItem(
      WATERMANCER_ION_SOURCE_STORAGE_KEY,
      JSON.stringify(watermancerIonSourcePreferences),
    );
  }, [watermancerIonSourcePreferences]);
  const [watermancerBestMatchPreview, setWatermancerBestMatchPreview] = useState<WatermancerBestMatchPreview | null>(null);
  const [watermancerAppliedBestMatchRoute, setWatermancerAppliedBestMatchRoute] = useState<WatermancerRouteCandidate | null>(null);
  const [watermancerBestMatchMessage, setWatermancerBestMatchMessage] = useState<string | null>(null);
  const [watermancerBestMatchRunning, setWatermancerBestMatchRunning] = useState(false);
  const [watermancerActionRunning, setWatermancerActionRunning] = useState(false);
  const [watermancerActionMessage, setWatermancerActionMessage] = useState<string | null>(null);
  const watermancerActionBusyRef = useRef(false);
  const watermancerActionGenerationRef = useRef(0);
   const [watermancerDoseOverridesMg, setWatermancerDoseOverridesMg] = useState<Record<string, number>>({});
   const [watermancerDoseInputDrafts, setWatermancerDoseInputDrafts] = useState<Record<string, string>>({});
   const [watermancerSilicaDrops, setWatermancerSilicaDrops] = useState(0);
    const [watermancerSilicaTargetEnabled, setWatermancerSilicaTargetEnabled] = useState(false);
    const [watermancerSilicaTargetPpmInput, setWatermancerSilicaTargetPpmInput] = useState('');
   const watermancerDoseInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [watermancerShareStatus, setWatermancerShareStatus] = useState<'idle' | 'downloaded' | 'shared' | 'error'>('idle');
  const [sodiumCorrectionOn, setSodiumCorrectionOn] = useState(false);
   const [wmProfiles, setWmProfilesState] = useState<WatermancerProfile[]>(() => loadWatermancerProfiles());
   const wmProfilesRef = useRef(wmProfiles);
   const persistedWmProfilesRef = useRef(wmProfiles);
   const wmProfilesDirtyRef = useRef(false);
   const skipWmProfilesPersistenceRef = useRef(false);
   const setWmProfiles = useCallback((
     action: WatermancerProfile[] | ((previous: WatermancerProfile[]) => WatermancerProfile[]),
   ) => {
     const next = typeof action === 'function' ? action(wmProfilesRef.current) : action;
     wmProfilesRef.current = next;
     wmProfilesDirtyRef.current = true;
     skipWmProfilesPersistenceRef.current = false;
     setWmProfilesState(next);
   }, []);
  useEffect(() => {
  const handleProfileStorage = (event: Event) => {
    const key = event instanceof StorageEvent ? event.key : null;
    if (key === null || key === getAccountSyncStorageKey(PROFILES_KEY)) {
         const incoming = loadProfiles();
         if (profilesDirtyRef.current) {
           const merged = mergeProfileCollections(
             persistedProfilesRef.current,
             profilesRef.current,
             incoming,
           );
           persistedProfilesRef.current = incoming;
           if (!sameProfileCollection(profilesRef.current, merged)) {
             profilesRef.current = merged;
             setProfilesState(merged);
           }
         } else {
           persistedProfilesRef.current = incoming;
           if (!sameProfileCollection(profilesRef.current, incoming)) {
             profilesRef.current = incoming;
             skipProfilesPersistenceRef.current = true;
             setProfilesState(incoming);
           }
         }
       }
    if (key === null || key === getAccountSyncStorageKey(WATERMANCER_PROFILES_STORAGE_KEY)) {
         const incoming = loadWatermancerProfiles();
          const normalizedIncoming = deduplicateWatermancerProfiles(incoming);
          const previousProfiles = [...wmProfilesRef.current, ...persistedWmProfilesRef.current];
          const applyIncomingProfiles = (nextProfiles: WatermancerProfile[]) => {
            const remappedSource = remapSavedWatermancerTargetSource(
              watermancerTargetSourceRef.current,
              previousProfiles,
              nextProfiles,
            ) as WatermancerTargetSourceId;
            if (remappedSource !== watermancerTargetSourceRef.current) {
              watermancerTargetSourceRef.current = remappedSource;
              setWatermancerTargetSource(remappedSource);
            }
            wmProfilesRef.current = nextProfiles;
            setWmProfilesState(nextProfiles);
          };
         if (wmProfilesDirtyRef.current) {
            const merged = mergeWatermancerProfileCollections(
             persistedWmProfilesRef.current,
             wmProfilesRef.current,
             incoming,
           );
           persistedWmProfilesRef.current = incoming;
           if (!sameProfileCollection(wmProfilesRef.current, merged)) {
              applyIncomingProfiles(merged);
           }
         } else {
           persistedWmProfilesRef.current = incoming;
            if (!sameProfileCollection(wmProfilesRef.current, normalizedIncoming)) {
             skipWmProfilesPersistenceRef.current = true;
               applyIncomingProfiles(normalizedIncoming);
           }
         }
      }
    };
  window.addEventListener('storage', handleProfileStorage);
  window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, handleProfileStorage);
  return () => {
    window.removeEventListener('storage', handleProfileStorage);
    window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, handleProfileStorage);
  };
  }, []);
  const [activeRecipeId, setActiveRecipeId] = useState<string>('custom');
  const [savedRecipes, setSavedRecipes] = useState<SaltRecipe[]>(() => loadSavedRecipes());
  const concentrateRecipePickerOptions = useMemo(
    () => [...savedRecipes, ...OPTIONAL_SALT_RECIPES],
    [savedRecipes],
  );
  const [sharedRecipeNotice, setSharedRecipeNotice] = useState<string | null>(null);
  const sharedRecipeHandledRef = useRef(false);
  const [profileSortMode, setProfileSortMode] = useState<ProfilePickerSortMode>(() => loadProfilePickerSortMode());
  const savedProfileValues = useMemo(
    () => [
      ...wmProfiles.map(profile => `saved:${profile.id}`),
      ...savedRecipes.map(recipe => `recipe:${recipe.id}`),
    ],
    [savedRecipes, wmProfiles],
  );
  const handleProfileSortModeChange = useCallback((mode: ProfilePickerSortMode) => {
    setProfileSortMode(mode);
    saveProfilePickerSortMode(mode);
  }, []);
  useDebouncedPersistence(() => saveSavedRecipes(savedRecipes), [savedRecipes]);
  useDebouncedPersistence(() => saveWaterPlans(savedPlans), [savedPlans]);
  const sessionBaselineRef = useRef<string | null>(null);
  const lastAutoSavedSignatureRef = useRef<string | null>(null);
  const autoSaveTimerRef = useRef<number | null>(null);

  const activeProfile = profiles.find(p => p.id === activeProfileId) ?? AIKI_DEFAULT_PROFILE;
  const activeRanges: RangeSet = activeProfile.ranges;
  const showBrewer = calculatorMode === 'brewer';
  const showAlchemist = calculatorMode === 'alchemist';
  const showWatermancer = calculatorMode === 'watermancer';
  const showRecipeMode = showBrewer || showAlchemist;
  const currentCalculatorTourMode: CalculatorTourMode | null = showBrewer
    ? 'brewer'
    : showAlchemist
      ? 'alchemist'
      : showWatermancer
        ? 'watermancer'
        : null;
  useEffect(() => {
    if (appTab !== 'calculator' || !currentCalculatorTourMode) return;
    if (attemptedCalculatorToursRef.current.has(currentCalculatorTourMode)) return;
    attemptedCalculatorToursRef.current.add(currentCalculatorTourMode);
    if (!hasSeenCalculatorTour(currentCalculatorTourMode)) {
      setCalculatorTourMode(currentCalculatorTourMode);
    }
  }, [appTab, currentCalculatorTourMode]);
  const saltTableEntries = useMemo(() => {
    type SaltTableEntry =
      | { kind: 'group'; id: BrewerSaltGroupId; label: string }
      | {
        kind: 'salt';
        salt: typeof SALTS[number];
        index: number;
        groupId: BrewerSaltGroupId | null;
        contributesToKh: boolean;
      };
    const entries: SaltTableEntry[] = [];
    if (showBrewer) {
      for (const group of brewerSaltGroups) {
        entries.push({ kind: 'group', id: group.id, label: group.label });
        for (const row of group.rows) {
          entries.push({
            kind: 'salt',
            salt: row.salt,
            index: row.index,
            groupId: group.id,
            contributesToKh: row.contributesToKh,
          });
        }
      }
    } else {
      for (const row of mineralRecipeSaltRows) {
        entries.push({ kind: 'salt', ...row, groupId: null, contributesToKh: false });
      }
    }
    return entries;
  }, [brewerSaltGroups, mineralRecipeSaltRows, showBrewer]);
  const effectiveAutoFillPreset: AutoFillPriorityPreset = showAlchemist || showBrewer
    ? 'balanced-gh-kh'
    : autoFillPriorityPreset;
  const activeAutoFillPriority = effectiveAutoFillPreset === 'custom'
    ? autoFillCustomPriority
    : AUTO_FILL_PRIORITY_PRESETS[effectiveAutoFillPreset].ions;
  const effectiveAutoFillDeviationPpm = showAlchemist || showBrewer ? 0 : autoFillDeviationPpm;
  const waterComparisonSources = useMemo<WaterComparisonSource[]>(() => {
    const seenProfiles = new Set<string>();
    const sources: WaterComparisonSource[] = [];
    const addUnique = (source: WaterComparisonSource) => {
      const signature = waterIonSignature(source.ions);
      if (seenProfiles.has(signature)) return;
      seenProfiles.add(signature);
      sources.push(source);
    };

    // Prefer the water currently in the base, then saved waters, then the
    // database catalog. This keeps adding a water from creating duplicate
    // selector options for the same modeled ion profile.
    mineralWaters.forEach(entry => addUnique({
      key: `current:${entry.id}`,
      name: entry.name.trim() || 'Current base water',
      ions: numericIons(entry.ions),
      metadata: metadataToNumbers(entry.metadata),
    }));
    localWaters.forEach(water => addUnique({
      key: `saved:${water.id}`,
      name: water.name || 'Saved water',
      ions: numericIons(water.ions),
      databaseId: water.sourceId,
      metadata: water.metadata,
    }));
    communityWaters
      .filter(water => water.shared === 'yes')
      .forEach(water => addUnique({
        key: `database:${water.id}`,
        name: water.name || `Water #${water.id}`,
        ions: numericIons(water.ions),
        databaseId: water.id,
        metadata: water.metadata,
      }));

    return sources;
  }, [mineralWaters, localWaters, communityWaters]);
  const selectedWaterComparisonSource = useMemo(
    () => waterComparisonSources.find(source => source.key === selectedWaterComparisonKey) ?? waterComparisonSources[0],
    [selectedWaterComparisonKey, waterComparisonSources],
  );
  const closestWaterMatch = useMemo(() => {
    if (!selectedWaterComparisonSource) return undefined;
    const selectedSignature = waterIonSignature(selectedWaterComparisonSource.ions);
    return communityWaters
      .filter(water => water.shared === 'yes' && water.id !== selectedWaterComparisonSource.databaseId)
      .map(water => {
        const ions = numericIons(water.ions);
        return {
          water,
          ions,
          distance: waterIonDistance(selectedWaterComparisonSource.ions, ions),
        };
      })
      .filter(match => waterIonSignature(match.ions) !== selectedSignature)
      .sort((a, b) => a.distance - b.distance)[0];
  }, [communityWaters, selectedWaterComparisonSource]);
  const handleNerdLevelChange = (level: NerdLevel) => {
    if (level === 'brewer') return;
    if (nerdLevel === 'watermancer' && level !== 'watermancer') {
      // Invalidate any deferred best-match callback before leaving the
      // Watermancer workspace so it cannot write results into another mode.
      watermancerActionGenerationRef.current += 1;
      watermancerActionBusyRef.current = false;
      setWatermancerBestMatchRunning(false);
      setWatermancerActionRunning(false);
      setWatermancerActionMessage(null);
      setWatermancerTargetOverride(null);
      watermancerMatchModeRef.current = 'automatic';
      setWatermancerMatchMode('automatic');
      setWatermancerManualRoute(null);
      setWatermancerAppliedBestMatchRoute(null);
    }
    if (nerdLevel === 'alchemist' && level !== 'alchemist') {
      // Concentrate controls belong to the Alchemist recipe lab. Do not let
      // their hidden state change Watermancer or Brewer salt amounts/labels.
      setConcentrateOn(false);
      setSplitMode(false);
    }
    setNerdLevel(level);
  };
  const handleCalculatorModeChange = (mode: CalculatorMode) => {
    handleNerdLevelChange(mode === 'watermancer' ? 'watermancer' : 'alchemist');
    setCalculatorMode(mode);
    setAppTab('calculator');
  };
  const closeCalculatorTour = (reason: ConcentrateTourCloseReason) => {
    if (reason === 'skip' && calculatorTourMode) {
      rememberCalculatorTour(calculatorTourMode);
    }
    setCalculatorTourMode(null);
    window.requestAnimationFrame(() => calculatorTourTriggerRef.current?.focus({ preventScroll: true }));
  };
  const finishCalculatorTour = () => {
    if (calculatorTourMode) rememberCalculatorTour(calculatorTourMode);
    setCalculatorTourMode(null);
    window.requestAnimationFrame(() => calculatorTourTriggerRef.current?.focus({ preventScroll: true }));
  };
  // Persist on changes
  useDebouncedPersistence(() => {
    const latestProfiles = profilesRef.current;
    saveProfiles(latestProfiles);
    persistedProfilesRef.current = latestProfiles;
    profilesDirtyRef.current = false;
  }, [profiles], 250, skipProfilesPersistenceRef);
  useDebouncedPersistence(() => saveActiveProfileId(activeProfileId), [activeProfileId]);
  useDebouncedPersistence(() => saveNerdLevel(nerdLevel), [nerdLevel]);
  useDebouncedPersistence(() => saveCalculatorMode(calculatorMode), [calculatorMode]);
  useDebouncedPersistence(() => {
    const latestProfiles = wmProfilesRef.current;
    saveWatermancerProfiles(latestProfiles);
    persistedWmProfilesRef.current = latestProfiles;
    wmProfilesDirtyRef.current = false;
  }, [wmProfiles], 250, skipWmProfilesPersistenceRef);
  useDebouncedPersistence(() => {
    localStorage.setItem(WATERMANCER_TARGET_SOURCE_STORAGE_KEY, watermancerTargetSource);
  }, [watermancerTargetSource]);

  useEffect(() => {
    const normalizedSource = normalizeWatermancerTargetSourceForSavedItems(
      watermancerTargetSource,
      wmProfiles,
      savedRecipes,
    );
    if (normalizedSource !== watermancerTargetSource) {
      setWatermancerTargetSource(normalizedSource);
      return;
    }
    if (
      watermancerTargetSource.startsWith('saved:')
      && !wmProfiles.some(profile => profile.id === watermancerTargetSource.slice('saved:'.length))
    ) {
      setWatermancerTargetSource('safe-profile');
    }
  }, [savedRecipes, watermancerTargetSource, wmProfiles]);

  const handleWatermancerTargetSourceChange = (source: WatermancerTargetSourceId) => {
    enterWatermancerManualMode();
    setWatermancerTargetOverride(null);
    setWatermancerImportedRecipeName(null);
    setWatermancerTargetSource(source);
    if (source.startsWith('recipe:')) {
      const silicaTargetPpm = getOptionalSaltSilicaTargetPpm(source.slice('recipe:'.length));
      if (silicaTargetPpm !== undefined) {
        setWatermancerSilicaTargetPpmInput(String(silicaTargetPpm));
        setWatermancerSilicaTargetEnabled(true);
        setWatermancerSilicaDrops(watermancerSilicaDropsForTarget(silicaTargetPpm, L));
      }
    }
  };
  const handleWatermancerTargetOverrideChange = (targets: IonicTargetValues | null) => {
    enterWatermancerManualMode();
    setWatermancerTargetOverride(targets);
    setWatermancerImportedRecipeName(null);
  };
  const handleWatermancerMatchingModeChange = (mode: WatermancerMatchingMode) => {
    if (mode === 'ratios' && !watermancerRatioModeAvailable) return;
    if (mode === watermancerMatchingMode) return;
    watermancerActionGenerationRef.current += 1;
    watermancerActionBusyRef.current = false;
    setWatermancerBestMatchRunning(false);
    setWatermancerActionRunning(false);
    setWatermancerActionMessage(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerManualRoute(null);
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerMatchingMode(mode);
  };

  const handleSelectProfile = (id: string) => setActiveProfileId(id);
  const handleSaveProfile = (profile: WaterProfile) => {
    setProfiles(prev => {
      const existing = prev.find(p => p.id === profile.id);
      if (existing) return prev.map(p => p.id === profile.id ? profile : p);
      return [...prev, profile];
    });
    setActiveProfileId(profile.id);
  };
  const handleDeleteProfile = (id: string) => {
    setProfiles(prev => prev.filter(p => p.id !== id));
    if (activeProfileId === id) setActiveProfileId(AIKI_DEFAULT_PROFILE.id);
  };
  const handleSaveWmProfile = (profile: WatermancerProfile) => {
    setWmProfiles(prev => {
      const existing = prev.find(p => p.id === profile.id);
      if (existing) return prev.map(p => p.id === profile.id ? profile : p);
      return [...prev, profile];
    });
  };
  const handleDeleteWmProfile = (id: string) => {
    if (!wmProfiles.some(profile => profile.id === id)) return;
    setWmProfiles(prev => prev.filter(profile => profile.id !== id));
    if (watermancerTargetSource === `saved:${id}`) {
      setWatermancerTargetSource('safe-profile');
      setWatermancerTargetOverride(null);
    }
  };

  const L = num(liters);
  const batchMl = L * 1000;

  // Combined mineral-water state. Both base and addition sources contribute to
  // the final batch; sourceScale keeps overfilled entries physically possible.
  const rawAdditionMl = additionWaters.reduce((s, e) => s + num(e.volumeMl), 0);
  const rawBaseMl = mineralWaters.reduce((s, e) => s + num(e.volumeMl), 0);
  const rawSourceMl = rawBaseMl + rawAdditionMl;
  // If sources exceed the final batch, normalize their proportions so the
  // displayed and calculated water still totals exactly one batch.
  const sourceScale = batchMl > 0 ? Math.min(1, batchMl / rawSourceMl || 0) : 0;
  const totalMineralMl = rawAdditionMl * sourceScale;
  const totalBaseMl = rawBaseMl * sourceScale;
  const tdsMl = Math.max(batchMl - totalMineralMl - totalBaseMl, 0);
  const overfill = rawSourceMl > batchMl && batchMl > 0;
  const dil = batchMl > 0 ? (totalMineralMl + totalBaseMl) / batchMl : 0;

  const saltTargets = useMemo(() => {
    const m: Record<string, number> = {};
    SALTS.forEach((s, i) => { m[s.id] = num(safeRows[i].target); });
    return m;
  }, [safeRows]);

  const brewerSuggestedSaltTargets = useMemo(
    () => brewerSaltSuggestion(brewerFlavor),
    [brewerFlavor],
  );
  const brewerSuggestedIons = useMemo(
    () => computeIonTotals(brewerSuggestedSaltTargets, {}, 1),
    [brewerSuggestedSaltTargets],
  );
  const applyBrewerFlavor = useCallback((flavor: BrewerFlavorInput) => {
    const suggestedSaltTargets = brewerSaltSuggestion(flavor);
    setBrewerRecipeOverride(null);
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setRows(SALTS.map(salt => ({
      target: suggestedSaltTargets[salt.id]
        ? String(suggestedSaltTargets[salt.id])
        : '',
      formIdx: salt.defaultFormIdx ?? 0,
    })));
  }, []);
  const handleBrewerFlavorChange = useCallback((flavor: BrewerFlavorInput) => {
    setBrewerFlavor(flavor);
    applyBrewerFlavor(flavor);
  }, [applyBrewerFlavor]);
  const handleApplyWeek1Recipe = (recipe: Week1Recipe) => {
    handleCalculatorModeChange('brewer');
    setBrewerRecipeOverride(recipe);
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setBrewerRecipeHandoffToken(token => token + 1);
    setRows(SALTS.map(salt => ({
      target: recipe.targets[salt.id] ? String(recipe.targets[salt.id]) : '',
      formIdx: recipe.formIdx[salt.id] ?? salt.defaultFormIdx ?? 0,
    })));
  };
  // Weighted-average concentrations across all bottled water sources. Base
  // water and addition water are both part of the final batch composition.
  const combinedBottledIons = useMemo(() => {
    const m = {} as Partial<Record<IonId, number>>;
    if (!showAlchemist && !showWatermancer) {
      for (const id of ACTIVE_ION_IDS) m[id] = 0;
      return m;
    }
    for (const id of ACTIVE_ION_IDS) {
      let weighted = 0, totalVol = 0;
      for (const entry of [...mineralWaters, ...additionWaters]) {
        const vol = num(entry.volumeMl);
        if (vol > 0) {
          weighted += (num(entry.ions[id] ?? '') * vol);
          totalVol += vol;
        }
      }
      m[id] = totalVol > 0 ? weighted / totalVol : 0;
    }
    return m;
  }, [mineralWaters, additionWaters, showAlchemist, showWatermancer]);

  const ionTotals = useMemo(
    () => computeIonTotals(saltTargets, combinedBottledIons, showAlchemist || showWatermancer ? dil : 1),
    [saltTargets, combinedBottledIons, dil, showAlchemist, showWatermancer],
  );
  // Brewer is intentionally a simple RO / distilled water workflow. Keep its
  // flavor-generated recipe independent from the advanced water-aware targets
  // used by Alchemist and Watermancer.
  const brewerActiveSaltTargets = useMemo(
    () => brewerRecipeOverride?.targets ?? brewerSuggestedSaltTargets,
    [brewerRecipeOverride, brewerSuggestedSaltTargets],
  );
  const brewerActiveIons = useMemo(
    () => computeIonTotals(brewerActiveSaltTargets, {}, 1),
    [brewerActiveSaltTargets],
  );
  const brewerModeSaltTargets = nerdLevel === 'brewer' ? brewerActiveSaltTargets : saltTargets;
  const brewerModeIonTotals = nerdLevel === 'brewer' ? brewerActiveIons : ionTotals;
  const brewerModeGh = computeGH(brewerModeIonTotals);
  const brewerModeKh = computeKH(brewerModeIonTotals);
  const brewerModeTds = Object.values(brewerModeIonTotals).reduce((total, ppm) => total + ppm, 0);

  const hasMineralWater = useMemo(
    () => (showAlchemist || showWatermancer) && [...mineralWaters, ...additionWaters].some(entry => num(entry.volumeMl) > 0),
    [showAlchemist, showWatermancer, mineralWaters, additionWaters],
  );

  // Full recipe contribution without base/addition water. These are the
  // targets that mineral-water coverage must replace.
  const saltOnlyIons = useMemo(
    () => computeIonTotals(saltTargets, {}, 1),
    [saltTargets],
  );
  const mixerCatalogWaters = useMemo<WaterMixerDatabaseWater[]>(
    () => [...localWaters, ...communityWaters],
    [communityWaters, localWaters],
  );
  const mixerSavedPlanSources = useMemo<WaterMixerSavedSource[]>(
    () => savedPlans
      .filter(plan => !isAutoSavedWaterPlan(plan) && plan.snapshot.nerdLevel !== 'brewer')
      .map(plan => waterPlanToMixerSource(plan, mixerCatalogWaters)),
    [mixerCatalogWaters, savedPlans],
  );
  const mixerWatermancerProfileSources = useMemo<WaterMixerSavedSource[]>(
    () => wmProfiles.map(watermancerProfileToMixerSource),
    [wmProfiles],
  );
  const mixerSavedAlchemistRecipeSources = useMemo<WaterMixerSavedSource[]>(
    () => savedRecipes.map(recipe => saltRecipeToWaterMixerSource(recipe, 'alchemist')),
    [savedRecipes],
  );
  const mixerBuiltInRecipeSources = useMemo<WaterMixerSavedSource[]>(
    () => [...RECIPES, ...OPTIONAL_SALT_RECIPES]
      .map(recipe => saltRecipeToWaterMixerSource(recipe, 'built-in')),
    [],
  );
  const mixerSavedSources = useMemo<WaterMixerSavedSource[]>(
    () => [
      ...mixerSavedPlanSources,
      ...mixerWatermancerProfileSources,
      ...mixerSavedAlchemistRecipeSources,
      ...mixerBuiltInRecipeSources,
    ],
    [mixerBuiltInRecipeSources, mixerSavedAlchemistRecipeSources, mixerSavedPlanSources, mixerWatermancerProfileSources],
  );
  const handleImportMixerRecipeFile = useCallback(async (file: File): Promise<WaterMixerImportResult> => {
    const parsed = await readWaterMixerImportFile(file);
    if (parsed.kind === 'error') return { error: parsed.message };
    if (parsed.kind === 'recipe') {
      return { recipe: parsed.recipe, provenance: parsed.provenance };
    }
    if (parsed.kind === 'source') return { source: parsed.source, provenance: parsed.provenance };
    return { source: waterPlanToMixerSource(parsed.plan, mixerCatalogWaters) };
  }, [mixerCatalogWaters]);
  const allRecipesForWatermancer = useMemo(
    () => [...BUILT_IN_SALT_RECIPES, ...savedRecipes],
    [savedRecipes],
  );
  const watermancerIonTargets = useMemo<Partial<Record<IonId, number>>>(() => {
    if (watermancerTargetOverride) return watermancerTargetOverride;
    if (watermancerTargetSource === 'salt-table') return saltOnlyIons;
    if (watermancerTargetSource.startsWith('profile:')) {
      const pId = watermancerTargetSource.slice('profile:'.length);
      const p = profiles.find(item => item.id === pId);
      if (p) return Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, p.ranges[id].greenMax]),
      ) as Partial<Record<IonId, number>>;
    }
    if (watermancerTargetSource.startsWith('recipe:')) {
      const recipeId = watermancerTargetSource.slice('recipe:'.length);
      const recipe = allRecipesForWatermancer.find(item => item.id === recipeId);
      return recipe ? ionTotalsForSaltRecipe(recipe) : {};
    }
    if (watermancerTargetSource.startsWith('external:')) {
      const recipeId = watermancerTargetSource.slice('external:'.length);
      const recipe = ROBERT_ASAMI_RECIPES.find(item => item.id === recipeId);
      return recipe ? ionTotalsForSaltRecipe(recipe) : {};
    }
    if (watermancerTargetSource.startsWith('watering-hole:')) {
      const recipeId = watermancerTargetSource.slice('watering-hole:'.length);
      return WATERING_HOLE_WATER_RECIPES.find(item => item.id === recipeId)?.finishedWaterIons ?? {};
    }
    if (watermancerTargetSource.startsWith('lotus:')) {
      const recipeId = watermancerTargetSource.slice('lotus:'.length);
      const recipe = LOTUS_RECIPES.find(item => item.id === recipeId);
      return recipe ? lotusIonTargetsForWatermancer(recipe) : {};
    }
    if (watermancerTargetSource.startsWith('reference:')) {
      const referenceId = watermancerTargetSource.slice('reference:'.length);
      return EMPIRICAL_WATERS.find(item => item.id === referenceId)?.ions ?? {};
    }
    if (watermancerTargetSource.startsWith('saved:')) {
      const pId = watermancerTargetSource.slice('saved:'.length);
      const p = wmProfiles.find(item => item.id === pId);
      if (p) return p.targets;
    }
    return Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, AIKI_DEFAULT_PROFILE.ranges[id].greenMax]),
    ) as Partial<Record<IonId, number>>;
  }, [allRecipesForWatermancer, profiles, saltOnlyIons, watermancerTargetOverride, watermancerTargetSource, wmProfiles]);
  const watermancerEffectiveIonTargets = useMemo(
    () => scaleWatermancerTargets(watermancerIonTargets, watermancerStrengthPercent),
    [watermancerIonTargets, watermancerStrengthPercent],
  );
  const hasSelectedWatermancerProfile = watermancerTargetSource === 'safe-profile'
    || watermancerTargetSource.startsWith('profile:')
    || watermancerTargetSource.startsWith('saved:')
    || watermancerTargetSource.startsWith('watering-hole:');
  const watermancerRatioModeAvailable = ACTIVE_ION_IDS.every(id => {
    const value = watermancerIonTargets[id];
    return Number.isFinite(value) && (value ?? 0) >= 0;
  });
  const handleOpenIonRatios = useCallback(() => {
    setIonRatioSeedDraft(
      hasSelectedWatermancerProfile
        ? createIonRatioDraftFromTargets(watermancerIonTargets)
        : { ...DEFAULT_ION_RATIO_DRAFT },
    );
    setAppTab('ion-ratios');
  }, [hasSelectedWatermancerProfile, watermancerIonTargets]);
  const watermancerBuiltInProfileComparisons = useMemo<WatermancerComparisonProfile[]>(
    () => profiles
      .filter(profile => profile.id !== AIKI_DEFAULT_PROFILE.id
        && profile.id !== WATERMANCER_SENSORY_PROFILE.id)
      .map(profile => ({
        id: `profile:${profile.id}`,
        name: profile.name
          .replace(/^Empirical Water — /, '')
          .replace(/ ionic profile$/, ''),
        targets: Object.fromEntries(
          ACTIVE_ION_IDS.map(id => [id, profile.ranges[id].greenMax]),
        ) as Partial<Record<IonId, number>>,
      })),
    [profiles],
  );
  const watermancerRecipeComparisons = useMemo<WatermancerComparisonProfile[]>(() => [
    ...allRecipesForWatermancer.map(recipe => ({
      id: `recipe:${recipe.id}`,
      name: recipe.name,
      targets: ionTotalsForSaltRecipe(recipe),
    })),
    ...ROBERT_ASAMI_RECIPES.map(recipe => ({
      id: `external:${recipe.id}`,
      name: recipe.name,
      targets: ionTotalsForSaltRecipe(recipe),
    })),
    ...WATERING_HOLE_WATER_RECIPES.map(recipe => ({
      id: `watering-hole:${recipe.id}`,
      name: recipe.name,
      targets: recipe.finishedWaterIons,
    })),
    ...LOTUS_RECIPES.map(recipe => ({
      id: `lotus:${recipe.id}`,
      name: recipe.name,
      targets: lotusIonTargetsForWatermancer(recipe),
    })),
  ], [allRecipesForWatermancer]);
  const watermancerComparisonProfiles = useMemo<WatermancerComparisonProfile[]>(() => [
    ...watermancerBuiltInProfileComparisons,
    ...wmProfiles.map(profile => ({
      id: `saved:${profile.id}`,
      name: profile.name,
      targets: profile.targets,
    })),
    ...watermancerRecipeComparisons,
  ], [watermancerBuiltInProfileComparisons, watermancerRecipeComparisons, wmProfiles]);
  // Combined contribution from all bottled waters (base + addition, already diluted)
  const bottledIons = useMemo(() => {
    const m = {} as Record<IonId, number>;
    for (const ion of IONS) {
      let total = 0;
      for (const entry of [...mineralWaters, ...additionWaters]) {
        const vol = num(entry.volumeMl) * sourceScale;
        if (vol > 0 && batchMl > 0) {
          total += (num(entry.ions[ion.id] ?? '') * vol) / batchMl;
        }
      }
      m[ion.id] = total;
    }
    return m;
  }, [mineralWaters, additionWaters, batchMl, sourceScale]);
  const watermancerIonGaps = Object.fromEntries(
    ACTIVE_ION_IDS.map(id => [
      id,
      Math.max((watermancerEffectiveIonTargets[id] ?? 0) - (bottledIons[id] ?? 0), 0),
    ]),
  ) as Partial<Record<IonId, number>>;
  const watermancerSaltOptions = useMemo(() => SALTS.map((salt, index) => {
    const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0];
    const targetPpm = computeSaltGapOptionPpm(salt, watermancerIonGaps);
    return {
      salt,
      form,
      targetPpm: Number.isFinite(targetPpm) ? Math.max(targetPpm, 0) : 0,
      mg: Number.isFinite(targetPpm) && targetPpm > 0
        ? computeSaltMg(targetPpm, L, form.molarMass, salt.anhydrousMass)
        : 0,
    };
  }), [L, rows, watermancerIonGaps]);
  const watermancerSaltRows = useMemo(
    () => WATERMANCER_SALT_ORDER.map(saltId => {
      const index = SALTS.findIndex(salt => salt.id === saltId);
      return {
        salt: SALTS[index],
        index,
        option: watermancerSaltOptions[index],
      };
    }),
    [watermancerSaltOptions],
  );
  const watermancerFixedSaltDoses = useMemo(() => {
    const fixedDoses: Record<string, number> = {};
    SALTS.forEach((salt, index) => {
      const overrideMg = watermancerDoseOverridesMg[salt.id];
      const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0];
      if (
        watermancerUsedSaltIds.includes(salt.id)
        && Object.prototype.hasOwnProperty.call(watermancerDoseOverridesMg, salt.id)
        && L > 0
      ) {
        fixedDoses[salt.id] = Math.max(0, Number(overrideMg) || 0) * salt.anhydrousMass / (L * form.molarMass);
      }
    });
    return fixedDoses;
  }, [L, rows, watermancerDoseOverridesMg, watermancerUsedSaltIds]);
  const watermancerPlan = useMemo<WatermancerPlan>(() => ({
    targetIons: watermancerEffectiveIonTargets,
    targetStrengthPercent: watermancerStrengthPercent,
    selectedWaters: [...mineralWaters, ...additionWaters],
    selectedSalts: [...watermancerUsedSaltIds],
    fixedWaterVolumes: Object.fromEntries(
      [...mineralWaters, ...additionWaters].map(entry => [entry.id, num(entry.volumeMl)]),
    ),
    fixedSaltDoses: watermancerFixedSaltDoses,
    strategy: autoCraftPreset,
    saltObjective: watermancerSaltObjective,
    matchingMode: watermancerMatchingMode,
    ionPriority: [...activeAutoFillPriority],
    allowOvershoot: overshootSettings.enabled || watermancerBestMatchDeviationMode === 'permissive',
    allowedOvershootIons: overshootSettings.enabled ? [...overshootSettings.allowedIons] : [],
    overshootLimits: overshootSettings.enabled ? { ...overshootSettings.limits } : {},
    // Deficits are strict by default. A user-entered deviation in the
    // per-ion policy box is the only source of a soft deficit allowance.
    softDeficitIons: watermancerBestMatchDeviationMode
      ? watermancerBestMatchDeviationMode === 'permissive'
         ? ACTIVE_ION_IDS.filter(id => (watermancerEffectiveIonTargets[id] ?? 0) > 0)
        : []
      : overshootSettings.enabled
        ? overshootSettings.allowedIons.filter(id => (overshootSettings.limits[id] ?? 0) > 0)
        : [],
    softDeficitLimits: watermancerBestMatchDeviationMode
      ? watermancerBestMatchDeviationMode === 'permissive'
        ? Object.fromEntries(
          ACTIVE_ION_IDS
             .filter(id => (watermancerEffectiveIonTargets[id] ?? 0) > 0)
             .map(id => [id, Math.max(watermancerEffectiveIonTargets[id] ?? 0, 0) * 0.1]),
        )
        : {}
      : overshootSettings.enabled
        ? Object.fromEntries(
          overshootSettings.allowedIons
            .filter(id => (overshootSettings.limits[id] ?? 0) > 0)
            .map(id => [id, overshootSettings.limits[id] ?? 0]),
        )
        : {},
    minimumSaltDosePpm: Object.fromEntries(
      SALTS.map((salt, index) => {
        const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0];
        const dosePpm = L > 0
          ? WATERMANCER_MIN_SALT_MG * salt.anhydrousMass / (L * form.molarMass)
          : 0;
        return [salt.id, dosePpm];
      }),
    ),
    overshootOrder: [...activeAutoFillPriority],
    ionSourcePreferences: { ...watermancerIonSourcePreferences },
  }), [
    activeAutoFillPriority,
    additionWaters,
    autoCraftPreset,
    mineralWaters,
    overshootSettings,
    rows,
    L,
    watermancerSaltObjective,
    watermancerMatchingMode,
    watermancerEffectiveIonTargets,
    watermancerStrengthPercent,
    watermancerUsedSaltIds,
    watermancerBestMatchDeviationMode,
    watermancerFixedSaltDoses,
    watermancerIonSourcePreferences,
  ]);
  const watermancerInputSignature = useMemo(
    () => JSON.stringify({
      plan: watermancerPlan,
      batchMl,
      baseWaters: mineralWaters,
      additionWaters,
    }),
    [additionWaters, batchMl, mineralWaters, watermancerPlan],
  );
  const watermancerInputSignatureRef = useRef(watermancerInputSignature);
  watermancerInputSignatureRef.current = watermancerInputSignature;
  const watermancerWorkerRef = useRef<WatermancerWorkerClient | null>(null);
  const watermancerBestMatchWorkerRef = useRef<WatermancerWorkerClient | null>(null);
  const watermancerWorkerLatestRequestRef = useRef(0);
  const watermancerWorkerFailedRef = useRef(false);
  const [watermancerWorkerResult, setWatermancerWorkerResult] = useState<{
    inputSignature: string;
    result: WatermancerSolverResult;
  } | null>(null);
  const [watermancerWorkerGeneration, setWatermancerWorkerGeneration] = useState(0);
  const markWatermancerWorkerFailed = useCallback(() => {
    if (watermancerWorkerFailedRef.current) return;
    watermancerWorkerFailedRef.current = true;
    const failedClient = watermancerWorkerRef.current;
    watermancerWorkerRef.current = null;
    failedClient?.dispose();
    setWatermancerWorkerGeneration(generation => generation + 1);
  }, []);

  useEffect(() => {
    if (!showWatermancer || watermancerMatchMode !== 'automatic') return;
    // A failed worker gets one clean recreation when matching inputs change.
    // Avoid immediate retry loops for persistent browser/worker failures.
    if (watermancerWorkerFailedRef.current && !watermancerWorkerRef.current) {
      watermancerWorkerFailedRef.current = false;
    }
    if (!watermancerWorkerRef.current) {
      try {
        watermancerWorkerRef.current = createWatermancerWorkerClient(markWatermancerWorkerFailed);
      } catch {
        markWatermancerWorkerFailed();
      }
    }
    const workerClient = watermancerWorkerRef.current;
    if (!workerClient || watermancerWorkerFailedRef.current) return;

    const requestId = watermancerWorkerLatestRequestRef.current + 1;
    watermancerWorkerLatestRequestRef.current = requestId;
    const requestSignature = watermancerInputSignature;
    const requestStartedAt = performance.now();
    setWatermancerWorkerResult(current => (
      current?.inputSignature === requestSignature ? current : null
    ));
    void workerClient.solve({
      plan: cloneWatermancerPlan(watermancerPlan),
      batchMl,
      baseWaters: cloneWatermancerWaters(mineralWaters),
      additionWaters: cloneWatermancerWaters(additionWaters),
    }).then(({ requestId: completedRequestId, elapsedMs, result }) => {
      if (!isLatestWatermancerWorkerRequest(
        completedRequestId,
        watermancerWorkerLatestRequestRef.current,
      )) return;
      if (requestSignature !== watermancerInputSignatureRef.current) return;
      setWatermancerWorkerResult({ inputSignature: requestSignature, result });
      if (import.meta.env.DEV) {
        console.debug('[watermancer] worker solve', {
          requestId: completedRequestId,
          elapsedMs: Number(elapsedMs.toFixed(2)),
          inputToResultMs: Number((performance.now() - requestStartedAt).toFixed(2)),
        });
      }
    }).catch(error => {
      if (error instanceof Error && error.message === 'Watermancer solve superseded.') return;
      if (requestSignature !== watermancerInputSignatureRef.current) return;
      markWatermancerWorkerFailed();
    });
    return undefined;
  }, [
    additionWaters,
    batchMl,
    mineralWaters,
    showWatermancer,
    watermancerInputSignature,
    watermancerMatchMode,
    watermancerPlan,
    watermancerRecalculationNonce,
    markWatermancerWorkerFailed,
  ]);

  useEffect(() => () => {
    watermancerWorkerRef.current?.dispose();
    watermancerWorkerRef.current = null;
    watermancerBestMatchWorkerRef.current?.dispose();
    watermancerBestMatchWorkerRef.current = null;
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const startedAt = performance.now();
    const memory = (performance as Performance & {
      memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
    }).memory;
    const longTaskObserver = typeof PerformanceObserver === 'undefined'
      ? null
      : new PerformanceObserver(list => {
        const durationMs = list.getEntries().reduce((total, entry) => total + entry.duration, 0);
        console.debug('[watermancer] long-task baseline', {
          count: list.getEntries().length,
          durationMs: Number(durationMs.toFixed(2)),
        });
      });
    longTaskObserver?.observe({ entryTypes: ['longtask'] });
    const frameId = window.requestAnimationFrame(() => {
      console.debug('[watermancer] startup baseline', {
        firstFrameMs: Number((performance.now() - startedAt).toFixed(2)),
        usedHeapMb: memory ? Number((memory.usedJSHeapSize / 1_000_000).toFixed(2)) : null,
        heapLimitMb: memory ? Number((memory.jsHeapSizeLimit / 1_000_000).toFixed(2)) : null,
      });
    });
    return () => {
      window.cancelAnimationFrame(frameId);
      longTaskObserver?.disconnect();
    };
  }, []);

  const watermancerLiveResult = useMemo(() => {
    if (!showWatermancer || watermancerMatchMode !== 'automatic') {
      return createInactiveWatermancerResult(watermancerPlan);
    }
    if (watermancerWorkerResult?.inputSignature === watermancerInputSignature) {
      return watermancerWorkerResult.result;
    }
    return createInactiveWatermancerResult(watermancerPlan);
  }, [
    showWatermancer,
    watermancerInputSignature,
    watermancerMatchMode,
    watermancerPlan,
    watermancerWorkerResult,
  ]);
  const beginWatermancerAction = () => {
    // A deferred best-match callback can finish after a mode transition and
    // leave the ref behind even though the UI is no longer busy. Never let an
    // invisible stale lock make the recommendation buttons no-ops.
    if (watermancerActionBusyRef.current && !watermancerActionRunning) {
      watermancerActionBusyRef.current = false;
    }
    if (watermancerActionBusyRef.current) return false;
    watermancerActionBusyRef.current = true;
    setWatermancerActionRunning(true);
    setWatermancerActionMessage(null);
    return true;
  };
  const finishWatermancerAction = () => {
    watermancerActionBusyRef.current = false;
    setWatermancerActionRunning(false);
  };
  const finishWatermancerActionAfterPaint = () => {
    window.setTimeout(finishWatermancerAction, 0);
  };
  const handleFillBaseWaters = () => {
    if (!beginWatermancerAction()) return;
    enterWatermancerManualMode();
    setMineralWaters(prev => autoFillWaterVolumes(
      prev,
      batchMl,
      autoFillTargets,
      additionWaters,
      activeAutoFillPriority,
      effectiveAutoFillDeviationPpm,
      showAlchemist || noRecipeSelected,
      autoFillUsesRecipeTargets,
      showAlchemist ? 0.1 : 1,
      showAlchemist ? 0.5 : 0,
      {
        enabled: showWatermancer && overshootSettings.enabled,
        allowedIons: overshootSettings.allowedIons,
        maxPpm: overshootSettings.limits,
        softDeficitIons: showWatermancer && overshootSettings.enabled
          ? overshootSettings.allowedIons.filter(id => (overshootSettings.limits[id] ?? 0) > 0)
          : [],
        softDeficitLimits: showWatermancer && overshootSettings.enabled
          ? Object.fromEntries(
            overshootSettings.allowedIons
              .filter(id => (overshootSettings.limits[id] ?? 0) > 0)
              .map(id => [id, overshootSettings.limits[id] ?? 0]),
          )
          : {},
        priorityOrder: activeAutoFillPriority,
      },
    ));
    setWatermancerActionMessage('Base waters filled toward the current target.');
    finishWatermancerActionAfterPaint();
  };
  const focusWatermancerStage = (stageName: string) => {
    const stage = document.querySelector<HTMLElement>(`[data-watermancer-stage="${stageName}"]`);
    if (!stage) return;
    const anchorSelector = stageName === 'target'
      ? '[aria-label^="Edit "]'
      : stageName === 'salts'
        ? '.watermancer-salt-table__row'
        : stageName === 'match'
          ? 'details summary'
          : null;
    const anchor = anchorSelector ? stage.querySelector<HTMLElement>(anchorSelector) : null;
    if (anchor) {
      const dock = document.querySelector<HTMLElement>('[aria-label="Current ion readings"]');
      const dockIsPinned = dock && getComputedStyle(dock).position === 'fixed';
      const visibleBottom = dockIsPinned
        ? Math.min(window.innerHeight, dock.getBoundingClientRect().top) - 12
        : window.innerHeight - 16;
      const visibleTop = 16;
      const anchorHeight = Math.min(
        anchor.getBoundingClientRect().height,
        Math.max(0, visibleBottom - visibleTop),
      );
      const anchorTop = visibleTop + Math.max(
        0,
        (visibleBottom - visibleTop - anchorHeight) / 2,
      );
      window.scrollTo({
        top: Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - anchorTop),
        behavior: 'smooth',
      });
    } else {
      stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    stage.focus({ preventScroll: true });
  };
  const handleApplyWatermancerRecommendation = (recommendation: WatermancerMatchRecommendation) => {
    if (!beginWatermancerAction()) return;
    setWatermancerBestMatchMessage(null);
    const action = recommendation.action;
    if (action.type === 'enable-salt') {
      setWatermancerUsedSaltIds(current => current.includes(action.saltId)
        ? current
        : [...current, action.saltId]);
      setWatermancerActionMessage(`${recommendation.label} applied. Recalculating the match.`);
    } else if (action.type === 'relax-source-preference') {
      setWatermancerIonSourcePreferences(current => ({
        ...current,
        [action.ionId]: 'dont-care',
      }));
      setWatermancerActionMessage(`${recommendation.label} applied. Recalculating the match.`);
    } else if (action.type === 'allow-policy-room') {
      setOvershootSettings(current => ({
        enabled: true,
        allowedIons: current.allowedIons.includes(action.ionId)
          ? current.allowedIons
          : [...current.allowedIons, action.ionId],
        limits: {
          ...current.limits,
          [action.ionId]: Math.max(current.limits[action.ionId] ?? 0, action.limitPpm),
        },
      }));
      setWatermancerActionMessage(`${recommendation.label} applied. Recalculating the match.`);
    } else {
      focusWatermancerStage(action.focus);
      setWatermancerActionMessage(`Review the ${action.focus} controls to adjust this constraint.`);
    }
    finishWatermancerActionAfterPaint();
  };
  const handleFindBestWatermancerMatch = () => {
    if (!beginWatermancerAction()) return;
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerManualRoute(null);
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerBestMatchRunning(true);
    setWatermancerBestMatchMessage(null);
    const actionGeneration = watermancerActionGenerationRef.current;
    const snapshot = {
      plan: cloneWatermancerPlan(watermancerPlan),
      batchMl,
      baseWaters: cloneWatermancerWaters(mineralWaters),
      additionWaters: cloneWatermancerWaters(additionWaters),
      inputSignature: watermancerInputSignature,
    };
    const isSnapshotCurrent = () => (
      isWatermancerActionSnapshotCurrent(
        actionGeneration,
        watermancerActionGenerationRef.current,
        snapshot.inputSignature,
        watermancerInputSignatureRef.current,
      )
    );
    if (!isSnapshotCurrent()) {
      setWatermancerBestMatchMessage('Matching inputs changed before the sweep started. Nothing was applied.');
      setWatermancerBestMatchRunning(false);
      finishWatermancerActionAfterPaint();
      return;
    }
    try {
      watermancerBestMatchWorkerRef.current ??= createWatermancerWorkerClient(() => {
        watermancerBestMatchWorkerRef.current?.dispose();
        watermancerBestMatchWorkerRef.current = null;
      });
    } catch {
      watermancerBestMatchWorkerRef.current = null;
    }
    const workerClient = watermancerBestMatchWorkerRef.current;
    if (!workerClient) {
      setWatermancerBestMatchMessage('The best-match worker could not start. Please try again.');
      setWatermancerBestMatchRunning(false);
      finishWatermancerActionAfterPaint();
      return;
    }
    void workerClient.findBestMatch(snapshot).then(({ winner }) => {
        if (!isSnapshotCurrent()) {
          if (actionGeneration === watermancerActionGenerationRef.current) {
            setWatermancerBestMatchMessage('Matching inputs changed during the sweep. Nothing was applied.');
          }
          return;
        }
        if (!winner) {
          setWatermancerBestMatchPreview(null);
          setWatermancerBestMatchMessage('No usable match was found with the current waters, salts, and target settings.');
          return;
        }
        const bestMatchPreview: WatermancerBestMatchPreview = {
          route: cloneWatermancerRouteCandidate(winner.route),
          strategy: winner.strategy,
          saltObjective: winner.saltObjective,
          priorityPreset: winner.priorityPreset,
          deviationMode: winner.deviationMode,
          totalDeviation: totalWatermancerAbsoluteDeviation(
            winner.route.finalIons,
            winner.route.plan.targetIons,
          ),
          status: winner.result.status === 'matched' ? 'matched' : 'partial',
          explanation: winner.result.explanation,
          inputSignature: snapshot.inputSignature,
        };
        handleUseWatermancerBestMatch(bestMatchPreview);
      }).catch(error => {
        if (error instanceof Error && error.message === 'Watermancer solve superseded.') return;
        setWatermancerBestMatchPreview(null);
        setWatermancerBestMatchMessage('The best-match search could not finish. Please try again.');
      }).finally(() => {
        setWatermancerBestMatchRunning(false);
        finishWatermancerActionAfterPaint();
      });
  };
  const handleUseWatermancerBestMatch = (
    previewOverride?: WatermancerBestMatchPreview,
  ) => {
    const preview = previewOverride ?? watermancerBestMatchPreview;
    if (!watermancerBestMatchPreviewIsCurrent(preview, watermancerInputSignature)) {
      setWatermancerBestMatchPreview(null);
      setWatermancerBestMatchMessage('This recommendation is out of date. Find a new best match.');
      return;
    }
    if (!preview) return;
    const candidateRoute = cloneWatermancerRouteCandidate(preview.route);
    const route = {
      ...candidateRoute,
      plan: {
        ...candidateRoute.plan,
        fixedSaltDoses: Object.fromEntries(
          Object.entries(candidateRoute.plan.fixedSaltDoses).map(([saltId, dosePpm]) => {
            const saltIndex = SALTS.findIndex(salt => salt.id === saltId);
            const salt = SALTS[saltIndex];
            const form = salt
              ? salt.hydrationForms[rows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0]
                ?? salt.hydrationForms[salt.defaultFormIdx ?? 0]
              : undefined;
            return [
              saltId,
              salt && form
                ? roundWatermancerSaltTargetToWholeMg(dosePpm, L, salt, form)
                : dosePpm,
            ];
          }),
        ),
      },
      saltTargets: Object.fromEntries(
        SALTS.map((salt, index) => {
          const targetPpm = candidateRoute.saltTargets[salt.id] ?? 0;
          const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0]
            ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
          return [
            salt.id,
            roundWatermancerSaltTargetToWholeMg(targetPpm, L, salt, form),
          ];
        }),
      ),
    };
    setAutoCraftPreset(preview.strategy);
    setWatermancerSaltObjective(preview.saltObjective);
    setAutoFillPriorityPreset(preview.priorityPreset);
    setAutoFillCustomPriority([...route.plan.ionPriority]);
    setWatermancerBestMatchDeviationMode(preview.deviationMode);
    setWatermancerUsedSaltIds([...route.plan.selectedSalts]);
    setRows(currentRows => SALTS.map((salt, index) => ({
      target: (route.saltTargets[salt.id] ?? 0) > 0.000001
        ? String(Number(route.saltTargets[salt.id].toFixed(4)))
        : '',
      formIdx: currentRows[index]?.formIdx ?? salt.defaultFormIdx ?? 0,
    })));
    setWatermancerDoseOverridesMg(Object.fromEntries(
      Object.entries(route.plan.fixedSaltDoses).map(([saltId, dosePpm]) => {
        const saltIndex = SALTS.findIndex(salt => salt.id === saltId);
        const salt = SALTS[saltIndex];
        const formIdx = saltIndex >= 0
          ? rows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
          : 0;
        const form = salt?.hydrationForms[formIdx] ?? salt?.hydrationForms[salt.defaultFormIdx ?? 0];
        const massMg = salt && form && L > 0
          ? dosePpm * L * form.molarMass / salt.anhydrousMass
          : 0;
        return [saltId, massMg > 0 ? Math.max(1, Math.round(massMg)) : 0];
      }).filter(([, massMg]) => Number(massMg) > 0),
    ));
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setMineralWaters(cloneWatermancerWaters(route.baseWaters));
    setAdditionWaters(cloneWatermancerWaters(route.additionWaters));
    setWatermancerAppliedBestMatchRoute(route);
    watermancerAutomaticRouteRef.current = route;
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerManualRoute(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerBestMatchMessage(
      preview.status === 'matched'
        ? 'Best match found and applied automatically.'
        : 'Best available partial match found and applied automatically.',
    );
    setWatermancerRecalculationNonce(current => current + 1);
  };
  const handleDismissWatermancerBestMatch = () => {
    setWatermancerBestMatchPreview(null);
    setWatermancerBestMatchMessage(null);
  };
  useEffect(() => {
    if (
      !watermancerBestMatchPreviewIsCurrent(watermancerBestMatchPreview, watermancerInputSignature)
    ) {
      setWatermancerBestMatchPreview(null);
    }
  }, [watermancerBestMatchPreview, watermancerInputSignature]);
  const appliedBestMatchRoute = watermancerAppliedBestMatchRoute
    && watermancerRouteMatchesCurrentInputs(
      watermancerAppliedBestMatchRoute,
      watermancerPlan,
      mineralWaters,
      additionWaters,
    )
    ? watermancerAppliedBestMatchRoute
    : null;
  const automaticWatermancerRoute = appliedBestMatchRoute ?? watermancerLiveResult.primaryPlan;
  watermancerAutomaticRouteRef.current = automaticWatermancerRoute;
  const selectedWatermancerRouteCandidate = useMemo(
    () => watermancerMatchMode === 'manual' && watermancerManualRoute
      ? { ...watermancerManualRoute, plan: watermancerPlan }
      : automaticWatermancerRoute,
    [
      automaticWatermancerRoute,
      watermancerManualRoute,
      watermancerMatchMode,
      watermancerPlan,
    ],
  );
  const activeWatermancerSaltTargets = useMemo(() => {
    const targets: Record<string, number> = {};
    SALTS.forEach((salt, index) => {
      if (!watermancerUsedSaltIds.includes(salt.id)) {
        targets[salt.id] = 0;
        return;
      }
      const form = salt.hydrationForms[
        rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0
      ] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
      const overrideMg = watermancerDoseOverridesMg[salt.id];
      if (
        Object.prototype.hasOwnProperty.call(watermancerDoseOverridesMg, salt.id)
        && L > 0
        && form
      ) {
        targets[salt.id] = Math.max(0, Number(overrideMg) || 0)
          * salt.anhydrousMass
          / (L * form.molarMass);
        return;
      }
      targets[salt.id] = Math.max(0, Number(selectedWatermancerRouteCandidate.saltTargets[salt.id] ?? 0));
    });
    return targets;
  }, [
    L,
    rows,
    selectedWatermancerRouteCandidate.saltTargets,
    watermancerDoseOverridesMg,
    watermancerUsedSaltIds,
  ]);
  // This is the single route used by Watermancer result cards, ion coverage,
  // Recipe steps, and exports. Materialize visible salt selection and
  // physical-dose overrides directly into the current-volume route.
  const activeWatermancerRoute = useMemo(
    () => showWatermancer
      ? recalculateWatermancerRouteAtCurrentVolumes(
        {
          plan: watermancerPlan,
          batchMl,
          baseWaters: mineralWaters,
          additionWaters,
        },
        selectedWatermancerRouteCandidate,
        activeWatermancerSaltTargets,
      )
      : watermancerLiveResult.primaryPlan,
    [
      activeWatermancerSaltTargets,
      additionWaters,
      batchMl,
      mineralWaters,
      selectedWatermancerRouteCandidate,
      showWatermancer,
      watermancerLiveResult,
      watermancerPlan,
    ],
  );
  const watermancerCurrentWaterIons = useMemo(
    () => computeWatermancerBottledIons(
      [...mineralWaters, ...additionWaters],
      batchMl,
    ),
    [additionWaters, batchMl, mineralWaters],
  );
  const watermancerCurrentFinalIons = useMemo(
    () => activeWatermancerRoute.finalIons,
    [activeWatermancerRoute],
  );
  const watermancerCurrentDeviations = useMemo(
    () => activeWatermancerRoute.deviations,
    [activeWatermancerRoute],
  );
  const watermancerCurrentRatioEvaluation = useMemo(
    () => watermancerMatchingMode === 'ratios'
      ? evaluateWatermancerRatios(watermancerCurrentFinalIons, watermancerPlan.targetIons)
      : null,
    [watermancerCurrentFinalIons, watermancerMatchingMode, watermancerPlan.targetIons],
  );
  const ratioRouteIsMatched = watermancerCurrentRatioEvaluation?.positiveFloorSatisfied === true
    && watermancerCurrentRatioEvaluation.zeroTargetProtectionSatisfied === true;
  const watermancerCurrentStatus: WatermancerSolverResult['status'] = batchMl <= 0
    || ([...mineralWaters, ...additionWaters].length === 0 && watermancerUsedSaltIds.length === 0)
    ? 'blocked'
    : watermancerMatchingMode === 'ratios'
      ? ratioRouteIsMatched ? 'matched' : 'partial'
      : watermancerCurrentDeviations.every(deviation => (
        Math.abs(watermancerDeviationBeyondPolicy(deviation, watermancerPlan)) <= 0.05
      ))
      ? 'matched'
      : 'partial';
  const watermancerStatusLabel = watermancerCurrentStatus === 'matched'
    ? 'Matched'
    : watermancerCurrentStatus === 'partial'
      ? 'Partial match'
      : 'Ready to match';
  const adjustWatermancerDose = (saltId: string, currentMg: number, deltaMg: number) => {
    enterWatermancerManualMode();
    if (deltaMg !== 0) {
      spotlightWatermancerIons(
        SALTS.find(salt => salt.id === saltId)?.ions.map(contribution => contribution.ionId) ?? [],
      );
    }
    setWatermancerDoseOverridesMg(current => ({
      ...current,
      [saltId]: Math.max(0, currentMg + deltaMg),
    }));
  };
  const resetWatermancerSaltTable = () => {
    // Invalidate any deferred matcher callback so it cannot repopulate the
    // table after the user explicitly reset it.
    watermancerActionGenerationRef.current += 1;
    watermancerActionBusyRef.current = false;
    setWatermancerActionRunning(false);
    setWatermancerBestMatchRunning(false);
    setWatermancerActionMessage(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerBestMatchMessage(null);
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerManualRoute(null);
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerUsedSaltIds([]);
    setWatermancerDoseOverridesMg({});
    setWatermancerDoseInputDrafts({});
    setWatermancerSilicaDrops(0);
    setWatermancerSilicaTargetEnabled(false);
    setWatermancerSilicaTargetPpmInput('');
    setRows(currentRows => currentRows.map(row => ({ ...row, target: '' })));
  };
    // Build the salt recommendation shown below the calculator. The sulfate /
    // chloride preference is a real source selection for magnesium, not merely
    // a sort order. Keep the user's actual recipe rows unchanged until they
    // choose to edit or apply the recommendation.
   const buildSuggestedSaltTargets = (currentBottledIons: Record<IonId, number>, waterIsPresent = hasMineralWater) => {
    const targets: Record<string, number> = {};
     SALTS.forEach((salt, i) => { targets[salt.id] = num(safeRows[i].target); });

    // Mineral water is part of the final batch, so reduce salts whose primary
    // ions are already supplied by that water. Co-ions remain visible in the
    // final-mixture totals and overshoot warning because they cannot be
    // removed independently from a real salt.
    const reduceForIon = (saltId: string, ionId: IonId) => {
      const salt = SALTS.find(item => item.id === saltId);
      const fraction = salt?.ions.find(contribution => contribution.ionId === ionId)?.fraction ?? 0;
      if (fraction <= 0) return;
      const originalTarget = targets[saltId] ?? 0;
      const originalIon = originalTarget * fraction;
       targets[saltId] = Math.max(originalIon - (currentBottledIons[ionId] ?? 0), 0) / fraction;
    };

     if (waterIsPresent) {
      reduceForIon('cacl2', 'calcium');
      reduceForIon('nahco3', 'bicarbonate');
      reduceForIon('khco3', 'potassium');
      reduceForIon('nacl', 'sodium');
    }

    const magnesiumSulfate = SALTS.find(s => s.id === 'mgso4');
    const magnesiumChloride = SALTS.find(s => s.id === 'mgcl2');
    if (waterIsPresent && magnesiumSulfate && magnesiumChloride) {
      const sulfateFraction = magnesiumSulfate.ions.find(c => c.ionId === 'magnesium')?.fraction ?? 0;
      const chlorideFraction = magnesiumChloride.ions.find(c => c.ionId === 'magnesium')?.fraction ?? 0;
      const originalSulfateTarget = num(rows[SALTS.findIndex(s => s.id === 'mgso4')]?.target);
      const originalChlorideTarget = num(rows[SALTS.findIndex(s => s.id === 'mgcl2')]?.target);
      const originalSulfateMg = originalSulfateTarget * sulfateFraction;
      const originalChlorideMg = originalChlorideTarget * chlorideFraction;
      const originalMgTotal = originalSulfateMg + originalChlorideMg;
      const remainingMagnesium = Math.max(
        (saltOnlyIons?.magnesium ?? 0) - (currentBottledIons?.magnesium ?? 0),
        0,
      );

      if (originalMgTotal > 0 && sulfateFraction > 0 && chlorideFraction > 0) {
        const originalSulfateShare = originalSulfateMg / originalMgTotal;
        const preferredSulfateShare = magnesiumPreference === 'sulfates' ? 1
          : magnesiumPreference === 'chlorides' ? 0
            : originalSulfateShare;
        // Preference is intentionally soft: keep 25% of the original
        // sulfate/chloride balance instead of replacing one form entirely.
        const sulfateShare = originalSulfateShare * 0.25 + preferredSulfateShare * 0.75;
        targets.mgso4 = (remainingMagnesium * sulfateShare) / sulfateFraction;
        targets.mgcl2 = (remainingMagnesium * (1 - sulfateShare)) / chlorideFraction;
      } else if (remainingMagnesium > 0) {
        const useSulfate = magnesiumPreference !== 'chlorides';
        targets.mgso4 = useSulfate && sulfateFraction > 0 ? remainingMagnesium / sulfateFraction : 0;
        targets.mgcl2 = !useSulfate && chlorideFraction > 0 ? remainingMagnesium / chlorideFraction : 0;
      } else {
        targets.mgso4 = 0;
        targets.mgcl2 = 0;
      }
    }

    // Bicarbonate is a hard ceiling, not a co-ion that may overshoot. Both
    // bicarbonate salts contribute to the same KH target, so cap their
    // combined contribution after the individual source-water adjustments
    // above. Preserve the remaining NaHCO3/KHCO3 ratio when scaling.
     if (waterIsPresent) {
      const bicarbonateContributions = ['nahco3', 'khco3'].map(saltId => {
        const salt = SALTS.find(item => item.id === saltId);
        const fraction = salt?.ions.find(contribution => contribution.ionId === 'bicarbonate')?.fraction ?? 0;
        return { saltId, fraction, contribution: (targets[saltId] ?? 0) * fraction };
      });
      const saltBicarbonate = bicarbonateContributions.reduce((total, item) => total + item.contribution, 0);
      const remainingBicarbonate = Math.max(
         (saltOnlyIons.bicarbonate ?? 0) - (currentBottledIons.bicarbonate ?? 0),
        0,
      );

      if (saltBicarbonate > remainingBicarbonate + 0.0001) {
        const scale = saltBicarbonate > 0 ? remainingBicarbonate / saltBicarbonate : 0;
        for (const item of bicarbonateContributions) {
          targets[item.saltId] = item.fraction > 0
            ? (item.contribution * scale) / item.fraction
            : 0;
        }
      }
    }
    return targets;
   };
   const suggestedSaltTargets = useMemo(
     () => buildSuggestedSaltTargets(bottledIons),
     [rows, magnesiumPreference, saltOnlyIons, bottledIons, hasMineralWater],
   );

    // Watermancer's visible salt controls are the source of truth for dosing.
  const selectedSuggestedSaltTargets = useMemo(() => {
    if (!showWatermancer) {
      return suggestedSaltTargets;
    }
      return activeWatermancerSaltTargets;
    }, [activeWatermancerSaltTargets, showWatermancer, suggestedSaltTargets]);
  const finalMixtureTargetIons = showWatermancer ? watermancerEffectiveIonTargets : saltOnlyIons;

  const suggestedIonTotalsBeforeSodiumCorrection = useMemo(
    () => computeIonTotals(selectedSuggestedSaltTargets, combinedBottledIons, dil),
    [selectedSuggestedSaltTargets, combinedBottledIons, dil],
  );
  const sodiumCorrectionGap = Math.max(
    (finalMixtureTargetIons.sodium ?? 0) - (suggestedIonTotalsBeforeSodiumCorrection.sodium ?? 0),
    0,
  );
   const sodiumCorrectionAllowed = showWatermancer
     ? watermancerUsedSaltIds.includes('nacl')
     : (saltTargets.nacl ?? 0) > 0.000001;
  const sodiumCorrectionTarget = hasMineralWater && sodiumCorrectionAllowed && (showAlchemist || sodiumCorrectionOn)
    ? computeNaClTargetForSodiumGap(sodiumCorrectionGap)
    : 0;
  const practicalSodiumCorrectionTarget = showWatermancer
    && sodiumCorrectionTarget > 0
    && sodiumCorrectionTarget < (activeWatermancerRoute.plan.minimumSaltDosePpm?.nacl ?? 0)
    ? 0
    : sodiumCorrectionTarget;
  const effectiveSuggestedSaltTargets = useMemo<Record<string, number>>(() => ({
    ...selectedSuggestedSaltTargets,
    nacl: (selectedSuggestedSaltTargets.nacl ?? 0) + practicalSodiumCorrectionTarget,
  }), [practicalSodiumCorrectionTarget, selectedSuggestedSaltTargets]);

  // Keep the two workspaces explicit. Alchemist subtracts visible source-water
  // coverage from the user's salt recipe; Watermancer owns its live route and
  // salt-dose overrides. Neither workspace should consume the other's map.
  const alchemistDosingSaltTargets = hasMineralWater
    ? effectiveSuggestedSaltTargets
    : saltTargets;
  const dosingSaltTargets = showWatermancer
    ? effectiveSuggestedSaltTargets
    : alchemistDosingSaltTargets;

  const suggestedIonTotals = useMemo(
    () => computeIonTotals(effectiveSuggestedSaltTargets, combinedBottledIons, dil),
    [effectiveSuggestedSaltTargets, combinedBottledIons, dil],
  );
  const watermancerSilicaConcentrationPpm = calculateWatermancerSilicaPpm(watermancerSilicaDrops, L);
  useEffect(() => {
    if (!watermancerSilicaTargetEnabled) return;
    const targetPpm = Number.parseFloat(watermancerSilicaTargetPpmInput);
    const nextDrops = watermancerSilicaDropsForTarget(targetPpm, L);
    setWatermancerSilicaDrops(current => current === nextDrops ? current : nextDrops);
  }, [L, watermancerSilicaTargetEnabled, watermancerSilicaTargetPpmInput]);
  const handleWatermancerSilicaTargetToggle = (enabled: boolean) => {
    if (enabled) {
      const targetPpmInput = watermancerSilicaTargetPpmInput.trim()
        ? watermancerSilicaTargetPpmInput
        : String(watermancerSilicaConcentrationPpm);
      setWatermancerSilicaTargetPpmInput(targetPpmInput);
      setWatermancerSilicaDrops(watermancerSilicaDropsForTarget(Number.parseFloat(targetPpmInput), L));
    }
    setWatermancerSilicaTargetEnabled(enabled);
  };
  const handleWatermancerSilicaTargetChange = (value: string) => {
    setWatermancerSilicaTargetPpmInput(value);
    if (watermancerSilicaTargetEnabled) {
      setWatermancerSilicaDrops(watermancerSilicaDropsForTarget(Number.parseFloat(value), L));
    }
  };
  const changeWatermancerSilicaDrops = (delta: number) => {
    const nextDrops = Math.max(0, watermancerSilicaDrops + delta);
    setWatermancerSilicaDrops(nextDrops);
    if (watermancerSilicaTargetEnabled) {
      setWatermancerSilicaTargetPpmInput(String(calculateWatermancerSilicaPpm(nextDrops, L)));
    }
  };
  const watermancerSupplementalIonTotals = useMemo(
    () => ({
      ...computeSupplementalIonTotals(activeWatermancerSaltTargets),
      silica: watermancerSilicaConcentrationPpm,
    }),
    [activeWatermancerSaltTargets, watermancerSilicaConcentrationPpm],
  );
  const ionProfileIons = suggestedIonTotals;
  const baseSaltGh = computeGH(saltOnlyIons);
  const baseSaltKh = computeKH(saltOnlyIons);
  const ghBottled = computeGH(bottledIons);
  const khBottled = computeKH(bottledIons);
  const tdsSalt = useMemo(() => {
    // Recipe targets are ion concentrations. Sum only the salt-derived ions;
    // hydration water is not part of TDS.
    const recipeIons = computeIonTotals(saltTargets, {}, 1);
    return Object.values(recipeIons).reduce((total, ppm) => total + ppm, 0);
  }, [saltTargets]);
  const finalSaltIons = useMemo(
    () => computeIonTotals(effectiveSuggestedSaltTargets, {}, 1),
    [effectiveSuggestedSaltTargets],
  );
  const reviewFinalIons = showWatermancer ? watermancerCurrentFinalIons : suggestedIonTotals;
  const reviewSaltIons = showWatermancer
    ? computeIonTotals(activeWatermancerSaltTargets, {}, 1)
    : finalSaltIons;
  const reviewWaterIons = showWatermancer
    ? watermancerCurrentWaterIons
    : Object.fromEntries(
      IONS.map(({ id }) => [id, Math.max((reviewFinalIons[id] ?? 0) - (reviewSaltIons[id] ?? 0), 0)]),
    ) as Record<IonId, number>;
  const reviewFinalMetricValues = computeWatermancerMetricValues(reviewFinalIons);
  const reviewFinalGh = reviewFinalMetricValues.gh;
  const reviewFinalKh = reviewFinalMetricValues.kh;
  const reviewFinalTds = reviewFinalMetricValues.tds;
  const waterTastingProfileOptions = useMemo(() => {
    const tastingSource = (
      sourceId: string,
      name: string,
      ions: Partial<Record<IonId, number>>,
      summary: { tds?: number; gh?: number; kh?: number } = {},
    ) => ({
      sourceId,
      name,
      readings: {
        ions: Object.fromEntries(
          ACTIVE_ION_IDS.map(id => [id, Number(ions[id] ?? 0)]),
        ) as Partial<Record<IonId, number>>,
        ...summary,
      },
    });
    const profileIons = (profile: WaterProfile) => Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, profile.ranges[id].greenMax]),
    ) as Partial<Record<IonId, number>>;
    const eligibleProfiles = profiles.filter(profile => profile.id !== AIKI_DEFAULT_PROFILE.id
      && profile.id !== WATERMANCER_SENSORY_PROFILE.id);
    const externalTastingRecipes = ROBERT_ASAMI_RECIPES.filter(recipe => (
      recipe.method === 'Filter'
      || recipe.method.includes('tap-water')
      || recipe.method === 'Espresso'
    ));
    const recipeName = (recipe: SaltRecipe) => (
      `${recipe.id === 'kimoi' ? '⭐ ' : ''}${recipe.name}`
    );
    const alchemistSources = [
      tastingSource(
        'alchemist:setup:current',
        'Current setup',
        reviewFinalIons,
        { tds: reviewFinalTds, gh: reviewFinalGh, kh: reviewFinalKh },
      ),
      ...eligibleProfiles.map(profile => tastingSource(
        `alchemist:${profile.id}`,
        profile.name,
        profileIons(profile),
      )),
      ...savedRecipes.map(recipe => tastingSource(
        `alchemist:recipe:saved:${recipe.id}`,
        `Recipe · ${recipe.name}`,
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
      ...RECIPES.map(recipe => tastingSource(
        `alchemist:recipe:builtin:${recipe.id}`,
        recipeName(recipe),
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
      ...externalTastingRecipes.map(recipe => tastingSource(
        `alchemist:external:${recipe.id}`,
        recipe.name,
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
    ];
    const watermancerSources = [
      tastingSource(
        'safe-profile',
        `${AIKI_DEFAULT_PROFILE.name} safe profile`,
        profileIons(AIKI_DEFAULT_PROFILE),
      ),
      tastingSource('salt-table', 'Current salt table', saltOnlyIons),
      tastingSource(
        'watermancer:sensory-profile',
        WATERMANCER_SENSORY_PROFILE.name,
        profileIons(WATERMANCER_SENSORY_PROFILE),
      ),
      ...wmProfiles.map(profile => tastingSource(
        `saved:${profile.id}`,
        `Profile · ${profile.name}`,
        profile.finishedIons ?? profile.targets,
      )),
      ...savedRecipes.map(recipe => tastingSource(
        `watermancer:recipe:saved:${recipe.id}`,
        `Recipe · ${recipe.name}`,
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
      ...RECIPES.map(recipe => tastingSource(
        `watermancer:recipe:builtin:${recipe.id}`,
        recipeName(recipe),
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
      ...eligibleProfiles.map(profile => tastingSource(
        `watermancer:profile:${profile.id}`,
        profile.name
          .replace(/^Empirical Water — /, '')
          .replace(/ ionic profile$/, ''),
        profileIons(profile),
      )),
      ...externalTastingRecipes.map(recipe => tastingSource(
        `watermancer:external:${recipe.id}`,
        recipe.name,
        ionTotalsForSaltRecipe(recipe),
        { tds: recipe.finishedWaterMetadata?.tds },
      )),
      ...WATERING_HOLE_WATER_RECIPES.map(recipe => tastingSource(
        `watermancer:watering-hole:${recipe.id}`,
        recipe.name,
        recipe.finishedWaterIons,
        { tds: recipe.finishedWaterMetadata.tds },
      )),
      ...LOTUS_RECIPES.map(recipe => tastingSource(
        `watermancer:lotus:${recipe.id}`,
        recipe.name,
        lotusIonTargetsForWatermancer(recipe),
      )),
    ];
    return buildWaterTastingProfileOptions(alchemistSources, watermancerSources);
  }, [
    profiles,
    wmProfiles,
    savedRecipes,
    reviewFinalIons,
    reviewFinalTds,
    reviewFinalGh,
    reviewFinalKh,
    saltOnlyIons,
  ]);
  const reviewSaltGh = computeGH(reviewSaltIons);
  const reviewSaltKh = computeKH(reviewSaltIons);
  const reviewSaltTds = Object.values(reviewSaltIons).reduce((total, ppm) => total + ppm, 0);
  const reviewWaterGh = computeGH(reviewWaterIons);
  const reviewWaterKh = computeKH(reviewWaterIons);
  const reviewWaterTds = Object.values(reviewWaterIons).reduce((total, ppm) => total + ppm, 0);
  const reviewTotalDeviation = showWatermancer
    ? totalWatermancerAbsoluteDeviation(
      reviewFinalIons,
       watermancerEffectiveIonTargets,
    )
    : 0;
  const reviewDeviationCount = showWatermancer
    ? watermancerCurrentDeviations.filter(deviation => (
      Math.abs(watermancerDeviationBeyondPolicy(
        deviation,
         watermancerPlan,
      )) > 0.05
    )).length
    : 0;
  const completeWatermancerTargets = completeIonTotals(watermancerEffectiveIonTargets);
  const originalTargetMetricValues = computeWatermancerMetricValues(completeWatermancerTargets);
  const originalTargetGh = originalTargetMetricValues.gh;
  const originalTargetKh = originalTargetMetricValues.kh;
  const originalTargetTds = originalTargetMetricValues.tds;
  const tdsForRecipeSteps = useMemo(() => {
    return computeModeledTds(
      effectiveSuggestedSaltTargets,
      hasMineralWater ? combinedBottledIons : {},
      hasMineralWater ? dil : 1,
    );
  }, [hasMineralWater, effectiveSuggestedSaltTargets, combinedBottledIons, dil]);
  // ── Concentrate state ──────────────────────────────
  const [concentrateOn, setConcentrateOn] = useState(false);
  const [concentrateStrength, setConcentrateStrength] = useState(100);
  const [concentrateMl, setConcentrateMl] = useState('500');

  // ── Split stocks state ──────────────────────────────
  const [splitMode, setSplitMode] = useState(false);
  const [splitStrengths, setSplitStrengths] = useState<Record<string, number>>({
    hardness: 100, alkalinity: 100, citrate: 50,
  });
  const [splitMls, setSplitMls] = useState<Record<string, string>>({
    hardness: '500', alkalinity: '500', citrate: '500',
  });

  const concL = num(concentrateMl) / 1000;
  const concSaltTargets = useMemo(() => {
    const m: Record<string, number> = {};
    for (const salt of SALTS) {
      m[salt.id] = dosingSaltTargets[salt.id] ?? 0;
    }
    return m;
  }, [dosingSaltTargets]);
  const concFormIdxBySaltId = useMemo(
    () => Object.fromEntries(SALTS.map((salt, index) => [salt.id, safeRows[index]?.formIdx ?? salt.defaultFormIdx ?? 0])),
    [safeRows],
  );

  const concWarnings: ConcentrateWarning[] = useMemo(
    () => concentrateOn
      ? checkConcentrate(concentrateStrength, concSaltTargets, concFormIdxBySaltId, num(concentrateMl))
      : [],
    [concentrateOn, concentrateStrength, concSaltTargets, concFormIdxBySaltId, concentrateMl],
  );

  const concFeasibility: { level: 'green' | 'amber' | 'red'; label: string } = useMemo(() => {
    const hasError = concWarnings.some(w => w.severity === 'error');
    const hasWarning = concWarnings.some(w => w.severity === 'warning');
    if (hasError) return { level: 'red', label: 'Split required' };
    if (hasWarning) return { level: 'amber', label: 'Split recommended' };
    return { level: 'green', label: 'Single stock OK' };
  }, [concWarnings]);

  // ── Reset state ────────────────────────────────────
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showWatermancerResetConfirm, setShowWatermancerResetConfirm] = useState(false);
  const handleReset = () => {
    watermancerActionGenerationRef.current += 1;
    watermancerActionBusyRef.current = false;
    watermancerBestMatchWorkerRef.current?.dispose();
    watermancerBestMatchWorkerRef.current = null;
    setWatermancerWorkerResult(null);
    setWatermancerActionRunning(false);
    setWatermancerActionMessage(null);
    setRows(SALTS.map(s => ({ target: '', formIdx: s.defaultFormIdx ?? 0 })));
    setBrewerFlavor(DEFAULT_BREWER_FLAVOR);
    setBrewerRecipeOverride(null);
    setMineralWaters([]);
    setAdditionWaters([]);
    setLiters('1');
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setConcentrateOn(false);
    setConcentrateStrength(100);
    setConcentrateMl('500');
    setSplitMode(false);
    setSplitStrengths({ hardness: 100, alkalinity: 100, citrate: 50 });
    setSplitMls({ hardness: '500', alkalinity: '500', citrate: '500' });
    setMagnesiumPreference('original');
    setWatermancerStrengthPercent(DEFAULT_WATERMANCER_STRENGTH_PERCENT);
    setWatermancerUsedSaltIds([]);
    setAutoCraftPreset('closest-match');
    setWatermancerBestMatchDeviationMode(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerAppliedBestMatchRoute(null);
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerManualRoute(null);
    setWatermancerBestMatchMessage(null);
    setWatermancerBestMatchRunning(false);
    setWatermancerRecalculationNonce(0);
    setWatermancerDoseOverridesMg({});
    setWatermancerSilicaDrops(0);
    setWatermancerSilicaTargetEnabled(false);
    setWatermancerSilicaTargetPpmInput('');
    setSodiumCorrectionOn(false);
    setShowResetConfirm(false);
  };
  const handleResetWatermancer = () => {
    // Invalidate deferred solver work before clearing the workspace so an
    // in-flight match cannot write stale results back into the reset state.
    watermancerActionGenerationRef.current += 1;
    watermancerActionBusyRef.current = false;
    watermancerBestMatchWorkerRef.current?.dispose();
    watermancerBestMatchWorkerRef.current = null;
    setWatermancerWorkerResult(null);
    setRows(SALTS.map(s => ({ target: '', formIdx: s.defaultFormIdx ?? 0 })));
    setMineralWaters([]);
    setAdditionWaters([]);
    setLiters('1');
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setMagnesiumPreference('original');
     setWatermancerTargetOverride(null);
     setWatermancerTargetSource('safe-profile');
    setWatermancerStrengthPercent(DEFAULT_WATERMANCER_STRENGTH_PERCENT);
    setWatermancerUsedSaltIds([]);
    setAutoCraftPreset('closest-match');
    setWatermancerSaltObjective('balanced');
    setWatermancerBestMatchDeviationMode(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerAppliedBestMatchRoute(null);
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerManualRoute(null);
    setWatermancerBestMatchMessage(null);
    setWatermancerBestMatchRunning(false);
    setWatermancerActionRunning(false);
    setWatermancerActionMessage(null);
    setWatermancerRecalculationNonce(0);
    setWatermancerDoseOverridesMg({});
    setSodiumCorrectionOn(false);
    setWaterComparisonOpen(false);
    setSelectedWaterComparisonKey('');
    setShowWatermancerResetConfirm(false);
  };

  // ── Split stocks derived state ──────────────────────
  const stockGroups = useMemo(
    () => (splitMode && concentrateOn) ? splitIntoStockGroups(concSaltTargets) : [],
    [splitMode, concentrateOn, concSaltTargets],
  );

  const splitGroupWarnings = useMemo(() => {
    const result: Record<string, ConcentrateWarning[]> = {};
    for (const group of stockGroups) {
      const groupTargets: Record<string, number> = {};
      for (const saltId of group.saltIds) groupTargets[saltId] = concSaltTargets[saltId] ?? 0;
      const groupForms: Record<string, number> = {};
      for (const saltId of group.saltIds) {
        const saltIndex = SALTS.findIndex(salt => salt.id === saltId);
        groupForms[saltId] = saltIndex >= 0
          ? safeRows[saltIndex]?.formIdx ?? SALTS[saltIndex].defaultFormIdx ?? 0
          : 0;
      }
      result[group.id] = checkConcentrate(
        splitStrengths[group.id] ?? 100,
        groupTargets,
        groupForms,
        num(splitMls[group.id] ?? '500'),
      );
    }
    return result;
  }, [stockGroups, splitStrengths, splitMls, concSaltTargets, safeRows]);

  const splitFeasibility: { level: 'green' | 'amber' | 'red'; label: string } = useMemo(() => {
    if (!splitMode || stockGroups.length === 0) return { level: 'green', label: 'Split OK' };
    const all = Object.values(splitGroupWarnings).flat();
    if (all.some(w => w.severity === 'error'))   return { level: 'red',   label: 'Still issues' };
    if (all.some(w => w.severity === 'warning')) return { level: 'amber', label: 'Check stocks' };
    return { level: 'green', label: 'Split OK' };
  }, [splitMode, stockGroups, splitGroupWarnings]);

  const concDoseMlPerLiter = concentrateOn && concentrateStrength > 0
    ? concL * 1000 / concentrateStrength
    : 0;
  const concDoseMlPerBatch = concDoseMlPerLiter * L;

  const allRecipes = [...BUILT_IN_SALT_RECIPES, ...savedRecipes];
  const activeRecipe = allRecipes.find(r => r.id === activeRecipeId);
  const isSavedRecipeActive = savedRecipes.some(r => r.id === activeRecipeId);
  const selectedExternalRecipe: ExternalRecipe | undefined = ROBERT_ASAMI_RECIPES.find(
    r => r.id === externalRecipeId,
  );
  const mineralRecipeSelectorValue = activeRecipeId !== 'custom'
    ? `recipe:${activeRecipeId}`
    : externalRecipeId !== 'custom'
    ? `external:${externalRecipeId}`
    : 'custom';
  const mineralRecipePickerGroups: RecipePickerGroup[] = sortProfilePickerGroups([
    {
      label: 'Current setup',
      accent: 'emerald',
      options: [{ value: 'custom', label: 'Custom' }],
    },
    ...(savedRecipes.length > 0
      ? [{
          label: 'My saved profiles',
          accent: 'violet' as const,
          options: savedRecipes.map(recipe => ({
            value: `recipe:${recipe.id}`,
            label: `Recipe · ${recipe.name}`,
          })),
        }]
      : []),
    {
      label: 'Kimoi.coffee Recipes',
      accent: 'cyan',
      options: RECIPES.map(recipe => ({
        value: `recipe:${recipe.id}`,
        label: `${recipe.id === 'kimoi' ? '⭐ ' : ''}${recipe.name}`,
      })),
    },
    {
      label: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.label,
      accent: 'amber',
      options: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.options,
    },
    ...(OPTIONAL_SALT_RECIPE_PICKER_GROUP
      ? [{
          label: OPTIONAL_SALT_RECIPE_PICKER_GROUP.label,
          accent: 'violet' as const,
          options: OPTIONAL_SALT_RECIPE_PICKER_GROUP.options,
        }]
      : []),
    {
      label: 'Watering Hole · Filter',
      accent: 'amber',
      options: ROBERT_ASAMI_RECIPES
        .filter(recipe => recipe.method === 'Filter')
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
    {
      label: 'Watering Hole · Tap-water proxy',
      accent: 'amber',
      options: ROBERT_ASAMI_RECIPES
        .filter(recipe => recipe.method.includes('tap-water'))
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
    {
      label: 'Watering Hole · Espresso',
      accent: 'amber',
      options: ROBERT_ASAMI_RECIPES
        .filter(recipe => recipe.method === 'Espresso')
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
  ], profileSortMode, savedProfileValues);
  const noRecipeSelected = activeRecipeId === 'custom' && externalRecipeId === 'custom';
  const hasSaltRecipeTargets = Object.values(saltTargets).some(target => target > 0);
  useEffect(() => {
    if (!hasSaltRecipeTargets) setRecipeStepsPromptDismissed(false);
  }, [hasSaltRecipeTargets]);
  const selectedSourceRecipe = selectedExternalRecipe ?? (
    activeRecipe?.sourceUrl ? activeRecipe : undefined
  );
  const publishedTargetRecipe = showAlchemist
    && selectedSourceRecipe
    && activeRecipe?.id === selectedSourceRecipe.id
    && Object.values(activeRecipe.salts).some(entry => entry.sourceTarget !== undefined)
    ? activeRecipe
    : undefined;
  const publishedTargetLabel = publishedTargetRecipe ? 'Published target' : 'Mineral target (ppm)';
  const displayedRecipeName = selectedSourceRecipe?.name ?? activeRecipe?.name ?? 'Custom';
  const selectedRecipeSaltOrder = Object.keys(
    selectedExternalRecipe?.salts ?? activeRecipe?.salts ?? {},
  );
  const selectedRecipeSaltIds = new Set(selectedRecipeSaltOrder);
  const saltUnitsRecipeOrder = [
    ...SALTS.filter(salt => selectedRecipeSaltIds.has(salt.id)),
    ...SALTS.filter(salt => !selectedRecipeSaltIds.has(salt.id)),
  ];
  const autoFillTargets = showAlchemist && hasSaltRecipeTargets
    ? saltOnlyIons
    : noRecipeSelected
    ? Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, AIKI_DEFAULT_PROFILE.ranges[id].greenMax]),
      ) as Partial<Record<IonId, number>>
    : saltOnlyIons;
  const autoFillUsesRecipeTargets = showAlchemist && hasSaltRecipeTargets;
  const watermancerTargetSourceLabel = useMemo(() => {
    if (watermancerImportedRecipeName) return watermancerImportedRecipeName;
    if (watermancerTargetSource === 'safe-profile') return `${AIKI_DEFAULT_PROFILE.name} safe profile`;
    if (watermancerTargetSource === 'salt-table') return 'Current salt table';
    if (watermancerTargetSource.startsWith('profile:')) {
      return profiles.find(p => p.id === watermancerTargetSource.slice('profile:'.length))?.name ?? '';
    }
    if (watermancerTargetSource.startsWith('saved:')) {
      return wmProfiles.find(p => p.id === watermancerTargetSource.slice('saved:'.length))?.name ?? '';
    }
    if (watermancerTargetSource.startsWith('recipe:')) {
      return allRecipes.find(item => item.id === watermancerTargetSource.slice('recipe:'.length))?.name ?? 'Selected recipe';
    }
    if (watermancerTargetSource.startsWith('reference:')) {
      return EMPIRICAL_WATERS.find(item => item.id === watermancerTargetSource.slice('reference:'.length))?.name ?? 'Reference water';
    }
    if (watermancerTargetSource.startsWith('watering-hole:')) {
      return WATERING_HOLE_WATER_RECIPES.find(item => item.id === watermancerTargetSource.slice('watering-hole:'.length))?.name ?? 'Watering Hole finished-water recipe';
    }
    if (watermancerTargetSource.startsWith('lotus:')) {
      return LOTUS_RECIPES.find(item => item.id === watermancerTargetSource.slice('lotus:'.length))?.name ?? 'Lotus recipe';
    }
    return ROBERT_ASAMI_RECIPES.find(item => item.id === watermancerTargetSource.slice('external:'.length))?.name ?? 'Watering Hole recipe';
  }, [allRecipes, watermancerImportedRecipeName, watermancerTargetSource, profiles, wmProfiles]);
  const recipeStepsProfileName = showWatermancer
    ? watermancerTargetSource === 'safe-profile'
      ? AIKI_DEFAULT_PROFILE.name
      : watermancerTargetSourceLabel
    : displayedRecipeName;
  const recipeShareProfile = useMemo(() => {
    const sourceId = watermancerTargetSource;
    const sourceProfile = sourceId.startsWith('profile:')
      ? profiles.find(profile => profile.id === sourceId.slice('profile:'.length))
      : undefined;
    const savedProfile = sourceId.startsWith('saved:')
      ? wmProfiles.find(profile => profile.id === sourceId.slice('saved:'.length))
      : undefined;
    const source = watermancerTargetOverride
      ? 'Manual target override'
      : sourceId === 'safe-profile'
        ? 'Built-in safe profile'
        : sourceId === 'salt-table'
          ? 'Current salt table'
          : sourceProfile
            ? sourceProfile.locked ? 'Built-in ionic profile' : 'Saved ionic profile'
            : savedProfile
              ? savedProfile.source ?? 'Saved Watermancer profile'
              : sourceId.startsWith('reference:')
                ? 'Published reference water'
                : sourceId.startsWith('recipe:')
                  ? 'Saved mineral recipe'
                  : sourceId.startsWith('external:')
                    ? 'Published guide recipe'
                    : sourceId.startsWith('watering-hole:')
                      ? 'Watering Hole finished-water recipe'
                    : sourceId.startsWith('lotus:')
                      ? 'Lotus recipe'
                      : 'Watermancer target source';
    const details = watermancerTargetOverride
      ? 'Targets were edited directly in Watermancer.'
      : sourceProfile?.description
        ?? (savedProfile
          ? savedProfile.details ?? 'Saved Watermancer ion targets.'
          : sourceId === 'salt-table'
            ? 'Derived from the active mineral recipe.'
            : undefined);
    return {
      ...(watermancerTargetOverride ? {} : { id: sourceId }),
      name: watermancerTargetOverride ? 'Custom target override' : watermancerTargetSourceLabel || 'Custom target profile',
      source,
      details,
      targets: ACTIVE_ION_IDS.map(id => ({
        id,
        name: ION_MAP[id].name,
        formula: ION_MAP[id].formula,
        value: Math.max(Number(watermancerIonTargets[id] ?? 0), 0),
      })),
    };
  }, [
    profiles,
    watermancerIonTargets,
    watermancerTargetOverride,
    watermancerTargetSource,
    watermancerTargetSourceLabel,
    wmProfiles,
  ]);
  // Recipe steps must describe the same salts the active tab will actually
  // prepare. Alchemist uses its source-water-adjusted recipe map; Watermancer
  // uses its live route and dose overrides; Brewer stays on its flavor/lesson
  // recipe map.
  const recipeStepsSaltTargets = nerdLevel === 'alchemist'
    ? alchemistDosingSaltTargets
    : selectRecipePreparationTargets(
      nerdLevel,
      brewerModeSaltTargets,
      dosingSaltTargets,
      effectiveSuggestedSaltTargets,
    );
  const recipeStepsSuggestedSaltTargets = recipeStepsSaltTargets;
  const applyRecipeObject = (
    recipe: SaltRecipe,
    options: { syncWatermancerSaltInventory?: boolean } = {},
  ) => {
    setBrewerRecipeOverride(null);
    setActiveRecipeId(recipe.id);
    const requiredNerdLevel = nerdLevelForRecipe(recipe);
    if (shouldEscalateNerdLevel(nerdLevel, requiredNerdLevel)) {
      handleCalculatorModeChange(
        requiredNerdLevel === 'watermancer' ? 'watermancer' : 'alchemist',
      );
    }
    const brewerFlavor = brewerFlavorFromRecipe(recipe);
    if (brewerFlavor) setBrewerFlavor(brewerFlavor);
    const restoredRows = restoreRecipeSaltRows(recipe);
    setRows(restoredRows);
    if (options.syncWatermancerSaltInventory) {
      setWatermancerUsedSaltIds(positiveSaltIdsFromRows(restoredRows));
    }
    // Restore split stocks state — missing fields default to off/100/'500'
    setSplitMode(recipe.splitMode ?? false);
    if (recipe.splitStrengths) setSplitStrengths(prev => ({ ...prev, ...recipe.splitStrengths }));
    if (recipe.splitMls) setSplitMls(prev => ({ ...prev, ...recipe.splitMls }));
    if (recipe.sourceWaters) {
      setLiters(recipe.sourceWaters.liters);
      setVolumeUnit(recipe.sourceWaters.volumeUnit);
      setMineralWaters(recipe.sourceWaters.mineralWaters.map(water => ({
        id: newMwId(),
        ...water,
        ions: { ...water.ions },
        metadata: { ...water.metadata },
      })));
      setAdditionWaters(recipe.sourceWaters.additionWaters.map(water => ({
        id: newMwId(),
        ...water,
        ions: { ...water.ions },
        metadata: { ...water.metadata },
      })));
    } else if (recipe.finishedWaterIons) {
      const recipeSaltTargets = Object.fromEntries(
        Object.entries(recipe.salts).map(([saltId, entry]) => [saltId, num(entry.target)]),
      );
      const saltOnlyIons = computeIonTotals(recipeSaltTargets, {}, 1);
      const importedSourceIons = Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [
          id,
          String(Math.max(
            Number(recipe.finishedWaterIons?.[id] ?? 0) - Number(saltOnlyIons[id] ?? 0),
            0,
          )),
        ]),
      ) as Partial<Record<IonId, string>>;
      const hasImportedSourceWater = Object.values(importedSourceIons).some(value => num(value) > 0.0001);
      if (hasImportedSourceWater) {
        setMineralWaters([{
          id: newMwId(),
          name: 'Imported source water',
          ions: importedSourceIons,
          metadata: recipe.finishedWaterMetadata?.tds !== undefined
            ? { tds: String(recipe.finishedWaterMetadata.tds) }
            : {},
          volumeMl: String(Math.max(L * 1000, 1)),
        }]);
        setAdditionWaters([]);
      }
    }
  };

  const applyRecipe = (recipeId: string) => {
    setExternalRecipeId('custom');
    if (recipeId === 'custom') {
      setBrewerRecipeOverride(null);
      setActiveRecipeId('custom');
      return;
    }
    const recipe = allRecipes.find(r => r.id === recipeId);
    if (recipe) applyRecipeObject(recipe);
  };

  const applyExternalRecipe = (recipeId: string) => {
    setBrewerRecipeOverride(null);
    setExternalRecipeId(recipeId);
    if (recipeId === 'custom') return;
    const recipe = ROBERT_ASAMI_RECIPES.find(r => r.id === recipeId);
    if (!recipe) return;
    setActiveRecipeId('custom');
    const requiredNerdLevel = nerdLevelForRecipe(recipe);
    if (shouldEscalateNerdLevel(nerdLevel, requiredNerdLevel)) {
      handleCalculatorModeChange(
        requiredNerdLevel === 'watermancer' ? 'watermancer' : 'alchemist',
      );
    }
    const brewerFlavor = brewerFlavorFromRecipe(recipe);
    if (brewerFlavor) setBrewerFlavor(brewerFlavor);
    setRows(SALTS.map(salt => {
      const entry = recipe.salts[salt.id];
      return entry
        ? { target: normalizeSaltTarget(entry.target), formIdx: entry.formIdx }
        : { target: '', formIdx: salt.defaultFormIdx ?? 0 };
    }));
  };

  const handleMineralRecipeChange = (value: string) => {
    if (value.startsWith('external:')) {
      applyExternalRecipe(value.slice('external:'.length));
      return;
    }
    applyRecipe(value.startsWith('recipe:') ? value.slice('recipe:'.length) : value);
  };

  const buildCurrentSalts = (liveTargets?: Record<string, number>) =>
    buildSaltRecipeEntries(safeRows, liveTargets);

  const activeConcentrateSaltTargets = showWatermancer
    ? activeWatermancerSaltTargets
    : showBrewer
      ? brewerActiveSaltTargets
      : saltTargets;

  const handleOpenConcentrateFromCurrentRecipe = () => {
    const salts = buildCurrentSalts(activeConcentrateSaltTargets);
    if (Object.keys(salts).length === 0) {
      updateConcentrateWorkspaceState(previous => ({
        ...previous,
        selectedGoal: 'diy',
        diyMode: 'stock-builder',
      }));
      setAppTab('concentrates');
      return;
    }
    const handoff: ConcentrateRecipeHandoff = {
      name: displayedRecipeName === 'Custom' ? 'Current recipe' : displayedRecipeName,
      salts,
      finalLiters: L > 0 ? L : 1,
    };
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      selectedGoal: 'diy',
      diyMode: 'recipe',
      diyRecipe: {
        selectedRecipeId: null,
        handoff,
        plan: null,
      },
    }));
    setConcentrateSnapshot(previous => ({
      ...previous,
      recipeConcentratePlan: null,
    }));
    setAppTab('concentrates');
  };

  const handleSendRecipeToConcentrate = () => {
    const salts = buildCurrentSalts(activeConcentrateSaltTargets);
    if (Object.keys(salts).length === 0) {
      window.alert('Enter at least one salt target before sending a recipe to Concentrate.');
      return;
    }
    handleOpenConcentrateFromCurrentRecipe();
  };

  const handleOpenConcentrates = () => handleOpenConcentrateFromCurrentRecipe();

  const handleSaveRecipe = () => {
    const salts = buildCurrentSalts();
    if (Object.keys(salts).length === 0) {
      window.alert('Enter at least one salt target before saving a recipe.');
      return;
    }
    const name = window.prompt('Name this recipe:')?.trim();
    if (!name) return;
    const recipe: SaltRecipe = {
      id: newRecipeId(),
      name,
      salts,
      ...(splitMode && {
        splitMode: true,
        splitStrengths: { ...splitStrengths },
        splitMls: { ...splitMls },
      }),
    };
    setSavedRecipes(prev => [...prev, recipe]);
    setActiveRecipeId(recipe.id);
  };

  const handleDeleteRecipe = (recipeId = activeRecipeId) => {
    const recipe = savedRecipes.find(r => r.id === recipeId);
    if (!recipe) return;
    if (!window.confirm(`Delete saved recipe "${recipe.name}"? This cannot be undone.`)) return;
    setSavedRecipes(prev => prev.filter(r => r.id !== recipe.id));
    if (activeRecipeId === recipe.id) {
      setActiveRecipeId('custom');
      setExternalRecipeId('custom');
    }
    if (watermancerTargetSource === `recipe:${recipe.id}`) {
      setWatermancerTargetSource('safe-profile');
    }
  };

  const handleRenameSavedRecipe = (recipeId: string, name: string) => {
    setSavedRecipes(prev => prev.map(recipe => (
      recipe.id === recipeId ? { ...recipe, name } : recipe
    )));
  };

  const handleExportRecipe = () => {
    const salts = buildCurrentSalts();
    if (Object.keys(salts).length === 0) {
      window.alert('Enter at least one salt target before exporting a recipe.');
      return;
    }
    const name = activeRecipe?.name?.trim() || (showBrewer ? 'Brewer water recipe' : 'Alchemist water recipe');
    const exportedIons = showBrewer ? saltOnlyIons : ionTotals;
    const text = serializeRecipeFile({
      name,
      salts,
      finishedWaterIons: exportedIons,
      finishedWaterMetadata: {
        tds: Object.values(exportedIons).reduce((total, ppm) => total + ppm, 0),
      },
      ...(!showBrewer && {
        sourceWaters: {
          liters,
          volumeUnit,
          mineralWaters: mineralWaters.map(({ id: _id, ...water }) => ({
            ...water,
            ions: { ...water.ions },
            metadata: { ...water.metadata },
          })),
          additionWaters: additionWaters.map(({ id: _id, ...water }) => ({
            ...water,
            ions: { ...water.ions },
            metadata: { ...water.metadata },
          })),
        },
      }),
      ...(splitMode && {
        splitMode: true,
        splitStrengths: { ...splitStrengths },
        splitMls: { ...splitMls },
      }),
    });
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'recipe';
    const fileName = `${slug}.WATER.png`;
    const downloadFile = (file: File) => {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
    };
    void (async () => {
      try {
        const pngBytes = await createWaterRecipePreviewPng(watermancerMarkImage, name);
        const packagedPng = embedWaterRecipeJsonInPng(pngBytes, text);
        downloadFile(new File([packagedPng], fileName, { type: 'image/png' }));
      } catch {
        downloadFile(new File([text], `${slug}.WATER`, { type: 'application/json' }));
        window.alert('The image preview could not be packaged, so a JSON .WATER file was exported instead.');
      }
    })();
  };

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const handleImportFile = async (file: File) => {
    const fileBytes = await file.arrayBuffer();
    const isPng = isPngImageBytes(fileBytes);
    const imageMimeType = getRecipeImageMimeType(file.name, file.type);
    const embeddedMetadata = isPng ? extractWaterRecipeJsonFromPng(fileBytes) : null;

    const tryApplyStructuredImport = (text: string): boolean => {
      let sharedPayload = decodeWaterRecipeSharePayload(text);
      if (!sharedPayload) {
        try {
          const payload = JSON.parse(text) as { sharePayload?: unknown };
          if (typeof payload.sharePayload === 'string') {
            sharedPayload = decodeWaterRecipeSharePayload(payload.sharePayload);
          }
        } catch {
          // Continue with the legacy recipe formats below.
        }
      }
      if (sharedPayload) {
        applyImportedSharePayload(sharedPayload);
        return true;
      }

      const waterRecipe = parseWaterRecipeFile(text);
      if (waterRecipe) {
        if (!showWatermancer && !waterRecipe.profile) {
          window.alert('Switch to Watermancer before importing an ion recipe.');
          return true;
        }
        const importedProfileName = waterRecipe.profile?.name?.trim() || file.name
          .replace(/(?:\.WATER)?\.png$/i, '')
          .replace(/\.WATER$/i, '')
          .replace(/\.json$/i, '')
          .trim() || waterRecipe.name;
        const importedTargets = waterRecipe.profile?.targets ?? waterRecipe.ions;
        const importedProfile = createWatermancerProfile(
          importedProfileName,
          importedTargets as IonicTargetValues,
          waterRecipe.profile
            ? {
              source: waterRecipe.profile.source,
              details: waterRecipe.profile.details,
              finishedIons: waterRecipe.ions as IonicTargetValues,
            }
            : undefined,
        );
        setWmProfiles(prev => [...prev, importedProfile]);
        setWatermancerTargetOverride(waterRecipe.profile ? null : waterRecipe.ions as IonicTargetValues);
        setWatermancerImportedRecipeName(importedProfile.name);
        setWatermancerTargetSource(`saved:${importedProfile.id}`);
        return true;
      }

      const recipe = parseRecipeFile(text);
      if (!recipe) return false;
      setSavedRecipes(prev => [...prev, recipe]);
      if (showWatermancer) {
        if (recipe.sourceWaters) {
          applyRecipeObject(recipe, { syncWatermancerSaltInventory: true });
        }
        setWatermancerTargetOverride(null);
        setWatermancerTargetSource(`recipe:${recipe.id}`);
        setWatermancerImportedRecipeName(recipe.name);
        return true;
      }
      applyRecipeObject(recipe);
      return true;
    };

    if (imageMimeType) {
      if (embeddedMetadata && tryApplyStructuredImport(embeddedMetadata)) return;
      try {
        await importRecipeCardWithGemini(file);
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        window.alert(message || "Couldn't read that recipe card. Try a clearer exported card.");
      }
      return;
    }

    const text = new TextDecoder().decode(fileBytes);
    if (tryApplyStructuredImport(text)) return;
    window.alert("Couldn't read that file — it doesn't look like a valid coffee water recipe.");
  };

  const importRecipeCardWithGemini = async (file: File): Promise<void> => {
    const scan = await scanRecipeCardImage(file);
    const confidenceRecord = recipeCardRecord(scan.confidence);
    const overallConfidence = typeof confidenceRecord?.overall === 'number'
      ? confidenceRecord.overall
      : 0;
    const warnings = [
      ...(Array.isArray(scan.warnings) ? scan.warnings.filter((item): item is string => typeof item === 'string') : []),
      ...(Array.isArray(confidenceRecord?.uncertainFields)
        ? confidenceRecord.uncertainFields.filter((item): item is string => typeof item === 'string')
        : []),
    ];

    if (showWatermancer) {
      const targets = recipeCardIonTargets(scan.finalIons);
      if (Object.keys(targets).length < 4) {
        throw new Error('The card did not contain enough readable final ion readings for Watermancer.');
      }
      const importedRecipe = recipeCardSaltRecipe(scan);
      const name = typeof scan.name === 'string' && scan.name.trim() ? scan.name.trim() : 'Imported recipe card';
      const needsReview = overallConfidence < 0.85 || warnings.length > 0;
      const reviewMessage = [
        `Read "${name}" as a Watermancer ion target.`,
        `Detected ${Object.keys(targets).length} final ion readings.`,
        ...(importedRecipe
          ? [`Detected ${Object.keys(importedRecipe.salts).length} explicit salt rows; their targets and hydration forms will be restored.`]
          : ['No readable explicit salt rows were found; the current salt inventory will be left unchanged.']),
        ...(warnings.length > 0 ? [`Warnings: ${warnings.join('; ')}`] : []),
        'Apply these readings to Watermancer?',
      ].join('\n');
      if (needsReview && !window.confirm(reviewMessage)) return;
      if (importedRecipe) {
        setSavedRecipes(prev => [...prev, importedRecipe]);
        applyRecipeObject(importedRecipe, { syncWatermancerSaltInventory: true });
      }
      const importedProfile = createWatermancerProfile(name, targets);
      setWmProfiles(prev => [...prev, importedProfile]);
      setWatermancerTargetOverride(targets);
      setWatermancerImportedRecipeName(importedProfile.name);
      setWatermancerTargetSource(`saved:${importedProfile.id}`);
      return;
    }

    const importedRecipe = recipeCardSaltRecipe(scan);
    if (!importedRecipe) {
      throw new Error('The card did not contain readable salt targets for Alchemist.');
    }
    const needsReview = overallConfidence < 0.85 || warnings.length > 0;
    const reviewMessage = [
      `Read "${importedRecipe.name}" as an Alchemist salt recipe.`,
      `Detected ${Object.keys(importedRecipe.salts).length} salt rows.`,
      ...(warnings.length > 0 ? [`Warnings: ${warnings.join('; ')}`] : []),
      'Apply these salt targets to Alchemist?',
    ].join('\n');
    if (needsReview && !window.confirm(reviewMessage)) return;
    setSavedRecipes(prev => [...prev, importedRecipe]);
    applyRecipeObject(importedRecipe);
  };

  const updateRow = (i: number, patch: Partial<SaltRow>) => {
    enterWatermancerManualMode();
    setBrewerRecipeOverride(null);
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    const safePatch = patch.target === undefined
      ? patch
      : { ...patch, target: normalizeSaltTarget(patch.target) };
    setRows(prev => prev.map((r, idx) => (idx === i ? { ...r, ...safePatch } : r)));
  };
  // Export recipe card
  const [exportCopied, setExportCopied] = useState(false);
  const exportTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const buildRecipeText = (): string => {
    const lines: string[] = [];
    const line = (s: string) => lines.push(s);
    const divider = (char = '─', len = 44) => lines.push(char.repeat(len));

    line('╔════════════════════════════════════════════╗');
    line('║   Coffee Water Mineral Recipe Card         ║');
    line('╚════════════════════════════════════════════╝');
    line('');
    line(`Profile : ${activeProfile.name}`);
    line(`Volume  : ${formatVolumeValue(L, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)}`);
    if (concentrateOn) {
      if (splitMode && stockGroups.length > 0) {
        line('Mode    : Split stock concentrate');
      } else {
        line(`Mode    : Single stock concentrate  (×${concentrateStrength}  ${concentrateMl} mL stock)`);
      }
    }
    line('');

    divider();
    line('MINERAL SALTS  (per-batch direct amounts)');
    divider();
    const saltLines = SALTS.map((salt, i) => {
      const row = safeRows[i];
      const form = salt.hydrationForms[row.formIdx];
      const target = dosingSaltTargets[salt.id] ?? 0;
      if (target === 0) return null;
      const mg = L > 0
        ? computeSaltMg(target, L, form.molarMass, salt.anhydrousMass)
        : 0;
      const saltLabel = `${salt.name}${salt.hydrationForms.length > 1 ? ` (${form.label})` : ''}`;
      return `  ${saltLabel.padEnd(32)} ${mg.toFixed(2).padStart(7)} mg  (${target} ppm target)`;
    }).filter(Boolean);
    if (saltLines.length === 0) {
      line('  (no salts entered)');
    } else {
      saltLines.forEach(l => line(l!));
    }

    // ── Concentrate instructions ──────────────────────────────────────
    if (concentrateOn && !splitMode) {
      // Single stock
      const stockL = num(concentrateMl) / 1000;
      const dosePerLiter = concentrateStrength > 0 ? num(concentrateMl) / concentrateStrength : 0;
      const dosePerBatch = dosePerLiter * L;
      line('');
      divider();
      line('SINGLE STOCK CONCENTRATE');
      divider();
      line(`  Strength : ×${concentrateStrength}`);
      line(`  Volume   : ${concentrateMl} mL`);
      line('');
      line('  Weigh into stock:');
      const concSaltLines = SALTS.map((salt, i) => {
        const row = safeRows[i];
        const form = salt.hydrationForms[row.formIdx];
        const target = dosingSaltTargets[salt.id] ?? 0;
        if (target === 0) return null;
         const mg = concentrateStrength > 0
           ? computeRecipeStockSaltMassMg(target, concentrateStrength, form.molarMass, salt.anhydrousMass)
          : 0;
        const massLabel = mg >= 1000 ? `${(mg / 1000).toFixed(3)} g ` : `${mg.toFixed(2)} mg`;
        const saltLabel = `${salt.name}${salt.hydrationForms.length > 1 ? ` (${form.label})` : ''}`;
        return `    ${saltLabel.padEnd(30)} ${massLabel.padStart(10)}`;
      }).filter(Boolean);
      if (concSaltLines.length === 0) {
        line('    (no salts entered)');
      } else {
        concSaltLines.forEach(l => line(l!));
      }
      if (concentrateStrength > 0 && stockL > 0) {
        line('');
        line('  Dosing:');
        line(`    ${dosePerLiter.toFixed(1)} mL of stock per liter of brew water`);
        if (L > 0) line(`    ${dosePerBatch.toFixed(1)} mL per batch  (${formatVolumeValue(L, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)})`);
      }
      } else if (concentrateOn && splitMode) {
      // Split stocks — one section per group
        const exportStockGroups = splitIntoStockGroups(dosingSaltTargets);
      line('');
      divider();
      line('SPLIT STOCKS');
      divider();
        for (const group of exportStockGroups) {
        const strength = splitStrengths[group.id] ?? 100;
        const volumeMl = splitMls[group.id] ?? '500';
        const stockL = num(volumeMl) / 1000;
        const dosePerLiter = strength > 0 ? num(volumeMl) / strength : 0;
        const dosePerBatch = dosePerLiter * L;
        line('');
        line(`  ── ${group.name} ${'─'.repeat(Math.max(0, 38 - group.name.length))}`);
        line(`  Strength : ×${strength}  |  Volume: ${volumeMl} mL`);
        line('');
        line('  Weigh into stock:');
        for (const saltId of group.saltIds) {
          const salt = SALTS.find(s => s.id === saltId);
          if (!salt) continue;
          const saltIdx = SALTS.indexOf(salt);
          const row = rows[saltIdx] ?? {
            target: '',
            formIdx: salt.defaultFormIdx ?? 0,
          };
          const form = salt.hydrationForms[row.formIdx];
           const target = dosingSaltTargets[saltId] ?? 0;
          if (target === 0) continue;
          const mg = strength > 0 && stockL > 0
            ? computeSaltMg(target, stockL, form.molarMass, salt.anhydrousMass) * strength
            : 0;
          const massLabel = mg >= 1000 ? `${(mg / 1000).toFixed(3)} g ` : `${mg.toFixed(2)} mg`;
          const saltLabel = `${salt.name}${salt.hydrationForms.length > 1 ? ` (${form.label})` : ''}`;
          line(`    ${saltLabel.padEnd(30)} ${massLabel.padStart(10)}`);
        }
        if (strength > 0 && stockL > 0) {
          line('');
          line('  Dosing:');
          line(`    ${dosePerLiter.toFixed(1)} mL of stock per liter of brew water`);
          if (L > 0) line(`    ${dosePerBatch.toFixed(1)} mL per batch  (${formatVolumeValue(L, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)})`);
        }
      }
    }

    line('');
    divider();
    line('ION TOTALS  (mg/L)');
    divider();
    const guideIonTotals = nerdLevel === 'brewer' ? brewerModeIonTotals : ionTotals;
    for (const id of ACTIVE_ION_IDS) {
      const ion = ION_MAP[id];
      const ppm = guideIonTotals[id];
      const level = classifyIon(ppm, activeRanges[id]);
      const flag = level === 'green' ? '✓' : level === 'yellow' ? '△' : '✗';
      line(`  ${flag} ${ion.name.padEnd(16)} ${ppm.toFixed(1).padStart(6)} ppm`);
    }

    line('');
    divider();
    line('HARDNESS  (ppm as CaCO₃)');
    divider();
    const guideGh = computeGH(guideIonTotals);
    const guideKh = computeKH(guideIonTotals);
    line(`  GH (General)   : ${guideGh.toFixed(1)} ppm  (salts: ${guideGh.toFixed(1)}, mineral: ${nerdLevel === 'brewer' ? '0.0' : ghBottled.toFixed(1)})`);
    line(`  KH (Carbonate) : ${guideKh.toFixed(1)} ppm  (salts: ${guideKh.toFixed(1)}, mineral: ${nerdLevel === 'brewer' ? '0.0' : khBottled.toFixed(1)})`);
    if (guideKh > 0) line(`  GH:KH ratio    : ${(guideGh / guideKh).toFixed(2)} : 1`);

    if (additionWaters.length > 0 && totalMineralMl > 0) {
      line('');
      divider();
      line('MINERAL WATER ADDITION');
      divider();
      line(`  Total volume: ${totalMineralMl} mL of ${L * 1000} mL batch`);
      for (const entry of additionWaters) {
        const vol = num(entry.volumeMl) * sourceScale;
        if (vol > 0) {
          const name = entry.name || 'Unnamed';
          line(`  ${name}: ${fmt(vol)} mL`);
        }
      }
    }
    if (mineralWaters.length > 0 && totalBaseMl > 0) {
      line('');
      divider();
      line('BASE WATER');
      divider();
      line(`  Total volume: ${totalBaseMl} mL`);
      for (const entry of mineralWaters) {
        const vol = num(entry.volumeMl) * sourceScale;
        if (vol > 0) {
          const name = entry.name || 'Unnamed';
          line(`  ${name}: ${fmt(vol)} mL`);
        }
      }
    }

    line('');
    line(`Generated: ${new Date().toLocaleString()}`);

    return lines.join('\n');
  };

  const handleExport = () => {
    const text = buildRecipeText();

    // Download .txt file
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coffee-water-recipe-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    // Copy to clipboard
    navigator.clipboard.writeText(text).catch(() => {});

    // Show confirmation briefly
    if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
    setExportCopied(true);
    exportTimerRef.current = setTimeout(() => setExportCopied(false), 2000);
  };

  const handleBrewGuideExport = () => {
    const l = L;
    const bMl = batchMl;
    const roMl = Math.max(bMl - totalMineralMl - totalBaseMl, 0);
    const isLargeBatch = bMl > 1000;

    const lines: string[] = [];
    const line = (s: string) => lines.push(s);
    const div = () => lines.push('─'.repeat(44));

    const rName = activeRecipe?.name ?? 'Custom';
    line(`╔════════════════════════════════════════════╗`);
    line(`║         Brew Guide — ${rName.padEnd(19)}║`);
    line(`╚════════════════════════════════════════════╝`);
    line('');
    line(`${'Recipe:'.padEnd(18)} ${rName}`);
    line(`${'Batch:'.padEnd(18)} ${bMl} mL  (${formatVolumeValue(L, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)})`);
    line(`${'RO / distilled water:'.padEnd(18)} ${roMl} mL`);
    if (totalBaseMl > 0) line(`${'Base mineral water:'.padEnd(18)} ${totalBaseMl} mL`);
    if (totalMineralMl > 0) line(`${'Addition water:'.padEnd(18)} ${totalMineralMl} mL`);
    line('');

    div();
    line('  1.  PREPARE YOUR WATER');
    div();
    line('');
    if (roMl > 0) line(`    • Start with ${roMl} mL of RO / distilled water.`);
    for (const w of mineralWaters) {
      const vol = num(w.volumeMl) * sourceScale;
      if (vol <= 0) continue;
      const ions = ACTIVE_ION_IDS.filter(id => num(w.ions[id] ?? '') > 0).map(id => `${ION_MAP[id].name} ${w.ions[id]} ppm`).join(', ');
      line(`    • Add ${vol} mL of ${w.name || 'base water'}${ions ? `  (${ions})` : ''}.`);
    }
    for (const w of additionWaters) {
      const vol = num(w.volumeMl) * sourceScale;
      if (vol <= 0) continue;
      const ions = ACTIVE_ION_IDS.filter(id => num(w.ions[id] ?? '') > 0).map(id => `${ION_MAP[id].name} ${w.ions[id]} ppm`).join(', ');
      line(`    • Add ${vol} mL of ${w.name || 'addition water'}${ions ? `  (${ions})` : ''}.`);
    }
    if (isLargeBatch) {
      line('');
      line(`    Reserve ~500 mL of the water in a separate container —`);
      line(`    this will be your mixing vessel for dissolving minerals.`);
      line(`    Set aside the remaining ${Math.max(bMl - 500, 0)} mL as dilution water.`);
    }
    line('');

    // The guide must describe what will actually be weighed for the final
    // batch. When source water is configured, suggestedSaltTargets removes
    // ions already supplied by that water and applies the bicarbonate ceiling.
    const guideSaltTargets = nerdLevel === 'brewer' ? brewerModeSaltTargets : dosingSaltTargets;
    const activeSalts = SALTS.map((s, i) => {
      const tgt = guideSaltTargets[s.id] ?? 0;
      if (tgt <= 0) return null;
      const form = s.hydrationForms[safeRows[i].formIdx];
      const mg = l > 0 ? computeSaltMg(tgt, l, form.molarMass, s.anhydrousMass) : 0;
      const isBicarbonate = s.formula.includes('HCO₃') || s.formula.includes('CO₃');
      const isSulfate = s.formula.includes('SO₄');
      const isChloride = s.formula.includes('Cl');
      return { name: s.name, formula: s.formula, mg, hydrate: form.label, isSulfate, isChloride, isBicarbonate };
    }).filter(Boolean) as { name: string; formula: string; mg: number; hydrate: string; isSulfate: boolean; isChloride: boolean; isBicarbonate: boolean }[];

    if (activeSalts.length > 0) {
      div();
      line(isLargeBatch ? '  2.  DISSOLVE MINERALS IN MIXING VESSEL' : '  2.  ADD MINERALS');
      div();
      line('');
      line('    Safe addition order (prevents CaCO₃ precipitation):');
      line('    1) Sulfates  — dissolve slowly, add first');
      line('    2) Chlorides — dissolve readily');
      line('    3) Bicarbonates / Carbonates — last, avoid CaCO₃ binding');
      line('');

      // Order: sulfates → chlorides → bicarbonates/carbonates
      const ordered = [
        ...activeSalts.filter(s => s.isSulfate),
        ...activeSalts.filter(s => s.isChloride && !s.isSulfate),
        ...activeSalts.filter(s => s.isBicarbonate),
      ];

      if (ordered.length < activeSalts.length) {
        // Any remaining salts not captured by the groups (e.g. Mg citrate)
        const remaining = activeSalts.filter(s => !s.isSulfate && !s.isChloride && !s.isBicarbonate);
        ordered.push(...remaining);
      }

      ordered.forEach((s, i) => {
        const prefix = s.isSulfate ? '  [Sulfate]' : s.isChloride ? ' [Chloride]' : s.isBicarbonate ? '     [KH/碱]' : '          ';
        line(`    ${i + 1}.${prefix}  ${s.name.padEnd(22)} ${s.mg.toFixed(2).padStart(7)} mg  (${s.hydrate})`);
      });
      line('');
      line('    Weigh each salt on a 0.01 g precision scale.');
      if (isLargeBatch) {
        line('    Add salts one at a time to the 500 mL mixing vessel.');
        line('    Stir until fully dissolved before adding the next salt.');
      } else {
        line('    Add to the water and stir until fully dissolved before adding the next salt.');
      }
      line('');
    }

    if (isLargeBatch) {
      div();
      line('  3.  COMBINE & TOP UP');
      div();
      line('');
      line('    • Pour the mineral concentrate from the mixing vessel');
      line('      into the main batch of dilution water.');
      line('    • Stir thoroughly to homogenize.');
      line('    • The water is now ready for brewing.');
      line('');
    }

    div();
    line(`  ${isLargeBatch ? '4' : activeSalts.length > 0 ? '3' : '2'}.  VERIFY & BREW`);
    div();
    line('');
    line('    • Check that all minerals are fully dissolved (the water should be clear).');
    line('    • Proceed with your brew method as usual.');
    line('    • Adjust extraction parameters to taste.');
    line('');
    line('── End of Brew Guide ──────────────────────────');
    line('');

    const text = lines.join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brew-guide-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    navigator.clipboard.writeText(text).catch(() => {});
  };

  const handleSaveGuideJpg = async () => {
    const source = guideExportRef.current;
    if (!source || guideJpgStatus === 'saving') return;
    setGuideJpgStatus('saving');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(source, {
        backgroundColor: '#0f172a',
        scale: 2,
        useCORS: true,
        logging: false,
        onclone: clonedDocument => {
          clonedDocument
            .querySelectorAll<HTMLElement>('[data-guide-export-ignore]')
            .forEach(element => element.remove());
          clonedDocument
            .querySelectorAll<HTMLElement>('[data-guide-export-volume] input')
            .forEach(input => {
              input.style.textAlign = 'center';
            });
        },
      });
      const jpg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
      if (!jpg) throw new Error('Guide JPG could not be created.');
      const url = URL.createObjectURL(jpg);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'coffee-water-guide.jpg';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setGuideJpgStatus('saved');
      window.setTimeout(() => setGuideJpgStatus('idle'), 2200);
    } catch {
      setGuideJpgStatus('error');
    }
  };

  const captureWaterPlanSnapshot = (): WaterPlanSnapshot => ({
    version: 1,
    appTab: appTab === 'concentrates'
      ? concentrateWorkspaceState.selectedGoal === 'diy'
        && concentrateWorkspaceState.diyMode === 'recipe'
        ? 'concentrate'
        : 'diy-concentrate'
      : 'calculator',
    nerdLevel: calculatorMode === 'watermancer' ? 'watermancer' : 'alchemist',
    calculatorMode,
    liters,
    volumeUnit,
    rows: safeRows.map(row => ({ target: row.target, formIdx: row.formIdx })),
    mineralWaters: mineralWaters.map(entry => ({
      id: entry.id,
      name: entry.name,
      ions: Object.fromEntries(Object.entries(entry.ions).map(([id, value]) => [id, String(value ?? '')])),
      metadata: Object.fromEntries(Object.entries(entry.metadata).map(([key, value]) => [key, String(value ?? '')])),
      volumeMl: entry.volumeMl,
      sourceLocalId: entry.sourceLocalId,
    })),
    additionWaters: additionWaters.map(entry => ({
      id: entry.id,
      name: entry.name,
      ions: Object.fromEntries(Object.entries(entry.ions).map(([id, value]) => [id, String(value ?? '')])),
      metadata: Object.fromEntries(Object.entries(entry.metadata).map(([key, value]) => [key, String(value ?? '')])),
      volumeMl: entry.volumeMl,
      sourceLocalId: entry.sourceLocalId,
    })),
    magnesiumPreference,
    autoFillPriorityPreset,
    autoFillCustomPriority: [...autoFillCustomPriority],
    autoFillDeviationPpm,
    overshootSettings: {
      enabled: overshootSettings.enabled,
      allowedIons: [...overshootSettings.allowedIons],
      limits: Object.fromEntries(Object.entries(overshootSettings.limits).map(([id, value]) => [id, Number(value)])),
    },
    brewerDropsPerMl,
    brewerFlavor: { ...brewerFlavor },
    brewerRecipeOverride,
    externalRecipeId,
    activeRecipeId,
    activeProfileId,
    watermancerTargetSource,
    watermancerTargetOverride: watermancerTargetOverride ? { ...watermancerTargetOverride } : null,
    watermancerStrengthPercent,
    watermancerUsedSaltIds: [...watermancerUsedSaltIds],
    autoCraftPreset,
    watermancerSaltObjective,
    watermancerMatchingMode,
    watermancerBestMatchDeviationMode,
    watermancerIonSourcePreferences: Object.fromEntries(Object.entries(watermancerIonSourcePreferences)),
    watermancerDoseOverridesMg: { ...watermancerDoseOverridesMg },
    watermancerSilicaDrops,
    watermancerSilicaTargetEnabled,
    watermancerSilicaTargetPpm: watermancerSilicaTargetPpmInput,
    sodiumCorrectionOn,
    finishedIons: Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, Math.max(Number(watermancerCurrentFinalIons[id] ?? 0), 0)]),
    ),
    concentrateRecipeHandoff: concentrateRecipeHandoff
      ? {
          name: concentrateRecipeHandoff.name,
          salts: { ...concentrateRecipeHandoff.salts },
          finalLiters: concentrateRecipeHandoff.finalLiters,
        }
      : null,
    concentrate: {
      ...concentrateSnapshot,
    },
  });

  const sessionSignature = (snapshot: WaterPlanSnapshot) => JSON.stringify(snapshot);
  const commitSessionBaseline = (snapshot: WaterPlanSnapshot) => {
    sessionBaselineRef.current = sessionSignature(snapshot);
  };

  const handleShareWatermancerPlan = async () => {
    const recipeName = watermancerTargetSourceLabel || 'Custom recipe';
    const slug = recipeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'water-recipe';
    const fileName = `${slug}.WATER.png`;
    const profileMetadata: WaterRecipeProfileShare = {
      ...(recipeShareProfile.id ? { id: recipeShareProfile.id } : {}),
      name: recipeShareProfile.name,
      source: recipeShareProfile.source,
      ...(recipeShareProfile.details ? { details: recipeShareProfile.details } : {}),
      targets: Object.fromEntries(
        recipeShareProfile.targets.map(target => [target.id, target.value]),
      ),
    };
    const json = serializeWaterRecipeFile(recipeName, watermancerCurrentFinalIons, profileMetadata);
    const showShareStatus = (status: 'downloaded' | 'shared' | 'error') => {
      setWatermancerShareStatus(status);
      window.setTimeout(() => setWatermancerShareStatus('idle'), 2800);
    };
    const downloadRecipeFile = (file: File) => {
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    try {
      const pngBytes = await createWaterRecipePreviewPng(watermancerMarkImage, recipeName);
      const file = new File([embedWaterRecipeJsonInPng(pngBytes, json)], fileName, { type: 'image/png' });
      downloadRecipeFile(file);
      showShareStatus('downloaded');
    } catch {
      try {
        downloadRecipeFile(new File([json], `${slug}.WATER`, { type: 'application/json' }));
        showShareStatus('downloaded');
        window.alert('The image preview could not be packaged, so a JSON .WATER file was exported instead.');
      } catch {
        showShareStatus('error');
      }
    }
  };

  const handleSaveWaterPlan = (name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;
    const snapshot = captureWaterPlanSnapshot();
    const plan = createWaterPlan(trimmedName, snapshot);
    setSavedPlans(previous => [plan, ...previous]);
    commitSessionBaseline(snapshot);
    return plan;
  };

  const handleDuplicateWaterPlan = (plan: WaterPlan) => {
    const duplicate = createWaterPlan(`${plan.name} copy`, plan.snapshot);
    setSavedPlans(previous => [duplicate, ...previous]);
    return duplicate;
  };

  const handleRenameWaterPlan = (id: string, name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    const existing = savedPlans.find(plan => plan.id === id);
    if (existing && isAutoSavedWaterPlan(existing)) return;
    setSavedPlans(previous => previous.map(plan => plan.id === id
      ? { ...plan, name: trimmedName, updatedAt: new Date().toISOString() }
      : plan));
  };

  const handleImportWaterPlan = (plan: WaterPlan) => {
    if (!isValidWaterPlan(plan)) return;
    setSavedPlans(previous => [plan, ...previous.filter(existing => existing.id !== plan.id)]);
  };

  const handleDeleteWaterPlan = (id: string) => {
    const existing = savedPlans.find(plan => plan.id === id);
    if (existing && isAutoSavedWaterPlan(existing)) return;
    setSavedPlans(previous => previous.filter(plan => plan.id !== id));
  };

  const restoreWaterPlan = (plan: WaterPlan) => {
    const snapshot = plan.snapshot;
    watermancerActionGenerationRef.current += 1;
    watermancerActionBusyRef.current = false;
    setWatermancerBestMatchRunning(false);
    setWatermancerActionRunning(false);
    setWatermancerActionMessage(null);
    setWatermancerBestMatchMessage(null);
    setWatermancerBestMatchPreview(null);
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerManualRoute(null);
    watermancerMatchModeRef.current = 'automatic';

    const restoredCalculatorMode = resolveWaterPlanCalculatorMode(snapshot);
    setCalculatorMode(restoredCalculatorMode);
    setNerdLevel(restoredCalculatorMode === 'watermancer' ? 'watermancer' : 'alchemist');
    setLiters(snapshot.liters);
    setVolumeUnit(snapshot.volumeUnit);
    setRows(snapshot.rows.map(row => ({ target: row.target, formIdx: row.formIdx })));
    setMineralWaters(snapshot.mineralWaters.map(entry => ({
      ...entry,
      ions: entry.ions,
      metadata: entry.metadata,
    })));
    setAdditionWaters(snapshot.additionWaters.map(entry => ({
      ...entry,
      ions: entry.ions,
      metadata: entry.metadata,
    })));
    setMagnesiumPreference(snapshot.magnesiumPreference);
    setAutoFillPriorityPreset(snapshot.autoFillPriorityPreset as AutoFillPriorityPreset);
    setAutoFillCustomPriority(snapshot.autoFillCustomPriority as IonId[]);
    setAutoFillDeviationPpm(snapshot.autoFillDeviationPpm);
    setOvershootSettings({
      enabled: snapshot.overshootSettings.enabled,
      allowedIons: snapshot.overshootSettings.allowedIons as IonId[],
      limits: snapshot.overshootSettings.limits as Partial<Record<IonId, number>>,
    });
    setBrewerDropsPerMl(snapshot.brewerDropsPerMl);
    setBrewerFlavor({ ...snapshot.brewerFlavor });
    setBrewerRecipeOverride(snapshot.brewerRecipeOverride as Week1Recipe | null);
    setExternalRecipeId(snapshot.externalRecipeId);
    setActiveRecipeId(snapshot.activeRecipeId);
    setActiveProfileId(profiles.some(profile => profile.id === snapshot.activeProfileId)
      ? snapshot.activeProfileId
      : AIKI_DEFAULT_PROFILE.id);
    setWatermancerTargetSource(snapshot.watermancerTargetSource as WatermancerTargetSourceId);
    setWatermancerTargetOverride(snapshot.watermancerTargetOverride ? { ...snapshot.watermancerTargetOverride } : null);
    setWatermancerStrengthPercent(normalizeWatermancerStrengthPercent(
      snapshot.watermancerStrengthPercent ?? DEFAULT_WATERMANCER_STRENGTH_PERCENT,
    ));
    setWatermancerUsedSaltIds([...snapshot.watermancerUsedSaltIds]);
    setAutoCraftPreset(snapshot.autoCraftPreset as AutoCraftPreset);
    setWatermancerSaltObjective(snapshot.watermancerSaltObjective as AutoCraftObjective);
    setWatermancerMatchingMode(snapshot.watermancerMatchingMode ?? 'target-values');
    setWatermancerBestMatchDeviationMode(snapshot.watermancerBestMatchDeviationMode);
    setWatermancerIonSourcePreferences(snapshot.watermancerIonSourcePreferences as Record<IonId, WatermancerIonSourcePreference>);
    setWatermancerDoseOverridesMg({ ...snapshot.watermancerDoseOverridesMg });
    setWatermancerSilicaDrops(snapshot.watermancerSilicaDrops ?? 0);
    setWatermancerSilicaTargetEnabled(snapshot.watermancerSilicaTargetEnabled ?? false);
    setWatermancerSilicaTargetPpmInput(snapshot.watermancerSilicaTargetPpm ?? '');
    setSodiumCorrectionOn(snapshot.sodiumCorrectionOn);
    setWatermancerMatchMode('automatic');
    setPendingConcentrateRestore({ ...snapshot.concentrate });
    setConcentrateSnapshot({ ...snapshot.concentrate });
    if (snapshot.appTab === 'concentrate' || snapshot.appTab === 'diy-concentrate') {
      const restored = readConcentrateStockRecord(snapshot.concentrate.recipeConcentratePlan);
      const restoredPlan = restored.kind === 'mass' ? restored.plan : null;
      const restoredToolMode = restoredPlan?.toolMode
        ?? (restored.kind === 'legacy-volume' && restored.original.toolMode === 'lotus' ? 'lotus' : 'recipe');
      const restoredGoal: ConcentrateGoal = snapshot.appTab === 'concentrate'
        ? 'diy'
        : restoredToolMode === 'lotus' ? 'lotus' : 'diy';
      const restoredDiyMode = snapshot.appTab === 'concentrate' ? 'recipe' : 'stock-builder';
      updateConcentrateWorkspaceState(previous => ({
        ...previous,
        selectedGoal: restoredGoal,
        diyMode: restoredDiyMode,
        ...(restoredGoal === 'lotus' && restoredPlan
          ? { lotusDrops: restoredPlan }
          : restoredGoal === 'diy' && restoredDiyMode === 'recipe'
            ? {
              diyRecipe: {
                ...previous.diyRecipe,
                selectedRecipeId: null,
                handoff: snapshot.concentrateRecipeHandoff ?? previous.diyRecipe.handoff,
                plan: restoredPlan,
              },
            }
            : restoredPlan ? { diyStockBuilder: restoredPlan } : {}),
      }));
      setAppTab('concentrates');
    } else {
      setAppTab('calculator');
    }
    setPlansOpen(false);
    commitSessionBaseline(snapshot);
  };

  const applyImportedSharePayload = (payload: WaterRecipeSharePayload) => {
    const restoredRows = SALTS.map((salt, index) => {
      const row = payload.rows[index];
      const formIdx = Math.min(
        Math.max(Number(row?.formIdx ?? salt.defaultFormIdx ?? 0), 0),
        Math.max(salt.hydrationForms.length - 1, 0),
      );
      return {
        target: row && Number.isFinite(Number(row.target)) ? normalizeSaltTarget(row.target) : '',
        formIdx,
      };
    });
    const recipeSalts = Object.fromEntries(
      SALTS.flatMap((salt, index) => {
        const row = restoredRows[index];
        return row.target && num(row.target) > 0
          ? [[salt.id, { target: row.target, formIdx: row.formIdx }]]
          : [];
      }),
    ) as Record<string, SaltRecipe['salts'][string]>;
    const recipeSignature = JSON.stringify(recipeSalts);
    const existingRecipe = Object.keys(recipeSalts).length > 0
      ? savedRecipes.find(recipe => recipe.name === payload.name && JSON.stringify(recipe.salts) === recipeSignature)
      : undefined;
    const importedRecipe = existingRecipe ?? (Object.keys(recipeSalts).length > 0
      ? {
        id: newRecipeId(),
        name: payload.name,
        salts: recipeSalts,
      } satisfies SaltRecipe
      : null);
    if (importedRecipe && !existingRecipe) {
      setSavedRecipes(previous => [...previous, importedRecipe]);
    }

    const hasSourceWaters = payload.mineralWaters.length > 0 || payload.additionWaters.length > 0;
    const existingWaterProfile = payload.finishedIons && hasSourceWaters
      ? wmProfiles.find(profile => profile.name === payload.name
        && ACTIVE_ION_IDS.every(id => Math.abs(Number(profile.targets[id] ?? 0) - Number(payload.finishedIons?.[id] ?? 0)) < 0.01))
      : undefined;
    const importedWaterProfile = payload.finishedIons && hasSourceWaters
      ? existingWaterProfile ?? createWatermancerProfile(
        payload.name,
        payload.finishedIons as IonicTargetValues,
        {
          source: 'Shared recipe',
          details: 'Imported from a shared water recipe link.',
          finishedIons: payload.finishedIons as IonicTargetValues,
        },
      )
      : undefined;
    if (importedWaterProfile && !existingWaterProfile) {
      setWmProfiles(previous => [...previous, importedWaterProfile]);
    }

    setLiters(payload.liters);
    setVolumeUnit(payload.volumeUnit);
    setRows(restoredRows);
    setMineralWaters(payload.mineralWaters.map(water => ({ ...water })));
    setAdditionWaters(payload.additionWaters.map(water => ({ ...water })));
    setActiveRecipeId(importedRecipe?.id ?? 'custom');
    setExternalRecipeId('custom');
    setBrewerRecipeOverride(null);
    setAppTab('calculator');
    setWatermancerMatchMode('automatic');
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerUsedSaltIds(
      SALTS.filter((_, index) => num(restoredRows[index]?.target ?? '') > 0).map(salt => salt.id),
    );
    if (hasSourceWaters) {
      handleCalculatorModeChange('watermancer');
      setWatermancerTargetOverride(null);
      setWatermancerImportedRecipeName(payload.name);
      setWatermancerTargetSource(
        importedWaterProfile
          ? `saved:${importedWaterProfile.id}`
          : importedRecipe
            ? `recipe:${importedRecipe.id}`
            : 'salt-table',
      );
    } else {
      handleCalculatorModeChange('alchemist');
      setWatermancerImportedRecipeName(null);
      setWatermancerTargetOverride(null);
      setWatermancerTargetSource('salt-table');
    }
    setSharedRecipeNotice(
      hasSourceWaters
        ? `Imported “${payload.name}” into Watermancer and saved it to your profiles.`
        : `Imported “${payload.name}” into Alchemist and saved it to your profiles.`,
    );
    window.setTimeout(() => setSharedRecipeNotice(null), 5200);
  };

  useEffect(() => {
    if (sharedRecipeHandledRef.current) return;
    sharedRecipeHandledRef.current = true;
    const encoded = new URLSearchParams(window.location.search).get(WATER_RECIPE_SHARE_PARAM);
    if (!encoded) return;
    const clearShareLink = () => {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl);
    };
    const payload = decodeWaterRecipeSharePayload(encoded);
    if (!payload) {
      clearShareLink();
      setSharedRecipeNotice('This shared recipe link is invalid or out of date.');
      window.setTimeout(() => setSharedRecipeNotice(null), 5200);
      return;
    }
    applyImportedSharePayload(payload);
    clearShareLink();
  }, [savedRecipes, wmProfiles]);

  useEffect(() => {
    const snapshot = captureWaterPlanSnapshot();
    const signature = sessionSignature(snapshot);

    if (sessionBaselineRef.current === null) {
      sessionBaselineRef.current = signature;
      return;
    }

    const dirty = signature !== sessionBaselineRef.current;
    if (!dirty || signature === lastAutoSavedSignatureRef.current) return;

    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      const now = new Date().toISOString();
      lastAutoSavedSignatureRef.current = signature;
      setSavedPlans(previous => {
        const existing = previous.find(isAutoSavedWaterPlan);
        if (existing) {
          return previous.map(plan => plan.id === existing.id
            ? { ...plan, snapshot, updatedAt: now }
            : plan);
        }
        return [createWaterPlan(WATER_PLAN_AUTOSAVE_NAME, snapshot, now), ...previous];
      });
      autoSaveTimerRef.current = null;
    }, 900);

    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [
    activeProfileId,
    activeRecipeId,
    additionWaters,
    appTab,
    autoCraftPreset,
    autoFillCustomPriority,
    autoFillDeviationPpm,
    autoFillPriorityPreset,
    brewerDropsPerMl,
    brewerFlavor,
    brewerRecipeOverride,
    concentrateRecipeHandoff,
    concentrateSnapshot,
    externalRecipeId,
    liters,
    magnesiumPreference,
    mineralWaters,
    nerdLevel,
    overshootSettings,
    safeRows,
    sodiumCorrectionOn,
    volumeUnit,
    watermancerBestMatchDeviationMode,
    watermancerCurrentFinalIons,
    watermancerDoseOverridesMg,
    watermancerSilicaDrops,
    watermancerSilicaTargetEnabled,
    watermancerSilicaTargetPpmInput,
    watermancerIonSourcePreferences,
    watermancerMatchingMode,
    watermancerSaltObjective,
    watermancerStrengthPercent,
    watermancerTargetOverride,
    watermancerTargetSource,
    watermancerUsedSaltIds,
  ]);

  const renderCalculatorModeTabs = (activeMode: CalculatorMode) => (
    <div className="mode-switcher grid w-full grid-cols-3 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1 sm:w-auto">
      <button
        type="button"
        onClick={() => handleCalculatorModeChange('brewer')}
        aria-pressed={activeMode === 'brewer'}
        data-testid="mode-brewer"
        title="Simple salt recipe workspace"
        className={`mode-switcher__button inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${
          activeMode === 'brewer'
            ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200 shadow-sm'
            : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
        }`}
      >
        <Coffee className={`h-3.5 w-3.5 ${activeMode === 'brewer' ? 'text-amber-200' : 'text-slate-500'}`} aria-hidden="true" />
        Brewer
      </button>
      <button
        type="button"
        onClick={() => handleCalculatorModeChange('alchemist')}
        aria-pressed={activeMode === 'alchemist'}
        data-testid="mode-alchemist"
        title="Salt & concentrate lab"
        className={`mode-switcher__button inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${
          activeMode === 'alchemist'
            ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 shadow-sm'
            : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
        }`}
      >
        <AlchemistMark
          className={activeMode === 'alchemist' ? 'text-emerald-200' : 'text-slate-500'}
          aria-hidden="true"
        />
        Alchemist
      </button>
      <button
        type="button"
        onClick={() => handleCalculatorModeChange('watermancer')}
        aria-pressed={activeMode === 'watermancer'}
        data-testid="mode-watermancer"
        title="Source water & ions"
        className={`mode-switcher__button inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${
          activeMode === 'watermancer'
            ? 'border border-indigo-400/40 bg-indigo-500/20 text-indigo-200 shadow-sm'
            : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
        }`}
      >
        <WatermancerMark
          className={activeMode === 'watermancer' ? 'text-indigo-200' : 'text-slate-500'}
          aria-hidden="true"
        />
        Watermancer
      </button>
    </div>
  );

  const appHeader = (
    <div className="app-header overflow-hidden rounded-2xl border border-white/10 bg-slate-800/70 shadow-2xl backdrop-blur-xl">
      <div className={`app-header__bar flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-gradient-to-r py-0 pr-4 sm:pr-6 ${appTab === 'concentrates' ? 'from-violet-950 via-fuchsia-950/80 to-slate-950' : appTab === 'guide' ? 'from-emerald-950 via-cyan-950/80 to-slate-950' : appTab === 'watermancer-guide' ? 'from-cyan-950 via-blue-950/80 to-slate-950' : 'from-slate-950 via-cyan-950/80 to-indigo-950'}`}>
        <div className="app-header__brand flex min-w-0 flex-1 items-center gap-3.5">
          <img
            src={watermancerHeaderImage}
            alt=""
            aria-hidden="true"
            className="watermancer-header__mark h-20 w-20 shrink-0 object-cover sm:h-24 sm:w-24"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold uppercase tracking-[0.08em] text-white sm:text-xl">Watermancer</h1>
            <p className="text-[11px] leading-relaxed text-slate-300/75">Min-Max Your Coffee Water Chemistry</p>
          </div>
        </div>
        <div className="app-header__controls order-3 flex w-full flex-wrap items-center justify-between gap-2 sm:order-none sm:w-auto sm:flex-nowrap">
          <a
            href="https://discord.com/users/361929925449482240"
            target="_blank"
            rel="noreferrer"
            aria-label="Send app feedback on Discord"
            title="Send app feedback on Discord"
            className="app-header__discord inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-black/15 text-white/80 transition hover:border-white/40 hover:bg-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-transparent sm:h-8 sm:w-8"
          >
            <SiDiscord className="h-4 w-4" aria-hidden="true" />
          </a>
          <WaterPlanManager
            plans={savedPlans}
            open={plansOpen}
            onOpen={() => setPlansOpen(true)}
            onClose={() => setPlansOpen(false)}
            onSave={handleSaveWaterPlan}
            onRestore={restoreWaterPlan}
            onDuplicate={handleDuplicateWaterPlan}
            onRename={handleRenameWaterPlan}
            onDelete={handleDeleteWaterPlan}
            onImport={handleImportWaterPlan}
          />
            <div role="tablist" aria-label="App workspace" className="app-header__tabs grid w-full max-w-full shrink-0 grid-cols-3 gap-1 sm:w-auto">
            <button
              type="button"
              role="tab"
              aria-selected={appTab === 'calculator' || appTab === 'ion-ratios'}
              onClick={() => setAppTab('calculator')}
              className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/20 bg-black/15 px-3 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${appTab === 'calculator' || appTab === 'ion-ratios' ? 'border-white/30 bg-white/10 text-white' : 'text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white'}`}
            >
              <CalculatorIcon className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Calculator
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={appTab === 'concentrates'}
              data-testid="tab-concentrates"
              onClick={handleOpenConcentrates}
              className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/20 bg-black/15 px-3 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${appTab === 'concentrates' ? 'border-white/30 bg-white/10 text-white' : 'text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white'}`}
            >
              <FlaskConical className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
              Concentrates
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={appTab === 'mixer'}
              onClick={() => setAppTab('mixer')}
              className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/20 bg-black/15 px-3 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${appTab === 'mixer' ? 'border-white/30 bg-white/10 text-white' : 'text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white'}`}
            >
              <Beaker className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Mixer
            </button>
            <button
              type="button"
              role="tab"
              id="water-tasting-tab-button"
              aria-controls="water-tasting-panel"
              aria-selected={appTab === 'water-tasting'}
              data-testid="tab-water-grading"
              onClick={() => setAppTab('water-tasting')}
              className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-white/20 bg-black/15 px-3 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${appTab === 'water-tasting' ? 'border-cyan-300/35 bg-cyan-300/10 text-cyan-100' : 'text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white'}`}
            >
              <Coffee className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
              Water grading
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={appTab === 'guide'}
              onClick={() => setAppTab('guide')}
              className={`inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 whitespace-normal rounded-md border border-white/20 bg-black/15 px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:min-h-0 sm:whitespace-nowrap sm:px-3 sm:py-1.5 ${appTab === 'guide' ? 'border-teal-300/40 bg-teal-300/10 text-teal-100 shadow-sm shadow-teal-950/20' : 'text-white/70 hover:border-teal-300/40 hover:bg-teal-300/5 hover:text-teal-100'}`}
            >
              <img
                src={robertAsamiLogo}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 shrink-0 object-cover object-left"
              />
              <span className="min-w-0">R. Asami Guide</span>
            </button>
            <button
              type="button"
              role="tab"
              id="watermancer-guide-tab-button"
              aria-controls="watermancer-guide-panel"
              aria-selected={appTab === 'watermancer-guide'}
              data-testid="tab-watermancer-guide"
              title="Watermancer Guide"
              onClick={() => setAppTab('watermancer-guide')}
              className={`inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 whitespace-normal rounded-md border border-white/20 bg-black/15 px-2 py-2 text-center text-xs font-semibold leading-tight transition sm:min-h-0 sm:px-3 sm:py-1.5 ${appTab === 'watermancer-guide' ? 'border-cyan-300/35 bg-cyan-300/10 text-cyan-100' : 'text-white/70 hover:border-white/40 hover:bg-white/10 hover:text-white'}`}
            >
              <Pipette className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span className="min-w-0">Watermancer Guide</span>
            </button>
          </div>
        </div>
         </div>
       </div>
  );

  if (appTab === 'water-tasting') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-5xl flex-col">
            {appHeader}
            <DeferredPanelBoundary label="Water grading">
              <Suspense fallback={<DeferredPanelFallback label="Water grading" />}>
                <WaterTastingTab
                  profileOptions={waterTastingProfileOptions}
                  renderProfileAnalysis={sourceId => {
                    const option = waterTastingProfileOptions.find(item => item.sourceId === sourceId);
                    if (!option) return null;

                    const finalIons = Object.fromEntries(
                      ACTIVE_ION_IDS.map(id => [id, Number(option.readings.ions[id] ?? 0)]),
                    ) as Record<IonId, number>;
                    const totalIonPpm = Object.values(finalIons).reduce((total, value) => total + value, 0);
                    return (
                      <MineralAnalysisLabel
                        recipeName={option.name}
                        ionReadings={finalIons}
                        tds={option.readings.tds ?? totalIonPpm}
                        gh={option.readings.gh ?? computeGH(finalIons)}
                        kh={option.readings.kh ?? computeKH(finalIons)}
                      />
                    );
                  }}
                  onOpenWatermancer={() => {
                    handleCalculatorModeChange('watermancer');
                  }}
                />
              </Suspense>
            </DeferredPanelBoundary>
          </div>
        </div>
      </div>
    );
  }

  if (appTab === 'mixer') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-7xl flex-col">
            {appHeader}
            <DeferredPanelBoundary label="Mixer">
              <Suspense fallback={<DeferredPanelFallback label="Mixer" />}>
                <WaterMixer
                  savedSources={mixerSavedSources}
                  localWaters={localWaters}
                  communityWaters={communityWaters.filter(water => water.shared === 'yes')}
                  databaseLoading={communityLoading}
                  databaseError={communityLoadError}
                  onLoadCommunityWaters={loadCommunityWaters}
                  onImportRecipeFile={handleImportMixerRecipeFile}
                />
              </Suspense>
            </DeferredPanelBoundary>
          </div>
        </div>
      </div>
    );
  }

  if (appTab === 'ion-ratios') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-5xl flex-col">
            {appHeader}
            <main className="app-card overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-800/70 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-300/15 bg-gradient-to-r from-cyan-500/10 via-transparent to-indigo-500/10 px-4 py-4 sm:px-6">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-400/10 text-cyan-200" aria-hidden="true">↔</span>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200/75">Watermancer tool</div>
                    <h1 className="mt-1 text-lg font-semibold text-white">Ion ratios</h1>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      Tune familiar ion relationships without crowding the main Watermancer workflow.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleCalculatorModeChange('watermancer');
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-cyan-200/45 hover:bg-cyan-300/10 hover:text-cyan-100 focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Watermancer
                </button>
              </div>
              <DeferredPanelBoundary label="Ion Ratios">
                <Suspense fallback={<DeferredPanelFallback label="Ion Ratios" />}>
                  <IonRatioTable
                    targetIons={watermancerIonTargets}
                    seedDraft={ionRatioSeedDraft}
                    onImport={ratioTargets => handleWatermancerTargetOverrideChange(mergeDirectIonTargets(watermancerIonTargets, ratioTargets))}
                  />
                </Suspense>
              </DeferredPanelBoundary>
            </main>
          </div>
        </div>
      </div>
    );
  }

  if (appTab === 'concentrates') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
        <div className="app-page-stack flex w-full max-w-5xl flex-col">
          {appHeader}
          <ConcentrateGoalCards
            selectedGoal={concentrateWorkspaceState.selectedGoal}
            onSelectGoal={goal => updateConcentrateWorkspaceState(previous => ({ ...previous, selectedGoal: goal }))}
          />
          <DeferredPanelBoundary label="Concentrates">
          <Suspense fallback={<DeferredPanelFallback label="Concentrates" />}>
          {concentrateWorkspaceState.selectedGoal === 'apax' ? (
            <ApaxLabConcentrateTab
              recipeId={concentrateWorkspaceState.apaxLab.recipeId}
              bottleVolumeMl={concentrateWorkspaceState.apaxLab.bottleVolumeMl}
              customBottleVolumeMl={concentrateWorkspaceState.apaxLab.customBottleVolumeMl}
              dropperStyle={concentrateWorkspaceState.apaxLab.dropperStyle}
              silicaMgPerDrop={concentrateWorkspaceState.apaxLab.silicaMgPerDrop}
              fallbackStraightDropsPerMl={brewerDropsPerMl}
              onStateChange={updateApaxConcentrate}
              initialMixer={concentrateWorkspaceState.apaxMixer}
              onMixerChange={updateApaxMixer}
            />
          ) : (
            <MassConcentrateWorkspace
              key={`${concentrateWorkspaceState.selectedGoal}:${concentrateWorkspaceState.diyMode}:${concentrateWorkspaceState.diyRecipe.selectedRecipeId ?? 'blank'}:${JSON.stringify(concentrateRecipeHandoff)}`}
              workspaceMode={concentrateWorkspaceState.selectedGoal === 'diy' && concentrateWorkspaceState.diyMode === 'recipe' ? 'recipe' : 'diy'}
              workflow={concentrateWorkspaceState.selectedGoal === 'lotus'
                ? 'lotus'
                : concentrateWorkspaceState.selectedGoal === 'diy'
                  ? concentrateWorkspaceState.diyMode
                  : 'stock-builder'}
              diyMode={concentrateWorkspaceState.diyMode}
              volumeUnit={volumeUnit}
              onToggleVolumeUnit={() => setVolumeUnit(unit => unit === 'liters' ? 'gallons' : 'liters')}
              recipeHandoff={concentrateWorkspaceState.selectedGoal === 'diy' && concentrateWorkspaceState.diyMode === 'recipe' ? concentrateRecipeHandoff : null}
              savedRecipes={concentrateRecipePickerOptions}
              selectedRecipeId={concentrateWorkspaceState.diyRecipe.selectedRecipeId}
              onSelectedRecipeIdChange={selectDiySavedRecipe}
              onDiyModeChange={changeDiyConcentrateMode}
              initialPlan={concentrateWorkspaceState.selectedGoal === 'lotus'
                ? concentrateWorkspaceState.lotusDrops
                : concentrateWorkspaceState.diyMode === 'recipe'
                  ? concentrateWorkspaceState.diyRecipe.plan
                  : concentrateWorkspaceState.diyStockBuilder}
              lotusBottleVolumeMl={concentrateWorkspaceState.lotusBottleVolumeMl}
              lotusCustomBottleVolumeMl={concentrateWorkspaceState.lotusCustomBottleVolumeMl}
              lotusScaleReadsTenth={concentrateWorkspaceState.lotusScaleReadsTenth}
              onLotusScaleReadsTenthChange={updateLotusScaleReadsTenth}
              onLotusBottleVolumeChange={updateLotusBottleVolume}
              initialLotusMixer={concentrateWorkspaceState.lotusMixer}
              onLotusMixerChange={updateLotusMixer}
              initialDiyRecipeMixer={concentrateWorkspaceState.diyRecipeMixer}
              onDiyRecipeMixerChange={updateDiyRecipeMixer}
              initialDiySingleSaltMixer={concentrateWorkspaceState.diySingleSaltMixer}
              onDiySingleSaltMixerChange={updateDiySingleSaltMixer}
              onWorkflowPlanChange={concentrateWorkspaceState.selectedGoal === 'lotus'
                ? saveLotusDropsPlan
                : concentrateWorkspaceState.diyMode === 'recipe'
                  ? saveRecipeConcentratePlan
                  : saveStockBuilderPlan}
              onClearRecipeHandoff={clearDiyRecipeSelection}
              onNavigateToCalculator={() => setAppTab('calculator')}
              dropsPerMl={brewerDropsPerMl}
              diySaltTargets={dosingSaltTargets}
              diySaltForms={concentrateDiySaltForms}
              diyFinalLiters={L > 0 ? L : 1}
              initialSnapshot={concentrateSnapshot}
              restoreSnapshot={pendingConcentrateRestore}
              onRestoreSnapshotConsumed={consumeConcentrateRestore}
              onSnapshotChange={setConcentrateSnapshot}
              onSaveSnapshot={() => {
                const name = window.prompt('Name this concentrate snapshot:')?.trim();
                if (name) handleSaveWaterPlan(name);
              }}
            />
          )}
          </Suspense>
          </DeferredPanelBoundary>
        </div>
        </div>
      </div>
    );
  }

  if (appTab === 'watermancer-guide') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-6xl flex-col">
            {appHeader}
            <main
              id="watermancer-guide-panel"
              role="tabpanel"
              aria-labelledby="watermancer-guide-tab-button"
              tabIndex={0}
              className="min-w-0"
            >
              <Suspense fallback={<div role="status" className="p-6 text-center text-sm text-cyan-100/80">Loading Watermancer Guide…</div>}>
                <WatermancerGuide
                  onOpenWatermancer={() => handleCalculatorModeChange('watermancer')}
                />
              </Suspense>
            </main>
          </div>
        </div>
      </div>
    );
  }

  if (appTab === 'guide') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-6xl flex-col">
            {appHeader}
            <main ref={guideExportRef} className="app-card overflow-hidden rounded-2xl border border-emerald-300/20 shadow-2xl shadow-emerald-950/20">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/10 bg-slate-950/35 px-4 py-3 sm:px-6">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/75">Guided tasting</div>
                  <h1 className="mt-1 text-lg font-semibold text-white">Robert Asami&apos;s 7-day water crash course</h1>
                </div>
                <button
                  type="button"
                  onClick={() => setAppTab('calculator')}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-200/45 hover:bg-emerald-300/10 hover:text-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-200/70"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Calculator
                </button>
              </div>
              <Suspense fallback={<div className="p-6 text-center text-sm text-emerald-100/80">Loading the guide…</div>}>
                <Week1Guide
                  onApplyRecipe={handleApplyWeek1Recipe}
                />
              </Suspense>
              <div className="border-t border-emerald-200/10 bg-slate-950/30 px-4 py-5 sm:px-6" data-guide-export-ignore>
                <button
                  type="button"
                  onClick={handleSaveGuideJpg}
                  disabled={guideJpgStatus === 'saving'}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200/60 bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-300 hover:shadow-emerald-400/35 focus:outline-none focus:ring-2 focus:ring-emerald-100/80 disabled:cursor-wait disabled:opacity-70"
                  aria-label="Save guide cards as JPG"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {guideJpgStatus === 'saving'
                    ? 'Saving guide…'
                    : guideJpgStatus === 'saved'
                      ? 'Guide saved as JPG'
                      : guideJpgStatus === 'error'
                        ? 'Try saving again'
                        : 'Save Guide as JPG'}
                </button>
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
      <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
      <div className={`app-page-stack flex w-full max-w-5xl flex-col ${
        showWatermancer && watermancerReadingsView === 'compact' && watermancerCompactFollowEnabled
          ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]'
          : ''
      }`}>
        {/* Header */}
        {appHeader}
         {sharedRecipeNotice && (
           <div
             className="mb-3 rounded-xl border border-cyan-300/30 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100 shadow-lg shadow-cyan-950/20"
             role="status"
           >
             {sharedRecipeNotice}
           </div>
         )}

        {/* Experience level */}
         <div className="app-panel app-panel--quiet app-card rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Calculator mode</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {showBrewer
                    ? <>Use salts to build a balanced recipe, with GH and KH contributors clearly separated.</>
                    : showAlchemist
                    ? <>Use <strong className="font-semibold text-white">mineral salts</strong> to craft your recipe. Pick, save, share, or import recipes. Make all in one, separate GH KH or separate salt concentrates.</>
                    : showWatermancer
                      ? 'A source-water and ion-balance workspace for refining the final mixture.'
                      : 'Choose how much detail to show for your water recipe.'}
                </div>
                {currentCalculatorTourMode && (
                  <button
                    ref={calculatorTourTriggerRef}
                    type="button"
                    onClick={() => setCalculatorTourMode(currentCalculatorTourMode)}
                    aria-haspopup="dialog"
                    aria-expanded={calculatorTourMode !== null}
                    aria-label={`Open ${getCalculatorTourLabel(currentCalculatorTourMode)} tour`}
                    title={`Learn the ${getCalculatorTourLabel(currentCalculatorTourMode)} workflow`}
                    data-testid="calculator-guided-tour-trigger"
                    className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-400/[0.07] px-3 py-1 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
                  >
                    <CircleHelp className="h-4 w-4" aria-hidden="true" />
                    {getCalculatorTourLabel(currentCalculatorTourMode)} tour
                  </button>
                )}
              </div>
            </div>
            {renderCalculatorModeTabs(calculatorMode)}
          </div>
        </div>

          {showWatermancer && (
            <div className="order-1 scroll-mt-4 outline-none" data-testid="watermancer-ion-targets" data-watermancer-stage="target" tabIndex={-1}>
             {SHOW_WATERMANCER_RATIO_CONTROLS && <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-400/25 bg-indigo-950/20 px-3 py-2.5">
               <div>
                 <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-200">Matching mode</div>
                 <p className="mt-1 text-[11px] text-slate-400">
                   {watermancerMatchingMode === 'ratios'
                     ? 'Reach the selected ion floors while balancing the desired relationships.'
                     : 'Match each selected ion target directly.'}
                 </p>
               </div>
               <div className="flex items-center gap-1 rounded-lg border border-indigo-300/20 bg-slate-950/30 p-1" role="group" aria-label="Watermancer matching mode">
                 {([
                   ['target-values', 'Target values'],
                   ['ratios', 'Ratios'],
                 ] as const).map(([mode, label]) => (
                   <button
                     key={mode}
                     type="button"
                     onClick={() => handleWatermancerMatchingModeChange(mode)}
                     disabled={mode === 'ratios' && !watermancerRatioModeAvailable}
                     aria-pressed={watermancerMatchingMode === mode}
                     title={mode === 'ratios' && !watermancerRatioModeAvailable
                       ? 'Ratios need complete, non-negative ion targets'
                       : undefined}
                     className={`rounded-md px-2.5 py-1.5 text-[10px] font-semibold transition ${
                       watermancerMatchingMode === mode
                         ? 'bg-indigo-400/20 text-indigo-100 shadow-sm'
                         : 'text-slate-500 hover:bg-indigo-500/10 hover:text-indigo-200'
                     } disabled:cursor-not-allowed disabled:opacity-40`}
                   >
                     {label}
                   </button>
                 ))}
                </div>
              </div>}
            <WatermancerIonProfileCard
              ions={ionProfileIons}
              supplementalIons={watermancerSupplementalIonTotals}
              finalReadingsAvailable={watermancerCurrentStatus !== 'blocked'}
              silicaTargetEnabled={watermancerSilicaTargetEnabled}
              silicaTargetPpmInput={watermancerSilicaTargetPpmInput}
              onSilicaTargetPpmInputChange={handleWatermancerSilicaTargetChange}
              targetIons={watermancerIonTargets}
               effectiveTargetIons={watermancerEffectiveIonTargets}
               strengthPercent={watermancerStrengthPercent}
              onStrengthPercentChange={value => setWatermancerStrengthPercent(
                normalizeWatermancerStrengthPercent(value),
              )}
              profiles={profiles}
              activeProfileId={activeProfileId}
              wmProfiles={wmProfiles}
               currentFinalIons={watermancerCurrentFinalIons}
              allRecipes={allRecipes}
               savedRecipes={savedRecipes}
              externalRecipes={ROBERT_ASAMI_RECIPES}
               wateringHoleWaterRecipes={WATERING_HOLE_WATER_RECIPES}
              lotusRecipes={LOTUS_RECIPES}
              referenceWaters={EMPIRICAL_WATERS}
               comparisonProfiles={watermancerComparisonProfiles}
               profileSortMode={profileSortMode}
               savedProfileValues={savedProfileValues}
               onProfileSortModeChange={handleProfileSortModeChange}
              watermancerTargetSource={watermancerTargetSource}
              onTargetSourceChange={handleWatermancerTargetSourceChange}
              onTargetOverrideChange={handleWatermancerTargetOverrideChange}
              onSaveWmProfile={handleSaveWmProfile}
              onDeleteWmProfile={handleDeleteWmProfile}
               onDeleteRecipe={handleDeleteRecipe}
                onRenameRecipe={handleRenameSavedRecipe}
               hasSaltRecipeTargets={hasSaltRecipeTargets}
               onSendRecipeToConcentrate={handleSendRecipeToConcentrate}
               onShareRecipe={handleShareWatermancerPlan}
               shareStatus={watermancerShareStatus}
               onImportRecipeFile={handleImportFile}
               onReset={() => setShowResetConfirm(true)}
                onOpenIonRatios={handleOpenIonRatios}
            />
          </div>
         )}
         {/* Mineral Table */}
            {showRecipeMode && <div
              data-testid={showBrewer ? 'brewer-mineral-recipe' : 'alchemist-mineral-recipe'}
              className="app-card app-panel-surface order-2 bg-slate-800/70 backdrop-blur rounded-2xl shadow-2xl shadow-emerald-950/20 border border-emerald-400/25 overflow-hidden"
            >
            <div className="app-section-header flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 border-b border-slate-700/40 bg-gradient-to-r from-sky-500/10 via-transparent to-indigo-500/10 text-slate-300">
            <div className="flex items-center gap-2">
                <GiSaltShaker className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-100">
                   {showRecipeMode ? 'Mineral Recipe' : 'Target Mineral Profile'}
                </h2>
               <span className="text-xs text-sky-200/70 font-normal normal-case">
                 — {displayedRecipeName}
              </span>
              {concentrateOn && (() => {
                const pill = splitMode ? splitFeasibility : concFeasibility;
                return (
                  <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    pill.level === 'green'
                      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                      : pill.level === 'amber'
                      ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
                      : 'text-rose-300 border-rose-500/40 bg-rose-500/10'
                  }`}>
                    {pill.label}
                  </span>
                );
              })()}
            </div>
               <div className="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-2">
              {selectedSourceRecipe?.sourceUrl && (
                <a
                  href={selectedSourceRecipe.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open source page for ${selectedSourceRecipe.name}`}
                  title={`Open source page for ${selectedSourceRecipe.name}`}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-indigo-300/45 bg-indigo-500/15 px-2 text-[10px] font-semibold leading-none text-indigo-100 transition hover:border-indigo-200/80 hover:bg-indigo-500/30 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300/60"
                >
                  <span>Source</span>
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border border-indigo-200/55 text-[10px] font-bold" aria-hidden="true">?</span>
                </a>
              )}
              <MineralRecipePicker
                value={mineralRecipeSelectorValue}
                groups={mineralRecipePickerGroups}
                onChange={handleMineralRecipeChange}
                sortMode={profileSortMode}
                sortableValues={savedProfileValues}
                onSortModeChange={handleProfileSortModeChange}
              />
              {activeRecipeId === 'custom' && (
                <button
                  onClick={handleSaveRecipe}
                   className="flex items-center gap-1.5 text-xs text-violet-200 hover:text-violet-100 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-400/25 hover:border-violet-300/45 rounded-lg px-2.5 py-1.5 transition"
                  title="Save the current salts as a named recipe on this device"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Save</span>
                </button>
              )}
              {isSavedRecipeActive && (
                <button
                  onClick={() => handleDeleteRecipe()}
                   className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-100 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 hover:border-rose-300/45 rounded-lg px-2.5 py-1.5 transition"
                  title="Delete this saved recipe"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={handleExportRecipe}
                 className="flex items-center gap-1.5 text-xs text-emerald-200 hover:text-emerald-100 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/25 hover:border-emerald-300/45 rounded-lg px-2.5 py-1.5 transition"
                 title="Download the current profile"
              >
                 <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>
              {showRecipeMode && hasSaltRecipeTargets && (
                <button
                  type="button"
                  onClick={handleSendRecipeToConcentrate}
                  className="flex items-center gap-1.5 rounded-lg border border-fuchsia-400/25 bg-fuchsia-500/10 px-2.5 py-1.5 text-xs text-fuchsia-200 transition hover:border-fuchsia-300/45 hover:bg-fuchsia-500/20 hover:text-fuchsia-100"
                  title="Open this recipe in the Concentrate workspace"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Make Concentrate</span>
                </button>
              )}
              <button
                onClick={() => importInputRef.current?.click()}
                 className="flex items-center gap-1.5 text-xs text-sky-200 hover:text-sky-100 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 hover:border-sky-300/45 rounded-lg px-2.5 py-1.5 transition"
                title="Import water profile"
              >
                 <Import className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Import</span>
              </button>
              <button
                onClick={() => setShowResetConfirm(true)}
                 className="flex items-center gap-1.5 text-xs text-amber-200 hover:text-amber-100 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/25 hover:border-amber-300/45 rounded-lg px-2.5 py-1.5 transition"
                title="Reset all inputs to defaults"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                 accept=".WATER,.water,.WATER.png,.water.png,.webp,.jpg,.jpeg,.json,.png,image/png,image/webp,image/jpeg,application/json"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
             <div className="mineral-recipe-table">
             <div className="mineral-recipe-table__intro flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-[11px] leading-relaxed sm:px-6">
               <span>Enter mineral targets in PPM or milligrams; Direct dose shows the amount to add for the selected final batch volume.</span>
               <button
                 type="button"
                 onClick={() => setShowAdvancedHydrationForms(value => !value)}
                 aria-expanded={showAdvancedHydrationForms}
                 className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-600/60 bg-slate-950/30 px-2 py-1 text-[10px] font-semibold text-slate-400 transition hover:border-emerald-300/40 hover:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-300/60"
               >
                 <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAdvancedHydrationForms ? 'rotate-180' : ''}`} aria-hidden="true" />
                 Advanced: hydration forms
               </button>
            </div>
         <>
           <div className="mineral-recipe-table__header hidden sm:grid grid-cols-[1.7fr_1fr_1fr] gap-3 px-6 py-3 text-[10px] font-semibold uppercase tracking-wider">
             <span className="font-bold text-white">Salt</span>
             <span className="font-bold text-white">
                {publishedTargetLabel === 'Mineral target (ppm)' ? (
                  <span title="Mineral contribution in mg/L; for water, ppm is approximately mg/L.">
                    Mineral target (ppm)
                 </span>
               ) : publishedTargetLabel}
            </span>
           <span className="font-bold text-white">{showRecipeMode ? 'Direct dose (mg)' : 'Dose'}</span>
          </div>
            {saltTableEntries.map(entry => {
              if (entry.kind === 'group') {
                const colorClasses = entry.id === 'gh'
                  ? 'border-indigo-400/20 bg-indigo-500/[0.08] text-indigo-200'
                  : entry.id === 'kh'
                    ? 'border-amber-400/20 bg-amber-500/[0.08] text-amber-200'
                    : 'border-slate-700/50 bg-slate-900/35 text-slate-300';
                return (
                  <div
                    key={`brewer-salt-group-${entry.id}`}
                    data-testid={`brewer-salt-group-${entry.id}`}
                    className={`border-y px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] sm:px-6 ${colorClasses}`}
                  >
                    {entry.label}
                  </div>
                );
              }
              const { salt, index: i, groupId, contributesToKh } = entry;
             const isMemeSalt = MEME_SALT_IDS.has(salt.id);
             if (isMemeSalt && !showMemeSalts) return null;
            const row = safeRows[i];
            const form = salt.hydrationForms[row.formIdx];
            const target = dosingSaltTargets[salt.id] ?? 0;
            const recipeTarget = saltTargets[salt.id] ?? 0;
            const publishedTargetEntry = publishedTargetRecipe?.salts[salt.id];
            const displayedRecipeTarget = publishedTargetEntry?.sourceTarget ?? recipeTarget;
            const displayedRecipeTargetValue = Number(displayedRecipeTarget);
             const coveredByMineralWater = showAlchemist
               && hasMineralWater
               && displayedRecipeTargetValue > 0
               && target <= 0.000001;
             const coverageMessage = salt.id === 'nahco3' || salt.id === 'khco3'
               ? 'Bicarbonates are covered by the mineral water'
               : `${ION_MAP[salt.ions[0]?.ionId]?.name ?? 'The cation'} is covered by the mineral water`;
             const targetInputValue = Object.prototype.hasOwnProperty.call(targetInputDrafts, salt.id)
               ? targetInputDrafts[salt.id]
               : (displayedRecipeTargetValue > 0 ? String(displayedRecipeTarget) : '');
            const updateTargetValue = (value: string) => {
               setTargetInputDrafts(current => ({ ...current, [salt.id]: value }));
              if (
                value.trim() === ''
                || !publishedTargetEntry?.sourceTarget
                || !activeRecipe?.salts[salt.id]?.target
              ) {
                updateRow(i, { target: value });
                return;
              }
              const sourceValue = Number(value);
              const sourceBase = Number(publishedTargetEntry.sourceTarget);
              const internalBase = Number(activeRecipe.salts[salt.id].target);
              const internalValue = sourceBase > 0
                ? sourceValue * internalBase / sourceBase
                : sourceValue;
              updateRow(i, { target: Number.isFinite(internalValue) ? String(internalValue) : '' });
            };
            const mg = L > 0 && target > 0
              ? computeSaltMg(target, L, form.molarMass, salt.anhydrousMass)
              : 0;
             const recipeMass = L > 0 && target > 0
               ? computeSaltMg(target, L, form.molarMass, salt.anhydrousMass)
              : 0;
            const concMg = concentrateOn && target > 0 && concentrateStrength > 0
              ? computeRecipeStockSaltMassMg(target, concentrateStrength, form.molarMass, salt.anhydrousMass)
              : 0;
            const displayMass = concentrateOn ? concMg : mg;
            const massLabel = concentrateOn && displayMass >= 1000
              ? `${(displayMass / 1000).toFixed(2)} g`
              : `${displayMass.toFixed(2)} mg`;
            const directDoseValue = recipeMass > 0 ? recipeMass.toFixed(2) : '';
             const directDoseInputValue = Object.prototype.hasOwnProperty.call(directDoseInputDrafts, salt.id)
               ? directDoseInputDrafts[salt.id]
               : directDoseValue;
             const updateDirectDose = (
               value: string,
               selectionStart: number | null,
               selectionEnd: number | null,
             ) => {
               setDirectDoseInputDrafts(current => ({ ...current, [salt.id]: value }));
              if (value.trim() === '') {
                updateRow(i, { target: '' });
                return;
              }
              const massMg = Number(value);
              const targetPpm = computeSaltTargetPpm(
                massMg,
                L,
                form.molarMass,
                salt.anhydrousMass,
              );
              updateRow(i, { target: Number.isFinite(targetPpm) ? String(targetPpm) : '' });
               if (selectionStart !== null && selectionEnd !== null) {
                 window.requestAnimationFrame(() => {
                   const input = directDoseInputRefs.current[salt.id];
                   if (!input || input.value !== value) return;
                   input.setSelectionRange(selectionStart, selectionEnd);
                 });
               }
            };
             return (
               <div
                 key={`${salt.id}-${isMemeSalt ? memeSaltFlashNonce : 0}`}
                  data-testid={showBrewer ? `brewer-salt-row-${groupId}-${salt.id}` : undefined}
                  className={`mineral-recipe-table__row grid grid-cols-2 sm:grid-cols-[1.7fr_1fr_1fr] gap-x-3 gap-y-2 px-4 sm:px-6 py-3 sm:py-3 sm:items-center border-b last:border-b-0 hover:bg-slate-700/20 transition-colors ${
                    i % 2 === 0 ? 'mineral-recipe-table__row--stripe' : ''
                  } ${
                   isMemeSalt && memeSaltFlashNonce > 0 ? 'meme-salt-row-flash' : ''
                  } ${
                    showBrewer && groupId === 'gh'
                      ? 'bg-indigo-500/10 border-l-2 border-indigo-400/50'
                      : showBrewer && groupId === 'kh'
                        ? 'bg-amber-500/10 border-l-2 border-amber-400/50'
                        : ''
                 }`}
               >
                 <div className="mineral-recipe-table__salt-cell col-span-2 sm:col-span-1 flex min-w-0 flex-col items-center gap-1 text-center">
                    <span className="text-sm font-semibold text-slate-100">
                     {salt.name}
                   </span>
                   <SaltIonBadges salt={salt} className="text-xs" />
                    {showBrewer && groupId === 'gh' && contributesToKh && (
                      <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-200">
                        Also KH
                      </span>
                    )}
                   {showAdvancedHydrationForms ? (
                     <label className="mt-1 flex max-w-full flex-col gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                       Hydration form
                       <select
                         id={`salt-form-${salt.id}`}
                         aria-label={`${salt.name} hydration form`}
                         value={row.formIdx}
                         onChange={e => updateRow(i, { formIdx: parseInt(e.target.value) })}
                         className="max-w-full rounded-lg border border-emerald-400/30 bg-slate-900/60 px-2.5 py-1.5 text-xs normal-case tracking-normal text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-400 transition"
                       >
                         {salt.hydrationForms.map((f, fi) => (
                           <option key={fi} value={fi}>{f.label}</option>
                         ))}
                       </select>
                     </label>
                   ) : (
                     <span className="max-w-full truncate text-[10px] text-slate-500" title="Selected hydration form">
                       {form.label}
                     </span>
                   )}
                </div>
                 <div className="mineral-recipe-table__target-cell">
                   <label htmlFor={`salt-target-${salt.id}`} className="sm:hidden block text-[10px] uppercase tracking-wider text-slate-500 mb-1">{publishedTargetLabel}</label>
                    <div className="relative">
                      <StableNumberInput
                       id={`salt-target-${salt.id}`}
                       inputMode="decimal"
                       min="0"
                       aria-label={`${salt.name} target ppm`}
                        value={targetInputValue}
                        onFocus={() => setTargetInputDrafts(current => ({
                          ...current,
                          [salt.id]: targetInputValue,
                        }))}
                        onBlur={() => setTargetInputDrafts(current => {
                          const next = { ...current };
                          delete next[salt.id];
                          return next;
                        })}
                       onChange={e => updateTargetValue(e.target.value)}
                       onKeyDown={e => {
                         if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') e.preventDefault();
                       }}
                         placeholder={target.toFixed(4)}
                         className="mineral-recipe-table__input mineral-recipe-table__input--target w-full bg-slate-900/60 border rounded-lg px-3 py-2 pr-12 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
                     />
                      <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-500">ppm</span>
                      {coveredByMineralWater && (
                        <span className="mt-1 block text-[10px] font-semibold text-emerald-400">
                          {coverageMessage}
                        </span>
                      )}
                    </div>
                </div>
                 <div className="mineral-recipe-table__dose-cell col-span-2 sm:col-span-1 flex items-center justify-center gap-2">
                   <span className="sm:hidden text-[10px] uppercase tracking-wider text-slate-500">
                     {showRecipeMode ? 'Direct dose (mg)' : 'Dose'}
                   </span>
                  {showRecipeMode ? (
                      <div className="mineral-recipe-table__dose-entry relative flex items-center justify-center gap-2">
                       <StableNumberInput
                         ref={input => { directDoseInputRefs.current[salt.id] = input; }}
                         inputMode="decimal"
                        min="0"
                        step="0.01"
                        aria-label={`${salt.name} direct dose in milligrams`}
                         value={directDoseInputValue}
                         onFocus={() => setDirectDoseInputDrafts(current => ({
                           ...current,
                           [salt.id]: directDoseInputValue,
                         }))}
                         onBlur={() => setDirectDoseInputDrafts(current => {
                           const next = { ...current };
                           delete next[salt.id];
                           return next;
                         })}
                         onChange={e => updateDirectDose(
                           e.target.value,
                           e.target.selectionStart,
                           e.target.selectionEnd,
                         )}
                        onKeyDown={e => {
                           if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') e.preventDefault();
                        }}
                          placeholder={recipeMass.toFixed(2)}
                          title={formatMilligramsAsGrams(directDoseInputValue.trim() ? Number(directDoseInputValue) : Number.NaN)}
                          className="mineral-recipe-table__input mineral-recipe-table__input--dose min-w-0 w-full bg-slate-900/60 border rounded-lg px-3 py-2 pr-12 text-sm font-mono text-emerald-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-400 transition"
                      />
                        <span
                          aria-hidden="true"
                          title={formatMilligramsAsGrams(directDoseInputValue.trim() ? Number(directDoseInputValue) : Number.NaN)}
                          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-500"
                        >
                          mg
                        </span>
                    </div>
                  ) : (
                     <span className="text-sm font-mono text-emerald-300">
                       <MilligramTooltipText text={displayMass > 0 ? massLabel : '—'} />
                     </span>
                  )}
                </div>
                </div>
            );
           })}
            </>
              {showAlchemist && (
                <div data-testid="alchemist-ion-watch">
                  <IonWatchDisclosure
                    ions={saltOnlyIons}
                    activeProfile={activeProfile}
                  />
                </div>
             )}
             <div className="flex items-center justify-start">
               <MemeSaltToggle
                 showMemeSalts={showMemeSalts}
                 onToggle={() => {
                   if (!showMemeSalts) setMemeSaltFlashNonce(value => value + 1);
                   setShowMemeSalts(value => !value);
                 }}
               />
              </div>
             </div>
            </div>}
         {/* Water amount + Concentrate */}
              {(showRecipeMode || showWatermancer) && <div
                data-testid={showBrewer ? 'brewer-batch-volume' : showAlchemist ? 'alchemist-batch-volume' : showWatermancer ? 'watermancer-batch-volume' : undefined}
                data-watermancer-stage={showWatermancer ? 'waters' : undefined}
                tabIndex={showWatermancer ? -1 : undefined}
                className={`app-card app-panel-surface ${showRecipeMode ? 'order-1' : 'order-2'} relative scroll-mt-4 overflow-hidden rounded-2xl border outline-none ${showRecipeMode ? 'border-emerald-400/25 shadow-emerald-950/15' : 'border-indigo-400/25 shadow-indigo-950/15'} bg-slate-800/75 shadow-xl backdrop-blur`}
              >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/[0.08] via-sky-500/[0.025] to-blue-500/[0.08]" />
           <div className="relative z-10">
           <SharedSectionHeader
             icon={<Droplet className="w-4 h-4 text-cyan-300 drop-shadow-[0_0_6px_rgba(103,232,249,0.6)]" />}
                title={showRecipeMode ? '1. Batch volume' : '2. Add waters — Batch volume'}
             after={
               <div className="flex items-center gap-2">
                  {showWatermancer ? (
                    <button
                      type="button"
                      onClick={handleSendRecipeToConcentrate}
                      disabled={!Object.values(activeWatermancerSaltTargets).some(target => Number.isFinite(target) && target > 0)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 transition hover:border-fuchsia-300/60 hover:bg-fuchsia-500/20 hover:text-fuchsia-100 disabled:cursor-not-allowed disabled:border-slate-700/60 disabled:bg-slate-900/30 disabled:text-slate-600"
                      aria-label="Make concentrate from Watermancer salts"
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      Make concentrate
                    </button>
                  ) : undefined}
               </div>
            }
          />
               <div className="app-card-body relative space-y-4 bg-transparent">
             <div className="flex flex-wrap items-center gap-3">
               <label className="flex flex-col gap-0.5 text-sm font-semibold text-cyan-100">
                 <span>Final batch volume</span>
                 <span className="text-[10px] font-normal uppercase tracking-[0.16em] text-cyan-200/45">Recipe output</span>
               </label>
      <div className="flex h-11 items-center gap-1.5 rounded-xl border border-cyan-300/35 bg-gradient-to-r from-cyan-950/70 to-slate-950/70 px-1.5 shadow-inner shadow-cyan-950/30 transition focus-within:border-cyan-200/80 focus-within:ring-2 focus-within:ring-cyan-400/30">
                  <Droplet className="ml-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                 <VolumeInput
                   liters={L}
                   unit={volumeUnit}
                    showStepper
                   onChangeLiters={value => {
                     if (showWatermancer) enterWatermancerManualMode();
                     setLiters(value);
                   }}
                   onUnitChangeLiters={setLiters}
                   placeholder={volumeUnitLabel(volumeUnit)}
                   ariaLabel={`Final batch volume in ${volumeUnitLabel(volumeUnit)}`}
                    className="w-full border-0 bg-transparent px-0 py-2 text-center text-base font-semibold tabular-nums text-slate-100 placeholder:text-cyan-100/30 focus:outline-none focus:ring-0"
                 />
                  <span className="w-5 text-center text-xs font-semibold uppercase tracking-wider text-cyan-200/65">
                   {volumeUnitShortLabel(volumeUnit)}
                 </span>
               </div>
               <VolumeUnitToggle
                 unit={volumeUnit}
                 onToggle={() => setVolumeUnit(unit => unit === 'liters' ? 'gallons' : 'liters')}
                 className="h-11 min-w-[76px] justify-center rounded-xl border-cyan-300/35 bg-cyan-400/10 px-3 text-[11px] uppercase tracking-wider shadow-sm shadow-cyan-950/30"
               />
            </div>

              {showRecipeMode && concentrateOn && !splitMode && (
               <div className="space-y-3 border border-teal-500/30 bg-teal-500/5 rounded-xl px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-300">Stock strength:</label>
                      <select
                        value={STRENGTH_OPTIONS.includes(concentrateStrength) ? String(concentrateStrength) : 'custom'}
                        onChange={e => {
                          setConcentrateStrength(e.target.value === 'custom' ? 0 : Number(e.target.value));
                        }}
                        className="bg-teal-950/20 border border-teal-400/30 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/60 focus:border-teal-300 transition"
                      >
                        {STRENGTH_OPTIONS.map(v => <option key={v} value={v}>×{v}</option>)}
                        <option value="custom">Custom</option>
                      </select>
                      {!STRENGTH_OPTIONS.includes(concentrateStrength) && (
                        <StableNumberInput
                          inputMode="numeric"
                          min={2}
                          value={concentrateStrength || ''}
                          onChange={e => setConcentrateStrength(Number(e.target.value) || 0)}
                          placeholder="×"
                          className="w-20 bg-teal-950/20 border border-teal-400/30 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/60 focus:border-teal-300 transition"
                          aria-label="Custom stock strength multiplier"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-300">Stock volume:</label>
                      <StableNumberInput
                        inputMode="decimal"
                        value={concentrateMl}
                        onChange={e => setConcentrateMl(e.target.value)}
                        placeholder="500"
                        className="w-24 bg-teal-950/20 border border-teal-400/30 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/60 focus:border-teal-300 transition"
                      />
                      <span className="text-xs text-slate-400">mL</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!Object.values(concSaltTargets).some(target => Number.isFinite(target) && target > 0)}
                    onClick={() => setConcentrateStrength(findStrongestSafeConcentrateStrength(
                      concSaltTargets,
                      undefined,
                      {},
                      { stockVolumeMl: num(concentrateMl) },
                    ))}
                    className="ml-auto rounded-lg border border-amber-300/35 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:border-amber-200/60 hover:bg-amber-400/20 disabled:cursor-not-allowed disabled:border-slate-700/60 disabled:bg-slate-900/30 disabled:text-slate-600"
                  >
                    Max safe strength
                  </button>
                </div>

                {concentrateStrength > 0 && concL > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-sky-200 bg-sky-500/10 rounded-lg px-3 py-2 border border-sky-500/20">
                    <span>Add <strong>{concDoseMlPerLiter.toFixed(1)} mL</strong> of stock per liter of brew water</span>
                    {L > 0 && (
                      <span className="text-sky-300">· <strong>{concDoseMlPerBatch.toFixed(1)} mL</strong> per batch</span>
                    )}
                    <span className="text-slate-400">· Weigh the amounts shown in the salts table</span>
                  </div>
                )}

                {/* Warnings — ERROR and WARNING level get bold banners */}
                {concWarnings.length > 0 && (
                  <div className="space-y-2">
                    {/* Count badge */}
                    {(() => {
                      const errCount = concWarnings.filter(w => w.severity === 'error').length;
                      const warnCount = concWarnings.filter(w => w.severity === 'warning').length;
                      if (errCount === 0 && warnCount === 0) return null;
                      const label = errCount > 0
                        ? `${errCount} precipitation risk${errCount > 1 ? 's' : ''} — do not mix this concentrate as-is`
                        : `${warnCount} concern${warnCount > 1 ? 's' : ''} to review`;
                      return (
                        <div className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold border ${
                          errCount > 0
                            ? 'text-rose-100 bg-rose-600/25 border-rose-500/60 shadow-[0_0_12px_-2px_rgba(244,63,94,0.3)]'
                            : 'text-amber-100 bg-amber-600/20 border-amber-500/50'
                        }`}>
                          <AlertTriangle className={`w-5 h-5 shrink-0 ${
                            errCount > 0 ? 'text-rose-300' : 'text-amber-300'
                          }`} />
                          <span>{label}</span>
                        </div>
                      );
                    })()}
                    {concWarnings.map((w, wi) => (
                      <div
                        key={wi}
                        className={`flex items-start gap-3 rounded-lg ${
                          w.severity === 'error'
                            ? 'bg-rose-950/60 border border-rose-600/50 text-rose-200 px-4 py-3 shadow-[0_0_10px_-1px_rgba(244,63,94,0.15)]'
                            : w.severity === 'warning'
                            ? 'bg-amber-950/40 border border-amber-600/40 text-amber-200 px-3.5 py-2.5'
                            : 'bg-slate-800/60 border border-slate-600/40 text-slate-300 px-3.5 py-2.5'
                        }`}
                      >
                        <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${
                          w.severity === 'error' ? 'text-rose-400' : w.severity === 'warning' ? 'text-amber-400' : 'text-slate-400'
                        }`} />
                        <div className="space-y-0.5">
                          <span className="text-xs"><MilligramTooltipText text={w.message} /></span>
                          {w.severity === 'error' && w.maxSafeStrength && (
                            <div className="text-[11px] text-rose-300/70 mt-1 font-medium">
                              Try ×{w.maxSafeStrength} or lower, or keep the conflicting salts in separate stocks.
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                 {concFeasibility.level !== 'green' && (
                   <button
                     type="button"
                     onClick={handleSendRecipeToConcentrate}
                     className="flex items-center gap-2 text-xs font-semibold text-fuchsia-200 hover:text-white bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-400/35 hover:border-fuchsia-300/60 rounded-lg px-3 py-2 transition w-full justify-center"
                   >
                     <FlaskConical className="w-3.5 h-3.5" />
                     Open Concentrate workspace
                   </button>
                 )}

                 {/* Split into stocks button */}
                {concFeasibility.level !== 'green' && (
                  <button
                     type="button"
                    onClick={() => setSplitMode(true)}
                    className="flex items-center gap-2 text-xs font-medium text-sky-300 hover:text-sky-100 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 hover:border-sky-400/50 rounded-lg px-3 py-2 transition w-full justify-center"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Split into stocks
                  </button>
                )}
              </div>
            )}

            {/* ── Split stocks panels ── */}
             {showRecipeMode && concentrateOn && splitMode && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Split stocks mode
                  </span>
                  <button
                    onClick={() => setSplitMode(false)}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition"
                  >
                    <X className="w-3.5 h-3.5" /> Exit split
                  </button>
                </div>
                {stockGroups.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Add salts to the recipe to see stocks.</p>
                ) : (
                  stockGroups.map(group => (
                    <SplitStockCard
                      key={group.id}
                      group={group}
                      saltTargets={concSaltTargets}
                      rows={rows}
                      strength={splitStrengths[group.id] ?? 100}
                      volumeMl={splitMls[group.id] ?? '500'}
                      batchL={L}
                      warnings={splitGroupWarnings[group.id] ?? []}
                      onStrengthChange={v => setSplitStrengths(prev => ({ ...prev, [group.id]: v }))}
                      onVolumeChange={v => setSplitMls(prev => ({ ...prev, [group.id]: v }))}
                    />
                  ))
                )}
              </div>
            )}
          </div>
           </div>
           </div>}

        {/* GH / KH Summary */}
        {showRecipeMode && (
          <div
            data-testid={showBrewer ? 'brewer-salt-summary' : 'alchemist-salt-summary'}
            className="app-card app-panel-surface order-4 overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-800/70 shadow-xl backdrop-blur"
          >
            <SaltUnitsExplainer
              recipe={noRecipeSelected ? null : {
                name: displayedRecipeName,
                salts: saltUnitsRecipeOrder.map(salt => {
                  const index = SALTS.findIndex(item => item.id === salt.id);
                  return {
                    saltId: salt.id,
                    targetPpm: saltTargets[salt.id] ?? 0,
                    formIdx: safeRows[index]?.formIdx ?? salt.defaultFormIdx ?? 0,
                  };
                }),
              }}
            >
              {({ trigger, panel }) => (
                <>
                  <SharedSectionHeader
                    icon={<HardnessBalanceScale gh={baseSaltGh} kh={baseSaltKh} />}
                    title={showBrewer ? 'Salt Recipe Summary (as CaCO₃)' : 'Base Salt Recipe Summary (as CaCO₃)'}
                    after={trigger}
                  />
                  <div className="app-card-body grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {panel}
                    <SharedSimpleMetricCard label="General Hardness (GH)" value={baseSaltGh} unit="ppm CaCO₃" tone="hardness" />
                    <SharedSimpleMetricCard label="Carbonate Hardness (KH)" value={baseSaltKh} unit="ppm CaCO₃" tone="buffer" />
                    <SharedSimpleMetricCard label="Total Dissolved Solids (TDS)" value={tdsSalt} unit="mg/L" tone="tds" />
                    <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-700/60 bg-slate-900/40 px-4 py-3 sm:col-span-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">GH : KH Ratio</span>
                      <span className="h-4 w-px bg-slate-700" />
                      {baseSaltKh > 0 && baseSaltGh >= 0 && Number.isFinite(baseSaltGh / baseSaltKh) ? (
                        <span className="text-lg font-semibold tabular-nums text-sky-300">
                          {(baseSaltGh / baseSaltKh).toFixed(1)}<span className="mx-1 text-sm font-normal text-slate-400">:</span>1
                        </span>
                      ) : (
                        <span className="text-lg font-semibold text-slate-500">—</span>
                      )}
                    </div>
                  </div>
                </>
              )}
            </SaltUnitsExplainer>
          </div>
        )}

        {/* Mineral Water Base */}
          {(showAlchemist || showWatermancer) && <div
            data-testid={showAlchemist ? 'alchemist-mineral-water-base' : showWatermancer ? 'watermancer-water-sources' : undefined}
            data-watermancer-stage={showWatermancer ? 'waters' : undefined}
            tabIndex={showWatermancer ? -1 : undefined}
            className={`app-card app-panel-surface scroll-mt-4 outline-none ${showAlchemist ? 'order-1 border border-emerald-400/25 bg-slate-800/70 shadow-xl shadow-emerald-950/15 rounded-2xl' : 'order-2 border-indigo-400/25 bg-slate-800/70 rounded-2xl shadow-xl'} overflow-hidden`}
          >
          <SharedSectionHeader
            icon={<MineralWaterBeaker active={hasMineralWater} />}
            title={showWatermancer ? '2. Add waters — Mineral water base' : 'Craft with mineral water as a base.'}
            onClick={showAlchemist ? () => setAlchemistMineralWaterOpen(open => !open) : undefined}
            expanded={showAlchemist ? alchemistMineralWaterOpen : undefined}
            ariaControls={showAlchemist ? 'alchemist-mineral-water-content' : undefined}
            after={<div className="flex items-center gap-2">
             {showWatermancer && (
               <button
                 onClick={() => {
                   setWaterComparisonOpen(open => !open);
                   if (!communityWatersLoaded && !communityLoading) void loadCommunityWaters();
                 }}
                 className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition ${
                   waterComparisonOpen
                     ? 'text-cyan-200 bg-cyan-500/15 border border-cyan-400/40'
                     : 'text-slate-400 bg-slate-700/40 hover:bg-cyan-500/10 hover:text-cyan-200 border border-slate-600/50'
                 }`}
                 title="Find the closest database water by ion profile"
               >
                 <Gauge className="w-3.5 h-3.5" />
              Compare water
               </button>
             )}
            </div>}
           />
           {(!showAlchemist || alchemistMineralWaterOpen) && (
            <div id="alchemist-mineral-water-content" className="app-card-body space-y-4">
             {showAlchemist && (
               <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-3">
                 <p className="text-xs font-semibold text-emerald-100">How mineral water works</p>
                 <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                   Add the amount of bottled or mineral water you want in the final batch. The rest of the batch is treated as 0-TDS RO or distilled water, and only the minerals supplied by this water are counted toward your targets.
                 </p>
               </div>
             )}
            {showWatermancer && waterComparisonOpen && (
               <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/10 p-3 sm:p-4 space-y-3">
                 <div className="flex flex-wrap items-center justify-between gap-2">
                   <div>
                     <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Closest database water</p>
                     <p className="mt-0.5 text-[11px] text-slate-500">Compare modeled ions without changing your current base.</p>
                   </div>
                   {communityLoading && <span className="text-[11px] text-slate-500">Loading catalog…</span>}
                 </div>

                 {waterComparisonSources.length === 0 ? (
                   <p className="rounded-lg border border-slate-700/50 bg-slate-900/30 px-3 py-2 text-xs text-slate-500 italic">
                     Add or save a water first, then compare its ion profile with the database.
                   </p>
                 ) : (
                   <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:items-start">
                     <label className="block">
                       <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Selected water</span>
                       <select
                         value={selectedWaterComparisonSource?.key ?? ''}
                         onChange={e => setSelectedWaterComparisonKey(e.target.value)}
                         className="w-full rounded-lg border border-slate-600/60 bg-slate-900/70 px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                       >
                         {waterComparisonSources.map(source => (
                           <option key={source.key} value={source.key}>{source.name}</option>
                         ))}
                       </select>
                       {selectedWaterComparisonSource && (
                         <p className="mt-1.5 text-[10px] text-slate-500">
                           {COMPARISON_ION_IDS.map(id => `${COMPARISON_ION_LABELS[id]} ${fmt(selectedWaterComparisonSource.ions[id] ?? 0)}`).join(' · ')}
                         </p>
                       )}
                     </label>

                     <div className="min-w-0 rounded-lg border border-slate-700/50 bg-slate-900/45 p-3">
                       {!communityLoading && !closestWaterMatch ? (
                         <p className="text-xs text-slate-500 italic">No database waters are available to compare yet.</p>
                       ) : closestWaterMatch ? (
                         <>
                           <div className="flex flex-wrap items-start justify-between gap-2">
                             <div className="min-w-0">
                               <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Closest match</p>
                               <p className="truncate text-sm font-medium text-slate-100">{closestWaterMatch.water.name || `Water #${closestWaterMatch.water.id}`}</p>
                             </div>
                             <button
                               onClick={() => {
                                 const vals: Partial<Record<IonId, string>> = {};
                                 for (const [id, value] of Object.entries(closestWaterMatch.ions)) {
                                   if (value > 0 && ACTIVE_ION_IDS.includes(id as IonId)) vals[id as IonId] = String(value);
                                 }
                                 addMineralWater({
                                   name: closestWaterMatch.water.name || `Water #${closestWaterMatch.water.id}`,
                                   ions: vals,
                                   metadata: closestWaterMatch.water.metadata ? metadataToStrings(closestWaterMatch.water.metadata) : undefined,
                                 });
                               }}
                               className="shrink-0 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 transition hover:bg-cyan-500/20"
                             >
                               Use this water
                             </button>
                           </div>
                           <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">Match minus selected · mg/L</p>
                           <div className="mt-1.5 flex flex-wrap gap-1.5">
                             {COMPARISON_ION_IDS.map(id => {
                               const deviation = (closestWaterMatch.ions[id] ?? 0) - (selectedWaterComparisonSource?.ions[id] ?? 0);
                               const color = deviation > 0.05
                                 ? 'text-amber-300 bg-amber-500/10 border-amber-500/20'
                                 : deviation < -0.05
                                   ? 'text-sky-300 bg-sky-500/10 border-sky-500/20'
                                   : 'text-slate-400 bg-slate-700/30 border-slate-600/40';
                               return (
                                 <span key={id} className={`rounded-md border px-1.5 py-1 text-[11px] tabular-nums ${color}`}>
                                   {formatIonDeviation(deviation)} mg {COMPARISON_ION_LABELS[id]}
                                 </span>
                               );
                             })}
                           </div>
                         </>
                       ) : (
                         <p className="text-xs text-slate-500 italic">Finding the closest ion profile…</p>
                       )}
                     </div>
                   </div>
                 )}
               </div>
             )}

             {showWatermancer && (
               <div className="rounded-xl border border-indigo-400/25 bg-indigo-950/20 p-3 sm:p-4">
                 <div className="flex flex-wrap items-start justify-between gap-3">
                   <div>
                     <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Scan a mineral-water label</p>
                     <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                       Gemini will extract the labeled ions for review before adding a new water source.
                     </p>
                   </div>
                   <ScanLine className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
                 </div>
                 <div className="mt-3">
                    <DeferredPanelBoundary label="Label Scanner">
                      <Suspense fallback={<DeferredPanelFallback label="Label Scanner" />}>
                        <LabelScanner onExtracted={handleScannedMineralWater} />
                      </Suspense>
                    </DeferredPanelBoundary>
                 </div>
               </div>
             )}

            {/* My waters picker (local) */}
            <div>
              <details className="group" open>
                <summary className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 cursor-pointer hover:text-slate-200 transition select-none">
                  <Droplet className="w-3.5 h-3.5" />
                  My waters ({localWaters.length})
                  <button
                    onClick={e => { e.preventDefault(); e.stopPropagation(); openCommunityModal(); }}
                    className="ml-1 flex items-center gap-0.5 text-[11px] text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 rounded-lg px-2 py-0.5 transition shrink-0"
                    title="Browse community waters"
                  >
                    <Plus className="w-3 h-3" />
                  Browse waters
                  </button>
                  <span className="text-slate-600 group-open:rotate-90 transition-transform ml-auto">▶</span>
                </summary>
                {localWaters.length === 0 ? (
                  <div className="mt-2 text-xs text-slate-500 italic">No saved waters yet. Scan a label or browse the community.</div>
                ) : (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {localWaters.map(w => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-2 bg-slate-900/40 border border-slate-700/50 rounded-lg px-3 py-2 hover:bg-sky-500/10 hover:border-sky-500/40 transition cursor-pointer group/water"
                        onClick={() => {
                          const vals: Partial<Record<IonId, string>> = {};
                          for (const [k, v] of Object.entries(w.ions)) {
                            if (v > 0) vals[k as IonId] = String(v);
                          }
                           addMineralWater({
                             name: w.name || undefined,
                             ions: vals,
                             metadata: w.metadata ? metadataToStrings(w.metadata) : undefined,
                             sourceLocalId: String(w.id),
                           });
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="text-sm text-slate-200 group-hover/water:text-sky-200 transition truncate block">
                            {w.name || 'Unnamed'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-slate-600">{Object.keys(w.ions).length} ions</span>
                          <button
                            onClick={e => { e.stopPropagation(); saveWaters(localWaters.filter(x => x.id !== w.id)); }}
                            className="text-slate-600 hover:text-rose-300 transition p-0.5"
                            title="Remove from my waters"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                </details>
              </div>

             {/* Add button */}
             <div className={`grid gap-2 ${showWatermancer ? 'sm:grid-cols-2' : ''}`}>
               <button
                 type="button"
                 onClick={() => addMineralWater()}
                 className="flex items-center justify-center gap-2 text-sm text-sky-300 hover:text-sky-100 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 hover:border-sky-400/50 rounded-xl px-4 py-3 transition w-full"
               >
                 <Droplet className="w-4 h-4" />
                 Add water source
               </button>
             </div>

            {mineralWaters.length === 0 && (
              <p className="text-xs text-slate-500 italic flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5" />
                No mineral waters added yet. Scan a label, pick a saved one, or add manually.
              </p>
            )}

            {/* Entry list */}
            {mineralWaters.map(entry => (
               (() => {
                 const savedWater = entry.sourceLocalId
                   ? localWaters.find(water => water.id === entry.sourceLocalId)
                   : undefined;
                 const isSavedWater = Boolean(savedWater);
                 const isEditingSavedWater = editingSavedWaterIds.has(entry.id);
                 const ionsLocked = isSavedWater && !isEditingSavedWater;
                 return (
                <div key={entry.id} data-testid="mineral-water-entry" className="border border-slate-700/50 rounded-xl bg-slate-900/30 p-4 space-y-3">
                {/* Entry header: name + volume + remove */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <input
                      type="text"
                      value={entry.name}
                      data-testid="mineral-water-name"
                      onChange={e => updateMineralWater(entry.id, { name: e.target.value })}
                      placeholder="Water name (e.g. Solán de Cabras)"
                      className="flex-1 min-w-0 bg-slate-900/60 border border-slate-600/60 rounded-lg px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
                    />
                    <div className="flex items-center gap-2">
                     <StableNumberInput
                        inputMode="decimal"
                        value={entry.volumeMl}
                        data-testid="mineral-water-volume"
                        onChange={e => updateMineralWater(entry.id, { volumeMl: e.target.value })}
                        placeholder="0"
                        className="w-20 bg-slate-900/60 border border-slate-600/60 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
                      />
                      <button
                        type="button"
                        onClick={() => updateMineralWater(entry.id, { volumeMl: '0' })}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-800/70 text-slate-500 transition hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-sky-300"
                        aria-label="Reset water volume to 0 mL"
                        title="Reset volume to 0 mL"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs text-slate-400 shrink-0">mL</span>
                    </div>
                  </div>
                  <button
                    onClick={() => removeMineralWater(entry.id)}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-300 bg-slate-700/40 hover:bg-rose-500/20 rounded-lg px-2 py-1.5 transition shrink-0"
                    title="Remove this water source"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {/* Precise volume stepper */}
                <div className="flex items-center gap-3">
                  <WaterVolumeStepper
                    value={entry.volumeMl}
                    onChange={volumeMl => updateMineralWater(entry.id, { volumeMl })}
                  />
                </div>
                 <MineralWaterContributionSummary
                   ions={entry.ions}
                   volumeMl={num(entry.volumeMl)}
                   batchMl={batchMl}
                 />
                {/* Ion inputs */}
                 <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                   {ACTIVE_ION_IDS.map(id => (
                     <div key={id} style={ionVisualStyle(id)}>
                       <label className="mb-0.5 block text-[10px] font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[id].name}>{ION_MAP[id].formula}</label>
                       <StableNumberInput
                        inputMode="decimal"
                        value={entry.ions[id] ?? ''}
                          data-testid={id === 'sodium' ? 'mineral-water-ion-sodium' : undefined}
                         disabled={ionsLocked}
                        onChange={e => updateMineralWater(entry.id, {
                          ions: { ...entry.ions, [id]: e.target.value }
                        })}
                        placeholder="0"
                         className={`w-full bg-slate-900/60 border border-slate-600/60 rounded-lg px-2 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition ${ionsLocked ? 'cursor-not-allowed opacity-60' : ''}`}
                      />
                    </div>
                  ))}
                </div>
               <WaterHardnessRatioFooter
                 ions={entry.ions}
                 swappedRatios={watermancerRatioSwaps}
                 onSwapRatio={swapWatermancerRatio}
               />
                <WaterMetadataFields
                  metadata={entry.metadata}
                  onChange={metadata => updateMineralWater(entry.id, { metadata })}
                />
                {/* Save + Share buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      const hasName = entry.name.trim().length > 0;
                      const hasIons = Object.values(entry.ions).some(v => parseFloat(v || '0') > 0);
                      if (!hasName || !hasIons) return;
                      const alreadySaved = localWaters.some(l =>
                        l.name === entry.name.trim() &&
                        Object.entries(entry.ions).every(([k, v]) => Math.abs((l.ions[k] ?? 0) - parseFloat(v || '0')) < 0.5)
                      );
                       if (isSavedWater && savedWater) {
                         saveWaters(localWaters.map(water => water.id === savedWater.id ? {
                           ...water,
                           name: entry.name.trim(),
                           metadata: metadataToNumbers(entry.metadata),
                           ions: Object.fromEntries(
                             Object.entries(entry.ions)
                               .filter(([, v]) => parseFloat(v || '0') > 0)
                               .map(([k, v]) => [k, parseFloat(v || '0')])
                           ) as Record<string, number>,
                         } : water));
                         setEditingSavedWaterIds(current => {
                           const next = new Set(current);
                           next.delete(entry.id);
                           return next;
                         });
                         return;
                       }
                       if (alreadySaved) return;
                       const savedId = newLocalWaterId();
                       saveWaters([...localWaters, {
                         id: savedId,
                         name: entry.name.trim(),
                         metadata: metadataToNumbers(entry.metadata),
                         ions: Object.fromEntries(
                           Object.entries(entry.ions)
                             .filter(([, v]) => parseFloat(v || '0') > 0)
                             .map(([k, v]) => [k, parseFloat(v || '0')])
                         ) as Record<string, number>,
                       }]);
                       updateMineralWater(entry.id, { sourceLocalId: savedId });
                    }}
                    className={`text-xs font-medium rounded-lg px-3 py-1.5 transition shrink-0 ${
                      (!entry.name.trim() || !Object.values(entry.ions).some(v => parseFloat(v || '0') > 0))
                        ? 'text-slate-600 bg-slate-700/20 cursor-not-allowed'
                        : localWaters.some(l =>
                            l.name === entry.name.trim() &&
                            Object.entries(entry.ions).every(([k, v]) => Math.abs((l.ions[k] ?? 0) - parseFloat(v || '0')) < 0.5)
                          )
                        ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 cursor-default'
                        : 'text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30'
                    }`}
                  >
                     {isSavedWater && !isEditingSavedWater ? (
                       <><Check className="w-3 h-3 inline mr-1" />Saved</>
                     ) : (
                       isSavedWater ? 'Save changes' : localWaters.some(l =>
                      l.name === entry.name.trim() &&
                      Object.entries(entry.ions).every(([k, v]) => Math.abs((l.ions[k] ?? 0) - parseFloat(v || '0')) < 0.5)
                     ) && entry.name.trim() ? <><Check className="w-3 h-3 inline mr-1" />Saved</> : 'Save')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const hasName = entry.name.trim().length > 0;
                      const hasIons = Object.values(entry.ions).some(v => parseFloat(v || '0') > 0);
                      if (!hasName || !hasIons) return;
                      if (communityShareStatus[entry.id] === 'sharing') return;
                      if (!window.confirm(`Share "${entry.name.trim()}" with the community? Other users will be able to find and use this water profile.`)) return;

                      const vals: Record<string, number> = Object.fromEntries(
                        Object.entries(entry.ions)
                          .filter(([, v]) => parseFloat(v || '0') > 0)
                          .map(([k, v]) => [k, parseFloat(v || '0')])
                      );
                      setCommunityShareStatus(current => ({ ...current, [entry.id]: 'sharing' }));
                      try {
                        const response = await fetch(`${API_BASE}/api/waters`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            name: entry.name.trim(),
                            ions: vals,
                            metadata: metadataToNumbers(entry.metadata),
                            shared: 'yes',
                          }),
                        });
                        if (!response.ok) {
                          throw new Error(`Share request failed with status ${response.status}`);
                        }
                        setCommunityShareStatus(current => ({ ...current, [entry.id]: 'shared' }));
                        void loadCommunityWaters();
                      } catch (error) {
                        console.error('Error sharing water with the community:', error);
                        setCommunityShareStatus(current => ({ ...current, [entry.id]: 'error' }));
                      }
                    }}
                    disabled={communityShareStatus[entry.id] === 'sharing'}
                    className={`text-xs font-medium rounded-lg px-3 py-1.5 transition shrink-0 ${
                      communityShareStatus[entry.id] === 'sharing'
                        ? 'cursor-wait text-violet-200/60 bg-violet-500/10 border border-violet-500/20'
                        : communityShareStatus[entry.id] === 'shared'
                          ? 'cursor-default text-emerald-400 bg-emerald-500/10 border border-emerald-500/30'
                          : communityShareStatus[entry.id] === 'error'
                            ? 'text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30'
                            :
                      (!entry.name.trim() || !Object.values(entry.ions).some(v => parseFloat(v || '0') > 0))
                        ? 'text-slate-600 bg-slate-700/20 cursor-not-allowed'
                        : 'text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30'
                    }`}
                  >
                    {communityShareStatus[entry.id] === 'sharing'
                      ? 'Sharing…'
                      : communityShareStatus[entry.id] === 'shared'
                        ? <><Check className="w-3 h-3 inline mr-1" />Shared</>
                        : communityShareStatus[entry.id] === 'error'
                          ? 'Retry share'
                          : <><Share2 className="w-3 h-3 inline mr-1" />Share</>}
                  </button>
                  {isSavedWater && (
                    <button
                      type="button"
                      onClick={() => setEditingSavedWaterIds(current => {
                        const next = new Set(current);
                        if (next.has(entry.id)) next.delete(entry.id);
                        else next.add(entry.id);
                        return next;
                      })}
                      className="text-xs font-medium rounded-lg px-3 py-1.5 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition shrink-0"
                    >
                      <Pencil className="w-3 h-3 inline mr-1" />
                      {isEditingSavedWater ? 'Cancel edit' : 'Edit'}
                    </button>
                  )}
                </div>
              </div>
                 );
               })()
             ))}

           </div>
           )}
        </div>}

          {showWatermancer && activeWatermancerRoute && (
             <div className="order-5 scroll-mt-4 outline-none" data-watermancer-stage="closest-match" tabIndex={-1}>
             <WatermancerIonCoverageBars
                actualIons={watermancerCurrentFinalIons}
                supplementalIons={watermancerSupplementalIonTotals}
                silicaTargetEnabled={watermancerSilicaTargetEnabled}
                silicaTargetPpmInput={watermancerSilicaTargetPpmInput}
               targetIons={watermancerEffectiveIonTargets}
               targetMetricValues={originalTargetMetricValues}
               finalMetricValues={reviewFinalMetricValues}
               matchingMode={watermancerMatchingMode}
               ratioEvaluation={watermancerCurrentRatioEvaluation}
              targetLabel={watermancerTargetSourceLabel}
              activeProfile={activeProfile}
               spotlightIonIds={watermancerSpotlightIonIds}
               feedbackEnabled={watermancerFeedbackEnabled}
               followEnabled={watermancerFollowEnabled}
               readingsView={watermancerReadingsView}
               compactFollowEnabled={watermancerCompactFollowEnabled}
               onToggleCompactFollow={toggleWatermancerCompactFollow}
               onChangeReadingsView={selectWatermancerReadingsView}
               compactBreakdownExpanded={watermancerCompactBreakdownExpanded}
               onToggleCompactBreakdown={() => setWatermancerCompactBreakdownExpanded(current => !current)}
               dockPosition={watermancerResultDock}
               onDockPositionChange={setWatermancerResultDock}
               onToggleFeedback={toggleWatermancerFeedback}
               onToggleFollow={toggleWatermancerFollow}
                swappedRatios={watermancerRatioSwaps}
                onSwapRatio={swapWatermancerRatio}
            />
          </div>
        )}

         {showWatermancer && activeWatermancerRoute && (
             <div className="app-card app-panel-surface order-5 scroll-mt-4 outline-none bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/25 overflow-hidden" data-testid="watermancer-final-mixture" data-watermancer-stage="final-mixture" tabIndex={-1}>
              <SharedSectionHeader icon={<Droplet className="w-4 h-4" />} title="4. Review match — Final mixture" />
            <div className="border-b border-slate-700/40 px-4 pt-3 text-xs text-slate-400 sm:px-6">
               The active route's modeled final mixture at the selected batch volume, including visible dose overrides.
            </div>
             <div className="app-card-body">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-3 lg:grid lg:grid-rows-[auto_repeat(3,minmax(0,1fr))_auto] lg:gap-3 lg:space-y-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                     {watermancerTargetSourceLabel} ion targets
                  </div>
                  <div className="grid gap-3 lg:contents">
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} GH target`} value={originalTargetGh} unit="ppm CaCO₃" tone="hardness" />
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} KH target`} value={originalTargetKh} unit="ppm CaCO₃" tone="buffer" />
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} TDS target`} value={originalTargetTds} unit="mg/L" tone="tds" />
                  </div>
                  <div className="flex items-center justify-center gap-3 rounded-xl border border-indigo-400/20 bg-indigo-500/5 px-4 py-3">
                     <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{watermancerTargetSourceLabel} GH : KH ratio</span>
                    <span className="h-4 w-px bg-slate-700" />
                    {originalTargetKh > 0 && originalTargetGh >= 0 && Number.isFinite(originalTargetGh / originalTargetKh) ? (
                      <span className="text-lg font-semibold text-indigo-300 tabular-nums">
                        {(originalTargetGh / originalTargetKh).toFixed(1)}<span className="text-slate-400 font-normal text-sm mx-1">:</span>1
                      </span>
                    ) : (
                      <span className="text-lg font-semibold text-slate-500">—</span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3 lg:grid lg:grid-rows-[auto_repeat(3,minmax(0,1fr))_auto] lg:gap-3 lg:space-y-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                    Selected water + salts
                  </div>
                  <div className="grid gap-3 lg:contents">
                    <SharedHardnessCard label="General Hardness (GH)" value={reviewFinalGh} saltValue={reviewSaltGh} bottledValue={reviewWaterGh} />
                    <SharedHardnessCard label="Carbonate Hardness (KH)" value={reviewFinalKh} saltValue={reviewSaltKh} bottledValue={reviewWaterKh} />
                    <SharedTdsCard value={reviewFinalTds} saltValue={reviewSaltTds} bottledValue={reviewWaterTds} />
                  </div>
                  <div className="flex items-center justify-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/5 px-4 py-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Final GH : KH ratio</span>
                    <span className="h-4 w-px bg-slate-700" />
                    {reviewFinalKh > 0 && reviewFinalGh >= 0 && Number.isFinite(reviewFinalGh / reviewFinalKh) ? (
                      <span className="text-lg font-semibold text-emerald-300 tabular-nums">
                        {(reviewFinalGh / reviewFinalKh).toFixed(1)}<span className="text-slate-400 font-normal text-sm mx-1">:</span>1
                      </span>
                    ) : (
                      <span className="text-lg font-semibold text-slate-500">—</span>
                    )}
                  </div>
                </div>
              </div>
                  <details className={`group mt-4 overflow-hidden rounded-xl border ${
                  watermancerMatchingMode === 'ratios'
                     ? ratioRouteIsMatched
                       ? 'border-emerald-400/20 bg-emerald-500/5'
                       : 'border-amber-400/20 bg-amber-500/5'
                     : reviewTotalDeviation <= 0.05
                       ? 'border-emerald-400/20 bg-emerald-500/5'
                       : 'border-amber-400/20 bg-amber-500/5'
               }`}>
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3 outline-none transition-colors hover:bg-white/[0.025] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 [&::-webkit-details-marker]:hidden">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {watermancerMatchingMode === 'ratios' ? 'Positive floor deficit' : 'Final total deviation'}
                        </div>
                        <div className="mt-1 text-[10px] text-slate-500">
                          {watermancerMatchingMode === 'ratios'
                            ? 'Positive target ions are minimum floors; zero-target ions remain ceilings'
                            : 'Sum of absolute ion gaps after configured tolerances'}
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2 text-right">
                        <span className={`text-xl font-semibold tabular-nums ${
                          watermancerMatchingMode === 'ratios'
                            ? ratioRouteIsMatched ? 'text-emerald-300' : 'text-amber-300'
                            : reviewTotalDeviation <= 0.05 ? 'text-emerald-300' : 'text-amber-300'
                        }`}>
                          {(watermancerMatchingMode === 'ratios'
                            ? watermancerCurrentRatioEvaluation?.floorDeficitTotal ?? 0
                            : reviewTotalDeviation).toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400">ppm</span>
                        <span className="text-[10px] text-slate-500">
                          {watermancerMatchingMode === 'ratios'
                            ? watermancerCurrentRatioEvaluation?.zeroTargetProtectionSatisfied
                              ? 'floors / ceilings safe'
                              : `${watermancerCurrentRatioEvaluation?.zeroTargetViolations.length ?? 0} zero-target violation${(watermancerCurrentRatioEvaluation?.zeroTargetViolations.length ?? 0) === 1 ? '' : 's'}`
                            : reviewDeviationCount === 0
                              ? 'within tolerance'
                              : `${reviewDeviationCount} ion${reviewDeviationCount === 1 ? '' : 's'} beyond tolerance`}
                        </span>
                        <ChevronDown className="ml-1 h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </div>
                    </summary>
                    <div className="space-y-2 border-t border-slate-700/70 p-3">
                      <div className="hidden grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] gap-3 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                        <span>Ion</span>
                        <span className="text-right">Target</span>
                        <span className="text-right">Final</span>
                        <span className="text-right">Difference</span>
                      </div>
                      {watermancerCurrentDeviations.map(({ id, actual, target, delta }) => {
                        const policyGap = watermancerDeviationBeyondPolicy(
                          { id, actual, target, delta },
                          watermancerPlan,
                        );
                        const zeroTargetViolation = watermancerCurrentRatioEvaluation?.zeroTargetViolations
                          .find(violation => violation.id === id);
                        const ratioFloorDeficit = watermancerCurrentRatioEvaluation?.floorDeficits[id] ?? 0;
                        const isBeyondTolerance = watermancerMatchingMode === 'ratios'
                          ? target <= 0
                            ? (zeroTargetViolation?.excess ?? 0) > 0.05
                            : ratioFloorDeficit > 0.05
                          : Math.abs(policyGap) > 0.05;
                        const statusLabel = watermancerMatchingMode === 'ratios'
                          ? target <= 0
                            ? isBeyondTolerance ? 'Ceiling exceeded' : 'Ceiling met'
                            : isBeyondTolerance ? 'Below floor' : 'Floor met'
                          : isBeyondTolerance ? 'Beyond tolerance' : 'Within tolerance';
                        return (
                          <div
                            key={id}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border border-slate-700/70 bg-slate-950/30 px-3 py-2.5 sm:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]"
                          >
                            <span className="min-w-0 text-xs font-semibold text-slate-200">
                              <span className="font-mono text-[color:var(--ion-light-fg)]">{ION_MAP[id].formula}</span>
                              <span className="ml-1.5 text-[10px] font-normal text-slate-400">{ION_MAP[id].name}</span>
                              <span className={`ml-2 hidden text-[9px] font-medium sm:inline ${
                                isBeyondTolerance ? 'text-amber-300' : 'text-emerald-300'
                              }`}>{statusLabel}</span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Target</span>
                              <span className="font-mono text-[11px] tabular-nums text-slate-300">{target.toFixed(2)} <span className="text-[9px] text-slate-500">ppm</span></span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Final</span>
                              <span className="font-mono text-[11px] tabular-nums text-slate-300">{actual.toFixed(2)} <span className="text-[9px] text-slate-500">ppm</span></span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Difference · {statusLabel}</span>
                              <span className={`font-mono text-[11px] font-semibold tabular-nums ${
                                isBeyondTolerance ? 'text-amber-300' : 'text-emerald-300'
                              }`}>
                                {delta >= 0 ? '+' : '−'}{Math.abs(delta).toFixed(2)} <span className="text-[9px] font-normal">ppm</span>
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </details>
            </div>
          </div>
        )}

        {/* Mineral Water Addition */}
        {showWatermancer && batchMl > 0 && (
           <div className="app-card app-panel-surface order-3 scroll-mt-4 outline-none bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/25 overflow-hidden" data-testid="watermancer-salts" data-watermancer-stage="salts" tabIndex={-1}>
            <SharedSectionHeader
              icon={<GiSaltShaker className="w-4 h-4" />}
             title="3. Choose salts"
            />
             <div className="app-card-body space-y-4">

                <div className="watermancer-salt-table mt-2 overflow-hidden rounded-xl border border-slate-700/60">
                   <div className="watermancer-salt-table__header hidden bg-slate-950/50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                     <span className="text-left">Salt</span>
                      <span>Form / strength</span>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>Dose</span>
                        <button
                          type="button"
                          onClick={resetWatermancerSaltTable}
                          className="rounded border border-slate-600/70 bg-slate-900/60 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-slate-400 transition hover:border-indigo-300/50 hover:bg-indigo-500/15 hover:text-indigo-200"
                          aria-label="Reset salt doses"
                          title="Reset adjusted salt doses and return all salts to zero"
                        >
                          Reset
                        </button>
                      </div>
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Use</span>
                      <button
                        type="button"
                         onClick={() => {
                          enterWatermancerManualMode();
                            const enabledSalts = SALTS.filter(
                              salt => showWatermancerMemeSalts || !MEME_SALT_IDS.has(salt.id),
                            );
                            setWatermancerUsedSaltIds(enabledSalts.map(salt => salt.id));
                        }}
                        className="rounded border border-indigo-300/25 bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-indigo-200 transition hover:border-indigo-200/50 hover:bg-indigo-500/20 hover:text-indigo-100"
                        aria-label="Use all salts"
                        title="Enable all salts"
                      >
                        All
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-700/50">
                     {watermancerSaltRows.map(({ salt, index, option }) => {
                       if (MEME_SALT_IDS.has(salt.id) && !showWatermancerMemeSalts) return null;
                      const used = watermancerUsedSaltIds.includes(salt.id);
                       const doseIsAdjusted = Object.prototype.hasOwnProperty.call(watermancerDoseOverridesMg, salt.id);
                        const activePpm = used ? Math.max(0, Number(activeWatermancerSaltTargets[salt.id] ?? 0)) : 0;
                       const activeMg = activePpm > 0
                         ? computeSaltMg(activePpm, L, option.form.molarMass, salt.anhydrousMass)
                        : 0;
                       const doseInputValue = Object.prototype.hasOwnProperty.call(watermancerDoseInputDrafts, salt.id)
                         ? watermancerDoseInputDrafts[salt.id]
                          : (used ? formatWatermancerSaltDoseMg(activeMg) : '0');
                       const updateDoseInput = (
                         value: string,
                         selectionStart: number | null,
                         selectionEnd: number | null,
                       ) => {
                         setWatermancerDoseInputDrafts(current => ({ ...current, [salt.id]: value }));
                         enterWatermancerManualMode();
                         const parsed = Number(value);
                          const previous = Number(doseInputValue);
                           if (Number.isFinite(parsed) && Number.isFinite(previous) && parsed !== previous) {
                            spotlightWatermancerIons(
                              salt.ions.map(contribution => contribution.ionId),
                            );
                          }
                         setWatermancerDoseOverridesMg(current => ({
                           ...current,
                           [salt.id]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                         }));
                         if (selectionStart !== null && selectionEnd !== null) {
                           window.requestAnimationFrame(() => {
                             const input = watermancerDoseInputRefs.current[salt.id];
                             if (!input || input.value !== value) return;
                             input.setSelectionRange(selectionStart, selectionEnd);
                           });
                         }
                       };
                      return (
                             <div
                               key={`${salt.id}-${MEME_SALT_IDS.has(salt.id) ? watermancerMemeSaltFlashNonce : 0}`}
                                className={`watermancer-salt-table__row bg-slate-900/25 ${
                                  used ? 'watermancer-salt-table__row--used' : ''
                                } ${
                                 MEME_SALT_IDS.has(salt.id) && watermancerMemeSaltFlashNonce > 0 ? 'meme-salt-row-flash' : ''
                               }`}
                             >
                            <div className="watermancer-salt-table__salt flex items-center gap-2 text-left sm:justify-start">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full transition ${
                                  used
                                    ? 'bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]'
                                    : 'bg-slate-700'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                              <div
                                 className="watermancer-salt-table__salt-name text-xs font-semibold text-slate-100"
                              >
                                {salt.name}
                              </div>
                              <SaltIonBadges salt={salt} className="mt-0.5 text-[10px]" />
                              </div>
                          </div>
                           <label className="watermancer-salt-table__hydration flex items-center gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:hidden">Hydration form</span>
                            <select
                              value={rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0}
                              onChange={event => {
                                enterWatermancerManualMode();
                                const formIdx = Number(event.target.value);
                                setRows(current => current.map((row, rowIndex) => (
                                  rowIndex === index ? { ...row, formIdx } : row
                                )));
                              }}
                               className="min-w-0 flex-1 cursor-pointer rounded-lg border border-cyan-300/20 bg-slate-950/70 px-2 py-1.5 text-[11px] font-medium text-slate-200 outline-none transition hover:border-cyan-300/45 focus:border-cyan-300/70 focus:ring-2 focus:ring-cyan-400/20"
                              aria-label={`${salt.name} hydration form`}
                            >
                              {salt.hydrationForms.map((form, formIdx) => (
                                <option key={`${salt.id}-${formIdx}`} value={formIdx}>{form.label}</option>
                              ))}
                            </select>
                          </label>
                            <div className="watermancer-salt-table__dose">
                             <span className="watermancer-salt-table__dose-label text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:hidden">Dose</span>
                             <div className="watermancer-salt-table__dose-controls">
                            <HoldStepperButton
                              onStep={() => adjustWatermancerDose(salt.id, activeMg, -1)}
                              disabled={!used || activeMg <= 0}
                              label={`Decrease ${salt.name} dose by 1 mg`}
                               className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/60 text-slate-300 transition hover:border-cyan-300/50 hover:bg-cyan-500/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </HoldStepperButton>
                            <div className="watermancer-salt-table__dose-value">
                              <StableNumberInput
                                ref={input => { watermancerDoseInputRefs.current[salt.id] = input; }}
                                inputMode="decimal"
                                min="0"
                                step="0.1"
                                value={doseInputValue}
                                onFocus={() => setWatermancerDoseInputDrafts(current => ({
                                  ...current,
                                  [salt.id]: doseInputValue,
                                }))}
                                onBlur={() => setWatermancerDoseInputDrafts(current => {
                                  const next = { ...current };
                                  delete next[salt.id];
                                  return next;
                                })}
                                onChange={event => updateDoseInput(
                                  event.target.value,
                                  event.target.selectionStart,
                                  event.target.selectionEnd,
                                )}
                                onKeyDown={event => {
                                  if (event.key === '-' || event.key === '+' || event.key === 'e' || event.key === 'E') {
                                    event.preventDefault();
                                  }
                                }}
                                disabled={!used}
                                placeholder="0"
                                title={doseInputValue.trim() ? formatMilligramsAsGrams(Number(doseInputValue)) : undefined}
                                className="min-w-0 w-16 rounded-lg border border-cyan-400/30 bg-slate-950/70 px-1.5 py-1.5 text-center text-xs font-semibold tabular-nums text-cyan-100 outline-none transition focus:border-cyan-300/80 focus:ring-2 focus:ring-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label={`${salt.name} dose in milligrams`}
                              />
                              <span className={`watermancer-salt-table__dose-status text-[9px] font-semibold uppercase tracking-wider ${doseIsAdjusted ? 'text-amber-300' : 'text-slate-600'}`}>
                                {used ? (doseIsAdjusted ? 'Adjusted' : 'Suggested') : ''}
                              </span>
                            </div>
                              <span
                                className="watermancer-salt-table__dose-unit text-[10px] font-semibold uppercase tracking-wider text-slate-500"
                                title={doseInputValue.trim() ? formatMilligramsAsGrams(Number(doseInputValue)) : undefined}
                              >
                                mg
                              </span>
                            <HoldStepperButton
                              onStep={() => adjustWatermancerDose(salt.id, activeMg, 1)}
                              disabled={!used}
                              label={`Increase ${salt.name} dose by 1 mg`}
                               className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/10 text-cyan-200 transition hover:border-cyan-200/60 hover:bg-cyan-500/20 active:scale-90"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </HoldStepperButton>
                             </div>
                          </div>
                           <div className="watermancer-salt-table__use">
                           <button
                            type="button"
                            onClick={() => {
                              enterWatermancerManualMode();
                              setWatermancerUsedSaltIds(current => used
                                ? current.filter(id => id !== salt.id)
                                : [...current, salt.id]);
                            }}
                            aria-pressed={used}
                             className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow-sm transition active:scale-95 ${
                              used
                                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                                : 'border-slate-700 bg-slate-950/40 text-slate-500 hover:border-indigo-300/50 hover:bg-indigo-500/10 hover:text-indigo-200'
                            }`}
                          >
                             {used ? 'Use' : 'Not used'}
                          </button>
                           </div>
                        </div>
                      );
                    })}
                  <div
                    className={`watermancer-salt-table__row watermancer-salt-table__row--silica bg-slate-900/25 ${
                      watermancerSilicaDrops > 0 ? 'watermancer-salt-table__row--silica-active' : ''
                    }`}
                    role="group"
                    aria-label="Silica supplement dose"
                    data-testid="watermancer-silica-row"
                  >
                    <div className="watermancer-salt-table__salt flex items-center gap-2 text-left sm:justify-start">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full transition ${
                          watermancerSilicaDrops > 0
                            ? 'bg-violet-300 shadow-[0_0_10px_rgba(196,181,253,0.55)]'
                            : 'bg-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="watermancer-salt-table__salt-name text-xs font-semibold text-slate-100">
                          Eidon Ionic Minerals Silica
                        </div>
                        <div className="watermancer-salt-table__salt-formula mt-0.5 text-[10px]">SiO₂ </div>
                      </div>
                    </div>
                    <div className="watermancer-salt-table__hydration watermancer-salt-table__silica-strength">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:hidden">
                        Form / strength
                      </span>
                      <span className="text-[11px] font-medium text-slate-300">
                        <MilligramTooltipText text="Liquid · 12.5 mg SiO₂/drop" />
                      </span>
                    </div>
                    <div className="watermancer-salt-table__dose">
                      <span className="watermancer-salt-table__dose-label text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:hidden">
                        Dose
                      </span>
                      <div className="watermancer-salt-table__dose-controls">
                        <button
                          type="button"
                          onClick={() => changeWatermancerSilicaDrops(-1)}
                          disabled={watermancerSilicaDrops <= 0}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/60 text-slate-300 transition hover:border-violet-300/50 hover:bg-violet-500/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Decrease silica dose by one drop"
                          data-testid="watermancer-silica-decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <div className="watermancer-salt-table__dose-value" aria-live="polite" data-testid="watermancer-silica-dose">
                          <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-violet-100">
                            {watermancerSilicaDrops} {watermancerSilicaDrops === 1 ? 'drop' : 'drops'} ·{' '}
                            <MilligramTooltip amountMg={watermancerSilicaDoseMg(watermancerSilicaDrops)}>
                              {watermancerSilicaDoseMg(watermancerSilicaDrops).toFixed(1)} mg
                            </MilligramTooltip>
                          </span>
                          <span className="text-[9px] font-semibold tabular-nums text-violet-200/70">
                            {watermancerSilicaConcentrationPpm.toFixed(2)} mg/L
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => changeWatermancerSilicaDrops(1)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/35 bg-violet-500/10 text-violet-200 transition hover:border-violet-200/60 hover:bg-violet-500/20 active:scale-90"
                          aria-label="Increase silica dose by one drop"
                          data-testid="watermancer-silica-increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="watermancer-salt-table__use">
                      <button
                        type="button"
                        onClick={() => handleWatermancerSilicaTargetToggle(!watermancerSilicaTargetEnabled)}
                        aria-pressed={watermancerSilicaTargetEnabled}
                        aria-label={watermancerSilicaTargetEnabled ? 'Mark silica target not used' : 'Use silica target'}
                        data-testid="watermancer-silica-target-toggle"
                        className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow-sm transition active:scale-95 ${
                          watermancerSilicaTargetEnabled
                            ? 'border-violet-300/50 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25'
                            : 'border-slate-700 bg-slate-950/40 text-slate-500 hover:border-violet-300/50 hover:bg-violet-500/10 hover:text-violet-200'
                        }`}
                      >
                        {watermancerSilicaTargetEnabled ? 'Use' : 'Not used'}
                      </button>
                    </div>
                  </div>
                  </div>
                   <p className="border-t border-slate-700/50 px-3 py-2 text-[10px] leading-relaxed text-slate-500">
                    The calculator uses its suggested dose until you edit it. After that, your Dose value is held fixed while Watermancer adjusts the other selected salts around it.
                 </p>
                </div>
                 <div className="flex items-center justify-start">
                   <MemeSaltToggle
                     showMemeSalts={showWatermancerMemeSalts}
                     onToggle={() => {
                       if (!showWatermancerMemeSalts) setWatermancerMemeSaltFlashNonce(value => value + 1);
                       setShowWatermancerMemeSalts(value => !value);
                     }}
                   />
                 </div>
            </div>
          </div>
        )}

         {showWatermancer && watermancerLiveResult && (
            <div className="precision-match-card app-card app-panel-surface order-4 scroll-mt-4 outline-none overflow-hidden rounded-2xl border bg-slate-800/70 backdrop-blur" data-testid="watermancer-auto-match" data-watermancer-stage="match" tabIndex={-1}>
             <SharedSectionHeader
                icon={<Sparkles className="h-4 w-4 text-cyan-300" />}
                 after={(
                   <span className="precision-match-card__badge">
                     <Sparkles className="h-3 w-3" aria-hidden="true" />
                     Advanced engine
                   </span>
                 )}
                 title="Precision Auto-match"
             />
              <div className="app-card-body">
                <div className="flex flex-wrap items-start justify-between gap-3">
                 <div>
                     <p className="text-xs font-semibold text-cyan-100">A refined mineral match, tuned across your selected waters and salts.</p>
                    <p className="mt-1 max-w-2xl text-[10px] leading-relaxed text-slate-400">
                          Run the precision match, then open the details only when you want to tune the result.
                   </p>
                 </div>
                   <div className="flex shrink-0 flex-col items-stretch gap-2">
                     <div className="flex items-center justify-end gap-2">
                        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                           watermancerCurrentStatus === 'matched'
                            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                             : watermancerCurrentStatus === 'partial'
                              ? 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                              : 'border-rose-400/30 bg-rose-500/10 text-rose-300'
                        }`}>
                           {watermancerStatusLabel}
                       </span>
                     </div>
                   </div>
               </div>
                 {false && (<details
                   className="mt-3 rounded-xl border border-slate-700/70 bg-slate-950/20"
                   open={false}
                 >
                     <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-xs font-semibold text-slate-200">
                     <span>Show match details</span>
                      <ChevronDown className="h-4 w-4 text-slate-500" />
                   </summary>
                   <div className="border-t border-slate-700/60 px-3 py-3">
                  {watermancerLiveResult.primaryPlan.diagnostics && (
                   <div className="mt-3 rounded-xl border border-cyan-300/20 bg-slate-950/20 px-3 py-3">
                     <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/75">
                       Why this match wins
                     </div>
                     <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                       {watermancerLiveResult.explanation}
                     </p>
                     <div className="mt-2 grid gap-2 sm:grid-cols-4">
                       <div>
                         <div className="text-[9px] uppercase tracking-wider text-slate-500">Target deviation</div>
                         <div className="mt-0.5 text-xs font-semibold tabular-nums text-slate-200">
                            {watermancerLiveResult.primaryPlan.diagnostics!.targetDeviationPpm.toFixed(2)} ppm
                         </div>
                       </div>
                       <div>
                         <div className="text-[9px] uppercase tracking-wider text-slate-500">Policy allowance</div>
                         <div className="mt-0.5 text-xs font-semibold tabular-nums text-amber-200">
                            {watermancerLiveResult.primaryPlan.diagnostics!.policyAllowancePpm.toFixed(2)} ppm
                         </div>
                       </div>
                       <div>
                         <div className="text-[9px] uppercase tracking-wider text-slate-500">Outside policy</div>
                         <div className="mt-0.5 text-xs font-semibold tabular-nums text-rose-200">
                            {watermancerLiveResult.primaryPlan.diagnostics!.policyViolationPpm.toFixed(2)} ppm
                         </div>
                       </div>
                       <div>
                         <div className="text-[9px] uppercase tracking-wider text-slate-500">Salt choice</div>
                         <div className="mt-0.5 text-xs font-semibold text-slate-200">
                            {watermancerLiveResult.primaryPlan.diagnostics!.optionalSaltIds.length
                              - watermancerLiveResult.primaryPlan.diagnostics!.omittedOptionalSaltIds.length} used
                           <span className="font-normal text-slate-500">
                              {' '}· {watermancerLiveResult.primaryPlan.diagnostics!.fixedSaltIds.length} fixed
                           </span>
                         </div>
                       </div>
                     </div>
                       {watermancerLiveResult.primaryPlan.diagnostics!.conflicts.length > 0 && (
                        <div className="mt-3 border-t border-cyan-300/10 pt-3">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200/80">
                            What is still conflicting
                          </div>
                          <ul className="mt-2 space-y-2" aria-label="Watermancer ion conflicts">
                            {watermancerLiveResult.primaryPlan.diagnostics!.conflicts.map(conflict => (
                              <li
                                 key={conflict.id}
                                 className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300/10 bg-amber-950/10 px-2.5 py-2"
                                 style={ionVisualStyle(conflict.id)}
                               >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                                     <span className="text-[color:var(--ion-fg)]" title={ION_MAP[conflict.id].name}>{ION_MAP[conflict.id].formula}</span>
                                    <span className={`rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${
                                      conflict.direction === 'deficit'
                                        ? 'bg-amber-400/10 text-amber-200'
                                        : 'bg-rose-400/10 text-rose-200'
                                    }`}>
                                      {conflict.direction}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 text-[10px] text-slate-400">
                                    {conflict.source === 'water' ? 'Water contribution' : conflict.source === 'salts' ? 'Salt contribution' : 'Water + salt contribution'}
                                  </div>
                                </div>
                                <div className="shrink-0 text-right text-[10px] tabular-nums">
                                  <div className="text-slate-300">
                                    {conflict.actual.toFixed(2)} actual <span className="text-slate-500">/</span> {conflict.target.toFixed(2)} target ppm
                                  </div>
                                  <div className="mt-0.5 font-semibold text-amber-200">
                                    {conflict.outsidePolicyPpm.toFixed(2)} ppm outside policy
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {watermancerLiveResult.primaryPlan.diagnostics!.recommendations.length > 0 && (
                        <div className="mt-3 border-t border-cyan-300/10 pt-3">
                           <div className="flex flex-wrap items-center justify-between gap-2">
                             <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200/80">
                               Ways to improve it
                             </div>
                              {watermancerLiveResult.primaryPlan.diagnostics!.recommendations.some(
                               recommendation => recommendation.action.type !== 'review-controls',
                             ) && (
                               <span className="rounded-full border border-emerald-300/20 bg-emerald-400/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-emerald-200">
                                 One-click fixes available
                               </span>
                             )}
                           </div>
                          <p className="mt-1 text-[10px] text-slate-500">
                             Apply a safe adjustment directly, or review the controls for changes that need your judgment.
                          </p>
                           {(() => {
                                const nextFix = watermancerLiveResult.primaryPlan.diagnostics!.recommendations.find(
                                 recommendation => recommendation.action.type !== 'review-controls',
                              );
                             return nextFix ? (
                               <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300/20 bg-gradient-to-r from-emerald-500/[0.1] via-cyan-500/[0.06] to-transparent px-3 py-2.5">
                                 <div className="min-w-0">
                                   <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-200/75">Recommended next move</div>
                                    <div className="mt-0.5 text-[11px] font-semibold text-emerald-50">{nextFix?.label}</div>
                                 </div>
                                 <button
                                   type="button"
                                      onClick={() => nextFix && handleApplyWatermancerRecommendation(nextFix)}
                                    disabled={watermancerActionRunning}
                                   className="shrink-0 rounded-lg border border-emerald-300/35 bg-emerald-400/15 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-400/25 disabled:cursor-wait disabled:opacity-60"
                                 >
                                   Apply fix
                                 </button>
                               </div>
                             ) : null;
                           })()}
                          <ul className="mt-2 space-y-1.5" aria-label="Watermancer improvement suggestions">
                            {watermancerLiveResult.primaryPlan.diagnostics!.recommendations.map(recommendation => (
                               <li key={`${recommendation.kind}-${recommendation.ionIds.join('-')}`} className="rounded-lg border border-emerald-300/10 bg-emerald-950/10 px-2.5 py-2">
                                 <div className="flex flex-wrap items-start justify-between gap-2">
                                   <div className="min-w-0">
                                     <div className="text-[11px] font-semibold text-emerald-100">{recommendation.label}</div>
                                     <div className="mt-0.5 text-[10px] leading-relaxed text-slate-400">{recommendation.rationale}</div>
                                   </div>
                                   <button
                                     type="button"
                                      onClick={() => handleApplyWatermancerRecommendation(recommendation)}
                                      disabled={watermancerActionRunning}
                                     className="shrink-0 rounded-md border border-emerald-300/20 bg-emerald-400/[0.08] px-2 py-1 text-[9px] font-semibold text-emerald-200 transition hover:border-emerald-200/50 hover:bg-emerald-400/15 disabled:cursor-wait disabled:opacity-60"
                                   >
                                     {recommendation.action.type === 'review-controls' ? 'Review controls' : 'Apply'}
                                   </button>
                                 </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                   </div>
                 )}
                    </div>
                  </details>)}
                  <details className="mt-3 rounded-xl border border-indigo-400/25 bg-indigo-950/15">
                  <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-semibold text-indigo-100">
                    Guide the match
                    <span className="ml-2 text-[10px] font-normal text-slate-400">
                      Tell Watermancer where each ion should come from.
                    </span>
                  </summary>
                  <div className="border-t border-indigo-400/15 px-3 py-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ACTIVE_ION_IDS.map(id => {
                        const preference = watermancerIonSourcePreferences[id] ?? 'dont-care';
                        return (
                          <div
                            key={id}
                            className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-2.5 py-2"
                            style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-200">
                                Where should <span className="text-[color:var(--ion-fg)]" title={ION_MAP[id].name}>{ION_MAP[id].formula}</span> come from?
                              </span>
                              <span className="sr-only">{ION_MAP[id].name}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                              {WATERMANCER_ION_SOURCE_OPTIONS.map(option => {
                                const selected = preference === option.value;
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => {
                                      setWatermancerIonSourcePreferences(current => ({
                                        ...current,
                                        [id]: option.value,
                                      }));
                                      setWatermancerBestMatchMessage(null);
                                    }}
                                    className={`rounded-md border px-1.5 py-1.5 text-[10px] font-medium leading-tight transition ${
                                      selected
                                        ? 'border-cyan-300/70 bg-cyan-400/15 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.16)]'
                                        : 'border-slate-700/70 bg-slate-900/40 text-slate-500 hover:border-cyan-400/40 hover:text-cyan-200'
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                      Water only avoids salt contribution where possible. Salt only keeps the selected water out of that ion’s target. Coupled ions may still be reported as gaps or overshoots.
                    </p>
                   </div>
                 </details>
                    <div className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-950/15 p-3 shadow-[0_0_24px_rgba(34,211,238,0.06)] sm:p-4">
                    <div>
                   <button
                     type="button"
                      onClick={handleFindBestWatermancerMatch}
                      disabled={watermancerActionRunning}
                      aria-busy={watermancerBestMatchRunning}
                      className="watermancer-best-match-button group relative isolate flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-wait disabled:opacity-70"
                      title="Search your selected waters and salts for the best safe match."
                   >
                      <img
                        src={pepeImage}
                        alt=""
                        aria-hidden="true"
                        className="h-8 w-8 object-contain"
                      />
                      {watermancerBestMatchRunning ? (
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/90 border-r-transparent"
                        />
                      ) : (
                        <span aria-hidden="true" className="text-base leading-none">👉</span>
                      )}
                     <span aria-live="polite">
                        {watermancerBestMatchRunning ? 'Searching all match settings…' : 'Find the best match'}
                     </span>
                    </button>
                   </div>
                </div>
                {watermancerBestMatchPreview && (
                  <div className="mt-3 rounded-xl border border-violet-400/30 bg-violet-500/[0.08] p-4 text-violet-100">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
                          Review your recommended match
                        </div>
                        <p className="mt-1 text-xs font-semibold text-violet-50">
                          This match prioritizes useful mineral coverage while keeping bicarbonate within its limit.
                        </p>
                      </div>
                      <span className="rounded-full border border-violet-300/25 bg-violet-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-200">
                         {watermancerBestMatchPreview.status === 'matched' ? 'Matched' : 'Partial match'}
                      </span>
                    </div>
                     <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-violet-100/80">
                       {watermancerBestMatchPreview.explanation}
                     </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Recommended water</div>
                        <div className="mt-1 text-sm font-semibold tabular-nums">
                          {[...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters]
                            .reduce((total, water) => total + num(water.volumeMl), 0)
                            .toFixed(0)} mL
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Salt doses</div>
                        <div className="mt-1 text-sm font-semibold">
                          {Object.values(watermancerBestMatchPreview.route.saltTargets).filter(target => target > 0.000001).length} selected
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Final deviation</div>
                        <div className="mt-1 text-sm font-semibold tabular-nums">
                          {watermancerBestMatchPreview.totalDeviation.toFixed(2)} ppm
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Recommended waters</div>
                        <div className="mt-2 space-y-1.5">
                          {[...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters].length > 0 ? (
                            [...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters].map(water => (
                              <div key={water.id} className="flex items-center justify-between gap-3 text-[11px]">
                                <span className="min-w-0 truncate text-slate-200">
                                  {water.name || 'Unnamed water'}
                                  {watermancerBestMatchPreview.route.additionWaters.some(entry => entry.id === water.id) && (
                                    <span className="ml-1 text-[9px] uppercase tracking-wider text-cyan-300/70">added</span>
                                  )}
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums text-violet-100">{num(water.volumeMl).toFixed(0)} mL</span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[11px] text-slate-500">No mineral water selected.</div>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Recommended salts</div>
                        <div className="mt-2 space-y-1.5">
                          {SALTS.some(salt => (watermancerBestMatchPreview.route.saltTargets[salt.id] ?? 0) > 0.000001) ? (
                            SALTS.map((salt, index) => {
                              const targetPpm = watermancerBestMatchPreview.route.saltTargets[salt.id] ?? 0;
                              if (targetPpm <= 0.000001) return null;
                              const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
                              const massMg = form && L > 0
                                ? computeSaltMg(targetPpm, L, form.molarMass, salt.anhydrousMass)
                                : 0;
                              return (
                                <div key={salt.id} className="flex items-center justify-between gap-3 rounded-md px-1.5 py-1" style={saltVisualStyle(salt)}>
                                  <span className="min-w-0">
                                    <span className="block truncate text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>{salt.name}</span>
                                    <span className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] text-slate-500">
                                      <span>{form?.label ?? ''} ·</span>
                                      <SaltIonBadges salt={salt} />
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-semibold tabular-nums text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>
                                    <MilligramTooltip amountMg={massMg}>
                                      {formatWatermancerSaltDoseMg(massMg)} mg
                                    </MilligramTooltip>
                                  </span>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-[11px] text-slate-500">No salt dose needed.</div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Final ions versus target</div>
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                        {watermancerBestMatchPreview.route.deviations
                          .filter(deviation => deviation.target > 0 || deviation.actual > 0.05)
                          .map(deviation => (
                            <div key={deviation.id} className="flex items-center justify-between gap-2 text-[10px]" style={ionVisualStyle(deviation.id)}>
                              <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[deviation.id].name}>{ION_MAP[deviation.id].formula}</span>
                              <span className={`shrink-0 tabular-nums ${
                                Math.abs(deviation.delta) <= 0.05 ? 'text-emerald-300' : deviation.delta > 0 ? 'text-amber-300' : 'text-rose-300'
                              }`}>
                                {deviation.actual.toFixed(1)} / {deviation.target.toFixed(1)}
                              </span>
                            </div>
                          ))}
                      </div>
                      <div className="mt-3 grid gap-3 border-t border-violet-300/10 pt-3 sm:grid-cols-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-200/70">Remaining gaps</div>
                          <div className="mt-1 space-y-1">
                            {watermancerBestMatchPreview.route.deviations.filter(deviation => deviation.delta < -0.05).length > 0 ? (
                              watermancerBestMatchPreview.route.deviations.filter(deviation => deviation.delta < -0.05).map(deviation => (
                                <div key={deviation.id} className="text-[10px] text-rose-200">
                                  {ION_MAP[deviation.id].name}: {Math.abs(deviation.delta).toFixed(1)} ppm below
                                </div>
                              ))
                            ) : (
                              <div className="text-[10px] text-slate-500">No meaningful gaps.</div>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/70">Overshoots</div>
                          <div className="mt-1 space-y-1">
                            {watermancerBestMatchPreview.route.overshoots.length > 0 ? (
                              watermancerBestMatchPreview.route.overshoots.map(overshoot => (
                                <div key={overshoot.id} className="text-[10px] text-amber-200">
                                  {ION_MAP[overshoot.id].name}: {overshoot.amount.toFixed(1)} ppm over
                                </div>
                              ))
                            ) : (
                              <div className="text-[10px] text-slate-500">No meaningful overshoots.</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleDismissWatermancerBestMatch}
                        className="rounded-lg border border-violet-300/25 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-300/10"
                      >
                        Keep current plan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseWatermancerBestMatch()}
                        className="rounded-lg border border-violet-200/50 bg-violet-300/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-300/30"
                      >
                        Use this match
                      </button>
                    </div>
                  </div>
                )}
                {watermancerBestMatchMessage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 rounded-lg border px-3 py-2 text-[10px] ${
                      watermancerBestMatchMessage.includes('found and applied automatically.')
                        ? 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-100'
                        : 'border-amber-400/25 bg-amber-500/[0.08] text-amber-100'
                    }`}
                  >
                    {watermancerBestMatchMessage}
                  </div>
                )}
               <div className="mt-3 grid gap-2 sm:grid-cols-3">
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Active plan</div>
                   <div className="mt-1 text-xs font-semibold text-slate-200">Primary match</div>
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Water volume</div>
                   <div className="mt-1 text-xs font-semibold tabular-nums text-slate-200">
                     {[...mineralWaters, ...additionWaters].reduce((total, water) => total + num(water.volumeMl), 0).toFixed(0)} mL
                   </div>
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Active salts</div>
                   <div className="mt-1 text-xs font-semibold text-slate-200">
                     {Object.values(activeWatermancerSaltTargets).filter(target => target > 0.000001).length} selected
                   </div>
                 </div>
                </div>
              </div>
            </div>
          )}
       </div>
       {(showRecipeMode || showWatermancer) && (
        <button
          type="button"
           data-testid={showBrewer ? 'brewer-recipe-steps' : showAlchemist ? 'alchemist-recipe-steps' : showWatermancer ? 'watermancer-recipe-steps' : undefined}
          onClick={() => {
            setRecipeStepsPromptDismissed(true);
            setShowBrewerSteps('dry');
          }}
          className={`fixed right-4 z-40 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur transition hover:-translate-y-0.5 active:translate-y-0 ${
            showWatermancer && watermancerFollowEnabled && watermancerResultDock === 'center'
              ? 'bottom-[calc(42vh_+_2rem)] sm:bottom-[calc(min(56vh,34rem)_+_2rem)] min-[1400px]:bottom-32'
              : showWatermancer
                ? 'bottom-32'
                : 'bottom-4'
          } ${
             showRecipeMode && hasSaltRecipeTargets && !recipeStepsPromptDismissed
              ? 'max-w-[calc(100vw-2rem)] border-emerald-200/70 bg-emerald-400 text-slate-950 shadow-emerald-950/60 ring-2 ring-emerald-200/25 ring-offset-2 ring-offset-slate-950 hover:bg-emerald-300'
               : showRecipeMode
                ? 'border-emerald-300/45 bg-emerald-500/90 text-white shadow-emerald-950/40 hover:bg-emerald-400'
                : showWatermancer
                  ? 'border-cyan-300/45 bg-indigo-600/90 text-white shadow-indigo-950/40 hover:bg-indigo-500'
                  : 'border-sky-300/45 bg-sky-600/90 text-white shadow-sky-950/40 hover:bg-sky-500'
          }`}
          aria-label={showRecipeMode && hasSaltRecipeTargets ? 'See how to make this recipe and save it as an image' : 'Open recipe steps'}
          title={showRecipeMode && hasSaltRecipeTargets ? 'See how to make this recipe and save it as an image' : 'Open the current recipe steps'}
        >
          <ListChecks className="h-4 w-4 shrink-0" />
          {showRecipeMode && hasSaltRecipeTargets && !recipeStepsPromptDismissed ? (
            <span className="min-w-0 text-left">
              <span className="block truncate">Get recipe card</span>
              <span className="mt-0.5 block text-[10px] font-medium text-slate-800/75">Exact steps · Save as image</span>
            </span>
          ) : (
            <span>Recipe steps</span>
          )}
        </button>
      )}
       {calculatorTourMode && (
         <ConcentrateGuidedTour
           steps={getCalculatorTourSteps(calculatorTourMode)}
           tourTitle={`${getCalculatorTourLabel(calculatorTourMode)} tour`}
           testIdPrefix="calculator-guided-tour"
            renderStepVisual={step => step.illustrationKey
              ? <GuidedTourIllustration illustrationKey={step.illustrationKey} />
              : null}
           onClose={closeCalculatorTour}
           onFinish={finishCalculatorTour}
         />
       )}
      {/* Reset confirmation */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-800 border border-slate-600/60 rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-100">Reset everything?</h3>
            <p className="text-sm text-slate-400">
              This will clear all salt targets, mineral water values, and volume back to defaults. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="text-sm text-slate-400 hover:text-slate-200 bg-slate-700/40 hover:bg-slate-700/60 rounded-lg px-4 py-2 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                className="text-sm font-medium text-white bg-rose-600 hover:bg-rose-500 rounded-lg px-4 py-2 transition"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
      {showWatermancerResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
          onClick={() => setShowWatermancerResetConfirm(false)}
          role="presentation"
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-600/60 bg-slate-800 p-6 shadow-2xl"
            onClick={event => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="watermancer-reset-title"
          >
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <h3 id="watermancer-reset-title" className="text-base font-semibold text-slate-100">Reset Watermancer?</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">
                  This clears the active waters, salt choices, target inputs, and match results. Saved waters, profiles, and preferences will stay available.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowWatermancerResetConfirm(false)}
                className="rounded-lg bg-slate-700/40 px-4 py-2 text-sm text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetWatermancer}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-500"
              >
                Reset workspace
              </button>
            </div>
          </div>
        </div>
       )}
        </div>
      {showBrewerSteps && (
        <BrewerRecipeStepsModal
          recipeName={recipeStepsProfileName}
          saltTargets={recipeStepsSaltTargets}
          recipeRows={rows}
          liters={L}
           volumeUnit={volumeUnit}
          concentrateOn={concentrateOn}
             allInOneConcentrate={showRecipeMode && concentrateOn}
          concentrateLiters={concL}
          concentrateStrength={concentrateStrength}
           baseWaters={showBrewer ? [] : mineralWaters}
           additionWaters={showBrewer ? [] : additionWaters}
          baseWaterScale={showBrewer ? 1 : sourceScale}
          batchMl={batchMl}
          suggestedSaltTargets={recipeStepsSuggestedSaltTargets}
          watermancerSilicaDrops={showWatermancer ? watermancerSilicaDrops : 0}
          nerdLevel={nerdLevel}
           tdsTarget={showBrewer ? tdsSalt : tdsForRecipeSteps}
           dropsPerMl={brewerDropsPerMl}
          dosingMethod={showBrewerSteps}
           profile={recipeShareProfile}
          onClose={() => setShowBrewerSteps(null)}
        />
      )}
      {/* ── Community waters modal ── */}
      {communityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setCommunityModalOpen(false)}>
          <div className="w-full max-w-6xl max-h-[86vh] bg-slate-800 rounded-2xl border border-slate-700/60 shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/40 shrink-0">
              <h2 className="text-sm font-semibold text-slate-200">Community waters</h2>
              <button onClick={() => setCommunityModalOpen(false)} className="text-slate-500 hover:text-slate-200 transition p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* Body */}
            <div className="min-w-0 flex-1 overflow-y-auto p-4">
              {communityLoading ? (
                <p className="text-xs text-slate-500 italic text-center py-8">Loading community waters…</p>
              ) : communityWaters.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-8">No community waters found yet.</p>
              ) : (
                <>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <label className="flex min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-sky-300">
                      <span className="text-base leading-none">⌕</span>
                      <input
                        value={communitySearch}
                        onChange={event => setCommunitySearch(event.target.value)}
                        placeholder="Search water or country…"
                        aria-label="Search community waters"
                        className="w-full bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
                      />
                    </label>
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Sort</span>
                    <select
                      value={communitySortIon}
                      onChange={event => {
                        const value = event.target.value;
                        if (value === 'name' || COMMUNITY_BROWSER_ION_IDS.includes(value as IonId)) setCommunitySortIon(value as IonId | 'name');
                      }}
                      aria-label="Sort community waters"
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-300 outline-none"
                    >
                      <option value="name">Name</option>
                      {COMMUNITY_BROWSER_ION_IDS.map(id => <option key={id} value={id}>{communityBrowserIonLabel(id)}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCommunitySortDescending(value => !value)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 transition hover:border-sky-400/50 hover:text-sky-200"
                      aria-label={`Sort ${communitySortDescending ? 'ascending' : 'descending'}`}
                      title={`Sort ${communitySortDescending ? 'ascending' : 'descending'}`}
                    >
                      {communitySortDescending ? '↓ High' : '↑ Low'}
                    </button>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950/30">
                    <div>
                      <div className="hidden grid-cols-[minmax(220px,2fr)_repeat(7,minmax(48px,0.78fr))_minmax(105px,0.95fr)] items-center gap-3 bg-slate-900/80 px-4 py-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                        <span>Water / focus</span>
                        {COMMUNITY_BROWSER_ION_IDS.map(id => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              if (communitySortIon === id) setCommunitySortDescending(value => !value);
                              else {
                                setCommunitySortIon(id);
                                setCommunitySortDescending(true);
                              }
                            }}
                             className="text-left text-[color:var(--ion-fg)] transition hover:brightness-125"
                             style={ionVisualStyle(id)}
                            aria-label={`Sort by ${ION_MAP[id].name}`}
                          >
                            {communityBrowserIonLabel(id)}
                          </button>
                        ))}
                        <span>Action</span>
                      </div>
                      {communityVisibleWaters.map(w => {
                    const alreadyAdded = localWaters.some(l => l.sourceId === w.id);
                    const note = communityBrowserNote(w);
                    const strongestNoteIon = note.ionIds.reduce((strongest, id) =>
                      Number(w.ions[id] ?? 0) > Number(w.ions[strongest] ?? 0) ? id : strongest,
                    note.ionIds[0]);
                    const circleIon = communitySortIon === 'name' ? strongestNoteIon : communitySortIon;
                    const circleValue = Number(w.ions[circleIon] ?? 0);
                    const circleColor = ION_MAP[strongestNoteIon].color.bar;
                    const maxIon = (id: IonId) => Math.max(1, ...communityWaters.map(water => Number(water.ions[id] ?? 0)));
                    return (
                      <div key={w.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-3 border-t border-slate-800 px-4 py-3 transition hover:bg-sky-950/20 sm:grid-cols-[minmax(220px,2fr)_repeat(7,minmax(48px,0.78fr))_minmax(105px,0.95fr)] sm:gap-3">
                        <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-full border-2 bg-slate-950/70 leading-none" style={{ borderColor: circleColor, boxShadow: `0 0 16px ${circleColor}22` }}>
                            <b className="text-[11px] tabular-nums tracking-tight">{circleValue.toLocaleString(undefined, { maximumFractionDigits: 1 })}</b>
                            <small className="mt-1 text-[7px] leading-none text-slate-500">mg/L</small>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold leading-tight" style={{ color: circleColor }}>
                              <span className="flex shrink-0 gap-0.5">{note.ionIds.map(id => <i key={id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ION_MAP[id].color.bar }} />)}</span>
                              <span className="truncate">{note.text}</span>
                            </div>
                            <span className="mt-1 block truncate text-xs font-medium text-slate-200">{w.name || `Water #${w.id}`}</span>
                            <span className="mt-1 block truncate text-[10px] text-slate-500">{Object.keys(w.ions).length} ions in profile</span>
                          </div>
                        </div>
                        {COMMUNITY_BROWSER_ION_IDS.map(id => {
                          const value = Number(w.ions[id] ?? 0);
                          return (
                            <div key={id}>
                              <div className="mb-1 h-1 rounded-full bg-slate-800">
                                <div className="h-full rounded-full" style={{ width: `${Math.max(value > 0 ? 4 : 0, value / maxIon(id) * 100)}%`, backgroundColor: ION_MAP[id].color.bar }} />
                              </div>
                              <span className="text-xs tabular-nums" style={{ color: ION_MAP[id].color.foreground }}>{value.toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
                            </div>
                          );
                        })}
                        <button
                          onClick={() => {
                            if (alreadyAdded) return;
                            const nw: LocalWater = {
                              id: newLocalWaterId(),
                              name: w.name || `Water #${w.id}`,
                              ions: w.ions,
                              metadata: w.metadata,
                              sourceId: w.id,
                            };
                            saveWaters([...localWaters, nw]);
                            const vals: Partial<Record<IonId, string>> = {};
                            for (const [k, v] of Object.entries(w.ions)) {
                              if (v > 0) vals[k as IonId] = String(v);
                            }
                           addMineralWater({
                             name: w.name || undefined,
                             ions: vals,
                             metadata: w.metadata ? metadataToStrings(w.metadata) : undefined,
                             sourceLocalId: String(w.id),
                           });
                          }}
                          disabled={alreadyAdded}
                          className={`col-span-2 text-xs font-medium rounded-lg px-3 py-1.5 transition sm:col-span-1 ${
                            alreadyAdded
                              ? 'text-slate-500 bg-slate-700/30 cursor-default'
                              : 'text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30'
                          }`}
                        >
                          {alreadyAdded ? 'Added' : 'Add to my waters'}
                        </button>
                      </div>
                    );
                  })}
                    </div>
                  </div>
                  <p className="mt-3 text-[10px] text-slate-500">{communityVisibleWaters.length} public source profiles · click an ion header to sort</p>
                </>
              )}
              {!communityLoading && communityWaters.filter(w => w.shared === 'yes').length === 0 && communityWaters.length > 0 && (
                <p className="text-xs text-slate-500 italic text-center py-4">No publicly shared waters available.</p>
              )}
              {!communityLoading && communityWaters.filter(w => w.shared === 'yes').length > 0 && communityVisibleWaters.length === 0 && (
                <p className="text-xs text-slate-500 italic text-center py-4">No waters match that search.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DiySingleSaltConcentrateBuilder({
  volumeUnit,
  onToggleVolumeUnit,
  dropsPerMl,
  dropperStyle,
  onDropperStyleChange,
  straightDropsPerMl,
  diySaltTargets,
  diySaltForms,
  diyFinalLiters,
  onPlanChange,
  sharedCalibrations,
}: {
  volumeUnit: VolumeUnit;
  onToggleVolumeUnit: () => void;
  dropsPerMl: number;
  dropperStyle: LotusDropperStyle;
  onDropperStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMl: number;
  diySaltTargets: Record<string, number>;
  diySaltForms: Record<string, number>;
  diyFinalLiters: number;
  onPlanChange: (plan: ConcentratePlanSnapshot) => void;
  sharedCalibrations?: Partial<Record<LotusDropperStyle, LotusDropperCalibration>>;
}) {
  const activeSaltIds = useMemo(
    () => SALTS
      .filter(salt => (diySaltTargets[salt.id] ?? 0) > 0)
      .map(salt => salt.id),
    [diySaltTargets],
  );
  const [saltId, setSaltId] = useState(() => activeSaltIds[0] ?? 'mgso4');
  const [diyFormIdxBySaltId, setDiyFormIdxBySaltId] = useState<Record<string, number>>(
    () => ({ ...diySaltForms }),
  );
  const selectedSalt = SALTS.find(salt => salt.id === saltId) ?? SALTS[0];
  const requestedFormIdx = diyFormIdxBySaltId[saltId]
    ?? diySaltForms[saltId]
    ?? selectedSalt.defaultFormIdx
    ?? 0;
  const safeFormIdx = Math.min(
    Math.max(0, requestedFormIdx),
    Math.max(0, selectedSalt.hydrationForms.length - 1),
  );
  const selectedHydration = selectedSalt.hydrationForms[safeFormIdx] ?? selectedSalt.hydrationForms[0];
  const selectedHydrationIsAnhydrous = selectedHydration?.label.toLowerCase().includes('anhydrous') ?? false;
  const targetFromCalculator = Number(diySaltTargets[saltId] ?? 0);
  const target = targetFromCalculator > 0 ? targetFromCalculator : 10;
  const handoff = useMemo<ConcentrateRecipeHandoff>(() => ({
    name: 'DIY single-salt concentrate',
    salts: {
      [saltId]: {
        target: String(target),
        formIdx: safeFormIdx,
      },
    },
    finalLiters: diyFinalLiters > 0 ? diyFinalLiters : 1,
  }), [diyFinalLiters, safeFormIdx, saltId, target]);

  useEffect(() => {
    if (activeSaltIds.length > 0 && !activeSaltIds.includes(saltId)) {
      setSaltId(activeSaltIds[0]);
    }
  }, [activeSaltIds, saltId]);

  return (
    <div className="space-y-3">
      <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-slate-800/70 to-violet-500/10 p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-fuchsia-100">
              <GiSaltShaker className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
              DIY single-salt concentrate
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
              Use the same bottle-card workflow as recipe concentrates, with one selected mineral per bottle.
              The target below follows the current Calculator setup when that salt is active.
            </p>
          </div>
          <span className="rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200">
            One bottle
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label
            className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5 transition-colors"
            style={saltVisualStyle(selectedSalt)}
          >
            <span
              className="block text-[10px] font-semibold uppercase tracking-wider text-[color:var(--salt-primary)]"
              style={{ '--salt-primary': getSaltColorTokens(selectedSalt).primary } as CSSProperties}
            >
              Mineral
            </span>
            <select
              value={saltId}
              onChange={event => setSaltId(event.target.value)}
              className="mt-1 w-full bg-transparent text-sm font-semibold text-[color:var(--salt-primary)] outline-none"
              style={{ '--salt-primary': getSaltColorTokens(selectedSalt).primary } as CSSProperties}
              aria-label="DIY concentrate mineral"
            >
              {SALTS.map(optionSalt => {
                const optionColors = getSaltColorTokens(optionSalt);
                return (
                <option
                  key={optionSalt.id}
                  value={optionSalt.id}
                  style={{
                    color: optionColors.primary,
                    backgroundColor: '#0f172a',
                  }}
                >
                  {optionSalt.name}{MEME_SALT_IDS.has(optionSalt.id) ? ' (memes)' : ''}
                </option>
                );
              })}
            </select>
          </label>
          <label className={`rounded-xl border bg-slate-950/25 px-3 py-2.5 transition-colors ${
            selectedHydrationIsAnhydrous ? 'border-slate-700/60' : 'border-emerald-300/25'
          }`}>
            <span className={`block text-[10px] font-semibold uppercase tracking-wider ${
              selectedHydrationIsAnhydrous ? 'text-slate-500' : 'text-emerald-200'
            }`}>Hydration form</span>
            <select
              value={safeFormIdx}
              onChange={event => setDiyFormIdxBySaltId(previous => ({
                ...previous,
                [saltId]: Number(event.target.value),
              }))}
              className={`mt-1 w-full bg-transparent text-sm font-semibold outline-none ${
                selectedHydrationIsAnhydrous ? 'text-white' : 'text-emerald-100'
              }`}
              aria-label="DIY concentrate hydration form"
            >
              {selectedSalt.hydrationForms.map((hydration, index) => {
                const isAnhydrous = hydration.label.toLowerCase().includes('anhydrous');
                return (
                  <option
                    key={`${selectedSalt.id}-${hydration.label}`}
                    value={index}
                    style={{
                      color: isAnhydrous ? '#f8fafc' : '#a7f3d0',
                      backgroundColor: '#0f172a',
                    }}
                  >
                    {hydration.label}
                  </option>
                );
              })}
            </select>
            <span className="mt-1 block text-[9px] text-slate-600">Controls the salt mass to weigh</span>
          </label>
        </div>
      </section>
      <RecipeConcentrateBuilder
        handoff={handoff}
        volumeUnit={volumeUnit}
        dropsPerMl={dropsPerMl}
        dropperStyle={dropperStyle}
        onDropperStyleChange={onDropperStyleChange}
        straightDropsPerMl={straightDropsPerMl}
        restoredPlan={null}
        onToggleVolumeUnit={onToggleVolumeUnit}
        onClear={() => undefined}
        onPlanChange={onPlanChange}
        singleSaltOnly
        sharedCalibrations={sharedCalibrations}
      />
    </div>
  );
}

function ConcentrateWorkspace({
  workspaceMode,
  volumeUnit,
  onToggleVolumeUnit,
  recipeHandoff,
  onClearRecipeHandoff,
  dropsPerMl,
  diySaltTargets,
  diySaltForms,
  diyFinalLiters,
  restoredRecipePlan,
  restoreSnapshot,
  onRestoreSnapshotConsumed,
  onSnapshotChange,
  onSaveSnapshot,
}: {
  workspaceMode: 'recipe' | 'diy';
  volumeUnit: VolumeUnit;
  onToggleVolumeUnit: () => void;
  recipeHandoff: ConcentrateRecipeHandoff | null;
  onClearRecipeHandoff: () => void;
  dropsPerMl: number;
  diySaltTargets: Record<string, number>;
  diySaltForms: Record<string, number>;
  diyFinalLiters: number;
  restoredRecipePlan: ConcentratePlanSnapshot | null;
  restoreSnapshot: WaterPlanConcentrateSnapshot | null;
  onRestoreSnapshotConsumed: () => void;
  onSnapshotChange: (snapshot: WaterPlanConcentrateSnapshot) => void;
  onSaveSnapshot: () => void;
}) {
  const [concentrateMode, setConcentrateMode] = useState<ConcentrateMode>('builder');
  const [saltId, setSaltId] = useState('mgso4');
  const [formIdx, setFormIdx] = useState(
    SALTS.find(salt => salt.id === 'mgso4')?.defaultFormIdx ?? 0,
  );
  const [strengthInput, setStrengthInput] = useState('5');
  const [totalStockMassInput, setTotalStockMassInput] = useState('50');
  const [calibrationDrops, setCalibrationDrops] = useState('100');
  const [calibrationStockMass, setCalibrationStockMass] = useState('5');
  const [targetSaltMass, setTargetSaltMass] = useState('40');
  const [doseDrops, setDoseDrops] = useState('1');
  const [doseLiters, setDoseLiters] = useState('1');
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [showConcentrateSteps, setShowConcentrateSteps] = useState(false);
  const [recipeConcentratePlan, setRecipeConcentratePlan] = useState<ConcentratePlanSnapshot | null>(null);
  const [dropperStyle, setDropperStyle] = useState<LotusDropperStyle>('straight');
  const [straightDropsPerMlInput, setStraightDropsPerMlInput] = useState(String(LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML));
  const sharedDiyCalibrations = workspaceMode === 'diy'
    ? migrateLotusCalibrationInputs(loadDiyConcentrateInputs().lotusCalibrationInputs ?? {}).calibrations
    : {};

  const salt = SALTS.find(item => item.id === saltId) ?? SALTS[0];
  const safeFormIdx = Math.min(formIdx, Math.max(0, salt.hydrationForms.length - 1));
  const form = salt.hydrationForms[safeFormIdx] ?? salt.hydrationForms[0];
  const strengthPercent = Math.max(0, Number(strengthInput) || 0);
  const totalStockMassG = Math.max(0, Number(totalStockMassInput) || 0);
  const saltMassG = computeConcentrateStockSaltMassMg(strengthPercent, totalStockMassG) / 1000;
  const waterMassG = Math.max(0, totalStockMassG - saltMassG);
  const saltMassLabel = saltMassG >= 1 ? `${saltMassG.toFixed(3)} g` : `${(saltMassG * 1000).toFixed(0)} mg`;
  const saltMgPerStockG = strengthPercent * 10;
  const measuredDrops = Number(calibrationDrops);
  const measuredStockMassG = Number(calibrationStockMass);
  const measuredGramsPerDrop = measuredDrops > 0 && measuredStockMassG > 0
    ? measuredStockMassG / measuredDrops
    : 0;
  const mgPerDrop = computeConcentrateSaltMgPerDrop(strengthPercent, measuredDrops, measuredStockMassG);
  const targetSaltMassMg = Math.max(0, Number(targetSaltMass) || 0);
  const exactDropsForTarget = computeConcentrateDropsForSaltMass(targetSaltMassMg, mgPerDrop);
  const recommendedDrops = exactDropsForTarget > 0 ? Math.max(1, Math.round(exactDropsForTarget)) : 0;
  const recommendedSaltMassMg = recommendedDrops * mgPerDrop;
  const finalDrops = Math.max(0, Number(doseDrops) || 0);
  const finalLiters = volumeToLiters(doseLiters, 'liters');
  const resultingPpm = finalLiters > 0 ? finalDrops * mgPerDrop / finalLiters : 0;
  const warnings = useMemo(
    () => strengthPercent > 0
      ? checkConcentrate(1000, { [salt.id]: saltMgPerStockG })
      : [],
    [salt.id, saltMgPerStockG, strengthPercent],
  );
  const hasError = warnings.some(warning => warning.severity === 'error');
  const straightBaselineDropsPerMl = Math.max(
    0.1,
    Number(straightDropsPerMlInput) || LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
  );
  const dropperReferenceDropsPerMl = lotusDropsPerMl(dropperStyle, straightBaselineDropsPerMl);
  const toggleStep = (step: number) => {
    setCompletedSteps(prev => ({ ...prev, [step]: !prev[step] }));
  };

  useEffect(() => {
    if (recipeHandoff) setConcentrateMode('builder');
  }, [recipeHandoff]);

  useEffect(() => {
    if (!restoreSnapshot) return;
    setConcentrateMode(restoreSnapshot.mode);
    setSaltId(restoreSnapshot.saltId);
    setFormIdx(restoreSnapshot.formIdx);
    setStrengthInput(restoreSnapshot.strengthInput);
    setTotalStockMassInput(restoreSnapshot.totalStockMassInput);
    setCalibrationDrops(restoreSnapshot.calibrationDrops);
    setCalibrationStockMass(restoreSnapshot.calibrationStockMass);
    setTargetSaltMass(restoreSnapshot.targetSaltMass);
    setDoseDrops(restoreSnapshot.doseDrops);
    setDoseLiters(restoreSnapshot.doseLiters);
    setDropperStyle(restoreSnapshot.dropperStyle);
    setStraightDropsPerMlInput(restoreSnapshot.straightDropsPerMlInput);
    setRecipeConcentratePlan(restoreSnapshot.recipeConcentratePlan as ConcentratePlanSnapshot | null);
    setCompletedSteps({});
    setShowConcentrateSteps(false);
    onRestoreSnapshotConsumed();
  }, [onRestoreSnapshotConsumed, restoreSnapshot]);

  useEffect(() => {
    onSnapshotChange({
      mode: concentrateMode,
      saltId,
      formIdx,
      strengthInput,
      totalStockMassInput,
      calibrationDrops,
      calibrationStockMass,
      targetSaltMass,
      doseDrops,
      doseLiters,
      dropperStyle,
      straightDropsPerMlInput,
      recipeConcentratePlan,
    });
  }, [
    calibrationDrops,
    calibrationStockMass,
    concentrateMode,
    doseDrops,
    doseLiters,
    dropperStyle,
    formIdx,
    onSnapshotChange,
    recipeConcentratePlan,
    saltId,
    straightDropsPerMlInput,
    strengthInput,
    targetSaltMass,
    totalStockMassInput,
  ]);

  if (workspaceMode === 'diy' && concentrateMode === 'builder') {
    return (
      <div className="concentrate-workspace space-y-4">
        <div className="app-panel app-panel--quiet app-card rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" />
              <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">DIY concentrate workspace</div>
              <div className="mt-0.5 text-xs text-slate-500">Prepare one DIY mineral concentrate using the same bottle-card workflow as recipe concentrates.</div>
              </div>
            </div>
            <div role="tablist" aria-label="Concentrate workspace" className="grid grid-cols-2 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1">
              <button
                type="button"
                role="tab"
                aria-selected
                onClick={() => setConcentrateMode('builder')}
                className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1.5 text-xs font-semibold text-fuchsia-200 shadow-sm"
              >
                Stock builder
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={false}
                onClick={() => setConcentrateMode('lotus')}
                className="rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-700/50 hover:text-slate-200"
              >
                DIY Lotus Drops
              </button>
            </div>
          </div>
        </div>
        <DiySingleSaltConcentrateBuilder
          volumeUnit={volumeUnit}
          onToggleVolumeUnit={onToggleVolumeUnit}
          dropsPerMl={dropsPerMl}
          dropperStyle={dropperStyle}
          onDropperStyleChange={setDropperStyle}
          straightDropsPerMl={straightBaselineDropsPerMl}
          diySaltTargets={diySaltTargets}
          diySaltForms={diySaltForms}
          diyFinalLiters={diyFinalLiters}
          onPlanChange={setRecipeConcentratePlan}
          sharedCalibrations={sharedDiyCalibrations}
        />
        <button
          type="button"
          onClick={() => setShowConcentrateSteps(true)}
          className="recipe-steps-fab fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-xl border border-fuchsia-300/45 bg-fuchsia-600/90 px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-fuchsia-950/40 backdrop-blur transition hover:-translate-y-0.5 hover:bg-fuchsia-500 active:translate-y-0"
          aria-label="Open concentrate recipe steps"
          title="Open concentrate preparation and dosing steps"
        >
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          <span>Recipe steps</span>
        </button>
        {showConcentrateSteps && (
          <ConcentrateRecipeStepsModal
            recipeHandoff={null}
            plan={recipeConcentratePlan}
            volumeUnit={volumeUnit}
            dropsPerMl={dropsPerMl}
            dropperStyle={dropperStyle}
            dropperReferenceDropsPerMl={dropperReferenceDropsPerMl}
            onClose={() => setShowConcentrateSteps(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="concentrate-workspace space-y-4">
       <div className="app-panel app-panel--quiet app-card rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {workspaceMode === 'recipe' ? 'Recipe concentrate workspace' : 'DIY concentrate workspace'}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {workspaceMode === 'recipe'
                  ? recipeHandoff
                    ? 'Build and calibrate the concentrate for the imported calculator recipe.'
                    : 'Send a recipe from Calculator to build its concentrate here.'
                  : concentrateMode === 'lotus'
                  ? 'Craft four independent mineral droppers for your own brewing setup.'
                  : 'Build and calibrate a single-mineral concentrate by weight.'}
              </div>
            </div>
          </div>
          {workspaceMode === 'diy' && (
            <div role="tablist" aria-label="DIY concentrate workspace" className="grid grid-cols-2 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1">
              {([
                ['builder', 'Stock builder', 'Build one concentrate'],
                ['lotus', 'DIY Lotus Drops', 'Four independent dropper concentrates'],
              ] as const).map(([value, label, description]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={concentrateMode === value}
                  onClick={() => setConcentrateMode(value)}
                  title={description}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    concentrateMode === value
                      ? value === 'lotus'
                        ? 'border border-rose-400/40 bg-rose-500/15 text-rose-200 shadow-sm'
                        : 'border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200 shadow-sm'
                      : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {workspaceMode === 'diy' && concentrateMode === 'lotus' ? (
        <LotusDropsSection
          style={dropperStyle}
          onStyleChange={setDropperStyle}
          straightDropsPerMlInput={straightDropsPerMlInput}
          onStraightDropsPerMlChange={setStraightDropsPerMlInput}
          onSaveSnapshot={onSaveSnapshot}
        />
      ) : workspaceMode === 'recipe' && recipeHandoff ? (
        <RecipeConcentrateBuilder
          handoff={recipeHandoff}
          volumeUnit={volumeUnit}
          dropsPerMl={dropsPerMl}
          dropperStyle={dropperStyle}
          onDropperStyleChange={setDropperStyle}
          straightDropsPerMl={straightBaselineDropsPerMl}
           restoredPlan={restoredRecipePlan}
          onToggleVolumeUnit={onToggleVolumeUnit}
          onClear={onClearRecipeHandoff}
          onPlanChange={setRecipeConcentratePlan}
        />
      ) : workspaceMode === 'recipe' ? (
        <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-slate-800/70 to-violet-500/10 p-5 shadow-xl sm:p-6">
          <div className="flex items-start gap-3">
            <BottleWine className="mt-0.5 h-5 w-5 shrink-0 text-fuchsia-300" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-fuchsia-100">No recipe concentrate loaded</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Enter a recipe in Calculator, then choose “Send to Concentrate” to build its recipe stock here.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
      <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-slate-800/70 to-violet-500/10 p-5 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-fuchsia-100">
              <FlaskConical className="h-4 w-4 text-fuchsia-300" />
              Build one concentrate
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
              Make a repeatable mineral concentrate by weight, then use calibrated drops in your brew water.
            </p>
          </div>
          <span className="rounded-full border border-fuchsia-300/25 bg-fuchsia-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200">
            Step-by-step
          </span>
        </div>
      </section>

       <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-6" style={saltVisualStyle(salt)}>
        <StepHeading number="1" title="Choose the mineral" icon={<GiSaltShaker className="h-3.5 w-3.5" aria-hidden="true" />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Salt</span>
            <select
              value={saltId}
              onChange={event => {
                const nextSalt = SALTS.find(item => item.id === event.target.value) ?? SALTS[0];
                setSaltId(nextSalt.id);
                setFormIdx(nextSalt.defaultFormIdx ?? 0);
                setCompletedSteps({});
              }}
              className="mt-1 w-full bg-transparent text-sm font-semibold text-slate-100 outline-none"
              aria-label="Concentrate salt"
            >
              {SALTS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Hydration form</span>
            <select
              value={safeFormIdx}
              onChange={event => setFormIdx(Number(event.target.value))}
              className="mt-1 w-full bg-transparent text-sm font-semibold text-slate-100 outline-none"
              aria-label="Concentrate hydration form"
            >
              {salt.hydrationForms.map((hydration, index) => (
                <option key={`${salt.id}-${hydration.label}`} value={index}>{hydration.label}</option>
              ))}
            </select>
          </label>
        </div>
         <p className="mt-3 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
           <span>Selected:</span>
           <span className="font-semibold text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>{salt.name}</span>
           <span>·</span>
           <SaltIonBadges salt={salt} />
           <span>· {form.label} · {form.molarMass.toFixed(3)} g/mol</span>
         </p>
      </section>

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-6">
        <StepHeading number="2" title="Choose concentrate strength and batch weight" icon={<Gauge className="h-3.5 w-3.5" aria-hidden="true" />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Concentrate strength</span>
            <div className="mt-1 flex items-center gap-2">
              <StableNumberInput
                min="1"
                step="0.1"
                value={strengthInput}
                onChange={event => setStrengthInput(event.target.value)}
                className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                aria-label="Concentrate strength percentage"
              />
              <span className="text-sm text-slate-400">%</span>
            </div>
          </label>
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Total concentrate weight</span>
            <div className="mt-1 flex items-center gap-2">
              <StableNumberInput
                min="1"
                step="1"
                value={totalStockMassInput}
                onChange={event => setTotalStockMassInput(event.target.value)}
                className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                aria-label="Total concentrate weight in grams"
              />
              <span className="text-sm text-slate-400">g</span>
            </div>
          </label>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <SummaryMetric
            label="Salt to weigh"
            value={<MilligramTooltipText text={saltMassLabel} />}
            detail={salt.name}
            tone="fuchsia"
          />
          <SummaryMetric label="Water to weigh" value={`${waterMassG.toFixed(2)} g`} detail="distilled or RO water" tone="slate" />
          <SummaryMetric label="Salt per concentrate gram" value={`${saltMgPerStockG.toFixed(1)} mg`} detail={salt.name} tone="slate" />
        </div>
        {warnings.length > 0 && (
          <div className={`mt-3 rounded-xl border px-3 py-3 text-[11px] leading-relaxed ${hasError ? 'border-rose-400/30 bg-rose-500/[0.08] text-rose-200' : 'border-amber-400/30 bg-amber-500/[0.08] text-amber-200'}`}>
            <div className="font-semibold">{hasError ? 'Check this strength before mixing' : 'Mixing note'}</div>
            {warnings.map(warning => (
              <p key={warning.message} className="mt-1"><MilligramTooltipText text={warning.message} /></p>
            ))}
          </div>
        )}
      </section>

      <DropperReferenceCard
        referenceStyle={dropperStyle}
        onStyleChange={setDropperStyle}
        straightDropsPerMl={straightBaselineDropsPerMl}
        authoritativeDropsPerMl={dropsPerMl}
      />

      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-6">
        <StepHeading number="3" title="Preparation" icon={<Layers className="h-3.5 w-3.5" aria-hidden="true" />} />
        <div className="mt-4 space-y-2">
           {[
             <>
               Weigh{' '}
               <strong className="text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>
                 <MilligramTooltipText text={saltMassLabel} /> of {salt.name}
               </strong>{' '}
               ({form.label}).
             </>,
             <>Add <strong>{waterMassG.toFixed(2)} g</strong> of distilled or RO water.</>,
             <>Combine until the total concentrate weighs <strong>{totalStockMassG.toFixed(2)} g</strong>.</>,
             <>Shake until clear, then label: <strong className="text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>{salt.name}</strong> · {strengthPercent || 0}% w/w · {totalStockMassG.toFixed(2)} g total.</>,
           ].map((step, index) => (
            <button
               key={`${salt.id}-preparation-${index}`}
              type="button"
              onClick={() => toggleStep(index)}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition ${completedSteps[index] ? 'border-emerald-400/30 bg-emerald-500/10' : 'border-slate-700/60 bg-slate-950/25 hover:border-fuchsia-400/30'}`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${completedSteps[index] ? 'border-emerald-300 bg-emerald-400 text-slate-950' : 'border-slate-600 text-transparent'}`}>
                <Check className="h-3 w-3" />
              </span>
               <span className={`text-xs ${completedSteps[index] ? 'text-emerald-100 line-through' : 'text-slate-300'}`}>{step}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-sky-400/25 bg-slate-800/70 p-4 shadow-xl sm:p-6">
        <StepHeading number="4" title="Calibration" icon={<Droplet className="h-3.5 w-3.5" aria-hidden="true" />} />
        <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
          Tare a small container, dispense a known number of drops, then weigh the drops.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <CalibrationInput label="Drops dispensed" value={calibrationDrops} onChange={setCalibrationDrops} ariaLabel="Calibration drops dispensed" />
          <CalibrationInput label="Drops weight (g)" value={calibrationStockMass} onChange={setCalibrationStockMass} ariaLabel="Calibration drops weight in grams" />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <SummaryMetric label="Weight per drop" value={`${measuredGramsPerDrop.toFixed(4)} g`} detail="this dropper" tone="sky" />
          <SummaryMetric
            label="Salt per drop"
            value={(
              <MilligramTooltip amountMg={mgPerDrop} suffix="/drop">
                {mgPerDrop.toFixed(2)} mg
              </MilligramTooltip>
            )}
            detail={salt.name}
            tone="sky"
          />
          <SummaryMetric label="Drops per gram" value={measuredGramsPerDrop > 0 ? `${(1 / measuredGramsPerDrop).toFixed(1)}` : '—'} detail="this concentrate" tone="sky" />
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
          This weight calibration applies to this concentrate. Recalibrate whenever you change the bottle, dropper, or technique.
        </p>
      </section>

      <section className="rounded-2xl border border-emerald-400/25 bg-slate-800/70 p-4 shadow-xl sm:p-6">
        <StepHeading number="5" title="Dose" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />} />
        <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Dose a target mineral amount</div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Enter the salt mass you want to add. The recommendation rounds to a whole drop using this concentrate calibration.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <CalibrationInput
              label={`Target ${salt.name} (mg)`}
              value={targetSaltMass}
              onChange={setTargetSaltMass}
              ariaLabel={`Target ${salt.name} amount in milligrams`}
              tooltipAmountMg={targetSaltMass.trim() ? Number(targetSaltMass) : undefined}
            />
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2">
              <span className="block text-[10px] text-slate-500">Recommended dose</span>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <strong className="text-xl tabular-nums text-emerald-200">
                  {recommendedDrops > 0 ? `${recommendedDrops} drops` : '—'}
                </strong>
                {recommendedDrops > 0 && (
                  <span className="text-[11px] text-slate-400">
                    delivers{' '}
                    <MilligramTooltip amountMg={recommendedSaltMassMg}>
                      {recommendedSaltMassMg.toFixed(2)} mg
                    </MilligramTooltip>
                    {exactDropsForTarget > 0 ? ` · exact math: ${exactDropsForTarget.toFixed(1)} drops` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <CalibrationInput label="Drops added" value={doseDrops} onChange={setDoseDrops} ariaLabel="Drops added to final water" />
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2">
            <span className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
              Final water ({volumeUnitShortLabel(volumeUnit)})
              <VolumeUnitToggle
                unit={volumeUnit}
                onToggle={onToggleVolumeUnit}
              />
            </span>
            <VolumeInput
              liters={finalLiters}
              unit={volumeUnit}
              onChangeLiters={setDoseLiters}
              ariaLabel={`Final water volume in ${volumeUnitLabel(volumeUnit)}`}
              className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-3">
           <span className="text-xs text-slate-400">
              {finalDrops} drops ×{' '}
              <MilligramTooltip amountMg={mgPerDrop} suffix="/drop">
                {mgPerDrop.toFixed(2)} mg/drop
              </MilligramTooltip>{' '}
              of{' '}
             <strong className="text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>{salt.name}</strong>
           </span>
          <strong className="text-xl tabular-nums text-emerald-200">{resultingPpm.toFixed(2)} mg/L</strong>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
          Keep each mineral concentrate in its own bottle. Add individual concentrates to the final water, especially for calcium, sulfate, bicarbonate, and citrate salts.
        </p>
      </section>
        </>
      )}
      <button
        type="button"
        onClick={() => setShowConcentrateSteps(true)}
        className="recipe-steps-fab fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-xl border border-fuchsia-300/45 bg-fuchsia-600/90 px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-fuchsia-950/40 backdrop-blur transition hover:-translate-y-0.5 hover:bg-fuchsia-500 active:translate-y-0"
        aria-label="Open concentrate recipe steps"
        title="Open concentrate preparation and dosing steps"
      >
        <ListChecks className="h-4 w-4" aria-hidden="true" />
        <span>Recipe steps</span>
      </button>
      {showConcentrateSteps && (
        <ConcentrateRecipeStepsModal
          recipeHandoff={recipeHandoff}
          plan={recipeConcentratePlan}
          volumeUnit={volumeUnit}
          dropsPerMl={dropsPerMl}
          dropperStyle={dropperStyle}
          dropperReferenceDropsPerMl={dropperReferenceDropsPerMl}
          onClose={() => setShowConcentrateSteps(false)}
        />
      )}
    </div>
  );
}

function LotusTipGlyph({ style }: { style: LotusDropperStyle }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`h-4 w-4 shrink-0 ${style === 'round' ? 'text-rose-200' : 'text-cyan-200'}`}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {style === 'round' ? (
        <path d="M8 4.5h8v7.5a4 4 0 0 1-8 0z" />
      ) : (
        <path d="M8 4.5h8v11H8z" />
      )}
    </svg>
  );
}

function LotusDropsSection({
  style,
  onStyleChange,
  straightDropsPerMlInput,
  onStraightDropsPerMlChange,
  onSaveSnapshot,
}: {
  style: LotusDropperStyle;
  onStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMlInput: string;
  onStraightDropsPerMlChange: (value: string) => void;
  onSaveSnapshot: () => void;
}) {
  const [stockVolumeInput, setStockVolumeInput] = useState(String(LOTUS_BOTTLE_VOLUME_ML));
  const [selectedDropperId, setSelectedDropperId] = useState<LotusDropperId>('magnesium');
  const [finishedStockMassInput, setFinishedStockMassInput] = useState('');
  const [showBonusEpsom, setShowBonusEpsom] = useState(false);
  const [brewVolumeMl, setBrewVolumeMl] = useState(LOTUS_BREW_VOLUME_ML);
  const [brewVolumeUnit, setBrewVolumeUnit] = useState<'mL' | 'L' | 'Gal'>('mL');
  const [expandedDropReferences, setExpandedDropReferences] = useState<Record<string, boolean>>({});
  const [storedDiyInputs] = useState(loadDiyConcentrateInputs);
  const [lotusCalibrationState, setLotusCalibrationState] = useState<LotusCalibrationMigration>(
    () => migrateLotusCalibrationInputs(storedDiyInputs.lotusCalibrationInputs ?? {}),
  );
  const lotusCalibrationInputs = lotusCalibrationState.calibrations;
  const exportRef = useRef<HTMLElement>(null);
  const [isSavingImage, setIsSavingImage] = useState(false);

  const stockVolumeMl = Math.max(1, Number(stockVolumeInput) || LOTUS_BOTTLE_VOLUME_ML);
  const straightBaselineDropsPerMl = Math.max(0.1, Number(straightDropsPerMlInput) || LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML);
  const activeDropsPerMl = lotusDropsPerMl(style, straightBaselineDropsPerMl);
  const roundDropsPerMl = lotusDropsPerMl('round', straightBaselineDropsPerMl);
  const straightModelDropsPerMl = lotusDropsPerMl('straight', straightBaselineDropsPerMl);
  const stockPlans = LOTUS_DROPPER_DEFINITIONS
    .filter(dropper => !dropper.isBonus || showBonusEpsom)
    .map(dropper => lotusCalibratedStockPlan(
      dropper,
      style,
      stockVolumeMl,
      straightBaselineDropsPerMl,
      lotusCalibrationInputs[style],
    ));
  const selectedDropper = LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.id === selectedDropperId)
    ?? LOTUS_DROPPER_DEFINITIONS[0];
  const selectedPlan = lotusCalibratedStockPlan(
    selectedDropper,
    style,
    LOTUS_BOTTLE_VOLUME_ML,
    straightBaselineDropsPerMl,
    lotusCalibrationInputs[style],
  );
  const selectedCalibrationRate = lotusMeasuredDropsPerMl(lotusCalibrationInputs[style]);
  const selectedStyleIsCalibrated = selectedCalibrationRate !== null;
  const volumeScaleMl = brewVolumeUnit === 'mL'
    ? 1
    : brewVolumeUnit === 'L'
      ? 1000
      : US_GALLON_IN_LITERS * 1000;
  const volumeUnitLabel = brewVolumeUnit;
  const volumeDisplayValue = brewVolumeMl / volumeScaleMl;
  const volumeDisplayPrecision = brewVolumeUnit === 'mL' ? 0 : brewVolumeUnit === 'L' ? 2 : 3;
  const volumeDisplayText = `${Number(volumeDisplayValue.toFixed(volumeDisplayPrecision))} ${volumeUnitLabel}`;
  const brewVolumeScale = LOTUS_BREW_VOLUME_ML / brewVolumeMl;
  const sourcePpmAtSelectedVolume = selectedPlan.lotusReferenceIonPpmPerDrop * brewVolumeScale;
  const calibratedPpmAtSelectedVolume = selectedPlan.ionPpmPerDrop * brewVolumeScale;
  const sliderMin = 50 / volumeScaleMl;
  const sliderMax = 2000 / volumeScaleMl;
  const sliderStep = 10 / volumeScaleMl;

  useEffect(() => {
    const storedCalibrations: Record<string, LotusDropperCalibration> = {
      ...lotusCalibrationState.legacyInputs,
    };
    for (const calibrationStyle of ['round', 'straight'] as const) {
      const calibration = lotusCalibrationInputs[calibrationStyle];
      if (calibration) storedCalibrations[calibrationStyle] = calibration;
    }
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      lotusCalibrationInputs: storedCalibrations,
    });
  }, [lotusCalibrationInputs, lotusCalibrationState.legacyInputs]);

  const updateLotusCalibration = (
    calibrationStyle: LotusDropperStyle,
    field: 'dropsInput' | 'weightInput',
    value: string,
  ) => {
    setLotusCalibrationState(previous => ({
      ...previous,
      calibrations: {
        ...previous.calibrations,
        [calibrationStyle]: {
          ...(previous.calibrations[calibrationStyle] ?? {
            dropsInput: '',
            weightInput: '',
          }),
          [field]: value,
          style: calibrationStyle,
        },
      },
    }));
  };

  const resolveLotusCalibrationConflict = (
    calibrationStyle: LotusDropperStyle,
    candidateId: string,
  ) => {
    const candidate = lotusCalibrationState.conflicts[calibrationStyle]
      ?.find(item => item.id === candidateId);
    if (!candidate) return;
    setLotusCalibrationState(previous => {
      const legacyInputs = { ...previous.legacyInputs };
      for (const item of previous.conflicts[calibrationStyle] ?? []) {
        delete legacyInputs[item.id];
      }
      return {
        ...previous,
        calibrations: {
          ...previous.calibrations,
          [calibrationStyle]: {
            ...candidate.calibration,
            style: calibrationStyle,
          },
        },
        conflicts: {
          ...previous.conflicts,
          [calibrationStyle]: undefined,
        },
        legacyInputs,
      };
    });
  };

  const assignLotusCalibrationStyle = (
    candidate: LotusCalibrationLegacyCandidate,
    calibrationStyle: LotusDropperStyle,
  ) => {
    const existing = lotusCalibrationInputs[calibrationStyle];
    const hasExistingValues = Boolean(
      existing?.dropsInput.trim() || existing?.weightInput.trim(),
    );
    if (hasExistingValues && !window.confirm(
      `Replace the saved ${calibrationStyle} calibration with the measurement from ${candidate.label}?`,
    )) {
      return;
    }
    setLotusCalibrationState(previous => {
      const legacyInputs = { ...previous.legacyInputs };
      delete legacyInputs[candidate.id];
      return {
        ...previous,
        calibrations: {
          ...previous.calibrations,
          [calibrationStyle]: {
            ...candidate.calibration,
            style: calibrationStyle,
          },
        },
        unassigned: previous.unassigned.filter(item => item.id !== candidate.id),
        legacyInputs,
      };
    });
  };

  const handleSaveLotusImage = async () => {
    if (isSavingImage || !exportRef.current) return;
    setIsSavingImage(true);
    try {
      const { default: html2canvas } = await import('html2canvas');
      const liveControlValues = Array.from(
        exportRef.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select'),
      ).map(control => control instanceof HTMLSelectElement
        ? control.options[control.selectedIndex]?.text ?? ''
        : control.value);
      const canvas = await html2canvas(exportRef.current, {
        backgroundColor: '#101526',
        scale: Math.max(2, window.devicePixelRatio || 1),
        useCORS: true,
        onclone: clonedDocument => {
          clonedDocument.querySelectorAll<HTMLElement>('input, textarea, select').forEach((control, index) => {
            const replacement = clonedDocument.createElement('div');
            replacement.className = control.className;
            replacement.textContent = liveControlValues[index] ?? control.getAttribute('value') ?? control.textContent ?? '';
            replacement.setAttribute('aria-hidden', 'true');
            replacement.style.boxSizing = 'border-box';
            replacement.style.display = 'flex';
            replacement.style.alignItems = 'center';
            replacement.style.justifyContent = 'center';
            replacement.style.textAlign = 'center';
            replacement.style.transform = 'translateY(-3px)';
            replacement.style.height = `${control.getBoundingClientRect().height}px`;
            replacement.style.minHeight = '0';
            replacement.style.paddingTop = '0';
            replacement.style.paddingBottom = '0';
            replacement.style.lineHeight = '1.2';
            control.replaceWith(replacement);
          });
          clonedDocument.querySelectorAll<HTMLElement>('.lotus-export-card').forEach(card => {
            card.style.borderWidth = '2px';
          });
          clonedDocument.querySelectorAll<HTMLElement>('.lotus-export-card button').forEach(button => {
            button.style.textAlign = 'center';
          });
        },
      });
      const link = document.createElement('a');
      link.download = 'DIY Lotus Drops.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      setIsSavingImage(false);
    }
  };

  return (
    <section ref={exportRef} className="space-y-4 rounded-2xl border border-rose-400/25 bg-gradient-to-br from-rose-500/[0.08] via-slate-800/80 to-amber-500/[0.06] p-4 shadow-xl sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-100">
            <FlaskConical className="h-4 w-4 text-rose-300" />
            DIY Lotus Drops
          </div>
           <h2 className="mt-2 text-xl font-semibold text-white">Build an independent mineral dropper system</h2>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-400">
              Prepare four independent Lotus-style concentrates, with an optional fifth bonus concentrate using public ingredient identities and recipe inputs.
             Choose the recipe you prefer from the official instructions, then use its drop counts with
             your finished droppers. This independent model is not affiliated with or endorsed by Lotus
             Coffee Products, and does not claim to reproduce any proprietary manufacturing formula.
          </p>
        </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleSaveLotusImage}
              data-html2canvas-ignore="true"
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300/40 bg-cyan-400/15 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
              title="Save the current concentrate workspace as a reusable session snapshot"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {isSavingImage ? 'Saving…' : 'Save'}
            </button>
            <span className="rounded-full border border-rose-300/25 bg-rose-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-rose-200">
             Independent model
           </span>
          </div>
      </div>
      <div className="hidden">
        <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-3 text-[11px] leading-relaxed text-amber-100/80">
          <div className="font-semibold text-amber-200">What this independent model means</div>
          <p className="mt-1">
            The public Lotus calculator gives recipe inputs and a 0.56 Round/1.00 Straight dose factor.
            Lotus publishes an average 0.04 g Straight-tip drop and a 0.0716 g Round-tip study average.
            We combine those total drop masses with inferred salt mass per drop to estimate each salt-to-water
            ratio. Lotus does not publish the original salt concentrations or hydrate forms, so these bottle
            weights remain estimates. Your measured calibration adjusts per-drop values, not the salt mass
            to weigh; the mg/mL display approximates 1 g water as 1 mL.
          </p>
        </div>
        <div className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Dropper style</div>
              <div className="mt-1 grid grid-cols-2 gap-1 rounded-lg border border-slate-700/60 bg-slate-900/60 p-1">
                {(['round', 'straight'] as LotusDropperStyle[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onStyleChange(option)}
                    aria-pressed={style === option}
                    aria-label={`${option === 'round' ? 'Round' : 'Straight'} dropper style`}
                    className={`group relative rounded-md px-2 py-1.5 text-[10px] font-semibold transition ${
                      style === option
                        ? 'bg-rose-400/15 text-rose-200 ring-1 ring-rose-300/30'
                        : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                    }`}
                  >
                    {option === 'round' ? 'Round' : 'Straight'}
                    <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 w-36 -translate-x-1/2 translate-y-1 overflow-hidden rounded-xl border border-rose-200/30 bg-white p-1 opacity-0 shadow-2xl shadow-slate-950/60 transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                      <img
                        src={option === 'round' ? roundedDropperImage : straightDropperImage}
                        alt={`${option === 'round' ? 'Round' : 'Straight'} dropper`}
                        className="h-28 w-full object-contain"
                      />
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <label>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">Concentrate volume</span>
              <span className="mt-1 flex items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/60 px-2 py-1.5">
                <StableNumberInput
                  min="1"
                  step="1"
                  value={stockVolumeInput}
                  onChange={event => setStockVolumeInput(event.target.value)}
                  className="w-full bg-transparent text-right text-sm font-semibold tabular-nums text-slate-100 outline-none"
                  aria-label="Four-mineral concentrate volume in milliliters"
                />
                <span className="text-xs text-slate-500">mL</span>
              </span>
            </label>
            <label>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                {style === 'round' ? 'Round drops/mL calibration' : 'Straight drops/mL calibration'}
              </span>
              <span className="mt-1 flex items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/60 px-2 py-1.5">
                <StableNumberInput
                  min="0.1"
                  step="0.1"
                  value={style === 'round'
                    ? recipeConcentrateNumber(roundDropsPerMl, 1)
                    : straightDropsPerMlInput}
                  onChange={event => {
                    if (style === 'round') {
                      const roundValue = Number(event.target.value);
                      const roundFactor = lotusDropsPerMl('round', 1);
                      onStraightDropsPerMlChange(
                        Number.isFinite(roundValue) && roundValue > 0
                          ? String(roundValue / roundFactor)
                          : event.target.value,
                      );
                    } else {
                      onStraightDropsPerMlChange(event.target.value);
                    }
                  }}
                  className="w-full bg-transparent text-right text-sm font-semibold tabular-nums text-slate-100 outline-none"
                  aria-label={`${style === 'round' ? 'Round' : 'Straight'} dropper calibration in drops per milliliter`}
                />
                <span className="text-xs text-slate-500">drops/mL</span>
              </span>
            </label>
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
            Calibration guide: measure a known amount such as 1 mL, count the drops it produces with this tip,
            then enter that count. This value controls every drops-per-mL and dose calculation below.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <SummaryMetric label="Active style" value={style === 'round' ? 'Round' : 'Straight'} detail={`${activeDropsPerMl.toFixed(1)} drops/mL`} tone="fuchsia" />
            <SummaryMetric label="Round model" value={`${roundDropsPerMl.toFixed(1)}`} detail="drops/mL" tone="slate" />
            <SummaryMetric label="Straight model" value={`${straightModelDropsPerMl.toFixed(1)}`} detail="drops/mL" tone="slate" />
          </div>
        </div>
      </div>
      <section
        className="rounded-xl border border-amber-300/20 bg-slate-950/25 p-3"
        data-testid="lotus-selected-dropper"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <label className="min-w-[220px] flex-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">Dropper to prepare</span>
            <select
              aria-label="Dropper to prepare"
              data-testid="lotus-dropper-select"
              value={selectedDropperId}
              onChange={event => setSelectedDropperId(event.target.value as LotusDropperId)}
              className="mt-1 w-full rounded-lg border border-slate-700/70 bg-slate-900/75 px-3 py-2 text-sm font-semibold text-slate-100 outline-none focus:border-amber-300/60"
            >
              {LOTUS_DROPPER_DEFINITIONS
                .filter(dropper => !dropper.isBonus || showBonusEpsom)
                .map(dropper => (
                  <option key={dropper.id} value={dropper.id}>
                    {dropper.label}{dropper.isBonus ? ' · Bonus, not Lotus' : ''}
                  </option>
                ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 pt-6 text-[10px] font-semibold text-amber-200">
            <input
              type="checkbox"
              checked={showBonusEpsom}
              onChange={event => {
                const checked = event.target.checked;
                setShowBonusEpsom(checked);
                if (!checked && selectedDropperId === 'bonus-epsom') {
                  setSelectedDropperId('magnesium');
                }
              }}
              className="accent-amber-400"
            />
            Add bonus Epsom
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <strong className="text-slate-100">{selectedPlan.saltName}</strong>
          <span className="text-xs text-slate-400">{selectedPlan.saltFormula}</span>
          <span className="text-xs text-slate-500">· {selectedPlan.hydrationForm}</span>
          {selectedPlan.isBonus && (
            <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
              Bonus · not Lotus
            </span>
          )}
        </div>
        {selectedPlan.isBonus && (
          <p className="mt-2 text-[10px] leading-relaxed text-amber-100/75">
            Optional Epsom concentrate; the Lotus reference is magnesium-matched and does not make this a Lotus product.
          </p>
        )}
      </section>
      <section
        className="rounded-xl border border-rose-300/20 bg-rose-400/[0.05] p-3"
        aria-labelledby="lotus-shared-calibration-title"
        data-testid="lotus-shared-calibration"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="lotus-shared-calibration-title" className="text-sm font-semibold text-rose-100">Dropper calibration</h3>
            <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-400">
              Calibrate each tip style once. Its saved measurement is shared by every Lotus dropper that uses that tip.
              Weigh dispensed water; 1 g is treated as 1 mL.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/60 bg-slate-900/60 p-1" role="group" aria-label="Active Lotus dropper style">
            {(['round', 'straight'] as const).map(option => (
              <button
                key={option}
                type="button"
                onClick={() => onStyleChange(option)}
                aria-pressed={style === option}
                className={`flex min-w-[88px] items-center justify-center rounded-md px-3 py-1.5 text-[10px] font-bold capitalize transition ${
                  style !== option
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                    : option === 'round'
                      ? 'bg-rose-300 text-slate-950 shadow-sm shadow-rose-300/40 ring-2 ring-rose-100'
                      : 'bg-cyan-300 text-slate-950 shadow-sm shadow-cyan-300/40 ring-2 ring-cyan-100'
                }`}
              >
                <span>{option}</span>
              </button>
            ))}
          </div>
        </div>

        {(['round', 'straight'] as const).map(conflictStyle => {
          const candidates = lotusCalibrationState.conflicts[conflictStyle];
          if (!candidates?.length) return null;
          return (
            <div
              key={`conflict-${conflictStyle}`}
              role="alert"
              className="mt-3 rounded-lg border border-amber-300/30 bg-amber-400/[0.08] p-3"
            >
              <p className="text-[11px] font-semibold text-amber-100">
                Saved {conflictStyle} measurements differ. Choose which one to use for all {conflictStyle} droppers.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {candidates.map(candidate => (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => resolveLotusCalibrationConflict(conflictStyle, candidate.id)}
                    className="rounded-md border border-amber-200/25 bg-slate-950/50 px-2.5 py-1.5 text-left text-[10px] text-amber-50 hover:bg-slate-800"
                    aria-label={`Use ${candidate.label} measurement for ${conflictStyle} droppers`}
                  >
                    {candidate.label}: {candidate.calibration.dropsInput || '—'} drops / {candidate.calibration.weightInput || '—'} g
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-amber-100/70">
                The nominal model remains active until you choose a saved measurement.
              </p>
            </div>
          );
        })}

        {lotusCalibrationState.unassigned.length > 0 && (
          <div role="alert" className="mt-3 rounded-lg border border-amber-300/30 bg-amber-400/[0.08] p-3">
            <p className="text-[11px] font-semibold text-amber-100">
              Some saved measurements have no tip style. Assign each one before it can be used.
            </p>
            <div className="mt-2 space-y-2">
              {lotusCalibrationState.unassigned.map(candidate => (
                <div key={candidate.id} className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <span className="text-amber-50">
                    {candidate.label}: {candidate.calibration.dropsInput || '—'} drops / {candidate.calibration.weightInput || '—'} g
                  </span>
                  <div className="flex gap-1.5">
                    {(['round', 'straight'] as const).map(candidateStyle => (
                      <button
                        key={candidateStyle}
                        type="button"
                        onClick={() => assignLotusCalibrationStyle(candidate, candidateStyle)}
                        className="rounded-md border border-amber-200/25 bg-slate-950/50 px-2 py-1 capitalize text-amber-50 hover:bg-slate-800"
                      >
                        Use for {candidateStyle}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {(['round', 'straight'] as const).map(calibrationStyle => {
            const calibration = lotusCalibrationInputs[calibrationStyle];
            const measuredRate = lotusMeasuredDropsPerMl(calibration);
            const estimatedRate = lotusDropsPerMl(calibrationStyle, straightBaselineDropsPerMl);
            const accent = calibrationStyle === 'round'
              ? {
                card: 'border-rose-300/25 bg-rose-400/[0.035]',
                heading: 'text-rose-100',
                inputBorder: 'border-rose-200/15',
                rate: 'text-rose-100',
              }
              : {
                card: 'border-cyan-300/25 bg-cyan-400/[0.035]',
                heading: 'text-cyan-100',
                inputBorder: 'border-cyan-200/15',
                rate: 'text-cyan-100',
              };
            return (
              <div
                key={calibrationStyle}
                className={`rounded-lg border p-2.5 ${accent.card}`}
                data-testid={`lotus-shared-calibration-${calibrationStyle}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className={`flex items-center gap-1.5 text-[11px] font-semibold capitalize ${accent.heading}`}>
                    <LotusTipGlyph style={calibrationStyle} />
                    <span>{calibrationStyle} tip</span>
                  </h4>
                  <span className="text-[9px] uppercase tracking-wider text-slate-500">
                    {style === calibrationStyle ? 'Selected style' : 'Saved for this style'}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <label className={`rounded-md border ${accent.inputBorder} bg-slate-900/55 px-2 py-1.5`}>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-500">Measured drops</span>
                    <StableNumberInput
                      min="1"
                      step="1"
                      value={calibration?.dropsInput ?? ''}
                      onChange={event => updateLotusCalibration(calibrationStyle, 'dropsInput', event.target.value)}
                      placeholder="e.g. 100"
                      className="mt-1 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
                      aria-label={`${calibrationStyle} tip measured number of drops`}
                      data-testid={`input-lotus-calibration-drops-${calibrationStyle}`}
                    />
                  </label>
                  <label className={`rounded-md border ${accent.inputBorder} bg-slate-900/55 px-2 py-1.5`}>
                    <span className="block text-[9px] uppercase tracking-wider text-slate-500">Water weight (g)</span>
                    <StableNumberInput
                      min="0.01"
                      step="0.01"
                      value={calibration?.weightInput ?? ''}
                      onChange={event => updateLotusCalibration(calibrationStyle, 'weightInput', event.target.value)}
                      placeholder="e.g. 5"
                      className="mt-1 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
                      aria-label={`${calibrationStyle} tip calibration water weight in grams`}
                      data-testid={`input-lotus-calibration-weight-${calibrationStyle}`}
                    />
                  </label>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-slate-500">Rate used when {calibrationStyle} is selected</span>
                  <strong className={`font-semibold tabular-nums ${accent.rate}`}>
                    {measuredRate === null
                      ? `${estimatedRate.toFixed(1)} drops/mL · estimate`
                      : `${measuredRate.toFixed(1)} drops/mL · calibrated`}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="space-y-3 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.035] p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-cyan-100">Brew-water volume</h3>
            <p className="mt-0.5 text-[10px] text-slate-400">Adjusts the ppm-per-drop reference only.</p>
          </div>
          <strong className="text-sm tabular-nums text-cyan-100" data-testid="lotus-brew-volume-value">
            {volumeDisplayText}
          </strong>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/35 p-1" role="group" aria-label="Lotus brew volume units">
            {(['mL', 'L', 'Gal'] as const).map(unit => (
              <button
                key={unit}
                type="button"
                aria-pressed={brewVolumeUnit === unit}
                onClick={() => setBrewVolumeUnit(unit)}
                className={`rounded-md px-3 py-1 text-[10px] font-semibold transition ${
                  brewVolumeUnit === unit
                    ? 'bg-cyan-300/20 text-cyan-100 ring-1 ring-cyan-200/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Reset brew volume"
            onClick={() => {
              setBrewVolumeMl(LOTUS_BREW_VOLUME_ML);
              setBrewVolumeUnit('mL');
            }}
            className="rounded-lg border border-slate-600/70 bg-slate-900/60 px-3 py-1.5 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-200/40 hover:text-cyan-100"
          >
            Reset to 450 mL
          </button>
        </div>
        <input
          type="range"
          aria-label="Final brewing water volume"
          aria-valuetext={volumeDisplayText}
          data-testid="lotus-brew-volume-slider"
          min={sliderMin}
          max={sliderMax}
          step={sliderStep}
          value={volumeDisplayValue}
          onChange={event => setBrewVolumeMl(Number(event.target.value) * volumeScaleMl)}
          className="h-2 w-full cursor-pointer accent-cyan-300"
        />
        <div className="flex justify-between text-[9px] tabular-nums text-slate-500">
          <span>50 mL</span>
          <span>2 L</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2" data-testid={`lotus-per-drop-summary-${selectedPlan.id}`}>
          <div
            className="rounded-lg border border-slate-700/70 bg-slate-950/35 p-2.5"
            data-testid="lotus-fixed-reference"
          >
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              {selectedPlan.isBonus ? 'Mg-matched Lotus reference' : 'Lotus source reference'}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-slate-100">
              +{sourcePpmAtSelectedVolume.toFixed(3)} ppm {ION_MAP[selectedPlan.ionId].name} / drop
            </div>
            <div className="mt-0.5 text-[9px] text-slate-500">Source model · {volumeDisplayText} final water</div>
          </div>
          <div
            className="rounded-lg border border-cyan-300/25 bg-cyan-400/[0.06] p-2.5"
            data-testid="lotus-calibrated-ppm-per-drop"
          >
            <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/75">
              Your {style} dropper · {selectedCalibrationRate === null ? 'estimate' : 'calibrated'}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-cyan-100">
              +{calibratedPpmAtSelectedVolume.toFixed(3)} ppm {ION_MAP[selectedPlan.ionId].name} / drop
            </div>
            <div className="mt-0.5 text-[9px] text-slate-500">
              {selectedPlan.dropsPerMl.toFixed(1)} drops/mL · {volumeDisplayText} final water
            </div>
          </div>
        </div>
        <p className="text-[9px] leading-relaxed text-slate-500">
          The source reference is fixed to Lotus’s published model; calibration changes only your per-drop estimate.
          Lotus’s homemade stock ratio and hydrate are estimates, not published specifications.
        </p>
      </section>
      <LotusInlineStockPreparation
        dropper={selectedDropper}
        style={style}
        isCalibrated={selectedStyleIsCalibrated}
        massInput={finishedStockMassInput}
        onMassInputChange={setFinishedStockMassInput}
      />
      <div className="hidden" aria-hidden="true">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <h2 className="text-base font-semibold text-slate-100">Concentrates</h2>
         <div className="flex flex-wrap items-center gap-2">
           <span className="text-[11px] text-slate-500">{showBonusEpsom ? '5 droppers' : '4 independent droppers'}</span>
           <label className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-200">
             <input
               type="checkbox"
               checked={showBonusEpsom}
               onChange={event => setShowBonusEpsom(event.target.checked)}
               className="accent-amber-400"
             />
             Add bonus Epsom
           </label>
         </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {stockPlans.map(plan => {
          const salt = SALTS.find(item => item.id === plan.saltId);
          const saltColors = salt ? getSaltColorTokens(salt) : null;
          return (
            <article
              key={plan.id}
              className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-4"
              style={{
                ...(salt ? saltVisualStyle(salt) : {}),
                borderWidth: '1px',
                boxShadow: 'none',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[color:var(--salt-primary)]"
                    style={saltColors ? {
                      '--salt-primary': saltColors.primary,
                      borderColor: saltColors.border,
                      backgroundColor: saltColors.primarySoft,
                    } as CSSProperties : undefined}
                  >
                    <Droplet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                     <div className="flex flex-wrap items-center gap-1.5">
                       <div className="text-sm font-semibold text-[color:var(--salt-primary)]" style={saltColors ? { '--salt-primary': saltColors.primary } as CSSProperties : undefined}>{plan.label} Dropper</div>
                       {plan.isBonus && (
                         <span className="rounded-full border border-amber-300/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
                           Bonus · not Lotus
                         </span>
                       )}
                     </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                      <span>{plan.saltName} ·</span>
                      {salt ? <SaltIonBadges salt={salt} /> : <span>{plan.saltFormula}</span>}
                      <span>· {plan.hydrationForm}</span>
                    </div>
                  </div>
                </div>
              </div>
               {plan.isBonus && (
                 <div className="mt-3 rounded-lg border border-amber-300/25 bg-amber-400/[0.08] px-3 py-2 text-[10px] leading-relaxed text-amber-100/80">
                   This concentrate is not part of the Lotus lineup. It is an optional bonus Epsom concentrate suggested by you for extra sulfate/brightness.
                 </div>
               )}
               <div className="mt-3 grid grid-cols-2 gap-2">
                  <SummaryMetric label="Estimated stock strength" value={`${plan.saltMgPerMl.toFixed(3)} mg/mL`} detail={plan.saltName} tone="fuchsia" />
                  <SummaryMetric label="Estimated salt to weigh" value={`${plan.saltMassG.toFixed(3)} g`} detail={`for ${stockVolumeMl.toFixed(1)} g water`} tone="sky" />
              </div>
              <div className="mt-3 rounded-lg border border-slate-700/60 bg-slate-900/35 p-2">
                <label className="block max-w-xs">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500">Concentrate volume (mL)</span>
                  <StableNumberInput
                    min="1"
                    step="1"
                    value={stockVolumeInput}
                    onChange={event => setStockVolumeInput(event.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-700/60 bg-slate-900/60 px-2 py-1.5 text-sm font-semibold text-slate-100 outline-none"
                    aria-label={`${plan.label} concentrate volume in milliliters`}
                  />
                </label>
              </div>
               {salt && (() => {
                 const isExpanded = Boolean(expandedDropReferences[plan.id]);
                 const referenceTableId = `lotus-drop-reference-table-${plan.id}`;
                  const measuredDropsPerMl = lotusMeasuredDropsPerMl(lotusCalibrationInputs[style]);
                 return (
                    <section
                      className="mt-3 rounded-lg border border-cyan-300/20 bg-cyan-400/[0.05] p-2.5"
                      data-testid={`lotus-per-drop-summary-${plan.id}`}
                      aria-labelledby={`lotus-per-drop-title-${plan.id}`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h4 id={`lotus-per-drop-title-${plan.id}`} className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/90">
                          Per drop into {LOTUS_BREW_VOLUME_ML} mL final water
                        </h4>
                        <span className="text-[9px] capitalize text-slate-500">{style} tip selected</span>
                      </div>
                      <div className="mt-2 overflow-x-auto rounded-md border border-slate-700/60">
                        <table className="w-full min-w-[360px] table-fixed text-left text-[10px]">
                          <thead className="bg-slate-900/70 text-[9px] uppercase tracking-wider text-slate-500">
                            <tr>
                              <th scope="col" className="w-[36%] px-2 py-1.5 font-semibold">Basis</th>
                              <th scope="col" className="w-[36%] px-2 py-1.5 font-semibold">Ion contribution</th>
                              <th scope="col" className="w-[28%] px-2 py-1.5 text-right font-semibold">
                                <span className="block">Salt dose</span>
                                <span className="block text-[8px] font-normal normal-case tracking-normal text-slate-400">{plan.saltFormula} · {plan.hydrationForm}</span>
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            <tr data-testid={`lotus-drop-lotus-${plan.id}`}>
                              <th scope="row" className="px-2 py-1.5 font-semibold text-slate-300">
                                <span className="block">{plan.isBonus ? 'Mg-matched Lotus reference' : 'Fixed Lotus reference'}</span>
                                <span className="block text-[9px] font-normal capitalize text-slate-500">Based on {style} source-drop model</span>
                              </th>
                              <td className="px-2 py-1.5 font-semibold tabular-nums text-cyan-100">
                                +{plan.lotusReferenceIonPpmPerDrop.toFixed(3)} ppm {plan.saltName}
                              </td>
                              <td className="px-2 py-1.5 text-right font-semibold tabular-nums text-slate-200">
                                <MilligramTooltip amountMg={plan.lotusReferenceSaltMgPerDrop} suffix="/drop">
                                  ~{plan.lotusReferenceSaltMgPerDrop.toFixed(3)} mg
                                </MilligramTooltip>
                              </td>
                            </tr>
                            <tr data-testid={`lotus-drop-user-${plan.id}`}>
                              <th scope="row" className="px-2 py-1.5 font-semibold text-slate-300">
                                <span className="block">Your {style} dropper</span>
                                <span className="block text-[9px] font-normal text-slate-500">
                                  {plan.dropsPerMl.toFixed(1)} drops/mL · {measuredDropsPerMl === null ? 'estimate' : 'calibrated'}
                                </span>
                              </th>
                              <td className="px-2 py-1.5 font-semibold tabular-nums text-cyan-100">
                                +{plan.ionPpmPerDrop.toFixed(3)} ppm {plan.saltName}
                              </td>
                              <td className="px-2 py-1.5 text-right font-semibold tabular-nums text-slate-200">
                                <MilligramTooltip amountMg={plan.saltMgPerDrop} suffix="/drop">
                                  ~{plan.saltMgPerDrop.toFixed(3)} mg
                                </MilligramTooltip>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <p className="mt-2 text-[9px] leading-relaxed text-slate-500">
                        The Lotus row uses the published ion model and selected tip style. Salt mass is estimated because Lotus does not publish its stock ratios or hydration forms; your row also uses your measured drop rate when available.
                        {plan.isBonus && ' The Epsom reference only matches Lotus’s magnesium contribution; Epsom is not a Lotus product.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setExpandedDropReferences(previous => ({
                          ...previous,
                          [plan.id]: !previous[plan.id],
                        }))}
                        aria-expanded={isExpanded}
                        aria-controls={referenceTableId}
                        data-testid={`button-lotus-drop-reference-${plan.id}`}
                        className="mt-2 flex w-full items-center justify-between border-t border-slate-700/50 pt-2 text-left text-[10px] font-semibold text-cyan-200/80 hover:text-cyan-100"
                      >
                        <span>{isExpanded ? 'Hide' : 'Show'} 1–10 drop cumulative values</span>
                        <span aria-hidden="true">{isExpanded ? '−' : '+'}</span>
                      </button>
                     {isExpanded && (
                       <div id={referenceTableId}>
                         <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                            Cumulative contribution from your current dropper in {LOTUS_BREW_VOLUME_ML} mL of final water.
                         </p>
                         <div className="mt-2 overflow-hidden rounded-md border border-slate-700/60">
                           <table className="w-full text-left text-[10px]">
                             <thead className="bg-slate-900/70 text-[9px] uppercase tracking-wider text-slate-500">
                               <tr>
                                 <th scope="col" className="px-2 py-1.5 font-semibold">Drops</th>
                                 <th scope="col" className="px-2 py-1.5 text-right font-semibold">Salt added</th>
                                 <th scope="col" className="px-2 py-1.5 text-right font-semibold">{ION_MAP[plan.ionId].name} ppm</th>
                               </tr>
                             </thead>
                             <tbody className="divide-y divide-slate-800/80">
                               {Array.from({ length: 10 }, (_, index) => {
                                 const drops = index + 1;
                                 return (
                                   <tr key={drops} className={drops === 1 ? 'bg-cyan-400/[0.06]' : undefined}>
                                     <th scope="row" className="px-2 py-1 font-semibold tabular-nums text-slate-300">
                                       {drops}
                                       {drops === 1 && <span className="ml-1 font-normal text-cyan-200/70">(+1)</span>}
                                     </th>
                                     <td className="px-2 py-1 text-right tabular-nums text-slate-400">
                                        <MilligramTooltip amountMg={drops * plan.saltMgPerDrop}>
                                          {(drops * plan.saltMgPerDrop).toFixed(3)} mg
                                        </MilligramTooltip>
                                     </td>
                                     <td className="px-2 py-1 text-right font-semibold tabular-nums text-cyan-100">
                                       +{(drops * plan.ionPpmPerDrop).toFixed(3)}
                                     </td>
                                   </tr>
                                 );
                               })}
                             </tbody>
                           </table>
                         </div>
                       </div>
                     )}
                    </section>
                 );
               })()}
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                <strong className="text-slate-200">Tare the bottle and weigh {stockVolumeMl.toFixed(1)} g of distilled/RO water.</strong>
                 Add <strong className="text-slate-200">{plan.saltMassG.toFixed(3)} g</strong> of {plan.hydrationForm} {plan.saltName}, then dissolve completely.
                The water number is a mass target—not {stockVolumeMl.toFixed(1)} mL of water and not the total solution weight.
                The selected {style} model contributes about {plan.dropsPerMl.toFixed(1)} drops/mL;
                calibrate the finished concentrate dropper before relying on whole-drop dosing.
              </p>
              <div className="mt-2 text-[10px] text-slate-600">
                 Salt-mass estimate uses Lotus's 0.04 g Straight and 0.0716 g Round average drop weights plus its 0.56 dose factor. Exact salt concentrations and hydrates are not public; mg/mL display assumes about 1 g water ≈ 1 mL. Calibration changes per-drop values only.
              </div>
            </article>
          );
        })}
      </div>
      </div>
      <p className="text-[10px] leading-relaxed text-slate-500">
        Sources:{' '}
        <a className="text-rose-300 underline decoration-rose-300/40 underline-offset-2 hover:text-rose-200" href="https://lotuscoffeeproducts.com/pages/product-instructions" target="_blank" rel="noreferrer">
          Public recipe calculator source
        </a>
        {' · '}
        <a className="text-rose-300 underline decoration-rose-300/40 underline-offset-2 hover:text-rose-200" href="https://lotuscoffeeproducts.com/products/lotus-water-1" target="_blank" rel="noreferrer">
          Ingredient source
        </a>
        {' · '}
        <a className="text-rose-300 underline decoration-rose-300/40 underline-offset-2 hover:text-rose-200" href="https://lotuscoffeeproducts.com/blogs/lotus-blog/precision-brewing-an-exploration-of-dropper-variability-in-making-water-for-coffee" target="_blank" rel="noreferrer">
          Round-tip drop-weight study
        </a>
        {' · '}
        <a className="text-rose-300 underline decoration-rose-300/40 underline-offset-2 hover:text-rose-200" href="https://lotuscoffeeproducts.com/products/precision-dropper-straight-tipped" target="_blank" rel="noreferrer">
          Straight-tip drop-weight reference
        </a>
      </p>
    </section>
  );
}

function DropperReferenceCard({
  referenceStyle,
  onStyleChange,
  straightDropsPerMl,
  authoritativeDropsPerMl,
}: {
  referenceStyle: LotusDropperStyle;
  onStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMl: number;
  authoritativeDropsPerMl: number;
}) {
  const straightReferenceDropsPerMl = lotusDropsPerMl('straight', straightDropsPerMl);
  const roundReferenceDropsPerMl = lotusDropsPerMl('round', straightDropsPerMl);
  const activeDropsPerMl = lotusDropsPerMl(referenceStyle, straightDropsPerMl);
  const safeAuthoritativeDropsPerMl = Number.isFinite(authoritativeDropsPerMl) && authoritativeDropsPerMl > 0
    ? authoritativeDropsPerMl
    : straightReferenceDropsPerMl;

  return (
    <section
      className="rounded-2xl border border-cyan-300/20 bg-slate-800/70 p-4 shadow-xl sm:p-5"
      aria-labelledby="dropper-reference-title"
      data-testid="card-dropper-reference"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-400/[0.08] text-cyan-200">
            <Droplet className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="dropper-reference-title" className="text-sm font-semibold text-slate-100">Dropper reference</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Choose the shape of your dropper tip.</p>
          </div>
        </div>
        <span className="rounded-full border border-cyan-300/20 bg-cyan-400/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">
          Informational
        </span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Dropper style</div>
          <div
            className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-slate-700/60 bg-slate-900/60 p-1"
            role="group"
            aria-label="Dropper reference style"
          >
            {(['round', 'straight'] as LotusDropperStyle[]).map(option => (
              <button
                key={option}
                type="button"
                onClick={() => onStyleChange(option)}
                aria-label={`${option === 'round' ? 'Round' : 'Straight'} dropper reference`}
                aria-pressed={referenceStyle === option}
                data-testid={`button-dropper-reference-${option}`}
                className={`group relative rounded-md px-2 py-1.5 text-[10px] font-semibold transition ${
                  referenceStyle === option
                    ? 'bg-cyan-400/15 text-cyan-100 ring-1 ring-cyan-300/30'
                    : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                }`}
              >
                {option === 'round' ? 'Round' : 'Straight'}
                <span className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 w-36 -translate-x-1/2 translate-y-1 overflow-hidden rounded-xl border border-cyan-200/30 bg-white p-1 opacity-0 shadow-2xl shadow-slate-950/60 transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                  <img
                    src={option === 'round' ? roundedDropperImage : straightDropperImage}
                    alt={`${option === 'round' ? 'Round' : 'Straight'} dropper`}
                    className="h-28 w-full object-contain"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-cyan-300/20 bg-cyan-400/[0.05] px-3 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">Active measurement</div>
          <div className="mt-1 flex items-baseline gap-2" data-testid="text-dropper-reference-active-measurement">
            <strong className="text-lg font-semibold tabular-nums text-cyan-100">
              {referenceStyle === 'round' ? 'Round' : 'Straight'}
            </strong>
            <span className="text-sm font-semibold tabular-nums text-cyan-200">{activeDropsPerMl.toFixed(1)} drops/mL</span>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            Reference only; the current calibrated dose remains {safeAuthoritativeDropsPerMl.toFixed(1)} drops/mL.
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <SummaryMetric label="Round reference" value={roundReferenceDropsPerMl.toFixed(1)} detail="drops/mL" tone="slate" />
        <SummaryMetric label="Straight reference" value={straightReferenceDropsPerMl.toFixed(1)} detail="drops/mL" tone="sky" />
      </div>
    </section>
  );
}

function LegacyRecipeConcentrateBuilder({
  handoff,
  volumeUnit,
  dropsPerMl,
  dropperStyle,
  onDropperStyleChange,
  straightDropsPerMl,
  restoredPlan,
  onToggleVolumeUnit,
  onClear,
  onPlanChange,
}: {
  handoff: ConcentrateRecipeHandoff;
  volumeUnit: VolumeUnit;
  dropsPerMl: number;
  dropperStyle: LotusDropperStyle;
  onDropperStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMl: number;
  restoredPlan: ConcentratePlanSnapshot | null;
  onToggleVolumeUnit: () => void;
  onClear: () => void;
  onPlanChange: (plan: ConcentratePlanSnapshot) => void;
}) {
  const [strengthInput, setStrengthInput] = useState('500');
  const [stockStrategy, setStockStrategy] = useState<'gh-kh' | 'all-in-one' | 'individual'>('gh-kh');
  const [stockStrengthInputs, setStockStrengthInputs] = useState<Record<string, string>>({
    hardness: '500',
    alkalinity: '500',
    citrate: '500',
    'all-in-one': '500',
  });
  const [stockVolumeInputs, setStockVolumeInputs] = useState<Record<string, string>>({
    hardness: '100',
    alkalinity: '100',
    citrate: '100',
    'all-in-one': '100',
  });
  const [measuredDropsPerMlInput, setMeasuredDropsPerMlInput] = useState('');
  const [finalVolumeInputs, setFinalVolumeInputs] = useState(() =>
    createVolumeInputValues(String(handoff.finalLiters)),
  );
  const finalVolumeInput = finalVolumeInputs[volumeUnit];
  const updateFinalVolume = (value: string) => {
    setFinalVolumeInputs(previous => updateVolumeInputValue(previous, volumeUnit, value));
  };

  const strength = Math.max(0, Number(strengthInput) || 0);
  const allInOneStockVolumeMl = Math.max(0, Number(stockVolumeInputs['all-in-one'] ?? '100') || 0);
  const groupVolumeMlFor = (group: { id: string }) =>
    Math.max(0, Number(stockVolumeInputs[group.id] ?? '100') || 0);
  const saltTargets = Object.fromEntries(
    Object.entries(handoff.salts).map(([saltId, entry]) => [saltId, num(entry.target)]),
  );
  const formIdxBySaltId = Object.fromEntries(
    Object.entries(handoff.salts).map(([saltId, entry]) => [saltId, entry.formIdx]),
  );
  const compatibleStockGroups = splitIntoStockGroups(saltTargets);
  const activeSaltIds = Object.entries(saltTargets)
    .filter(([, target]) => target > 0)
    .map(([saltId]) => saltId);
  const individualStockGroups = compatibleStockGroups.flatMap(group =>
    group.saltIds.map(saltId => {
      const salt = SALTS.find(item => item.id === saltId);
      return {
        ...group,
        id: `salt:${saltId}`,
        name: `${salt?.name ?? 'Salt'} Stock`,
        saltIds: [saltId],
      };
    }),
  );
  const allInOneStockGroups = activeSaltIds.length > 0
    ? [{
        id: 'all-in-one',
        name: 'All-in-one Stock',
        saltIds: activeSaltIds,
        color: 'violet' as const,
      }]
    : [];
  const stockGroups = stockStrategy === 'all-in-one'
    ? allInOneStockGroups
    : stockStrategy === 'individual'
    ? individualStockGroups
    : compatibleStockGroups;
  const groupTargetsFor = (group: { saltIds: string[] }) => Object.fromEntries(
    group.saltIds.map(saltId => [saltId, saltTargets[saltId] ?? 0]),
  );
  const groupFormsFor = (group: { saltIds: string[] }) => Object.fromEntries(
    group.saltIds.map(saltId => [saltId, formIdxBySaltId[saltId] ?? 0]),
  );
  const maxSafeStrengthFor = (groups: Array<{ id: string; saltIds: string[] }>, allInOne = false) =>
    groups.length > 0
      ? Math.min(...groups.map(group => findRecommendedAllInOneConcentrateStrength(
          groupTargetsFor(group),
          undefined,
          groupFormsFor(group),
          { stockVolumeMl: groupVolumeMlFor(group) },
        )))
      : null;
  const maxSafeStrengthByStrategy = {
    'gh-kh': maxSafeStrengthFor(compatibleStockGroups),
    'all-in-one': maxSafeStrengthFor(allInOneStockGroups, true),
    individual: maxSafeStrengthFor(individualStockGroups),
  };
  const maxSafeStrength = maxSafeStrengthByStrategy[stockStrategy];
  const groupStrengthFor = (group: { id: string }) => stockStrategy === 'all-in-one'
    ? strength
    : Math.max(0, Number(stockStrengthInputs[group.id] ?? '500') || 0);
  const groupMaxSafeStrengthFor = (group: { id: string; saltIds: string[] }) =>
    group.id === 'all-in-one'
      ? findRecommendedAllInOneConcentrateStrength(
          groupTargetsFor(group),
          undefined,
          groupFormsFor(group),
          { stockVolumeMl: groupVolumeMlFor(group) },
        )
      : findStrongestSafeConcentrateStrength(
          groupTargetsFor(group),
          undefined,
          groupFormsFor(group),
          { stockVolumeMl: groupVolumeMlFor(group) },
        );
  const limitingConstraint = findConcentrateLimitingConstraint(
    saltTargets,
    formIdxBySaltId,
    undefined,
    { stockVolumeMl: allInOneStockVolumeMl },
  );
  const finalLiters = volumeToLiters(finalVolumeInput, volumeUnit);
  const measuredDropsPerMl = Number(measuredDropsPerMlInput);
  const hasMeasuredDropsPerMl = Number.isFinite(measuredDropsPerMl) && measuredDropsPerMl > 0;
  const assumedDropsPerMl = lotusDropsPerMl(dropperStyle, straightDropsPerMl);
  const activeDropsPerMl = hasMeasuredDropsPerMl ? measuredDropsPerMl : assumedDropsPerMl;
  const allInOneStrengthIsSafe = (
    stockStrategy !== 'all-in-one'
    || (strength > 0 && strength <= (maxSafeStrengthByStrategy['all-in-one'] ?? 0))
  );
  const dropEquivalents = computeRecipeConcentrateDropEquivalents({
    saltTargets,
    formIdxBySaltId,
    strength: allInOneStrengthIsSafe && stockStrategy === 'all-in-one' ? strength : 0,
    stockVolumeMl: allInOneStockVolumeMl,
    dropsPerMl: activeDropsPerMl,
    finalLiters,
  });
  const allInOneWarnings = stockStrategy === 'all-in-one' && strength > 0
    ? checkConcentrate(strength, saltTargets, formIdxBySaltId, allInOneStockVolumeMl)
    : [];
  const doseReferenceLiters = volumeUnit === 'gallons' ? US_GALLON_IN_LITERS : 1;
  const doseReferenceLabel = volumeUnit === 'gallons' ? '1 US gallon' : '1 L';
  const doseMlPerLiter = strength > 0 ? allInOneStockVolumeMl / strength : 0;
  const doseMlPerReference = doseMlPerLiter * doseReferenceLiters;
  const stockStrategyDetails = stockStrategy === 'all-in-one'
    ? {
        label: 'All-in-one',
        helper: 'Every active salt shares one bottle.',
      }
    : stockStrategy === 'individual'
    ? {
        label: 'Separate salts',
        helper: 'One bottle per active salt.',
      }
    : {
        label: 'GH + KH',
        helper: 'Use separate bottles for compatible groups.',
      };
  const planGroupSignature = stockGroups
    .map(group => `${group.id}:${group.saltIds.join(',')}`)
    .join('|');
  const planVolumeSignature = Object.entries(stockVolumeInputs)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([groupId, volume]) => `${groupId}:${volume}`)
    .join('|');
  const planStrengthSignature = Object.entries(stockStrengthInputs)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([groupId, groupStrength]) => `${groupId}:${groupStrength}`)
    .join('|');
  const planFormSignature = Object.entries(formIdxBySaltId)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([saltId, formIndex]) => `${saltId}:${formIndex}`)
    .join('|');

  useEffect(() => {
    const initialAllInOneStrength = allInOneStockGroups.length > 0
      ? findRecommendedAllInOneConcentrateStrength(
        groupTargetsFor(allInOneStockGroups[0]),
        undefined,
        groupFormsFor(allInOneStockGroups[0]),
        { stockVolumeMl: 100 },
      )
      : 1;
    const initialStockStrengths = Object.fromEntries(
      compatibleStockGroups.map(group => [
        group.id,
        String(findStrongestSafeConcentrateStrength(
          groupTargetsFor(group),
          undefined,
          groupFormsFor(group),
        )),
      ]),
    );
    const restored = restoredPlan && restoredPlan.strategy
      ? restoredPlan
      : null;
    setStrengthInput(restored ? String(restored.strength) : String(initialAllInOneStrength));
    setStockStrategy(restored?.strategy ?? 'gh-kh');
    setStockStrengthInputs(restored
      ? Object.fromEntries(restored.groups.map(group => [group.id, String(group.strength)]))
      : {
          hardness: initialStockStrengths.hardness ?? '1',
          alkalinity: initialStockStrengths.alkalinity ?? '1',
          citrate: initialStockStrengths.citrate ?? '1',
          'all-in-one': String(initialAllInOneStrength),
        });
    setStockVolumeInputs(restored
      ? Object.fromEntries(restored.groups.map(group => [group.id, String(group.volumeMl)]))
      : {
          hardness: '100',
          alkalinity: '100',
          citrate: '100',
          'all-in-one': '100',
        });
    setMeasuredDropsPerMlInput(
      restored?.measuredDropsPerMl != null ? String(restored.measuredDropsPerMl) : '',
    );
    const restoredLiters = restored?.finalLiters && restored.finalLiters > 0
      ? restored.finalLiters
      : handoff.finalLiters;
    setFinalVolumeInputs(previous => ({ ...previous, liters: String(restoredLiters) }));
  }, [handoff]);

  useEffect(() => {
    onPlanChange({
      strategy: stockStrategy,
      strategyLabel: stockStrategyDetails.label,
      strength,
      physicalSaltPpmPerDropInput: null,
      maxSafeStrength,
        dropperStyle,
        straightDropsPerMl,
        measuredDropsPerMl: hasMeasuredDropsPerMl ? measuredDropsPerMl : null,
        activeDropsPerMl,
        finalLiters,
        totalSaltMgPerMl: dropEquivalents.totalSaltMgPerMl,
        totalSaltMgPerDrop: dropEquivalents.totalSaltMgPerDrop,
        saltEquivalentPpmPerDrop: dropEquivalents.saltEquivalentPpmPerDrop,
        dropsPerLiter: dropEquivalents.dropsPerLiter,
        batchDrops: dropEquivalents.batchDrops,
      groups: stockGroups.map(group => ({
        id: group.id,
        name: group.name.replace(/ Stock$/, ' Concentrate'),
        volumeMl: Math.max(0, Number(stockVolumeInputs[group.id] ?? '100') || 0),
        strength: groupStrengthFor(group),
        maxSafeStrength: groupMaxSafeStrengthFor(group),
        saltIds: [...group.saltIds],
      })),
    });
  }, [
    maxSafeStrength,
    activeDropsPerMl,
    dropperStyle,
    finalLiters,
    hasMeasuredDropsPerMl,
    measuredDropsPerMl,
    onPlanChange,
    planGroupSignature,
    planVolumeSignature,
    planStrengthSignature,
    planFormSignature,
    dropEquivalents.batchDrops,
    dropEquivalents.dropsPerLiter,
    dropEquivalents.saltEquivalentPpmPerDrop,
    dropEquivalents.totalSaltMgPerDrop,
    dropEquivalents.totalSaltMgPerMl,
    stockStrategy,
    stockStrategyDetails.label,
    strength,
    straightDropsPerMl,
  ]);

  const groupTone: Record<StockGroup['color'], {
    border: string;
    badge: string;
    accent: string;
  }> = {
    sky: {
      border: 'border-sky-400/25',
      badge: 'border-sky-300/25 bg-sky-400/10 text-sky-200',
      accent: 'text-sky-200',
    },
    violet: {
      border: 'border-violet-400/25',
      badge: 'border-violet-300/25 bg-violet-400/10 text-violet-200',
      accent: 'text-violet-200',
    },
    amber: {
      border: 'border-amber-400/25',
      badge: 'border-amber-300/25 bg-amber-400/10 text-amber-200',
      accent: 'text-amber-200',
    },
  };

  return (
    <>
      <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-slate-800/70 to-violet-500/10 p-5 shadow-xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-fuchsia-200/70">Plan</div>
            <h2 className="truncate text-lg font-semibold text-white">{handoff.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-slate-600/70 bg-slate-900/40 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white"
          >
            Clear imported recipe
          </button>
        </div>
      </section>
      <section className="rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/[0.08] via-slate-800/80 to-indigo-500/[0.08] p-4 shadow-xl sm:p-6">
        <StepHeading number="1" title="Plan" icon={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />} />
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {[
            {
              value: 'gh-kh' as const,
              label: 'GH + KH',
              badge: 'Recommended',
              maxSafeStrength: maxSafeStrengthByStrategy['gh-kh'],
              glyph: <Gauge className="h-5 w-5" aria-hidden="true" />,
              activeClass: 'border-sky-300/60 bg-sky-400/[0.12] ring-1 ring-sky-300/30',
              glyphClass: 'border-sky-300/30 bg-sky-400/15 text-sky-200',
              badgeClass: 'border-sky-300/25 bg-sky-400/10 text-sky-200',
            },
            {
              value: 'all-in-one' as const,
              label: 'All-in-one',
              badge: 'Easy',
              maxSafeStrength: maxSafeStrengthByStrategy['all-in-one'],
              glyph: <FlaskConical className="h-5 w-5" aria-hidden="true" />,
              activeClass: 'border-violet-300/60 bg-violet-400/[0.12] ring-1 ring-violet-300/30',
              glyphClass: 'border-violet-300/30 bg-violet-400/15 text-violet-200',
              badgeClass: 'border-violet-300/25 bg-violet-400/10 text-violet-200',
            },
            {
              value: 'individual' as const,
              label: 'Separate salts',
              badge: 'Advanced',
              maxSafeStrength: maxSafeStrengthByStrategy.individual,
              glyph: <Layers className="h-5 w-5" aria-hidden="true" />,
              activeClass: 'border-amber-300/60 bg-amber-400/[0.12] ring-1 ring-amber-300/30',
              glyphClass: 'border-amber-300/30 bg-amber-400/15 text-amber-200',
              badgeClass: 'border-amber-300/25 bg-amber-400/10 text-amber-200',
            },
          ].map(option => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setStockStrategy(option.value);
                if (option.value === 'all-in-one' && maxSafeStrengthByStrategy['all-in-one'] != null) {
                  setStrengthInput(String(maxSafeStrengthByStrategy['all-in-one']));
                }
              }}
              aria-pressed={stockStrategy === option.value}
              className={`rounded-2xl border p-3 text-left transition hover:-translate-y-0.5 hover:border-slate-500/80 ${
                stockStrategy === option.value
                  ? option.activeClass
                  : 'border-slate-700/60 bg-slate-950/25 hover:bg-slate-900/50'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${option.glyphClass}`}>
                  {option.glyph}
                </span>
                <span className={`rounded-full border px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] ${option.badgeClass}`}>
                  {option.badge}
                </span>
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-100">{option.label}</div>
              {option.maxSafeStrength != null && (
                <div className="mt-2 text-[10px] font-semibold tabular-nums text-emerald-300/80">
                  {option.value === 'all-in-one' ? 'Recommended' : 'Max'} ×{option.maxSafeStrength}
                </div>
              )}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {stockStrategy === 'all-in-one' ? (
              <div className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <span className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-fuchsia-300/25 bg-fuchsia-400/10 text-fuchsia-200">
                      <BottleWine className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <label htmlFor="recipe-stock-strength">Concentrate strength</label>
                  </span>
                  {maxSafeStrength != null && (
                    <button
                      type="button"
                      onClick={() => setStrengthInput(String(maxSafeStrength))}
                      className={`rounded-md px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition focus:outline-none focus:ring-2 focus:ring-emerald-300/50 ${
                        strength > maxSafeStrength
                          ? 'text-rose-300 hover:bg-rose-400/10 hover:text-rose-200'
                          : 'text-emerald-300/80 hover:bg-emerald-400/10 hover:text-emerald-200'
                      }`}
                      aria-label={`Apply recommended all-in-one concentrate strength of ${maxSafeStrength} times`}
                      title={`Apply recommended all-in-one strength ×${maxSafeStrength}`}
                    >
                      Recommended ×{maxSafeStrength}
                    </button>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <StableNumberInput
                    id="recipe-stock-strength"
                    min="1"
                    step="10"
                    value={strengthInput}
                    onChange={event => setStrengthInput(event.target.value)}
                    className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                    aria-label="Recipe concentrate strength multiplier"
                  />
                  <span className="text-sm text-slate-400">×</span>
                </div>
              </div>
            ) : (
              stockGroups.map(group => {
                const groupName = group.name.replace(/ Stock$/, ' Concentrate');
                const groupMaxSafeStrength = groupMaxSafeStrengthFor(group);
                const groupStrength = groupStrengthFor(group);
                return (
                  <div key={group.id} className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <span className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-fuchsia-300/25 bg-fuchsia-400/10 text-fuchsia-200">
                          <BottleWine className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <label htmlFor={`recipe-stock-strength-${group.id}`}>{groupName} strength</label>
                      </span>
                      <button
                        type="button"
                        onClick={() => setStockStrengthInputs(prev => ({ ...prev, [group.id]: String(groupMaxSafeStrength) }))}
                        className={`rounded-md px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition focus:outline-none focus:ring-2 focus:ring-emerald-300/50 ${
                          groupStrength > groupMaxSafeStrength
                            ? 'text-rose-300 hover:bg-rose-400/10 hover:text-rose-200'
                            : 'text-emerald-300/80 hover:bg-emerald-400/10 hover:text-emerald-200'
                        }`}
                        aria-label={`Apply max safe ${groupName} strength of ${groupMaxSafeStrength} times`}
                        title={`Apply max safe ${groupName} strength ×${groupMaxSafeStrength}`}
                      >
                        Max ×{groupMaxSafeStrength}
                      </button>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <StableNumberInput
                        id={`recipe-stock-strength-${group.id}`}
                        min="1"
                        step="10"
                        value={stockStrengthInputs[group.id] ?? '500'}
                        onChange={event => setStockStrengthInputs(prev => ({ ...prev, [group.id]: event.target.value }))}
                        className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                        aria-label={`${groupName} strength multiplier`}
                      />
                      <span className="text-sm text-slate-400">×</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-3 rounded-xl border border-sky-300/25 bg-slate-950/25 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-sky-300/25 bg-sky-400/10 text-sky-200">
                  <Droplet className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Concentrate volume</span>
              </span>
              <span className="text-[10px] text-slate-500">mL</span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {stockGroups.map(group => {
                const groupName = group.name.replace(/ Stock$/, ' Concentrate');
                const stockVolumeInput = stockVolumeInputs[group.id] ?? '100';
                return (
                  <label key={group.id} className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2">
                    <span className="block truncate text-[10px] font-semibold text-slate-300">{groupName}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      <StableNumberInput
                        min="1"
                        step="10"
                        value={stockVolumeInput}
                        onChange={event => setStockVolumeInputs(prev => ({
                          ...prev,
                          [group.id]: event.target.value,
                        }))}
                        className="w-full border-b border-slate-600/70 bg-transparent py-1 text-right text-sm font-semibold tabular-nums text-slate-100 outline-none transition focus:border-sky-300/70"
                        aria-label={`${groupName} volume in milliliters`}
                      />
                      <span className="text-xs text-slate-400">mL</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-indigo-300/25 bg-gradient-to-br from-indigo-400/[0.10] via-slate-950/30 to-sky-400/[0.08] px-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-indigo-100/70">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-300/30 bg-indigo-400/15 text-indigo-200">
                  <CalculatorIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>Dose per {doseReferenceLabel}</span>
              </span>
              <button
                type="button"
                onClick={onToggleVolumeUnit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300/30 bg-indigo-400/10 px-2.5 py-1.5 text-[10px] font-semibold normal-case tracking-normal text-indigo-100 transition hover:border-indigo-200/60 hover:bg-indigo-400/20"
                aria-label={`Switch dose reference to ${volumeUnit === 'liters' ? '1 US gallon' : '1 liter'}`}
                title={`Switch to ${volumeUnit === 'liters' ? '1 US gallon' : '1 liter'}`}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {volumeUnit === 'liters' ? '1 L' : '1 US gal'}
              </button>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums tracking-tight text-white">
                {doseMlPerReference.toFixed(2)} mL
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-200/60">calculated dose</span>
            </div>
          </div>
        </div>
        {((stockStrategy === 'all-in-one') || (maxSafeStrength != null && strength > maxSafeStrength)) && (
          <div className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px] ${
            maxSafeStrength != null && strength > maxSafeStrength
              ? 'border-rose-400/30 bg-rose-500/[0.08] text-rose-200'
              : 'border-amber-400/25 bg-amber-500/[0.08] text-amber-100/80'
          }`}>
            {maxSafeStrength != null && strength > maxSafeStrength
              ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              : <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />}
            <span>
              {maxSafeStrength != null && strength > maxSafeStrength
                ? `This is above the recommended all-in-one strength of ×${maxSafeStrength} and has a higher precipitation risk. Consider lowering it or making separate GH + KH concentrates.`
                : stockStrategyDetails.helper}
            </span>
          </div>
        )}
      </section>
      <DropperReferenceCard
        referenceStyle={dropperStyle}
        onStyleChange={onDropperStyleChange}
        straightDropsPerMl={straightDropsPerMl}
        authoritativeDropsPerMl={activeDropsPerMl}
      />
      {stockStrategy === 'all-in-one' && (
        <>
          <section className="rounded-2xl border border-cyan-400/25 bg-slate-800/70 p-4 shadow-xl sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
                  <Droplet className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  Finished-bottle drop equivalents
                </div>
                <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-slate-400">
                  These numbers describe one finished all-in-one bottle. Straight and rounded rates are
                  assumptions until you measure this bottle; the measured value below overrides the assumption.
                </p>
              </div>
              <span className="rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                {hasMeasuredDropsPerMl ? 'Measured rate' : 'Modeled rate'}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
                <span className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>Measured finished-bottle rate</span>
                  <span className="normal-case tracking-normal">optional</span>
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <StableNumberInput
                    min="0.1"
                    step="any"
                    value={measuredDropsPerMlInput}
                    onChange={event => setMeasuredDropsPerMlInput(event.target.value)}
                    placeholder={`${assumedDropsPerMl.toFixed(1)} assumed`}
                    className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                    aria-label="Measured finished bottle drops per milliliter"
                  />
                  <span className="text-sm text-slate-400">drops/mL</span>
                </div>
              </label>
              <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
                <span className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>Selected final water volume</span>
                  <VolumeUnitToggle
                    unit={volumeUnit}
                    onToggle={onToggleVolumeUnit}
                  />
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <StableNumberInput
                    min="0.001"
                    step="0.1"
                    value={finalVolumeInput}
                    onChange={event => updateFinalVolume(event.target.value)}
                    className="w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                    aria-label={`Selected final water volume in ${volumeUnitLabel(volumeUnit)}`}
                  />
                  <span className="text-sm text-slate-400">{volumeUnitShortLabel(volumeUnit)}</span>
                </div>
              </label>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryMetric
                label="Total salt per drop"
                value={dropEquivalents.valid ? (
                  <MilligramTooltip amountMg={dropEquivalents.totalSaltMgPerDrop} suffix="/drop">
                    {dropEquivalents.totalSaltMgPerDrop.toFixed(2)} mg
                  </MilligramTooltip>
                ) : '—'}
                detail="physical salt mass"
                tone="sky"
              />
              <SummaryMetric
                label="Salt-equivalent per drop"
                value={dropEquivalents.valid ? `${dropEquivalents.saltEquivalentPpmPerDrop.toFixed(2)} ppm` : '—'}
                detail={`in ${finalLiters > 0 ? finalLiters.toFixed(3) : '—'} L`}
                tone="fuchsia"
              />
              <SummaryMetric
                label="Drops per liter"
                value={dropEquivalents.valid ? dropEquivalents.dropsPerLiter.toFixed(1) : '—'}
                detail="same finished bottle"
                tone="sky"
              />
              <SummaryMetric
                label="Batch drops"
                value={dropEquivalents.valid ? dropEquivalents.batchDrops.toFixed(1) : '—'}
                detail={`${finalLiters > 0 ? finalLiters.toFixed(3) : '—'} L final water`}
                tone="sky"
              />
            </div>
            {!dropEquivalents.valid && (
              <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/[0.08] px-3 py-2 text-[11px] text-rose-200">
                Enter a positive strength, finished-bottle drop rate, final volume, and at least one active salt
                before drop equivalents can be calculated.
              </p>
            )}
          </section>

          <section className={`rounded-2xl border p-4 shadow-xl sm:p-6 ${
            allInOneStrengthIsSafe
              ? 'border-emerald-400/25 bg-slate-800/70'
              : 'border-rose-400/35 bg-rose-950/20'
          }`}>
            <div className="flex items-start gap-2.5">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                allInOneStrengthIsSafe
                  ? 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200'
                  : 'border-rose-300/30 bg-rose-400/10 text-rose-200'
              }`}>
                {allInOneStrengthIsSafe ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              </span>
              <div className="min-w-0">
                <h3 className={`text-sm font-semibold ${allInOneStrengthIsSafe ? 'text-emerald-100' : 'text-rose-100'}`}>
                  {allInOneStrengthIsSafe ? 'All-in-one safety boundary' : 'Strength is above the modeled chemical ceiling'}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  {limitingConstraint.kind === 'chemical'
                    ? <>Limiting constraint: <strong className="text-slate-200">{limitingConstraint.saltNames.join(', ') || 'modeled reaction'}</strong>. <MilligramTooltipText text={limitingConstraint.message} /></>
                    : <MilligramTooltipText text={limitingConstraint.message} />}
                </p>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-300/20 bg-emerald-400/[0.06] px-3 py-2.5 text-[11px] text-emerald-100/80">
                <div className="font-semibold text-emerald-200">Hard chemical limit</div>
                <p className="mt-1">The maximum above is based only on modeled precipitation or solubility errors. It is approximate, not a laboratory guarantee.</p>
              </div>
              <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2.5 text-[11px] text-amber-100/80">
                <div className="font-semibold text-amber-200">Practical handling notes</div>
                <p className="mt-1">Mixing time, clarity, TDS, and drop measurement can still be reasons to use separate stocks; they do not silently lower this chemical ceiling.</p>
              </div>
            </div>
            {allInOneWarnings.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2.5 text-[11px] text-amber-100/80">
                <div className="font-semibold text-amber-200">At the entered strength</div>
                {allInOneWarnings.map(warning => (
                  <p key={`${warning.severity}-${warning.message}`} className="mt-1">
                    <span className="font-semibold">{warning.severity === 'error' ? 'Chemical limit' : 'Handling note'}:</span>{' '}
                    <MilligramTooltipText text={warning.message} />
                  </p>
                ))}
              </div>
            )}
            {limitingConstraint.maxSafeStrength < 10 && (
              <p className="mt-3 text-[11px] font-semibold text-amber-200">
                This ceiling is low enough that separate stocks are recommended for easier measuring and mixing.
              </p>
            )}
          </section>

          {dropEquivalents.valid && (
            <section className="rounded-2xl border border-violet-400/25 bg-slate-800/70 p-4 shadow-xl sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-violet-100">
                <Layers className="h-4 w-4 text-violet-300" />
                Per-salt and ion contributions
              </div>
              <div className="mt-3 space-y-2">
                 {dropEquivalents.perSalt.map(row => {
                   const salt = SALTS.find(item => item.id === row.saltId);
                   return (
                   <div key={row.saltId} className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5" style={salt ? saltVisualStyle(salt) : undefined}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                         <span
                           className="text-xs font-semibold text-[color:var(--salt-primary)]"
                           style={salt ? { '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties : undefined}
                         >
                           {row.saltName}
                         </span>
                         <span className="ml-2 text-[10px] text-slate-500">{row.formLabel}</span>
                         {salt && <SaltIonBadges salt={salt} className="ml-2 text-[10px]" />}
                      </div>
                                  <span className="text-xs font-semibold tabular-nums text-violet-200">
                                    <MilligramTooltip amountMg={row.saltMgPerDrop} suffix="/drop">
                                      {row.saltMgPerDrop.toFixed(2)} mg/drop
                                    </MilligramTooltip>
                                  </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                       {Object.entries(row.ionPpmPerDrop).map(([ionId, value]) => (
                         <span key={ionId}>
                           <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle(ionId as IonId)}>
                             {COMPARISON_ION_LABELS[ionId as IonId] ?? ionId}
                           </span>: {Number(value).toFixed(3)} ppm/drop
                         </span>
                      ))}
                    </div>
                  </div>
                   );
                 })}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
                Salt-equivalent ppm is the recipe salt basis. It is not summed-ion ppm and should not be treated as a TDS-meter reading.
              </p>
            </section>
          )}
        </>
      )}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <h2 className="text-base font-semibold text-slate-100">Concentrates</h2>
          <span className="text-[11px] text-slate-500">
            {stockStrategy === 'all-in-one' ? `×${strength || 0}` : 'Individual strengths'} · {stockGroups.length} {stockGroups.length === 1 ? 'bottle' : 'bottles'}
          </span>
        </div>
        {stockGroups.map(group => {
          const tone = groupTone[group.color];
          const groupName = group.name.replace(/ Stock$/, ' Concentrate');
          const stockVolumeInput = stockVolumeInputs[group.id] ?? '100';
          const stockVolumeMl = Math.max(0, Number(stockVolumeInput) || 0);
          const groupTargets = groupTargetsFor(group);
          const groupStrength = groupStrengthFor(group);
          const warnings = groupStrength > 0
            ? checkConcentrate(groupStrength, groupTargets, {}, stockVolumeMl)
            : [];
          const groupMaxSafeStrength = findStrongestSafeConcentrateStrength(
            groupTargets,
            undefined,
            {},
            { stockVolumeMl },
          );
          const stockRows = group.saltIds.map(saltId => {
            const salt = SALTS.find(item => item.id === saltId);
            const entry = handoff.salts[saltId];
            if (!salt || !entry) return null;
            const form = salt.hydrationForms[entry.formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
            const target = num(entry.target);
             const massMg = computeRecipeStockSaltMassMg(
              target,
              groupStrength,
              form.molarMass,
              salt.anhydrousMass,
              );
            return { salt, form, target, massMg };
          }).filter((row): row is {
            salt: typeof SALTS[number];
            form: typeof SALTS[number]['hydrationForms'][number];
            target: number;
            massMg: number;
          } => row !== null);
          const totalSaltMassG = stockRows.reduce((sum, row) => sum + row.massMg, 0) / 1000;

          return (
            <article key={group.id} className={`rounded-2xl border ${tone.border} bg-slate-800/70 p-4 shadow-xl sm:p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${tone.badge}`}>
                    {groupName}
                  </span>
                </div>
                <div className="flex flex-wrap items-end justify-end gap-3">
                  <div className="text-right">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500">Vol</span>
                    <div className="mt-1 text-lg font-semibold tabular-nums text-slate-100">{stockVolumeMl.toFixed(0)} mL</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Max</div>
                    <div className={`mt-1 text-lg font-semibold tabular-nums ${
                       groupStrength > groupMaxSafeStrength ? 'text-rose-300' : 'text-emerald-300/90'
                     }`}>×{groupMaxSafeStrength}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">Dose</div>
                     <div className={`mt-1 text-lg font-semibold tabular-nums ${tone.accent}`}>{(groupStrength > 0 ? stockVolumeMl / groupStrength * doseReferenceLiters : 0).toFixed(2)} mL</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-700/60">
                <table className="w-full min-w-[580px] text-left text-xs">
                  <thead className="bg-slate-950/35 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Salt</th>
                      <th className="px-3 py-2.5">Form</th>
                      <th className="px-3 py-2.5 text-right">Target</th>
                      <th className="px-3 py-2.5 text-right">Mass</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {stockRows.map(row => (
                      <tr key={row.salt.id} className="text-slate-300" style={saltVisualStyle(row.salt)}>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(row.salt).primary } as CSSProperties}>{row.salt.name}</div>
                          <SaltIonBadges salt={row.salt} className="mt-1 text-[10px]" />
                        </td>
                        <td className="px-3 py-3 text-slate-400">{row.form.label}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{row.target.toFixed(2)} ppm</td>
                        <td className={`px-3 py-3 text-right font-semibold tabular-nums ${tone.accent}`}>
                          <MilligramTooltipText
                            text={row.massMg >= 1000 ? `${(row.massMg / 1000).toFixed(3)} g` : `${row.massMg.toFixed(1)} mg`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Total <strong className="text-slate-300"><MilligramTooltipText text={recipeConcentrateMassLabel(totalSaltMassG)} /></strong>
                </span>
              </div>

              {warnings.length > 0 && (
                <div className={`mt-3 rounded-xl border px-3 py-3 text-[11px] leading-relaxed ${
                  warnings.some(warning => warning.severity === 'error')
                    ? 'border-rose-400/30 bg-rose-500/[0.08] text-rose-200'
                    : 'border-amber-400/30 bg-amber-500/[0.08] text-amber-200'
                }`}>
                  <div className="font-semibold">
                    {warnings.some(warning => warning.severity === 'error') ? 'Check strength' : 'Note'}
                  </div>
                  {warnings.map(warning => (
                    <p key={warning.message} className="mt-1"><MilligramTooltipText text={warning.message} /></p>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>
      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.06] px-4 py-3 shadow-xl sm:px-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
          <Info className="h-4 w-4 shrink-0 text-emerald-300" />
          {doseMlPerReference.toFixed(2)} mL each → {doseReferenceLabel}
        </div>
      </section>
    </>
  );
}

type RecipeBottleGroup = {
  id: string;
  name: string;
  saltIds: string[];
  color: StockGroup['color'] | 'cyan';
};

function recipeConcentrateNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(digits).replace(/\.?0+$/, '');
}

function recipeConcentrateMassLabel(massG: number): string {
  if (!Number.isFinite(massG)) return '—';
  return massG >= 1
    ? `${massG.toFixed(3)} g`
    : `${(massG * 1000).toFixed(1)} mg`;
}

function RecipeConcentrateBottleCard({
  group,
  handoff,
  singleSaltOnly,
  strengthInput,
  volumeInput,
  finalVolumeInput,
  finalLiters,
  volumeUnit,
  dropperStyle,
  straightDropsPerMl,
  measuredDropsPerMlInput,
  physicalSaltPpmPerDropInput,
  saltMassScale,
  saltMassInputs,
  onStrengthChange,
  onVolumeChange,
  onFinalVolumeChange,
  onToggleVolumeUnit,
  onDropperStyleChange,
  onMeasuredDropsPerMlChange,
  onPhysicalSaltPpmPerDropChange,
  onSaltMassChange,
}: {
  group: RecipeBottleGroup;
  handoff: ConcentrateRecipeHandoff;
  singleSaltOnly?: boolean;
  strengthInput: string;
  volumeInput: string;
  finalVolumeInput: string;
  finalLiters: number;
  volumeUnit: VolumeUnit;
  dropperStyle: LotusDropperStyle;
  straightDropsPerMl: number;
  measuredDropsPerMlInput: string;
  physicalSaltPpmPerDropInput: string | null;
  saltMassScale: number;
  saltMassInputs: Record<string, string>;
  onStrengthChange: (value: string) => void;
  onVolumeChange: (value: string) => void;
  onFinalVolumeChange: (value: string) => void;
  onToggleVolumeUnit: () => void;
  onDropperStyleChange: (style: LotusDropperStyle) => void;
  onMeasuredDropsPerMlChange: (value: string) => void;
  onPhysicalSaltPpmPerDropChange?: (value: string) => void;
  onSaltMassChange?: (saltId: string, value: string, currentMassMg: number) => void;
}) {
  const saltTargets = Object.fromEntries(
    group.saltIds.map(saltId => [saltId, num(handoff.salts[saltId]?.target)]),
  );
  const formIdxBySaltId = Object.fromEntries(
    group.saltIds.map(saltId => [saltId, handoff.salts[saltId]?.formIdx ?? 0]),
  );
  const strength = Math.max(0, Number(strengthInput) || 0);
  const stockVolumeMl = Math.max(0, Number(volumeInput) || 0);
  const warnings = strength > 0
    ? checkConcentrate(strength, saltTargets, formIdxBySaltId, stockVolumeMl)
    : [];
  const assumedDropsPerMl = lotusDropsPerMl(dropperStyle, straightDropsPerMl);
  const measuredDropsPerMl = Number(measuredDropsPerMlInput);
  const hasMeasuredDropsPerMl = Number.isFinite(measuredDropsPerMl) && measuredDropsPerMl > 0;
  const activeDropsPerMl = hasMeasuredDropsPerMl ? measuredDropsPerMl : assumedDropsPerMl;
  const maxSafeStrength = findRecommendedAllInOneConcentrateStrength(
    saltTargets,
    undefined,
    formIdxBySaltId,
    {
      minimumFinalLiters: CONCENTRATE_MINIMUM_DOSE_LITERS,
      minimumDrops: CONCENTRATE_MINIMUM_WHOLE_DROPS,
      dropsPerMl: activeDropsPerMl,
      stockVolumeMl,
    },
  );
  const safeFinalLiters = Math.max(0, finalLiters);
  const doseMl = strength > 0 ? stockVolumeMl / strength * safeFinalLiters : 0;
  const doseDrops = doseMl * activeDropsPerMl;
  const stockRows = group.saltIds.map(saltId => {
    const salt = SALTS.find(item => item.id === saltId);
    const entry = handoff.salts[saltId];
    if (!salt || !entry) return null;
    const form = salt.hydrationForms[entry.formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    if (!form) return null;
    const target = num(entry.target);
    const calculatedMassMg = computeRecipeStockSaltMassMg(
      target,
      strength,
      form.molarMass,
      salt.anhydrousMass,
    );
     // Bottle volume changes the stock concentration and dose volume, not the
     // total salt required for the selected recipe strength.
     const massMg = calculatedMassMg * saltMassScale;
    return { salt, form, target, massMg, calculatedMassMg };
  }).filter((row): row is {
    salt: typeof SALTS[number];
    form: typeof SALTS[number]['hydrationForms'][number];
    target: number;
    massMg: number;
    calculatedMassMg: number;
  } => row !== null);
  const totalSaltMassG = stockRows.reduce((total, row) => total + row.massMg, 0) / 1000;
  const saltMgPerMl = stockVolumeMl > 0
    ? stockRows.reduce((total, row) => total + row.massMg, 0) / stockVolumeMl
    : 0;
  const saltMgPerDrop = activeDropsPerMl > 0 ? saltMgPerMl / activeDropsPerMl : 0;
  const physicalPpmPerDrop = safeFinalLiters > 0 ? saltMgPerDrop / safeFinalLiters : 0;
  const ppmPerDrop = singleSaltOnly && stockRows.length === 1
    ? computeDiyCaCo3PpmPerDrop({
      salt: stockRows[0].salt,
      formMolarMass: stockRows[0].form.molarMass,
      targetPpm: stockRows[0].target,
      strength,
      stockVolumeMl,
      dropsPerMl: activeDropsPerMl,
      finalLiters: safeFinalLiters,
    })
    : physicalPpmPerDrop;
  const tone: Record<RecipeBottleGroup['color'], {
    border: string;
    badge: string;
    accent: string;
    soft: string;
  }> = {
    sky: {
      border: 'border-sky-400/25',
      badge: 'border-sky-300/25 bg-sky-400/10 text-sky-200',
      accent: 'text-sky-200',
      soft: 'bg-sky-400/[0.08]',
    },
    violet: {
      border: 'border-violet-400/25',
      badge: 'border-violet-300/25 bg-violet-400/10 text-violet-200',
      accent: 'text-violet-200',
      soft: 'bg-violet-400/[0.08]',
    },
    amber: {
      border: 'border-amber-400/25',
      badge: 'border-amber-300/25 bg-amber-400/10 text-amber-200',
      accent: 'text-amber-200',
      soft: 'bg-amber-400/[0.08]',
    },
    cyan: {
      border: 'border-cyan-400/25',
      badge: 'border-cyan-300/25 bg-cyan-400/10 text-cyan-200',
      accent: 'text-cyan-200',
      soft: 'bg-cyan-400/[0.08]',
    },
  };
  const colors = tone[group.color];
  const helper = group.id === 'hardness'
    ? 'Calcium, magnesium, and chloride support.'
    : group.id === 'alkalinity'
      ? 'Bicarbonate buffer for the finished water.'
      : group.id === 'citrate'
        ? 'Keep citrate minerals in their own stock.'
        : group.id === 'all-in-one'
          ? 'Every active salt shares one bottle.'
          : 'One bottle for this salt.';
  const cardName = group.name.replace(/ Stock$/, ' Concentrate');
  const unitLabel = volumeUnitShortLabel(volumeUnit);
  const finalVolumeLabel = volumeUnitLabel(volumeUnit);
  const calibratedLabel = hasMeasuredDropsPerMl
    ? `${recipeConcentrateNumber(activeDropsPerMl, 1)} measured drops/mL`
    : `${recipeConcentrateNumber(assumedDropsPerMl, 1)} ${dropperStyle} drops/mL assumption`;

  return (
    <article className={`recipe-concentrate-bottle aio-bottle-card rounded-2xl border p-3 sm:p-4 ${colors.border} ${colors.soft}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${colors.border} ${colors.soft} ${colors.accent}`}>
            <Beaker className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className={`text-[9px] font-bold uppercase tracking-[0.18em] ${colors.accent}`}>{cardName}</div>
            <div className="mt-0.5 text-[10px] text-slate-500">{helper}</div>
          </div>
        </div>
        <span className={`rounded-full border px-2 py-1 text-[9px] font-semibold ${colors.badge}`}>one bottle</span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.05fr_0.95fr]">
        <section>
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <label className="block">
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">Stock strength</div>
              <div className="mt-1 flex items-baseline gap-2">
                <StableNumberInput
                  value={strengthInput}
                  onChange={event => onStrengthChange(event.target.value)}
                  min="1"
                   max={group.id === 'all-in-one' ? undefined : maxSafeStrength}
                  step="1"
                  aria-label={`${cardName} stock strength`}
                  className="recipe-concentrate-input w-full min-w-0 bg-transparent text-4xl font-semibold tracking-tight text-white outline-none"
                />
                <span className="text-lg text-slate-500">×</span>
              </div>
              <div className="mt-1 text-[9px] text-slate-600">recipe target multiplier</div>
            </label>
            <label className="block">
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">Bottle volume</div>
              <div className="mt-1 flex items-baseline gap-2">
                <StableNumberInput
                  value={volumeInput}
                  onChange={event => onVolumeChange(event.target.value)}
                  min="1"
                  step="10"
                  aria-label={`${cardName} bottle volume in milliliters`}
                  className="recipe-concentrate-input w-full min-w-0 bg-transparent text-4xl font-semibold tracking-tight text-white outline-none"
                />
                <span className="text-lg text-slate-500">mL</span>
              </div>
              <div className="mt-1 text-[9px] text-slate-600">how much to make</div>
            </label>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3 text-[10px] text-slate-500">
             <span>{group.id === 'all-in-one' ? 'recommended ceiling' : 'safe ceiling'} ×{recipeConcentrateNumber(maxSafeStrength, 2)}</span>
            <button
              type="button"
              onClick={() => onStrengthChange(recipeConcentrateNumber(maxSafeStrength, 2))}
              className="font-semibold tabular-nums text-emerald-300 transition hover:text-emerald-200"
            >
               {group.id === 'all-in-one' ? 'Apply recommendation' : 'Apply maximum'}
            </button>
          </div>
          <input
            className="recipe-concentrate-range mt-3 h-1.5 w-full cursor-pointer"
            type="range"
            min="1"
            max={Math.max(1, maxSafeStrength)}
            value={Math.min(Math.max(1, strength || 1), Math.max(1, maxSafeStrength))}
            onChange={event => onStrengthChange(event.target.value)}
            aria-label={`Adjust ${cardName} strength`}
          />
          <div className="mt-2 flex justify-between text-[9px] tabular-nums text-slate-600">
            <span>×1</span>
            <span>lower strength = more drops</span>
            <span>×{recipeConcentrateNumber(maxSafeStrength, 2)}</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className={`rounded-lg border px-3 py-2.5 ${colors.border} ${colors.soft} ${colors.accent}`}>
              <div className="text-[9px] font-bold uppercase tracking-[0.16em]">Salt to weigh</div>
              <div className="mt-1 text-lg font-semibold tabular-nums">
                <MilligramTooltipText text={recipeConcentrateMassLabel(totalSaltMassG)} />
              </div>
              <div className="mt-0.5 text-[9px] opacity-60">for this bottle</div>
            </div>
            <div className="rounded-lg border border-slate-700/60 bg-slate-950/35 px-3 py-2.5">
              <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Fill to volume</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-slate-100">{stockVolumeMl.toFixed(1)} mL</div>
              <div className="mt-0.5 text-[9px] text-slate-500">add distilled or RO to volume</div>
            </div>
          </div>

          <div className="recipe-concentrate-dropper mt-4 rounded-lg p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Ruler className="h-3.5 w-3.5 text-amber-200/75" aria-hidden="true" />
                <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-100/70">Dropper setup</span>
              </div>
              <span className="text-right text-[9px] text-slate-500">{calibratedLabel}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-slate-700/60 bg-slate-950/40 p-1" role="group" aria-label={`${cardName} dropper style`}>
              {(['straight', 'round'] as LotusDropperStyle[]).map(style => (
                <button
                  key={style}
                  type="button"
                  onClick={() => onDropperStyleChange(style)}
                  aria-pressed={dropperStyle === style}
                  data-active={dropperStyle === style}
                  className="recipe-concentrate-dropper-segment rounded-md px-2 py-1.5 text-[10px] font-semibold capitalize transition"
                >
                  {style} tip · {recipeConcentrateNumber(lotusDropsPerMl(style, straightDropsPerMl), 1)}/mL
                </button>
              ))}
            </div>
            <label className="mt-2 block rounded-lg border border-slate-700/60 bg-slate-950/35 px-2.5 py-2">
              <span className="flex items-center justify-between gap-2 text-[9px] text-slate-500">
                <span>Measured calibration</span>
                <span>optional</span>
              </span>
              <span className="mt-1 flex items-center gap-2">
                <StableNumberInput
                  min="0.1"
                  step="0.1"
                  value={measuredDropsPerMlInput}
                  onChange={event => onMeasuredDropsPerMlChange(event.target.value)}
                  placeholder={`${recipeConcentrateNumber(assumedDropsPerMl, 1)} assumed`}
                  aria-label={`${cardName} measured drops per milliliter`}
                  className="recipe-concentrate-input w-full bg-transparent text-sm font-semibold tabular-nums text-white outline-none"
                />
                <span className="text-[10px] text-slate-500">drops/mL</span>
              </span>
            </label>
            <div className="mt-2 flex items-center gap-2 text-[9px] leading-relaxed text-slate-500">
              <Info className="h-3.5 w-3.5 shrink-0 text-amber-200/70" aria-hidden="true" />
              Calibration changes drop size only, not recipe chemistry.
            </div>
          </div>
        </section>

        <section className="recipe-concentrate-dose rounded-xl border p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className={`flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] ${colors.accent}`}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Dose the final water
              </div>
              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <strong className="text-5xl font-semibold tracking-[-0.05em] text-white">{recipeConcentrateNumber(doseDrops, 2)}</strong>
                <span className="text-sm font-medium">drops / {recipeConcentrateNumber(doseMl, 2)} mL</span>
              </div>
              <div className="mt-1 text-[11px]">for {recipeConcentrateNumber(finalLiters > 0 ? Number(finalVolumeInput) : 0, 2)} {unitLabel} final water</div>
            </div>
            <div className={`recipe-concentrate-dose-metric rounded-lg border px-2.5 py-2 text-right ${colors.border} ${colors.soft}`}>
                <div className="flex items-center justify-end gap-2">
                  <div className="text-[9px] font-bold uppercase tracking-[0.16em]">
                    {singleSaltOnly ? 'CaCO₃ ppm/drop' : '1 drop adds'}
                  </div>
                {onPhysicalSaltPpmPerDropChange && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/25 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em] text-slate-300/80">
                    <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                    Edit
                  </span>
                )}
              </div>
              {onPhysicalSaltPpmPerDropChange ? (
                <StableNumberInput
                  min="0.01"
                  step="0.01"
                  value={physicalSaltPpmPerDropInput ?? recipeConcentrateNumber(ppmPerDrop, 2)}
                  onChange={event => onPhysicalSaltPpmPerDropChange(event.target.value)}
                   aria-label={`${cardName} ${singleSaltOnly ? 'CaCO3-equivalent ppm per drop' : 'physical salt ppm added by one drop'}`}
                   title={singleSaltOnly
                     ? 'Set the CaCO3-equivalent ppm per drop; stock strength adjusts to match'
                     : 'Set the physical salt ppm added by one drop; stock strength adjusts to match'}
                  className="recipe-concentrate-input mt-1 w-full cursor-text rounded-md border border-white/15 bg-slate-950/25 px-2 py-1 text-right text-lg font-semibold tabular-nums text-white outline-none transition hover:border-white/30 focus:border-cyan-200/70 focus:bg-slate-950/45 focus:ring-2 focus:ring-cyan-300/20"
                />
              ) : (
                <div className="mt-1 text-lg font-semibold tabular-nums">{recipeConcentrateNumber(ppmPerDrop, 2)}</div>
              )}
                <div className="text-[9px]">
                  {singleSaltOnly ? 'workbook basis · per final-water volume' : 'physical hydrated-salt ppm/drop'}
                </div>
            </div>
          </div>
          <label className="mt-4 block">
            <span className={`flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.16em] ${colors.accent}`}>
              <span>Final water ({unitLabel})</span>
              <button
                type="button"
                onClick={onToggleVolumeUnit}
                className="recipe-concentrate-volume-toggle"
                aria-label={`Switch volume units to ${volumeUnit === 'liters' ? 'gallons' : 'liters'}`}
              >
                {finalVolumeLabel}
              </button>
            </span>
            <span className={`mt-1.5 flex items-center gap-2 rounded-lg border px-3 py-2 ${colors.border} bg-slate-950/30`}>
              <StableNumberInput
                min={volumeUnit === 'gallons' ? '0.01' : '0.1'}
                step={volumeUnit === 'gallons' ? '0.01' : '0.1'}
                value={finalVolumeInput}
                onChange={event => onFinalVolumeChange(event.target.value)}
                aria-label={`Final water volume in ${finalVolumeLabel}`}
                className="recipe-concentrate-input w-full bg-transparent text-lg font-semibold tabular-nums text-white outline-none"
              />
              <span className="text-xs font-semibold">{unitLabel}</span>
            </span>
          </label>
        </section>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {stockRows.map(row => (
          <div key={row.salt.id} className="recipe-concentrate-salt-row rounded-lg px-3 py-2.5" style={saltVisualStyle(row.salt)}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-2">
                <span className="recipe-concentrate-salt-dot mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: getSaltColorTokens(row.salt).primary }} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-semibold text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(row.salt).primary } as CSSProperties}>{row.salt.name}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] text-slate-500">
                    <span>{row.form.label} ·</span>
                    <SaltIonBadges salt={row.salt} />
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className={`text-[10px] font-semibold tabular-nums ${colors.accent}`}>{recipeConcentrateNumber(row.target, 1)} ppm/L</div>
               {onSaltMassChange ? (
                 <StableNumberInput
                   min="0.1"
                   step="0.1"
                   value={saltMassInputs[row.salt.id] ?? recipeConcentrateNumber(row.massMg, 1)}
                   onChange={event => onSaltMassChange(row.salt.id, event.target.value, row.massMg)}
                   aria-label={`${row.salt.name} physical salt amount`}
                    title={`Equivalent: ${formatMilligramsAsGrams(Number(saltMassInputs[row.salt.id] ?? recipeConcentrateNumber(row.massMg, 1)))} · Edit this salt amount; bottle volume adjusts while stock strength stays fixed`}
                   className="recipe-concentrate-input mt-1 w-24 rounded-md border border-white/15 bg-slate-950/25 px-1.5 py-0.5 text-right text-[10px] font-semibold tabular-nums text-white outline-none focus:border-cyan-200/70"
                 />
               ) : (
                 <div className="mt-0.5 text-[9px] tabular-nums text-slate-500">
                   <MilligramTooltip amountMg={row.massMg}>{recipeConcentrateNumber(row.massMg, 1)} mg</MilligramTooltip>
                 </div>
               )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {warnings.length > 0 && (
        <div className={`mt-3 rounded-xl border px-3 py-3 text-[11px] leading-relaxed ${
          warnings.some(warning => warning.severity === 'error')
            ? 'border-rose-400/30 bg-rose-500/[0.08] text-rose-200'
            : 'border-amber-400/30 bg-amber-500/[0.08] text-amber-200'
        }`}>
          <div className="font-semibold">
            {warnings.some(warning => warning.severity === 'error') ? 'Check strength' : 'Mixing note'}
          </div>
          {warnings.map(warning => (
            <p key={`${warning.severity}-${warning.message}`} className="mt-1">
              <MilligramTooltipText text={warning.message} />
            </p>
          ))}
        </div>
      )}
    </article>
  );
}

function DiySingleSaltConcentratePanel({
  handoff,
  volumeUnit,
  dropperStyle,
  onDropperStyleChange,
  straightDropsPerMl,
  onToggleVolumeUnit,
  onPlanChange,
  sharedCalibrations,
}: {
  handoff: ConcentrateRecipeHandoff;
  volumeUnit: VolumeUnit;
  dropperStyle: LotusDropperStyle;
  onDropperStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMl: number;
  onToggleVolumeUnit: () => void;
  onPlanChange: (plan: ConcentratePlanSnapshot) => void;
  sharedCalibrations?: Partial<Record<LotusDropperStyle, LotusDropperCalibration>>;
}) {
  const saltId = Object.keys(handoff.salts)[0] ?? '';
  const salt = SALTS.find(item => item.id === saltId) ?? SALTS[0];
  const targetPpm = num(handoff.salts[salt.id]?.target);
  const formIdx = handoff.salts[salt.id]?.formIdx ?? salt.defaultFormIdx ?? 0;
  const form = salt.hydrationForms[formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
  const [storedInputs, setStoredInputs] = useState(loadDiyConcentrateInputs);
  const [stockWeightInput, setStockWeightInput] = useState(
    storedInputs.stockWeightInput ?? storedInputs.stockVolumeInput ?? '100',
  );
  const [finalVolumeInputs, setFinalVolumeInputs] = useState(() => ({
    liters: storedInputs.finalVolumeInputs?.liters
      ?? storedInputs.finalVolumeInput
      ?? String(handoff.finalLiters),
    gallons: storedInputs.finalVolumeInputs?.gallons ?? '1',
  }));
  const finalVolumeInput = finalVolumeInputs[volumeUnit];
  const [calibrationDropsInput, setCalibrationDropsInput] = useState(storedInputs.calibrationDropsInput ?? '');
  const [calibrationWeightInput, setCalibrationWeightInput] = useState(storedInputs.calibrationWeightInput ?? '');
  const [editableSharedCalibrations, setEditableSharedCalibrations] = useState(
    () => sharedCalibrations ?? {},
  );
  const [desiredPpmInput, setDesiredPpmInput] = useState(storedInputs.desiredPpmInput ?? '');
  const [desiredSaltMgInput, setDesiredSaltMgInput] = useState(storedInputs.desiredSaltMgInput ?? '');
  const [desiredDoseBasis, setDesiredDoseBasis] = useState<'caco3' | 'salt-mg'>(
    storedInputs.desiredDoseBasis === 'salt-mg' ? 'salt-mg' : 'caco3',
  );
  const preparationCardRef = useRef<HTMLElement | null>(null);
  const [preparationJpgStatus, setPreparationJpgStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    setEditableSharedCalibrations(sharedCalibrations ?? {});
  }, [sharedCalibrations]);

  const stockWeightG = Math.max(0, Number(stockWeightInput) || 0);
  const finalLiters = volumeToLiters(finalVolumeInput, volumeUnit);
  const selectedSharedCalibration = editableSharedCalibrations[dropperStyle];
  const calibrationResolution = resolveDiyDropperCalibration(
    dropperStyle,
    editableSharedCalibrations,
    { dropsInput: calibrationDropsInput, weightInput: calibrationWeightInput, style: dropperStyle },
    straightDropsPerMl,
  );
  const calibrationDrops = Number(calibrationResolution.calibration?.dropsInput ?? 0);
  const calibrationWeightG = Number(calibrationResolution.calibration?.weightInput ?? 0);
  const hasCalibration = calibrationResolution.calibration !== null;
  const assumedDropsPerMl = lotusDropsPerMl(dropperStyle, straightDropsPerMl);
  const activeDropsPerMl = calibrationResolution.dropsPerMl;
  const targetCaCo3Ppm = computeDiyCaCo3PpmPerDrop({
    salt,
    formMolarMass: form.molarMass,
    targetPpm,
    strength: 1,
    stockVolumeMl: 1,
    dropsPerMl: 1,
    finalLiters: 1,
  });
  const defaultDesiredPpm = 5;
  const defaultDesiredSaltMg = 1;
  const desiredPpm = Math.max(0, Number(desiredPpmInput) || defaultDesiredPpm);
  const desiredSaltMg = Math.max(0, Number(desiredSaltMgInput) || defaultDesiredSaltMg);
  const dropWeightG = hasCalibration
    ? calibrationWeightG / calibrationDrops
    : (activeDropsPerMl > 0 ? 1 / activeDropsPerMl : 0);
  const caCo3EquivalentPerPhysicalGram = diyCaCo3EquivalentPerPhysicalGram(salt, form.molarMass);
  const saltMassMg = desiredDoseBasis === 'salt-mg'
    ? desiredSaltMg * stockWeightG / dropWeightG
    : desiredPpm > 0 && finalLiters > 0 && stockWeightG > 0 && dropWeightG > 0 && caCo3EquivalentPerPhysicalGram > 0
      ? desiredPpm * finalLiters * stockWeightG / dropWeightG / caCo3EquivalentPerPhysicalGram
      : 0;
  const baseSaltMassMg = computeRecipeStockSaltMassMg(
    targetPpm,
    1,
    form.molarMass,
    salt.anhydrousMass,
  );
  const strength = baseSaltMassMg > 0 ? saltMassMg / baseSaltMassMg : 0;
  const targetPhysicalSaltMgForBatch = targetPpm > 0 && finalLiters > 0
    ? targetPpm * finalLiters * form.molarMass / salt.anhydrousMass
    : 0;
  const doseDrops = desiredDoseBasis === 'salt-mg'
    ? desiredSaltMg > 0 ? targetPhysicalSaltMgForBatch / desiredSaltMg : 0
    : desiredPpm > 0 ? targetCaCo3Ppm / desiredPpm : 0;
  const doseMl = activeDropsPerMl > 0 ? doseDrops / activeDropsPerMl : 0;
  const practicalDoseDrops = doseDrops > 0 ? Math.max(1, Math.round(doseDrops)) : 0;
  const practicalDoseMl = activeDropsPerMl > 0 ? practicalDoseDrops / activeDropsPerMl : 0;
  const totalConcentrateMassG = stockWeightG;
  const waterMassG = Math.max(0, totalConcentrateMassG - saltMassMg / 1000);
  const saltGPer100MlWater = waterMassG > 0 ? (saltMassMg / 1000) / waterMassG * 100 : 0;
  const solubilityLimitGPer100Ml = getSaltSolubilityLimitGPer100Ml(salt.id, formIdx);
  const willDissolve = solubilityLimitGPer100Ml == null || saltGPer100MlWater <= solubilityLimitGPer100Ml;
  const effectiveSaltMgPerDrop = stockWeightG > 0 && dropWeightG > 0
    ? saltMassMg * dropWeightG / stockWeightG
    : 0;
  const weightPerDrop = hasCalibration ? calibrationWeightG / calibrationDrops : 0;

  useEffect(() => {
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      stockWeightInput,
      stockVolumeInput: storedInputs.stockVolumeInput,
      finalVolumeInput,
      finalVolumeInputs,
      calibrationDropsInput,
      calibrationWeightInput,
      desiredPpmInput,
      desiredSaltMgInput,
      desiredDoseBasis,
    } satisfies DiyConcentrateStoredInputs);
  }, [
    calibrationDropsInput,
    calibrationWeightInput,
    desiredPpmInput,
    desiredSaltMgInput,
    desiredDoseBasis,
    finalVolumeInput,
    finalVolumeInputs,
    stockWeightInput,
  storedInputs.stockVolumeInput,
  ]);

  useEffect(() => {
    if (!desiredPpmInput && defaultDesiredPpm > 0) setDesiredPpmInput(recipeConcentrateNumber(defaultDesiredPpm, 3));
  }, [defaultDesiredPpm, desiredPpmInput]);

  useEffect(() => {
    onPlanChange({
      strategy: 'individual',
      strategyLabel: 'Single salt',
      strength,
      physicalSaltPpmPerDropInput: desiredDoseBasis === 'caco3' && desiredPpm > 0 ? String(desiredPpm) : null,
      maxSafeStrength: null,
      dropperStyle,
      straightDropsPerMl,
      measuredDropsPerMl: hasCalibration ? activeDropsPerMl : null,
      calibrationDrops: hasCalibration ? calibrationDrops : null,
      calibrationWeightG: hasCalibration ? calibrationWeightG : null,
      activeDropsPerMl,
      finalLiters,
      totalSaltMgPerMl: stockWeightG > 0 ? saltMassMg / stockWeightG : 0,
      totalSaltMgPerDrop: effectiveSaltMgPerDrop,
      saltEquivalentPpmPerDrop: stockWeightG > 0 && dropWeightG > 0 && finalLiters > 0
        ? targetPpm * strength * dropWeightG / stockWeightG / finalLiters
        : 0,
      dropsPerLiter: doseDrops,
      batchDrops: doseDrops,
      groups: [{
        id: `salt:${salt.id}`,
        name: `${salt.name} Concentrate`,
        volumeMl: stockWeightG,
        strength,
        maxSafeStrength: 0,
        saltIds: [salt.id],
      }],
    });
  }, [
    activeDropsPerMl,
    calibrationDrops,
    calibrationWeightG,
    doseDrops,
    dropperStyle,
    effectiveSaltMgPerDrop,
    finalLiters,
    hasCalibration,
    onPlanChange,
    salt.id,
    saltMassMg,
    stockWeightG,
    straightDropsPerMl,
    strength,
    targetPpm,
    desiredPpm,
    desiredSaltMg,
    desiredDoseBasis,
  ]);

  const updateFinalVolume = (value: string) => {
    setFinalVolumeInputs(previous => updateVolumeInputValue(previous, volumeUnit, value));
  };
  const finalVolumeLabel = volumeUnitLabel(volumeUnit);
  const volumeLabel = volumeUnitShortLabel(volumeUnit);
  const toggleBatchVolumeUnit = () => onToggleVolumeUnit();
  const updateSharedCalibration = (
    field: 'dropsInput' | 'weightInput',
    value: string,
  ) => {
    const current = editableSharedCalibrations[dropperStyle] ?? {
      dropsInput: calibrationDropsInput,
      weightInput: calibrationWeightInput,
      style: dropperStyle,
    };
    const next = { ...current, [field]: value, style: dropperStyle };
    setEditableSharedCalibrations(previous => ({
      ...previous,
      [dropperStyle]: next,
    }));
    setCalibrationDropsInput(next.dropsInput);
    setCalibrationWeightInput(next.weightInput);
    saveDiyConcentrateInputs(
      withDiyLotusCalibration(loadDiyConcentrateInputs(), dropperStyle, next),
    );
  };
  const handleSavePreparationJpg = async () => {
    const source = preparationCardRef.current;
    if (!source || preparationJpgStatus === 'saving') return;
    setPreparationJpgStatus('saving');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(source, {
        backgroundColor: '#1e293b',
        scale: 2,
        useCORS: true,
        logging: false,
        onclone: clonedDocument => {
          clonedDocument
            .querySelectorAll<HTMLElement>('[data-diy-preparation-export-ignore]')
            .forEach(element => element.remove());
        },
      });
      const jpg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
      if (!jpg) throw new Error('Preparation card JPG could not be created.');
      const url = URL.createObjectURL(jpg);
      const link = document.createElement('a');
      const saltSlug = salt.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'single-salt';
      link.href = url;
      link.download = `diy-${saltSlug}-preparation.jpg`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPreparationJpgStatus('saved');
      window.setTimeout(() => setPreparationJpgStatus('idle'), 2200);
    } catch {
      setPreparationJpgStatus('error');
    }
  };

  return (
    <main ref={preparationCardRef} className="space-y-3">
      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-5">
        <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200/70">
          <Beaker className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
          <span>Concentrate weight and batch volume</span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Concentrate weight</span>
            <span className="mt-1 flex items-center gap-2">
              <StableNumberInput min="1" step="1" value={stockWeightInput} onChange={event => setStockWeightInput(event.target.value)} className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" aria-label="DIY concentrate weight in grams" />
              <span className="text-sm text-slate-400">g</span>
            </span>
          </label>
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
            <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">Batch volume <button type="button" onClick={toggleBatchVolumeUnit} className="text-cyan-300">{finalVolumeLabel}</button></span>
            <span className="mt-1 flex items-center gap-2">
              <StableNumberInput min="0.1" step="0.1" value={finalVolumeInput} onChange={event => updateFinalVolume(event.target.value)} className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" aria-label={`DIY batch volume in ${finalVolumeLabel}`} />
              <span className="text-sm text-slate-400">{volumeLabel}</span>
            </span>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-sky-300/30 bg-gradient-to-br from-sky-400/[0.08] via-slate-800/80 to-blue-500/[0.06] p-4 shadow-xl sm:p-5">
        <div className="flex items-start gap-3">
          <Pipette className="mt-0.5 h-5 w-5 shrink-0 text-sky-200" aria-hidden="true" />
          <div>
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-sky-100/80">Dropper calibration</div>
            <h2 className="mt-1 text-base font-semibold text-white">
              {calibrationResolution.source === 'guide'
                ? 'Calibration in use'
                : calibrationResolution.source === 'awaiting-guide'
                  ? 'Enter this tip calibration'
                  : 'Measure this before dosing'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {calibrationResolution.source === 'guide'
                ? `Using the saved ${dropperStyle} tip calibration shared with the Watermancer Guide and DIY Lotus Drops.`
                : calibrationResolution.source === 'awaiting-guide'
                  ? `No ${dropperStyle} tip calibration is saved yet. Enter both measurements here to use your measured rate.`
                  : 'Drop size varies by bottle and tip. Measurements entered here are shared with the Guide and DIY Lotus Drops.'}
            </p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-sky-200/15 bg-slate-950/30 p-1" role="group" aria-label="Stock Builder dropper tip style">
          {(['straight', 'round'] as const).map(style => {
            const guideRate = getDiyDropperRateForStyle(style, straightDropsPerMl, sharedCalibrations);
            const displayedRate = style === dropperStyle && calibrationResolution.source === 'manual'
              ? activeDropsPerMl
              : guideRate;
            return (
              <button
                key={style}
                type="button"
                onClick={() => onDropperStyleChange(style)}
                aria-pressed={dropperStyle === style}
                aria-label={`${style === 'straight' ? 'Straight' : 'Round'} tip, ${displayedRate.toFixed(1)} drops per mL`}
                data-testid={`diy-stock-builder-tip-${style}`}
                className={`rounded-md px-2 py-2 text-left text-[10px] font-semibold capitalize transition ${
                  dropperStyle === style
                    ? 'bg-sky-400/15 text-sky-100 shadow-sm'
                    : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
                }`}
              >
                {style} tip · {displayedRate.toFixed(1)} drops/mL
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="rounded-xl border border-sky-200/20 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Measured number of drops</span>
            <StableNumberInput
              min="1"
              step="1"
              value={selectedSharedCalibration?.dropsInput
                ?? (calibrationResolution.source === 'awaiting-guide' ? '' : calibrationDropsInput)}
              onChange={event => updateSharedCalibration('dropsInput', event.target.value)}
              placeholder="e.g. 100"
              className="mt-1 w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none"
              aria-label="Measured number of drops"
            />
          </label>
          <label className="rounded-xl border border-sky-200/20 bg-slate-950/25 px-3 py-2.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Measured weight</span>
            <span className="mt-1 flex items-center gap-2">
              <StableNumberInput
                min="0.01"
                step="0.01"
                value={selectedSharedCalibration?.weightInput
                  ?? (calibrationResolution.source === 'awaiting-guide' ? '' : calibrationWeightInput)}
                onChange={event => updateSharedCalibration('weightInput', event.target.value)}
                placeholder="e.g. 5"
                className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none"
                aria-label="Measured drop weight in grams"
              />
              <span className="text-sm text-slate-400">g</span>
            </span>
          </label>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <SummaryMetric
            label={calibrationResolution.source === 'guide' ? 'Water mass per drop' : 'Weight per drop'}
            value={hasCalibration ? `${weightPerDrop.toFixed(4)} g` : 'Not measured'}
            detail={calibrationResolution.source === 'guide' ? 'shared' : hasCalibration ? 'calibrated' : 'assumed'}
            tone="sky"
          />
          <SummaryMetric label="Drops per mL" value={activeDropsPerMl.toFixed(1)} detail={calibrationResolution.source === 'guide' ? 'shared' : calibrationResolution.source === 'manual' ? 'measured' : 'assumed'} tone="sky" />
          <SummaryMetric
            label="Calibration status"
            value={calibrationResolution.source === 'guide'
              ? 'Shared value'
              : calibrationResolution.source === 'manual' ? 'Active' : 'Assumption'}
            detail={calibrationResolution.source === 'guide'
              ? 'Guide + Lotus Drops'
              : calibrationResolution.source === 'awaiting-guide'
                ? 'complete the measurement'
                : calibrationResolution.source === 'manual' ? 'used in dose' : 'measure for accuracy'}
            tone={hasCalibration ? 'emerald' : 'slate'}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-cyan-300/25 bg-slate-800/70 p-4 shadow-xl sm:p-5">
        <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200/70">
          <Droplet className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
          <span>Desired dose</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-cyan-200/15 bg-slate-950/30 p-1" role="group" aria-label="Desired dose basis">
          <button
            type="button"
            onClick={() => setDesiredDoseBasis('caco3')}
            aria-pressed={desiredDoseBasis === 'caco3'}
            className={`whitespace-nowrap rounded-md px-2 py-1.5 text-[11px] font-semibold leading-none transition ${
              desiredDoseBasis === 'caco3'
                ? 'bg-cyan-400/15 text-cyan-100 shadow-sm'
                : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
            }`}
          >
            ppm as CaCO₃
          </button>
          <button
            type="button"
            onClick={() => setDesiredDoseBasis('salt-mg')}
            aria-pressed={desiredDoseBasis === 'salt-mg'}
            className={`whitespace-nowrap rounded-md px-2 py-1.5 text-[11px] font-semibold leading-none transition ${
              desiredDoseBasis === 'salt-mg'
                ? 'bg-cyan-400/15 text-cyan-100 shadow-sm'
                : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
            }`}
          >
            mg salt per drop
          </button>
        </div>
        <label className="mt-3 block rounded-xl border border-cyan-200/20 bg-slate-950/25 px-3 py-2.5">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {desiredDoseBasis === 'caco3' ? 'Desired ppm as CaCO₃ per drop' : 'Desired physical salt mass per drop'}
          </span>
          <span className="mt-1 flex items-center gap-2">
            <StableNumberInput
              min="0.01"
              step="0.01"
              value={desiredDoseBasis === 'caco3'
                ? desiredPpmInput || recipeConcentrateNumber(defaultDesiredPpm, 3)
                : desiredSaltMgInput || recipeConcentrateNumber(defaultDesiredSaltMg, 3)}
              title={desiredDoseBasis === 'salt-mg'
                ? formatMilligramsAsGrams(Number(desiredSaltMgInput || recipeConcentrateNumber(defaultDesiredSaltMg, 3)))
                : undefined}
              onChange={event => {
                if (desiredDoseBasis === 'caco3') setDesiredPpmInput(event.target.value);
                else setDesiredSaltMgInput(event.target.value);
              }}
              className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none"
              aria-label={desiredDoseBasis === 'caco3' ? 'Desired CaCO3 ppm per drop' : 'Desired physical salt milligrams per drop'}
            />
            <span
              className="text-sm text-slate-400"
              title={desiredDoseBasis === 'salt-mg'
                ? formatMilligramsAsGrams(Number(desiredSaltMgInput || recipeConcentrateNumber(defaultDesiredSaltMg, 3)))
                : undefined}
            >
              {desiredDoseBasis === 'caco3' ? 'ppm' : 'mg'}
            </span>
          </span>
        </label>
      </section>

      <section className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[0.08] via-slate-800/75 to-slate-800/70 p-4 shadow-xl sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-200/75">
            <ListChecks className="h-4 w-4 text-emerald-200/80" aria-hidden="true" />
            <span>Preparation</span>
          </div>
          <button
            type="button"
            onClick={handleSavePreparationJpg}
            disabled={preparationJpgStatus === 'saving'}
            data-diy-preparation-export-ignore
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
              preparationJpgStatus === 'saved'
                ? 'border-emerald-300/35 bg-emerald-400/10 text-emerald-100'
                : preparationJpgStatus === 'error'
                  ? 'border-rose-300/35 bg-rose-400/10 text-rose-200'
                  : 'border-emerald-200/25 bg-slate-950/25 text-emerald-100 hover:border-emerald-200/55 hover:bg-emerald-400/10'
            } disabled:cursor-wait disabled:opacity-70`}
            aria-label="Save preparation card as JPG"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {preparationJpgStatus === 'saving'
              ? 'Saving…'
              : preparationJpgStatus === 'saved'
                ? 'Saved JPG'
                : preparationJpgStatus === 'error'
                  ? 'Try again'
                  : 'Save JPG'}
          </button>
        </div>
        <h2 className="mt-1 text-base font-semibold text-white">Make this concentrate</h2>
        <div className="mt-3 space-y-2 text-xs text-slate-300">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-3">
            <span>
              1. Weigh {form.label}{' '}
              <strong
                className="font-semibold text-[color:var(--salt-primary)]"
                style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}
              >
                {salt.name}
              </strong>
            </span>
            <strong className="tabular-nums text-emerald-100">
              <MilligramTooltipText text={recipeConcentrateMassLabel(saltMassMg / 1000)} />
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-3">
            {desiredDoseBasis === 'salt-mg' ? (
              <>
                <span>2. Add RO or distilled water to {totalConcentrateMassG.toFixed(3)} g total</span>
                <strong className="text-right tabular-nums text-emerald-100">{waterMassG.toFixed(3)} g water</strong>
              </>
            ) : (
              <>
                <span>2. Add RO or distilled water</span>
                <strong className="tabular-nums text-emerald-100">{waterMassG.toFixed(2)} g</strong>
              </>
            )}
          </div>
          <div className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-3 ${
            willDissolve
              ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-50'
              : 'border-rose-300/30 bg-rose-400/[0.08] text-rose-50'
          }`}>
            <span className="flex items-center gap-2">
              {willDissolve
                ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                : <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />}
              <span>{willDissolve ? 'Dissolves at this concentration' : 'May not fully dissolve'}</span>
            </span>
            <strong className="text-right text-[10px] tabular-nums">
              {saltGPer100MlWater.toFixed(2)} / {solubilityLimitGPer100Ml == null ? '—' : solubilityLimitGPer100Ml.toFixed(2)} g per 100 mL
            </strong>
          </div>
        </div>
      </section>
    </main>
  );
}

function RecipeConcentrateBuilder({
  handoff,
  volumeUnit,
  dropsPerMl,
  dropperStyle,
  onDropperStyleChange,
  straightDropsPerMl,
  restoredPlan,
  onToggleVolumeUnit,
  onClear,
  onPlanChange,
  singleSaltOnly = false,
  sharedCalibrations,
}: {
  handoff: ConcentrateRecipeHandoff;
  volumeUnit: VolumeUnit;
  dropsPerMl: number;
  dropperStyle: LotusDropperStyle;
  onDropperStyleChange: (style: LotusDropperStyle) => void;
  straightDropsPerMl: number;
  restoredPlan: ConcentratePlanSnapshot | null;
  onToggleVolumeUnit: () => void;
  onClear: () => void;
  onPlanChange: (plan: ConcentratePlanSnapshot) => void;
  singleSaltOnly?: boolean;
  sharedCalibrations?: Partial<Record<LotusDropperStyle, LotusDropperCalibration>>;
}) {
  const [strengthInput, setStrengthInput] = useState('500');
  const [physicalSaltPpmPerDropInput, setPhysicalSaltPpmPerDropInput] = useState<string | null>(null);
  const [stockStrategy, setStockStrategy] = useState<ConcentrateStrategy>(
    singleSaltOnly ? 'all-in-one' : 'gh-kh',
  );
  const [stockStrengthInputs, setStockStrengthInputs] = useState<Record<string, string>>({
    hardness: '500',
    alkalinity: '500',
    citrate: '500',
    'all-in-one': '500',
  });
  const [stockVolumeInputs, setStockVolumeInputs] = useState<Record<string, string>>({
    hardness: '100',
    alkalinity: '100',
    citrate: '100',
    'all-in-one': '100',
  });
  const [saltMassScales, setSaltMassScales] = useState<Record<string, number>>({});
  const [saltMassInputs, setSaltMassInputs] = useState<Record<string, Record<string, string>>>({});
  const [measuredDropsPerMlInput, setMeasuredDropsPerMlInput] = useState('');
  const [finalVolumeInputs, setFinalVolumeInputs] = useState(() =>
    createVolumeInputValues(String(handoff.finalLiters)),
  );
  const finalVolumeInput = finalVolumeInputs[volumeUnit];

  const saltTargets = Object.fromEntries(
    Object.entries(handoff.salts).map(([saltId, entry]) => [saltId, num(entry.target)]),
  );
  const formIdxBySaltId = Object.fromEntries(
    Object.entries(handoff.salts).map(([saltId, entry]) => [saltId, entry.formIdx]),
  );
  const compatibleStockGroups = splitIntoStockGroups(saltTargets);
  const activeSaltIds = Object.entries(saltTargets)
    .filter(([, target]) => target > 0)
    .map(([saltId]) => saltId);
  const individualStockGroups: RecipeBottleGroup[] = compatibleStockGroups.flatMap(group =>
    group.saltIds.map(saltId => {
      const salt = SALTS.find(item => item.id === saltId);
      const individualColor: Record<string, RecipeBottleGroup['color']> = {
        mgso4: 'cyan',
        mgcl2: 'sky',
        cacl2: 'violet',
        nahco3: 'amber',
        khco3: 'violet',
        nacl: 'cyan',
        kcl: 'sky',
        mgcit: 'amber',
        cacit: 'violet',
        calact: 'amber',
        mggly: 'sky',
      };
      return {
        ...group,
        id: `salt:${saltId}`,
        name: `${salt?.name ?? 'Salt'} Stock`,
        saltIds: [saltId],
        color: individualColor[saltId] ?? group.color,
      };
    }),
  );
  const allInOneStockGroups: RecipeBottleGroup[] = activeSaltIds.length > 0
    ? [{
        id: 'all-in-one',
        name: 'All-in-one Stock',
        saltIds: activeSaltIds,
        color: 'violet',
      }]
    : [];
  const stockGroups: RecipeBottleGroup[] = stockStrategy === 'all-in-one'
    ? allInOneStockGroups
    : stockStrategy === 'individual'
      ? individualStockGroups
      : compatibleStockGroups;
  const groupTargetsFor = (group: { saltIds: string[] }) => Object.fromEntries(
    group.saltIds.map(saltId => [saltId, saltTargets[saltId] ?? 0]),
  );
  const groupFormsFor = (group: { saltIds: string[] }) => Object.fromEntries(
    group.saltIds.map(saltId => [saltId, formIdxBySaltId[saltId] ?? 0]),
  );
  const rawStrength = Math.max(0, Number(strengthInput) || 0);
  const allInOneStockVolumeMl = Math.max(0, Number(stockVolumeInputs['all-in-one'] ?? '100') || 0);
  const groupVolumeMlFor = (group: { id: string }) =>
    Math.max(0, Number(stockVolumeInputs[group.id] ?? '100') || 0);
  const finalLiters = volumeToLiters(finalVolumeInput, volumeUnit);
  const measuredDropsPerMl = Number(measuredDropsPerMlInput);
  const hasMeasuredDropsPerMl = Number.isFinite(measuredDropsPerMl) && measuredDropsPerMl > 0;
  const activeDropsPerMl = hasMeasuredDropsPerMl
    ? measuredDropsPerMl
    : lotusDropsPerMl(dropperStyle, straightDropsPerMl);
  const hasPinnedDropTarget = stockStrategy === 'all-in-one'
    && physicalSaltPpmPerDropInput !== null
    && Number(physicalSaltPpmPerDropInput) > 0;
  const pinnedStrength = hasPinnedDropTarget
    ? singleSaltOnly
      ? computeDiyConcentrateStrengthForCaCo3PpmPerDrop({
        saltId: activeSaltIds[0] ?? '',
        targetPpm: saltTargets[activeSaltIds[0] ?? ''] ?? 0,
        stockWeightG: allInOneStockVolumeMl,
        dropWeightG: activeDropsPerMl > 0 ? 1 / activeDropsPerMl : 0,
        finalLiters,
        caCo3PpmPerDrop: Number(physicalSaltPpmPerDropInput),
      })
      : computeRecipeConcentrateStrengthForPhysicalSaltPpm({
        saltTargets,
        formIdxBySaltId,
        stockVolumeMl: allInOneStockVolumeMl,
        dropsPerMl: activeDropsPerMl,
        finalLiters,
        physicalSaltPpmPerDrop: Number(physicalSaltPpmPerDropInput),
      })
    : 0;
  const strength = pinnedStrength > 0 ? pinnedStrength : rawStrength;
  const dropDosingOptions = {
    minimumFinalLiters: 0.1,
    minimumDrops: 1,
    dropsPerMl: activeDropsPerMl,
  };
  const groupMaxSafeStrengthFor = (group: { id: string; saltIds: string[] }) =>
    findRecommendedAllInOneConcentrateStrength(
      groupTargetsFor(group),
      undefined,
      groupFormsFor(group),
      { ...dropDosingOptions, stockVolumeMl: groupVolumeMlFor(group) },
    );
  const maxSafeStrengthByStrategy = {
    'gh-kh': compatibleStockGroups.length > 0
      ? Math.min(...compatibleStockGroups.map(groupMaxSafeStrengthFor))
      : null,
    'all-in-one': allInOneStockGroups.length > 0
      ? groupMaxSafeStrengthFor(allInOneStockGroups[0])
      : null,
    individual: individualStockGroups.length > 0
      ? Math.min(...individualStockGroups.map(groupMaxSafeStrengthFor))
      : null,
  };
  const maxSafeStrength = maxSafeStrengthByStrategy[stockStrategy];
  const stockStrategyDetails = stockStrategy === 'all-in-one'
    ? { label: 'All-in-one', helper: 'Every active salt shares one bottle.' }
    : stockStrategy === 'individual'
      ? { label: 'Separate salts', helper: 'One bottle per active salt.' }
      : { label: 'GH + KH', helper: 'Use separate bottles for compatible groups.' };
  const planGroupSignature = stockGroups.map(group => `${group.id}:${group.saltIds.join(',')}`).join('|');
  const planVolumeSignature = Object.entries(stockVolumeInputs).sort(([a], [b]) => a.localeCompare(b)).map(([id, value]) => `${id}:${value}`).join('|');
  const planStrengthSignature = Object.entries(stockStrengthInputs).sort(([a], [b]) => a.localeCompare(b)).map(([id, value]) => `${id}:${value}`).join('|');
  const planFormSignature = Object.entries(formIdxBySaltId).sort(([a], [b]) => a.localeCompare(b)).map(([id, value]) => `${id}:${value}`).join('|');
  const dropEquivalents = computeRecipeConcentrateDropEquivalents({
    saltTargets,
    formIdxBySaltId,
    strength: stockStrategy === 'all-in-one' ? strength : 0,
    stockVolumeMl: allInOneStockVolumeMl,
    dropsPerMl: activeDropsPerMl,
    finalLiters,
  });
  const allInOneWarnings = stockStrategy === 'all-in-one' && strength > 0
    ? checkConcentrate(strength, saltTargets, formIdxBySaltId, allInOneStockVolumeMl)
    : [];
  const doseReferenceLabel = volumeUnit === 'gallons' ? '1 US gallon' : '1 L';
  const doseReferenceLiters = volumeUnit === 'gallons' ? US_GALLON_IN_LITERS : 1;
  const doseMlPerReference = stockStrategy === 'all-in-one' && strength > 0
    ? allInOneStockVolumeMl / strength * doseReferenceLiters
    : 0;
  const allInOneStrengthIsSafe = stockStrategy !== 'all-in-one'
    || (maxSafeStrength != null && strength > 0 && strength <= maxSafeStrength);
  const limitingConstraint = findConcentrateLimitingConstraint(
    saltTargets,
    formIdxBySaltId,
    undefined,
    { ...dropDosingOptions, stockVolumeMl: allInOneStockVolumeMl },
  );
  const updateStrength = (groupId: string, value: string) => {
    setSaltMassScales(previous => ({ ...previous, [groupId]: 1 }));
    setSaltMassInputs(previous => ({ ...previous, [groupId]: {} }));
    if (stockStrategy === 'all-in-one') {
      setPhysicalSaltPpmPerDropInput(null);
      setStrengthInput(value);
      return;
    }
    setStockStrengthInputs(previous => ({ ...previous, [groupId]: value }));
  };
  const updateSaltMass = (groupId: string, saltId: string, value: string, currentMassMg: number) => {
    const nextMassMg = Number(value);
    if (!Number.isFinite(nextMassMg) || nextMassMg <= 0 || currentMassMg <= 0) return;
    const ratio = nextMassMg / currentMassMg;
    const currentVolume = Math.max(0, Number(stockVolumeInputs[groupId] ?? '100') || 0);
    setSaltMassScales(previous => ({ ...previous, [groupId]: 1 }));
    setSaltMassInputs(previous => ({
      ...previous,
      [groupId]: { ...(previous[groupId] ?? {}), [saltId]: value },
    }));
    setStockVolumeInputs(previous => ({ ...previous, [groupId]: recipeConcentrateNumber(currentVolume * ratio, 2) }));
    if (groupId === 'all-in-one') setPhysicalSaltPpmPerDropInput(null);
  };
  const updateStockVolume = (groupId: string, value: string) => {
    setSaltMassScales(previous => ({ ...previous, [groupId]: 1 }));
    setSaltMassInputs(previous => ({ ...previous, [groupId]: {} }));
    setStockVolumeInputs(previous => ({ ...previous, [groupId]: value }));
  };

  useEffect(() => {
    const initialAllInOneStrength = allInOneStockGroups.length > 0
      ? groupMaxSafeStrengthFor(allInOneStockGroups[0])
      : 1;
    const initialStockStrengths = Object.fromEntries(
      compatibleStockGroups.map(group => [group.id, String(groupMaxSafeStrengthFor(group))]),
    );
    const restored = restoredPlan && restoredPlan.strategy ? restoredPlan : null;
    setStrengthInput(
      restored && !singleSaltOnly
        ? String(restored.strength)
        : recipeConcentrateNumber(initialAllInOneStrength, 2),
    );
    setPhysicalSaltPpmPerDropInput(restored?.physicalSaltPpmPerDropInput ?? null);
    setStockStrategy(singleSaltOnly ? 'all-in-one' : restored?.strategy ?? 'gh-kh');
    setStockStrengthInputs(restored
      && !singleSaltOnly
      ? Object.fromEntries(restored.groups.map(group => [group.id, String(group.strength)]))
      : {
          hardness: initialStockStrengths.hardness ?? '1',
          alkalinity: initialStockStrengths.alkalinity ?? '1',
          citrate: initialStockStrengths.citrate ?? '1',
          'all-in-one': recipeConcentrateNumber(initialAllInOneStrength, 2),
        });
    setStockVolumeInputs(restored
      && !singleSaltOnly
      ? Object.fromEntries(restored.groups.map(group => [group.id, String(group.volumeMl)]))
      : {
          hardness: '100',
          alkalinity: '100',
          citrate: '100',
          'all-in-one': '100',
        });
    setMeasuredDropsPerMlInput(
      restored?.measuredDropsPerMl != null ? String(restored.measuredDropsPerMl) : '',
    );
    const restoredFinalLiters = restored?.finalLiters && restored.finalLiters > 0
      ? restored.finalLiters
      : handoff.finalLiters;
    setFinalVolumeInputs(previous => ({ ...previous, liters: String(restoredFinalLiters) }));
  }, [handoff, singleSaltOnly]);

  useEffect(() => {
    onPlanChange({
      strategy: stockStrategy,
      strategyLabel: stockStrategyDetails.label,
      strength,
      physicalSaltPpmPerDropInput,
      maxSafeStrength,
      dropperStyle,
      straightDropsPerMl,
      measuredDropsPerMl: hasMeasuredDropsPerMl ? measuredDropsPerMl : null,
      activeDropsPerMl,
      finalLiters,
      totalSaltMgPerMl: dropEquivalents.totalSaltMgPerMl,
      totalSaltMgPerDrop: dropEquivalents.totalSaltMgPerDrop,
      saltEquivalentPpmPerDrop: dropEquivalents.saltEquivalentPpmPerDrop,
      dropsPerLiter: dropEquivalents.dropsPerLiter,
      batchDrops: dropEquivalents.batchDrops,
      groups: stockGroups.map(group => ({
        id: group.id,
        name: group.name.replace(/ Stock$/, ' Concentrate'),
        volumeMl: Math.max(0, Number(stockVolumeInputs[group.id] ?? '100') || 0),
        strength: stockStrategy === 'all-in-one' ? strength : Math.max(0, Number(stockStrengthInputs[group.id] ?? '0') || 0),
        maxSafeStrength: groupMaxSafeStrengthFor(group),
        saltIds: [...group.saltIds],
      })),
    });
  }, [
    activeDropsPerMl,
    dropEquivalents.batchDrops,
    dropEquivalents.dropsPerLiter,
    dropEquivalents.saltEquivalentPpmPerDrop,
    dropEquivalents.totalSaltMgPerDrop,
    dropEquivalents.totalSaltMgPerMl,
    finalLiters,
    hasMeasuredDropsPerMl,
    maxSafeStrength,
    measuredDropsPerMl,
    onPlanChange,
    physicalSaltPpmPerDropInput,
    planFormSignature,
    planGroupSignature,
    planStrengthSignature,
    planVolumeSignature,
    stockStrategy,
    stockStrategyDetails.label,
    strength,
    straightDropsPerMl,
    dropperStyle,
  ]);

  if (singleSaltOnly) {
    return (
      <DiySingleSaltConcentratePanel
        handoff={handoff}
        volumeUnit={volumeUnit}
        dropperStyle={dropperStyle}
        onDropperStyleChange={onDropperStyleChange}
        straightDropsPerMl={straightDropsPerMl}
        onToggleVolumeUnit={onToggleVolumeUnit}
        onPlanChange={onPlanChange}
        sharedCalibrations={sharedCalibrations}
      />
    );
  }

  const updateFinalVolume = (value: string) => {
    setFinalVolumeInputs(previous => updateVolumeInputValue(previous, volumeUnit, value));
  };
  const modeHeader = stockStrategy === 'gh-kh'
    ? { badge: 'GH + KH', description: 'compatible minerals stay in separate bottles', heading: 'Two bottles. One balanced water.', intro: 'Prepare each compatible stock, then add both to the finished water.' }
    : stockStrategy === 'individual'
      ? { badge: 'Separate salts', description: 'one bottle per active salt', heading: 'One bottle per salt.', intro: 'Tune each stock independently, then dose every bottle into the finished water.' }
      : { badge: 'All-in-one', description: 'recipe proportions stay locked', heading: 'One bottle. One answer.', intro: 'Set the stock strength once, then dose the finished water in drops.' };

  return (
    <main className="recipe-concentrate-shell space-y-3">
      <section className="recipe-concentrate-header rounded-2xl border border-fuchsia-400/25 bg-gradient-to-br from-fuchsia-500/10 via-slate-800/70 to-violet-500/10 p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-fuchsia-300/30 bg-fuchsia-400/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-fuchsia-200">{modeHeader.badge}</span>
              <span className="text-[10px] text-slate-500">{modeHeader.description}</span>
            </div>
             <h2 className="mt-2 truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">{singleSaltOnly ? 'DIY single-salt concentrate' : handoff.name}</h2>
             <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
               {singleSaltOnly
                 ? 'Prepare one selected mineral in a calibrated bottle, then dose it into your finished water.'
                 : `${modeHeader.heading} ${modeHeader.intro}`}
             </p>
          </div>
           {!singleSaltOnly && (
             <button
               type="button"
               onClick={onClear}
               className="rounded-lg border border-slate-600/70 bg-slate-900/40 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white"
             >
               Clear imported recipe
             </button>
           )}
        </div>
      </section>

       {!singleSaltOnly && <div className="recipe-concentrate-tabs flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-950/45 p-1 shadow-xl" role="tablist" aria-label="Concentrate recipe mode">
        {([
          ['all-in-one', 'All-in-one', 'Every active salt shares one bottle'],
          ['gh-kh', 'GH + KH', 'Separate compatible groups'],
          ['individual', 'Separate salts', 'One bottle per active salt'],
        ] as const).map(([value, label, description]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={stockStrategy === value}
            title={description}
            onClick={() => {
              setStockStrategy(value);
              if (value === 'all-in-one' && maxSafeStrengthByStrategy['all-in-one'] != null) {
                setPhysicalSaltPpmPerDropInput(null);
                setStrengthInput(recipeConcentrateNumber(maxSafeStrengthByStrategy['all-in-one'], 2));
              }
            }}
            className={`flex-1 rounded-lg border px-2.5 py-2.5 text-[10px] font-semibold transition sm:text-xs ${
              stockStrategy === value
                ? 'border-fuchsia-200/70 bg-fuchsia-400/30 text-fuchsia-50 shadow-[0_0_18px_-8px_rgba(232,121,249,0.95)] ring-1 ring-fuchsia-200/40'
                : 'border-slate-700/70 bg-slate-900/55 text-slate-300 hover:border-slate-500/80 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
       </div>}

       <section className="recipe-concentrate-panel overflow-hidden rounded-2xl border border-slate-700/60">
        <div className="border-b border-slate-700/50 bg-gradient-to-r from-fuchsia-500/[0.12] via-transparent to-cyan-400/[0.08] px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-fuchsia-200/65">Concentrate workflow</div>
              <p className="mt-1 text-xs text-slate-400">{stockStrategyDetails.helper} Each card prepares one bottle and doses the same final-water amount.</p>
            </div>
            <div className="rounded-xl border border-emerald-300/20 bg-emerald-400/[0.07] px-3 py-2 text-right">
              <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-300/75">
               {maxSafeStrength != null && strength > maxSafeStrength
                 ? stockStrategy === 'all-in-one' ? 'Above recommendation' : 'Above safe ceiling'
                 : stockStrategy === 'all-in-one' ? 'Recommended AIO ceiling' : 'Modeled ceiling'}
              </div>
              <div className="mt-1 text-sm font-semibold tabular-nums text-emerald-100">
                 {stockStrategy === 'all-in-one' ? 'Recommended' : 'Max'} ×{recipeConcentrateNumber(maxSafeStrength ?? 0, 2)}
              </div>
            </div>
          </div>
        </div>
        <div className="space-y-3 p-3 sm:p-4">
          {stockGroups.length > 0 ? stockGroups.map(group => (
            <RecipeConcentrateBottleCard
              key={group.id}
              group={group}
              handoff={handoff}
              singleSaltOnly={singleSaltOnly}
              strengthInput={stockStrategy === 'all-in-one' && hasPinnedDropTarget
                ? recipeConcentrateNumber(strength, 2)
                : stockStrategy === 'all-in-one'
                  ? strengthInput
                  : stockStrengthInputs[group.id] ?? '1'}
              volumeInput={stockVolumeInputs[group.id] ?? '100'}
              saltMassScale={saltMassScales[group.id] ?? 1}
              saltMassInputs={saltMassInputs[group.id] ?? {}}
              finalVolumeInput={finalVolumeInput}
              finalLiters={finalLiters}
              volumeUnit={volumeUnit}
              dropperStyle={dropperStyle}
              straightDropsPerMl={straightDropsPerMl}
              measuredDropsPerMlInput={measuredDropsPerMlInput}
              physicalSaltPpmPerDropInput={stockStrategy === 'all-in-one' ? physicalSaltPpmPerDropInput : null}
              onStrengthChange={value => updateStrength(group.id, value)}
              onVolumeChange={value => updateStockVolume(group.id, value)}
              onFinalVolumeChange={updateFinalVolume}
              onToggleVolumeUnit={onToggleVolumeUnit}
              onDropperStyleChange={onDropperStyleChange}
              onMeasuredDropsPerMlChange={setMeasuredDropsPerMlInput}
              onPhysicalSaltPpmPerDropChange={stockStrategy === 'all-in-one'
                ? value => {
                  setSaltMassScales(previous => ({ ...previous, [group.id]: 1 }));
                  setSaltMassInputs(previous => ({ ...previous, [group.id]: {} }));
                  setPhysicalSaltPpmPerDropInput(value);
                }
                : undefined}
              onSaltMassChange={stockStrategy === 'individual'
                ? (saltId, value, currentMassMg) => updateSaltMass(group.id, saltId, value, currentMassMg)
                : undefined}
            />
          )) : (
            <div className="rounded-xl border border-amber-300/20 bg-amber-400/[0.06] px-4 py-5 text-sm text-amber-100/80">
              This recipe has no active salts to prepare.
            </div>
          )}
        </div>
      </section>

      {stockStrategy === 'all-in-one' && (
        <>
          <section className="recipe-concentrate-blend rounded-2xl border border-cyan-400/20 bg-slate-800/70 p-4 shadow-xl sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-slate-100">Recipe blend</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">{Object.keys(saltTargets).filter(id => saltTargets[id] > 0).length} active salts · ratios stay fixed</div>
                </div>
              </div>
              <div className="rounded-full border border-cyan-300/15 bg-cyan-400/[0.06] px-2.5 py-1 text-[9px] font-semibold tabular-nums text-cyan-100/75">
                <MilligramTooltip
                  amountMg={dropEquivalents.valid ? dropEquivalents.totalSaltMgPerDrop : Number.NaN}
                  suffix="/drop"
                >
                  {dropEquivalents.valid ? recipeConcentrateNumber(dropEquivalents.totalSaltMgPerDrop, 2) : '—'} mg physical salt / drop
                </MilligramTooltip>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
               {dropEquivalents.perSalt.map(row => {
                 const salt = SALTS.find(item => item.id === row.saltId);
                 return (
                 <div key={row.saltId} className="recipe-concentrate-salt-row rounded-lg px-3 py-2.5" style={salt ? saltVisualStyle(salt) : undefined}>
                  <div className="flex items-baseline justify-between gap-2">
                     <span
                       className="text-[11px] font-semibold text-[color:var(--salt-primary)]"
                       style={salt ? { '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties : undefined}
                     >
                       {row.saltName}
                     </span>
                    <span className="text-[10px] font-semibold tabular-nums text-cyan-200">
                      <MilligramTooltip amountMg={row.saltMgPerDrop} suffix="/drop">
                        {recipeConcentrateNumber(row.saltMgPerDrop, 2)} mg/drop
                      </MilligramTooltip>
                    </span>
                  </div>
                   <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px] text-slate-500">
                     <span>{row.formLabel} ·</span>
                     {salt && <SaltIonBadges salt={salt} />}
                     <span>· {recipeConcentrateNumber(row.targetPpm, 1)} ppm target</span>
                   </div>
                </div>
                 );
               })}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-slate-500">Physical salt mass includes the selected hydration form. Salt-equivalent ppm remains the recipe basis and is not a TDS-meter reading.</p>
          </section>

          <details className="recipe-concentrate-safety rounded-xl border border-amber-300/20 bg-amber-400/[0.06]">
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
              <span className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-200" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-semibold text-amber-100">
                     {allInOneStrengthIsSafe
                       ? `Why recommend ×${recipeConcentrateNumber(maxSafeStrength ?? 0, 2)}?`
                       : 'Strength is above the recommended AIO ceiling'}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-amber-100/55">Modeled ceiling · not a laboratory guarantee</span>
                </span>
              </span>
              <ChevronDown className="h-4 w-4 text-amber-100/50" aria-hidden="true" />
            </summary>
            <div className="border-t border-amber-200/15 px-4 pb-3 pt-2 text-[10px] leading-relaxed text-amber-100/65">
              {limitingConstraint.kind === 'chemical'
                ? <>Limiting constraint: <strong className="text-amber-100">{limitingConstraint.saltNames.join(', ') || 'modeled reaction'}</strong>. <MilligramTooltipText text={limitingConstraint.message} /></>
                : <MilligramTooltipText text={limitingConstraint.message} />}
              {allInOneWarnings.length > 0 && (
                <div className="mt-2 space-y-1">
                  {allInOneWarnings.map(warning => (
                    <p key={`${warning.severity}-${warning.message}`}><MilligramTooltipText text={warning.message} /></p>
                  ))}
                </div>
              )}
            </div>
          </details>
        </>
      )}

      <section className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] px-4 py-3 shadow-xl sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-emerald-100">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-emerald-300" />
            {stockStrategy === 'all-in-one'
              ? `${doseMlPerReference.toFixed(2)} mL → ${doseReferenceLabel}`
              : `${stockGroups.length} bottle doses → ${doseReferenceLabel}`}
          </span>
          <span className="text-[10px] font-normal text-emerald-100/60">{hasMeasuredDropsPerMl ? `${recipeConcentrateNumber(activeDropsPerMl, 1)} measured drops/mL` : 'dropper assumption'} · final water is shared</span>
        </div>
      </section>
    </main>
  );
}

function StepHeading({ number, title, icon }: { number: string; title: string; icon?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-slate-700/50 pb-3">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-fuchsia-400/15 text-xs font-bold text-fuchsia-200">{number}</span>
      {icon && (
        <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-fuchsia-300/20 bg-fuchsia-400/[0.08] text-fuchsia-200">
          {icon}
        </span>
      )}
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">{title}</h2>
    </div>
  );
}

function SummaryMetric({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: ReactNode;
  detail: string;
  tone: 'emerald' | 'fuchsia' | 'sky' | 'slate';
}) {
  const toneClass = tone === 'emerald'
    ? 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-200'
    : tone === 'fuchsia'
      ? 'border-fuchsia-400/20 bg-fuchsia-500/[0.06] text-fuchsia-200'
      : tone === 'sky'
        ? 'border-sky-400/20 bg-sky-500/[0.06] text-sky-200'
        : 'border-slate-700/60 bg-slate-950/25 text-slate-100';
  return (
    <div className={`rounded-xl border px-3 py-3 ${toneClass}`}>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-bold tabular-nums">{value}</div>
      <div className="mt-1 text-[10px] text-slate-500">{detail}</div>
    </div>
  );
}

function CalibrationInput({
  label,
  value,
  onChange,
  ariaLabel,
  tooltipAmountMg,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  tooltipAmountMg?: number;
}) {
  return (
    <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2">
      <span className="block text-[10px] text-slate-500">{label}</span>
      <StableNumberInput
        min="0.01"
        step="0.01"
        value={value}
        title={tooltipAmountMg === undefined ? undefined : formatMilligramsAsGrams(tooltipAmountMg)}
        onChange={event => onChange(event.target.value)}
        className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
        aria-label={ariaLabel}
      />
    </label>
  );
}

function WatermancerIonProfileCard({
  ions,
  currentFinalIons,
  finalReadingsAvailable,
  supplementalIons,
  silicaTargetEnabled,
  silicaTargetPpmInput,
  onSilicaTargetPpmInputChange,
  targetIons,
  effectiveTargetIons,
  strengthPercent,
  onStrengthPercentChange,
  profiles,
  activeProfileId,
  wmProfiles,
  allRecipes,
  savedRecipes,
  externalRecipes,
  wateringHoleWaterRecipes,
  lotusRecipes,
  referenceWaters,
  comparisonProfiles,
  profileSortMode,
  savedProfileValues,
  onProfileSortModeChange,
  watermancerTargetSource,
  onTargetSourceChange,
  onTargetOverrideChange,
  onSaveWmProfile,
  onDeleteWmProfile,
  onDeleteRecipe,
  onRenameRecipe,
  hasSaltRecipeTargets,
  onSendRecipeToConcentrate,
  onShareRecipe,
  shareStatus,
  onImportRecipeFile,
  onReset,
   onOpenIonRatios,
}: {
  ions: Partial<Record<IonId, number>>;
  currentFinalIons: Partial<Record<IonId, number>>;
  finalReadingsAvailable: boolean;
  supplementalIons: Partial<Record<SupplementalIonId, number>>;
  silicaTargetEnabled: boolean;
  silicaTargetPpmInput: string;
  onSilicaTargetPpmInputChange: (value: string) => void;
  targetIons: Partial<Record<IonId, number>>;
  effectiveTargetIons: Partial<Record<IonId, number>>;
  strengthPercent: number;
  onStrengthPercentChange: (value: number) => void;
  profiles: WaterProfile[];
  activeProfileId: string;
  wmProfiles: WatermancerProfile[];
  allRecipes: SaltRecipe[];
  savedRecipes: SaltRecipe[];
  externalRecipes: ExternalRecipe[];
  wateringHoleWaterRecipes: WateringHoleWaterRecipe[];
  lotusRecipes: LotusRecipe[];
  referenceWaters: typeof EMPIRICAL_WATERS;
  comparisonProfiles: WatermancerComparisonProfile[];
  profileSortMode: ProfilePickerSortMode;
  savedProfileValues: string[];
  onProfileSortModeChange: (mode: ProfilePickerSortMode) => void;
  watermancerTargetSource: WatermancerTargetSourceId;
  onTargetSourceChange: (source: WatermancerTargetSourceId) => void;
  onTargetOverrideChange: (targets: IonicTargetValues | null) => void;
  onSaveWmProfile: (profile: WatermancerProfile) => void;
  onDeleteWmProfile: (id: string) => void;
  onDeleteRecipe: (id: string) => void;
  onRenameRecipe: (id: string, name: string) => void;
  hasSaltRecipeTargets: boolean;
  onSendRecipeToConcentrate: () => void;
  onShareRecipe: () => void;
  shareStatus: 'idle' | 'downloaded' | 'shared' | 'error';
  onImportRecipeFile: (file: File) => void;
  onReset: () => void;
   onOpenIonRatios: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editingSilicaTarget, setEditingSilicaTarget] = useState(false);
  const [editingIonId, setEditingIonId] = useState<IonId | null>(null);
  const [draftTargets, setDraftTargets] = useState<Partial<Record<IonId, string>>>({});
  const [namingMode, setNamingMode] = useState<'new' | null>(null);
  const [newName, setNewName] = useState('');
  const [draftProfileName, setDraftProfileName] = useState('');
  const [recipeRenameMessage, setRecipeRenameMessage] = useState('');
  const [zeroProfileNamePromptOpen, setZeroProfileNamePromptOpen] = useState(false);
  const zeroProfileSaveInFlightRef = useRef(false);
  const importRecipeInputRef = useRef<HTMLInputElement>(null);
  const [compareProfilesOpen, setCompareProfilesOpen] = useState(false);
  const [strengthPopoverOpen, setStrengthPopoverOpen] = useState(false);
  const strengthPopoverRef = useRef<HTMLDivElement>(null);
  const [comparisonLeftId, setComparisonLeftId] = useState(comparisonProfiles[0]?.id ?? '');
  const [comparisonRightId, setComparisonRightId] = useState(comparisonProfiles[1]?.id ?? comparisonProfiles[0]?.id ?? '');

  useEffect(() => {
    if (!comparisonProfiles.some(profile => profile.id === comparisonLeftId)) {
      setComparisonLeftId(comparisonProfiles[0]?.id ?? '');
    }
    if (!comparisonProfiles.some(profile => profile.id === comparisonRightId)) {
      setComparisonRightId(comparisonProfiles[1]?.id ?? comparisonProfiles[0]?.id ?? '');
    }
  }, [comparisonLeftId, comparisonProfiles, comparisonRightId]);

  useEffect(() => {
    if (!silicaTargetEnabled) setEditingSilicaTarget(false);
  }, [silicaTargetEnabled]);

  useEffect(() => {
    if (!strengthPopoverOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!strengthPopoverRef.current?.contains(event.target as Node)) {
        setStrengthPopoverOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStrengthPopoverOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [strengthPopoverOpen]);

  const comparisonLeft = comparisonProfiles.find(profile => profile.id === comparisonLeftId);
  const comparisonRight = comparisonProfiles.find(profile => profile.id === comparisonRightId);
  const comparisonGhKhRatio = (profile: WatermancerComparisonProfile | undefined): number | null => {
    if (!profile) return null;
    const totals = Object.fromEntries(
      IONS.map(ion => [ion.id, Number(profile.targets[ion.id] ?? 0)]),
    ) as Record<IonId, number>;
    const kh = computeKH(totals);
    return kh > 0 ? computeGH(totals) / kh : null;
  };
  const comparisonLeftGhKh = comparisonGhKhRatio(comparisonLeft);
  const comparisonRightGhKh = comparisonGhKhRatio(comparisonRight);
  const comparisonGhKhDifference = comparisonLeftGhKh !== null && comparisonRightGhKh !== null
    ? comparisonRightGhKh - comparisonLeftGhKh
    : null;
  const comparisonIonLoad = (profile: WatermancerComparisonProfile | undefined): number => (
    profile
      ? ACTIVE_ION_IDS.reduce((total, id) => total + Math.max(Number(profile.targets[id] ?? 0), 0), 0)
      : 0
  );
  const comparisonLeftIonLoad = comparisonIonLoad(comparisonLeft);
  const comparisonRightIonLoad = comparisonIonLoad(comparisonRight);
  const comparisonShapeMatch = comparisonLeftIonLoad > 0 && comparisonRightIonLoad > 0
    ? Math.max(0, Math.min(1, 1 - (
      ACTIVE_ION_IDS.reduce((total, id) => (
        total + Math.abs(
          (Number(comparisonLeft?.targets[id] ?? 0) / comparisonLeftIonLoad)
          - (Number(comparisonRight?.targets[id] ?? 0) / comparisonRightIonLoad),
        )
      ), 0) / 2)))
    : null;
  const comparisonPickerGroups = useMemo<RecipePickerGroup[]>(() => sortProfilePickerGroups([{
    label: 'Watermancer profiles',
    accent: 'cyan',
    options: comparisonProfiles.map(profile => ({
      value: profile.id,
      label: profile.name,
    })),
  }], profileSortMode, savedProfileValues), [
    comparisonProfiles,
    profileSortMode,
    savedProfileValues,
  ]);

  const currentDropdownValue = watermancerTargetSource === 'safe-profile'
    ? `profile:${AIKI_DEFAULT_PROFILE.id}`
    : watermancerTargetSource;

  const selectedTargetSourceUrl = (() => {
    if (currentDropdownValue.startsWith('profile:')) {
      const profileId = currentDropdownValue.slice('profile:'.length);
      const referenceWater = referenceWaters.find(
        water => `${water.id}-ionic-profile` === profileId,
      );
      return referenceWater?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('recipe:')) {
      return allRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('recipe:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('saved:')) {
      return wmProfiles.find(
        profile => profile.id === currentDropdownValue.slice('saved:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('external:')) {
      return externalRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('external:'.length),
      )?.sourceUrl;
    }
    if (currentDropdownValue.startsWith('lotus:')) {
      return lotusRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('lotus:'.length),
      )?.sourceUrl;
    }
    return undefined;
  })();

  const selectedTargetSourceName = (() => {
    if (currentDropdownValue.startsWith('profile:')) {
      return profiles.find(
        profile => profile.id === currentDropdownValue.slice('profile:'.length),
      )?.name ?? 'selected Empirical Water profile';
    }
    if (currentDropdownValue.startsWith('saved:')) {
      return wmProfiles.find(
        profile => profile.id === currentDropdownValue.slice('saved:'.length),
      )?.name ?? 'selected saved profile';
    }
    if (currentDropdownValue.startsWith('recipe:')) {
      return allRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('recipe:'.length),
      )?.name ?? 'selected recipe';
    }
    if (currentDropdownValue.startsWith('watering-hole:')) {
      return wateringHoleWaterRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('watering-hole:'.length),
      )?.name ?? 'selected Watering Hole finished-water recipe';
    }
    if (currentDropdownValue.startsWith('lotus:')) {
      return lotusRecipes.find(
        recipe => recipe.id === currentDropdownValue.slice('lotus:'.length),
      )?.name ?? 'selected Lotus recipe';
    }
    return externalRecipes.find(
      recipe => recipe.id === currentDropdownValue.slice('external:'.length),
    )?.name ?? 'selected Watering Hole recipe';
  })();

  const handleDropdownChange = (value: string) => {
    cancelEditing();
    if (value.startsWith('profile:')) {
      onTargetSourceChange(value as WatermancerTargetSourceId);
    } else {
      onTargetSourceChange(value as WatermancerTargetSourceId);
    }
  };

  const startEditing = () => {
    const baseTargets = unscaleWatermancerTargets(targetIons, strengthPercent);
    setDraftTargets(
      Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, String(baseTargets[id] ?? 0)]),
      ) as Partial<Record<IonId, string>>,
    );
    const selectedProfileId = currentDropdownValue.startsWith('saved:')
      ? currentDropdownValue.slice('saved:'.length)
      : '';
    const selectedRecipeId = currentDropdownValue.startsWith('recipe:')
      ? currentDropdownValue.slice('recipe:'.length)
      : '';
    const selectedProfileName = wmProfiles.find(profile => profile.id === selectedProfileId)?.name;
    const selectedRecipeName = savedRecipes.find(recipe => recipe.id === selectedRecipeId)?.name;
    setDraftProfileName(selectedProfileName ?? selectedRecipeName ?? '');
    setRecipeRenameMessage('');
    setEditing(true);
    setEditingIonId(null);
    setNamingMode(null);
    setNewName('');
  };

  const startIonEditing = (id: IonId) => {
    if (editing || editingIonId !== null) {
      setEditing(false);
      setEditingIonId(id);
      setNamingMode(null);
      setDraftProfileName('');
      setRecipeRenameMessage('');
      return;
    }
    setDraftTargets(
      Object.fromEntries(
        ACTIVE_ION_IDS.map(targetId => [targetId, String(targetIons[targetId] ?? 0)]),
      ) as Partial<Record<IonId, string>>,
    );
    setEditing(false);
    setEditingIonId(id);
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
  };

  const cancelEditing = () => {
    setEditing(false);
    setEditingIonId(null);
    setDraftTargets({});
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
    onTargetOverrideChange(null);
  };

  const draftAsTargets = (): IonicTargetValues => Object.fromEntries(
    ACTIVE_ION_IDS.map(id => {
      const val = parseFloat(draftTargets[id] ?? '0');
      return [id, Number.isFinite(val) && val >= 0 ? val : 0];
    }),
  ) as IonicTargetValues;

  const handleSaveAsNew = () => {
    if (!newName.trim()) return;
    const targets = draftAsTargets();
    const profile = createWatermancerProfile(newName.trim(), targets);
    onSaveWmProfile(profile);
    onTargetSourceChange(`saved:${profile.id}` as WatermancerTargetSourceId);
    finishEditing();
  };

  const startZeroProfileCreation = () => {
    setNewName('');
    setZeroProfileNamePromptOpen(true);
  };

  const cancelZeroProfileCreation = () => {
    setZeroProfileNamePromptOpen(false);
    setNewName('');
  };

  const handleCreateZeroProfile = () => {
    const name = newName.trim();
    if (!zeroProfileNamePromptOpen || !name || zeroProfileSaveInFlightRef.current) return;

    zeroProfileSaveInFlightRef.current = true;
    try {
      const zeroTargets = Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, 0]),
      ) as IonicTargetValues;
      const profile = createWatermancerProfile(name, zeroTargets);
      onSaveWmProfile(profile);
      onTargetSourceChange(`saved:${profile.id}` as WatermancerTargetSourceId);
      setZeroProfileNamePromptOpen(false);
      finishEditing();
    } finally {
      zeroProfileSaveInFlightRef.current = false;
    }
  };

  const selectedSavedProfile = currentDropdownValue.startsWith('saved:')
    ? wmProfiles.find(profile => profile.id === currentDropdownValue.slice('saved:'.length))
    : undefined;
  const finalReadingsDifferFromSelectedProfile = finalReadingsAvailable
    && hasWatermancerFinalReadingDrift(selectedSavedProfile, currentFinalIons);
  const selectedSavedRecipe = currentDropdownValue.startsWith('recipe:')
    ? savedRecipes.find(recipe => recipe.id === currentDropdownValue.slice('recipe:'.length))
    : undefined;

  const handleDeleteSelectedProfile = () => {
    if (!selectedSavedProfile) return;
    if (!window.confirm(`Delete saved profile “${selectedSavedProfile.name}”?`)) return;
    onDeleteWmProfile(selectedSavedProfile.id);
    finishEditing();
  };

  const handleDeleteSelectedRecipe = () => {
    if (!selectedSavedRecipe) return;
    if (!window.confirm(`Delete saved recipe “${selectedSavedRecipe.name}”?`)) return;
    onDeleteRecipe(selectedSavedRecipe.id);
    finishEditing();
  };

  const handleOverwrite = () => {
    const name = draftProfileName.trim();
    if (!selectedSavedProfile || !name) return;
    onSaveWmProfile({
      ...selectedSavedProfile,
      name,
      targets: draftAsTargets(),
    });
    finishEditing();
  };

  const handleRenameSelectedRecipe = () => {
    const name = draftProfileName.trim();
    if (!selectedSavedRecipe || !name) return;
    if (name === selectedSavedRecipe.name) {
      setRecipeRenameMessage('Recipe name is unchanged.');
      return;
    }
    onRenameRecipe(selectedSavedRecipe.id, name);
    setDraftProfileName(name);
    setRecipeRenameMessage('Recipe renamed.');
  };

  const handleOverwriteWithFinalReadings = () => {
    if (
      !selectedSavedProfile
      || !finalReadingsAvailable
      || !hasWatermancerFinalReadingDrift(selectedSavedProfile, currentFinalIons)
    ) return;

    const hasUnsavedProfileChanges = editing
      || editingIonId !== null
      || namingMode === 'new'
      || zeroProfileNamePromptOpen;
    const unsavedWarning = hasUnsavedProfileChanges
      ? '\n\nThis will discard any unsaved profile edits or naming prompt.'
      : '';
    if (!window.confirm(
      `Replace the saved targets and finished readings for “${selectedSavedProfile.name}” with the current final ion readings?${unsavedWarning}`,
    )) return;

    onSaveWmProfile(
      overwriteWatermancerProfileWithFinalReadings(selectedSavedProfile, currentFinalIons),
    );
    setZeroProfileNamePromptOpen(false);
    finishEditing();
  };

  const finishEditing = () => {
    setEditing(false);
    setEditingIonId(null);
    setNamingMode(null);
    setNewName('');
    setDraftProfileName('');
    setRecipeRenameMessage('');
    setDraftTargets({});
    onTargetOverrideChange(null);
  };

  const updateDraft = (id: IonId, value: string) => {
    const nextDraft = { ...draftTargets, [id]: value };
    setDraftTargets(nextDraft);
    onTargetOverrideChange(Object.fromEntries(
      ACTIVE_ION_IDS.map(targetId => {
        const parsed = parseFloat(nextDraft[targetId] ?? '0');
        return [targetId, Number.isFinite(parsed) && parsed >= 0 ? parsed : 0];
      }),
    ) as IonicTargetValues);
  };

  const applyCraftedTargets = (targets: IonicTargetValues) => {
    const nextDraft = Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, String(targets[id] ?? 0)]),
    ) as Partial<Record<IonId, string>>;
    setDraftTargets(nextDraft);
    onTargetOverrideChange(targets);
  };

  const isEditingAny = editing || editingIonId !== null;
  const canOverwrite = Boolean(selectedSavedProfile);
  const savedTargetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => {
    if (wmProfiles.length === 0 && savedRecipes.length === 0) return [];
    const group: RecipePickerGroup = {
      label: 'My saved profiles',
      accent: 'violet',
      options: [
        ...wmProfiles.map(profile => ({
          value: `saved:${profile.id}`,
          label: `Profile · ${profile.name}`,
        })),
        ...savedRecipes.map(recipe => ({
          value: `recipe:${recipe.id}`,
          label: `Recipe · ${recipe.name}`,
        })),
      ],
    };
    return sortProfilePickerGroups([group], profileSortMode, savedProfileValues);
  }, [profileSortMode, savedProfileValues, savedRecipes, wmProfiles]);
  const builtInTargetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => [
    {
      label: 'Kimoi.coffee Recipes',
      accent: 'emerald',
      options: RECIPES.map(recipe => ({
        value: `recipe:${recipe.id}`,
        label: `${recipe.id === 'kimoi' ? '⭐ ' : ''}${recipe.name}`,
      })),
    },
    {
      label: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.label,
      accent: 'amber',
      options: ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP.options,
    },
    ...(OPTIONAL_SALT_RECIPE_PICKER_GROUP
      ? [{
          label: OPTIONAL_SALT_RECIPE_PICKER_GROUP.label,
          accent: 'violet' as const,
          options: OPTIONAL_SALT_RECIPE_PICKER_GROUP.options,
        }]
      : []),
    {
      label: 'Empirical Water Profiles',
      accent: 'cyan',
      options: profiles
        .filter(profile => profile.id !== AIKI_DEFAULT_PROFILE.id
          && profile.id !== WATERMANCER_SENSORY_PROFILE.id)
        .map(profile => ({
          value: `profile:${profile.id}`,
          label: profile.name
            .replace(/^Empirical Water — /, '')
            .replace(/ ionic profile$/, ''),
        })),
    },
    {
      label: 'Watering Hole · Filter',
      accent: 'amber',
      options: [
        ...externalRecipes
          .filter(recipe => recipe.method === 'Filter')
          .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
        ...wateringHoleWaterRecipes.map(recipe => ({
          value: `watering-hole:${recipe.id}`,
          label: recipe.name,
        })),
      ],
    },
    {
      label: 'Watering Hole · Tap-water proxy',
      accent: 'amber',
      options: externalRecipes
        .filter(recipe => recipe.method.includes('tap-water'))
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
    {
      label: 'Lotus Coffee',
      accent: 'violet',
      options: lotusRecipes.map(recipe => ({
        value: `lotus:${recipe.id}`,
        label: recipe.name,
      })),
    },
    {
      label: 'Watering Hole · Espresso',
      accent: 'amber',
      options: externalRecipes
        .filter(recipe => recipe.method === 'Espresso')
        .map(recipe => ({ value: `external:${recipe.id}`, label: recipe.name })),
    },
  ], [
    externalRecipes,
    lotusRecipes,
    profiles,
    wateringHoleWaterRecipes,
  ]);
  const targetSourcePickerGroups = useMemo<RecipePickerGroup[]>(() => [
    ...savedTargetSourcePickerGroups,
    ...builtInTargetSourcePickerGroups,
  ], [builtInTargetSourcePickerGroups, savedTargetSourcePickerGroups]);

  return (
    <div className="app-card app-panel-surface bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/30 overflow-hidden">
      {/* Header */}
      <div className="app-section-header border-b border-indigo-400/15 text-slate-300">
        <div className="flex flex-col items-stretch gap-2 px-4 py-3 sm:px-6">
          <div className="flex w-full min-w-0 flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-indigo-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold uppercase tracking-wider">Set your target water</h2>
            </div>
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
              {selectedTargetSourceUrl && (
                <a
                  href={selectedTargetSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open source page for ${selectedTargetSourceName}`}
                  title={`Open source page for ${selectedTargetSourceName}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-indigo-300/35 bg-indigo-500/15 text-[10px] font-bold leading-none text-indigo-100 transition hover:border-indigo-200/70 hover:bg-indigo-500/30 hover:text-white"
                >
                  ?
                </a>
              )}
              <MineralRecipePicker
                value={currentDropdownValue}
                groups={targetSourcePickerGroups}
                onChange={handleDropdownChange}
                sortMode={profileSortMode}
                sortableValues={savedProfileValues}
                onSortModeChange={onProfileSortModeChange}
              />
            </div>
          </div>
          {editing && (selectedSavedProfile || selectedSavedRecipe) && namingMode !== 'new' && (
            <div className="w-full max-w-md">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="watermancer-profile-rename"
                    className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-indigo-100/80"
                  >
                    {selectedSavedProfile ? 'Profile name' : 'Recipe name'}
                  </label>
                  <input
                    id="watermancer-profile-rename"
                    data-testid="watermancer-profile-rename-input"
                    type="text"
                    value={draftProfileName}
                    onChange={event => {
                      setDraftProfileName(event.target.value);
                      setRecipeRenameMessage('');
                    }}
                    aria-invalid={!draftProfileName.trim()}
                    aria-describedby={!draftProfileName.trim() ? 'watermancer-profile-rename-error' : undefined}
                    className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                {selectedSavedRecipe && (
                  <button
                    type="button"
                    data-testid="watermancer-recipe-rename"
                    onClick={handleRenameSelectedRecipe}
                    disabled={!draftProfileName.trim()}
                    className="flex h-10 shrink-0 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Rename recipe
                  </button>
                )}
              </div>
              {!draftProfileName.trim() && (
                <p
                  id="watermancer-profile-rename-error"
                  role="alert"
                  className="mt-1 text-xs text-rose-300"
                >
                  {selectedSavedProfile
                    ? 'Profile name cannot be empty.'
                    : 'Recipe name cannot be empty.'}
                </p>
              )}
              {selectedSavedRecipe && recipeRenameMessage && (
                <p role="status" className="mt-1 text-xs text-emerald-300">
                  {recipeRenameMessage}
                </p>
              )}
            </div>
          )}
          <div
            data-testid="watermancer-profile-toolbar"
            className="flex w-full flex-wrap items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-950/25 p-1 md:flex-nowrap"
          >
            <div className="flex flex-wrap items-center gap-1 md:flex-nowrap">
              {!isEditingAny && !zeroProfileNamePromptOpen ? (
                <>
                  <button
                    type="button"
                    onClick={startZeroProfileCreation}
                    data-testid="watermancer-profile-new"
                    aria-label="Create a new zero-target profile"
                    title="Create a new profile with all ion targets set to zero"
                     className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-2 py-1.5 text-xs font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-500/20"
                  >
                    <span className="text-base leading-none" aria-hidden="true">+</span>
                    <span>New</span>
                  </button>
                  <button
                    type="button"
                    onClick={startEditing}
                    data-testid="watermancer-profile-edit"
                    aria-label="Edit Watermancer targets"
                    className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-200 transition hover:border-indigo-300/40 hover:bg-indigo-500/10 hover:text-indigo-100"
                    title="Edit the current Watermancer targets"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                </>
              ) : isEditingAny ? (
                <>
               <button
                 type="button"
                  onClick={() => setNamingMode('new')}
                  data-testid="watermancer-profile-save-as-new"
                  aria-label="Start saving as a new Watermancer profile"
                   className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2 py-1.5 text-[11px] text-white transition hover:bg-emerald-500"
               >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Save as new</span>
               </button>
                 {canOverwrite && (
                   <button
                     type="button"
                     onClick={handleOverwrite}
                      data-testid="watermancer-profile-overwrite"
                      aria-label="Overwrite selected Watermancer profile"
                      disabled={!draftProfileName.trim()}
                      title="Replace the selected saved profile with these edited targets"
                      className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2 py-1.5 text-[11px] text-indigo-100 transition hover:border-indigo-300/60 hover:bg-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                   >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                     <span className="hidden sm:inline">Overwrite selected</span>
                   </button>
                 )}
                 <button
                   type="button"
                   onClick={cancelEditing}
                    aria-label="Cancel target editing"
                     className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/60 bg-slate-700/50 px-2 py-1.5 text-[11px] text-slate-300 transition hover:bg-slate-700/80 hover:text-white"
                 >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                   <span className="hidden sm:inline">Cancel</span>
                 </button>
               </>
              ) : null}
              {!zeroProfileNamePromptOpen && (selectedSavedProfile || selectedSavedRecipe) && (
                <button
                  type="button"
                  onClick={selectedSavedProfile ? handleDeleteSelectedProfile : handleDeleteSelectedRecipe}
                   className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-400/25 bg-transparent px-2 py-1.5 text-xs text-rose-200 transition hover:border-rose-300/50 hover:bg-rose-500/10 hover:text-rose-100"
                  aria-label={`Delete ${selectedSavedProfile ? 'saved profile' : 'saved recipe'} ${selectedSavedProfile?.name ?? selectedSavedRecipe?.name ?? ''}`}
                  title={selectedSavedProfile ? 'Delete this saved profile' : 'Delete this saved recipe'}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              )}
              {finalReadingsDifferFromSelectedProfile && (
                <button
                  type="button"
                  onClick={handleOverwriteWithFinalReadings}
                  data-testid="watermancer-profile-overwrite-final"
                  aria-label={`Overwrite ${selectedSavedProfile?.name ?? 'selected Watermancer profile'} with final readings`}
                  title="Replace this profile’s saved targets and finished readings with the current final ion readings"
                  className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-300/35 bg-cyan-500/10 px-2 py-1.5 text-[11px] font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-500/20"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Overwrite final</span>
                </button>
              )}
           </div>
            <span className="mx-1 hidden h-6 w-px bg-slate-700 sm:block" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-1 md:flex-nowrap">
           <button
             type="button"
             onClick={onShareRecipe}
               className={`flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap text-xs rounded-lg px-2 py-1.5 transition ${
               shareStatus === 'error'
                 ? 'text-rose-200 bg-rose-500/10 border border-rose-400/40 hover:border-rose-300/60 hover:bg-rose-500/20'
                 : shareStatus !== 'idle'
                   ? 'text-emerald-200 bg-emerald-500/10 border border-emerald-400/40'
                    : 'text-slate-300 hover:text-white bg-slate-800/55 hover:bg-slate-700/70 border border-slate-600/70 hover:border-slate-500'
             }`}
              aria-label={shareStatus === 'downloaded' ? 'Profile downloaded' : shareStatus === 'error' ? 'Profile download failed' : 'Download current profile'}
             aria-live="polite"
             title="Download the current profile"
           >
             <Download className="h-3.5 w-3.5" aria-hidden="true" />
             <span className="hidden sm:inline">
               {shareStatus === 'downloaded'
                 ? 'Profile downloaded'
                 : shareStatus === 'error'
                   ? 'Download failed'
                    : 'Download'}
             </span>
           </button>
           {hasSaltRecipeTargets && (
             <button
               type="button"
               onClick={onSendRecipeToConcentrate}
                  className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
                aria-label="Use current profile in Concentrate"
               title="Open this recipe in the Concentrate workspace"
             >
               <FlaskConical className="h-3.5 w-3.5" />
               <span className="hidden sm:inline">Use in Concentrate</span>
             </button>
           )}
           <button
             type="button"
             onClick={() => importRecipeInputRef.current?.click()}
                className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
              aria-label="Import water profile"
             title="Import water profile"
           >
             <Import className="h-3.5 w-3.5" aria-hidden="true" />
             <span className="hidden sm:inline">Import</span>
           </button>
           <button
             type="button"
             onClick={onReset}
                className="flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600/70 bg-slate-800/55 px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:bg-slate-700/70 hover:text-white"
              aria-label="Reset Watermancer inputs"
             title="Reset all inputs to defaults"
           >
             <RotateCcw className="h-3.5 w-3.5" />
             <span className="hidden sm:inline">Reset</span>
           </button>
            <div className="relative z-40" ref={strengthPopoverRef}>
              <button
                type="button"
                data-testid="watermancer-strength-toggle"
                aria-label={`Target strength, ${strengthPercent} percent`}
                aria-expanded={strengthPopoverOpen}
                aria-controls="watermancer-strength-panel"
                aria-haspopup="dialog"
                onClick={() => setStrengthPopoverOpen(open => !open)}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-300/20 bg-cyan-950/15 px-2 py-1.5 text-[10px] font-semibold text-cyan-100 transition hover:border-cyan-200/45 hover:bg-cyan-300/10 focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
              >
                <span className="hidden sm:inline">Strength</span>
                <span className="tabular-nums">{strengthPercent}%</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${strengthPopoverOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {strengthPopoverOpen && (
                <div
                  id="watermancer-strength-panel"
                  role="dialog"
                  aria-label="Target strength"
                  className="absolute right-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))] rounded-xl border border-cyan-300/25 bg-slate-900 p-3 shadow-2xl shadow-black/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <label htmlFor="watermancer-strength-slider" className="text-xs font-semibold text-cyan-100">
                        Target strength
                      </label>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                        Scale every ion target proportionally; selected waters and salts stay available to the matcher.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <output
                        className="rounded-md border border-cyan-300/20 bg-slate-950/40 px-2 py-1 text-sm font-bold tabular-nums text-cyan-100"
                        htmlFor="watermancer-strength-slider"
                        data-testid="watermancer-strength-value"
                      >
                        {strengthPercent}%
                      </output>
                      <button
                        type="button"
                        aria-label="Close target strength"
                        onClick={() => setStrengthPopoverOpen(false)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <input
                    id="watermancer-strength-slider"
                    data-testid="watermancer-strength-slider"
                    type="range"
                    min="0"
                    max="200"
                    step="5"
                    value={strengthPercent}
                    onChange={event => onStrengthPercentChange(Number(event.currentTarget.value))}
                    aria-label="Watermancer target strength"
                    aria-valuetext={`${strengthPercent}% of selected ion targets`}
                    className="mt-2 block min-h-8 w-full cursor-pointer accent-cyan-300"
                  />
                  <div className="flex justify-between text-[9px] tabular-nums text-slate-500" aria-hidden="true">
                    <span>0%</span>
                    <span>100% baseline</span>
                    <span>200%</span>
                  </div>
                </div>
              )}
            </div>
           <input
             ref={importRecipeInputRef}
             type="file"
              accept=".WATER,.water,.WATER.png,.water.png,.webp,.jpg,.jpeg,.json,.png,image/png,image/webp,image/jpeg,application/json"
             className="hidden"
             onChange={event => {
               const file = event.target.files?.[0];
               if (file) onImportRecipeFile(file);
               event.target.value = '';
             }}
           />
            </div>
          </div>
          {(zeroProfileNamePromptOpen || (isEditingAny && namingMode === 'new')) && (
            <form
              data-testid={zeroProfileNamePromptOpen ? 'watermancer-new-profile-form' : 'watermancer-save-as-new-form'}
              onSubmit={event => {
                event.preventDefault();
                if (zeroProfileNamePromptOpen) {
                  handleCreateZeroProfile();
                } else {
                  handleSaveAsNew();
                }
              }}
              className="w-full basis-full flex flex-col gap-3 rounded-xl border border-emerald-300/20 bg-slate-950/25 p-3 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={zeroProfileNamePromptOpen ? 'watermancer-zero-profile-name' : 'watermancer-profile-name'}
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-emerald-100/80"
                >
                  {zeroProfileNamePromptOpen ? 'New zero-target profile' : 'Save as new profile'}
                </label>
                <input
                  id={zeroProfileNamePromptOpen ? 'watermancer-zero-profile-name' : 'watermancer-profile-name'}
                  data-testid={zeroProfileNamePromptOpen ? 'watermancer-new-profile-name' : 'watermancer-profile-name'}
                  type="text"
                  value={newName}
                  onChange={event => setNewName(event.target.value)}
                  placeholder={zeroProfileNamePromptOpen ? 'Name your zero-target profile' : 'Name your profile'}
                  autoFocus
                  className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  onKeyDown={event => {
                    if (event.key === 'Escape') {
                      if (zeroProfileNamePromptOpen) cancelZeroProfileCreation();
                      else cancelEditing();
                    }
                  }}
                />
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="submit"
                  data-testid={zeroProfileNamePromptOpen ? 'watermancer-new-profile-create' : 'watermancer-profile-save-as-new-confirm'}
                  disabled={!newName.trim()}
                  aria-label={zeroProfileNamePromptOpen ? 'Create zero-target profile' : 'Save as new Watermancer profile'}
                  className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {zeroProfileNamePromptOpen ? 'Create profile' : 'Save as new'}
                </button>
                <button
                  type="button"
                  onClick={zeroProfileNamePromptOpen ? cancelZeroProfileCreation : cancelEditing}
                  aria-label={zeroProfileNamePromptOpen ? 'Cancel new profile' : 'Cancel save as new'}
                  className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-600/60 bg-slate-700/50 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700/80 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <div className="border-b border-indigo-400/15 px-4 py-2 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={compareProfilesOpen}
            onClick={() => setCompareProfilesOpen(open => !open)}
            className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              compareProfilesOpen
                ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-100'
                : 'border-slate-600/70 bg-slate-900/35 text-slate-300 hover:border-cyan-300/45 hover:bg-cyan-500/10 hover:text-cyan-100'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-md border border-current/30 bg-black/10 text-[10px]">↔</span>
            Compare profiles
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${compareProfilesOpen ? 'rotate-180' : ''}`} />
          </button>
          <WatermancerIonCrafting
            targets={isEditingAny ? draftAsTargets() : targetIons}
            isEditing={isEditingAny}
            onBeginEditing={startEditing}
            onApplyTargets={applyCraftedTargets}
          />
           {SHOW_WATERMANCER_RATIO_CONTROLS && (
             <button
               type="button"
               onClick={onOpenIonRatios}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-400/[0.06] px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-400/[0.12] focus:outline-none focus:ring-2 focus:ring-cyan-200/70"
               aria-label="Set ion ratios"
             >
               <Scale className="h-4 w-4" aria-hidden="true" />
               Set ion ratios
             </button>
           )}
        </div>
       {compareProfilesOpen && (
         <div className="mt-3 rounded-xl border border-cyan-400/25 bg-cyan-950/15 p-3 sm:p-4">
           <div className="flex flex-wrap items-start justify-between gap-2">
             <div>
               <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/80">Profile comparison</div>
               <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                 Compare absolute targets and scale-normalized mineral balance side by side. Differences are calculated as <span className="font-semibold text-slate-300">Profile B − Profile A</span>.
               </p>
             </div>
             <span className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-cyan-200/70">
               Informational
             </span>
           </div>
           {comparisonProfiles.length >= 2 ? (
             <>
               <div className="mt-3 grid gap-2 md:grid-cols-2">
                 <div className="rounded-lg border border-slate-700/60 bg-slate-950/30 p-2.5">
                   <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Profile A</div>
                   <MineralRecipePicker
                     value={comparisonLeftId}
                     groups={comparisonPickerGroups}
                     onChange={setComparisonLeftId}
                     sortMode={profileSortMode}
                     sortableValues={savedProfileValues}
                     onSortModeChange={onProfileSortModeChange}
                   />
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-950/30 p-2.5">
                   <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Profile B</div>
                   <MineralRecipePicker
                     value={comparisonRightId}
                     groups={comparisonPickerGroups}
                     onChange={setComparisonRightId}
                     sortMode={profileSortMode}
                     sortableValues={savedProfileValues}
                     onSortModeChange={onProfileSortModeChange}
                   />
                 </div>
               </div>
               {comparisonLeft && comparisonRight && (
                 <div className="mt-3 space-y-3">
                   <div className="w-full overflow-hidden rounded-lg border border-slate-700/60 bg-slate-950/25">
                     <div className="border-b border-slate-700/60 bg-slate-900/45 px-3 py-2.5">
                       <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-200">Numerical difference</div>
                       <div className="mt-0.5 text-[10px] text-slate-500">Absolute target values in ppm.</div>
                     </div>
                     <div>
                         <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] border-b border-slate-700/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                           <span>Ion</span>
                           <span className="text-right">Profile A</span>
                           <span className="text-right">Profile B</span>
                           <span className="text-right">Difference</span>
                         </div>
                         <div className="divide-y divide-slate-800/80">
                           <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 bg-indigo-500/[0.06] px-3 py-2 text-[15px]">
                             <span className="font-semibold text-indigo-200">GH : KH ratio</span>
                             <span className="text-right tabular-nums text-slate-400">
                               {comparisonLeftGhKh === null ? '—' : `${comparisonLeftGhKh.toFixed(2)}:1`}
                             </span>
                             <span className="text-right tabular-nums text-slate-200">
                               {comparisonRightGhKh === null ? '—' : `${comparisonRightGhKh.toFixed(2)}:1`}
                             </span>
                             <span className={`text-right font-semibold tabular-nums ${
                               comparisonGhKhDifference === null || Math.abs(comparisonGhKhDifference) <= 0.05
                                 ? 'text-slate-500'
                                 : comparisonGhKhDifference > 0
                                   ? 'text-emerald-300'
                                   : 'text-amber-300'
                             }`}>
                               {comparisonGhKhDifference === null
                                 ? '—'
                                 : `${comparisonGhKhDifference > 0.05 ? '+' : ''}${comparisonGhKhDifference.toFixed(2)}`}
                             </span>
                           </div>
                           {ACTIVE_ION_IDS.map(id => {
                             const leftValue = Number(comparisonLeft.targets[id] ?? 0);
                             const rightValue = Number(comparisonRight.targets[id] ?? 0);
                             const difference = rightValue - leftValue;
                             const differenceTone = Math.abs(difference) <= 0.05
                               ? 'text-slate-500'
                               : difference > 0
                                 ? 'text-emerald-300'
                                 : 'text-amber-300';
                             return (
                               <div
                                 key={`absolute-${id}`}
                                 className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 px-3 py-2 text-[15px]"
                                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                               >
                                 <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[id].formula}>{ION_MAP[id].name}</span>
                                 <span className="text-right tabular-nums text-slate-400">{leftValue.toFixed(1)} ppm</span>
                                 <span className="text-right tabular-nums text-slate-200">{rightValue.toFixed(1)} ppm</span>
                                 <span className={`text-right font-semibold tabular-nums ${differenceTone}`}>
                                   {difference > 0.05 ? '+' : ''}{difference.toFixed(1)} ppm
                                 </span>
                               </div>
                             );
                           })}
                         </div>
                     </div>
                   </div>

                   <div className="w-full overflow-hidden rounded-lg border border-cyan-400/25 bg-cyan-950/10">
                     <div className="flex items-center justify-between gap-3 border-b border-cyan-400/20 bg-cyan-500/[0.06] px-3 py-2.5">
                       <div>
                         <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-100">Relational balance</div>
                         <div className="mt-0.5 text-[10px] text-slate-500">Each ion as a share of that profile’s total ion load.</div>
                       </div>
                       <div className="shrink-0 text-right">
                         <div className="text-[8px] font-semibold uppercase tracking-wider text-cyan-200/60">Shape match</div>
                         <div className="text-lg font-semibold tabular-nums text-cyan-100">
                           {comparisonShapeMatch === null ? '—' : `${Math.round(comparisonShapeMatch * 100)}%`}
                         </div>
                       </div>
                     </div>
                     <div>
                         <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] border-b border-cyan-400/15 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                           <span>Ion</span>
                           <span className="text-right">Profile A</span>
                           <span className="text-right">Profile B</span>
                           <span className="text-right">Share shift</span>
                         </div>
                         <div className="divide-y divide-slate-800/80">
                           <div className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 bg-indigo-500/[0.06] px-3 py-2 text-[15px]">
                             <span className="font-semibold text-indigo-200">GH : KH ratio</span>
                             <span className="text-right tabular-nums text-slate-400">
                               {comparisonLeftGhKh === null ? '—' : `${comparisonLeftGhKh.toFixed(2)}:1`}
                             </span>
                             <span className="text-right tabular-nums text-slate-200">
                               {comparisonRightGhKh === null ? '—' : `${comparisonRightGhKh.toFixed(2)}:1`}
                             </span>
                             <span className={`text-right font-semibold tabular-nums ${
                               comparisonGhKhDifference === null || Math.abs(comparisonGhKhDifference) <= 0.05
                                 ? 'text-slate-500'
                                 : comparisonGhKhDifference > 0
                                   ? 'text-emerald-300'
                                   : 'text-amber-300'
                             }`}>
                               {comparisonGhKhDifference === null
                                 ? '—'
                                 : `${comparisonGhKhDifference > 0.05 ? '+' : ''}${comparisonGhKhDifference.toFixed(2)}`}
                             </span>
                           </div>
                           {ACTIVE_ION_IDS.map(id => {
                             const leftShare = comparisonLeftIonLoad > 0
                               ? (Number(comparisonLeft.targets[id] ?? 0) / comparisonLeftIonLoad) * 100
                               : null;
                             const rightShare = comparisonRightIonLoad > 0
                               ? (Number(comparisonRight.targets[id] ?? 0) / comparisonRightIonLoad) * 100
                               : null;
                             const shareDifference = leftShare !== null && rightShare !== null
                               ? rightShare - leftShare
                               : null;
                             const differenceTone = shareDifference === null || Math.abs(shareDifference) <= 0.1
                               ? 'text-slate-500'
                               : shareDifference > 0
                                 ? 'text-emerald-300'
                                 : 'text-amber-300';
                             return (
                               <div
                                 key={`relative-${id}`}
                                 className="grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(4.5rem,0.7fr))] items-center gap-2 px-3 py-2 text-[15px]"
                                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                               >
                                 <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[id].formula}>{ION_MAP[id].name}</span>
                                 <span className="text-right tabular-nums text-slate-400">{leftShare === null ? '—' : `${leftShare.toFixed(1)}%`}</span>
                                 <span className="text-right tabular-nums text-slate-200">{rightShare === null ? '—' : `${rightShare.toFixed(1)}%`}</span>
                                 <span className={`text-right font-semibold tabular-nums ${differenceTone}`}>
                                   {shareDifference === null
                                     ? '—'
                                     : `${shareDifference > 0.1 ? '+' : ''}${shareDifference.toFixed(1)} pp`}
                                 </span>
                               </div>
                             );
                           })}
                         </div>
                     </div>
                   </div>
                 </div>
               )}
             </>
           ) : (
             <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-100">
               Add at least two profiles to compare them.
             </p>
           )}
         </div>
       )}
     </div>
      {/* Ion cards */}
      <div className="app-card-body grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
         {ACTIVE_ION_IDS.map((id, idx) => {
          const ion = ION_MAP[id];
          const ppm = ions[id] ?? 0;
           const cardCanOpenEditor = !editing && !zeroProfileNamePromptOpen;
           const cardEditing = editing || editingIonId === id;
           const draftBaseTarget = cardEditing ? parseFloat(draftTargets[id] ?? '0') : 0;
          const target = cardEditing
             ? (Number.isFinite(draftBaseTarget) ? Math.max(draftBaseTarget, 0) : 0)
               * watermancerTargetStrengthMultiplier(strengthPercent)
             : (effectiveTargetIons[id] ?? 0);
          const gap = Math.max(target - ppm, 0);
          const aboveTarget = ppm > target + 0.05;
          const tooltipAbove = idx >= Math.ceil(ACTIVE_ION_IDS.length / 2);

          return (
              <div
              key={id}
                 className={`group/ion relative rounded-xl border px-4 py-3 transition ${aboveTarget ? 'border-amber-500/40 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/10'} ${cardCanOpenEditor ? 'cursor-pointer hover:border-indigo-300/60 hover:bg-indigo-500/10' : ''}`}
                 style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                role={cardCanOpenEditor ? 'button' : undefined}
                tabIndex={cardCanOpenEditor ? 0 : -1}
                onClick={cardCanOpenEditor ? () => startIonEditing(id) : undefined}
                onKeyDown={cardCanOpenEditor ? event => {
                 if (event.key === 'Enter' || event.key === ' ') {
                   event.preventDefault();
                   startIonEditing(id);
                 }
               } : undefined}
                aria-label={cardCanOpenEditor ? `Edit ${ion.name} target` : undefined}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight text-[color:var(--ion-fg)]" title={ion.name}>{ion.name}</div>
                  <div className="mt-0.5 text-[11px] font-medium leading-tight text-[color:var(--ion-fg)]/75">{ion.formula}</div>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${aboveTarget ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              </div>
               <div className="flex items-baseline gap-2">
                 <span className="text-lg font-bold text-[color:var(--ion-fg)]">{ppm.toFixed(1)}</span>
                <span className="text-xs text-slate-400">ppm</span>
              </div>
               {cardEditing ? (
                <div className="mt-1.5">
                   <label className="text-[10px] text-slate-500 block mb-0.5">
                     {strengthPercent === 100 ? 'Ceiling' : 'Base ceiling (at 100%)'}
                   </label>
                  <StableNumberInput
                    value={draftTargets[id] ?? '0'}
                    onChange={e => updateDraft(id, e.target.value)}
                    min="0"
                    step="0.1"
                    aria-label={`${ion.name} target in ppm`}
                    data-testid={`watermancer-ion-target-${id}`}
                    className="w-full bg-slate-900/60 border border-indigo-500/40 rounded-lg px-2 py-1 text-sm text-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              ) : (
                <>
                  <div
                    className={`text-xs ${aboveTarget ? 'text-amber-300' : 'text-emerald-300'} mt-0.5`}
                    data-testid={`watermancer-ion-ceiling-${id}`}
                  >
                    Ceiling: {target.toFixed(1)} ppm
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {gap > 0.05 ? `${gap.toFixed(1)} ppm still needed` : 'Target covered'}
                  </div>
                </>
              )}
              <span className={`pointer-events-none absolute left-0 w-56 z-10 rounded-lg bg-slate-900 border border-slate-600/60 px-3 py-2 text-xs text-slate-300 opacity-0 group-hover/ion:opacity-100 transition-opacity shadow-xl ${tooltipAbove ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
                {renderIonTooltipText(ion.tasteNote)}
              </span>
            </div>
          );
        })}
        {(Object.keys(SUPPLEMENTAL_ION_MAP) as SupplementalIonId[]).map(id => {
          const supplemental = SUPPLEMENTAL_ION_MAP[id];
          const ppm = supplementalIons[id] ?? 0;
          const isSilica = id === 'silica';
          if (isSilica && !silicaTargetEnabled) return null;
          if (ppm <= 0 && !isSilica) return null;
          return (
            <div
              key={`supplemental-${id}`}
              data-testid={isSilica ? 'watermancer-silica-ion-card' : undefined}
              className="group/ion relative rounded-xl border border-violet-400/40 bg-violet-500/10 px-4 py-3"
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="cursor-help text-sm font-medium text-slate-200">
                  {supplemental.name}
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-violet-300">
                  {ppm.toFixed(1)}
                </span>
                <span className="text-xs text-slate-400">ppm</span>
              </div>
              <div className="mt-0.5 text-[10px] text-violet-200/70">
                {supplemental.formula}
              </div>
              <div className="mt-1 text-[10px] text-slate-500">
                {isSilica
                  ? silicaTargetEnabled ? 'Supplemental · target dosing' : 'Supplemental · manual dose'
                  : 'Supplemental component · display only'}
              </div>
              {isSilica && (
                <div className="mt-2 rounded-lg border border-violet-300/20 bg-slate-950/25 p-2" role="group" aria-label="Silica target">
                  {silicaTargetEnabled && (
                    editingSilicaTarget ? (
                      <div className="flex items-end gap-2">
                        <label className="min-w-0 flex-1 text-[10px] font-medium uppercase tracking-wider text-slate-500">
                          Target (ppm)
                          <StableNumberInput
                            min="0"
                            step="0.1"
                            value={silicaTargetPpmInput}
                            onChange={event => onSilicaTargetPpmInputChange(event.target.value)}
                            aria-label="Silica target in ppm"
                            data-testid="watermancer-silica-target-input"
                            autoFocus
                            className="mt-1 w-full rounded-lg border border-violet-400/30 bg-slate-900/70 px-2 py-1.5 text-base font-semibold tabular-nums text-violet-100 outline-none focus:ring-2 focus:ring-violet-400/40"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setEditingSilicaTarget(false)}
                          data-testid="watermancer-silica-target-done"
                          className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-violet-300/30 bg-violet-500/10 px-2.5 text-[10px] font-semibold text-violet-100 transition hover:bg-violet-500/20"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Done
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">Silica target</div>
                          <div className="mt-0.5 flex items-baseline gap-1.5" data-testid="watermancer-silica-target-value">
                            <span className="text-lg font-bold tabular-nums text-violet-100">
                              {Number.isFinite(Number.parseFloat(silicaTargetPpmInput))
                                ? Number.parseFloat(silicaTargetPpmInput).toFixed(1)
                                : '0.0'}
                            </span>
                            <span className="text-xs text-slate-400">ppm</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingSilicaTarget(true)}
                          aria-label="Edit silica target"
                          data-testid="watermancer-silica-target-edit"
                          className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-violet-300/25 bg-violet-500/10 px-2 text-[10px] font-semibold text-violet-100 transition hover:border-violet-200/50 hover:bg-violet-500/20"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          Edit
                        </button>
                      </div>
                    )
                  )}
                </div>
              )}
              <span className="pointer-events-none absolute bottom-full left-0 z-10 mb-2 w-56 rounded-lg border border-slate-600/60 bg-slate-900 px-3 py-2 text-xs text-slate-300 opacity-0 shadow-xl transition-opacity group-hover/ion:opacity-100">
                {supplemental.note}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WatermancerIonReadingRow({
  id,
  actualIons,
  targetIons,
  activeProfile,
  matchingMode = 'target-values',
  compact = false,
}: {
  id: IonId;
  actualIons: Partial<Record<IonId, number>>;
  targetIons: Partial<Record<IonId, number>>;
  activeProfile: WaterProfile;
  matchingMode?: WatermancerMatchingMode;
  compact?: boolean;
}) {
  const ion = ION_MAP[id];
  const actual = actualIons[id] ?? 0;
  const target = Math.max(targetIons[id] ?? 0, 0);
  const tolerance = 0.05;
  const overshoot = target > 0
    ? actual > target + tolerance
    : actual > tolerance;
  const covered = target > 0 && actual >= target - tolerance;
  const percentage = target > 0 ? Math.min((actual / target) * 100, 100) : 0;
  const coveragePercent = target > 0 ? (actual / target) * 100 : null;
  const coverageLabel = coveragePercent === null
    ? '—'
    : `${Math.round(coveragePercent).toLocaleString()}%`;
  const profileRange = activeProfile.ranges[id];
  const profileGreenMax = profileRange.greenMax;
  const profileYellowPercent = profileGreenMax > 0
    ? (profileRange.yellowMax / profileGreenMax) * 100
    : 100;
  const profilePercent = profileGreenMax > 0
    ? (actual / profileGreenMax) * 100
    : 0;
  const profileScalePercent = Math.max(100, profileYellowPercent, profilePercent);
  const profileFillPercent = profileScalePercent > 0
    ? Math.min((profilePercent / profileScalePercent) * 100, 100)
    : 0;
  const profileGreenMarkerPercent = profileScalePercent > 0
    ? Math.min((100 / profileScalePercent) * 100, 100)
    : 100;
  const profileYellowMarkerPercent = profileScalePercent > 0
    ? Math.min((profileYellowPercent / profileScalePercent) * 100, 100)
    : 100;
  const rowGridClass = compact
    ? 'grid-cols-[6rem_minmax(0,1fr)_9rem] sm:grid-cols-[7rem_minmax(0,1fr)_10rem]'
    : 'grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] sm:grid-cols-[6rem_minmax(0,1fr)_6.5rem]';
  const barHeightClass = compact ? 'h-3' : 'h-4';
  const valueColor = overshoot
    ? 'text-rose-300'
    : covered
      ? 'text-emerald-300'
      : actual > 0
        ? 'text-cyan-300'
        : 'text-slate-500';
  const status = target <= 0
    ? matchingMode === 'ratios'
      ? actual > tolerance ? 'above zero ceiling' : 'zero floor protected'
      : actual > tolerance ? 'above target' : 'no target set'
    : overshoot
      ? matchingMode === 'ratios'
        ? `${formatLiveIonPpm(actual - target)} ppm above minimum`
        : `${formatLiveIonPpm(actual - target)} ppm above target`
      : covered
        ? `${formatLiveIonPpm(actual)} ppm — ${matchingMode === 'ratios' ? 'minimum reached' : 'target reached'}`
        : `${formatLiveIonPpm(actual)} ppm of ${formatLiveIonPpm(target)} ppm ${matchingMode === 'ratios' ? 'minimum covered' : 'covered'}`;

  return (
    <div
      data-watermancer-ion-row={id}
      className={`grid ${rowGridClass} items-center gap-x-3 gap-y-1`}
      style={ionVisualStyle(id)}
    >
      <span className="truncate text-xs font-semibold text-[color:var(--ion-fg)]" title={ion.name}>{ion.formula}</span>
      <div className="min-w-0">
        <div
          className="group/profile-result-bar relative min-w-0 cursor-help outline-none"
          tabIndex={0}
          role="img"
          aria-label={coveragePercent === null
              ? `${ion.name} (${ion.formula}): ${matchingMode === 'ratios' ? 'zero floor' : 'no target set'}; hover to compare with ${activeProfile.name} range`
              : `${ion.name} (${ion.formula}): ${coverageLabel} of ${matchingMode === 'ratios' ? 'minimum' : 'target'}; hover to compare with ${activeProfile.name} range`}
          title={`Hover to compare ${ion.name} with ${activeProfile.name} range`}
        >
          <div className={`relative ${barHeightClass} overflow-hidden rounded-full bg-slate-700/70 transition-opacity group-hover/profile-result-bar:hidden group-focus/profile-result-bar:hidden`}>
            <div
              className="h-full origin-left rounded-full transition-transform duration-150 ease-out will-change-transform"
              style={{ width: '100%', transform: `scaleX(${percentage / 100})`, backgroundColor: 'var(--ion-bar)', boxShadow: '0 0 10px var(--ion-shadow)' }}
            />
            <span className={`absolute inset-0 flex items-center justify-center text-[9px] font-semibold tabular-nums leading-none ${
              covered || overshoot ? 'text-slate-950/80' : 'text-slate-300'
            }`}>
              {coverageLabel}
            </span>
          </div>
          <div
            className={`relative hidden ${barHeightClass} overflow-hidden rounded-full bg-slate-700/70 ring-1 ring-indigo-300/20 group-hover/profile-result-bar:block group-focus/profile-result-bar:block`}
            aria-hidden="true"
          >
            <div
              className="relative h-full origin-left rounded-full transition-transform duration-150 ease-out will-change-transform"
              style={{ width: '100%', transform: `scaleX(${profileFillPercent / 100})`, backgroundColor: 'var(--ion-bar)' }}
            />
            <div
              className="absolute inset-y-0 w-[2px] bg-emerald-100 shadow-[0_0_7px_1px_rgba(167,243,208,0.95)]"
              style={{ left: `${profileGreenMarkerPercent}%` }}
            />
            <div
              className="absolute inset-y-0 w-[2px] bg-rose-200 shadow-[0_0_7px_1px_rgba(253,164,175,0.95)]"
              style={{ left: `${profileYellowMarkerPercent}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums text-slate-950">
              {Math.round(profilePercent)}%
            </span>
          </div>
        </div>
        <div className={`mt-1 truncate text-[10px] ${valueColor}`}>
          {status}
        </div>
      </div>
      <span className={`whitespace-nowrap text-right ${compact ? 'text-sm' : 'text-xs'} font-semibold tabular-nums text-slate-100`}>
        {formatLiveIonPpm(actual)}
        <span className="font-normal text-slate-500"> / {formatLiveIonPpm(target)}</span>
      </span>
    </div>
  );
}

type RatioSwapKey = 'gh-kh' | 'mg-ca' | 'cl-so4';

function WatermancerIonCoverageBars({
  actualIons,
  supplementalIons,
  silicaTargetEnabled,
  silicaTargetPpmInput,
  targetIons,
  targetMetricValues,
  finalMetricValues,
  matchingMode,
  ratioEvaluation,
  targetLabel,
  activeProfile,
  spotlightIonIds,
  feedbackEnabled,
  followEnabled,
  readingsView,
  compactFollowEnabled,
  onToggleCompactFollow,
  onChangeReadingsView,
  compactBreakdownExpanded,
  onToggleCompactBreakdown,
  dockPosition,
  onDockPositionChange,
  onToggleFeedback,
  onToggleFollow,
  swappedRatios,
  onSwapRatio,
}: {
  actualIons: Partial<Record<IonId, number>>;
  supplementalIons: Partial<Record<SupplementalIonId, number>>;
  silicaTargetEnabled: boolean;
  silicaTargetPpmInput: string;
  targetIons: Partial<Record<IonId, number>>;
  targetMetricValues: WatermancerMetricValues;
  finalMetricValues: WatermancerMetricValues;
  matchingMode: WatermancerMatchingMode;
  ratioEvaluation: WatermancerRatioEvaluation | null;
  targetLabel: string;
  activeProfile: WaterProfile;
  spotlightIonIds: IonId[];
  feedbackEnabled: boolean;
  followEnabled: boolean;
  readingsView: 'compact' | 'classic';
  compactFollowEnabled: boolean;
  onToggleCompactFollow: () => void;
  onChangeReadingsView: (view: 'compact' | 'classic') => void;
  compactBreakdownExpanded: boolean;
  onToggleCompactBreakdown: () => void;
  dockPosition: 'center' | 'left' | 'right';
  onDockPositionChange: (position: 'center' | 'left' | 'right') => void;
  onToggleFeedback: () => void;
  onToggleFollow: () => void;
  swappedRatios: Record<RatioSwapKey, boolean>;
  onSwapRatio: (key: RatioSwapKey) => void;
}) {
  const followPositionClass = dockPosition === 'left'
    ? 'fixed inset-x-3 top-3 sm:left-3 sm:right-auto sm:w-[calc(100%-3rem)] sm:max-w-xl sm:translate-x-0'
    : dockPosition === 'right'
      ? 'fixed inset-x-3 top-3 sm:left-auto sm:right-3 sm:w-[calc(100%-3rem)] sm:max-w-xl sm:translate-x-0'
      : 'fixed inset-x-3 bottom-3 top-auto sm:left-1/2 sm:right-auto sm:w-[calc(100%-3rem)] sm:max-w-5xl sm:-translate-x-1/2';
  const positionClass = followEnabled ? followPositionClass : 'relative';
  const followHeightClass = followEnabled && dockPosition === 'center'
    ? 'max-h-[42vh] sm:max-h-[min(56vh,34rem)]'
    : '';
  const visibleIonIds = ACTIVE_ION_IDS.filter(id => (
    id !== 'citrates' || (actualIons[id] ?? 0) > 0
  ));
  const completeActualIons = completeIonTotals(actualIons);
  const hasModeledIons = hasModeledWatermancerIons(completeActualIons);
  const [metricSource, setMetricSource] = useState<WatermancerMetricSource>(
    hasModeledIons ? 'final-mixture' : 'targets',
  );
  const [ionRelationshipView, setIonRelationshipView] = useState<'combined' | 'pairwise'>('combined');
  const [customIonRatioPair, setCustomIonRatioPair] = useState(() => {
    try {
      return loadCustomIonRatioPair(localStorage);
    } catch {
      return { ...DEFAULT_CUSTOM_ION_RATIO_PAIR };
    }
  });
  const customRatioCitrateAvailable = (actualIons.citrates ?? 0) > 0;
  useEffect(() => {
    const availablePair = normalizeCustomIonRatioPair(
      customIonRatioPair,
      customRatioCitrateAvailable,
    );
    if (
      availablePair.left !== customIonRatioPair.left
      || availablePair.right !== customIonRatioPair.right
    ) {
      setCustomIonRatioPair(availablePair);
      return;
    }
    try {
      saveCustomIonRatioPair(availablePair, localStorage);
    } catch {
      // Keep the in-session selector usable if browser storage is unavailable.
    }
  }, [customIonRatioPair, customRatioCitrateAvailable]);
  const cycleCustomIonRatioSide = (side: 'left' | 'right') => {
    setCustomIonRatioPair(current => advanceCustomIonRatioPair(
      current,
      side,
      customRatioCitrateAvailable,
    ));
  };
  const previousHasModeledIonsRef = useRef(hasModeledIons);
  useEffect(() => {
    if (previousHasModeledIonsRef.current === hasModeledIons) return;
    previousHasModeledIonsRef.current = hasModeledIons;
    setMetricSource(hasModeledIons ? 'final-mixture' : 'targets');
  }, [hasModeledIons]);
  const activeMetricSource = hasModeledIons ? metricSource : 'targets';
  const ratioIons = hasModeledIons
    ? completeActualIons
    : completeIonTotals(targetIons);
  const gh = computeGH(ratioIons);
  const kh = computeKH(ratioIons);
  const ghKhFirst = swappedRatios['gh-kh'] ? kh : gh;
  const ghKhSecond = swappedRatios['gh-kh'] ? gh : kh;
  const ghKhRatio = ghKhSecond > 0 && Number.isFinite(ghKhFirst / ghKhSecond)
    ? `${(ghKhFirst / ghKhSecond).toFixed(1)}:1`
    : '—';
  const monovalentTotal = (ratioIons.sodium ?? 0) + (ratioIons.potassium ?? 0);
  const divalentTotal = (ratioIons.magnesium ?? 0) + (ratioIons.calcium ?? 0);
  const monovalentPercentValue = divalentTotal > 0 && Number.isFinite(monovalentTotal / divalentTotal)
    ? (monovalentTotal / divalentTotal) * 100
    : null;
  const monovalentPercent = monovalentPercentValue == null
    ? '—'
    : `${monovalentPercentValue.toFixed(1)}%`;
  const ratioSummaries = [
    { first: 'magnesium' as const, second: 'calcium' as const, label: 'Mg:Ca' },
    { first: 'chloride' as const, second: 'sulfate' as const, label: 'Cl:SO₄' },
  ].map(({ first, second, label }, index) => {
    const key = (['mg-ca', 'cl-so4'] as const)[index];
    const displayedFirst = swappedRatios[key] ? second : first;
    const displayedSecond = swappedRatios[key] ? first : second;
    const firstValue = ratioIons[displayedFirst] ?? 0;
    const secondValue = ratioIons[displayedSecond] ?? 0;
    return {
      first: displayedFirst,
      second: displayedSecond,
      key,
      label: swappedRatios[key]
        ? `${ION_MAP[second].formula}:${ION_MAP[first].formula}`
        : label,
      ratio: secondValue > 0 && Number.isFinite(firstValue / secondValue)
        ? `${(firstValue / secondValue).toFixed(1)}:1`
        : '—',
      total: firstValue + secondValue,
    };
  });
  return (
    <>
      <div className="mb-2 flex items-center justify-end">
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-cyan-300/15 bg-slate-950/40 p-0.5" role="group" aria-label="Ion readings display">
          {([
            ['compact', 'Compact'],
            ['classic', 'Classic'],
          ] as const).map(([view, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => onChangeReadingsView(view)}
              aria-pressed={readingsView === view}
              className={`min-h-9 rounded-md px-3 text-[11px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cyan-200 ${
                readingsView === view
                  ? 'bg-cyan-500/20 text-cyan-100'
                  : 'text-slate-400 hover:bg-cyan-500/10 hover:text-cyan-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {readingsView === 'compact' && (
        <WatermancerCompactReadings
          actualIons={actualIons}
          targetIons={targetIons}
          targetMetrics={targetMetricValues}
          finalMetrics={finalMetricValues}
          metricSource={activeMetricSource}
          onMetricSourceChange={setMetricSource}
          targetLabel={targetLabel}
          previewRatios={!hasModeledIons}
          followEnabled={compactFollowEnabled}
          onToggleFollow={onToggleCompactFollow}
          ratios={[
            {
              id: 'gh-kh',
              label: swappedRatios['gh-kh'] ? 'KH:GH' : 'GH:KH',
              value: ghKhRatio,
            },
            {
              id: 'mg-ca',
              label: ratioSummaries[0].label,
              value: ratioSummaries[0].ratio,
              detail: `${formatLiveIonPpm(ratioSummaries[0].total)} ppm total`,
            },
            {
              id: 'cl-so4',
              label: ratioSummaries[1].label,
              value: ratioSummaries[1].ratio,
              detail: `${formatLiveIonPpm(ratioSummaries[1].total)} ppm total`,
            },
          ]}
          monovalentRatio={{
            value: monovalentPercent,
            total: monovalentTotal,
            severity: monovalentPercentValue != null && monovalentPercentValue > 50
              ? 'high'
              : monovalentPercentValue != null && monovalentPercentValue > 30
                ? 'warning'
                : 'normal',
          }}
          ionRelationshipView={ionRelationshipView}
          onIonRelationshipViewChange={setIonRelationshipView}
          customIonRatioPair={customIonRatioPair}
          customIonRatioValues={ratioIons}
          onCycleCustomIonRatioSide={cycleCustomIonRatioSide}
          pairwiseIonRatios={{
            potassium: ratioIons.potassium ?? 0,
            magnesium: ratioIons.magnesium ?? 0,
            sodium: ratioIons.sodium ?? 0,
            calcium: ratioIons.calcium ?? 0,
          }}
          onSwapRatio={onSwapRatio}
          expanded={compactBreakdownExpanded}
          onToggleExpanded={onToggleCompactBreakdown}
        />
      )}
      {(readingsView === 'classic' || compactBreakdownExpanded) && (
      <div
        id={readingsView === 'compact' ? 'watermancer-ion-breakdown' : undefined}
        className={`${positionClass} ${followHeightClass} app-card z-50 flex flex-col overflow-hidden rounded-2xl border border-cyan-400/25 bg-slate-900/95 shadow-2xl shadow-slate-950/40 backdrop-blur-md transition-[width,max-height] duration-200`}
      >
      {readingsView === 'classic' && <div className="app-section-header flex shrink-0 items-center justify-between gap-3 border-b border-cyan-400/15 bg-gradient-to-r from-cyan-500/10 via-indigo-500/10 to-transparent px-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-100">Current ion readings</h2>
             <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {hasModeledIons
                  ? 'Final mineral contribution from the current waters and salt doses.'
                  : 'Preview ratios use the selected ion targets until you add water or salts.'}
            </p>
          </div>
          <span className="text-right text-[10px] uppercase tracking-wider text-slate-500">
            {targetLabel} ion targets
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleFeedback}
            disabled={followEnabled}
            aria-pressed={feedbackEnabled}
            aria-label={feedbackEnabled ? 'Disable updated ion feedback' : 'Enable updated ion feedback'}
            title={followEnabled
              ? 'Follow screen temporarily turns feedback off'
              : 'Show a temporary tray after ion adjustments'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
              feedbackEnabled
                ? 'border-cyan-300/40 bg-cyan-500/15 text-cyan-100 hover:border-cyan-200/65 hover:bg-cyan-500/25'
                : 'border-slate-700/70 bg-slate-950/30 text-slate-500 hover:border-cyan-300/40 hover:bg-cyan-500/10 hover:text-cyan-200'
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Feedback {feedbackEnabled ? 'on' : 'off'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleFollow}
            aria-pressed={followEnabled}
            aria-label={followEnabled ? 'Stop following the ion readings card while scrolling' : 'Keep the ion readings card visible while scrolling'}
            title={followEnabled ? 'Stop following while scrolling' : 'Keep visible while scrolling'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
              followEnabled
                ? 'border-emerald-300/40 bg-emerald-500/15 text-emerald-100 hover:border-emerald-300/65 hover:bg-emerald-500/20'
                : 'border-cyan-300/25 bg-slate-950/30 text-cyan-100 hover:border-cyan-300/55 hover:bg-cyan-500/10'
            }`}
          >
            {followEnabled ? <PinOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Pin className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="hidden sm:inline">{followEnabled ? 'Following' : 'Follow'}</span>
          </button>
          {followEnabled && (
            <div className="flex items-center gap-1 rounded-lg border border-cyan-300/15 bg-slate-950/25 p-0.5" role="group" aria-label="Follow screen position">
              {([
                ['left', 'Left'],
                ['center', 'Center'],
                ['right', 'Right'],
              ] as const).map(([position, label]) => (
                <button
                  key={position}
                  type="button"
                  onClick={() => onDockPositionChange(position)}
                  aria-pressed={dockPosition === position}
                  className={`rounded-md px-1.5 py-1 text-[9px] font-semibold transition ${
                    dockPosition === position
                      ? 'bg-cyan-500/20 text-cyan-100'
                      : 'text-slate-500 hover:bg-cyan-500/10 hover:text-cyan-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <span className="rounded-full border border-cyan-300/20 bg-cyan-500/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-cyan-200/70">
            Live
          </span>
        </div>
      </div>}
         <div className={`app-card-body min-h-0 flex-1 space-y-3 ${followEnabled ? 'overflow-y-auto overscroll-contain' : ''}`}>
        {visibleIonIds.map(id => (
          <WatermancerIonReadingRow
            key={id}
            id={id}
            actualIons={actualIons}
            targetIons={targetIons}
            activeProfile={activeProfile}
             matchingMode={matchingMode}
          />
        ))}
         <WatermancerBicarbonateEquivalent ions={actualIons} />
        {matchingMode === 'ratios' && ratioEvaluation && (
          <div className="space-y-2 rounded-xl border border-indigo-300/20 bg-indigo-500/5 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-200">Desired relationships</div>
                <div className="mt-1 text-[10px] text-slate-500">Positive ion targets are minimum floors in Ratios mode.</div>
              </div>
              <div className="flex items-center gap-2 text-[10px] tabular-nums">
                <span className="text-slate-500">Modeled mineral load</span>
                <span className="font-semibold text-indigo-200">{ratioEvaluation.modeledMineralLoad.toFixed(1)} mg/L</span>
              </div>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {ratioEvaluation.relationships.map(relationship => {
                const statusClass = relationship.status === 'on-ratio'
                  ? 'text-emerald-300 border-emerald-300/25 bg-emerald-500/10'
                  : relationship.status === 'close'
                    ? 'text-amber-200 border-amber-300/25 bg-amber-500/10'
                    : relationship.status === 'drifting'
                      ? 'text-rose-300 border-rose-300/25 bg-rose-500/10'
                      : 'text-slate-400 border-slate-600/40 bg-slate-800/40';
                const displayRatio = (value: number | null) => value === null ? '—' : `${value.toFixed(2)}:1`;
                return (
                  <div key={relationship.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/40 bg-slate-950/20 px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[10px] font-semibold text-slate-200">{relationship.label}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500">
                        desired {displayRatio(relationship.desiredRatio)} · actual {displayRatio(relationship.actualRatio)}
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${statusClass}`}>
                      {relationship.status === 'on-ratio' ? 'On ratio' : relationship.status}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className={`flex flex-wrap items-center justify-between gap-2 border-t border-indigo-300/15 pt-2 text-[10px] ${
              ratioEvaluation.positiveFloorSatisfied && ratioEvaluation.zeroTargetProtectionSatisfied
                ? 'text-emerald-300'
                : 'text-amber-200'
            }`}>
              <span>
                {ratioEvaluation.positiveFloorSatisfied
                  ? 'All positive ion minimums reached'
                  : `${ratioEvaluation.floorDeficitTotal.toFixed(1)} ppm of positive-ion floors remain`}
                {ratioEvaluation.zeroTargetProtectionSatisfied
                  ? ' · Zero-target ions protected'
                  : ` · ${ratioEvaluation.zeroTargetViolations.length} zero-target ceiling violation${ratioEvaluation.zeroTargetViolations.length === 1 ? '' : 's'}`}
              </span>
              <span className="tabular-nums">ratio error {ratioEvaluation.aggregateRatioError.toFixed(2)}</span>
            </div>
          </div>
        )}
       {(Object.keys(SUPPLEMENTAL_ION_MAP) as SupplementalIonId[]).map(id => {
         const supplemental = SUPPLEMENTAL_ION_MAP[id];
         const ppm = supplementalIons[id] ?? 0;
          const silicaHasTarget = id === 'silica' && silicaTargetEnabled;
          const silicaTarget = Math.max(Number.parseFloat(silicaTargetPpmInput) || 0, 0);
          const targetPercent = silicaTarget > 0 ? (ppm / silicaTarget) * 100 : 0;
         if (ppm <= 0) return null;
         return (
           <div key={`supplemental-${id}`} className="grid grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[6rem_minmax(0,1fr)_6.5rem]">
             <span className="truncate text-xs text-violet-200" title={supplemental.name}>{supplemental.name}</span>
             <div className="min-w-0">
               <div
                 className="relative h-4 overflow-hidden rounded-full bg-slate-700/70"
                  aria-label={silicaHasTarget
                    ? `${supplemental.name}: ${formatLiveIonPpm(ppm)} ppm of ${formatLiveIonPpm(silicaTarget)} ppm target`
                    : `${supplemental.name}: ${formatLiveIonPpm(ppm)} ppm, display only`}
               >
                 <div
                   className="h-full rounded-full bg-violet-400/80 transition-all duration-300"
                    style={{ width: silicaHasTarget && silicaTarget > 0 ? `${Math.min(targetPercent, 100)}%` : '100%' }}
                 />
                 <span className="absolute inset-0 flex items-center justify-center text-[9px] font-semibold leading-none text-slate-950/80">
                    {silicaHasTarget
                      ? silicaTarget > 0 ? `${Math.round(targetPercent)}%` : '0 ppm target'
                      : 'display only'}
                 </span>
               </div>
               <div className="mt-1 text-[10px] text-violet-200">
                  {silicaHasTarget
                    ? `${formatLiveIonPpm(ppm)} ppm · target ${formatLiveIonPpm(silicaTarget)} ppm`
                    : `${formatLiveIonPpm(ppm)} ppm · no target set`}
               </div>
             </div>
              <span className="whitespace-nowrap text-right text-xs font-semibold tabular-nums text-violet-200">
               {formatLiveIonPpm(ppm)}
                <span className="font-normal text-slate-500">
                  {silicaHasTarget ? ` / ${formatLiveIonPpm(silicaTarget)}` : ' ppm'}
                </span>
             </span>
           </div>
         );
       })}
          <div data-testid="watermancer-classic-ratios" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-cyan-400/15 pt-3 text-xs font-semibold tabular-nums">
           <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
             Ratios{!hasModeledIons && <span className="ml-1 normal-case tracking-normal text-indigo-300/70">(preview)</span>}
           </span>
           <button type="button" onClick={() => onSwapRatio('gh-kh')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap GH and KH">
             <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{swappedRatios['gh-kh'] ? 'KH:GH' : 'GH:KH'}</span>
             <span className="ml-1" style={{ color: ION_MAP.magnesium.color.foreground }}>{swappedRatios['gh-kh'] ? 'KH' : 'GH'}</span>
             <span className="text-slate-500">:</span>
             <span style={{ color: ION_MAP.bicarbonate.color.foreground }}>{swappedRatios['gh-kh'] ? 'GH' : 'KH'}</span>
             <span className="ml-1 text-slate-300">{ghKhRatio}</span>
           </button>
           <button type="button" onClick={() => onSwapRatio('mg-ca')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap Mg and Ca">
              <span style={{ color: ION_MAP[ratioSummaries[0].first].color.foreground }}>{ratioSummaries[0].label.split(':')[0]}</span>
            <span className="text-slate-500">:</span>
              <span style={{ color: ION_MAP[ratioSummaries[0].second].color.foreground }}>{ratioSummaries[0].label.split(':')[1]}</span>
              <span className="ml-1 text-slate-300">{ratioSummaries[0]?.ratio}</span>
              <span className="ml-1 text-[10px] font-normal text-slate-500">({formatLiveIonPpm(ratioSummaries[0]?.total ?? 0)} ppm)</span>
           </button>
           <button type="button" onClick={() => onSwapRatio('cl-so4')} className="whitespace-nowrap rounded px-1 transition hover:bg-cyan-500/10" title="Swap Cl and SO₄">
               <span style={{ color: ION_MAP[ratioSummaries[1].first].color.foreground }}>{ratioSummaries[1].label.split(':')[0]}</span>
            <span className="text-slate-500">:</span>
               <span style={{ color: ION_MAP[ratioSummaries[1].second].color.foreground }}>{ratioSummaries[1].label.split(':')[1]}</span>
              <span className="ml-1 text-slate-300">{ratioSummaries[1]?.ratio}</span>
              <span className="ml-1 text-[10px] font-normal text-slate-500">({formatLiveIonPpm(ratioSummaries[1]?.total ?? 0)} ppm)</span>
           </button>
             <WatermancerIonRelationshipDisplay
               view={ionRelationshipView}
               onViewChange={setIonRelationshipView}
               potassium={ratioIons.potassium ?? 0}
               magnesium={ratioIons.magnesium ?? 0}
               sodium={ratioIons.sodium ?? 0}
               calcium={ratioIons.calcium ?? 0}
               combined={{
                 value: monovalentPercent,
                 total: monovalentTotal,
                 severity: monovalentPercentValue != null && monovalentPercentValue > 50
                   ? 'high'
                   : monovalentPercentValue != null && monovalentPercentValue > 30
                     ? 'warning'
                     : 'normal',
               }}
             />
              <WatermancerCustomIonRatio
                pair={customIonRatioPair}
                ionValues={ratioIons}
                onCycleSide={cycleCustomIonRatioSide}
              />
       </div>
        {readingsView === 'classic' && (
          <WatermancerMetricSummary
            targetMetrics={targetMetricValues}
            finalMetrics={finalMetricValues}
            source={activeMetricSource}
            preview={!hasModeledIons}
            targetLabel={targetLabel}
            onSourceChange={setMetricSource}
            inline
          />
        )}
      </div>
      </div>
      )}
      {readingsView === 'classic' && feedbackEnabled && spotlightIonIds.length > 0 && createPortal(
        <div
          className="pointer-events-auto fixed bottom-3 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 rounded-2xl border border-cyan-300/35 bg-slate-900/95 p-2.5 shadow-2xl shadow-slate-950/50 backdrop-blur-md sm:p-3"
          aria-label="Recently changed ion readings"
          aria-live="polite"
        >
          <div className="mb-2 flex items-center justify-between gap-3 px-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/80">
              Updated readings
            </span>
            <span className="text-[10px] text-slate-500">Final mixture</span>
          </div>
          <div className="grid gap-1.5">
            {spotlightIonIds.map(id => (
              <WatermancerIonReadingRow
                key={`spotlight-${id}`}
                id={id}
                actualIons={actualIons}
                targetIons={targetIons}
                activeProfile={activeProfile}
                 matchingMode={matchingMode}
                compact
              />
            ))}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function MemeSaltToggle({ showMemeSalts, onToggle }: { showMemeSalts: boolean; onToggle: () => void }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewRun, setPreviewRun] = useState(0);
  const timerRef = useRef<number | null>(null);

  const playPreview = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setIsPlaying(true);
    setPreviewRun(run => run + 1);
    timerRef.current = window.setTimeout(() => {
      setIsPlaying(false);
      timerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  return (
    <button
      type="button"
      onClick={onToggle}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') playPreview();
      }}
      title="Display meme salts"
      aria-label="Display meme salts"
      aria-pressed={showMemeSalts}
      className="group relative inline-flex h-5 w-5 items-center justify-center overflow-hidden text-slate-500 transition hover:text-fuchsia-200 focus:outline-none focus:ring-2 focus:ring-fuchsia-300/70 focus:ring-offset-1 focus:ring-offset-slate-900"
    >
      <img
        key={isPlaying ? `meme-${previewRun}` : 'meme-last-frame'}
        src={isPlaying ? kappMemeGif : kappMemeLastFrame}
        alt=""
        aria-hidden="true"
        className="h-5 w-auto max-w-full object-contain"
      />
    </button>
  );
}

function HardnessBalanceScale({ gh, kh }: { gh: number; kh: number }) {
  const totalHardness = gh + kh;
  const khShare = totalHardness > 0 ? kh / totalHardness : 0.4;
  const angle = Math.max(-12, Math.min(12, (khShare - 0.4) * 45));
  const balanceLabel = angle < -1
    ? 'GH-heavy balance, tipped left'
    : angle > 1
      ? 'KH-heavy balance, tipped right'
      : 'Balanced around a 60% GH and 40% KH mix';

  return (
    <span
      className="inline-flex h-4 w-4 items-center justify-center text-indigo-300"
      title={balanceLabel}
      aria-label={balanceLabel}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path d="M10 5.5v10" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <path d="M7.25 17h5.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
        <path
          d="M10 15.5 8.2 17.8h3.6L10 15.5Z"
          fill="currentColor"
          fillOpacity="0.28"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        <g
          style={{
            transformOrigin: '10px 5px',
            transform: `rotate(${angle}deg)`,
            transition: 'transform 500ms ease-out',
          }}
        >
          <path d="M3 5h14" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
          <path d="M3.8 5.5 2.4 10.5M16.2 5.5l1.4 5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
          <path d="M1.4 10.5h3.2M15.4 10.5h3.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M1.4 10.5c.35 1.25 1.05 1.8 1.6 1.8s1.25-.55 1.6-1.8M15.4 10.5c.35 1.25 1.05 1.8 1.6 1.8s1.25-.55 1.6-1.8" stroke="currentColor" strokeWidth="0.85" strokeLinecap="round" />
        </g>
        <circle cx="10" cy="5" r="1.35" fill="currentColor" />
      </svg>
    </span>
  );
}

function MineralWaterBeaker({ active }: { active: boolean }) {
  return (
    <span
      className={`mineral-water-beaker inline-flex h-4 w-4 items-center justify-center ${active ? 'is-active' : ''}`}
      title={active ? 'Mineral water is contributing to this recipe' : 'No mineral water added yet'}
      aria-label={active ? 'Mineral water is contributing to this recipe' : 'No mineral water added yet'}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
        <path d="M7 2.5h6M8 2.5v3.1L4.5 14a2.5 2.5 0 0 0 2.25 3.5h6.5A2.5 2.5 0 0 0 15.5 14L12 5.6V2.5" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5.55 12.25h8.9l1.05 2.1a2.15 2.15 0 0 1-1.93 3.15H6.43A2.15 2.15 0 0 1 4.5 14.35l1.05-2.1Z" fill="currentColor" fillOpacity={active ? 0.26 : 0.08} />
        <path className="mineral-water-liquid" d="M5.7 12.35c1.2-.65 2.1.65 3.25 0s2.05.65 3.25 0 2.05.65 3.15 0l.85 1.9a2.05 2.05 0 0 1-1.85 3H6.65a2.05 2.05 0 0 1-1.85-3l.9-1.9Z" fill="currentColor" fillOpacity={active ? 0.55 : 0.16} />
        <path d="M5.7 12.35c1.2-.65 2.1.65 3.25 0s2.05.65 3.25 0 2.05.65 3.15 0" stroke="currentColor" strokeOpacity={active ? 0.9 : 0.35} strokeWidth="0.85" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function PouringCarafeIcon() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center text-sky-300" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 scale-[1.3] -rotate-[18deg]">
        <path
          d="M4.1 6.5 2.2 4.8c-.35-.32-.16-.9.31-.95l4.02-.43"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7 5.6h4.15l2.3 9.3H5.35L7 5.6Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path d="M7.35 5.6V3.1h3.25v2.5" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M11.4 7.4c2.75-.65 4.55.7 4.55 2.8 0 1.35-.75 2.45-1.95 2.95"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path d="M5.7 11.2h6.95" stroke="currentColor" strokeOpacity="0.8" strokeWidth="0.9" strokeLinecap="round" />
        <path d="M2.15 3.35 1.25 2.55" stroke="currentColor" strokeOpacity="0.65" strokeWidth="0.9" strokeLinecap="round" />
        <path d="M1.25 4.7 0.15 4.6" stroke="currentColor" strokeOpacity="0.65" strokeWidth="0.9" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function SaltSieveIcon() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center text-cyan-300" aria-hidden="true">
      <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
        <path
          d="M2.1 8.6C4.9 5.5 7.55 2.45 10 2.45s5.1 3.05 7.9 6.15c-2.65 2.25-5.25 3.35-7.9 3.35S4.75 10.85 2.1 8.6Z"
          fill="currentColor"
          fillOpacity="0.1"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="6.1" cy="7.7" r="0.75" fill="currentColor" />
        <circle cx="8.6" cy="5.7" r="0.75" fill="currentColor" />
        <circle cx="11.6" cy="5.65" r="0.75" fill="currentColor" />
        <circle cx="14.1" cy="7.55" r="0.75" fill="currentColor" />
        <circle cx="8.15" cy="8.65" r="0.7" fill="currentColor" />
        <circle cx="10.45" cy="7.9" r="0.7" fill="currentColor" />
        <circle cx="12.15" cy="9.15" r="0.7" fill="currentColor" />
        <circle cx="4.2" cy="12.75" r="0.65" fill="currentColor" />
        <circle cx="6.55" cy="14.55" r="0.7" fill="currentColor" />
        <circle cx="8.95" cy="13.1" r="0.55" fill="currentColor" />
      </svg>
    </span>
  );
}

function WatermancerMageMark({
  className = '',
  ...props
}: {
  className?: string;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} {...props}>
      <path
        d="M28 7 40 19h-7c3.4 4.7 5.2 10.3 5.2 16.7L33.8 42H22.2l-4.4-6.3c0-6.4 1.8-12 5.2-16.7h-7L28 7Z"
        fill="#020617"
        fillOpacity=".88"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M23 27.8 26.6 26l1.4 1.6-3.7 1.3L23 27.8ZM33 27.8 31.6 29l-3.7-1.3 1.5-1.6 3.6 1.8Z" fill="#fb7185" />
      <path d="M26.2 32.5c1.2.8 2.4.8 3.6 0" stroke="currentColor" strokeOpacity=".7" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M36.5 32.5c4-1.8 5.9-4.3 6.7-7.2M43.2 25.3l2-2.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 41c6.2-5.2 11.7 4.2 18.2-.6 6.2-4.6 11.2-4 19.8.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M44.5 37.3c1.6-1.7 2.7-3.1 3-4.5 1.2 2.2.8 4.2-1 5.5" fill="currentColor" fillOpacity=".45" />
    </svg>
  );
}

function BrewerMark({
  className = '',
  size = 18,
  ...props
}: {
  className?: string;
  size?: number;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...props}
    >
      <path d="M6.5 11.5h13v6.2a3.8 3.8 0 0 1-3.8 3.8h-5.4a3.8 3.8 0 0 1-3.8-3.8v-6.2Z" fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="1.35" />
      <path d="M19.5 13h1.8a2.7 2.7 0 0 1 0 5.4h-1.8M5 23h16" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path d="M10 8.7c-1.2-1.1.8-1.8-.2-3M14 8.7c-1.2-1.1.8-1.8-.2-3M18 8.7c-1.2-1.1.8-1.8-.2-3" stroke="currentColor" strokeOpacity=".72" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function AlchemistMark({
  className = '',
  size = 18,
  ...props
}: {
  className?: string;
  size?: number;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...props}
    >
      <path d="M10.75 3.5h6.5M13 3.5v6.2L7 19.05a3.1 3.1 0 0 0 2.6 4.7h8.8a3.1 3.1 0 0 0 2.6-4.7L15 9.7V3.5" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M9.2 17.5h9.6" stroke="currentColor" strokeOpacity=".72" strokeWidth="1.1" strokeLinecap="round" />
      <path d="m21.5 5.2.65 1.8 1.85.65-1.85.65-.65 1.8-.65-1.8L19 7.65l1.85-.65.65-1.8Z" fill="currentColor" />
      <circle cx="12.3" cy="20.1" r=".8" fill="currentColor" />
    </svg>
  );
}

function WatermancerMark({
  className = '',
  size = 18,
  ...props
}: {
  className?: string;
  size?: number;
} & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      className={className}
      {...props}
    >
      <path
        d="M14 2.75C14 2.75 6.25 10.1 6.25 16.15a7.75 7.75 0 0 0 15.5 0C21.75 10.1 14 2.75 14 2.75Z"
        fill="currentColor"
        fillOpacity=".14"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <ellipse
        cx="14"
        cy="14"
        rx="8.35"
        ry="3.35"
        stroke="currentColor"
        strokeOpacity=".72"
        strokeWidth="1"
        transform="rotate(-28 14 14)"
      />
      <ellipse
        cx="14"
        cy="14"
        rx="7"
        ry="2.75"
        stroke="currentColor"
        strokeOpacity=".45"
        strokeWidth="1"
        transform="rotate(42 14 14)"
      />
      <path
        d="m14 8.2 2.25 4-2.25 4-2.25-4 2.25-4Z"
        fill="currentColor"
        fillOpacity=".85"
      />
      <circle cx="14" cy="12.2" r="1.1" fill="#0f172a" />
      <circle cx="8.8" cy="18.2" r=".75" fill="currentColor" />
      <circle cx="19.2" cy="18.2" r=".75" fill="currentColor" />
    </svg>
  );
}

function BrewerDropperCalibrationCard({
  dropsPerMl,
  onCalibrate,
  volumeUnit,
  onToggleVolumeUnit,
}: {
  dropsPerMl: number;
  onCalibrate: (value: number) => void;
  volumeUnit: VolumeUnit;
  onToggleVolumeUnit: () => void;
}) {
  const [dropCount, setDropCount] = useState('20');
  const [measuredVolume, setMeasuredVolume] = useState('1');
  const [stockConcentration, setStockConcentration] = useState('50');
  const [doseDrops, setDoseDrops] = useState('20');
  const [doseVolumeLiters, setDoseVolumeLiters] = useState('1');
  const [acknowledged, setAcknowledged] = useState(() => loadDropperCalibrationAcknowledged());
  const [hasSavedCalibration, setHasSavedCalibration] = useState(() => loadHasSavedDropperCalibration());
  const [collapsed, setCollapsed] = useState(true);
  const parsedDrops = Number(dropCount);
  const parsedVolume = Number(measuredVolume);
  const measuredDropsPerMl = parsedDrops > 0 && parsedVolume > 0
    ? parsedDrops / parsedVolume
    : 0;
  const canCalibrate = Number.isFinite(measuredDropsPerMl) && measuredDropsPerMl > 0;
  const effectiveDropsPerMl = canCalibrate ? measuredDropsPerMl : dropsPerMl;
  const stockMgPerMl = Number(stockConcentration);
  const finalDoseDrops = Number(doseDrops);
  const finalVolumeLiters = volumeToLiters(doseVolumeLiters, 'liters');
  const mgPerDrop = stockMgPerMl > 0 && effectiveDropsPerMl > 0
    ? stockMgPerMl / effectiveDropsPerMl
    : 0;
  const resultingMgPerLiter = mgPerDrop > 0 && finalDoseDrops > 0 && finalVolumeLiters > 0
    ? (finalDoseDrops * mgPerDrop) / finalVolumeLiters
    : 0;
  const acknowledge = () => {
    if (acknowledged) return;
    setAcknowledged(true);
    try {
      localStorage.setItem(DROPPER_CALIBRATION_ACKNOWLEDGED_KEY, 'true');
    } catch {
      // The calibration still works if local storage is unavailable.
    }
  };

  return (
    <div
      className={`dropper-calibration-card overflow-hidden rounded-2xl border border-sky-400/25 bg-slate-800/75 shadow-xl backdrop-blur ${!acknowledged ? 'dropper-calibration-card--attention' : ''}`}
      onPointerDownCapture={acknowledge}
      onClickCapture={acknowledge}
    >
      <button
        type="button"
        onClick={() => {
          acknowledge();
          setCollapsed(open => !open);
        }}
        className={`group flex w-full items-start gap-3 bg-gradient-to-r from-sky-500/10 via-cyan-500/[0.05] to-transparent px-4 py-3 text-left transition hover:from-sky-500/15 hover:via-cyan-500/[0.08] sm:px-6 ${!collapsed ? 'border-b border-sky-400/15' : ''}`}
        aria-label={`${collapsed ? 'Open' : 'Collapse'} dropper calibration`}
        aria-expanded={!collapsed}
        aria-controls="brewer-dropper-calibration-content"
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-300/30 bg-sky-400/10 text-sky-200">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-sky-100">Calibrate your dropper</h2>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
              hasSavedCalibration
                ? 'border-cyan-300/25 bg-cyan-400/10 text-cyan-200'
                : 'border-amber-300/25 bg-amber-400/10 text-amber-200'
            }`}>
              {hasSavedCalibration ? `${dropsPerMl.toFixed(1)} drops/mL` : 'Not calibrated'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {collapsed
              ? 'One quick measurement turns drops into reliable mg/L dosing.'
              : 'Turn drops into a reliable mg/L dose for your brew water.'}
          </p>
          {collapsed && (
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-medium text-slate-400">
              {['Measure', 'Convert', 'Dose'].map((step, index) => (
                <span key={step} className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/15 bg-slate-950/20 px-2 py-1">
                  <span className="text-sky-300/80">{index + 1}</span>
                  {step}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-sky-200/80">
          <span className="hidden sm:inline">{collapsed ? 'Open calibration' : 'Collapse'}</span>
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${collapsed ? '' : 'rotate-180'}`} />
        </div>
      </button>
      {!collapsed && <div id="brewer-dropper-calibration-content" className="space-y-3 px-4 py-4 sm:px-6">
        <div className="rounded-xl border border-sky-400/20 bg-sky-500/[0.06] px-3 py-3 text-[11px] leading-relaxed text-slate-300">
          <div className="font-semibold text-sky-200">Measure once, dose with confidence</div>
          <ol className="mt-2 list-inside list-decimal space-y-1 text-slate-400">
            <li>Shake the stock bottle, then fill the dropper the same way you normally do.</li>
            <li>Dispense a known number of drops into a 1 mL syringe or graduated cylinder.</li>
            <li>Enter the measurement below. Then use the dose converter to see drops → mg/L.</li>
          </ol>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Drops dispensed</span>
            <StableNumberInput
              min="1"
              step="1"
              inputMode="numeric"
              value={dropCount}
              onChange={event => setDropCount(event.target.value)}
              className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
              aria-label="Number of drops dispensed"
            />
          </label>
          <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Measured volume (mL)</span>
            <StableNumberInput
              min="0.01"
              step="0.01"
              inputMode="decimal"
              value={measuredVolume}
              onChange={event => setMeasuredVolume(event.target.value)}
              className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
              aria-label="Measured drop volume in milliliters"
            />
          </label>
        </div>
        <div className="flex flex-col gap-3 rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Current calibration</div>
            <div className="mt-1 text-sm font-semibold text-cyan-200">
              {dropsPerMl.toFixed(1)} drops/mL
              <span className="ml-2 text-[10px] font-normal text-slate-500">({(1 / dropsPerMl).toFixed(3)} mL/drop)</span>
            </div>
            {canCalibrate && (
              <div className="mt-1 text-[10px] text-slate-500">
                New result: {measuredDropsPerMl.toFixed(1)} drops/mL
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onCalibrate(measuredDropsPerMl);
              setHasSavedCalibration(true);
              setCollapsed(true);
            }}
            disabled={!canCalibrate}
             className="group flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-cyan-300/45 bg-cyan-500/15 px-3.5 py-2.5 text-xs font-semibold text-cyan-50 transition hover:border-cyan-200/70 hover:bg-cyan-500/25 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40"
          >
             <Check className="h-3.5 w-3.5 transition-transform group-hover:scale-105" />
             <span>Use this calibration</span>
          </button>
        </div>
        <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/[0.05] px-3 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200">Drops → mg/L converter</div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            Enter the salt concentration in the stock and the final brew volume. This shows exactly what a number of drops contributes.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <label className="rounded-lg border border-slate-700/60 bg-slate-950/30 px-3 py-2">
              <span className="block text-[10px] text-slate-500">Stock concentration (mg/mL)</span>
              <StableNumberInput
                min="0.01"
                step="0.1"
                inputMode="decimal"
                value={stockConcentration}
                onChange={event => setStockConcentration(event.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
                aria-label="Stock concentration in milligrams per milliliter"
              />
            </label>
            <label className="rounded-lg border border-slate-700/60 bg-slate-950/30 px-3 py-2">
              <span className="block text-[10px] text-slate-500">Drops</span>
              <StableNumberInput
                min="0"
                step="1"
                inputMode="numeric"
                value={doseDrops}
                onChange={event => setDoseDrops(event.target.value)}
                className="mt-1 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
                aria-label="Number of drops to convert"
              />
            </label>
            <label className="rounded-lg border border-slate-700/60 bg-slate-950/30 px-3 py-2">
              <span className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                Final water ({volumeUnitShortLabel(volumeUnit)})
                <VolumeUnitToggle
                  unit={volumeUnit}
                  onToggle={onToggleVolumeUnit}
                />
              </span>
              <VolumeInput
                liters={finalVolumeLiters}
                unit={volumeUnit}
                onChangeLiters={setDoseVolumeLiters}
                ariaLabel={`Final water volume in ${volumeUnitLabel(volumeUnit)}`}
                className="mt-1 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
              />
            </label>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2">
            <span className="text-[11px] text-slate-400">
              {finalDoseDrops || 0} drops ×{' '}
              <MilligramTooltipText text={`${mgPerDrop > 0 ? mgPerDrop.toFixed(2) : '—'} mg/drop`} />
            </span>
            <strong className="text-base tabular-nums text-cyan-200">
              {resultingMgPerLiter > 0 ? `${resultingMgPerLiter.toFixed(2)} mg/L` : '—'}
            </strong>
          </div>
        </div>
        <p className="text-[10px] leading-relaxed text-slate-500">
          The default stock is 50 mg/mL (a 5% solution). Change it when a stock has a different concentration. Recheck if you change droppers or technique.
        </p>
      </div>}
    </div>
  );
}

function BrewerSimpleRecipeCard({
  prepMethod,
  onPrepMethodChange,
  recipeHandoffToken,
  guideRecipe,
  saltTargets,
  recipeRows,
  liters,
  volumeUnit,
  onToggleVolumeUnit,
  volumeInput,
  onVolumeChange,
  concentrateOn,
  concentrateLiters,
  concentrateStrength,
  dropsPerMl,
  onCalibrate,
  onOpenSteps,
}: {
  prepMethod: BrewerPrepMethod;
  onPrepMethodChange: (method: BrewerPrepMethod) => void;
  recipeHandoffToken: number;
  guideRecipe: Week1Recipe | null;
  saltTargets: Record<string, number>;
  recipeRows: SaltRow[];
  liters: number;
  volumeUnit: VolumeUnit;
  onToggleVolumeUnit: () => void;
  volumeInput: string;
  onVolumeChange: (value: string) => void;
  concentrateOn: boolean;
  concentrateLiters: number;
  concentrateStrength: number;
  dropsPerMl: number;
  onCalibrate: (value: number) => void;
  onOpenSteps: (method: 'dry' | 'dropper') => void;
}) {
  const [storedGuideCalibration] = useState(loadGuideCalibrationInputs);
  const [calibrationDropsInput, setCalibrationDropsInput] = useState(storedGuideCalibration.calibrationDropsInput ?? '');
  const [calibrationWeightInput, setCalibrationWeightInput] = useState(storedGuideCalibration.calibrationWeightInput ?? '');
  const UNIVERSAL_STOCK_PERCENT = 5;
  const UNIVERSAL_STOCK_MG_PER_ML = UNIVERSAL_STOCK_PERCENT * 10;
  const measuredCalibrationDrops = Number(calibrationDropsInput);
  const measuredCalibrationWeightG = Number(calibrationWeightInput);
  const hasGuideCalibration = measuredCalibrationDrops > 0 && measuredCalibrationWeightG > 0;
  const measuredDropsPerMl = hasGuideCalibration
    ? computeDiyDropsPerMlFromCalibration(measuredCalibrationDrops, measuredCalibrationWeightG)
    : 0;
  const activeDropsPerMl = dropsPerMl > 0 ? dropsPerMl : LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML;
  const UNIVERSAL_STOCK_MG_PER_DROP = UNIVERSAL_STOCK_MG_PER_ML / activeDropsPerMl;
  const [stocksReady, setStocksReady] = useState(false);
  const [makeWaterOpen, setMakeWaterOpen] = useState(false);
  const [makeWaterStage, setMakeWaterStage] = useState<'choice' | 'prep' | 'dose'>('choice');
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [pantryBottleMl, setPantryBottleMl] = useState('60');
  const [pantryCustomMl, setPantryCustomMl] = useState('150');
  const [calciumAvailable, setCalciumAvailable] = useState(true);
  const guideSaltLabels: Record<string, string> = {
    mgso4: 'Epsom salt',
    mgcl2: 'Magnesium chloride',
    cacl2: 'Calcium chloride',
    nahco3: 'Sodium bicarbonate',
    khco3: 'Potassium bicarbonate',
    nacl: 'Sodium chloride',
  };
  const simpleSalts = [
    { id: 'mgso4', label: 'Epsom salt', note: 'brightness & fruit' },
    { id: 'nahco3', label: guideRecipe ? guideSaltLabels.nahco3 : 'Baking soda', note: 'softens acidity' },
    { id: 'nacl', label: guideRecipe ? guideSaltLabels.nacl : 'Table salt', note: 'sweetness & balance' },
    { id: 'kcl', label: 'Potassium chloride', note: 'potassium & structure' },
  ];
  const calciumTarget = saltTargets.cacl2 ?? 0;
  const effectiveSaltTargets = (() => {
    if (calciumAvailable || calciumTarget <= 0.05) return saltTargets;

    const calciumSalt = SALTS.find(salt => salt.id === 'cacl2');
    const epsomSalt = SALTS.find(salt => salt.id === 'mgso4');
    const calciumFraction = calciumSalt?.ions.find(ion => ion.ionId === 'calcium')?.fraction ?? 0;
    const magnesiumFraction = epsomSalt?.ions.find(ion => ion.ionId === 'magnesium')?.fraction ?? 0;
    const calciumHardness = calciumTarget * calciumFraction * (CACO3_FACTOR.calcium ?? 0);
    const epsomTargetForSameGh = magnesiumFraction > 0
      ? calciumHardness / ((CACO3_FACTOR.magnesium ?? 0) * magnesiumFraction)
      : 0;

    return {
      ...saltTargets,
      mgso4: (saltTargets.mgso4 ?? 0) + epsomTargetForSameGh,
      cacl2: 0,
    };
  })();
  if (calciumTarget > 0.05) {
    simpleSalts.push({ id: 'cacl2', label: guideRecipe ? guideSaltLabels.cacl2 : 'Calcium chloride', note: 'optional extra body' });
  }
  const guideOnlySalts = [
    { id: 'mgcl2', label: guideSaltLabels.mgcl2, note: 'magnesium & structure' },
    { id: 'khco3', label: guideSaltLabels.khco3, note: 'alternate buffer' },
  ];

  const getMassLabel = (id: string) => {
    const salt = SALTS.find(item => item.id === id);
    const target = effectiveSaltTargets[id] ?? 0;
    if (!salt || target <= 0 || liters <= 0) return '—';
    const saltIndex = SALTS.findIndex(item => item.id === id);
    const formIndex = saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    const mass = concentrateOn && concentrateLiters > 0
      ? computeSaltMg(target, concentrateLiters, form.molarMass, salt.anhydrousMass) * concentrateStrength
      : computeSaltMg(target, liters, form.molarMass, salt.anhydrousMass);
    return mass >= 1000 ? `${(mass / 1000).toFixed(2)} g` : `${mass.toFixed(2)} mg`;
  };
  const getUniversalDrops = (id: string) => {
    const target = effectiveSaltTargets[id] ?? 0;
    if (target <= 0 || liters <= 0) return 0;
    const salt = SALTS.find(item => item.id === id);
    if (!salt) return 0;
    const saltIndex = SALTS.findIndex(item => item.id === id);
    const formIndex = saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    const physicalSaltMg = computeSaltMg(target, liters, form.molarMass, salt.anhydrousMass);
    return Math.max(1, Math.round(physicalSaltMg / UNIVERSAL_STOCK_MG_PER_DROP));
  };
  const universalStockMassLabel = () => {
    const mass = Math.max(0, num(pantryBottleMl)) * UNIVERSAL_STOCK_MG_PER_ML / 1000;
    return mass >= 1000 ? `${(mass / 1000).toFixed(2)} kg` : `${mass.toFixed(1)} g`;
  };
  const universalStockMassPerMlLabel = (saltLabel: string) =>
    `1 mL = ${UNIVERSAL_STOCK_MG_PER_ML.toFixed(0)} mg ${saltLabel}`;
  const activeSimpleSalts = simpleSalts.filter(salt => (effectiveSaltTargets[salt.id] ?? 0) > 0);
  const activeGuideOnlySalts = guideRecipe
    ? guideOnlySalts.filter(salt => (effectiveSaltTargets[salt.id] ?? 0) > 0)
    : [];
  const pantrySalts = [
    { id: 'mgso4', label: 'Epsom salt', note: 'brightness & fruit' },
    { id: 'nahco3', label: guideRecipe ? guideSaltLabels.nahco3 : 'Baking soda', note: 'buffer & sweetness' },
    { id: 'nacl', label: guideRecipe ? guideSaltLabels.nacl : 'Table salt', note: 'roundness & balance' },
    { id: 'kcl', label: 'Potassium chloride', note: 'potassium & structure' },
    { id: 'cacl2', label: guideRecipe ? guideSaltLabels.cacl2 : 'Calcium chloride', note: 'body & structure' },
  ];
  const recipeSalts = [...activeSimpleSalts, ...activeGuideOnlySalts]
    .filter(salt => calciumAvailable || salt.id !== 'cacl2');
  const visiblePantrySalts = guideRecipe
    ? [...pantrySalts, ...guideOnlySalts]
      .filter(salt => (effectiveSaltTargets[salt.id] ?? 0) > 0)
    : pantrySalts;
  const completedRecipeSaltCount = recipeSalts.filter(salt => completedSteps[salt.id]).length;
  const waterReady = recipeSalts.length > 0
    && completedRecipeSaltCount === recipeSalts.length
    && (prepMethod !== 'dropper' || stocksReady);
  const triggerChecklistAttention = () => {
    setMakeWaterChecklistFlash(false);
    window.requestAnimationFrame(() => setMakeWaterChecklistFlash(true));
    window.setTimeout(() => setMakeWaterChecklistFlash(false), 1200);
  };
  const openMakeWaterChecklist = () => {
    setMakeWaterAttention(false);
    setCompletedSteps({});
    setMakeWaterOpen(true);
    setMakeWaterStage(prepMethod === 'dropper' && !stocksReady ? 'choice' : 'dose');
    triggerChecklistAttention();
  };
  const [makeWaterAttention, setMakeWaterAttention] = useState(false);
  const [makeWaterChecklistFlash, setMakeWaterChecklistFlash] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_CALIBRATION_INPUTS_STORAGE_KEY, JSON.stringify({
        calibrationDropsInput,
        calibrationWeightInput,
      }));
    } catch {
      // Guide calibration remains usable when local storage is unavailable.
    }
  }, [calibrationDropsInput, calibrationWeightInput]);

  useEffect(() => {
    if (hasGuideCalibration && measuredDropsPerMl > 0) {
      onCalibrate(measuredDropsPerMl);
    }
  }, [hasGuideCalibration, measuredDropsPerMl, onCalibrate]);

  useEffect(() => {
    if (recipeHandoffToken === 0) return;
    const recipeCard = document.getElementById('brewer-mineral-recipe');
    if (!recipeCard) return;
    recipeCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setMakeWaterAttention(true);
  }, [recipeHandoffToken]);

  return (
    <div className="border-b border-slate-700/40 bg-emerald-500/5 px-4 py-4 sm:px-6">
       <BrewerPrepMethodSelector
         value={prepMethod}
         onChange={method => {
           onPrepMethodChange(method);
           if (method === 'dry' && makeWaterOpen) setMakeWaterStage('dose');
           if (method === 'dropper' && makeWaterOpen && !stocksReady) setMakeWaterStage('choice');
         }}
       />
      <div id="brewer-mineral-recipe" className="mt-3 scroll-mt-6 rounded-2xl border border-emerald-300/35 bg-gradient-to-br from-emerald-500/15 via-slate-900/25 to-violet-500/10 p-4 shadow-[0_0_30px_-10px_rgba(52,211,153,0.55)] ring-1 ring-emerald-300/10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
              <FlaskConical className="h-4 w-4 text-emerald-300" />
              Your mineral recipe
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {formatVolumeValue(liters || 1, volumeUnit)} {volumeUnitShortLabel(volumeUnit)} batch · RO / distilled 0 TDS · {prepMethod === 'dropper' ? 'Concentrate drops' : 'Weighed salts'}
            </p>
          </div>
           <div className="flex items-center gap-2 text-xs text-slate-300" data-guide-export-volume>
            <span className="sr-only">Batch volume</span>
            <VolumeInput
              liters={liters}
              unit={volumeUnit}
              onChangeLiters={onVolumeChange}
              placeholder="1"
              ariaLabel={`Final batch volume in ${volumeUnitLabel(volumeUnit)}`}
               className="w-20 rounded-lg border border-slate-600/60 bg-slate-900/60 px-2.5 py-1.5 text-center text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <VolumeUnitToggle
              unit={volumeUnit}
              onToggle={onToggleVolumeUnit}
            />
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {recipeSalts.map(salt => (
            <div key={`cockpit-${salt.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/25 px-3 py-2.5">
              <span className="text-xs font-medium text-slate-200">
                {prepMethod === 'dropper' ? `${salt.label} stock` : salt.label}
              </span>
              <span className={`shrink-0 font-mono text-sm font-semibold ${prepMethod === 'dropper' ? 'text-violet-200' : 'text-emerald-200'}`}>
                {prepMethod === 'dropper'
                  ? `${getUniversalDrops(salt.id)} drops`
                  : <MilligramTooltipText text={getMassLabel(salt.id)} />}
              </span>
            </div>
          ))}
        </div>
        {!calciumAvailable && calciumTarget > 0.05 && (
          <p className="mt-2 text-[10px] text-amber-200/75">
            Calcium chloride skipped — Epsom is increased to preserve GH, with a more magnesium-forward balance.
          </p>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={openMakeWaterChecklist}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-400/20 px-4 py-3 text-sm font-semibold text-emerald-50 transition hover:bg-emerald-400/30 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.99] ${
              makeWaterAttention
                ? 'brewer-make-water-attention ring-4 ring-emerald-200/80 shadow-[0_0_32px_rgba(110,231,183,0.75)]'
                : ''
            }`}
          >
            <Droplet className="h-4 w-4" />
            Make this water
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-500">
          Make this water opens a quick dosing checklist. Start with RO / distilled 0 TDS water.
        </p>
      </div>
      {makeWaterOpen && (
        <div className={`mt-3 rounded-xl border border-emerald-400/25 bg-slate-950/25 p-3 ${
          makeWaterChecklistFlash ? 'brewer-make-water-checklist-flash' : ''
        }`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                {waterReady
                  ? 'Water ready — let’s brew'
                  : makeWaterStage === 'choice'
                    ? 'One quick question'
                    : makeWaterStage === 'prep'
                      ? 'Build your pantry once'
                      : prepMethod === 'dry'
                        ? 'Add your salts'
                        : 'Add your drops'}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {waterReady
                  ? 'Everything is in. Your water is ready for brewing.'
                  : makeWaterStage === 'choice'
                    ? 'These reusable bottles work for every recipe you make here.'
                    : makeWaterStage === 'prep'
                      ? 'Use the same simple recipe for each bottle, then come back to dose your water.'
                      : prepMethod === 'dry'
                        ? 'Check off each salt as you add it to your measured water.'
                        : 'Check off each stock as you add it to your measured water.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMakeWaterOpen(false)}
              className="rounded-lg px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
            >
              Hide
            </button>
          </div>
          {makeWaterStage === 'choice' && prepMethod === 'dropper' && !stocksReady && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setStocksReady(true);
                  setMakeWaterStage('dose');
                }}
                className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-3 text-left transition hover:bg-emerald-500/20"
              >
                <div className="text-xs font-semibold text-emerald-100">I already have them</div>
                <div className="mt-1 text-[10px] text-slate-400">Go straight to this recipe.</div>
              </button>
              <button
                type="button"
                onClick={() => setMakeWaterStage('prep')}
                className="rounded-xl border border-violet-400/30 bg-violet-500/10 px-3 py-3 text-left transition hover:bg-violet-500/20"
              >
                <div className="text-xs font-semibold text-violet-100">Help me make them</div>
                <div className="mt-1 text-[10px] text-slate-400">One 5-minute pantry setup.</div>
              </button>
            </div>
          )}
          {makeWaterStage === 'prep' && prepMethod === 'dropper' && (
            <div className="mt-3 rounded-xl border border-violet-400/20 bg-violet-500/10 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/50 bg-slate-950/20 px-3 py-2">
                <span className="text-[11px] text-slate-300">Your bottle size</span>
                <div className="flex gap-1 rounded-lg border border-slate-700/60 bg-slate-900/50 p-1">
                  {['60', '100'].map(size => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPantryBottleMl(size)}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                        pantryBottleMl === size
                          ? 'bg-violet-400/25 text-violet-100'
                          : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {size} mL
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPantryBottleMl(pantryCustomMl || '150')}
                    className={`rounded-md px-2.5 py-1 text-[10px] font-semibold transition ${
                      !['60', '100'].includes(pantryBottleMl)
                        ? 'bg-violet-400/25 text-violet-100'
                        : 'text-slate-500 hover:text-slate-200'
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>
              {!['60', '100'].includes(pantryBottleMl) && (
                <label className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-violet-400/20 bg-slate-950/20 px-3 py-2">
                  <span className="text-[11px] text-slate-400">Capacity</span>
                  <div className="flex items-center gap-2">
                    <StableNumberInput
                      inputMode="numeric"
                      min="1"
                      max="5000"
                      step="1"
                      value={pantryBottleMl}
                      onChange={event => {
                        setPantryCustomMl(event.target.value);
                        setPantryBottleMl(event.target.value);
                      }}
                      placeholder="150"
                      aria-label="Custom bottle capacity in milliliters"
                      className="w-24 rounded-md border border-violet-400/30 bg-slate-900/70 px-2 py-1 text-right text-xs text-slate-100 placeholder-slate-600 focus:border-violet-300 focus:outline-none focus:ring-1 focus:ring-violet-400/50"
                    />
                    <span className="text-[11px] text-slate-500">mL</span>
                  </div>
                </label>
              )}
              <div className="grid gap-1.5 sm:grid-cols-2">
                {visiblePantrySalts
                  .filter(salt => calciumAvailable || salt.id !== 'cacl2')
                  .map(salt => (
                  <div key={`prep-${salt.id}`} className="flex items-center justify-between gap-3 rounded-lg bg-slate-950/25 px-3 py-2">
                    <div className="min-w-0">
                      <span className="block text-xs text-slate-200">{salt.label}</span>
                      <span className="mt-0.5 block text-[10px] text-slate-500">
                        {universalStockMassPerMlLabel(salt.label)}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-violet-200">{universalStockMassLabel()}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Put <strong className="text-slate-200">{universalStockMassLabel()}</strong> of each listed salt into its own bottle, then fill each to <strong className="text-slate-200">{pantryBottleMl} mL</strong> with distilled or RO water. Cap and shake.
              </p>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                 Label each bottle with the salt, {pantryBottleMl} mL, 50 mg of that salt per mL, and the date. For consistent dosing, calibrate your dropper to about {dropsPerMl.toFixed(1)} drops per mL.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStocksReady(true);
                  setMakeWaterStage('dose');
                }}
                className="mt-3 w-full rounded-xl border border-violet-300/40 bg-violet-400/20 px-3 py-2.5 text-xs font-semibold text-violet-50 transition hover:bg-violet-400/30"
              >
                I’ve prepared my pantry
              </button>
            </div>
          )}
          {makeWaterStage === 'dose' && (stocksReady || prepMethod === 'dry') ? (
            <div className="mt-3 space-y-2">
              {recipeSalts.map(salt => {
                const isComplete = Boolean(completedSteps[salt.id]);
                return (
                  <button
                    key={`checklist-${salt.id}`}
                    type="button"
                    onClick={() => setCompletedSteps(prev => ({ ...prev, [salt.id]: !prev[salt.id] }))}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                      isComplete
                        ? 'border-emerald-400/30 bg-emerald-500/10'
                        : 'border-slate-700/60 bg-slate-900/35 hover:border-emerald-400/30 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isComplete
                          ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                          : 'border-slate-600 text-transparent'
                      }`}>
                        <Check className="h-3 w-3" />
                      </span>
                      <span className={`text-xs ${isComplete ? 'text-emerald-100 line-through' : 'text-slate-200'}`}>
                        Add {prepMethod === 'dropper' ? `${salt.label} stock` : salt.label}
                      </span>
                    </span>
                    <span className={`text-right font-mono text-xs font-semibold ${isComplete ? 'text-emerald-300' : 'text-violet-200'}`}>
                      {prepMethod === 'dropper' ? (
                        <>
                          <span className="block">{getUniversalDrops(salt.id)} drops</span>
                          <span className="block text-[10px] font-normal text-slate-500">
                            {universalStockMassPerMlLabel(salt.label)}
                          </span>
                        </>
                      ) : <MilligramTooltipText text={getMassLabel(salt.id)} />}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
          {waterReady && (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-100">
              <Sparkles className="h-4 w-4 text-emerald-300" />
               Everything is in for {formatVolumeValue(liters || 1, volumeUnit)} {volumeUnitShortLabel(volumeUnit)} — brew away.
            </div>
          )}
          {prepMethod === 'dropper' && (
            <div className="mt-3 rounded-xl border border-amber-300/25 bg-amber-400/[0.06] p-3">
              <div className="flex items-start gap-2.5">
                <Pipette className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-100/80">Dropper calibration</div>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                    Measure a known number of drops by weight, then apply the result to this Guide recipe.
                  </p>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="rounded-lg border border-amber-200/15 bg-slate-950/25 px-3 py-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Measured drops</span>
                  <StableNumberInput
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={calibrationDropsInput}
                    onChange={event => setCalibrationDropsInput(event.target.value)}
                    placeholder="e.g. 100"
                    className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                    aria-label="Guide measured number of drops"
                  />
                </label>
                <label className="rounded-lg border border-amber-200/15 bg-slate-950/25 px-3 py-2">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Measured weight (g)</span>
                  <StableNumberInput
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    value={calibrationWeightInput}
                    onChange={event => setCalibrationWeightInput(event.target.value)}
                    placeholder="e.g. 5"
                    className="mt-1 w-full bg-transparent text-lg font-semibold tabular-nums text-slate-100 outline-none"
                    aria-label="Guide measured drop weight in grams"
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/50 bg-slate-950/25 px-3 py-2">
                <div className="text-[10px] text-slate-400">
                  Current: <strong className="text-cyan-200">{activeDropsPerMl.toFixed(1)} drops/mL</strong>
                </div>
              </div>
              <div className="mt-2 text-[10px] text-slate-500">
                Weight per drop: {hasGuideCalibration ? `${(measuredCalibrationWeightG / measuredCalibrationDrops).toFixed(4)} g` : 'Not measured'} · {hasGuideCalibration ? 'New reading ready' : 'Enter both measurements'}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MineralAnalysisIonRow({
  id,
  value,
  isTargetPreview = false,
}: {
  id: IonId | 'lactate';
  value: number;
  isTargetPreview?: boolean;
}) {
  const isSupplementalLactate = id === 'lactate';
  const ion = isSupplementalLactate ? SUPPLEMENTAL_ION_MAP.lactate : ION_MAP[id];
  const style = isSupplementalLactate
    ? {
      '--ion-light-fg': '#0d6170',
      '--ion-border': 'rgba(13, 97, 112, 0.15)',
    } as CSSProperties
    : ionVisualStyle(id);
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[#0d6170]/15 py-2.5 last:border-b-0"
      style={{ ...style, borderBottomColor: 'var(--ion-border)' }}
    >
      <div className="min-w-0">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 font-mono text-[13px] font-bold tracking-tight text-[color:var(--ion-light-fg)]" title={ion.name}>{ion.formula}</span>
          <span className="truncate text-[11px] font-semibold tracking-tight text-[#173f49]">{ion.name}</span>
        </div>
        <div className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] text-[#47737a]/80">
          {isTargetPreview ? 'target concentration' : 'final concentration'}
        </div>
      </div>
      <div className="text-right">
        <div className="font-mono text-lg font-bold leading-none tabular-nums text-[color:var(--ion-light-fg)]">
          {value.toFixed(1)}
        </div>
        <div className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-[#47737a]">mg/L</div>
      </div>
    </div>
  );
}

function MineralAnalysisLabel({
  recipeName,
  ionReadings,
  additionalIonRows = [],
  tds,
  gh,
  kh,
  isTargetPreview = false,
}: {
  recipeName: string;
  ionReadings: Record<IonId, number>;
  additionalIonRows?: RecipeCardAdditionalIonRow[];
  tds: number;
  gh: number;
  kh: number;
  isTargetPreview?: boolean;
}) {
  const displayRecipeName = recipeName.trim() && recipeName !== 'Custom'
    ? recipeName
    : 'Mineral recipe';
  const otherModeledIonRows = additionalIonRows.filter(row => row.category === 'Other modeled ions');
  const supplementalIonRows = additionalIonRows.filter(row => row.category === 'Supplemental ions');
  const summary = [
    ['TDS', tds, 'ppm'],
    ['GH', gh, 'ppm'],
    ['KH', kh, 'ppm'],
  ] as const;
  const ghKhRatio = kh > 0 ? `${(gh / kh).toFixed(2)}:1` : '—';

  return (
    <aside
      className="relative overflow-hidden rounded-[1.35rem] border border-[#7cc3c5] bg-[#e9f3ee] text-[#173f49] shadow-[0_24px_70px_-35px_rgba(0,0,0,0.9)]"
      aria-label={isTargetPreview ? 'Target profile mineral preview' : 'Final mineral contribution'}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent 0, transparent 7px, rgba(13,97,112,0.12) 8px), repeating-linear-gradient(90deg, transparent 0, transparent 7px, rgba(13,97,112,0.08) 8px)',
        }}
      />
      <div className="relative p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#0d6170] pb-3">
          <div>
            <div className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#47737a]">
              {isTargetPreview ? 'Target profile' : 'Water profile'}
            </div>
            <h2 className="font-['Georgia'] text-lg font-bold tracking-tight text-[#173f49]">Mineral analysis</h2>
          </div>
          <div className="text-right">
            <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0d6170]">
              {isTargetPreview ? 'Target preview' : 'Current mix'}
            </div>
            <div className="mt-0.5 text-[9px] text-[#47737a]">
              {isTargetPreview ? 'selected profile targets' : 'final contribution'}
            </div>
          </div>
        </div>

        <div className="border-b border-[#0d6170]/35 py-3 text-center">
          <div className="mx-auto max-w-full truncate font-['Georgia'] text-2xl font-bold tracking-tight text-[#0d6170]" title={displayRecipeName}>
            {displayRecipeName}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2 text-[9px] text-[#47737a]">
            <span className="h-px w-6 bg-[#0d6170]/35" />
            <span>{isTargetPreview ? 'target profile · preview' : 'per litre of finished water'}</span>
            <span className="h-px w-6 bg-[#0d6170]/35" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-5 border-b border-[#0d6170]/35 py-3.5">
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">
              <span>Cations</span>
              <span className="h-px flex-1 bg-[#0d6170]/20" />
            </div>
            {RECIPE_CARD_CATION_ION_IDS.map(id => (
              <MineralAnalysisIonRow key={id} id={id} value={ionReadings[id] ?? 0} isTargetPreview={isTargetPreview} />
            ))}
          </div>
          <div>
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">
              <span>Anions</span>
              <span className="h-px flex-1 bg-[#0d6170]/20" />
            </div>
            {RECIPE_CARD_ANION_ION_IDS.map(id => (
              <MineralAnalysisIonRow key={id} id={id} value={ionReadings[id] ?? 0} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        </div>

        {otherModeledIonRows.length > 0 && (
          <div className="border-b border-[#0d6170]/35 py-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">Other modeled ions</div>
            {otherModeledIonRows.map(row => (
              <MineralAnalysisIonRow key={row.id} id={row.id} value={row.value} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        )}

        {supplementalIonRows.length > 0 && (
          <div className="border-b border-[#0d6170]/35 py-3">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#47737a]">Supplemental ions</div>
            {supplementalIonRows.map(row => (
              <MineralAnalysisIonRow key={row.id} id={row.id} value={row.value} isTargetPreview={isTargetPreview} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 border-b border-[#0d6170]/35 py-3 text-center">
          {summary.map(([label, value, unit]) => (
            <div
              key={label}
              className="rounded-lg border border-[#0d6170]/20 bg-white/40 px-2 py-2"
            >
              <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#47737a]">
                {label === 'TDS' ? (isTargetPreview ? 'Target TDS' : 'Approx. TDS') : label}
              </div>
              <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0d6170]">{value.toFixed(0)}</div>
              <div className="text-[8px] uppercase tracking-wider text-[#47737a]">{unit}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 text-[9px] text-[#47737a]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold uppercase tracking-[0.12em]">
              Estimated {isTargetPreview ? 'target' : 'final'} TDS: <span className="font-mono text-sm tabular-nums text-[#0d6170]">{tds.toFixed(0)}</span> ppm
            </span>
            <span className="font-semibold uppercase tracking-[0.12em]">
              GH:KH ratio: <span className="font-mono text-sm tabular-nums text-[#0d6170]">{ghKhRatio}</span>
            </span>
          </div>
          <span className="font-mono font-bold uppercase tracking-[0.12em]">mg/L = ppm</span>
        </div>
      </div>
    </aside>
  );
}

function ConcentrateRecipeStepsModal({
  recipeHandoff,
  plan,
  volumeUnit,
  dropsPerMl,
  dropperStyle,
  dropperReferenceDropsPerMl,
  onClose,
}: {
  recipeHandoff: ConcentrateRecipeHandoff | null;
  plan: ConcentratePlanSnapshot | null;
  volumeUnit: VolumeUnit;
  dropsPerMl: number;
  dropperStyle: LotusDropperStyle;
  dropperReferenceDropsPerMl: number;
  onClose: () => void;
}) {
  const exportCardRef = useRef<HTMLDivElement>(null);
  const [isSavingJpg, setIsSavingJpg] = useState(false);
  const [saveJpgStatus, setSaveJpgStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const activeSaltRows = recipeHandoff
    ? Object.entries(recipeHandoff.salts)
        .map(([saltId, entry]) => {
          const salt = SALTS.find(item => item.id === saltId);
          if (!salt || num(entry.target) <= 0) return null;
          const form = salt.hydrationForms[entry.formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
          return {
            salt,
            form,
            target: num(entry.target),
          };
        })
        .filter((row): row is {
          salt: typeof SALTS[number];
          form: typeof SALTS[number]['hydrationForms'][number];
          target: number;
        } => row !== null)
    : [];
  const planGroups = plan?.groups ?? [];
  const isAllInOnePlan = plan?.strategy === 'all-in-one';
  const safeDropsPerMl = plan?.activeDropsPerMl && plan.activeDropsPerMl > 0
    ? plan.activeDropsPerMl
    : Number.isFinite(dropsPerMl) && dropsPerMl > 0
      ? dropsPerMl
      : 20;
  const finalWaterLiters = plan?.finalLiters && plan.finalLiters > 0
    ? plan.finalLiters
    : recipeHandoff?.finalLiters ?? 0;
  const dropperStyleLabel = dropperStyle === 'round' ? 'Round' : 'Straight';
  const saltMixGroup = (salt: typeof SALTS[number]) =>
    salt.formula.includes('SO₄') ? 0
      : salt.formula.includes('Cl') ? 1
        : salt.formula.includes('HCO₃') || salt.formula.includes('CO₃') ? 3
          : 2;
  const orderedActiveSaltRows = [...activeSaltRows].sort((a, b) =>
    saltMixGroup(a.salt) - saltMixGroup(b.salt)
    || a.salt.name.localeCompare(b.salt.name),
  );
  const activeSaltRowsById = new Map(activeSaltRows.map(row => [row.salt.id, row]));
  const stockGroupSaltRows = (group: ConcentratePlanSnapshot['groups'][number]) =>
    group.saltIds
      .map(saltId => activeSaltRowsById.get(saltId))
      .filter((row): row is NonNullable<typeof row> => row !== undefined)
      .sort((a, b) => saltMixGroup(a.salt) - saltMixGroup(b.salt) || a.salt.name.localeCompare(b.salt.name));
  const stockGroupDetails = (group: ConcentratePlanSnapshot['groups'][number]) => {
    const rows = stockGroupSaltRows(group);
    const saltMasses = rows.map(row => ({
      ...row,
       massMg: computeRecipeStockSaltMassMg(
         row.target,
         group.strength,
         row.form.molarMass,
         row.salt.anhydrousMass,
       ),
    }));
    const totalSaltMassG = saltMasses.reduce((total, row) => total + row.massMg, 0) / 1000;
    return {
      rows: saltMasses,
      totalSaltMassG,
       finalVolumeMl: group.volumeMl,
    };
  };
  const doseForGroup = (group: ConcentratePlanSnapshot['groups'][number], liters: number) => {
    const milliliters = group.strength > 0 ? group.volumeMl / group.strength * liters : 0;
    return {
      milliliters,
      drops: milliliters * safeDropsPerMl,
    };
  };
  const formatStockSaltMass = (massMg: number) =>
    massMg >= 1000 ? `${(massMg / 1000).toFixed(3)} g` : `${massMg.toFixed(1)} mg`;
  const doseRows = [
    { label: 'Current final water', liters: finalWaterLiters },
    { label: '1 L reference', liters: 1 },
    { label: '1 US gallon', liters: 3.78541 },
  ]
    .filter(row => row.liters > 0)
    .map(row => ({ ...row, groups: planGroups.map(group => ({ group, dose: doseForGroup(group, row.liters) })) }));
  const handleSaveJpg = async () => {
    const source = exportCardRef.current;
    if (!source || isSavingJpg) return;
    setIsSavingJpg(true);
    setSaveJpgStatus('idle');
    let imageUrl: string | null = null;
    const downloadUrl = (url: string, filename: string) => {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    try {
      const sourceContent = source.querySelector<HTMLElement>('[data-concentrate-export-content]');
      const sourceHeader = source.firstElementChild as HTMLElement | null;
      const width = Math.ceil(source.getBoundingClientRect().width);
      const height = Math.ceil(
        (sourceHeader?.getBoundingClientRect().height ?? 0)
        + (sourceContent?.scrollHeight ?? 0)
        + 2,
      );
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(source, {
        backgroundColor: '#0f172a',
        width,
        height,
        scale: 2,
        useCORS: true,
        logging: false,
        windowWidth: window.innerWidth,
        windowHeight: Math.max(window.innerHeight, height),
        onclone: clonedDocument => {
          const clonedCard = clonedDocument.querySelector<HTMLElement>('[data-concentrate-export-card]');
          if (clonedCard) {
            clonedCard.style.maxHeight = 'none';
            clonedCard.style.height = `${height}px`;
            clonedCard.style.overflow = 'hidden';
          }
          clonedDocument
            .querySelectorAll<HTMLElement>('[data-concentrate-export-content]')
            .forEach(element => {
              element.style.height = 'auto';
              element.style.maxHeight = 'none';
              element.style.overflow = 'visible';
              element.style.flex = 'none';
              element.scrollTop = 0;
              element.scrollLeft = 0;
            });
          clonedDocument
            .querySelectorAll<HTMLElement>('[data-html2canvas-ignore]')
            .forEach(element => element.remove());
        },
      });
      const jpg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
      if (!jpg) throw new Error('Concentrate guide JPEG could not be exported.');
      const recipeSlug = (recipeHandoff?.name || 'concentrate-recipe-steps')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'concentrate-recipe-steps';
      imageUrl = URL.createObjectURL(jpg);
      downloadUrl(imageUrl, `${recipeSlug}-steps.jpg`);
      const downloadedImageUrl = imageUrl;
      imageUrl = null;
      window.setTimeout(() => URL.revokeObjectURL(downloadedImageUrl), 1000);
      setSaveJpgStatus('saved');
      window.setTimeout(() => setSaveJpgStatus('idle'), 2200);
    } catch {
      setSaveJpgStatus('error');
    } finally {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      setIsSavingJpg(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-slate-900 shadow-2xl shadow-fuchsia-950/40"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="concentrate-recipe-steps-title"
        ref={exportCardRef}
        data-concentrate-export-card
      >
        <div className="flex items-start justify-between gap-3 border-b border-fuchsia-400/20 bg-gradient-to-r from-fuchsia-500/15 via-slate-900/60 to-violet-500/10 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-fuchsia-300/30 bg-fuchsia-400/10 text-fuchsia-200">
              <BottleWine className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="concentrate-recipe-steps-title" className="mt-1 text-base font-semibold text-white">
                {recipeHandoff ? recipeHandoff.name : 'Concentrate steps'}
              </h2>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2" data-html2canvas-ignore="true">
            <button
              type="button"
              onClick={handleSaveJpg}
              disabled={isSavingJpg}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                saveJpgStatus === 'error'
                  ? 'border-rose-300/35 bg-rose-400/10 text-rose-200'
                  : saveJpgStatus === 'saved'
                  ? 'border-emerald-300/35 bg-emerald-400/10 text-emerald-200'
                  : 'border-fuchsia-300/30 bg-fuchsia-400/10 text-fuchsia-100 hover:border-fuchsia-200/60 hover:bg-fuchsia-400/20'
              } disabled:cursor-wait disabled:opacity-70`}
              aria-label="Save concentrate recipe steps as JPG"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              {isSavingJpg ? 'Saving…' : saveJpgStatus === 'saved' ? 'Saved JPG' : saveJpgStatus === 'error' ? 'Try again' : 'Save JPG'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
              aria-label="Close concentrate recipe steps"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-4 sm:p-5" data-concentrate-export-content>
          {recipeHandoff && plan ? (
            <>
              <section className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-3.5">
                <div className="text-xs font-semibold text-slate-100">Plan</div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-violet-300/20 bg-violet-400/[0.08] px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-violet-200/70">Plan</div>
                    <div className="mt-1 text-sm font-semibold text-violet-100">{plan.strategyLabel}</div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {planGroups.length} prepared {planGroups.length === 1 ? 'bottle' : 'bottles'} · selected hydration forms retained
                    </div>
                  </div>
                  <div className="rounded-lg border border-fuchsia-300/20 bg-fuchsia-400/[0.08] px-3 py-2.5">
                    <div className="text-[9px] font-semibold uppercase tracking-wider text-fuchsia-200/70">
                      {isAllInOnePlan ? 'Concentrate strength' : 'Bottle strengths'}
                    </div>
                    <div className="mt-1 space-y-0.5 text-sm font-semibold tabular-nums text-fuchsia-100">
                      {planGroups.map(group => (
                        <div key={group.id}>
                          {group.name.replace(/ Concentrate$/, '')} ×{recipeConcentrateNumber(group.strength, 2)}
                        </div>
                      ))}
                    </div>
                    {isAllInOnePlan && plan.maxSafeStrength != null && (
                      <div className={`mt-1 text-[10px] tabular-nums ${plan.strength > plan.maxSafeStrength ? 'text-rose-300' : 'text-emerald-300/80'}`}>
                        {isAllInOnePlan ? 'Recommended' : 'Max'} ×{recipeConcentrateNumber(plan.maxSafeStrength, 2)} · whole-drop rule included
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-2 rounded-lg border border-sky-300/20 bg-sky-400/[0.06] px-3 py-2.5">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-sky-200/70">Bottle volumes</div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {planGroups.map(group => (
                      <div key={group.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-slate-900/50 px-3 py-2">
                        <div className="min-w-0">
                          <div className="whitespace-nowrap text-[11px] font-semibold leading-tight text-slate-200">{group.name}</div>
                          <div className="mt-0.5 text-[9px] text-slate-500">
                            stock strength ×{recipeConcentrateNumber(group.strength, 2)}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm font-semibold tabular-nums text-sky-100">{group.volumeMl.toFixed(0)} mL</div>
                          <div className="text-[9px] text-sky-200/65">per bottle</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                </section>

              <section className="rounded-xl border border-slate-700/60 bg-slate-950/25 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">Prepare each bottle</div>
                    <div className="mt-1 text-[10px] leading-relaxed text-slate-400">
                      Weigh the hydrated salt amounts below, dissolve them completely, and bring each stock to its stated final volume. Keep bottles separate whenever the selected plan calls for it.
                    </div>
                  </div>
                  <div className="shrink-0 rounded-md border border-fuchsia-300/20 bg-fuchsia-400/[0.08] px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-fuchsia-200/75">
                    {orderedActiveSaltRows.length} salts
                  </div>
                </div>
                <div className="mt-3 space-y-3">
                  {planGroups.map(group => {
                    const details = stockGroupDetails(group);
                    return (
                      <article key={group.id} className="rounded-xl border border-white/[0.08] bg-slate-900/35 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-semibold text-fuchsia-100">{group.name}</div>
                            <div className="mt-0.5 text-[10px] text-slate-400">
                              Make {group.volumeMl.toFixed(0)} mL at ×{recipeConcentrateNumber(group.strength, 2)}.
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-right">
                            <div className="rounded-md border border-fuchsia-300/20 bg-fuchsia-400/[0.08] px-2 py-1">
                              <div className="text-[8px] font-semibold uppercase tracking-wider text-fuchsia-200/70">Salt to weigh</div>
                              <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-fuchsia-100">
                                <MilligramTooltipText
                                  text={details.totalSaltMassG >= 1
                                    ? `${details.totalSaltMassG.toFixed(2)} g`
                                    : `${(details.totalSaltMassG * 1000).toFixed(1)} mg`}
                                />
                              </div>
                            </div>
                            <div className="rounded-md border border-sky-300/20 bg-sky-400/[0.08] px-2 py-1">
                              <div className="text-[8px] font-semibold uppercase tracking-wider text-sky-200/70">Fill to volume</div>
                              <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-sky-100">{details.finalVolumeMl.toFixed(1)} mL</div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 space-y-2">
                          {details.rows.map((row, index) => {
                            const isCarbonate = saltMixGroup(row.salt) === 3;
                            return (
                              <div key={row.salt.id} className={`rounded-lg border px-3 py-2.5 ${
                               isCarbonate
                                 ? 'border-amber-300/35 bg-amber-500/[0.08]'
                                 : 'border-white/[0.08] bg-slate-900/50'
                               }`} style={concentrateRecipeSaltVisualStyle(row.salt)}>
                                <div className="flex items-start justify-between gap-3">
                                 <div className="flex min-w-0 items-start gap-2.5">
                                   <span className={`relative top-[7px] flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                     isCarbonate
                                       ? 'bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/25'
                                       : 'bg-violet-400/15 text-violet-100 ring-1 ring-violet-300/20'
                                   }`}>
                                     {index + 1}
                                   </span>
                                     <div className="relative -top-[16px] min-w-0">
                                       <div className="font-semibold text-[color:var(--salt-primary)] mb-[1px] text-[12px] mt-[10px]" style={{ '--salt-primary': getSaltColorTokens(row.salt).primary } as CSSProperties}>{row.salt.name}</div>
                                       <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] leading-tight text-slate-500">
                                        <span>{row.form.label} ·</span>
                                        <SaltIonBadges salt={row.salt} />
                                      </div>
                                     {isCarbonate && (
                                       <div className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
                                         Add last — reduce precipitation risk
                                       </div>
                                     )}
                                   </div>
                                 </div>
                                 <div className="shrink-0 rounded-md border border-fuchsia-300/25 bg-fuchsia-400/10 px-2 py-1 text-right">
                                   <div className="text-[9px] font-semibold uppercase tracking-wider text-fuchsia-200/70">Weigh</div>
                                   <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-fuchsia-100">{formatStockSaltMass(row.massMg)}</div>
                                 </div>
                               </div>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <section className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-3.5">
              <div className="text-xs font-semibold text-amber-100">
                {recipeHandoff ? 'Loading…' : 'No recipe'}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-violet-400/25 bg-violet-500/[0.07] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-100">
              <Droplet className="h-4 w-4 text-violet-300" aria-hidden="true" />
              Dose
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-300/20 bg-violet-400/[0.08] px-3 py-2">
              <div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-violet-200/70">Dropper style</div>
                <div className="mt-1 text-sm font-semibold text-violet-100">{dropperStyleLabel}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-violet-200/70">Reference</div>
                <div className="mt-1 text-sm font-semibold tabular-nums text-violet-100">{dropperReferenceDropsPerMl.toFixed(1)} drops/mL</div>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-slate-500">
              Dose drops below use the current calibrated setting of {safeDropsPerMl.toFixed(1)} drops/mL.
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {doseRows.map(row => (
                <article key={row.label} className="rounded-xl border border-violet-300/20 bg-slate-950/30 px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-100">{row.label}</div>
                    <div className="text-[9px] tabular-nums text-slate-500">
                      {formatVolumeValue(row.liters, volumeUnit)} {volumeUnitShortLabel(volumeUnit)}
                    </div>
                  </div>
                  {recipeHandoff && plan && planGroups.length > 0 ? (
                    <div className="mt-3 space-y-2">
                      {row.groups.map(({ group, dose }) => (
                        <div key={group.id} className="flex items-center justify-between gap-3 rounded-lg border border-violet-300/15 bg-violet-400/10 px-2.5 py-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-semibold text-violet-100">{group.name}</div>
                            <div className="mt-0.5 text-[9px] text-slate-400">
                              Dose this bottle · ×{recipeConcentrateNumber(group.strength, 2)}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-sm font-semibold tabular-nums text-violet-100">{dose.milliliters.toFixed(2)} mL</div>
                            <div className="text-[10px] font-semibold tabular-nums text-fuchsia-200">
                              {dose.drops < 1 ? '<1' : Math.round(dose.drops)} drops
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-lg border border-slate-700/60 bg-slate-900/50 px-3 py-3 text-[11px] text-slate-500">
                      No recipe.
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function BrewerRecipeStepsModal({
  recipeName,
  saltTargets,
  recipeRows,
  liters,
  volumeUnit,
  concentrateOn,
  allInOneConcentrate,
  concentrateLiters,
  concentrateStrength,
  baseWaters,
  additionWaters,
  baseWaterScale,
  batchMl,
  suggestedSaltTargets,
  watermancerSilicaDrops,
  nerdLevel,
  tdsTarget,
  dropsPerMl,
  dosingMethod,
  profile,
  onClose,
}: {
  recipeName: string;
  saltTargets: Record<string, number>;
  recipeRows: SaltRow[];
  liters: number;
  volumeUnit: VolumeUnit;
  concentrateOn: boolean;
  allInOneConcentrate: boolean;
  concentrateLiters: number;
  concentrateStrength: number;
  baseWaters: MineralWaterEntry[];
  additionWaters: MineralWaterEntry[];
  baseWaterScale: number;
  batchMl: number;
  suggestedSaltTargets: Record<string, number>;
  watermancerSilicaDrops: number;
  nerdLevel: NerdLevel;
  tdsTarget: number;
  dropsPerMl: number;
  dosingMethod: 'dry' | 'dropper';
  profile: NonNullable<ReturnType<typeof createRecipeShareCardModel>['profile']>;
  onClose: () => void;
}) {
  const configuredBaseWaters = baseWaters
    .map(water => ({
      ...water,
      volume: num(water.volumeMl) * baseWaterScale,
    }))
    .filter(water => water.volume > 0);
  const configuredAdditionWaters = additionWaters
    .map(water => ({
      ...water,
      volume: num(water.volumeMl) * baseWaterScale,
    }))
    .filter(water => water.volume > 0);
  const simpleSaltNames: Record<string, string> = {
    mgso4: 'Epsom salt',
    mgcl2: 'Magnesium chloride',
    mgcit: 'Magnesium citrate',
    cacl2: 'Calcium chloride',
    cacit: 'Calcium citrate',
    nahco3: 'Baking soda',
    khco3: 'Potassium bicarbonate',
    kcl: 'Potassium chloride',
    nacl: 'Table salt',
  };
  const amount = (salt: typeof SALTS[number], targets = saltTargets) => {
    const target = targets[salt.id] ?? 0;
    if (target <= 0) return 'None needed';
    const saltIndex = SALTS.findIndex(item => item.id === salt.id);
    const formIndex = saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    const volume = concentrateOn && concentrateLiters > 0 ? concentrateLiters : liters;
    const mass = computeSaltMg(target, volume || 1, form.molarMass, salt.anhydrousMass)
      * (concentrateOn ? concentrateStrength : 1);
    const displayMass = nerdLevel === 'watermancer'
      ? Number(formatWatermancerSaltDoseMg(mass))
      : mass;
    return displayMass >= 1000 ? `${(displayMass / 1000).toFixed(2)} g` : `${displayMass.toFixed(0)} mg`;
  };
  const amountLabel = (salt: typeof SALTS[number], targets = saltTargets) => {
    const target = targets[salt.id] ?? 0;
    if (target <= 0) return 'None needed';
    if (dosingMethod === 'dry') return amount(salt, targets);
    const saltIndex = SALTS.findIndex(item => item.id === salt.id);
    const formIndex = saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    const physicalSaltMg = computeSaltMg(target, liters || 1, form.molarMass, salt.anhydrousMass);
    const universalStockMgPerDrop = 50 / dropsPerMl;
    const drops = Math.max(1, Math.round(physicalSaltMg / universalStockMgPerDrop));
    return `${drops} drops`;
  };
  const volumeLabel = concentrateOn
    ? `${formatVolumeValue(concentrateLiters || 0, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)} stock`
    : `${formatVolumeValue(liters || 1, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)} water`;
  const formatWaterVolume = (volumeMl: number) =>
    volumeMl >= 1000 ? `${(volumeMl / 1000).toFixed(2)} L` : `${volumeMl.toFixed(0)} mL`;
  const concentrateWaterVolume = concentrateLiters > 0
    ? formatWaterVolume(concentrateLiters * 1000)
    : 'the selected amount of water';
  const remainingWaterMl = Math.max(
    batchMl
      - configuredBaseWaters.reduce((sum, water) => sum + water.volume, 0)
      - configuredAdditionWaters.reduce((sum, water) => sum + water.volume, 0),
    0,
  );
  // Prefer the active recipe dose so the preparation card reflects what the
  // user actually selected. Fall back to the suggested dose for salts supplied
  // by the current water or matching route.
  const stepSaltTargets = mergeRecipeStepTargets(saltTargets, suggestedSaltTargets);
  const recipeCardLactatePpm = computeSupplementalIonTotals(stepSaltTargets).lactate;
  const stepSalts = SALTS.filter(salt => (stepSaltTargets[salt.id] ?? 0) > 0);
  const dosedStepSaltCount = stepSalts.filter(salt => (stepSaltTargets[salt.id] ?? 0) > 0).length;
  const silicaDrops = nerdLevel === 'watermancer'
    ? Math.max(0, Math.floor(watermancerSilicaDrops))
    : 0;
  const silicaDoseMg = watermancerSilicaDoseMg(silicaDrops);
  const silicaConcentrationPpm = calculateWatermancerSilicaPpm(silicaDrops, liters);
  // Keep recipe cards in the same canonical order as the main salt table.
  const orderedRecipeSalts = stepSalts;
  const finalProfileWaterIons = computeWatermancerBottledIons(
    [...configuredBaseWaters, ...configuredAdditionWaters].map(water => ({
      ...water,
      volumeMl: String(water.volume),
    })),
    batchMl,
  );
  const finalProfileIons = computeIonTotals(stepSaltTargets, finalProfileWaterIons, 1);
  const finalProfileTds = computeModeledTds(stepSaltTargets, finalProfileWaterIons, 1);
  const finalProfileGh = computeGH(finalProfileIons);
  const finalProfileKh = computeKH(finalProfileIons);
  const targetProfileIons = completeIonTotals(
    Object.fromEntries(profile.targets.map(target => [target.id, target.value])) as Partial<Record<IonId, number>>,
  );
  const finalProfileMetrics = {
    tds: finalProfileTds,
    gh: finalProfileGh,
    kh: finalProfileKh,
  };
  const recipeCardAnalysis = nerdLevel === 'watermancer'
    ? resolveWatermancerRecipeAnalysis(finalProfileIons, targetProfileIons, finalProfileMetrics)
    : {
      source: 'final-mixture' as const,
      ions: finalProfileIons,
      metrics: finalProfileMetrics,
    };
  const recipeCardAdditionalIonRows = buildRecipeCardAdditionalIonRows(
    recipeCardAnalysis.ions,
    recipeCardLactatePpm,
  );
  const saltGroup = (salt: typeof SALTS[number]) =>
    salt.formula.includes('SO₄') ? 'Sulfate'
      : salt.formula.includes('Cl') ? 'Chloride'
        : salt.formula.includes('HCO₃') || salt.formula.includes('CO₃') ? 'Bicarbonate / carbonate'
          : 'Other mineral';
  const useMixingVessel = !concentrateOn && batchMl > 1000 && dosedStepSaltCount > 0;
  const mixingVesselMl = useMixingVessel ? Math.min(500, batchMl) : batchMl;
  const concentrateDoseMlPerLiter = concentrateOn && concentrateStrength > 0
    ? concentrateLiters * 1000 / concentrateStrength
    : 0;
  const concentrateDoseMlPerGallon = concentrateDoseMlPerLiter * US_GALLON_IN_LITERS;
  const concentrateDropsPerLiter = concentrateDoseMlPerLiter > 0 && dropsPerMl > 0
    ? Math.max(1, Math.round(concentrateDoseMlPerLiter * dropsPerMl))
    : 0;
  const concentrateDropsPerGallon = concentrateDropsPerLiter > 0
    ? Math.max(1, Math.round(concentrateDoseMlPerGallon * dropsPerMl))
    : 0;
  const shareCardModel = createRecipeShareCardModel({
    recipeName: recipeName !== 'Custom' ? recipeName : 'Mineral recipe',
    batchLabel: `${formatVolumeValue(liters || 1, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)} batch · ${concentrateOn ? 'Concentrate dosing' : 'Weighed salts'}`,
    waterSteps: [
      ...(remainingWaterMl > 0
        ? [{ label: 'RO / distilled water', name: 'Add purified water', amount: formatWaterVolume(remainingWaterMl) }]
        : [{ label: 'Prepared water', name: 'Prepare the selected water', amount: volumeLabel }]),
      ...configuredBaseWaters.map(water => ({
        label: 'Base water',
        name: water.name || 'Unnamed base water',
        amount: formatWaterVolume(water.volume),
      })),
      ...configuredAdditionWaters.map(water => ({
        label: 'Addition water',
        name: water.name || 'Unnamed addition water',
        amount: formatWaterVolume(water.volume),
      })),
    ],
    saltTitle: allInOneConcentrate
      ? '02 · Mix the all-in-one concentrate'
      : silicaDrops > 0
        ? '02 · Add minerals and silica'
        : '02 · Add the minerals in order',
    saltIntro: allInOneConcentrate
      ? `Start with ${concentrateWaterVolume} for the concentrate. Add one salt at a time and stir until fully dissolved before adding the next.`
      : silicaDrops > 0
        ? 'Add one salt at a time and stir until fully dissolved before adding the next. Add the silica drops after the salts.'
        : 'Add one salt at a time. Stir until fully dissolved before adding the next.',
    saltSteps: [
      ...orderedRecipeSalts.map((salt, index) => {
      const saltIndex = SALTS.findIndex(item => item.id === salt.id);
      const formIndex = saltIndex >= 0
        ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
        : salt.defaultFormIdx ?? 0;
      const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
      const isAlkalinitySalt = salt.formula.includes('HCO₃') || salt.formula.includes('CO₃');
      return {
        name: `${index + 1}. ${nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}`,
        formula: salt.formula,
        form: nerdLevel === 'brewer' ? saltGroup(salt) : form.label,
        amount: amountLabel(salt, stepSaltTargets),
        contributionPpm: computeSaltIonPpmTotal(salt.id, stepSaltTargets[salt.id] ?? 0),
        note: allInOneConcentrate && isAlkalinitySalt
          ? 'Last · add only after the other salts are clear'
          : undefined,
      };
      }),
      ...(silicaDrops > 0
        ? [{
          name: `${orderedRecipeSalts.length + 1}. Eidon Silica supplement`,
          formula: 'SiO₂',
          form: `Liquid · ${EIDON_SILICA_LABEL_BASIS.silicaMgPerDrop.toFixed(1)} mg/drop`,
          amount: `${silicaDrops} ${silicaDrops === 1 ? 'drop' : 'drops'} · ${silicaDoseMg.toFixed(1)} mg`,
          contributionPpm: silicaConcentrationPpm,
          contributionLabel: 'mg/L',
        }]
        : []),
    ],
    mixingNote: useMixingVessel
      ? `Reserve ${formatWaterVolume(mixingVesselMl)} of the prepared water for the salt concentrate. Dissolve the salts completely, then add the concentrate to the remaining water, rinse the vessel into the batch, and stir thoroughly.`
      : undefined,
    finalStep: 'Check that the water is clear and all minerals are fully dissolved. Proceed with your brew method and adjust extraction to taste.',
    tdsTarget,
    analysis: {
      source: recipeCardAnalysis.source,
      ions: [
        ...(['calcium', 'magnesium', 'sodium', 'potassium'] as IonId[]).map(id => ({
          id,
          name: ION_MAP[id].name,
          formula: ION_MAP[id].formula,
          value: recipeCardAnalysis.ions[id] ?? 0,
          category: 'Cations' as const,
        })),
        ...(['bicarbonate', 'chloride', 'sulfate'] as IonId[]).map(id => ({
          id,
          name: ION_MAP[id].name,
          formula: ION_MAP[id].formula,
          value: recipeCardAnalysis.ions[id] ?? 0,
          category: 'Anions' as const,
        })),
        ...recipeCardAdditionalIonRows,
      ],
      tds: recipeCardAnalysis.metrics.tds,
      gh: recipeCardAnalysis.metrics.gh,
      kh: recipeCardAnalysis.metrics.kh,
    },
    profile,
    concentrateGuide: concentrateOn && concentrateDoseMlPerLiter > 0 && concentrateLiters > 0
      ? {
        stockLabel: `Stock · ${formatWaterVolume(concentrateLiters * 1000)}`,
        doses: [
          { label: '1 L', milliliters: concentrateDoseMlPerLiter, drops: concentrateDropsPerLiter },
          { label: '1 US gal', milliliters: concentrateDoseMlPerGallon, drops: concentrateDropsPerGallon },
        ],
        dropsPerMl,
      }
      : undefined,
  });
  const recipeCardPayload = serializeRecipeFile({
    name: recipeName !== 'Custom' ? recipeName : 'Mineral recipe',
    salts: Object.fromEntries(
      SALTS
        .map((salt, index) => {
          const target = stepSaltTargets[salt.id] ?? 0;
          if (target <= 0) return null;
          return [
            salt.id,
            {
              target: String(target),
              formIdx: recipeRows[index]?.formIdx ?? salt.defaultFormIdx ?? 0,
            },
          ] as const;
        })
        .filter((entry): entry is readonly [string, { target: string; formIdx: number }] => entry !== null),
    ),
    // Keep the embedded finished-water snapshot actual; target previews are
    // only a visual analysis state and must not become Mixer import readings.
    finishedWaterIons: finalProfileIons,
    finishedWaterMetadata: { tds: finalProfileTds },
    sourceWaters: {
      liters: String(liters),
      volumeUnit,
      mineralWaters: baseWaters.map(({ id: _id, ...water }) => ({
        ...water,
        ions: { ...water.ions },
        metadata: { ...water.metadata },
      })),
      additionWaters: additionWaters.map(({ id: _id, ...water }) => ({
        ...water,
        ions: { ...water.ions },
        metadata: { ...water.metadata },
      })),
    },
  });
  const waterStepStyles = [
    'border-cyan-300/35 bg-cyan-400/[0.08] text-cyan-100',
    'border-sky-300/35 bg-sky-400/[0.08] text-sky-100',
    'border-teal-300/35 bg-teal-400/[0.08] text-teal-100',
    'border-blue-300/35 bg-blue-400/[0.08] text-blue-100',
    'border-indigo-300/35 bg-indigo-400/[0.08] text-indigo-100',
    'border-emerald-300/35 bg-emerald-400/[0.08] text-emerald-100',
  ];
  const waterStepValueStyles = [
    'border-cyan-300/30 bg-cyan-400/15 text-cyan-100',
    'border-sky-300/30 bg-sky-400/15 text-sky-100',
    'border-teal-300/30 bg-teal-400/15 text-teal-100',
    'border-blue-300/30 bg-blue-400/15 text-blue-100',
    'border-indigo-300/30 bg-indigo-400/15 text-indigo-100',
    'border-emerald-300/30 bg-emerald-400/15 text-emerald-100',
  ];
  const saltStepStyles = [
    'border-violet-300/35 bg-violet-400/[0.08] text-violet-100',
    'border-fuchsia-300/35 bg-fuchsia-400/[0.08] text-fuchsia-100',
    'border-amber-300/35 bg-amber-400/[0.08] text-amber-100',
    'border-rose-300/35 bg-rose-400/[0.08] text-rose-100',
    'border-lime-300/35 bg-lime-400/[0.08] text-lime-100',
    'border-orange-300/35 bg-orange-400/[0.08] text-orange-100',
  ];
  const saltStepValueStyles = [
    'border-violet-300/30 bg-violet-400/15 text-violet-100',
    'border-fuchsia-300/30 bg-fuchsia-400/15 text-fuchsia-100',
    'border-amber-300/30 bg-amber-400/15 text-amber-100',
    'border-rose-300/30 bg-rose-400/15 text-rose-100',
    'border-lime-300/30 bg-lime-400/15 text-lime-100',
    'border-orange-300/30 bg-orange-400/15 text-orange-100',
  ];
  const [isSavingImage, setIsSavingImage] = useState(false);
  const [saveImageError, setSaveImageError] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSaveImage = async () => {
    if (isSavingImage) return;

    setIsSavingImage(true);
    setSaveImageError(false);
    const downloadBlob = (blob: Blob, filename: string) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    };
    try {
      const rendered = buildRecipeShareCardSvg(shareCardModel);
      const blob = await rasterizeRecipeShareCard(rendered.svg, rendered.width, rendered.height, 'png', 3);
      const packagedPng = embedWaterRecipeJsonInPng(await blob.arrayBuffer(), recipeCardPayload);
       downloadBlob(
         new Blob([packagedPng], { type: 'image/png' }),
         `${recipeFilenameSlug(recipeName !== 'Custom' ? recipeName : 'Mineral recipe')}.WATER.png`,
       );
    } catch (error) {
      console.error('[watermancer] recipe share-card export failed', error);
      setSaveImageError(true);
    } finally {
      setIsSavingImage(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-sky-400/25 bg-slate-800 shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
        onClick={event => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex shrink-0 justify-end border-b border-slate-700/50 bg-gradient-to-r from-sky-500/15 to-emerald-500/10 px-4 py-2.5 sm:px-5">
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-700/60 hover:text-slate-100" aria-label="Close recipe steps">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Step-by-step</div>
            <div className="text-[10px] text-slate-500">
              {orderedRecipeSalts.length + (silicaDrops > 0 ? 1 : 0) + (useMixingVessel ? 3 : 2)} actions
            </div>
          </div>
           <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.72fr)]">
           <div className="min-w-0">
          <ol className="space-y-2.5">
            <li className="flex gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100 ring-1 ring-sky-300/20">1</span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-200">Prepare the water</div>
                {remainingWaterMl > 0 ? (
                  <div className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${waterStepStyles[0]}`}>
                    <div className="min-w-0">
                      <div className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-70">RO / distilled water</div>
                      <div className="mt-0.5 text-xs font-semibold sm:text-sm">Add purified water</div>
                    </div>
                    <span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${waterStepValueStyles[0]}`}>
                      {formatWaterVolume(remainingWaterMl)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Prepare {volumeLabel} of water.
                  </div>
                )}
                <div className="mt-2 space-y-1.5">
                  {configuredBaseWaters.map((water, index) => {
                    const styleIndex = (index + 1) % waterStepStyles.length;
                    return (
                    <div
                      key={`step-base-${water.id}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${waterStepStyles[styleIndex]}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-70">Base water</div>
                        <div className="mt-0.5 truncate text-xs font-semibold sm:text-sm">{water.name || 'Unnamed base water'}</div>
                      </div>
                      <span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${waterStepValueStyles[styleIndex]}`}>
                        {formatWaterVolume(water.volume)}
                      </span>
                    </div>
                    );
                  })}
                  {configuredAdditionWaters.map((water, index) => {
                    const styleIndex = (configuredBaseWaters.length + index + 1) % waterStepStyles.length;
                    return (
                    <div
                      key={`step-addition-${water.id}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${waterStepStyles[styleIndex]}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-70">Addition water</div>
                        <div className="mt-0.5 truncate text-xs font-semibold sm:text-sm">{water.name || 'Unnamed addition water'}</div>
                      </div>
                      <span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${waterStepValueStyles[styleIndex]}`}>
                        {formatWaterVolume(water.volume)}
                      </span>
                    </div>
                    );
                  })}
                </div>
              </div>
            </li>
            {(orderedRecipeSalts.length > 0 || silicaDrops > 0) && (
             <li className={`flex gap-3 rounded-xl p-3 ${
               allInOneConcentrate
                 ? 'border-amber-300/55 bg-amber-500/[0.12] ring-1 ring-amber-200/30 shadow-[0_0_18px_-6px_rgba(251,191,36,0.65)]'
                 : 'border-sky-400/15 bg-slate-900/35'
             }`}>
               <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1 ${
                 allInOneConcentrate
                   ? 'bg-amber-400/25 text-amber-50 ring-amber-200/35'
                   : 'bg-sky-400/20 text-sky-100 ring-sky-300/20'
               }`}>2</span>
                <div className="min-w-0">
                  <div className={`text-sm font-semibold ${allInOneConcentrate ? 'text-amber-50' : 'text-slate-200'}`}>
                    {allInOneConcentrate
                      ? 'Mix the all-in-one concentrate in order'
                      : orderedRecipeSalts.length > 0
                        ? 'Add the minerals in order'
                        : 'Add the silica supplement'}
                  </div>
                  <div className={`mt-0.5 text-xs leading-relaxed ${allInOneConcentrate ? 'text-amber-100/80' : 'text-slate-400'}`}>
                    {allInOneConcentrate
                      ? `Start with ${concentrateWaterVolume} for the concentrate. Add one salt at a time and stir until fully dissolved before adding the next.`
                    : orderedRecipeSalts.length > 0
                      ? 'Add one salt at a time. Stir until fully dissolved before adding the next.'
                      : 'Add the silica supplement after preparing the water.'}
                  </div>
                  {allInOneConcentrate && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200/35 bg-amber-950/35 px-3 py-2.5 text-[11px] leading-relaxed text-amber-50">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                      <div>
                        <strong>Mixing order matters.</strong> Keep the solution moving, dissolve each salt completely, and add the final water only after all salts are clear. Bicarbonate/carbonate salts come last to reduce local precipitation risk.
                      </div>
                    </div>
                  )}
                  <div className="mt-2 space-y-2">
                    {orderedRecipeSalts.map((salt, index) => {
                      const saltIndex = SALTS.findIndex(item => item.id === salt.id);
                      const formIndex = saltIndex >= 0
                        ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
                        : salt.defaultFormIdx ?? 0;
                      const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
                       const saltContributionPpm = computeSaltIonPpmTotal(
                         salt.id,
                         stepSaltTargets[salt.id] ?? 0,
                       );
                       const isAlkalinitySalt = salt.formula.includes('HCO₃') || salt.formula.includes('CO₃');
                       const saltStyle = allInOneConcentrate && isAlkalinitySalt
                         ? 'border-rose-300/60 bg-rose-500/[0.14] text-rose-50 ring-1 ring-rose-200/30'
                         : saltStepStyles[index % saltStepStyles.length];
                       const saltValueStyle = allInOneConcentrate && isAlkalinitySalt
                         ? 'border-rose-200/40 bg-rose-400/20 text-rose-50'
                         : saltStepValueStyles[index % saltStepValueStyles.length];
                      return (
                          <div key={`step-salt-${salt.id}`} className={`rounded-lg border px-2 py-1.5 ${saltStyle}`} style={saltVisualStyle(salt)}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <div
                                  className="text-xs font-semibold text-[color:var(--salt-primary)] sm:text-sm"
                                  style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}
                                >
                                {index + 1}. {nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}
                              </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-300/65">
                                 {nerdLevel === 'brewer' ? (
                                   <><span>{saltGroup(salt)} ·</span><SaltIonBadges salt={salt} /></>
                                 ) : (
                                   <><span>{form.label} ·</span><SaltIonBadges salt={salt} /></>
                                 )}
                              </div>
                               {allInOneConcentrate && isAlkalinitySalt && (
                                 <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-rose-100">
                                   Last — add only after the other salts are clear
                                 </div>
                               )}
                            </div>
                              <div className="shrink-0 text-right">
                                <span className={`inline-block rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${saltValueStyle}`}>
                                  <MilligramTooltipText text={amountLabel(salt, stepSaltTargets)} />
                                </span>
                                {saltContributionPpm > 0 && (
                                  <div className="mt-1 text-[10px] font-medium tabular-nums text-cyan-200/80">
                                    {saltContributionPpm.toFixed(1)} ppm total
                                  </div>
                                )}
                              </div>
                          </div>
                        </div>
                      );
                    })}
                    {silicaDrops > 0 && (
                      <div
                        className="rounded-lg border border-violet-300/35 bg-violet-500/[0.08] px-2 py-1.5"
                        data-testid="recipe-silica-step"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-violet-100 sm:text-sm">
                              {orderedRecipeSalts.length + 1}. Eidon Silica supplement
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-violet-200/70">
                               SiO₂ ·{' '}
                               <MilligramTooltip amountMg={EIDON_SILICA_LABEL_BASIS.silicaMgPerDrop} suffix="/drop">
                                 {EIDON_SILICA_LABEL_BASIS.silicaMgPerDrop.toFixed(1)} mg/drop
                               </MilligramTooltip>{' '}
                               · {orderedRecipeSalts.length > 0 ? 'add after the salts' : 'add after preparing the water'}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className="inline-block rounded-md border border-violet-300/35 bg-violet-400/10 px-2 py-1 font-mono text-base font-bold leading-none tabular-nums text-violet-100 sm:text-lg">
                               {silicaDrops} {silicaDrops === 1 ? 'drop' : 'drops'} ·{' '}
                               <MilligramTooltip amountMg={silicaDoseMg}>
                                 {silicaDoseMg.toFixed(1)} mg
                               </MilligramTooltip>
                            </span>
                            <div className="mt-1 text-[10px] font-medium tabular-nums text-violet-200/80">
                              {silicaConcentrationPpm.toFixed(2)} mg/L
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )}
            {useMixingVessel && (
            <li className="flex gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100 ring-1 ring-sky-300/20">3</span>
              <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-200">Combine the salt concentrate</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Reserve {formatWaterVolume(mixingVesselMl)} of the prepared water for the salt concentrate. Dissolve the salts completely, then add the concentrate to the remaining water, rinse the vessel into the batch, and stir thoroughly.
                  </div>
                </div>
              </li>
            )}
            <li className="flex gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/20">{useMixingVessel ? 4 : orderedRecipeSalts.length > 0 || silicaDrops > 0 ? 3 : 2}</span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-200">Verify and brew</div>
                <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  TDS meter should read approximately <span className="inline-flex rounded-md border border-emerald-300/45 bg-emerald-400/20 px-1.5 py-0.5 font-mono font-bold tabular-nums text-emerald-100">{tdsTarget.toFixed(0)} ± 1–2 ppm</span>.
                </div>
              </div>
            </li>
          </ol>
           {saveImageError && (
             <p className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[10px] leading-relaxed text-amber-100" role="status">
                Couldn’t create the share-card image in this browser. Try again, or use the recipe steps on screen.
             </p>
           )}
           <p className="border-t border-slate-700/50 pt-3 text-[10px] leading-relaxed text-slate-500">
            Small amounts are difficult to weigh accurately. For better consistency, multiply the recipe for a larger batch or use a concentrate.
          </p>
           </div>
           <div className="min-w-0">
             <MineralAnalysisLabel
               recipeName={recipeName}
               ionReadings={recipeCardAnalysis.ions}
                additionalIonRows={recipeCardAdditionalIonRows}
               tds={recipeCardAnalysis.metrics.tds}
               gh={recipeCardAnalysis.metrics.gh}
               kh={recipeCardAnalysis.metrics.kh}
               isTargetPreview={recipeCardAnalysis.source === 'target-preview'}
             />
             <div className="mt-3">
               <button
                 type="button"
                 onClick={handleSaveImage}
                 disabled={isSavingImage}
                 className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-sky-200/70 bg-sky-400 px-4 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-950/30 transition hover:-translate-y-0.5 hover:bg-sky-300 disabled:cursor-wait disabled:opacity-60"
                  title="Download a clean share-card image of this recipe"
               >
                 <Download className="h-5 w-5" aria-hidden="true" />
                  <span>{isSavingImage ? 'Saving share card…' : 'Save Recipe Image'}</span>
               </button>
               <p className="mt-1.5 text-center text-[10px] text-slate-500">
                  Download a clean PNG share card with the recipe steps and mineral analysis.
               </p>
                <div
                  className="mt-3 flex items-start gap-2.5 rounded-xl border border-cyan-300/25 bg-cyan-400/[0.08] px-3 py-2.5 text-left"
                  role="note"
                >
                  <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-200" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-100">
                      Shareable + importable
                    </div>
                    <p className="mt-1 text-[10px] leading-relaxed text-cyan-100/75">
                      Send this recipe card to someone else. They can import the <span className="font-mono text-cyan-100">.WATER.png</span> image to load the recipe.
                    </p>
                  </div>
                </div>
             </div>
           {concentrateOn && concentrateDoseMlPerLiter > 0 && concentrateLiters > 0 && (
             <aside
               className="relative mt-3 overflow-hidden rounded-[1.35rem] border border-[#7cc3c5] bg-[#e9f3ee] text-[#173f49] shadow-[0_24px_70px_-35px_rgba(0,0,0,0.9)]"
               aria-label="Concentrate dosing reference"
             >
               <div
                 className="absolute inset-0 opacity-30"
                 style={{
                   backgroundImage: 'repeating-linear-gradient(0deg, transparent 0, transparent 7px, rgba(13,97,112,0.12) 8px), repeating-linear-gradient(90deg, transparent 0, transparent 7px, rgba(13,97,112,0.08) 8px)',
                 }}
               />
               <div className="relative p-4 sm:p-5">
                 <div className="flex items-center justify-between gap-3 border-b-2 border-[#0d6170] pb-3">
                   <div>
                     <div className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#47737a]">Concentrate guide</div>
                     <h2 className="font-['Georgia'] text-lg font-bold tracking-tight text-[#173f49]">Dosing reference</h2>
                   </div>
                   <div className="text-right">
                     <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0d6170]">Stock</div>
                     <div className="mt-0.5 text-[9px] text-[#47737a]">{formatWaterVolume(concentrateLiters * 1000)}</div>
                   </div>
                 </div>
                 <div className="mt-3 grid grid-cols-2 gap-2">
                 {[
                   {
                     label: '1 L',
                     milliliters: concentrateDoseMlPerLiter,
                     drops: concentrateDropsPerLiter,
                   },
                   {
                     label: '1 US gal',
                     milliliters: concentrateDoseMlPerGallon,
                     drops: concentrateDropsPerGallon,
                   },
                  ].map(dose => (
                    <div key={dose.label} className="rounded-lg border border-[#0d6170]/20 bg-white/40 px-2.5 py-2.5">
                     <div className="font-bold uppercase tracking-[0.16em] text-[#47737a] text-[18px]">{dose.label}</div>
                     <div className="mt-1.5 font-mono text-base font-bold tabular-nums text-[#0d6170]">{dose.milliliters.toFixed(1)} mL</div>
                     <div className="mt-0.5 flex items-center gap-1 text-[#47737a] text-[16px]">
                       <Droplet className="h-3.5 w-3.5 shrink-0 text-[#0d6170]" aria-hidden="true" />
                       <span>≈ {dose.drops.toLocaleString()} drops</span>
                     </div>
                      </div>
                  ))}
                 </div>
                 <div className="mt-3 border-t border-[#0d6170]/35 pt-3 text-[9px] leading-relaxed text-[#47737a]">
                   Drops use your calibrated setting of <span className="font-mono font-bold text-[#0d6170]">{dropsPerMl.toFixed(1)}</span> drops per mL.
                 </div>
               </div>
             </aside>
           )}
           </div>
           </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrewStationMode({
  saltTargets,
  recipeRows,
  liters,
  concentrateOn,
  concentrateLiters,
  concentrateStrength,
  onClose,
}: {
  saltTargets: Record<string, number>;
  recipeRows: SaltRow[];
  liters: number;
  concentrateOn: boolean;
  concentrateLiters: number;
  concentrateStrength: number;
  onClose: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [scaleReading, setScaleReading] = useState('');
  const [wakeLockActive, setWakeLockActive] = useState(false);

  useEffect(() => {
    type ScreenWakeLock = {
      release: () => Promise<void>;
      addEventListener?: (type: 'release', listener: () => void) => void;
    };
    let wakeLock: ScreenWakeLock | null = null;
    let cancelled = false;
    const requestWakeLock = async () => {
      const wakeLockApi = (navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<ScreenWakeLock> };
      }).wakeLock;
      if (!wakeLockApi) return;
      try {
        wakeLock = await wakeLockApi.request('screen');
        if (!cancelled) setWakeLockActive(true);
        wakeLock.addEventListener?.('release', () => {
          if (!cancelled) setWakeLockActive(false);
        });
      } catch {
        setWakeLockActive(false);
      }
    };
    void requestWakeLock();
    return () => {
      cancelled = true;
      if (wakeLock) void wakeLock.release();
    };
  }, []);

  const steps = [
    { id: 'mgso4', label: 'Epsom Salt' },
    { id: 'nahco3', label: 'Baking Soda' },
    { id: 'nacl', label: 'Table Salt' },
    ...(saltTargets.kcl > 0.05 ? [{ id: 'kcl', label: 'Potassium Chloride' }] : []),
    ...(saltTargets.cacl2 > 0.05 ? [{ id: 'cacl2', label: 'Calcium Chloride' }] : []),
  ].map(step => {
    const salt = SALTS.find(item => item.id === step.id);
    const target = saltTargets[step.id] ?? 0;
    const volume = concentrateOn && concentrateLiters > 0 ? concentrateLiters : liters;
    const saltIndex = salt ? SALTS.findIndex(item => item.id === salt.id) : -1;
    const formIndex = salt && saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt?.defaultFormIdx ?? 0;
    const form = salt
      ? salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0]
      : undefined;
    const massMg = salt && target > 0
      ? computeSaltMg(target, volume || 1, form!.molarMass, salt.anhydrousMass)
        * (concentrateOn ? concentrateStrength : 1)
      : 0;
    return { ...step, grams: massMg / 1000 };
  }).filter(step => step.grams > 0);

  const safeIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const currentStep = steps[safeIndex];
  const currentSalt = currentStep ? SALTS.find(salt => salt.id === currentStep.id) : undefined;
  const rawReading = parseFloat(scaleReading);
  // The field represents the net running weight shown by the scale. Tare is a
  // physical scale action, so it must not also be subtracted from this value.
  const actualTotal = Number.isFinite(rawReading) ? Math.max(0, rawReading) : 0;
  // Use the rounded values shown in the step cards so the running target agrees
  // with the numbers the brewer can actually read and dose.
  const roundedGrams = (value: number) => Math.round(value * 1000) / 1000;
  const currentTarget = currentStep ? roundedGrams(currentStep.grams) : 0;
  const cumulativeTarget = steps.slice(0, safeIndex + 1).reduce((sum, step) => sum + roundedGrams(step.grams), 0);
  const targetDifference = actualTotal - cumulativeTarget;
  const tolerance = Math.max(0.005, currentTarget * 0.02);
  const isOnTarget = Boolean(currentStep) && Math.abs(targetDifference) <= tolerance;
  const isFinished = steps.length > 0 && safeIndex === steps.length - 1 && isOnTarget;
  const formatted = (value: number) => value.toFixed(3);
  const targetLow = Math.max(0, currentTarget - tolerance);
  const targetHigh = currentTarget + tolerance;
  const gaugePosition = Math.max(0, Math.min(100, 50 + (targetDifference / Math.max(currentTarget * 0.1, 0.01)) * 50));
  const gaugeTone = isOnTarget
    ? 'bg-emerald-400'
    : Math.abs(targetDifference) <= Math.max(currentTarget * 0.1, 0.01)
      ? 'bg-amber-300'
      : 'bg-rose-400';

  const tare = () => {
    setScaleReading('0');
  };

  if (steps.length === 0) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black p-6 text-white">
        <div className="text-center">
          <p className="text-2xl font-bold">No minerals to weigh</p>
          <button type="button" onClick={onClose} className="mt-6 rounded-xl bg-white px-6 py-3 font-bold text-black">Close</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-5 py-4 sm:px-8 sm:py-5">
        <header className="flex min-h-8 items-center justify-between gap-3 border-b border-zinc-800 pb-3">
          <div className="text-sm font-black uppercase tracking-wider text-zinc-300 sm:text-lg">
            Step {safeIndex + 1} of {steps.length}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-600 transition hover:bg-zinc-900 hover:text-zinc-200" aria-label="Close brew station">
            ← Exit
          </button>
        </header>

        <main className="flex flex-1 flex-col pt-1 pb-10 sm:pt-0 sm:pb-12">
          <div className="text-center">
            <div className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">Current ingredient</div>
             <h1
               className="mt-3 text-5xl font-black tracking-tight text-[color:var(--salt-primary)] sm:mt-4 sm:text-8xl"
               style={currentSalt ? { '--salt-primary': getSaltColorTokens(currentSalt).primary } as CSSProperties : undefined}
             >
               {currentStep.label}
             </h1>
             {currentSalt && (
               <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-zinc-400">
                 <span className="font-semibold text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(currentSalt).primary } as CSSProperties}>{currentSalt.formula}</span>
                 <span aria-hidden="true">·</span>
                 <SaltIonBadges salt={currentSalt} className="text-sm" />
               </div>
             )}
            <div className="mt-9 text-base font-bold uppercase tracking-[0.22em] text-zinc-500 sm:mt-11 sm:text-xl">Add this much</div>
            <div className="mt-1 font-mono text-7xl font-black tracking-tight text-emerald-300 sm:text-9xl">{formatted(currentStep.grams)}<span className="ml-2 text-3xl sm:text-5xl">g</span></div>
            <div className="mt-3 text-sm font-bold text-zinc-500">
              Acceptable running total: {formatted(cumulativeTarget - tolerance)}–{formatted(cumulativeTarget + tolerance)} g
            </div>
          </div>

          <div className="mx-auto mt-12 w-full max-w-4xl rounded-[2rem] border-2 border-zinc-700 bg-zinc-950 p-5 sm:mt-16 sm:p-10">
            <label className="block text-center text-base font-bold uppercase tracking-wider text-zinc-400 sm:text-xl" htmlFor="brew-station-scale">
              Scale reading · running total
            </label>
            <div className="mt-5 flex items-center gap-3 sm:mt-6 sm:gap-5">
              <StableNumberInput
                id="brew-station-scale"
                inputMode="decimal"
                min="0"
                step="0.001"
                value={scaleReading}
                onChange={event => setScaleReading(event.target.value)}
                placeholder="0.000"
                className="min-w-0 flex-1 rounded-3xl border-2 border-zinc-600 bg-black px-4 py-5 text-center font-mono text-5xl font-black text-white outline-none focus:border-emerald-400 sm:px-6 sm:py-7 sm:text-7xl"
                autoFocus
              />
              <span className="text-4xl font-black text-zinc-400 sm:text-6xl">g</span>
            </div>
            <div className="mt-5">
              <div className="relative h-4 rounded-full bg-zinc-800">
                <div className="absolute inset-y-0 left-1/2 w-1/5 -translate-x-1/2 rounded-full bg-emerald-400/35" aria-hidden="true" />
                <div
                  className={`absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-black shadow-lg ${gaugeTone}`}
                  style={{ left: `${gaugePosition}%` }}
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 top-7 flex justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  <span>-10%</span><span>Perfect</span><span>+10%</span>
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-center sm:mt-6 sm:gap-5">
              <div className="rounded-3xl bg-zinc-900 p-4 sm:p-6">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 sm:text-base">Actual total</div>
                <div className="mt-2 font-mono text-2xl font-bold text-white sm:text-4xl">{formatted(actualTotal)} g</div>
              </div>
              <div className="rounded-3xl bg-zinc-900 p-4 sm:p-6">
                <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 sm:text-base">Target after this step</div>
                <div className="mt-2 font-mono text-2xl font-bold text-white sm:text-4xl">{formatted(cumulativeTarget)} g</div>
              </div>
            </div>
            <div className={`mt-3 rounded-3xl p-4 text-center sm:p-5 ${isOnTarget ? 'bg-emerald-500/20' : 'bg-zinc-900'}`}>
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-500 sm:text-base">Difference from target</div>
              <div className={`mt-2 font-mono text-2xl font-bold ${isOnTarget ? 'text-emerald-300' : targetDifference > 0 ? 'text-rose-300' : 'text-amber-300'} sm:text-4xl`}>
                {targetDifference >= 0 ? '+' : ''}{formatted(targetDifference)} g
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                {isOnTarget ? 'on cumulative target' : targetDifference < 0 ? 'under cumulative target' : 'over cumulative target'}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 sm:mt-6">
              <button type="button" onClick={tare} className="rounded-2xl border border-zinc-600 px-5 py-4 text-base font-bold text-zinc-200 hover:bg-zinc-800 sm:px-6 sm:text-lg">
                Tare / zero scale
              </button>
              <span className="text-xs text-zinc-500 sm:text-sm">
                {wakeLockActive ? 'Screen staying awake' : 'Screen wake lock unavailable'} · scale is net weight
              </span>
            </div>
          </div>

          <div className={`mx-auto mt-7 w-full max-w-4xl rounded-2xl px-5 py-5 text-center text-xl font-black sm:text-2xl ${isOnTarget ? 'bg-emerald-400 text-black' : 'bg-zinc-900 text-zinc-400'}`}>
            {isOnTarget ? 'Check — on target' : targetDifference < 0 ? `Add ${formatted(Math.abs(targetDifference))} g to reach the cumulative target` : `Remove ${formatted(targetDifference)} g to reach the cumulative target`}
          </div>

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => setStepIndex(index => Math.max(0, index - 1))}
              className="min-h-14 flex-1 rounded-2xl border border-zinc-700 px-4 py-4 text-lg font-bold text-zinc-300 disabled:opacity-30"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setStepIndex(index => Math.min(steps.length - 1, index + 1))}
              className="min-h-14 flex-[2] rounded-2xl bg-emerald-400 px-4 py-4 text-lg font-black text-black"
            >
            {isFinished ? 'Finished — mix minerals' : isOnTarget ? 'Next mineral' : 'Next anyway'}
            </button>
          </div>
          <p className="mt-4 text-center text-xs leading-relaxed text-zinc-500">
            Keep the container on the scale. Enter the running net weight after each addition; the target total includes every mineral already added.
          </p>
        </main>
      </div>
    </div>
  );
}

const BrewerFlavorPanel = memo(function BrewerFlavorPanel({
  flavor,
  suggestedIons,
  onChange,
  onOpenStartingRecipe,
}: {
  flavor: BrewerFlavorInput;
  suggestedIons: Record<IonId, number>;
  onChange: (flavor: BrewerFlavorInput) => void;
  onOpenStartingRecipe: () => void;
}) {
  const gh = computeGH(suggestedIons);
  const kh = computeKH(suggestedIons);
  const direction = flavor.brightness >= 65
    ? flavor.juiciness >= 60 ? 'Bright, juicy, and clear' : 'Bright and crisp'
    : flavor.body >= 60
      ? 'Round, full, and structured'
      : 'Balanced and approachable';
  const magnesium = suggestedIons.magnesium ?? 0;
  const calcium = suggestedIons.calcium ?? 0;
  const hardnessTotal = magnesium + calcium;
  const magnesiumShare = hardnessTotal > 0 ? Math.round((magnesium / hardnessTotal) * 100) : 0;
  const calciumShare = hardnessTotal > 0 ? 100 - magnesiumShare : 0;
  const bufferCue = suggestedIons.bicarbonate < 35
    ? 'Light buffer keeps acidity vivid'
    : suggestedIons.bicarbonate > 60
      ? 'More buffer rounds sharp acidity'
      : 'Balanced buffer for a versatile cup';

  return (
    <div className="border-b border-slate-700/40 bg-sky-500/5 px-4 py-4 sm:px-6">
       <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">Build your water by flavor</div>
          <p className="mt-1 text-xs text-slate-400">
            Start with RO / distilled water, then click the pyramid or drag the star. Your mineral recipe updates instantly.
          </p>
        </div>
         <button
           type="button"
           onClick={onOpenStartingRecipe}
           className="flex shrink-0 items-center gap-1.5 rounded-lg border border-violet-300/35 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-100 transition hover:border-violet-200/65 hover:bg-violet-500/20 hover:shadow-lg hover:shadow-violet-950/20"
           title="Answer coffee preference questions to create a tunable starting mineral recipe"
         >
           <Sparkles className="h-3.5 w-3.5" />
           Build from my coffee
         </button>
      </div>
      <BrewerFlavorPyramid flavor={flavor} onChange={onChange} />
      <BrewerFlavorRadar flavor={flavor} suggestedIons={suggestedIons} />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ['brightness', 'Brightness / acidity', 'Soft', 'Bright'],
          ['juiciness', 'Fruit character', 'Balanced', 'Juicy'],
          ['sweetness', 'Sweetness / clarity', 'Crisp', 'Round'],
          ['body', 'Body / mouthfeel', 'Light', 'Full'],
        ] as const).map(([key, label, low, high]) => {
          const status = brewerSliderStatus(flavor[key]);
          return (
            <div key={key} className="rounded-lg border border-slate-700/50 bg-slate-900/30 px-2.5 py-2">
              <div className="truncate text-[10px] text-slate-500">{label}</div>
              <div className="mt-1 flex items-baseline justify-between gap-1">
                <span className={`text-[10px] font-semibold uppercase tracking-wide ${status.className}`}>{status.label}</span>
                <span className="font-mono text-xs text-sky-300">{flavor[key]}</span>
              </div>
              <BrewerFlavorBar
                value={flavor[key]}
                label={label}
                onChange={value => onChange({ ...flavor, [key]: value })}
              />
              <div className="mt-1 flex justify-between text-[9px] text-slate-600"><span>{low}</span><span>{high}</span></div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-2 rounded-xl border border-slate-700/50 bg-slate-900/35 px-3 py-3 sm:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Suggested flavor direction</div>
          <div className="mt-1 text-sm font-medium text-slate-200">{direction}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">GH</div>
          <div className="mt-1 font-mono text-sm text-cyan-300">{gh.toFixed(0)} ppm</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">KH</div>
          <div className="mt-1 font-mono text-sm text-cyan-300">{kh.toFixed(0)} ppm</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Hardness balance</div>
          <div className="mt-1 font-mono text-xs text-slate-300">
            Mg:Ca {magnesiumShare}:{calciumShare}
          </div>
          <div className="mt-0.5 text-[9px] text-slate-600">{magnesium.toFixed(0)} · {calcium.toFixed(0)} ppm</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-700/40 bg-slate-900/25 px-3 py-2 text-[10px]">
        <span className="font-semibold uppercase tracking-wider text-slate-500">Water read</span>
        <span className="text-sky-200">{bufferCue}</span>
        <span className="text-slate-600">·</span>
        <span className="text-slate-400">Mg pulls intensity; Ca adds focus and roundness</span>
      </div>
      <p className="mt-2 text-[10px] text-slate-500">
        0–60 stays within Aiki’s safe band · 60–75 is elevated · 75–100 is out of range. Use the steps button for a simple preparation guide.
      </p>
    </div>
  );
});

function BrewerFlavorBar({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (value: number) => void;
}) {
  const draggingRef = useRef(false);

  const setFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nextValue = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    onChange(Math.max(0, Math.min(100, nextValue)));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value} out of 100`}
      onPointerDown={event => {
        draggingRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        setFromPointer(event);
      }}
      onPointerMove={event => {
        if (draggingRef.current) setFromPointer(event);
      }}
      onPointerUp={event => {
        draggingRef.current = false;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={event => {
        draggingRef.current = false;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onKeyDown={event => {
        const amount = event.shiftKey ? 10 : 5;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
          event.preventDefault();
          onChange(Math.max(0, value - amount));
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
          event.preventDefault();
          onChange(Math.min(100, value + amount));
        } else if (event.key === 'Home') {
          event.preventDefault();
          onChange(0);
        } else if (event.key === 'End') {
          event.preventDefault();
          onChange(100);
        }
      }}
      className="group mt-2 cursor-grab select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sky-300/70 active:cursor-grabbing"
      style={{ touchAction: 'none' }}
      title={`Click or drag to set ${label}`}
    >
      <div className="relative h-2 overflow-hidden rounded-full bg-slate-700/70 transition group-hover:bg-slate-700">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500/70 to-cyan-300 transition-[width]"
          style={{ width: `${value}%` }}
        />
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-sky-100 bg-sky-300 shadow-[0_0_8px_rgb(56_189_248_/_0.7)] transition-[left]"
          style={{ left: `${value}%` }}
        />
      </div>
    </div>
  );
}

function BrewerFlavorPyramid({
  flavor,
  onChange,
}: {
  flavor: BrewerFlavorInput;
  onChange: (flavor: BrewerFlavorInput) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);
  const pointerFrameRef = useRef<number | null>(null);
  const pendingPointerPositionRef = useRef<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const apex = { x: 320, y: 42 };
  const left = { x: 72, y: 290 };
  const right = { x: 568, y: 290 };
  const weights = {
    apex: (flavor.brightness + flavor.juiciness) / 200,
    left: flavor.sweetness / 100,
    right: flavor.body / 100,
  };
  const weightTotal = weights.apex + weights.left + weights.right;
  const point = {
    x: weightTotal > 0
      ? (apex.x * weights.apex + left.x * weights.left + right.x * weights.right) / weightTotal
      : (apex.x + left.x + right.x) / 3,
    y: weightTotal > 0
      ? (apex.y * weights.apex + left.y * weights.left + right.y * weights.right) / weightTotal
      : (apex.y + left.y + right.y) / 3,
  };

  const flavorFromPoint = (x: number, y: number): BrewerFlavorInput => {
    const denominator =
      (left.y - right.y) * (apex.x - right.x) + (right.x - left.x) * (apex.y - right.y);
    let apexWeight =
      ((left.y - right.y) * (x - right.x) + (right.x - left.x) * (y - right.y)) / denominator;
    let leftWeight =
      ((right.y - apex.y) * (x - right.x) + (apex.x - right.x) * (y - right.y)) / denominator;
    let rightWeight = 1 - apexWeight - leftWeight;
    const positiveWeights = {
      apex: Math.max(0, apexWeight),
      left: Math.max(0, leftWeight),
      right: Math.max(0, rightWeight),
    };
    const total = positiveWeights.apex + positiveWeights.left + positiveWeights.right || 1;
    apexWeight = positiveWeights.apex / total;
    leftWeight = positiveWeights.left / total;
    rightWeight = positiveWeights.right / total;
    return {
      brightness: Math.round(apexWeight * 100),
      juiciness: Math.round(apexWeight * 100),
      sweetness: Math.round(leftWeight * 100),
      body: Math.round(rightWeight * 100),
    };
  };

  const pointIsInsidePyramid = (x: number, y: number) => {
    const denominator =
      (left.y - right.y) * (apex.x - right.x) + (right.x - left.x) * (apex.y - right.y);
    const apexWeight =
      ((left.y - right.y) * (x - right.x) + (right.x - left.x) * (y - right.y)) / denominator;
    const leftWeight =
      ((right.y - apex.y) * (x - right.x) + (apex.x - right.x) * (y - right.y)) / denominator;
    const rightWeight = 1 - apexWeight - leftWeight;
    return apexWeight >= 0 && leftWeight >= 0 && rightWeight >= 0;
  };

  const getPointerPosition = (event: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 640,
      y: ((event.clientY - rect.top) / rect.height) * 340,
    };
  };

  const flushPendingPointerUpdate = () => {
    const position = pendingPointerPositionRef.current;
    pendingPointerPositionRef.current = null;
    if (position) onChange(flavorFromPoint(position.x, position.y));
  };

  const updateFromPointer = (
    event: React.PointerEvent<SVGSVGElement>,
    immediate = false,
  ) => {
    const position = getPointerPosition(event);
    if (!position) return;
    pendingPointerPositionRef.current = position;
    if (immediate) {
      if (pointerFrameRef.current !== null) {
        cancelAnimationFrame(pointerFrameRef.current);
        pointerFrameRef.current = null;
      }
      flushPendingPointerUpdate();
      return;
    }
    if (pointerFrameRef.current !== null) return;
    pointerFrameRef.current = requestAnimationFrame(() => {
      pointerFrameRef.current = null;
      flushPendingPointerUpdate();
    });
  };

  useEffect(() => () => {
    if (pointerFrameRef.current !== null) cancelAnimationFrame(pointerFrameRef.current);
  }, []);

  const moveByKeyboard = (event: React.KeyboardEvent<SVGCircleElement>) => {
    const amount = event.shiftKey ? 10 : 5;
    let x = point.x;
    let y = point.y;
    if (event.key === 'ArrowLeft') x -= amount;
    else if (event.key === 'ArrowRight') x += amount;
    else if (event.key === 'ArrowUp') y -= amount;
    else if (event.key === 'ArrowDown') y += amount;
    else return;
    event.preventDefault();
    onChange(flavorFromPoint(x, y));
  };

  return (
    <div className={`mt-4 rounded-xl border px-2 py-3 transition sm:px-4 ${
      isDragging ? 'border-sky-300/45 bg-sky-500/[0.05]' : 'border-slate-700/50 bg-slate-900/35'
    }`}>
      <div className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {isDragging ? 'Release to lock in this balance' : 'Drag the star to shape your cup'}
      </div>
      <div className="flex justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 640 340"
          className="h-auto w-full max-w-[640px] touch-none select-none"
          role="img"
          aria-label="Interactive taste pyramid. Drag the star between brightness and fruit acidity, sweetness and clarity, and body and mouthfeel."
           onPointerDown={event => {
             const position = getPointerPosition(event);
             if (!position || !pointIsInsidePyramid(position.x, position.y)) return;
             draggingRef.current = true;
             setIsDragging(true);
             event.currentTarget.setPointerCapture(event.pointerId);
              updateFromPointer(event, true);
           }}
           onPointerMove={event => {
             if (draggingRef.current) updateFromPointer(event);
           }}
           onPointerUp={event => {
              updateFromPointer(event, true);
             draggingRef.current = false;
             setIsDragging(false);
             if (event.currentTarget.hasPointerCapture(event.pointerId)) {
               event.currentTarget.releasePointerCapture(event.pointerId);
             }
           }}
            onPointerCancel={() => {
              if (pointerFrameRef.current !== null) {
                cancelAnimationFrame(pointerFrameRef.current);
                pointerFrameRef.current = null;
              }
              flushPendingPointerUpdate();
              draggingRef.current = false;
              setIsDragging(false);
            }}
           onPointerEnter={() => setIsHovering(true)}
           onPointerLeave={() => setIsHovering(false)}
           style={{ cursor: isDragging ? 'grabbing' : 'crosshair' }}
        >
          <defs>
            <linearGradient id="brewer-pyramid-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <polygon
            points={`${apex.x},${apex.y} ${left.x},${left.y} ${right.x},${right.y}`}
            fill="url(#brewer-pyramid-fill)"
            stroke={isDragging || isHovering ? 'rgb(125 211 252 / 0.9)' : 'rgb(125 211 252 / 0.65)'}
            strokeWidth="2"
            style={{ transition: 'stroke 160ms ease' }}
          />
          {[apex, left, right].map((vertex, index) => (
            <circle key={index} cx={vertex.x} cy={vertex.y} r="3.5" fill="rgb(125 211 252 / 0.75)" />
          ))}
          <text x={apex.x} y="22" textAnchor="middle" fill="rgb(226 232 240)" fontSize="14" fontWeight="600">Brightness / Fruit Acidity</text>
          <text x="64" y="318" textAnchor="start" fill="rgb(226 232 240)" fontSize="14" fontWeight="600">Sweetness &amp; Clarity</text>
          <text x="576" y="318" textAnchor="end" fill="rgb(226 232 240)" fontSize="14" fontWeight="600">Body &amp; Mouthfeel</text>
          <circle
            cx={point.x}
            cy={point.y}
            r={isDragging ? 26 : 19}
            fill="rgb(14 165 233 / 0.16)"
            style={{ transition: 'r 160ms ease' }}
          />
          {isDragging && (
            <circle cx={point.x} cy={point.y} r="19" fill="none" stroke="rgb(56 189 248 / 0.45)" strokeWidth="2">
              <animate attributeName="r" values="14;30" dur="0.9s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;0" dur="0.9s" repeatCount="indefinite" />
            </circle>
          )}
          <circle
            cx={point.x}
            cy={point.y}
            r={isDragging ? 14 : 12}
            fill="#f8fafc"
            stroke="#38bdf8"
            strokeWidth={isDragging ? 4 : 3}
            tabIndex={0}
            role="slider"
            aria-label="Taste profile position"
            aria-valuetext={`${flavor.brightness} brightness, ${flavor.juiciness} fruit, ${flavor.sweetness} sweetness, ${flavor.body} body`}
            onKeyDown={moveByKeyboard}
            onFocus={() => setIsHovering(true)}
            onBlur={() => setIsHovering(false)}
            style={{ cursor: isDragging ? 'grabbing' : 'grab', transition: 'r 160ms ease, stroke-width 160ms ease' }}
          />
          <text
            x={point.x}
            y={point.y + 5}
            textAnchor="middle"
            fill="#0284c7"
            fontSize={isDragging ? 17 : 15}
            fontWeight="700"
            style={{ pointerEvents: 'none', transition: 'font-size 160ms ease' }}
          >
            ★
          </text>
        </svg>
      </div>
    </div>
  );
}

function BrewerFlavorRadar({
  flavor,
  suggestedIons,
}: {
  flavor: BrewerFlavorInput;
  suggestedIons: Record<IonId, number>;
}) {
  const clampRadar = (value: number) => Math.max(12, Math.min(96, value));
  const scores = [
    clampRadar(flavor.brightness * 0.72 + Math.min(suggestedIons.sulfate, 30) * 0.8 + 8),
    clampRadar(flavor.body * 0.72 + Math.min(suggestedIons.calcium, 45) * 0.38 + 8),
    clampRadar(flavor.sweetness * 0.58 + flavor.juiciness * 0.22 + Math.min(suggestedIons.chloride, 35) * 0.45 + 10),
    clampRadar((100 - Math.min(suggestedIons.bicarbonate, 90)) * 0.4 + flavor.brightness * 0.3 + flavor.juiciness * 0.2 + 12),
  ];
  const labels = [
    { text: 'Brightness / Fruit Acidity', x: 140, y: 10, anchor: 'middle' as const },
    { text: 'Body / Mouthfeel', x: 270, y: 116, anchor: 'start' as const },
    { text: 'Sweetness', x: 140, y: 230, anchor: 'middle' as const },
    { text: 'Clarity', x: 10, y: 116, anchor: 'end' as const },
  ];
  const center = { x: 140, y: 112 };
  const radius = 75;
  const point = (index: number, value: number) => {
    const angle = -Math.PI / 2 + index * (Math.PI / 2);
    const distance = radius * (value / 100);
    return {
      x: center.x + Math.cos(angle) * distance,
      y: center.y + Math.sin(angle) * distance,
    };
  };
  const polygon = scores.map((score, index) => {
    const p = point(index, score);
    return `${p.x},${p.y}`;
  }).join(' ');
  const gridPolygon = (scale: number) => [0, 1, 2, 3].map(index => {
    const p = point(index, scale);
    return `${p.x},${p.y}`;
  }).join(' ');

  return (
    <div className="mt-4 rounded-xl border border-slate-700/50 bg-slate-900/35 px-3 py-3">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        Predicted flavor profile
      </div>
      <div className="flex justify-center overflow-x-auto">
        <svg
          viewBox="0 0 280 242"
          className="h-56 w-full max-w-[360px] min-w-[280px]"
          role="img"
          aria-label="Live predicted flavor profile radar"
        >
          {[25, 50, 75, 100].map(scale => (
            <polygon
              key={scale}
              points={gridPolygon(scale)}
              fill="none"
              stroke="rgb(71 85 105 / 0.45)"
              strokeWidth="1"
            />
          ))}
          {[0, 1, 2, 3].map(index => {
            const end = point(index, 100);
            return (
              <line
                key={index}
                x1={center.x}
                y1={center.y}
                x2={end.x}
                y2={end.y}
                stroke="rgb(71 85 105 / 0.5)"
                strokeWidth="1"
              />
            );
          })}
          <polygon
            points={polygon}
            fill="rgb(14 165 233 / 0.28)"
            stroke="rgb(56 189 248)"
            strokeWidth="2"
            className="transition-all duration-300"
          />
          {scores.map((score, index) => {
            const p = point(index, score);
            return <circle key={index} cx={p.x} cy={p.y} r="3.5" fill="rgb(125 211 252)" />;
          })}
          {labels.map(label => (
            <text
              key={label.text}
              x={label.x}
              y={label.y}
              textAnchor={label.anchor}
              fill="rgb(148 163 184)"
              fontSize="9"
            >
              {label.text}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}

function WaterMetadataFields({
  metadata,
  onChange,
}: {
  metadata: Partial<Record<keyof WaterMetadata, string>>;
  onChange: (metadata: Partial<Record<keyof WaterMetadata, string>>) => void;
}) {
  return (
    <details className="rounded-lg border border-slate-700/50 bg-slate-900/25">
      <summary className="cursor-pointer select-none px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-300">
        Reported water metadata
      </summary>
      <div className="grid grid-cols-2 gap-2 border-t border-slate-700/40 p-3 sm:grid-cols-4">
        {WATER_METADATA_FIELDS.map(field => (
          <label key={field.key} className="block">
            <span className="mb-1 block text-[10px] text-slate-500">
              {field.label}{field.unit ? ` (${field.unit})` : ''}
            </span>
            <StableNumberInput
              inputMode="decimal"
              min="0"
              step={field.key === 'ph' ? '0.01' : 'any'}
              value={metadata[field.key] ?? ''}
              onChange={e => onChange({ ...metadata, [field.key]: e.target.value })}
              placeholder="—"
              className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm text-slate-100 placeholder-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/60"
            />
          </label>
        ))}
      </div>
    </details>
  );
}

function WaterHardnessRatioFooter({
  ions,
  swappedRatios,
  onSwapRatio,
}: {
  ions: Partial<Record<IonId, string>>;
  swappedRatios: Record<RatioSwapKey, boolean>;
  onSwapRatio: (key: RatioSwapKey) => void;
}) {
  const waterIons = completeIonTotals(
    numericIons(ions) as Partial<Record<IonId, number>>,
  );
  const gh = computeGH(waterIons);
  const kh = computeKH(waterIons);
  const ghKhFirst = swappedRatios['gh-kh'] ? kh : gh;
  const ghKhSecond = swappedRatios['gh-kh'] ? gh : kh;
  const ratio = ghKhSecond > 0 && Number.isFinite(ghKhFirst / ghKhSecond)
    ? `${(ghKhFirst / ghKhSecond).toFixed(2)} : 1`
    : '—';
  const monovalentTotal = (waterIons.sodium ?? 0) + (waterIons.potassium ?? 0);
  const divalentTotal = (waterIons.magnesium ?? 0) + (waterIons.calcium ?? 0);
  const monovalentPercentValue = divalentTotal > 0 && Number.isFinite(monovalentTotal / divalentTotal)
    ? (monovalentTotal / divalentTotal) * 100
    : null;
  const monovalentPercent = monovalentPercentValue == null
    ? '—'
    : `${monovalentPercentValue.toFixed(1)}%`;
  const monovalentPercentClass = monovalentPercentValue != null && monovalentPercentValue > 50
    ? 'text-rose-300'
    : monovalentPercentValue != null && monovalentPercentValue > 30
      ? 'text-amber-300'
      : 'text-slate-300';
  const ratioSummaries = [
    { first: 'magnesium' as const, second: 'calcium' as const, label: 'Mg:Ca' },
    { first: 'chloride' as const, second: 'sulfate' as const, label: 'Cl:SO₄' },
  ].map(({ first, second, label }, index) => {
    const key = (['mg-ca', 'cl-so4'] as const)[index];
    const displayedFirst = swappedRatios[key] ? second : first;
    const displayedSecond = swappedRatios[key] ? first : second;
    const firstValue = waterIons[displayedFirst] ?? 0;
    const secondValue = waterIons[displayedSecond] ?? 0;
    return {
      key,
      first: displayedFirst,
      second: displayedSecond,
      label: swappedRatios[key]
        ? `${ION_MAP[second].formula}:${ION_MAP[first].formula}`
        : label,
      ratio: secondValue > 0 && Number.isFinite(firstValue / secondValue)
        ? `${(firstValue / secondValue).toFixed(1)} : 1`
        : '—',
    };
  });

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-700/40 pt-2"
      aria-label={`Water hardness balance: GH ${fmt(gh)} ppm, KH ${kh > 0 ? `${fmt(kh)} ppm` : 'not available'}, ratio ${ratio}`}
    >
      <button
        type="button"
        onClick={() => onSwapRatio('gh-kh')}
        className="rounded px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 transition hover:bg-sky-500/10 hover:text-slate-300"
        title="Swap GH and KH"
      >
        {swappedRatios['gh-kh'] ? 'KH : GH' : 'GH : KH'} balance
      </button>
      <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
        <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle('magnesium')}>
          GH {fmt(gh)}
        </span>
        <span className="text-slate-600">:</span>
        <span className="font-semibold text-[color:var(--ion-fg)]" style={ionVisualStyle('bicarbonate')}>
          KH {kh > 0 ? fmt(kh) : '—'}
        </span>
        <span className="text-slate-600">·</span>
        <span className="text-slate-500">
          Ratio <span className="font-semibold text-sky-300">{ratio}</span>
        </span>
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-700/30 pt-1.5 text-[11px] tabular-nums">
        {ratioSummaries.map(({ key, first, second, ratio: relationshipRatio }) => (
          <button
            key={key}
            type="button"
            onClick={() => onSwapRatio(key)}
            className="rounded px-1 text-slate-500 transition hover:bg-sky-500/10 hover:text-slate-300"
            title={`Swap ${ION_MAP[first].formula} and ${ION_MAP[second].formula}`}
          >
            <span style={{ color: ION_MAP[first].color.foreground }}>{ION_MAP[first].formula}</span>
            <span className="text-slate-500">:</span>
            <span style={{ color: ION_MAP[second].color.foreground }}>{ION_MAP[second].formula}</span>{' '}
            <span className="font-semibold text-sky-300">{relationshipRatio}</span>
          </button>
        ))}
        <span className="rounded px-1 text-slate-500">
          <span style={{ color: ION_MAP.sodium.color.foreground }}>Na</span>
          <span> + </span>
          <span style={{ color: ION_MAP.potassium.color.foreground }}>K</span>
          <span className="mx-1">relative to</span>
          <span style={{ color: ION_MAP.magnesium.color.foreground }}>Mg</span>
          <span> + </span>
          <span style={{ color: ION_MAP.calcium.color.foreground }}>Ca</span>
          <span className={`ml-1 font-semibold ${monovalentPercentClass}`}>{monovalentPercent}</span>
          <span className="ml-1 text-[10px]">({fmt(monovalentTotal)} ppm)</span>
        </span>
      </div>
    </div>
  );
}

function MineralWaterContributionSummary({
  ions,
  volumeMl,
  batchMl,
}: {
  ions: Partial<Record<IonId, string>>;
  volumeMl: number;
  batchMl: number;
}) {
  const sourceTotals = completeIonTotals(
    numericIons(ions) as Partial<Record<IonId, number>>,
  );
  const batchFraction = batchMl > 0 ? Math.max(volumeMl, 0) / batchMl : 0;
  const totals = completeIonTotals(
    Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, (sourceTotals[id] ?? 0) * batchFraction]),
    ) as Partial<Record<IonId, number>>,
  );
  const minerals: IonId[] = ['calcium', 'magnesium', 'sodium', 'potassium', 'bicarbonate'];
  const gh = computeGH(totals);
  const kh = computeKH(totals);

  return (
    <div className="rounded-lg border border-cyan-400/15 bg-slate-950/25 px-3 py-2.5">
      <div className="mb-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Mineral contribution
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] tabular-nums">
        {minerals.map(id => (
          <span key={id} className="inline-flex items-center gap-1" style={ionVisualStyle(id)}>
            <span className="font-semibold text-[color:var(--ion-fg)]">{ION_MAP[id].name}</span>
            <span className="text-slate-300">{(totals[id] ?? 0).toFixed(1)} ppm</span>
          </span>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-800/80 pt-2 text-[11px] tabular-nums">
        <span className="inline-flex items-center gap-1 text-amber-200">
          <span className="font-semibold text-amber-300">GH</span>
          <span className="text-slate-300">{fmt(gh)} ppm</span>
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-200">
          <span className="font-semibold text-emerald-300">KH</span>
          <span className="text-slate-300">{fmt(kh)} ppm</span>
        </span>
        <span className="text-[10px] text-slate-500">as CaCO₃ in final batch</span>
      </div>
    </div>
  );
}

function IonWatchDisclosure({
  ions,
  activeProfile,
}: {
  ions: Partial<Record<IonId, number>>;
  activeProfile: WaterProfile;
}) {
  const flaggedIons = ACTIVE_ION_IDS
    .map(id => {
      const ion = ION_MAP[id];
      const ppm = ions[id] ?? 0;
      const level = classifyIon(ppm, activeProfile.ranges[id]);
      return { id, ion, ppm, level };
    })
    .filter(item => item.level !== 'green');
  const watchLevel: TrafficLevel = flaggedIons.some(item => item.level === 'red')
    ? 'red'
    : flaggedIons.some(item => item.level === 'yellow')
      ? 'yellow'
      : 'green';

  return (
    <details data-testid="ion-watch-disclosure" className="group border-t border-indigo-400/15 bg-indigo-500/[0.035]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-xs text-slate-300 hover:bg-indigo-500/[0.06] sm:px-6 [&::-webkit-details-marker]:hidden">
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-500/10"
          aria-label={`Ion status: ${TRAFFIC_STYLES[watchLevel].label}`}
          title={`Ion status: ${TRAFFIC_STYLES[watchLevel].label}`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              watchLevel === 'green'
                ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.95)]'
                : watchLevel === 'yellow'
                  ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]'
                  : 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.95)]'
            }`}
          />
        </span>
        <span className="font-semibold">{activeProfile.name} ion check</span>
        <span className="text-slate-500">
          {flaggedIons.length === 0
            ? 'All monitored ions in range'
            : `${flaggedIons.length} ion${flaggedIons.length === 1 ? '' : 's'} to review`}
        </span>
        <span className="ml-auto text-slate-500 transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-2 border-t border-indigo-400/10 px-4 py-3 sm:px-6">
        <p className="text-[11px] leading-relaxed text-slate-500">
          Based on the final source-water-plus-salts mixture and {activeProfile.name} guidance.{' '}
          {activeProfile.id === AIKI_DEFAULT_PROFILE.id && (
            <a
              href="https://discord.com/channels/1194136643637096508/1423022322465505380/1504865270882373775"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-indigo-300 underline decoration-indigo-300/40 underline-offset-2 transition hover:text-indigo-200"
            >
              View Aiki&apos;s original Discord post
            </a>
          )}
        </p>
        {flaggedIons.length === 0 ? (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-[11px] text-emerald-200">
            No elevated or out-of-range ions detected.
          </p>
        ) : (
          flaggedIons.map(({ id, ion, ppm, level }) => {
            const style = TRAFFIC_STYLES[level];
            const range = activeProfile.ranges[id];
            return (
              <div
                key={id}
                className={`rounded-lg border ${style.border} ${style.bg} px-3 py-2.5`}
                style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className={`text-xs font-semibold ${style.text}`}>
                    <span className="text-[color:var(--ion-fg)]" title={ion.name}>{ion.formula}</span> · {style.label}
                  </span>
                  <span className={`font-mono text-[11px] ${style.text}`}>
                    {ppm.toFixed(1)} ppm · preferred &lt;{range.greenMax}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  {ion.flagNotes[level]}
                </p>
              </div>
            );
          })
        )}
    </div>
    </details>
  );
}

function IonDeviationDisclosure({
  actual,
  target,
}: {
  actual: Partial<Record<IonId, number>>;
  target: Partial<Record<IonId, number>>;
}) {
  const deviations = IONS
    .map(({ id }) => ({
      id,
      actual: actual[id] ?? 0,
      target: target[id] ?? 0,
      delta: (actual[id] ?? 0) - (target[id] ?? 0),
    }))
    .filter(item => Math.abs(item.delta) > 0.05);
  const overshoots = deviations.filter(item => item.delta > 0);
  const underdoses = deviations.filter(item => item.delta < 0);
  const status: TrafficLevel = overshoots.length > 0
    ? 'red'
    : underdoses.length > 0
      ? 'yellow'
      : 'green';

  return (
    <details className="group mt-3 border-t border-indigo-400/15 bg-indigo-500/[0.035]">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 text-xs text-slate-300 hover:bg-indigo-500/[0.06] [&::-webkit-details-marker]:hidden">
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-500/10"
          aria-label={`Ion deviation status: ${TRAFFIC_STYLES[status].label}`}
          title={`Ion deviation status: ${TRAFFIC_STYLES[status].label}`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              status === 'green'
                ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.95)]'
                : status === 'yellow'
                  ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]'
                  : 'bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.95)]'
            }`}
          />
        </span>
        <span className="font-semibold">Ion deviation from original recipe</span>
        <span className="text-slate-500">
          {deviations.length === 0
            ? 'No meaningful deviation'
            : `${overshoots.length} over · ${underdoses.length} under`}
        </span>
        <span className="ml-auto text-slate-500 transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-2 border-t border-indigo-400/10 px-3 py-3">
        <p className="text-[11px] leading-relaxed text-slate-500">
          Final source-water-plus-salts mixture compared with the original salt-only recipe. Small differences are hidden.
        </p>
        {deviations.length === 0 ? (
          <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-[11px] text-emerald-200">
            No meaningful ion deviation detected.
          </p>
        ) : (
          deviations.map(({ id, actual: actualPpm, target: targetPpm, delta }) => {
            const over = delta > 0;
            const style = over ? TRAFFIC_STYLES.red : TRAFFIC_STYLES.yellow;
            return (
              <div
                key={id}
                className={`rounded-lg border ${style.border} ${style.bg} px-3 py-2.5`}
                style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className={`text-xs font-semibold ${style.text}`}>
                    <span className="text-[color:var(--ion-fg)]" title={ION_MAP[id].name}>{ION_MAP[id].formula}</span> · {over ? 'Over target' : 'Under target'}
                  </span>
                  <span className={`font-mono text-[11px] ${style.text}`}>
                    {over ? '+' : '−'}{Math.abs(delta).toFixed(1)} ppm
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Final {actualPpm.toFixed(1)} ppm vs original {targetPpm.toFixed(1)} ppm.
                </p>
              </div>
            );
          })
        )}
      </div>
    </details>
  );
}

const STRENGTH_OPTIONS = [10, 25, 50, 100, 150, 200, 500];

const STOCK_COLOR_CLASSES = {
  sky:    { border: 'border-sky-500/30',    bg: 'bg-sky-500/5',    heading: 'text-sky-300',    doseBg: 'bg-sky-500/10 border-sky-500/20',    doseText: 'text-sky-200' },
  violet: { border: 'border-violet-500/30', bg: 'bg-violet-500/5', heading: 'text-violet-300', doseBg: 'bg-violet-500/10 border-violet-500/20', doseText: 'text-violet-200' },
  amber:  { border: 'border-amber-500/30',  bg: 'bg-amber-500/5',  heading: 'text-amber-300',  doseBg: 'bg-amber-500/10 border-amber-500/20',  doseText: 'text-amber-200' },
};

function SplitStockCard({
  group, saltTargets, rows, strength, volumeMl, batchL, warnings,
  onStrengthChange, onVolumeChange,
}: {
  group: StockGroup;
  saltTargets: Record<string, number>;
  rows: SaltRow[];
  strength: number;
  volumeMl: string;
  batchL: number;
  warnings: ConcentrateWarning[];
  onStrengthChange: (v: number) => void;
  onVolumeChange: (v: string) => void;
}) {
  const cls = STOCK_COLOR_CLASSES[group.color];
  const stockL = num(volumeMl) / 1000;
  const dosePerLiter = strength > 0 ? num(volumeMl) / strength : 0;
  const dosePerBatch = dosePerLiter * batchL;

  return (
    <div className={`rounded-xl border ${cls.border} ${cls.bg} px-4 py-3 space-y-3`}>
      {/* Header */}
      <div className="flex items-center gap-2">
        <Layers className={`w-3.5 h-3.5 ${cls.heading}`} />
        <span className={`text-xs font-semibold uppercase tracking-wider ${cls.heading}`}>{group.name}</span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-300">Strength:</label>
          <select
            value={STRENGTH_OPTIONS.includes(strength) ? String(strength) : 'custom'}
            onChange={e => {
              onStrengthChange(e.target.value === 'custom' ? 0 : Number(e.target.value));
            }}
            className="bg-slate-900/60 border border-slate-600/60 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
          >
            {STRENGTH_OPTIONS.map(v => <option key={v} value={v}>×{v}</option>)}
            <option value="custom">Custom</option>
          </select>
          {!STRENGTH_OPTIONS.includes(strength) && (
            <StableNumberInput
              inputMode="numeric"
              min={2}
              value={strength || ''}
              onChange={e => onStrengthChange(Number(e.target.value) || 0)}
              placeholder="×"
              aria-label={`${group.name} custom stock strength multiplier`}
              className="w-20 bg-slate-900/60 border border-slate-600/60 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-300">Volume:</label>
          <StableNumberInput
            inputMode="decimal"
            value={volumeMl}
            onChange={e => onVolumeChange(e.target.value)}
            placeholder="500"
            className="w-24 bg-slate-900/60 border border-slate-600/60 rounded-lg px-2.5 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/60 focus:border-sky-400 transition"
          />
          <span className="text-xs text-slate-400">mL</span>
        </div>
      </div>

      {/* Dosing info */}
      {strength > 0 && stockL > 0 && (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${cls.doseText} ${cls.doseBg} rounded-lg px-3 py-2 border`}>
          <span>Add <strong>{dosePerLiter.toFixed(1)} mL</strong> per liter of brew water</span>
          {batchL > 0 && <span>· <strong>{dosePerBatch.toFixed(1)} mL</strong> per batch</span>}
        </div>
      )}

      {/* Salt masses */}
      <div className="space-y-1">
        {group.saltIds.map(saltId => {
          const salt = SALTS.find(s => s.id === saltId)!;
          const saltIdx = SALTS.indexOf(salt);
           const row = rows[saltIdx] ?? {
             target: '',
             formIdx: salt.defaultFormIdx ?? 0,
           };
          const form = salt.hydrationForms[row.formIdx];
          const target = saltTargets[saltId] ?? 0;
          const mg = strength > 0 && stockL > 0 && target > 0
            ? computeSaltMg(target, stockL, form.molarMass, salt.anhydrousMass) * strength
            : 0;
          const massLabel = mg >= 1000 ? `${(mg / 1000).toFixed(3)} g` : `${mg.toFixed(2)} mg`;
          const formLabel = salt.hydrationForms.length > 1 ? ` (${form.label})` : '';
          return (
            <div key={saltId} className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-slate-300">{salt.name}{formLabel}</span>
              <span className="text-xs font-mono text-emerald-300 shrink-0">
                <MilligramTooltipText text={mg > 0 ? massLabel : '—'} />
              </span>
            </div>
          );
        })}
      </div>

      {/* Warnings for this group */}
      {warnings.filter(w => w.severity !== 'info').length > 0 && (
        <div className="space-y-1.5">
          {warnings.filter(w => w.severity !== 'info').map((w, wi) => (
            <div
              key={wi}
              className={`flex items-start gap-2 text-xs rounded-lg px-3 py-2 ${
                w.severity === 'error'
                  ? 'text-rose-200 bg-rose-500/10 border border-rose-500/25'
                  : 'text-amber-200 bg-amber-500/10 border border-amber-500/25'
              }`}
            >
              <AlertTriangle className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${w.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}`} />
              <span><MilligramTooltipText text={w.message} /></span>
            </div>
          ))}
        </div>
      )}

      </div>
  );
}

export default App;
