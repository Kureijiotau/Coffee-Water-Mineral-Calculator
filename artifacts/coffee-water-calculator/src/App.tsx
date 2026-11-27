import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DependencyList, type ReactNode, type SVGProps } from 'react';
import { createPortal } from 'react-dom';
import { ConcentrateGoalCards } from './ConcentrateGoalCards';
import pepeImage from '@assets/ez_1785735003821.png';
import watermancerMarkImage from '@assets/image_1787373159788.png';
import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import robertAsamiLogo from '@assets/robert-asami-logo-transparent.png';
import kappMemeGif from '@assets/Kapp_1787058386404.gif';
import kappMemeLastFrame from '@assets/Kapp_1787058386404_last.png';
import { Droplet, FlaskConical, Gauge, Info, AlertTriangle, Scale, Download, Check, Save, Share2, Upload, Import, Trash2, Layers, X, RotateCcw, Plus, Minus, ListChecks, Sparkles, Pin, PinOff, Beaker, Pipette, Calculator as CalculatorIcon, Coffee, ChevronDown, ChevronLeft, Pencil, ScanLine, CircleHelp } from 'lucide-react';
import { GiSaltShaker } from 'react-icons/gi';
import { SiDiscord } from 'react-icons/si';
import {
  SALTS, MEME_SALT_IDS, IONS, ACTIVE_ION_IDS, ION_MAP, AIKI_DEFAULT_PROFILE, WATERMANCER_SENSORY_PROFILE, RECIPES, WATERMANCER_SALT_ORDER, classifyIon, computeSaltMg, computeSaltTargetPpm,
  computeIonTotals, computeSaltIonPpmTotal, computeSupplementalIonTotals, computeNaClTargetForSodiumGap, computeGH, computeKH, checkConcentrate, findStrongestSafeConcentrateStrength, splitIntoStockGroups, getSaltColorTokens,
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
import type { BrewerPrepMethod } from './BrewerPrepMethodSelector';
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
import { readConcentrateStockRecord, type MassConcentratePlanSnapshot } from './concentrateStockStorage';
import {
  LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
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
