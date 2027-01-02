import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type DependencyList, } from 'react';
import { ConcentrateGoalCards } from './ConcentrateGoalCards';
import { DropperCalibrationDialog } from './DropperCalibrationDialog';
import watermancerMarkImage from '@assets/image_1787373159788.png';
import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import { FeedbackLink, MobileMenu, WorkspaceTabs, type AppTab } from './WorkspaceNavigation';
import { HelpTip } from './HelpTip';
import { Gauge, RotateCcw, ListChecks, Coffee, ChevronLeft, CircleHelp, Smartphone } from 'lucide-react';
import { PwaControls, PwaUpdateBanner } from './PwaControls';
import { resume, saveForUpdate } from './updateSession';
import {
  SALTS, CORE_SALT_IDS, IONS, ACTIVE_ION_IDS, ION_MAP, AIKI_DEFAULT_PROFILE, WATERMANCER_SENSORY_PROFILE, RECIPES, WATERMANCER_SALT_ORDER, classifyIon, computeSaltMg,
  computeIonTotals, computeSupplementalIonTotals, computeNaClTargetForSodiumGap, computeGH, computeKH, type IonId, type WaterProfile, type RangeSet,
  type SaltRecipe, type SaltRecipeEntry, type RecipeWaterSource, type RecipeWaterSources,
} from '@/waterData';
import {
  loadSavedRecipes, saveSavedRecipes, serializeRecipeFile, parseRecipeFile, newRecipeId,
} from '@/recipes';
import { loadLocalWaters, saveLocalWaters, type LocalWater, type WaterMetadata } from '@/localWaters';
import type { Week1Recipe } from './Week1Guide';
import {
  ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP,
  ROBERT_ASAMI_WEEK1_SALT_RECIPES,
} from './week1GuideRecipes';
import type { BrewerPrepMethod } from './BrewerPrepMethodSelector';
import { DeferredPanelBoundary, DeferredPanelFallback } from './components/DeferredPanelBoundary';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { ConcentrateGuidedTour, type ConcentrateTourCloseReason } from './ConcentrateGuidedTour.tsx';
import { GuidedTourIllustration } from './GuidedTourIllustration';
import SaltUnitsExplainer from './SaltUnitsExplainer';
import {
  getCalculatorTourSteps,
  getCalculatorTourLabel,
  getCalculatorTourUpdateSteps,
  hasSeenCalculatorTour,
  rememberCalculatorTour,
  rememberCalculatorTourUpdate,
  type CalculatorTourMode,
} from './calculatorGuidedTour';
import {
  type VolumeUnit,
} from './volumeUnits';
export { US_GALLON_IN_LITERS, type VolumeUnit } from './volumeUnits';
import {
  SimpleMetricCard as SharedSimpleMetricCard,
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
  createWatermancerProfile, findProfileWithSameIons, freeProfileName, loadWatermancerProfiles, nextSavedProfileName,
  saveWatermancerProfiles, WATERMANCER_PROFILES_STORAGE_KEY,
  type IonicTargetValues, type WatermancerProfile, type WatermancerProfileRecipe, type WatermancerRecipeWater,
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
  sameConcentrateRecipeSalts,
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
  isPngImageBytes,
} from './waterRecipeImage';
import { ROBERT_ASAMI_RECIPES, type ExternalRecipe } from './externalRecipes';
import { WATERING_HOLE_WATER_RECIPES, } from './wateringHoleWaterRecipes';
import { LOTUS_RECIPES, lotusIonTargetsExact, lotusIonTargetsForWatermancer } from './lotusRecipes';
import {
  getOptionalSaltRecipes,
  getOptionalSaltSilicaTargetPpm,
} from './optionalSaltRecipes';
import { buildBrewerSaltGroups, } from './brewerSaltGroups';
import { readConcentrateStockRecord, type MassConcentratePlanSnapshot } from './concentrateStockStorage';
import {
  LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
} from './lotusConcentrate';
import { EMPIRICAL_WATERS } from './empiricalWaters';
// Explicit extension: on case-insensitive file systems (Windows, macOS) './WaterMixer'
// would resolve to waterMixer.ts before WaterMixer.tsx.
import type { WaterMixerDatabaseWater, WaterMixerSavedSource } from './WaterMixer.tsx';
import { saltRecipeToWaterMixerSource } from './waterMixerRecipeSources';
import { buildCoffeeWaterOptions } from './coffeeGrading';
import { parseWaterMixerImportText, readWaterMixerImportFile, type ParsedWaterMixerImport, type WaterMixerImportResult } from './waterMixerImport';
import { calculateMixerBlend } from './mixerBlend';
import { saltRecipeFromReview, type ReviewedRecipe } from './recipeDraft';
import { isPictureFile, isWatermancerData, PASTED_TEXT_NAME, recipeTextFromCode, useRecipeDrop } from './recipeImport';
import type { RecipeReviewDialogProps, ReviewDestination } from './RecipeReviewDialog';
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
  watermancerSilicaDropsForTarget,
  watermancerSilicaPpm as calculateWatermancerSilicaPpm,
} from './watermancerSilica';
import { WatermancerIonCoverageBars, type RatioSwapKey, type RecipePickerGroup, OPTIONAL_SALT_RECIPE_PICKER_GROUP, lotusRecipePickerGroup, sortProfilePickerGroups, type WatermancerTargetSourceId, type WatermancerComparisonProfile } from './WatermancerIonProfileCard';
import { volumeUnitShortLabel, formatVolumeValue, num } from './calculatorShared';
export { type SaltRow, mergeRecipeStepTargets, computeModeledTds } from './calculatorShared';
import { type SaltRow, computeModeledTds } from './calculatorShared';
import { BrewerRecipeStepsModal } from './BrewerRecipeStepsModal';
import { LotusDropsCalculator } from './LotusDropsCalculator';
import lotusMarkImage from '@assets/lotus-mark.webp';
import { BottleShelfPanel } from './BottleShelfControls';
import { TasteCupPanel } from './TasteCup';
import type { TasteRecipeInput } from './tasteFeedback';
import { useBottleShelf } from './bottleShelfStore';
import { fmt, } from './calculatorControls';
export { volumeToLiters, litersToVolumeInput } from './calculatorControls';
import { volumeToLiters } from './calculatorControls';
import { WaterPlanManager } from './WaterPlanManager';
import { HardnessBalanceScale, numericIons, } from './calculatorReadings';
import { WatermancerMark, AlchemistMark } from './appMarks';
import { metadataToNumbers, metadataToStrings, COMPARISON_ION_IDS, API_BASE, type CommunityWater, } from './calculatorScreenShared';
import { isCommunityWatersCacheStale, readCommunityWatersCache, writeCommunityWatersCache } from './communityWatersCache';
import { CommunityWatersModal } from './CommunityWatersModal';
import { WatermancerMatchCard } from './WatermancerMatchCard';
import { WatermancerSaltTable } from './WatermancerSaltTable';
import { DeferUntilNear } from './DeferUntilNear';
import { WatermancerRouteCard } from './WatermancerRouteCard';
import { MineralWaterCard } from './MineralWaterCard';
import { BatchVolumeCard } from './BatchVolumeCard';
import { MineralRecipeCard } from './MineralRecipeCard';
import { SIGNATURE_RECIPES, SIGNATURE_RECIPE_PICKER_GROUP, findSignatureRecipe, type SignatureRecipe } from './signatureRecipes';
import { WatermancerTargetSection } from './WatermancerTargetSection';
import { useDialogDismiss } from './useDialogDismiss';
import { type WaterComparisonSource } from './waterComparisonSource';
import type { SaltTableEntry } from './waterComparisonSource';
import { PhoneApp } from './phone/PhoneApp';
import { WhatsNew } from './WhatsNew';
import { choosePhoneView, usePhoneView } from './phone/usePhoneView';
import type { PhoneStudioModel } from './phone/phoneModel';

const Week1Guide = lazy(() => import('./Week1Guide'));
const OPTIONAL_SALT_RECIPES = getOptionalSaltRecipes();
const BUILT_IN_SALT_RECIPES: SaltRecipe[] = [
  ...SIGNATURE_RECIPES,
  ...RECIPES,
  ...ROBERT_ASAMI_WEEK1_SALT_RECIPES,
  ...OPTIONAL_SALT_RECIPES,
];
/**
 * Every built-in recipe whose salts alone make the water, so Concentrates can bottle it.
 * HustinJam's finished waters are left out: their salts sit on top of a bottled base water.
 * Signature recipes also pour a bottled water, so they open from their own note instead.
 */
/** The phone's "Water covers the recipe" switch, kept per device. */
const WATER_COVERS_SALTS_KEY = 'watermancer.phone-water-covers.v1';

const CONCENTRATE_BUILT_IN_RECIPES: SaltRecipe[] = [
  ...BUILT_IN_SALT_RECIPES.filter(recipe => !findSignatureRecipe(recipe.id)),
  ...ROBERT_ASAMI_RECIPES,
];

/** "40 ppm · with Evian": the finished water's strength and the bottled water a signature recipe needs. */
function signatureRecipeHint(value: string): string | undefined {
  const recipe = findSignatureRecipe(value.replace(/^recipe:/, ''));
  if (!recipe?.finishedWaterIons) return undefined;
  const ppm = Object.values(recipe.finishedWaterIons).reduce((total, ion) => total + Number(ion ?? 0), 0);
  const waters = (recipe.sourceWaters?.mineralWaters ?? []).map(water => water.name).filter(Boolean);
  return [`${Math.round(ppm)} ppm`, waters.length ? `with ${waters.join(' + ')}` : ''].filter(Boolean).join(' · ');
}

const WatermancerGuide = lazy(() => import('./WatermancerGuide'));
const WaterMixer = lazy(() => import('./WaterMixer.tsx'));
const TasteFeedbackDialog = lazy(() => import('./TasteFeedbackDialog'));
const RecipeReviewDialog = lazy(() => import('./RecipeReviewDialog'));
const CoffeeGradingTab = lazy(() => import('./CoffeeGradingTab').then(module => ({
  default: module.CoffeeGradingTab,
})));
const IonRatioTable = lazy(() => import('./IonRatioTable').then(module => ({
  default: module.IonRatioTable,
})));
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

