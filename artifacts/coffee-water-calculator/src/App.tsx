import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DependencyList, } from 'react';
import { ConcentrateGoalCards } from './ConcentrateGoalCards';
import { DropperCalibrationDialog } from './DropperCalibrationDialog';
import pepeImage from '@assets/ez_1785735003821.png';
import watermancerMarkImage from '@assets/image_1787373159788.png';
import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import robertAsamiLogo from '@assets/robert-asami-logo-transparent.png';
import { Droplet, FlaskConical, Gauge, Info, AlertTriangle, Download, Check, Save, Share2, Import, Trash2, Layers, X, RotateCcw, Plus, Minus, ListChecks, Sparkles, Beaker, Pipette, Calculator as CalculatorIcon, Coffee, ChevronDown, ChevronLeft, Pencil, ScanLine, CircleHelp } from 'lucide-react';
import { GiSaltShaker } from 'react-icons/gi';
import { SiDiscord } from 'react-icons/si';
import {
  SALTS, MEME_SALT_IDS, IONS, ACTIVE_ION_IDS, ION_MAP, AIKI_DEFAULT_PROFILE, WATERMANCER_SENSORY_PROFILE, RECIPES, WATERMANCER_SALT_ORDER, classifyIon, computeSaltMg, computeSaltTargetPpm,
  computeIonTotals, computeSupplementalIonTotals, computeNaClTargetForSodiumGap, computeGH, computeKH, checkConcentrate, findStrongestSafeConcentrateStrength, splitIntoStockGroups, getSaltColorTokens, type IonId, type WaterProfile, type RangeSet,
  type SaltRecipe, type SaltRecipeEntry, type ConcentrateWarning,
} from '@/waterData';
import {
  loadSavedRecipes, saveSavedRecipes, serializeRecipeFile, parseRecipeFile, newRecipeId,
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
import {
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
  saveWaterPlans,
  serializeWaterRecipeFile,
  type WaterPlan,
  type WaterPlanConcentrateSnapshot,
  type WaterPlanSnapshot,
  type WaterRecipeProfileShare,
  WATER_PLAN_AUTOSAVE_NAME,
} from './waterPlans';
import {
  createWatermancerProfile, loadWatermancerProfiles, saveWatermancerProfiles, WATERMANCER_PROFILES_STORAGE_KEY,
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
import {
  computeWatermancerMetricValues,
} from './watermancerMetricValues';
import { createIonRatioDraftFromTargets, DEFAULT_ION_RATIO_DRAFT, mergeDirectIonTargets, type IonRatioDraft } from './ionRatios';
import {
  DEFAULT_WATERMANCER_STRENGTH_PERCENT,
  normalizeWatermancerStrengthPercent,
  scaleWatermancerTargets,
} from './watermancerTargetScaling';
import {
  embedWaterRecipeJsonInPng,
  extractWaterRecipeJsonFromPng,
  getRecipeImageMimeType,
  isPngImageBytes,
} from './waterRecipeImage';
import { ROBERT_ASAMI_RECIPES, type ExternalRecipe } from './externalRecipes';
import { WATERING_HOLE_WATER_RECIPES, } from './wateringHoleWaterRecipes';
import { LOTUS_RECIPES, lotusIonTargetsForWatermancer } from './lotusRecipes';
import {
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
import { evaluateWatermancerRatios, } from './watermancerRatios';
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
  type ProfilePickerSortMode,
} from './savedProfileSorting';
import {
  watermancerSilicaDoseMg,
  watermancerSilicaDropsForTarget,
  watermancerSilicaPpm as calculateWatermancerSilicaPpm,
} from './watermancerSilica';
import { ionVisualStyle, WatermancerIonCoverageBars, type RatioSwapKey, WatermancerIonProfileCard, SHOW_WATERMANCER_RATIO_CONTROLS, MineralRecipePicker, type RecipePickerGroup, OPTIONAL_SALT_RECIPE_PICKER_GROUP, sortProfilePickerGroups, type WatermancerTargetSourceId, type WatermancerComparisonProfile } from './WatermancerIonProfileCard';
import { MineralAnalysisLabel, SaltIonBadges, saltVisualStyle, volumeUnitShortLabel, formatVolumeValue, num } from './calculatorShared';
export { type SaltRow, mergeRecipeStepTargets, computeModeledTds } from './calculatorShared';
import { type SaltRow, computeModeledTds } from './calculatorShared';
import { BrewerRecipeStepsModal } from './BrewerRecipeStepsModal';
import { WaterVolumeStepper, fmt, VolumeInput, HoldStepperButton } from './calculatorControls';
export { volumeToLiters, litersToVolumeInput } from './calculatorControls';
import { volumeToLiters } from './calculatorControls';
import { WaterPlanManager } from './WaterPlanManager';
import { SplitStockCard, STRENGTH_OPTIONS, WaterMetadataFields, MemeSaltToggle, HardnessBalanceScale, IonWatchDisclosure, MineralWaterContributionSummary, numericIons, WaterHardnessRatioFooter } from './calculatorReadings';
import { WatermancerMark, AlchemistMark } from './appMarks';
export { computeRecipeConcentrateDropEquivalents, type RecipeConcentrateDropEquivalents, type RecipeConcentrateSaltDropContribution, computeRecipeConcentrateStrengthForPhysicalSaltPpm, computeDiyConcentrateStrengthForCaCo3PpmPerDrop } from './recipeConcentrateMath';

const Week1Guide = lazy(() => import('./Week1Guide'));
const OPTIONAL_SALT_RECIPES = getOptionalSaltRecipes();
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

type BrewerFlavorInput = {
  brightness: number;
  body: number;
  juiciness: number;
  sweetness: number;
};
type MagnesiumPreference = 'original' | 'chlorides' | 'sulfates';
type AppTab = 'calculator' | 'water-tasting' | 'guide' | 'watermancer-guide' | 'concentrates' | 'ion-ratios' | 'mixer';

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

function volumeUnitLabel(unit: VolumeUnit): string {
  return unit === 'gallons' ? 'gallons' : 'liters';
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

const normalizeSaltTarget = (value: string | number): string => {
  const raw = String(value);
  if (!raw.trim()) return '';
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return '';
  return String(Math.max(0, parsed));
};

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

function metadataToStrings(metadata?: WaterMetadata): Partial<Record<keyof WaterMetadata, string>> {
  if (!metadata) return {};
  return Object.fromEntries(
    Object.entries(metadata)
      .filter(([, value]) => typeof value === 'number' && Number.isFinite(value))
      .map(([key, value]) => [key, String(value)]),
  ) as Partial<Record<keyof WaterMetadata, string>>;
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
          {/* One dropper calibration window for DIY, Lotus and Apax; opens by itself on the first visit. */}
          <DropperCalibrationDialog fallbackStraightDropsPerMl={brewerDropsPerMl} />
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
              savedRecipes={savedRecipes}
              builtInRecipes={BUILT_IN_SALT_RECIPES}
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

export default App;