function loadWatermancerTargetSource(): WatermancerTargetSourceId {
  try {
    const stored = localStorage.getItem(WATERMANCER_TARGET_SOURCE_STORAGE_KEY);
    if (
      stored === 'none'
      || stored === 'safe-profile'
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
  // Watermancer opens with no target until one is picked (owner's pick, 2026-12-26).
  return 'none';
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

const LOTUS_CALCULATOR_OPEN_KEY = 'watermancer.lotus-calculator-open.v1';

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

const normalizeSaltTarget = (value: string | number): string => {
  const raw = String(value);
  if (!raw.trim()) return '';
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return '';
  return String(Math.max(0, parsed));
};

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
  // Salt tables show the eight core salts until Show all salts is on (owner, 2026-12-27).
  const [showAllSalts, setShowAllSalts] = useState(false);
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
  // The guide day whose recipe card is open.
  const [week1CardRecipe, setWeek1CardRecipe] = useState<Week1Recipe | null>(null);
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
  /** Any recipe card, picture or text fills in one water: its ions, name and readings. */
  const importWaterFile = async (id: string, file: File) => {
    const result = await handleImportMixerRecipeFile(file, 'water');
    if ('cancelled' in result) return;
    if ('error' in result) {
      window.alert(result.error);
      return;
    }
    const water = 'blend' in result
      ? { name: result.blend.name, ions: calculateMixerBlend(result.blend).finalIons, metadata: undefined }
      : result.source;
    updateMineralWater(id, {
      ...(water.name?.trim() ? { name: water.name.trim() } : {}),
      ions: Object.fromEntries(
        Object.entries(water.ions)
          .filter(([, value]) => Number(value) > 0)
          .map(([ion, value]) => [ion, String(Number(Number(value).toFixed(3)))]),
      ) as MineralWaterEntry['ions'],
      metadata: metadataToStrings(water.metadata && Object.fromEntries(
        Object.entries(water.metadata).map(([key, value]) => [key, Number(Number(value).toFixed(2))]),
      )),
      // A different water now: no longer the saved one it may have come from.
      sourceLocalId: undefined,
    });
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
  // The last catalog is kept on the device, so the browser opens at once and refreshes behind it.
  const [initialCommunityCache] = useState(() => readCommunityWatersCache());
  const [communityWaters, setCommunityWaters] = useState<CommunityWater[]>(() => initialCommunityCache?.waters ?? []);
  const communityWatersRef = useRef(communityWaters);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [communityLoadError, setCommunityLoadError] = useState<string | null>(null);
  const [communityWatersLoaded, setCommunityWatersLoaded] = useState(() => Boolean(initialCommunityCache));
  const communityWatersRequestRef = useRef<Promise<CommunityWater[]> | null>(null);
  const communityForegroundRef = useRef(false);
  const [communityShareStatus, setCommunityShareStatus] = useState<Record<string, 'sharing' | 'shared' | 'error' | 'duplicate'>>({});
  const [communitySearch, setCommunitySearch] = useState('');
  const [communitySortIon, setCommunitySortIon] = useState<IonId | 'name'>('magnesium');
  const [communitySortDescending, setCommunitySortDescending] = useState(true);
  const [waterComparisonOpen, setWaterComparisonOpen] = useState(false);
  const [alchemistMineralWaterOpen, setAlchemistMineralWaterOpen] = useState(false);
  const [selectedWaterComparisonKey, setSelectedWaterComparisonKey] = useState('');
  const loadCommunityWaters = useCallback((options?: { background?: boolean; fresh?: boolean }): Promise<CommunityWater[]> => {
    const background = options?.background === true;
    // Only show "Loading…" when there is nothing saved to show meanwhile.
    const showLoading = !background && communityWatersRef.current.length === 0;
    if (!background) communityForegroundRef.current = true;
    if (communityWatersRequestRef.current && !options?.fresh) {
      if (showLoading) setCommunityLoading(true);
      return communityWatersRequestRef.current;
    }
    const request = (async () => {
      if (showLoading) setCommunityLoading(true);
      try {
        if (!navigator.onLine) throw new Error('Offline');
        // A fresh load (right after sharing) skips the CDN's one-minute copy so the new water shows.
        const resp = await fetch(`${API_BASE}/api/waters${options?.fresh ? `?fresh=${Date.now()}` : ''}`);
        if (!resp.ok) throw new Error(`Water catalog request failed (${resp.status})`);
        const data = await resp.json();
        const waters = Array.isArray(data.waters) ? data.waters as CommunityWater[] : [];
        communityWatersRef.current = waters;
        setCommunityWaters(waters);
        writeCommunityWatersCache(waters);
        setCommunityLoadError(null);
        setCommunityWatersLoaded(true);
        return waters;
      } catch {
        if (communityWatersRef.current.length > 0) return communityWatersRef.current;
        if (communityForegroundRef.current) {
          setCommunityLoadError(navigator.onLine
            ? 'The community water catalog is unavailable right now.'
            : 'Connect to the internet to browse community waters.');
          setCommunityWatersLoaded(true);
        }
        return [];
      }
      finally {
        communityForegroundRef.current = false;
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
  // Fetch the catalog quietly a few seconds after start when the saved copy is missing or old,
  // so the first open is instant too.
  useEffect(() => {
    if (!isCommunityWatersCacheStale(initialCommunityCache)) return;
    const timer = window.setTimeout(() => {
      if (navigator.onLine) void loadCommunityWaters({ background: true });
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [initialCommunityCache, loadCommunityWaters]);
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
  const [appTab, setAppTab] = useState<AppTab>(resume?.tab ?? 'calculator');
  const previousTab = useRef(appTab);
  useEffect(() => {
    if (previousTab.current !== appTab && window.matchMedia('(max-width: 1023px)').matches) {
      window.scrollTo({ top: 0 });
    }
    previousTab.current = appTab;
  }, [appTab]);
  const [calculatorMode, setCalculatorMode] = useState<CalculatorMode>(() => loadCalculatorMode());
  // Lotus drops is its own calculator, shown in place of the mode's body; the mode stays as it was.
  const [lotusCalculatorOpen, setLotusCalculatorOpen] = useState(() => {
    try {
      return localStorage.getItem(LOTUS_CALCULATOR_OPEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(LOTUS_CALCULATOR_OPEN_KEY, lotusCalculatorOpen ? '1' : '0');
    } catch {
      /* ignore quota / privacy mode errors */
    }
  }, [lotusCalculatorOpen]);
  const [calculatorTourMode, setCalculatorTourMode] = useState<CalculatorTourMode | null>(null);
  // True while showing only the steps added since this person last took the tour.
  const [calculatorTourUpdateOnly, setCalculatorTourUpdateOnly] = useState(false);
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
  const updateDiySingleSaltDropTargets = useCallback((diySingleSaltDropTargets: NonNullable<ConcentrateWorkspaceStateV1['diySingleSaltDropTargets']>) => {
    updateConcentrateWorkspaceState(previous => ({ ...previous, diySingleSaltDropTargets }));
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
  const [showWatermancerAllSalts, setShowWatermancerAllSalts] = useState(false);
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
  // Picking a recipe with only ion targets runs Find the best match by itself (owner, 2026-12-27).
  const watermancerAutoMatchSourceRef = useRef<WatermancerTargetSourceId | null>(null);
  const [watermancerAutoMatchRequest, setWatermancerAutoMatchRequest] = useState(0);
  // Set for one automatic match, which starts from every salt: keep only the salts it doses.
  const watermancerTrimNextMatchRef = useRef(false);
  const [watermancerActionRunning, setWatermancerActionRunning] = useState(false);
  const [watermancerActionMessage, setWatermancerActionMessage] = useState<string | null>(null);
  const watermancerActionBusyRef = useRef(false);
  const watermancerActionGenerationRef = useRef(0);
   const [watermancerDoseOverridesMg, setWatermancerDoseOverridesMg] = useState<Record<string, number>>({});
  // Adjusted doses the user locked in: Find the best match keeps these and may replace every other dose.
  const [watermancerLockedDoseSaltIds, setWatermancerLockedDoseSaltIds] = useState<string[]>([]);
  const toggleWatermancerDoseLock = (saltId: string) => setWatermancerLockedDoseSaltIds(current => (
    current.includes(saltId) ? current.filter(id => id !== saltId) : [...current, saltId]
  ));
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
  // The phone's "Water covers the recipe". Off by default (owner, 2027-01-02): a mineral water is part of the
  // recipe, the salts go in as written and purified water makes up the rest. On: the salts are cut back by what
  // the water brings, as in Alchemist. Picking a recipe that carries waters sets it to how that recipe was made.
  const [waterCoversSalts, setWaterCoversSaltsState] = useState(() => {
    try {
      return localStorage.getItem(WATER_COVERS_SALTS_KEY) === 'on';
    } catch {
      return false;
    }
  });
  const setWaterCoversSalts = (on: boolean) => {
    setWaterCoversSaltsState(on);
    try {
      localStorage.setItem(WATER_COVERS_SALTS_KEY, on ? 'on' : 'off');
    } catch {
      // Storage unavailable: the switch still works for this visit.
    }
  };
  // The saved recipe the current salts were edited from, so Save can offer to update it (owner, 2026-12-27).
  const [recipeEditedFromId, setRecipeEditedFromId] = useState<string | null>(null);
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
  // Signature recipes only, for now: their recipe steps offer a saved My bottles concentrate in place of the salts.
  const { bottles: shelfBottles } = useBottleShelf();
  // A signature recipe picked in Alchemist (the phone's mode): its salts are weighed exactly as written, on top of
  // its bottled water, never cut back for what that water brings (docs/decisions/signature-recipes.md).
  const pinnedSignatureRecipe = showAlchemist ? findSignatureRecipe(activeRecipeId) : undefined;
  const signatureRecipeStepsBottles = (showWatermancer
    && watermancerTargetSource.startsWith('recipe:')
    && findSignatureRecipe(watermancerTargetSource.slice('recipe:'.length)))
    || pinnedSignatureRecipe
    ? shelfBottles
    : undefined;
  const showRecipeMode = showBrewer || showAlchemist;
  const currentCalculatorTourMode: CalculatorTourMode | null = lotusCalculatorOpen
    ? 'lotus'
    : showBrewer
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
      setCalculatorTourUpdateOnly(false);
      setCalculatorTourMode(currentCalculatorTourMode);
    } else if (getCalculatorTourUpdateSteps(currentCalculatorTourMode).length > 0) {
      setCalculatorTourUpdateOnly(true);
      setCalculatorTourMode(currentCalculatorTourMode);
    }
  }, [appTab, currentCalculatorTourMode]);
  const saltTableEntries = useMemo(() => {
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
    setNerdLevel(level);
  };
  const handleCalculatorModeChange = (mode: CalculatorMode) => {
    handleNerdLevelChange(mode === 'watermancer' ? 'watermancer' : 'alchemist');
    setCalculatorMode(mode);
    setLotusCalculatorOpen(false);
    setAppTab('calculator');
  };
  const openLotusCalculator = () => {
    setLotusCalculatorOpen(true);
    setAppTab('calculator');
  };
  // Phones get the phone studio (src/phone), which is Alchemist mode: salts plus mineral water.
  const phoneView = usePhoneView();
  useEffect(() => {
    if (phoneView.active && calculatorMode !== 'alchemist') handleCalculatorModeChange('alchemist');
    // Only entering the phone view, or a recipe that moved the calculator to another mode, matters here.
  }, [phoneView.active, calculatorMode]); // eslint-disable-line react-hooks/exhaustive-deps
  // Salts weighed as written, on top of the mineral water (never cut back for it): a signature recipe always, and
  // any recipe on the phone unless "Water covers the recipe" is on. The full site's Alchemist keeps cutting back.
  const saltsOnTopOfWater = showAlchemist && (Boolean(pinnedSignatureRecipe) || (phoneView.active && !waterCoversSalts));
  const closeCalculatorTour = (reason: ConcentrateTourCloseReason) => {
    if (reason === 'skip' && calculatorTourMode) {
      if (calculatorTourUpdateOnly) rememberCalculatorTourUpdate(calculatorTourMode);
      else rememberCalculatorTour(calculatorTourMode);
    }
    setCalculatorTourMode(null);
    window.requestAnimationFrame(() => calculatorTourTriggerRef.current?.focus({ preventScroll: true }));
  };
  const finishCalculatorTour = () => {
    if (calculatorTourMode) {
      if (calculatorTourUpdateOnly) rememberCalculatorTourUpdate(calculatorTourMode);
      else rememberCalculatorTour(calculatorTourMode);
    }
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
      setWatermancerTargetSource('none');
    }
  }, [savedRecipes, watermancerTargetSource, wmProfiles]);

  /** A recipe that lists its waters, as the waters and salt weights to put in the workspace. */
  const watermancerRecipeFromSaltRecipe = (recipe: SaltRecipe | undefined): WatermancerProfileRecipe | undefined => {
    const waters = recipe?.sourceWaters;
    const batchLiters = num(waters?.liters ?? '');
    if (!recipe || !waters || !(batchLiters > 0)) return undefined;
    const salts: WatermancerProfileRecipe['salts'] = {};
    for (const [saltId, entry] of Object.entries(recipe.salts)) {
      const salt = SALTS.find(item => item.id === saltId);
      const form = salt?.hydrationForms[entry.formIdx];
      const mgPerLiter = num(entry.target);
      // Salt targets are mg/L of the anhydrous salt; the scale weighs the form in use.
      if (salt && form && mgPerLiter > 0) {
        salts[saltId] = { mg: mgPerLiter * batchLiters * form.molarMass / salt.anhydrousMass, formIdx: entry.formIdx };
      }
    }
    const toWater = (water: RecipeWaterSource): WatermancerRecipeWater => ({
      id: newMwId(),
      name: water.name,
      ions: Object.fromEntries(Object.entries(water.ions).flatMap(([id, value]) => value === undefined ? [] : [[id, value]])),
      metadata: Object.fromEntries(Object.entries(water.metadata).flatMap(([key, value]) => value === undefined ? [] : [[key, value]])),
      volumeMl: water.volumeMl,
      ...(water.sourceLocalId ? { sourceLocalId: water.sourceLocalId } : {}),
    });
    return {
      liters: waters.liters,
      volumeUnit: waters.volumeUnit,
      mineralWaters: waters.mineralWaters.map(toWater),
      additionWaters: waters.additionWaters.map(toWater),
      salts,
    };
  };
  /** Puts back the waters and salts a profile was saved from, at the amounts they had. */
  const restoreWatermancerProfileRecipe = (recipe: WatermancerProfileRecipe) => {
    const toEntry = (water: WatermancerRecipeWater): MineralWaterEntry => ({
      ...water,
      ions: { ...water.ions },
      metadata: { ...water.metadata },
    });
    const salts = Object.entries(recipe.salts).filter(([id]) => SALTS.some(salt => salt.id === id));
    setLiters(recipe.liters);
    setVolumeUnit(recipe.volumeUnit);
    setMineralWaters(recipe.mineralWaters.map(toEntry));
    setAdditionWaters(recipe.additionWaters.map(toEntry));
    setRows(previous => SALTS.map((salt, index) => {
      const row = previous[index] ?? { target: '', formIdx: salt.defaultFormIdx ?? 0 };
      const dose = recipe.salts[salt.id];
      return dose
        ? { ...row, formIdx: Math.min(dose.formIdx, Math.max(salt.hydrationForms.length - 1, 0)) }
        : row;
    }));
    setWatermancerUsedSaltIds(salts.map(([id]) => id));
    setWatermancerDoseOverridesMg(Object.fromEntries(salts.map(([id, dose]) => [id, dose.mg])));
    setWatermancerLockedDoseSaltIds([]);
    setWatermancerDoseInputDrafts({});
    setWatermancerSilicaTargetEnabled(false);
    setWatermancerSilicaDrops(recipe.silicaDrops ?? 0);
  };
  const handleWatermancerTargetSourceChange = (
    source: WatermancerTargetSourceId,
    options?: { restoreRecipe?: boolean },
  ) => {
    enterWatermancerManualMode();
    if (watermancerActionBusyRef.current) {
      // A new pick drops a search still running for the last one, quietly.
      watermancerActionGenerationRef.current += 1;
      watermancerActionBusyRef.current = false;
      setWatermancerBestMatchRunning(false);
      setWatermancerActionRunning(false);
    }
    setWatermancerTargetOverride(null);
    setWatermancerImportedRecipeName(null);
    setWatermancerTargetSource(source);
    const recipe = !options?.restoreRecipe
      ? undefined
      : source.startsWith('saved:')
        ? wmProfiles.find(profile => profile.id === source.slice('saved:'.length))?.recipe
        : source.startsWith('recipe:')
          ? watermancerRecipeFromSaltRecipe(
            [...BUILT_IN_SALT_RECIPES, ...savedRecipes].find(item => item.id === source.slice('recipe:'.length)),
          )
          : undefined;
    if (recipe) restoreWatermancerProfileRecipe(recipe);
    // No saved waters or salts to bring back: let the match pick salts and use the waters already added.
    const autoMatch = Boolean(options?.restoreRecipe) && !recipe && source !== 'none' && source !== 'salt-table';
    watermancerAutoMatchSourceRef.current = autoMatch ? source : null;
    if (autoMatch) {
      // The match chooses from the salts on show (the eight core salts, or all with Show all salts on) and keeps
      // only the ones it doses. Salts left ticked by the last recipe don't limit it (owner, 2026-12-27).
      watermancerTrimNextMatchRef.current = true;
      setWatermancerUsedSaltIds(
        SALTS.filter(salt => showWatermancerAllSalts || CORE_SALT_IDS.has(salt.id)).map(salt => salt.id),
      );
      setWatermancerAutoMatchRequest(current => current + 1);
    }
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
      setWatermancerTargetSource('none');
      setWatermancerTargetOverride(null);
    }
  };

  const L = num(liters);
  const batchMl = L * 1000;
  // Clearing the field or typing "0." must not erase the recipe being resized.
  const lastBatchLiters = useRef(L);
  const changeBatchVolume = (value: string) => {
    setLiters(value);
    // Watermancer, and salts on top of the water, keep the waters in step with the batch: the water stays the same.
    if (!showWatermancer && !saltsOnTopOfWater) return;
    const nextLiters = num(value);
    const previousLiters = L || lastBatchLiters.current;
    lastBatchLiters.current = nextLiters || previousLiters;
    if (!previousLiters || !nextLiters || previousLiters === nextLiters) return;

    // Suggested doses are already per litre. Only the physical amounts need scaling.
    if (showWatermancer) enterWatermancerManualMode();
    const factor = nextLiters / previousLiters;
    const scaleWaters = (waters: MineralWaterEntry[]) => waters.map(water => {
      const ml = num(water.volumeMl);
      return ml > 0 ? { ...water, volumeMl: String(ml * factor) } : water;
    });
    setMineralWaters(scaleWaters);
    setAdditionWaters(scaleWaters);
    if (!showWatermancer) return;
    setWatermancerDoseOverridesMg(current => Object.fromEntries(
      Object.entries(current).map(([id, mg]) => [id, mg * factor]),
    ));
  };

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
    if (recipe.liters && Number.isFinite(recipe.liters) && recipe.liters > 0) {
      setLiters(String(Number(recipe.liters.toFixed(3))));
    }
    setRows(SALTS.map(salt => ({
      target: recipe.targets[salt.id] ? String(recipe.targets[salt.id]) : '',
      formIdx: recipe.formIdx[salt.id] ?? salt.defaultFormIdx ?? 0,
    })));
  };
  // Opens Concentrates > DIY > From a recipe with a Week 1 day ready to bottle.
  const handleMakeWeek1Concentrate = (recipe: Week1Recipe) => {
    const salts = Object.fromEntries(Object.entries(recipe.targets)
      .filter(([, target]) => target > 0)
      .map(([saltId, target]) => [saltId, {
        target: String(target),
        formIdx: recipe.formIdx[saltId] ?? SALTS.find(salt => salt.id === saltId)?.defaultFormIdx ?? 0,
      }]));
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      selectedGoal: 'diy',
      diyMode: 'recipe',
      diyRecipe: {
        selectedRecipeId: null,
        handoff: { name: recipe.name ?? 'Week 1 recipe', salts, finalLiters: 1 },
        plan: null,
      },
    }));
    setConcentrateSnapshot(previous => ({ ...previous, recipeConcentratePlan: null }));
    setAppTab('concentrates');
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
  const [recipeReview, setRecipeReview] = useState<{
    source: RecipeReviewDialogProps['source'];
    /** Restores the recipe from a QR code's text. True when it worked. */
    onCode?: (text: string) => boolean;
    /** Set when the Mixer, or a water being filled in, is waiting for the recipe. */
    finish?: (result: WaterMixerImportResult) => void;
    destination?: 'mixer' | 'water';
  } | null>(null);
  const [droppedMixerFile, setDroppedMixerFile] = useState<File | null>(null);
  const handleImportMixerRecipeFile = useCallback(async (
    file: File,
    destination: 'mixer' | 'water' = 'mixer',
  ): Promise<WaterMixerImportResult> => {
    const toResult = (parsed: ParsedWaterMixerImport): WaterMixerImportResult => {
      if (parsed.kind === 'error') return { error: parsed.message };
      if (parsed.kind === 'blend') return { blend: parsed.blend, provenance: parsed.provenance };
      if (parsed.kind === 'source') return { source: parsed.source, provenance: parsed.provenance };
      return { source: waterPlanToMixerSource(parsed.plan, mixerCatalogWaters) };
    };
    const parsed = await readWaterMixerImportFile(file);
    if (parsed.kind !== 'unread') return toResult(parsed);
    return new Promise(resolve => setRecipeReview({
      source: parsed.text === undefined ? { picture: file } : { text: parsed.text },
      onCode: text => {
        const coded = parseWaterMixerImportText(text);
        if (coded.kind === 'error') return false;
        resolve(toResult(coded));
        return true;
      },
      finish: resolve,
      destination,
    }));
  }, [mixerCatalogWaters]);
  const allRecipesForWatermancer = useMemo(
    () => [...BUILT_IN_SALT_RECIPES, ...savedRecipes],
    [savedRecipes],
  );
  // The finished-water ions of a recipe picker value, or null for a value no list knows.
  const resolveRecipeSourceIons = useCallback((source: string): Partial<Record<IonId, number>> | null => {
    if (source.startsWith('profile:')) {
      const pId = source.slice('profile:'.length);
      const p = profiles.find(item => item.id === pId);
      if (p) return Object.fromEntries(
        ACTIVE_ION_IDS.map(id => [id, p.ranges[id].greenMax]),
      ) as Partial<Record<IonId, number>>;
    }
    if (source.startsWith('recipe:')) {
      const recipeId = source.slice('recipe:'.length);
      const recipe = allRecipesForWatermancer.find(item => item.id === recipeId);
      return recipe ? ionTotalsForSaltRecipe(recipe) : {};
    }
    if (source.startsWith('external:')) {
      const recipeId = source.slice('external:'.length);
      const recipe = ROBERT_ASAMI_RECIPES.find(item => item.id === recipeId);
      return recipe ? ionTotalsForSaltRecipe(recipe) : {};
    }
    if (source.startsWith('watering-hole:')) {
      const recipeId = source.slice('watering-hole:'.length);
      return WATERING_HOLE_WATER_RECIPES.find(item => item.id === recipeId)?.finishedWaterIons ?? {};
    }
    if (source.startsWith('lotus:')) {
      const recipeId = source.slice('lotus:'.length);
      const recipe = LOTUS_RECIPES.find(item => item.id === recipeId);
      return recipe ? lotusIonTargetsForWatermancer(recipe) : {};
    }
    if (source.startsWith('reference:')) {
      const referenceId = source.slice('reference:'.length);
      return EMPIRICAL_WATERS.find(item => item.id === referenceId)?.ions ?? {};
    }
    if (source.startsWith('saved:')) {
      const pId = source.slice('saved:'.length);
      const p = wmProfiles.find(item => item.id === pId);
      if (p) return p.targets;
    }
    return null;
  }, [allRecipesForWatermancer, profiles, wmProfiles]);
  // Lotus's own recipes match from their published inputs, not the whole-mg/L table, so they come out exact.
  const resolveLotusTargetIons = useCallback((source: string): Partial<Record<IonId, number>> => {
    const lotusRecipe = source.startsWith('lotus:')
      ? LOTUS_RECIPES.find(item => item.id === source.slice('lotus:'.length))
      : undefined;
    if (lotusRecipe) return lotusIonTargetsExact(lotusRecipe.publishedInputs);
    return resolveRecipeSourceIons(source) ?? {};
  }, [resolveRecipeSourceIons]);
  const watermancerIonTargets = useMemo<Partial<Record<IonId, number>>>(() => {
    if (watermancerTargetOverride) return watermancerTargetOverride;
    if (watermancerTargetSource === 'none') return {};
    if (watermancerTargetSource === 'salt-table') return saltOnlyIons;
    return resolveRecipeSourceIons(watermancerTargetSource) ?? Object.fromEntries(
      ACTIVE_ION_IDS.map(id => [id, AIKI_DEFAULT_PROFILE.ranges[id].greenMax]),
    ) as Partial<Record<IonId, number>>;
  }, [resolveRecipeSourceIons, saltOnlyIons, watermancerTargetOverride, watermancerTargetSource]);
  const watermancerEffectiveIonTargets = useMemo(
    () => scaleWatermancerTargets(watermancerIonTargets, watermancerStrengthPercent),
    [watermancerIonTargets, watermancerStrengthPercent],
  );
  const watermancerHasTarget = watermancerTargetSource !== 'none'
    || ACTIVE_ION_IDS.some(id => (watermancerIonTargets[id] ?? 0) > 0);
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
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (anchor) {
      const dock = document.querySelector<HTMLElement>('[aria-label="Current ion readings"]');
      const dockIsPinned = dock && getComputedStyle(dock).position === 'fixed';
      const visibleBottom = dockIsPinned
        ? Math.min(window.innerHeight, dock.getBoundingClientRect().top) - 12
        : window.innerHeight - 16;
      const visibleTop = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 8) + 8;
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
        behavior,
      });
    } else {
      stage.scrollIntoView({ behavior, block: 'start' });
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
    const trimUnusedSalts = watermancerTrimNextMatchRef.current;
    watermancerTrimNextMatchRef.current = false;
    if (!beginWatermancerAction()) return;
    watermancerMatchModeRef.current = 'automatic';
    setWatermancerMatchMode('automatic');
    setWatermancerManualRoute(null);
    setWatermancerAppliedBestMatchRoute(null);
    setWatermancerBestMatchRunning(true);
    setWatermancerBestMatchMessage(null);
    const actionGeneration = watermancerActionGenerationRef.current;
    // An adjusted dose is only a starting point: the sweep may replace it unless the user locked it.
    const bestMatchPlan = cloneWatermancerPlan(watermancerPlan);
    bestMatchPlan.fixedSaltDoses = Object.fromEntries(
      Object.entries(bestMatchPlan.fixedSaltDoses).filter(([saltId]) => watermancerLockedDoseSaltIds.includes(saltId)),
    );
    const snapshot = {
      plan: bestMatchPlan,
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
        handleUseWatermancerBestMatch(bestMatchPreview, trimUnusedSalts);
      }).catch(error => {
        if (error instanceof Error && error.message === 'Watermancer solve superseded.') return;
        setWatermancerBestMatchPreview(null);
        setWatermancerBestMatchMessage('The best-match search could not finish. Please try again.');
      }).finally(() => {
        // A newer search took over (a quick second pick, a mode change or Reset): leave its state alone.
        if (actionGeneration !== watermancerActionGenerationRef.current) return;
        setWatermancerBestMatchRunning(false);
        finishWatermancerActionAfterPaint();
      });
  };
  const handleUseWatermancerBestMatch = (
    previewOverride?: WatermancerBestMatchPreview,
    trimUnusedSalts = false,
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
    if (trimUnusedSalts) {
      const dosedSaltIds = route.plan.selectedSalts.filter(saltId => (
        (route.saltTargets[saltId] ?? 0) > 0.000001 || (route.plan.fixedSaltDoses[saltId] ?? 0) > 0
      ));
      if (dosedSaltIds.length > 0) route.plan = { ...route.plan, selectedSalts: dosedSaltIds };
    }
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
    const source = watermancerAutoMatchSourceRef.current;
    watermancerAutoMatchSourceRef.current = null;
    if (!source || source !== watermancerTargetSource || !showWatermancer || !watermancerHasTarget) return;
    if (watermancerActionBusyRef.current) {
      // A quick second pick: drop the search still running for the last recipe and start this one.
      watermancerActionGenerationRef.current += 1;
      watermancerActionBusyRef.current = false;
    }
    handleFindBestWatermancerMatch();
    // Runs once per pick, after the new targets have rendered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watermancerAutoMatchRequest]);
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
  /** The waters and salts in the Watermancer mix now, kept with a profile saved from it. */
  const captureWatermancerRecipe = (): WatermancerProfileRecipe | undefined => {
    const salts: WatermancerProfileRecipe['salts'] = {};
    SALTS.forEach((salt, index) => {
      if (!watermancerUsedSaltIds.includes(salt.id)) return;
      const formIdx = rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0;
      const form = salt.hydrationForms[formIdx];
      const mgPerLiter = Number(activeWatermancerSaltTargets[salt.id] ?? 0);
      if (!form || !(mgPerLiter > 0) || !(L > 0)) return;
      // Salt targets are mg/L of the anhydrous salt; the scale weighs the form in use.
      salts[salt.id] = { mg: mgPerLiter * L * form.molarMass / salt.anhydrousMass, formIdx };
    });
    const toWater = (entry: MineralWaterEntry): WatermancerRecipeWater => ({
      id: entry.id,
      name: entry.name,
      ions: Object.fromEntries(Object.entries(entry.ions).map(([id, value]) => [id, String(value ?? '')])),
      metadata: Object.fromEntries(Object.entries(entry.metadata).map(([key, value]) => [key, String(value ?? '')])),
      volumeMl: entry.volumeMl,
      ...(entry.sourceLocalId ? { sourceLocalId: entry.sourceLocalId } : {}),
    });
    const silicaDrops = watermancerSilicaDrops > 0 ? watermancerSilicaDrops : 0;
    if (!mineralWaters.length && !additionWaters.length && !Object.keys(salts).length && !silicaDrops) return undefined;
    return {
      liters,
      volumeUnit,
      mineralWaters: mineralWaters.map(toWater),
      additionWaters: additionWaters.map(toWater),
      salts,
      ...(silicaDrops ? { silicaDrops } : {}),
    };
  };
  const openRecipeSteps = useCallback(() => {
    setRecipeStepsPromptDismissed(true);
    setShowBrewerSteps('dry');
  }, []);
  // On phones the pinned compact readings dock carries the Recipe steps button.
  const watermancerDockHoldsRecipeSteps = Boolean(
    showWatermancer && activeWatermancerRoute
      && watermancerReadingsView === 'compact' && watermancerCompactFollowEnabled,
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
    const nextMg = Math.max(0, currentMg + deltaMg);
    // + turns an unused salt on; stepping down to 0 turns it back to Not used (owner, 2026-12-27).
    if (nextMg > 0) {
      setWatermancerUsedSaltIds(current => (current.includes(saltId) ? current : [...current, saltId]));
      setWatermancerDoseOverridesMg(current => ({ ...current, [saltId]: nextMg }));
      return;
    }
    setWatermancerUsedSaltIds(current => current.filter(id => id !== saltId));
    setWatermancerDoseOverridesMg(current => {
      const next = { ...current };
      delete next[saltId];
      return next;
    });
    setWatermancerLockedDoseSaltIds(current => current.filter(id => id !== saltId));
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
    setWatermancerLockedDoseSaltIds([]);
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
   const buildSuggestedSaltTargets = (
     currentBottledIons: Record<IonId, number>,
     waterIsPresent = hasMineralWater,
     // A what-if recipe (salt id -> target); omitted, the rows on screen.
     rowTargets?: Record<string, number>,
   ) => {
    const targets: Record<string, number> = {};
     SALTS.forEach((salt, i) => { targets[salt.id] = rowTargets ? rowTargets[salt.id] ?? 0 : num(safeRows[i].target); });
     const recipeIons = rowTargets ? computeIonTotals(rowTargets, {}, 1) : saltOnlyIons;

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
      const originalSulfateTarget = rowTargets ? rowTargets.mgso4 ?? 0 : num(rows[SALTS.findIndex(s => s.id === 'mgso4')]?.target);
      const originalChlorideTarget = rowTargets ? rowTargets.mgcl2 ?? 0 : num(rows[SALTS.findIndex(s => s.id === 'mgcl2')]?.target);
      const originalSulfateMg = originalSulfateTarget * sulfateFraction;
      const originalChlorideMg = originalChlorideTarget * chlorideFraction;
      const originalMgTotal = originalSulfateMg + originalChlorideMg;
      const remainingMagnesium = Math.max(
        (recipeIons?.magnesium ?? 0) - (currentBottledIons?.magnesium ?? 0),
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
         (recipeIons.bicarbonate ?? 0) - (currentBottledIons.bicarbonate ?? 0),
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
     () => (saltsOnTopOfWater ? saltTargets : buildSuggestedSaltTargets(bottledIons)),
     [rows, magnesiumPreference, saltOnlyIons, bottledIons, hasMineralWater, saltsOnTopOfWater, saltTargets],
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
  const sodiumCorrectionTarget = hasMineralWater && sodiumCorrectionAllowed && !saltsOnTopOfWater && (showAlchemist || sodiumCorrectionOn)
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
  // Direct dose (mg) is what gets weighed, so with mineral water it sets the water-adjusted dose,
  // not the recipe target: find the recipe target whose adjusted dose is the typed one.
  const alchemistDirectDoseRecipeTarget = (saltId: string, dosingTarget: number) => {
    if (!showAlchemist || !hasMineralWater || !(dosingTarget > 0)) return dosingTarget;
    const dosingAt = (recipeTarget: number) => {
      const recipe = { ...saltTargets, [saltId]: recipeTarget };
      const suggested = buildSuggestedSaltTargets(bottledIons, true, recipe);
      if (saltId !== 'nacl') return suggested[saltId] ?? 0;
      const sodiumGap = Math.max(
        (computeIonTotals(recipe, {}, 1).sodium ?? 0) - (computeIonTotals(suggested, combinedBottledIons, dil).sodium ?? 0),
        0,
      );
      return (suggested.nacl ?? 0) + computeNaClTargetForSodiumGap(sodiumGap);
    };
    let high = Math.max(dosingTarget, saltTargets[saltId] ?? 0, 1);
    for (let step = 0; step < 60 && dosingAt(high) < dosingTarget; step += 1) high *= 2;
    if (dosingAt(high) < dosingTarget) return dosingTarget;
    let low = 0;
    for (let step = 0; step < 60; step += 1) {
      const middle = (low + high) / 2;
      if (dosingAt(middle) >= dosingTarget) high = middle;
      else low = middle;
    }
    return high;
  };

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
  // The water Brewer and Alchemist actually make: the salt recipe, or with mineral water the cut-back salts
  // plus that water (see docs/decisions/base-water-final-mixture.md). Never the full recipe on top of the water.
  const recipeModeTasteIons = hasMineralWater ? suggestedIonTotals : saltOnlyIons;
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
  const coffeeWaterOptions = useMemo(() => {
    const waterSource = (sourceId: string, name: string) => ({ sourceId, name });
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
      waterSource('alchemist:setup:current', 'Current setup'),
      ...eligibleProfiles.map(profile => waterSource(`alchemist:${profile.id}`, profile.name)),
      ...savedRecipes.map(recipe => waterSource(`alchemist:recipe:saved:${recipe.id}`, `Recipe · ${recipe.name}`)),
      ...RECIPES.map(recipe => waterSource(`alchemist:recipe:builtin:${recipe.id}`, recipeName(recipe))),
      ...externalTastingRecipes.map(recipe => waterSource(`alchemist:external:${recipe.id}`, recipe.name)),
    ];
    const watermancerSources = [
      waterSource('safe-profile', `${AIKI_DEFAULT_PROFILE.name} safe profile`),
      waterSource('salt-table', 'Current salt table'),
      waterSource('watermancer:sensory-profile', WATERMANCER_SENSORY_PROFILE.name),
      ...wmProfiles.map(profile => waterSource(`saved:${profile.id}`, `Profile · ${profile.name}`)),
      ...savedRecipes.map(recipe => waterSource(`watermancer:recipe:saved:${recipe.id}`, `Recipe · ${recipe.name}`)),
      ...RECIPES.map(recipe => waterSource(`watermancer:recipe:builtin:${recipe.id}`, recipeName(recipe))),
      ...eligibleProfiles.map(profile => waterSource(
        `watermancer:profile:${profile.id}`,
        profile.name
          .replace(/^Empirical Water — /, '')
          .replace(/ ionic profile$/, ''),
      )),
      ...externalTastingRecipes.map(recipe => waterSource(`watermancer:external:${recipe.id}`, recipe.name)),
      ...WATERING_HOLE_WATER_RECIPES.map(recipe => waterSource(`watermancer:watering-hole:${recipe.id}`, recipe.name)),
      ...LOTUS_RECIPES.map(recipe => waterSource(`watermancer:lotus:${recipe.id}`, recipe.name)),
    ];
    return buildCoffeeWaterOptions(alchemistSources, watermancerSources);
  }, [profiles, wmProfiles, savedRecipes]);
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
  // ── Reset state ────────────────────────────────────
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showWatermancerResetConfirm, setShowWatermancerResetConfirm] = useState(false);
  const resetDialogRef = useDialogDismiss<HTMLDivElement>(showResetConfirm, () => setShowResetConfirm(false));
  const watermancerResetDialogRef = useDialogDismiss<HTMLDivElement>(showWatermancerResetConfirm, () => setShowWatermancerResetConfirm(false));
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
    setRecipeEditedFromId(null);
    setExternalRecipeId('custom');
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
    setWatermancerLockedDoseSaltIds([]);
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
    setRecipeEditedFromId(null);
    setExternalRecipeId('custom');
    setMagnesiumPreference('original');
     setWatermancerTargetOverride(null);
     setWatermancerTargetSource('none');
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
    setWatermancerLockedDoseSaltIds([]);
    setSodiumCorrectionOn(false);
    setWaterComparisonOpen(false);
    setSelectedWaterComparisonKey('');
    setShowWatermancerResetConfirm(false);
  };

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
  // Concentrates lists the same salt recipes as the mineral recipe picker, by plain recipe id.
  const concentrateRecipePickerGroups: RecipePickerGroup[] = mineralRecipePickerGroups
    .filter(group => group.label !== 'Current setup')
    .map(group => ({
      ...group,
      options: group.options.map(option => ({ ...option, value: option.value.replace(/^(recipe|external):/, '') })),
    }));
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
    if (watermancerTargetSource === 'none') return 'No target';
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
  const [tasteFeedback, setTasteFeedback] = useState<TasteRecipeInput | null>(null);
  const openTasteFeedback = () => {
    const unnamed = showWatermancer
      ? !watermancerImportedRecipeName && ['none', 'salt-table'].includes(watermancerTargetSource)
      : displayedRecipeName === 'Custom';
    setTasteFeedback({
      name: unnamed ? '' : recipeStepsProfileName,
      batchMl,
      waters: showBrewer ? [] : [...mineralWaters, ...additionWaters],
      watermancer: showWatermancer,
      rows: safeRows,
      targets: showWatermancer ? activeWatermancerSaltTargets : alchemistDosingSaltTargets,
      silicaDrops: showWatermancer ? watermancerSilicaDrops : 0,
      finalIons: showWatermancer ? watermancerCurrentFinalIons : recipeModeTasteIons,
    });
  };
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
    if (recipe.sourceWaters) {
      setWaterCoversSalts(recipe.sourceWaters.waterCoversSalts ?? true);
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
    setRecipeEditedFromId(null);
    if (value.startsWith('external:')) {
      applyExternalRecipe(value.slice('external:'.length));
      return;
    }
    applyRecipe(value.startsWith('recipe:') ? value.slice('recipe:'.length) : value);
  };

  const buildCurrentSalts = (liveTargets?: Record<string, number>) =>
    buildSaltRecipeEntries(safeRows, liveTargets);

  // The same salts the table and recipe steps weigh: Watermancer's live route, otherwise the
  // recipe less what the configured mineral water already supplies (Brewer has no water).
  const activeConcentrateSaltTargets = showWatermancer
    ? activeWatermancerSaltTargets
    : alchemistDosingSaltTargets;

  /**
   * Hands the current recipe to Concentrates. A recipe whose salts and forms are unchanged keeps
   * the bottle already set up there, so a visit never swaps it for the default strength.
   */
  const handleOpenConcentrateFromCurrentRecipe = ({ fromTab = false }: { fromTab?: boolean } = {}) => {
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
    const waterNames = hasMineralWater
      ? [...mineralWaters, ...additionWaters]
        .filter(entry => num(entry.volumeMl) > 0)
        .map(entry => entry.name.trim())
        .filter(Boolean)
      : [];
    const baseName = displayedRecipeName === 'Custom' ? 'Current recipe' : displayedRecipeName;
    const handoff: ConcentrateRecipeHandoff = {
      // Salts for use with a mineral water only make the recipe together with that water.
      name: waterNames.length > 0 ? `${baseName} · with ${waterNames.join(' + ')}` : baseName,
      salts,
      finalLiters: L > 0 ? L : 1,
    };
    const stored = concentrateWorkspaceState.diyRecipe;
    const sameRecipe = stored.selectedRecipeId === null && sameConcentrateRecipeSalts(stored.handoff, handoff);
    if (sameRecipe) {
      if (!fromTab) {
        updateConcentrateWorkspaceState(previous => ({ ...previous, selectedGoal: 'diy', diyMode: 'recipe' }));
      }
      setAppTab('concentrates');
      return;
    }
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

  /** Opens a signature recipe's master concentrate in Concentrates, set to its own bottle. */
  const openSignatureConcentrate = (recipe: SignatureRecipe) => {
    const { bottleG, makesLiters } = recipe.about.concentrate;
    const handoff: ConcentrateRecipeHandoff = {
      name: `${recipe.name} · master concentrate`,
      salts: { ...recipe.salts },
      finalLiters: 1,
    };
    // One all-in-one bottle holding the salts for makesLiters litres: 1 g per litre here.
    const plan: MassConcentratePlanSnapshot = {
      version: 2,
      basis: 'mass',
      strategy: 'all-in-one',
      finalLiters: 1,
      workspaceMode: 'recipe',
      toolMode: 'recipe',
      recipe: Object.fromEntries(
        Object.entries(recipe.salts).map(([saltId, entry]) => [saltId, { target: num(entry.target), formIdx: entry.formIdx }]),
      ),
      groups: [{
        id: 'all-in-one',
        totalStockMassG: bottleG,
        strength: makesLiters,
        saltIds: Object.keys(recipe.salts),
        calibration: null,
      }],
    };
    updateConcentrateWorkspaceState(previous => ({
      ...previous,
      selectedGoal: 'diy',
      diyMode: 'recipe',
      diyRecipe: { selectedRecipeId: null, handoff, plan },
    }));
    setConcentrateSnapshot(previous => ({ ...previous, recipeConcentratePlan: plan }));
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

  const handleOpenConcentrates = () => handleOpenConcentrateFromCurrentRecipe({ fromTab: true });

  // Save opens a name form in the recipe card; there are no pop-ups (owner, 2026-12-27).
  /** The waters and batch of the workspace, in the shape a recipe file carries (and picking a recipe restores). */
  const buildCurrentSourceWaters = (): RecipeWaterSources => ({
    liters,
    volumeUnit,
    ...(showAlchemist ? { waterCoversSalts: !saltsOnTopOfWater } : {}),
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
  });
  const handleSaveRecipe = (name: string, options: { withWaters?: boolean } = {}) => {
    const salts = buildCurrentSalts();
    if (Object.keys(salts).length === 0 || !name.trim()) return;
    const recipe: SaltRecipe = {
      id: newRecipeId(),
      name: name.trim(),
      salts,
      ...(options.withWaters ? { sourceWaters: buildCurrentSourceWaters() } : {}),
    };
    setSavedRecipes(prev => [...prev, recipe]);
    setActiveRecipeId(recipe.id);
    setRecipeEditedFromId(null);
  };
  const handleUpdateRecipe = (recipeId: string, options: { withWaters?: boolean } = {}) => {
    const salts = buildCurrentSalts();
    if (Object.keys(salts).length === 0) return;
    setSavedRecipes(prev => prev.map(recipe => {
      if (recipe.id !== recipeId) return recipe;
      return { ...recipe, salts, ...(options.withWaters ? { sourceWaters: buildCurrentSourceWaters() } : {}) };
    }));
    setActiveRecipeId(recipeId);
    setRecipeEditedFromId(null);
  };
  // Lotus drops saves its drops as the salts they stand for, so the recipe works in every tab.
  const handleSaveLotusRecipe = (name: string, salts: Record<string, SaltRecipeEntry>): string | null => {
    if (!name.trim() || Object.keys(salts).length === 0) return null;
    const recipe: SaltRecipe = { id: newRecipeId(), name: name.trim(), salts };
    setSavedRecipes(prev => [...prev, recipe]);
    return recipe.id;
  };
  const handleUpdateLotusRecipe = (recipeId: string, salts: Record<string, SaltRecipeEntry>) => {
    if (Object.keys(salts).length === 0) return;
    setSavedRecipes(prev => prev.map(recipe => {
      if (recipe.id !== recipeId) return recipe;
      const { finishedWaterIons: _ions, finishedWaterMetadata: _metadata, sourceWaters: _waters, ...rest } = recipe;
      return { ...rest, salts };
    }));
  };
  const recipeEditedFrom = activeRecipeId === 'custom' && recipeEditedFromId
    ? savedRecipes.find(recipe => recipe.id === recipeEditedFromId) ?? null
    : null;
  const suggestedRecipeName = (() => {
    const names = new Set(savedRecipes.map(recipe => recipe.name.trim().toLowerCase()));
    let n = savedRecipes.length + 1;
    while (names.has(`saved recipe ${n}`)) n += 1;
    return `Saved recipe ${n}`;
  })();

  /** Empties every salt target for a fresh recipe; the forms, waters and batch stay. */
  const handleClearSalts = () => {
    setBrewerRecipeOverride(null);
    setRows(prev => prev.map(row => ({ ...row, target: '' })));
    setActiveRecipeId('custom');
    setExternalRecipeId('custom');
    setRecipeEditedFromId(null);
  };

  const handleDeleteRecipe = (recipeId = activeRecipeId, { confirmed = false }: { confirmed?: boolean } = {}) => {
    const recipe = savedRecipes.find(r => r.id === recipeId);
    if (!recipe) return;
    if (!confirmed && !window.confirm(`Delete saved recipe "${recipe.name}"? This cannot be undone.`)) return;
    setSavedRecipes(prev => prev.filter(r => r.id !== recipe.id));
    if (recipeEditedFromId === recipe.id) setRecipeEditedFromId(null);
    if (activeRecipeId === recipe.id) {
      setActiveRecipeId('custom');
      setExternalRecipeId('custom');
    }
    if (watermancerTargetSource === `recipe:${recipe.id}`) {
      setWatermancerTargetSource('none');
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
          ...(showAlchemist ? { waterCoversSalts: !saltsOnTopOfWater } : {}),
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
  /**
   * An imported water becomes the Watermancer targets, saved as a profile under
   * its own name, or "Saved profile N" when it has none. Nothing is added to the waters.
   */
  const openIonTarget = (
    name: string | undefined,
    targets: IonicTargetValues,
    { metadata, override = null }: {
      metadata?: Parameters<typeof createWatermancerProfile>[2];
      override?: IonicTargetValues | null;
    } = {},
  ) => {
    if (!showWatermancer) handleCalculatorModeChange('watermancer');
    const same = findProfileWithSameIons(watermancerComparisonProfiles, targets);
    if (same && !window.confirm(`“${same.name}” already has these ion values. Save anyway?`)) {
      setWatermancerTargetOverride(null);
      setWatermancerImportedRecipeName(null);
      setWatermancerTargetSource(same.id as WatermancerTargetSourceId);
      return;
    }
    const profileName = name?.trim() ? freeProfileName(name, wmProfiles) : nextSavedProfileName(wmProfiles);
    const profile = createWatermancerProfile(profileName, targets, metadata);
    setWmProfiles(prev => [...prev, profile]);
    setWatermancerTargetOverride(override);
    setWatermancerImportedRecipeName(profile.name);
    setWatermancerTargetSource(`saved:${profile.id}`);
  };
  const handleImportFile = async (file: File) => {
    const fileBytes = await file.arrayBuffer();
    const isPng = isPngImageBytes(fileBytes);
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
        openIonTarget(
          waterRecipe.profile?.name || waterRecipe.name,
          (waterRecipe.profile?.targets ?? waterRecipe.ions) as IonicTargetValues,
          waterRecipe.profile
            ? {
              metadata: {
                source: waterRecipe.profile.source,
                details: waterRecipe.profile.details,
                finishedIons: waterRecipe.ions as IonicTargetValues,
              },
            }
            : { override: waterRecipe.ions as IonicTargetValues },
        );
        return true;
      }

      const recipe = parseRecipeFile(text);
      if (!recipe) {
        // A Mixer card opens here as the finished water it makes.
        const mixed = parseWaterMixerImportText(text);
        if (mixed.kind !== 'blend' && mixed.kind !== 'source') return false;
        const [name, ions] = mixed.kind === 'blend'
          ? [mixed.blend.name, calculateMixerBlend(mixed.blend).finalIons]
          : [mixed.source.name, mixed.source.ions];
        openIonTarget(name, ions as IonicTargetValues);
        return true;
      }
      if (Object.keys(recipe.salts).length === 0) {
        // A recipe made only of waters has nothing to weigh: what it makes is the target.
        openIonTarget(recipe.name, saltRecipeToWaterMixerSource(recipe, 'alchemist').ions as IonicTargetValues);
        return true;
      }
      // A shared file's salts and waters together make the water it carries: the salts go on top of the waters.
      if (recipe.sourceWaters && recipe.sourceWaters.waterCoversSalts === undefined) {
        recipe.sourceWaters = { ...recipe.sourceWaters, waterCoversSalts: false };
      }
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

    if (embeddedMetadata && tryApplyStructuredImport(embeddedMetadata)) return;
    if (isPictureFile(file)) {
      setRecipeReview({ source: { picture: file }, onCode: tryApplyStructuredImport });
      return;
    }
    const text = new TextDecoder().decode(fileBytes);
    if (tryApplyStructuredImport(text)) return;
    const { hasRecipe, readRecipeText } = await import('./recipeTextParser');
    if (!isWatermancerData(text) && hasRecipe(readRecipeText(text))) setRecipeReview({ source: { text } });
    // Something unrelated pasted onto the page is not an import gone wrong.
    else if (file.name !== PASTED_TEXT_NAME) window.alert('No recipe found in that file. Try a picture of it.');
  };

  const applyReviewedRecipe = (review: ReviewedRecipe, destination: ReviewDestination) => {
    if (recipeReview?.finish) {
      recipeReview.finish({
        source: {
          // A water keeps its own name when the recipe has none.
          name: review.name || (recipeReview.destination === 'water' ? '' : 'Imported recipe'),
          sourceKind: 'saved-recipe',
          ions: Object.fromEntries(ACTIVE_ION_IDS.map(id => [id, review.ions[id] ?? 0])) as Record<IonId, number>,
          ...(review.statedTds ? { metadata: { tds: review.statedTds } } : {}),
        },
        provenance: 'Read from a picture or text',
      });
      setRecipeReview(null);
      return;
    }
    setRecipeReview(null);
    if (Object.keys(review.salts).length === 0) {
      openIonTarget(review.name, review.ions as IonicTargetValues);
      return;
    }
    const recipe = saltRecipeFromReview(review, { liters, volumeUnit });
    const inWatermancer = destination === 'watermancer' || nerdLevelForRecipe(recipe) === 'watermancer';
    setSavedRecipes(prev => [...prev, recipe]);
    if (inWatermancer !== showWatermancer) handleCalculatorModeChange(inWatermancer ? 'watermancer' : 'alchemist');
    applyRecipeObject(recipe, { syncWatermancerSaltInventory: inWatermancer });
    if (!inWatermancer) return;
    setWatermancerTargetOverride(null);
    setWatermancerTargetSource(`recipe:${recipe.id}`);
    setWatermancerImportedRecipeName(recipe.name);
  };
  const closeRecipeReview = () => {
    recipeReview?.finish?.({ cancelled: true });
    setRecipeReview(null);
  };
  const recipeDropTarget = appTab === 'calculator' || appTab === 'mixer';
  const isRecipeHeldOver = useRecipeDrop(file => {
    if (appTab === 'mixer') setDroppedMixerFile(file);
    else void handleImportFile(file);
  }, recipeDropTarget && !recipeReview);

  const updateRow = (i: number, patch: Partial<SaltRow>) => {
    enterWatermancerManualMode();
    setBrewerRecipeOverride(null);
    if (savedRecipes.some(recipe => recipe.id === activeRecipeId)) setRecipeEditedFromId(activeRecipeId);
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
    watermancerLockedDoseSaltIds: [...watermancerLockedDoseSaltIds],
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

  const restoreWaterPlan = (plan: WaterPlan, afterUpdate = false) => {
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
    setWatermancerLockedDoseSaltIds([...(snapshot.watermancerLockedDoseSaltIds ?? [])]);
    setWatermancerSilicaDrops(snapshot.watermancerSilicaDrops ?? 0);
    setWatermancerSilicaTargetEnabled(snapshot.watermancerSilicaTargetEnabled ?? false);
    setWatermancerSilicaTargetPpmInput(snapshot.watermancerSilicaTargetPpm ?? '');
    setSodiumCorrectionOn(snapshot.sodiumCorrectionOn);
    setWatermancerMatchMode('automatic');
    setPendingConcentrateRestore({ ...snapshot.concentrate });
    setConcentrateSnapshot({ ...snapshot.concentrate });
    if (afterUpdate && resume) {
      // Concentrates and Mixer already restore their own workspaces on startup.
      setPendingConcentrateRestore(null);
      setAlchemistMineralWaterOpen(resume.mineralWaterOpen);
      watermancerMatchModeRef.current = resume.manual ? 'manual' : 'automatic';
      setWatermancerMatchMode(watermancerMatchModeRef.current);
      setWatermancerManualRoute(resume.manualRoute);
      setWatermancerAppliedBestMatchRoute(resume.appliedRoute);
    } else if (snapshot.appTab === 'concentrate' || snapshot.appTab === 'diy-concentrate') {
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

  useEffect(() => {
    if (resume) restoreWaterPlan(resume.plan, true);
  }, []);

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
    watermancerLockedDoseSaltIds,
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

  const renderCalculatorModeTabs = (activeMode: CalculatorMode | 'lotus') => (
    <div className="mode-switcher grid w-full shrink-0 grid-cols-4 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1 lg:w-[31rem]">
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
      <button
        type="button"
        onClick={openLotusCalculator}
        aria-pressed={activeMode === 'lotus'}
        data-testid="mode-lotus"
        title="Recipes with the official Lotus drops"
        className={`mode-switcher__button inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${
          activeMode === 'lotus'
            ? 'border border-rose-400/40 bg-rose-500/15 text-rose-200 shadow-sm'
            : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
        }`}
      >
        <img src={lotusMarkImage} alt="" aria-hidden="true" className={`h-4 w-4 object-contain ${activeMode === 'lotus' ? '' : 'opacity-60 grayscale'}`} />
        Lotus
      </button>
    </div>
  );

  const navigation = {
    current: appTab,
    onSelect: (tab: AppTab) => {
      if (tab === 'concentrates') handleOpenConcentrates();
      else setAppTab(tab);
    },
  };

  // Saves the open work so it comes back after the update reloads the page.
  const saveBeforeUpdate = () => saveForUpdate({
    plan: createWaterPlan('Update', captureWaterPlanSnapshot()),
    tab: appTab,
    manual: watermancerMatchMode === 'manual',
    manualRoute: watermancerManualRoute,
    appliedRoute: watermancerAppliedBestMatchRoute,
    mineralWaterOpen: alchemistMineralWaterOpen,
  });
  const phoneReturn = phoneView.canReturn ? (
    <button
      type="button"
      onClick={() => choosePhoneView('phone')}
      data-testid="return-to-phone-view"
      className="mx-auto flex h-10 items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-500/10 px-4 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
    >
      <Smartphone className="h-4 w-4" aria-hidden="true" />
      Phone view
    </button>
  ) : null;
  const appHeader = (
    <>
    {phoneReturn}
    <div className={`app-header flex items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r pr-4 shadow-2xl ${appTab === 'concentrates' ? 'from-violet-950 via-fuchsia-950/80 to-slate-950' : appTab === 'guide' ? 'from-emerald-950 via-cyan-950/80 to-slate-950' : appTab === 'watermancer-guide' ? 'from-cyan-950 via-blue-950/80 to-slate-950' : 'from-slate-950 via-cyan-950/80 to-indigo-950'}`}>
      <div className="app-header__bar flex min-w-0 flex-1 items-center justify-between gap-2">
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
        <div className="app-header__controls flex items-center gap-2">
          <FeedbackLink />
          <PwaControls save={saveBeforeUpdate} />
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
          <MobileMenu {...navigation} />
        </div>
      </div>
      <WorkspaceTabs {...navigation} />
    </div>
    </>
  );

  const recipeImportLayer = (
    <>
      {isRecipeHeldOver && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center border-4 border-dashed border-sky-300/60 bg-slate-950/70 text-lg font-semibold text-sky-100">
          Drop a recipe to import it
        </div>
      )}
      {recipeReview && (
        <Suspense fallback={null}>
          <RecipeReviewDialog
            source={recipeReview.source}
            from={recipeReview.finish ? recipeReview.destination ?? 'mixer' : showWatermancer ? 'watermancer' : 'alchemist'}
            onCode={code => {
              const text = recipeTextFromCode(code);
              return Boolean(text && recipeReview.onCode?.(text));
            }}
            onUse={applyReviewedRecipe}
            onClose={closeRecipeReview}
          />
        </Suspense>
      )}
    </>
  );

  const recipeStepsModal = showBrewerSteps ? (
    <BrewerRecipeStepsModal
      recipeName={recipeStepsProfileName}
      saltTargets={recipeStepsSaltTargets}
      recipeRows={rows}
      liters={L}
      volumeUnit={volumeUnit}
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
      concentrateBottles={signatureRecipeStepsBottles}
      onClose={() => setShowBrewerSteps(null)}
    />
  ) : null;

  // Lotus drops lists every recipe, Lotus's own first (owner, 2027-01-01).
  const lotusPickerGroups: RecipePickerGroup[] = [
    lotusRecipePickerGroup(),
    ...sortProfilePickerGroups([
      { label: 'Current setup', accent: 'emerald', options: [{ value: 'custom', label: 'Custom' }] },
      ...(wmProfiles.length + savedRecipes.length > 0
        ? [{
            label: 'My saved profiles',
            accent: 'violet' as const,
            options: [
              ...savedRecipes.map(recipe => ({ value: `recipe:${recipe.id}`, label: `Recipe · ${recipe.name}` })),
              ...wmProfiles.map(profile => ({ value: `saved:${profile.id}`, label: `Profile · ${profile.name}` })),
            ],
          }]
        : []),
      { label: SIGNATURE_RECIPE_PICKER_GROUP.label, accent: 'amber', flair: 'signature', options: SIGNATURE_RECIPE_PICKER_GROUP.options },
      // As in Watermancer's list, the Watering Hole waters sit with its filter recipes.
      ...mineralRecipePickerGroups
        .filter(group => group.label !== 'Current setup' && group.label !== 'My saved profiles')
        .map(group => (group.label === 'Watering Hole · Filter'
          ? {
              ...group,
              options: [
                ...group.options,
                ...WATERING_HOLE_WATER_RECIPES.map(recipe => ({ value: `watering-hole:${recipe.id}`, label: recipe.name })),
              ],
            }
          : group)),
    ], profileSortMode, savedProfileValues),
  ];
  const renderLotusCalculator = (layout: 'page' | 'phone') => (
    <LotusDropsCalculator
      layout={layout}
      liters={L}
      volumeUnit={volumeUnit}
      onChangeLiters={setLiters}
      setVolumeUnit={setVolumeUnit}
      pickerGroups={lotusPickerGroups}
      profileSortMode={profileSortMode}
      savedProfileValues={savedProfileValues}
      onProfileSortModeChange={handleProfileSortModeChange}
      resolveTargetIons={resolveLotusTargetIons}
      savedRecipeIds={savedRecipes.map(recipe => recipe.id)}
      onSaveRecipe={handleSaveLotusRecipe}
      onUpdateRecipe={handleUpdateLotusRecipe}
      suggestedRecipeName={suggestedRecipeName}
    />
  );

  // The Concentrates tools below the workflow picker: My bottles and the chosen workflow. The phone view shows
  // the same tools on its Concentrates screen.
  const concentrateTools = (
    <>
      <BottleShelfPanel />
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
          builtInRecipes={CONCENTRATE_BUILT_IN_RECIPES}
          recipePickerGroups={concentrateRecipePickerGroups}
          recipeSortMode={profileSortMode}
          onRecipeSortModeChange={handleProfileSortModeChange}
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
          onLotusBottleVolumeChange={updateLotusBottleVolume}
          initialLotusMixer={concentrateWorkspaceState.lotusMixer}
          onLotusMixerChange={updateLotusMixer}
          initialDiyRecipeMixer={concentrateWorkspaceState.diyRecipeMixer}
          onDiyRecipeMixerChange={updateDiyRecipeMixer}
          initialDiySingleSaltMixer={concentrateWorkspaceState.diySingleSaltMixer}
          onDiySingleSaltMixerChange={updateDiySingleSaltMixer}
          initialDiySingleSaltDropTargets={concentrateWorkspaceState.diySingleSaltDropTargets}
          onDiySingleSaltDropTargetsChange={updateDiySingleSaltDropTargets}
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
    </>
  );

  if (phoneView.active) {
    const phoneModel: PhoneStudioModel = {
      recipe: {
        name: displayedRecipeName,
        source: selectedSourceRecipe
          ? { source: selectedSourceRecipe.source, sourceUrl: selectedSourceRecipe.sourceUrl, attribution: selectedSourceRecipe.attribution }
          : null,
        isSaved: isSavedRecipeActive,
        savedId: isSavedRecipeActive ? activeRecipeId : null,
        editedFrom: recipeEditedFrom ? { id: recipeEditedFrom.id, name: recipeEditedFrom.name } : null,
        suggestedName: suggestedRecipeName,
        // Signature recipes are listed on the phone only: there they keep the owner's weights on top of their water.
        pickerGroups: [
          {
            label: SIGNATURE_RECIPE_PICKER_GROUP.label,
            accent: 'amber',
            flair: 'signature',
            options: SIGNATURE_RECIPE_PICKER_GROUP.options.map(option => ({ ...option, hint: signatureRecipeHint(option.value) })),
          },
          ...mineralRecipePickerGroups,
        ],
        pickerValue: mineralRecipeSelectorValue,
        savedRecipeIds: savedRecipes.map(recipe => recipe.id),
        signature: pinnedSignatureRecipe ?? null,
      },
      salts: {
        rows: safeRows,
        targets: saltTargets,
        dosing: alchemistDosingSaltTargets,
      },
      batch: {
        liters: L,
        unit: volumeUnit,
        ml: batchMl,
        restMl: Math.max(0, batchMl - rawSourceMl),
        overfill: rawSourceMl > batchMl + 0.5,
      },
      waters: {
        entries: mineralWaters,
        additions: additionWaters,
        saved: localWaters,
        community: { waters: communityWaters, loading: communityLoading, error: communityLoadError },
        coversSalts: !saltsOnTopOfWater,
        // A signature recipe always sits on top of its water, so it offers no switch.
        canCoverSalts: !pinnedSignatureRecipe,
      },
      readings: {
        finished: recipeModeTasteIons,
        fromSalts: hasMineralWater ? finalSaltIons : saltOnlyIons,
        recipe: saltOnlyIons,
        tds: tdsForRecipeSteps,
        hasWater: hasMineralWater,
        profile: activeProfile,
      },
      screen: appTab === 'concentrates' ? 'concentrates' : lotusCalculatorOpen ? 'lotus' : 'recipe',
      concentrateGoal: concentrateWorkspaceState.selectedGoal,
      notice: sharedRecipeNotice,
      recipeCardOpen: Boolean(showBrewerSteps),
      actions: {
        pickRecipe: handleMineralRecipeChange,
        saveRecipe: (name, withWaters) => handleSaveRecipe(name, { withWaters }),
        updateRecipe: (id, withWaters) => handleUpdateRecipe(id, { withWaters }),
        clearSalts: handleClearSalts,
        deleteRecipe: id => handleDeleteRecipe(id, { confirmed: true }),
        downloadRecipe: handleExportRecipe,
        importFile: file => { void handleImportFile(file); },
        reset: handleReset,
        openRecipeCard: openRecipeSteps,
        closeRecipeCard: () => setShowBrewerSteps(null),
        updateSalt: updateRow,
        changeLiters: changeBatchVolume,
        changeUnit: setVolumeUnit,
        addWater: addMineralWater,
        updateWater: updateMineralWater,
        removeWater: removeMineralWater,
        updateAddition: updateAdditionWater,
        removeAddition: removeAdditionWater,
        importWaterFile,
        saveLocalWaters: saveWaters,
        loadCommunityWaters: () => { void loadCommunityWaters(); },
        openFullSite: () => choosePhoneView('full'),
        dismissNotice: () => setSharedRecipeNotice(null),
        showConcentrates: handleOpenConcentrates,
        showRecipe: () => {
          setLotusCalculatorOpen(false);
          setAppTab('calculator');
        },
        showLotus: openLotusCalculator,
        makeConcentrate: () => handleOpenConcentrateFromCurrentRecipe(),
        setWaterCoversSalts,
        openSignatureConcentrate: () => {
          if (pinnedSignatureRecipe) openSignatureConcentrate(pinnedSignatureRecipe);
        },
        chooseConcentrateGoal: goal => updateConcentrateWorkspaceState(previous => ({ ...previous, selectedGoal: goal })),
      },
    };
    return (
      <PhoneApp
        model={phoneModel}
        concentrates={(
          <>
            {/* One dropper calibration window for DIY, Lotus and Peak Kitchen; opens by itself on the first visit. */}
            <DropperCalibrationDialog fallbackStraightDropsPerMl={brewerDropsPerMl} />
            {concentrateTools}
          </>
        )}
        lotus={renderLotusCalculator('phone')}
        overlays={<>{recipeImportLayer}{recipeStepsModal}<WhatsNew /><PwaUpdateBanner save={saveBeforeUpdate} auto /></>}
      />
    );
  }

  if (appTab === 'coffee-grading') {
    return (
      <div className="app-shell min-h-screen bg-slate-900 font-sans text-slate-100">
        <div className="flex min-h-screen items-start justify-center p-4 sm:p-6">
          <div className="app-page-stack flex w-full max-w-5xl flex-col">
            {appHeader}
            <DeferredPanelBoundary label="Coffee grading">
              <Suspense fallback={<DeferredPanelFallback label="Coffee grading" />}>
                <CoffeeGradingTab waterOptions={coffeeWaterOptions} />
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
            {recipeImportLayer}
            <WhatsNew />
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
                  droppedFile={droppedMixerFile}
                  onDroppedFileTaken={() => setDroppedMixerFile(null)}
                  onOpenConcentrates={() => setAppTab('concentrates')}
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
          {concentrateTools}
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
            <main className="app-card overflow-hidden rounded-2xl border border-emerald-300/20 shadow-2xl shadow-emerald-950/20">
              <div className="flex flex-wrap items-center justify-end gap-3 border-b border-emerald-200/10 bg-slate-950/35 px-4 py-3 sm:px-6">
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
                  onMakeConcentrate={handleMakeWeek1Concentrate}
                  onOpenRecipeCard={setWeek1CardRecipe}
                />
              </Suspense>
            </main>
            {week1CardRecipe && (() => {
              const cardLiters = week1CardRecipe.liters ?? 1;
              const cardIons = computeIonTotals(week1CardRecipe.targets, {}, 1);
              return (
                <BrewerRecipeStepsModal
                  recipeName={week1CardRecipe.name ?? 'Week 1 recipe'}
                  saltTargets={week1CardRecipe.targets}
                  recipeRows={SALTS.map(salt => ({
                    target: week1CardRecipe.targets[salt.id] ? String(week1CardRecipe.targets[salt.id]) : '',
                    formIdx: week1CardRecipe.formIdx[salt.id] ?? salt.defaultFormIdx ?? 0,
                  }))}
                  liters={cardLiters}
                  volumeUnit="liters"
                  baseWaters={[]}
                  additionWaters={[]}
                  baseWaterScale={1}
                  batchMl={cardLiters * 1000}
                  suggestedSaltTargets={{}}
                  watermancerSilicaDrops={0}
                  nerdLevel="alchemist"
                  tdsTarget={computeModeledTds(week1CardRecipe.targets, {}, 1)}
                  dropsPerMl={brewerDropsPerMl}
                  dosingMethod="dry"
                  profile={{
                    id: week1CardRecipe.id,
                    name: week1CardRecipe.name ?? 'Week 1 recipe',
                    source: 'Robert Asami · Week 1',
                    targets: ACTIVE_ION_IDS.map(id => ({
                      id,
                      name: ION_MAP[id].name,
                      formula: ION_MAP[id].formula,
                      value: Math.max(Number(cardIons[id] ?? 0), 0),
                    })),
                  }}
                  onClose={() => setWeek1CardRecipe(null)}
                />
              );
            })()}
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
         <div className="calculator-modes app-panel app-panel--quiet app-card rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="calculator-modes__intro flex items-start gap-2">
              <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div className="calculator-modes__summary">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Calculator mode</span>
                  <span className="inline-flex lg:hidden">
                    <HelpTip testId="calculator-mode-hint" label="About this calculator mode" text={lotusCalculatorOpen
                      ? 'Craft recipes with the four official Lotus drops, one drop at a time.'
                      : showBrewer
                      ? 'Build a balanced salt recipe with separate GH and KH contributors.'
                      : showAlchemist ? 'Create and share mineral recipes or prepare concentrates.'
                      : 'Balance ions using mineral water and salts.'} />
                  </span>
                </div>
                <div className="mt-0.5 hidden text-xs text-slate-500 lg:block">
                  {lotusCalculatorOpen
                    ? <>Craft recipes with the official <strong className="font-semibold text-white">Lotus drops</strong>, one drop at a time.</>
                    : showBrewer
                    ? <>Build a recipe from salts.</>
                    : showAlchemist
                    ? <>Use <strong className="font-semibold text-white">mineral salts</strong> to craft your recipe. Pick, save, share, or import recipes. Make all in one, separate GH KH or separate salt concentrates.</>
                    : showWatermancer
                      ? 'Match a target with waters and salts.'
                      : 'Choose how much detail to show for your water recipe.'}
                </div>
                {currentCalculatorTourMode && (
                  <button
                    ref={calculatorTourTriggerRef}
                    type="button"
                    onClick={() => {
                      setCalculatorTourUpdateOnly(false);
                      setCalculatorTourMode(currentCalculatorTourMode);
                    }}
                    aria-haspopup="dialog"
                    aria-expanded={calculatorTourMode !== null}
                    aria-label={`Open ${getCalculatorTourLabel(currentCalculatorTourMode)} tour`}
                    title={`Learn the ${getCalculatorTourLabel(currentCalculatorTourMode)} workflow`}
                    data-testid="calculator-guided-tour-trigger"
                    className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-400/[0.07] px-3 py-1 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
                  >
                    <CircleHelp className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden lg:inline">{getCalculatorTourLabel(currentCalculatorTourMode)} tour</span>
                    <span className="lg:hidden">Tour</span>
                  </button>
                )}
              </div>
            </div>
            {renderCalculatorModeTabs(lotusCalculatorOpen ? 'lotus' : calculatorMode)}
          </div>
        </div>

          {lotusCalculatorOpen ? renderLotusCalculator('page') : (<>
          <WatermancerTargetSection onTasteFeedback={openTasteFeedback} activeProfileId={activeProfileId} openSignatureConcentrate={openSignatureConcentrate} captureWatermancerRecipe={captureWatermancerRecipe} allRecipes={allRecipes} handleDeleteRecipe={handleDeleteRecipe} handleDeleteWmProfile={handleDeleteWmProfile} handleImportFile={handleImportFile} handleOpenIonRatios={handleOpenIonRatios} handleProfileSortModeChange={handleProfileSortModeChange} handleRenameSavedRecipe={handleRenameSavedRecipe} handleSaveWmProfile={handleSaveWmProfile} handleSendRecipeToConcentrate={handleSendRecipeToConcentrate} handleShareWatermancerPlan={handleShareWatermancerPlan} handleWatermancerMatchingModeChange={handleWatermancerMatchingModeChange} handleWatermancerSilicaTargetChange={handleWatermancerSilicaTargetChange} handleWatermancerTargetOverrideChange={handleWatermancerTargetOverrideChange} handleWatermancerTargetSourceChange={handleWatermancerTargetSourceChange} hasSaltRecipeTargets={hasSaltRecipeTargets} ionProfileIons={ionProfileIons} profiles={profiles} profileSortMode={profileSortMode} savedProfileValues={savedProfileValues} savedRecipes={savedRecipes} setShowResetConfirm={setShowResetConfirm} setWatermancerStrengthPercent={setWatermancerStrengthPercent} showWatermancer={showWatermancer} watermancerComparisonProfiles={watermancerComparisonProfiles} watermancerCurrentFinalIons={watermancerCurrentFinalIons} watermancerCurrentStatus={watermancerCurrentStatus} watermancerEffectiveIonTargets={watermancerEffectiveIonTargets} watermancerIonTargets={watermancerIonTargets} watermancerMatchingMode={watermancerMatchingMode} watermancerRatioModeAvailable={watermancerRatioModeAvailable} watermancerShareStatus={watermancerShareStatus} watermancerSilicaTargetEnabled={watermancerSilicaTargetEnabled} watermancerSilicaTargetPpmInput={watermancerSilicaTargetPpmInput} watermancerStrengthPercent={watermancerStrengthPercent} watermancerSupplementalIonTotals={watermancerSupplementalIonTotals} watermancerTargetSource={watermancerTargetSource} wmProfiles={wmProfiles} />
         {/* Mineral Table */}
            <MineralRecipeCard onTasteFeedback={openTasteFeedback} activeProfile={activeProfile} activeRecipe={activeRecipe} activeRecipeId={activeRecipeId} directDoseInputDrafts={directDoseInputDrafts} directDoseInputRefs={directDoseInputRefs} displayedRecipeName={displayedRecipeName} dosingSaltTargets={dosingSaltTargets} handleDeleteRecipe={handleDeleteRecipe} handleExportRecipe={handleExportRecipe} handleImportFile={handleImportFile} handleMineralRecipeChange={handleMineralRecipeChange} handleProfileSortModeChange={handleProfileSortModeChange} handleSaveRecipe={handleSaveRecipe} handleUpdateRecipe={handleUpdateRecipe} recipeEditedFrom={recipeEditedFrom} suggestedRecipeName={suggestedRecipeName} handleSendRecipeToConcentrate={handleSendRecipeToConcentrate} hasMineralWater={hasMineralWater} hasSaltRecipeTargets={hasSaltRecipeTargets} importInputRef={importInputRef} isSavedRecipeActive={isSavedRecipeActive} L={L} mineralRecipePickerGroups={mineralRecipePickerGroups} mineralRecipeSelectorValue={mineralRecipeSelectorValue} profileSortMode={profileSortMode} publishedTargetLabel={publishedTargetLabel} publishedTargetRecipe={publishedTargetRecipe} safeRows={safeRows} saltOnlyIons={saltOnlyIons} saltTableEntries={saltTableEntries} saltTargets={saltTargets} savedProfileValues={savedProfileValues} selectedSourceRecipe={selectedSourceRecipe} setDirectDoseInputDrafts={setDirectDoseInputDrafts} setShowAdvancedHydrationForms={setShowAdvancedHydrationForms} setShowAllSalts={setShowAllSalts} setShowResetConfirm={setShowResetConfirm} setTargetInputDrafts={setTargetInputDrafts} showAdvancedHydrationForms={showAdvancedHydrationForms} showAlchemist={showAlchemist} showBrewer={showBrewer} showAllSalts={showAllSalts} showRecipeMode={showRecipeMode} targetInputDrafts={targetInputDrafts} updateRow={updateRow} directDoseRecipeTarget={alchemistDirectDoseRecipeTarget} />
         {/* Water amount + Concentrate */}
              <BatchVolumeCard activeWatermancerSaltTargets={activeWatermancerSaltTargets} handleSendRecipeToConcentrate={handleSendRecipeToConcentrate} L={L} onChangeLiters={changeBatchVolume} setVolumeUnit={setVolumeUnit} showAlchemist={showAlchemist} showBrewer={showBrewer} showRecipeMode={showRecipeMode} showWatermancer={showWatermancer} volumeUnit={volumeUnit} />

        {/* GH / KH Summary */}
        {showRecipeMode && (
          <div
            data-jump="Salt summary"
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
        {/* The finished water's taste: salts plus any mineral water, kept apart from the salt-only summary. */}
        {showRecipeMode && <TasteCupPanel ions={recipeModeTasteIons} className="order-4" />}

        {/* Mineral Water Base */}
          <MineralWaterCard addMineralWater={addMineralWater} importWaterFile={importWaterFile} alchemistMineralWaterOpen={alchemistMineralWaterOpen} batchMl={batchMl} closestWaterMatch={closestWaterMatch} communityLoading={communityLoading} communityWaterCount={communityWaters.filter(water => water.shared === 'yes').length} communityShareStatus={communityShareStatus} communityWatersLoaded={communityWatersLoaded} editingSavedWaterIds={editingSavedWaterIds} handleScannedMineralWater={handleScannedMineralWater} hasMineralWater={hasMineralWater} loadCommunityWaters={loadCommunityWaters} localWaters={localWaters} mineralWaters={mineralWaters} openCommunityModal={openCommunityModal} removeMineralWater={removeMineralWater} saveWaters={saveWaters} selectedWaterComparisonSource={selectedWaterComparisonSource} setAlchemistMineralWaterOpen={setAlchemistMineralWaterOpen} setCommunityShareStatus={setCommunityShareStatus} setEditingSavedWaterIds={setEditingSavedWaterIds} setSelectedWaterComparisonKey={setSelectedWaterComparisonKey} setWaterComparisonOpen={setWaterComparisonOpen} showAlchemist={showAlchemist} showWatermancer={showWatermancer} swapWatermancerRatio={swapWatermancerRatio} updateMineralWater={updateMineralWater} waterComparisonOpen={waterComparisonOpen} waterComparisonSources={waterComparisonSources} watermancerRatioSwaps={watermancerRatioSwaps} />

          {showWatermancer && activeWatermancerRoute && (
             <div className="order-5 scroll-mt-4 outline-none" data-jump="Ion coverage" data-watermancer-stage="closest-match" tabIndex={-1}>
             <WatermancerIonCoverageBars
                hasTarget={watermancerHasTarget}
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
                onOpenRecipeSteps={openRecipeSteps}
            />
          </div>
        )}

         {/* The review card sits at the bottom: draw it once it scrolls near, so Watermancer opens quickly. */}
         <DeferUntilNear enabled={showWatermancer && Boolean(activeWatermancerRoute)} className="order-5" placeholderHeight={1100}>
         <WatermancerRouteCard activeWatermancerRoute={activeWatermancerRoute} originalTargetGh={originalTargetGh} originalTargetKh={originalTargetKh} originalTargetTds={originalTargetTds} ratioRouteIsMatched={ratioRouteIsMatched} reviewDeviationCount={reviewDeviationCount} reviewFinalGh={reviewFinalGh} reviewFinalKh={reviewFinalKh} reviewFinalTds={reviewFinalTds} reviewSaltGh={reviewSaltGh} reviewSaltKh={reviewSaltKh} reviewSaltTds={reviewSaltTds} reviewTotalDeviation={reviewTotalDeviation} reviewWaterGh={reviewWaterGh} reviewWaterKh={reviewWaterKh} reviewWaterTds={reviewWaterTds} showWatermancer={showWatermancer} watermancerCurrentDeviations={watermancerCurrentDeviations} watermancerCurrentRatioEvaluation={watermancerCurrentRatioEvaluation} watermancerMatchingMode={watermancerMatchingMode} watermancerPlan={watermancerPlan} watermancerTargetSourceLabel={watermancerTargetSourceLabel} tasteIons={watermancerCurrentFinalIons} hasTarget={watermancerHasTarget} />
         </DeferUntilNear>

        {/* Mineral Water Addition */}
        <WatermancerSaltTable activeWatermancerSaltTargets={activeWatermancerSaltTargets} adjustWatermancerDose={adjustWatermancerDose} batchMl={batchMl} changeWatermancerSilicaDrops={changeWatermancerSilicaDrops} enterWatermancerManualMode={enterWatermancerManualMode} handleWatermancerSilicaTargetToggle={handleWatermancerSilicaTargetToggle} L={L} resetWatermancerSaltTable={resetWatermancerSaltTable} rows={rows} setRows={setRows} setShowWatermancerAllSalts={setShowWatermancerAllSalts} setWatermancerDoseInputDrafts={setWatermancerDoseInputDrafts} setWatermancerDoseOverridesMg={setWatermancerDoseOverridesMg} setWatermancerUsedSaltIds={setWatermancerUsedSaltIds} showWatermancer={showWatermancer} showWatermancerAllSalts={showWatermancerAllSalts} spotlightWatermancerIons={spotlightWatermancerIons} watermancerDoseInputDrafts={watermancerDoseInputDrafts} watermancerDoseInputRefs={watermancerDoseInputRefs} watermancerDoseOverridesMg={watermancerDoseOverridesMg} watermancerLockedDoseSaltIds={watermancerLockedDoseSaltIds} toggleWatermancerDoseLock={toggleWatermancerDoseLock} watermancerSaltRows={watermancerSaltRows} watermancerSilicaConcentrationPpm={watermancerSilicaConcentrationPpm} watermancerSilicaDrops={watermancerSilicaDrops} watermancerSilicaTargetEnabled={watermancerSilicaTargetEnabled} watermancerUsedSaltIds={watermancerUsedSaltIds} />

         <WatermancerMatchCard handleDismissWatermancerBestMatch={handleDismissWatermancerBestMatch} handleFindBestWatermancerMatch={handleFindBestWatermancerMatch} handleUseWatermancerBestMatch={handleUseWatermancerBestMatch} L={L} rows={rows} setWatermancerBestMatchMessage={setWatermancerBestMatchMessage} setWatermancerIonSourcePreferences={setWatermancerIonSourcePreferences} showWatermancer={showWatermancer} watermancerActionRunning={watermancerActionRunning} watermancerBestMatchMessage={watermancerBestMatchMessage} watermancerBestMatchPreview={watermancerBestMatchPreview} watermancerBestMatchRunning={watermancerBestMatchRunning} watermancerCurrentStatus={watermancerCurrentStatus} watermancerIonSourcePreferences={watermancerIonSourcePreferences} watermancerLiveResult={watermancerLiveResult} watermancerStatusLabel={watermancerStatusLabel} hasTarget={watermancerHasTarget} />
          </>)}
       </div>
       {!lotusCalculatorOpen && (showRecipeMode || showWatermancer) && (
        <button
          type="button"
           data-testid={showBrewer ? 'brewer-recipe-steps' : showAlchemist ? 'alchemist-recipe-steps' : showWatermancer ? 'watermancer-recipe-steps' : undefined}
          onClick={openRecipeSteps}
          data-follows-dock=""
          className={`fixed right-4 z-40 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur transition hover:-translate-y-0.5 active:translate-y-0 ${
            watermancerDockHoldsRecipeSteps ? 'max-sm:hidden' : ''
          } ${
            showWatermancer && watermancerFollowEnabled && watermancerResultDock === 'center'
              ? 'bottom-[calc(42vh_+_2rem)] sm:bottom-[calc(min(56vh,34rem)_+_2rem)] min-[1400px]:bottom-32'
              : showWatermancer
                ? 'bottom-[calc(var(--compact-dock-space,7rem)_+_0.75rem)]'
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
           key={`${calculatorTourMode}:${calculatorTourUpdateOnly ? 'update' : 'full'}`}
           steps={calculatorTourUpdateOnly ? getCalculatorTourUpdateSteps(calculatorTourMode) : getCalculatorTourSteps(calculatorTourMode)}
           tourTitle={calculatorTourUpdateOnly
             ? `New in the ${getCalculatorTourLabel(calculatorTourMode)} tour`
             : `${getCalculatorTourLabel(calculatorTourMode)} tour`}
           testIdPrefix="calculator-guided-tour"
            renderStepVisual={step => step.illustrationKey
              ? <GuidedTourIllustration illustrationKey={step.illustrationKey} />
              : null}
           onClose={closeCalculatorTour}
           onFinish={finishCalculatorTour}
         />
       )}
      {tasteFeedback && (
        <Suspense fallback={null}>
          <TasteFeedbackDialog input={tasteFeedback} onClose={() => setTasteFeedback(null)} />
        </Suspense>
      )}
      {recipeImportLayer}
      <WhatsNew />
      {/* Reset confirmation */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
          onClick={() => setShowResetConfirm(false)}
          role="presentation"
        >
          <div
            ref={resetDialogRef}
            tabIndex={-1}
            className="bg-slate-800 border border-slate-600/60 rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4 outline-none"
            onClick={event => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="brewer-reset-title"
          >
            <h3 id="brewer-reset-title" className="text-base font-semibold text-slate-100">Reset everything?</h3>
            <p className="text-sm text-slate-400">
              This will clear all salt targets, mineral water values, and volume back to defaults. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="text-sm text-slate-400 hover:text-slate-200 bg-slate-700/40 hover:bg-slate-700/60 rounded-lg px-4 py-2 transition"
              >
                Cancel
              </button>
              <button
                type="button"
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
            ref={watermancerResetDialogRef}
            tabIndex={-1}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-600/60 bg-slate-800 p-6 shadow-2xl outline-none"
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
      {recipeStepsModal}
      {/* ── Community waters modal ── */}
      <CommunityWatersModal addMineralWater={addMineralWater} communityLoading={communityLoading} communityModalOpen={communityModalOpen} communitySearch={communitySearch} communitySortDescending={communitySortDescending} communitySortIon={communitySortIon} communityVisibleWaters={communityVisibleWaters} communityWaters={communityWaters} localWaters={localWaters} saveWaters={saveWaters} setCommunityModalOpen={setCommunityModalOpen} setCommunitySearch={setCommunitySearch} setCommunitySortDescending={setCommunitySortDescending} setCommunitySortIon={setCommunitySortIon} />
    </div>
  );
}

export default App;
