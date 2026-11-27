import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Beaker, Check, ChevronDown, CircleHelp, Droplet, FlaskConical, ListChecks, Pipette } from 'lucide-react';
import { ION_MAP, SALTS, computeGH, computeIonTotals, computeKH, getMassStockDissolvingLimit, getSaltColorTokens, splitIntoStockGroups, type SaltRecipe, type SaltRecipeEntry } from './waterData';
import { buildMassStockPlan, computeRecipeMassDropEquivalents, recipeStockSaltMasses, stockCompositionKey,
  waterLitersToEquivalentMassKg,
  resolveStockDropCalibration, computeRecipeMassStrengthForDose, computeRecipeMassStrengthForPhysicalSaltPpm, scaleMassStockForSaltEdit, physicalSaltCaCo3EquivalentFactor, type StockDropCalibration } from './concentrateMass';
import {
  buildDiyRecipeDilutionPlan,
  checkMassConcentrate,
  computeMinimumWaterAndBottleG,
  computeSingleSaltSafeCap,
  isSolidFormingPairWarning,
  planSingleSaltDropTarget,
  recommendMassConcentrateStrength,
  shouldShowDropperPrecisionTip,
  type DiyRecipeDilutionPlan,
} from './concentrateMassWarnings';
import { buildCalciteWarning } from './calciteSaturation';
import { ConcentratePreparationSteps, buildConcentratePreparationSteps, CONCENTRATE_WEIGHT_NOTE } from './concentratePreparation';
import { readConcentrateStockRecord, readStandaloneMassSnapshot, isRecord, type MassConcentratePlanSnapshot } from './concentrateStockStorage';
import { ConcentrateWorkspaceHeader } from './ConcentrateWorkspaceHeader';
import { ConcentrateChoiceTile } from './ConcentrateChoiceTile';
import { ConcentrateDoseSection, DEFAULT_MIXER_BREW_VOLUME_ML } from './ConcentrateDoseSection';
import {
  buildDiyRecipeRecommendedDoseLine,
  calculateDiyRecipeMixerResult,
  calculateSingleSaltMixerResult,
  resolveBottleDropMassG,
} from './concentrateDoseModel';
import { planSingleSaltTenthGramBatch } from './singleSaltScalePlan';
import { calculateSingleSaltTargetExplanation } from './singleSaltTargetExplanation';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  archiveDiyConcentrateInputsForRecovery,
  saveDiyConcentrateInputs,
  withDiyLotusDefaultCalibrationAcknowledgement,
} from './accountSyncStorage';
import { HelpTip } from './HelpTip';
import { ConcentrateGuidedTour, type ConcentrateTourCloseReason } from './ConcentrateGuidedTour.tsx';
import { GuidedTourIllustration } from './GuidedTourIllustration';
import {
  getConcentrateTourSteps,
  hasSeenConcentrateTour,
  rememberConcentrateTour,
} from './concentrateGuidedTour';
import { LotusMassPreparationPanel } from './LotusMassPreparationPanel';
import { LOTUS_DROPPER_DEFINITIONS, getDiyDropperRateForStyle, hasAnyDiyDropperCalibration, lotusMeasuredDropsPerMl, type LotusDropperCalibration, type LotusDropperId, type LotusDropperStyle, type LotusStockDropMeasurement, type LotusStyleCalibrationInputs } from './lotusConcentrate';
import type { ConcentrateMixerState, FixedBottleVolumeMl } from './concentrateWorkspaceState';
import type { WaterPlanConcentrateSnapshot } from './waterPlans';
import {
  createVolumeInputValues,
  updateVolumeInputValue,
  volumeInputToLiters,
} from './volumeUnits';

type Props = {
  workspaceMode: 'recipe' | 'diy';
  workflow: 'recipe' | 'stock-builder' | 'lotus';
  diyMode: 'recipe' | 'stock-builder';
  recipeHandoff: { name: string; salts: Record<string, SaltRecipeEntry>; finalLiters: number } | null;
  savedRecipes: SaltRecipe[];
  selectedRecipeId: string | null;
  onSelectedRecipeIdChange: (recipeId: string | null) => void;
  onDiyModeChange: (mode: 'recipe' | 'stock-builder') => void;
  initialPlan: MassConcentratePlanSnapshot | null;
  lotusBottleVolumeMl: FixedBottleVolumeMl;
  lotusCustomBottleVolumeMl: number;
  lotusScaleReadsTenth: boolean;
  onLotusBottleVolumeChange: (volumeMl: FixedBottleVolumeMl) => void;
  onLotusScaleReadsTenthChange: (enabled: boolean) => void;
  initialLotusMixer?: ConcentrateMixerState;
  onLotusMixerChange?: (mixer: ConcentrateMixerState) => void;
  initialDiyRecipeMixer?: ConcentrateMixerState;
  onDiyRecipeMixerChange?: (mixer: ConcentrateMixerState) => void;
  initialDiySingleSaltMixer?: ConcentrateMixerState;
  onDiySingleSaltMixerChange?: (mixer: ConcentrateMixerState) => void;
  onWorkflowPlanChange: (plan: MassConcentratePlanSnapshot) => void;
  initialSnapshot: WaterPlanConcentrateSnapshot;
  restoreSnapshot: WaterPlanConcentrateSnapshot | null;
  onRestoreSnapshotConsumed: () => void;
  onSnapshotChange: (snapshot: WaterPlanConcentrateSnapshot) => void;
  onSaveSnapshot: () => void;
  onClearRecipeHandoff: () => void;
  onNavigateToCalculator?: () => void;
  dropsPerMl: number;
  diySaltTargets: Record<string, number>;
  diySaltForms: Record<string, number>;
  diyFinalLiters: number;
  volumeUnit: 'liters' | 'gallons';
  onToggleVolumeUnit: () => void;
};
type Group = MassConcentratePlanSnapshot['groups'][number];
const n = (value: number, digits = 3) => Number(value.toFixed(digits)).toString();

function SolidFormingPairWarningCard({ message, testId }: { message: string; testId: string }) {
  return (
    <div
      className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-xs leading-relaxed text-amber-100"
      role="status"
      data-testid={testId}
    >
      {message}
    </div>
  );
}
const inputClass = 'mt-1 w-full rounded-lg border border-slate-600/70 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none focus:border-fuchsia-300';
const buttonClass = 'rounded-lg border border-fuchsia-400/30 bg-fuchsia-500/10 px-3 py-2 text-xs font-semibold text-fuchsia-100 hover:bg-fuchsia-500/20 disabled:opacity-40';
const tourButtonClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-cyan-200/25 bg-cyan-300/[0.07] px-3 py-2 text-xs font-semibold text-cyan-100 shadow-sm shadow-cyan-950/20 transition-colors hover:border-cyan-200/45 hover:bg-cyan-300/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70';
const emptyGroup = (id: string): Group => ({ id, totalStockMassG: 100, strength: 20, saltIds: [], calibration: null });
type RecipeStockLayout = MassConcentratePlanSnapshot['strategy'];
function recipeStockGroups(saltTargets: Record<string, number>, layout: RecipeStockLayout) {
  const activeSaltIds = Object.keys(saltTargets).filter(id => saltTargets[id] > 0);
  if (!activeSaltIds.length) return [];
  if (layout === 'all-in-one') return [{ id: 'all-in-one', name: 'All-in-one concentrate', saltIds: activeSaltIds }];
  if (layout === 'gh-kh') {
    return splitIntoStockGroups(saltTargets)
      .map(group => ({ ...group, name: group.name.replace('Stock', 'concentrate') }));
  }
  return activeSaltIds.map(id => ({
    id,
    name: `${SALTS.find(salt => salt.id === id)?.name ?? id} concentrate`,
    saltIds: [id],
  }));
}

function SingleSaltTargetIllustration({
  saltId,
  formIdx,
  targetValue,
  basis,
}: {
  saltId: string;
  formIdx: number;
  targetValue: number;
  basis: 'salt-mg' | 'caco3';
}) {
  const saltBasis = calculateSingleSaltTargetExplanation({ saltId, formIdx, targetValue, targetBasis: 'salt-mg' });
  const caco3Basis = calculateSingleSaltTargetExplanation({ saltId, formIdx, targetValue, targetBasis: 'caco3' });
  const salt = SALTS.find(item => item.id === saltId);
  if (!saltBasis.available || !caco3Basis.available || !salt) return null;

  const crystalsColor = getSaltColorTokens(salt).primary;
  const hardnessColor = ION_MAP[saltBasis.hardnessKind === 'GH' ? 'calcium' : 'bicarbonate'].color.foreground;
  const maximum = Math.max(saltBasis.saltMassMg, saltBasis.hardnessCaCo3Mg, caco3Basis.saltMassMg, caco3Basis.hardnessCaCo3Mg, 0.1);
  const panels = [
    {
      basis: 'salt-mg' as const,
      title: 'Salt per drop',
      description: 'Salt per drop: counts the crystals you weigh.',
      saltMassMg: saltBasis.saltMassMg,
      hardnessMg: saltBasis.hardnessCaCo3Mg,
    },
    {
      basis: 'caco3' as const,
      title: 'CaCO3 per drop',
      description: 'CaCO3 per drop: counts the hardness each drop adds.',
      saltMassMg: caco3Basis.saltMassMg,
      hardnessMg: caco3Basis.hardnessCaCo3Mg,
    },
  ];
  return <div className="mt-3" data-testid="single-salt-target-explainer">
    <div className="grid gap-2 sm:grid-cols-2">
      {panels.map(panel => <div
        key={panel.basis}
        className={`min-w-0 rounded-xl border p-3 ${basis === panel.basis ? 'border-cyan-200/45 bg-cyan-300/[0.09]' : 'border-slate-700/70 bg-slate-950/25'}`}
        data-testid={`single-salt-target-panel-${panel.basis}`}
      >
        <h4 className={`text-xs font-semibold ${basis === panel.basis ? 'text-cyan-100' : 'text-slate-300'}`}>{panel.title}</h4>
        <p className="mt-1 text-[10px] leading-snug text-slate-400">{panel.description}</p>
        <div className="mt-3 space-y-2.5">
          {[
            { label: 'Crystals per drop', value: panel.saltMassMg, unit: 'mg', color: crystalsColor, isTypedTarget: panel.basis === 'salt-mg' },
            { label: `${saltBasis.hardnessKind} added to 1 L`, value: panel.hardnessMg, unit: 'mg/L as CaCO3', color: hardnessColor, isTypedTarget: panel.basis === 'caco3' },
          ].map(row => <div
            key={row.label}
            data-testid={`single-salt-target-bar-${panel.basis}-${row.isTypedTarget ? 'typed' : 'derived'}`}
            data-typed-target={row.isTypedTarget}
            className={row.isTypedTarget ? 'rounded-md ring-1 ring-cyan-200/35' : 'opacity-70'}
          >
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="text-slate-400">{row.label}</span>
              <strong className="shrink-0 tabular-nums text-slate-100">{row.value.toFixed(1)} {row.unit}</strong>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{ width: `${Math.max(6, Math.min(100, row.value / maximum * 100))}%`, backgroundColor: row.color }}
                aria-hidden="true"
              />
            </div>
          </div>)}
        </div>
      </div>)}
    </div>
    <p className="mt-2 text-[10px] text-slate-400">
      Hardness is shown as CaCO3. For bicarbonate salts, the same yardstick measures KH.
    </p>
  </div>;
}

function SharedDropperCalibrationPanel({
  dropperRates,
  sharedCalibrations,
  selectedStyle,
  defaultAcknowledgedStyles,
  onCalibrationChange,
  onUseDefault,
  allowDefaultAcknowledgement = false,
  footer,
}: {
  dropperRates: Record<LotusDropperStyle, number>;
  sharedCalibrations: LotusStyleCalibrationInputs;
  selectedStyle: LotusDropperStyle;
  defaultAcknowledgedStyles: LotusDropperStyle[];
  onCalibrationChange: (style: LotusDropperStyle, field: 'dropsInput' | 'weightInput', value: string) => void;
  onUseDefault: (style: LotusDropperStyle) => void;
  allowDefaultAcknowledgement?: boolean;
  footer?: ReactNode;
}) {
  const hasSavedCalibration = hasAnyDiyDropperCalibration(sharedCalibrations);
  const [open, setOpen] = useState(() => !hasSavedCalibration);
  useEffect(() => {
    if (!hasSavedCalibration) setOpen(true);
  }, [hasSavedCalibration]);

  return <details
    className="current-water-details mt-3 rounded-xl border border-sky-300/20 bg-sky-400/[0.045] px-3 py-2.5"
    data-testid="mass-shared-calibration"
    open={open}
    onToggle={event => setOpen(event.currentTarget.open)}
  >
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-sky-100 marker:hidden">
      <span className="flex items-center gap-2">
        <Pipette className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
        Dropper calibration
      </span>
      <span className="flex items-center gap-2 text-[10px] text-slate-400">
        {selectedStyle === 'straight' ? 'Straight' : 'Round'} tip · {dropperRates[selectedStyle].toFixed(1)} drops/mL
        {allowDefaultAcknowledgement && ` · ${lotusMeasuredDropsPerMl(sharedCalibrations[selectedStyle]) === null ? 'default' : 'measured'}`}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </summary>
    <div className="mt-3">
      <div className="flex items-center gap-2">
        <HelpTip
          testId="mass-shared-calibration-help"
          label="Dropper calibration explanation"
          text="Weigh plain-water drops while holding the dropper vertically. Record both values for each tip; a tip is calibrated only when both are valid. Finished concentrate can drop differently, so calibrate the prepared stock separately when needed."
        />
        <p className="text-xs text-slate-400">Measure each tip separately.</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {(['straight', 'round'] as const).map(style => {
          const calibration = sharedCalibrations[style];
          const measuredRate = lotusMeasuredDropsPerMl(calibration);
          const drops = Number(calibration?.dropsInput ?? 0);
          const weightG = Number(calibration?.weightInput ?? 0);
          const rate = dropperRates[style];
          return <fieldset
            key={style}
            data-testid={style === selectedStyle ? 'mass-shared-calibration-fields' : undefined}
            className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5"
          >
            <legend className="px-1 text-xs font-semibold capitalize text-slate-200">{style} tip</legend>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {style === 'straight' ? 'Straight' : 'Round'} tip measured drops
              <input aria-label={`${style === 'straight' ? 'Straight' : 'Round'} tip measured drops`}
                className="mt-1 min-h-11 w-full bg-transparent text-lg font-semibold tabular-nums text-white outline-none"
                inputMode="decimal" placeholder="e.g. 100" value={calibration?.dropsInput ?? ''}
                onChange={event => onCalibrationChange(style, 'dropsInput', event.target.value)} />
            </label>
            <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {style === 'straight' ? 'Straight' : 'Round'} tip water weight in grams
              <span className="mt-1 flex items-center gap-2">
                <input aria-label={`${style === 'straight' ? 'Straight' : 'Round'} tip water weight in grams`}
                  className="min-h-11 w-full bg-transparent text-lg font-semibold tabular-nums text-white outline-none"
                  inputMode="decimal" placeholder="e.g. 5" value={calibration?.weightInput ?? ''}
                  onChange={event => onCalibrationChange(style, 'weightInput', event.target.value)} />
                <span className="text-sm text-slate-400">g</span>
              </span>
            </label>
            <p className="mt-2 text-xs text-slate-400">
              {measuredRate !== null
                ? `${rate.toFixed(1)} drops/mL measured · ${(weightG / drops).toFixed(4)} g/drop`
                : `${rate.toFixed(1)} drops/mL estimated`}
            </p>
            {allowDefaultAcknowledgement && style === selectedStyle && measuredRate === null && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {defaultAcknowledgedStyles.includes(style) && (
                  <span className="text-[10px] font-medium text-emerald-200">Using the default for this tip.</span>
                )}
                <button
                  type="button"
                  data-testid="lotus-use-default"
                  onClick={() => {
                    onUseDefault(style);
                    setOpen(false);
                  }}
                  className="min-h-9 rounded-lg border border-amber-200/25 bg-amber-300/[0.08] px-3 text-xs font-semibold text-amber-100 hover:bg-amber-300/[0.15] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
                >
                  Use default
                </button>
              </div>
            )}
          </fieldset>;
        })}
      </div>
      {footer}
    </div>
  </details>;
}

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readInitial(props: Props) {
  if (props.restoreSnapshot) {
    const standalone = readStandaloneMassSnapshot(props.restoreSnapshot);
    if (standalone) return { kind: 'mass' as const, plan: standalone };
    const raw = props.restoreSnapshot.recipeConcentratePlan;
    if (raw == null) return { kind: 'empty' as const };
    return readConcentrateStockRecord(raw);
  }
  if (props.initialPlan !== undefined) {
    return props.initialPlan
      ? { kind: 'mass' as const, plan: props.initialPlan }
      : { kind: 'empty' as const };
  }
  const raw = props.initialSnapshot.recipeConcentratePlan;
  if (raw == null) return { kind: 'empty' as const };
  return readConcentrateStockRecord(raw);
}
export function MassConcentrateWorkspace(props: Props) {
  const selectedSavedRecipe = props.savedRecipes.find(recipe => recipe.id === props.selectedRecipeId) ?? null;
  const recipeHandoff = props.recipeHandoff ?? (selectedSavedRecipe
    ? {
      name: selectedSavedRecipe.name,
      salts: selectedSavedRecipe.salts,
      finalLiters: props.diyFinalLiters > 0 ? props.diyFinalLiters : 1,
    }
    : null);
  const [initial] = useState(() => readInitial(props));
  const initialPlan = initial.kind === 'mass' && (!initial.plan.workspaceMode || initial.plan.workspaceMode === props.workspaceMode) ? initial.plan : null;
  const [toolMode, setToolMode] = useState<'recipe' | 'lotus'>(() =>
    props.workflow === 'lotus' || (props.workspaceMode === 'diy' && initialPlan?.toolMode === 'lotus') ? 'lotus' : 'recipe');
  const [activeDiyTab, setActiveDiyTab] = useState<'stock' | 'lotus'>(() =>
    props.workflow === 'lotus' || (props.workspaceMode === 'diy' && initialPlan?.toolMode === 'lotus') ? 'lotus' : 'stock');
  const [selectedLotusDropperId, setSelectedLotusDropperId] = useState<LotusDropperId>(() => {
    if (initialPlan?.toolMode === 'lotus') {
      return LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.saltId === initialPlan.selectedSaltId)?.id ?? 'magnesium';
    }
    return 'magnesium';
  });
  const [strategy, setStrategy] = useState<MassConcentratePlanSnapshot['strategy']>(initialPlan?.strategy ?? 'individual');
  const [groups, setGroups] = useState<Record<string, Group>>(() => {
    const savedGroups = Object.fromEntries(initialPlan?.groups.map(group => [group.id, group]) ?? []);
    if (Object.keys(savedGroups).length || props.workflow !== 'lotus') return savedGroups;
    const selectedDropper = LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.id === selectedLotusDropperId)
      ?? LOTUS_DROPPER_DEFINITIONS[0];
    const id = `lotus-${selectedDropper.id}`;
    return { [id]: { ...emptyGroup(id), saltIds: [selectedDropper.saltId] } };
  });
  const [saltId, setSaltId] = useState(initialPlan?.selectedSaltId ?? 'mgso4');
  const [forms, setForms] = useState<Record<string, number>>(() => ({
    ...props.diySaltForms, ...Object.fromEntries(Object.entries(initialPlan?.recipe ?? {}).map(([id, row]) => [id, row.formIdx])),
  }));
  const [targetInput, setTargetInput] = useState(String(initialPlan?.recipe?.[initialPlan?.selectedSaltId ?? 'mgso4']?.target ?? (props.diySaltTargets.mgso4 > 0 ? props.diySaltTargets.mgso4 : 30)));
  const [percentInput, setPercentInput] = useState(String(initialPlan?.percentWw ?? 5));
  const [finalVolumeInputs, setFinalVolumeInputs] = useState(() =>
    createVolumeInputValues(String(initialPlan?.finalLiters ?? recipeHandoff?.finalLiters ?? props.diyFinalLiters)),
  );
  const finalLitersInput = finalVolumeInputs[props.volumeUnit];
  const [tipKey, setTipKey] = useState<'straight' | 'round'>(initialPlan?.dropperStyle ?? props.initialSnapshot.dropperStyle);
  const [legacy, setLegacy] = useState<Record<string, unknown> | null>(() => {
    if (initial.kind === 'legacy-volume') return initial.original;
    const old = loadDiyConcentrateInputs();
    return props.workspaceMode === 'diy' && !old.massStockPlan && old.stockVolumeInput
      ? { stockVolumeInput: old.stockVolumeInput, note: 'Historical DIY/Lotus water/volume input; not total finished stock grams.' } : null;
  });
  const [legacyOriginal, setLegacyOriginal] = useState(initialPlan?.legacyVolumePlan);
  const [rebuildMass, setRebuildMass] = useState('100');
  const [restoreError, setRestoreError] = useState(() => initial.kind === 'invalid' ? initial.reason : '');
  const [exportError, setExportError] = useState('');
  const [tourOpen, setTourOpen] = useState(false);
  const tourTriggerRef = useRef<HTMLButtonElement | null>(null);
  const workspaceHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const tourReturnFocusRef = useRef<'heading' | 'trigger'>('heading');
  const automaticTourAttemptedRef = useRef(false);
  const cardsRef = useRef<HTMLDivElement>(null);
  const snapshotRef = useRef(props.initialSnapshot);
  const salt = SALTS.find(s => s.id === saltId) ?? SALTS[0];
  const selectedLotusDropper = LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.id === selectedLotusDropperId)
    ?? LOTUS_DROPPER_DEFINITIONS[0];
  const selectedLotusSalt = SALTS.find(item => item.id === selectedLotusDropper.saltId) ?? SALTS[0];
  const selectedLotusForm = selectedLotusSalt.hydrationForms[selectedLotusSalt.defaultFormIdx ?? 0] ?? selectedLotusSalt.hydrationForms[0];
  const selectedForm = forms[salt.id] ?? salt.defaultFormIdx ?? 0;
  const finalLiters = volumeInputToLiters(finalLitersInput, props.volumeUnit);
  const finalWaterMassKg = waterLitersToEquivalentMassKg(finalLiters);
  const updateFinalLitersInput = (value: string) => {
    setFinalVolumeInputs(previous => updateVolumeInputValue(previous, props.volumeUnit, value));
  };
  const toggleMassVolumeUnit = () => props.onToggleVolumeUnit();
  const isRecipe = props.workspaceMode === 'recipe';
  const tourBranch = isRecipe ? 'recipe' : activeDiyTab === 'lotus' ? 'lotus' : 'stock-builder';
  const tourCard = toolMode === 'lotus' ? 'lotus' : 'diy';
  const tourSteps = getConcentrateTourSteps(tourBranch, Boolean(recipeHandoff));
  const restoreTourFocus = () => {
    window.requestAnimationFrame(() => {
      const target = tourReturnFocusRef.current === 'trigger'
        ? tourTriggerRef.current
        : workspaceHeadingRef.current;
      target?.focus({ preventScroll: true });
    });
  };
  const closeTour = (reason: ConcentrateTourCloseReason) => {
    if (reason === 'skip') rememberConcentrateTour(tourCard);
    setTourOpen(false);
    restoreTourFocus();
  };
  const finishTour = () => {
    rememberConcentrateTour(tourCard);
    setTourOpen(false);
    restoreTourFocus();
  };
  const navigateToCalculatorFromTour = () => {
    rememberConcentrateTour(tourCard);
    setTourOpen(false);
    props.onNavigateToCalculator?.();
  };
  const recipeTargets = isRecipe
    ? Object.fromEntries(Object.entries(recipeHandoff?.salts ?? {}).filter(([, entry]) => Number(entry.target) > 0).map(([id, entry]) => [id, Number(entry.target)]))
    : { [salt.id]: Number(targetInput) };
  const recipeForms = isRecipe ? Object.fromEntries(Object.entries(recipeHandoff?.salts ?? {}).map(([id, entry]) => [id, entry.formIdx])) : { [salt.id]: selectedForm };
  const activeSaltIds = Object.keys(recipeTargets).filter(id => recipeTargets[id] > 0);
  const activeGroups: Array<{ id: string; name: string; saltIds: string[] }> = !isRecipe && toolMode === 'lotus'
    ? LOTUS_DROPPER_DEFINITIONS.map(d => ({ id: `lotus-${d.id}`, name: `${d.label} homemade stock`, saltIds: [d.saltId] }))
    : !isRecipe
      ? [{ id: `diy-${salt.id}`, name: 'DIY single-salt concentrate', saltIds: [salt.id] }]
      : recipeStockGroups(recipeTargets, strategy);
  const [sharedCalibrations, setSharedCalibrations] = useState<Record<string, LotusDropperCalibration>>(
    () => loadDiyConcentrateInputs().lotusCalibrationInputs ?? {},
  );
  const [defaultAcknowledgedStyles, setDefaultAcknowledgedStyles] = useState<LotusDropperStyle[]>(
    () => loadDiyConcentrateInputs().lotusDefaultCalibrationAcknowledgedStyles ?? [],
  );
  const shared = sharedCalibrations;
  const selectedLotusCalibrated = lotusMeasuredDropsPerMl(shared[tipKey]) !== null;
  const updateSharedCalibration = (style: LotusDropperStyle, field: 'dropsInput' | 'weightInput', value: string) => {
    const current = shared[style] ?? { dropsInput: '', weightInput: '', style };
    const next = { ...current, [field]: value, style };
    const calibrations = { ...shared, [style]: next };
    setSharedCalibrations(calibrations);
    saveDiyConcentrateInputs({ ...loadDiyConcentrateInputs(), lotusCalibrationInputs: calibrations });
  };
  const acknowledgeDefaultRate = (style: LotusDropperStyle) => {
    const nextInputs = withDiyLotusDefaultCalibrationAcknowledgement(loadDiyConcentrateInputs(), style);
    setDefaultAcknowledgedStyles(nextInputs.lotusDefaultCalibrationAcknowledgedStyles ?? []);
    saveDiyConcentrateInputs(nextInputs);
  };
  const waterRate = getDiyDropperRateForStyle(tipKey, props.dropsPerMl, shared);
  const dropperRates = {
    straight: getDiyDropperRateForStyle('straight', props.dropsPerMl, shared),
    round: getDiyDropperRateForStyle('round', props.dropsPerMl, shared),
  };
  const waterEstimate: StockDropCalibration = { basis: 'water-estimate', drops: waterRate, massG: 1, compositionKey: '', tipKey };
  const groupFor = (id: string) => groups[id] ?? emptyGroup(id);
  const update = (id: string, patch: Partial<Group>) => setGroups(previous => ({ ...previous, [id]: { ...(previous[id] ?? emptyGroup(id)), ...patch } }));
  const recipeLayoutChoices = recipeHandoff
    ? (['all-in-one', 'gh-kh', 'individual'] as const).map(layout => {
      const layoutGroups = recipeStockGroups(recipeTargets, layout);
      const settings = layoutGroups.map(group => groupFor(group.id));
      const maxPlan = buildDiyRecipeDilutionPlan({
        saltTargets: recipeTargets,
        formIdxBySaltId: recipeForms,
        groups: layoutGroups.map((group, index) => ({
          id: group.id,
          saltIds: group.saltIds,
          totalStockMassG: settings[index].totalStockMassG / Math.max(1, settings[index].batchScale ?? 1),
        })),
        dilutionParts: 100,
        scaleSmallSaltBatch: settings.some(setting => setting.scaleReadsTenth ?? (setting.batchScale ?? 1) > 1),
        minimumSaltMassMg: 100,
      });
      return {
        layout,
        bottles: layoutGroups.length,
        strongestParts: maxPlan?.maxSafeDilutionParts ?? 0,
      };
    })
    : [];
  const applyDiyRecipeDilutionPlan = useCallback((plan: DiyRecipeDilutionPlan) => {
    setGroups(previous => ({
      ...previous,
      ...Object.fromEntries(plan.groups.map(planned => {
        const current = previous[planned.id] ?? emptyGroup(planned.id);
        return [planned.id, {
          ...current,
          strength: planned.strength,
          batchScale: planned.batchScale,
          scaleReadsTenth: plan.scaleSmallSaltBatch,
          totalStockMassG: planned.unroundedTotalStockMassG,
          physicalSaltPpmPerDrop: undefined,
          caCo3PpmPerDrop: undefined,
        }];
      })),
    }));
  }, []);
  const updateLotusBottleVolume = (volumeMl: FixedBottleVolumeMl) => {
    props.onLotusBottleVolumeChange(volumeMl);
    setGroups(previous => Object.fromEntries(Object.entries(previous).map(([id, group]) => [
      id,
      id.startsWith('lotus-') ? { ...group, totalStockMassG: volumeMl, batchScale: 1 } : group,
    ])));
    update(`lotus-${selectedLotusDropperId}`, {
      totalStockMassG: volumeMl,
      batchScale: 1,
    });
  };
  const actualRecipe = isRecipe ? recipeTargets : { [salt.id]: Number(targetInput) };
  const data: MassConcentratePlanSnapshot = { version: 2, basis: 'mass', workspaceMode: props.workspaceMode, toolMode: isRecipe ? 'recipe' : toolMode,
    selectedSaltId: !isRecipe && toolMode === 'lotus' ? selectedLotusDropper.saltId : salt.id, dropperStyle: tipKey, percentWw: Number(percentInput), strategy, finalLiters,
    recipe: Object.fromEntries(Object.entries(actualRecipe).filter(([, value]) => value > 0).map(([id, target]) => [id, { target, formIdx: recipeForms[id] ?? 0 }])),
    groups: activeGroups
      .filter(g => g.saltIds.length && (
        isRecipe || toolMode !== 'lotus'
        || (groups[g.id] && Number.isFinite(groups[g.id].totalStockMassG) && groups[g.id].totalStockMassG > 0)
      ))
      .map(g => ({ ...groupFor(g.id), saltIds: g.saltIds })),
    ...(legacyOriginal ? { legacyVolumePlan: legacyOriginal } : {}) };
  const dataKey = JSON.stringify(data);
  const sharedDropperPanel = (
    <SharedDropperCalibrationPanel
      dropperRates={dropperRates}
      sharedCalibrations={shared}
      selectedStyle={tipKey}
      defaultAcknowledgedStyles={defaultAcknowledgedStyles}
      onCalibrationChange={updateSharedCalibration}
      onUseDefault={acknowledgeDefaultRate}
      allowDefaultAcknowledgement
      footer={
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/15 bg-slate-950/35 px-3 py-2.5" data-testid="mass-dosing-tip-selection">
          <label className="min-w-40 text-xs font-semibold text-sky-100">
            Stock dropper tip
            <select aria-label="Stock dropper tip" className={inputClass} value={tipKey}
              onChange={event => setTipKey(event.target.value as LotusDropperStyle)}>
              <option value="straight">Straight tip</option>
              <option value="round">Round tip</option>
            </select>
          </label>
          <p className="text-xs text-slate-400" data-testid="mass-selected-dropper-rate">
            {dropperRates[tipKey].toFixed(1)} drops/mL · {lotusMeasuredDropsPerMl(shared[tipKey]) !== null ? 'Calibrated' : 'Estimated'}
          </p>
        </div>
      }
    />
  );

  const diyControls = !isRecipe && toolMode !== 'lotus' ? <>
    <section className="rounded-2xl border border-sky-300/20 bg-slate-900/65 p-4 shadow-xl sm:p-5" data-testid="mass-stock-composition">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Beaker className="h-4 w-4 text-sky-300" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100">Stock composition</h2>
        </div>
        <span className="rounded-full border border-sky-300/20 bg-sky-300/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-sky-200">Selected</span>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="rounded-xl border border-sky-300/20 bg-slate-950/30 px-3 py-2.5 text-xs transition-colors" style={{ color: getSaltColorTokens(salt).primary }}>
          <span className="block text-[10px] font-semibold uppercase tracking-wider">Mineral</span>
          <select aria-label="DIY concentrate salt" className="mt-1 w-full bg-transparent text-sm font-semibold outline-none" value={salt.id}
            onChange={event => { setSaltId(event.target.value); setTargetInput(String(props.diySaltTargets[event.target.value] || 30)); }}>
            {SALTS.filter(item => !['mgoh2', 'caco3'].includes(item.id)).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="rounded-xl border border-emerald-300/20 bg-slate-950/30 px-3 py-2.5 text-xs transition-colors">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-200">Hydration form</span>
          <select aria-label="DIY concentrate hydration form" className="mt-1 w-full bg-transparent text-sm font-semibold text-emerald-100 outline-none"
            value={selectedForm} onChange={event => setForms(previous => ({ ...previous, [salt.id]: Number(event.target.value) }))}>
            {salt.hydrationForms.map((form, index) => <option key={form.label} value={index}>{form.label}</option>)}
          </select>
        </label>
      </div>
    </section>
  </> : null;

  const applyPlan = (plan: MassConcentratePlanSnapshot) => {
    setGroups(Object.fromEntries(plan.groups.map(g => [g.id, g]))); setStrategy(plan.strategy);
    setToolMode(props.workspaceMode === 'diy' && plan.toolMode === 'lotus' ? 'lotus' : 'recipe');
    setActiveDiyTab(props.workspaceMode === 'diy' && plan.toolMode === 'lotus' ? 'lotus' : 'stock');
    if (props.workspaceMode === 'diy' && plan.toolMode === 'lotus') {
      setSelectedLotusDropperId(LOTUS_DROPPER_DEFINITIONS.find(dropper => dropper.saltId === plan.selectedSaltId)?.id ?? 'magnesium');
    }
    setFinalVolumeInputs(previous => ({ ...previous, liters: String(plan.finalLiters) }));
    setSaltId(plan.selectedSaltId ?? 'mgso4'); setPercentInput(String(plan.percentWw ?? 5));
    setTipKey(plan.dropperStyle ?? snapshotRef.current.dropperStyle);
    setForms(Object.fromEntries(Object.entries(plan.recipe ?? {}).map(([id, row]) => [id, row.formIdx])));
    setTargetInput(String(plan.recipe?.[plan.selectedSaltId ?? 'mgso4']?.target ?? 30));
    setLegacyOriginal(plan.legacyVolumePlan); setLegacy(null); setRestoreError('');
  };
  useEffect(() => {
    if (!props.restoreSnapshot) return;
    snapshotRef.current = props.restoreSnapshot;
    const standalone = readStandaloneMassSnapshot(props.restoreSnapshot);
    const read = standalone ? { kind: 'mass' as const, plan: standalone } : readConcentrateStockRecord(props.restoreSnapshot.recipeConcentratePlan);
    if (read.kind === 'mass') applyPlan(read.plan);
    else if (read.kind === 'legacy-volume') setLegacy(read.original);
    else setRestoreError(read.reason);
    props.onRestoreSnapshotConsumed();
  }, [props.restoreSnapshot, props.onRestoreSnapshotConsumed]);
  useEffect(() => {
    if (legacy || restoreError || !data.groups.length || readConcentrateStockRecord(data).kind !== 'mass') return;
    const snapshot: WaterPlanConcentrateSnapshot = { ...snapshotRef.current, basis: 'mass', stockFormatVersion: 2,
      saltId: salt.id, formIdx: selectedForm, strengthInput: percentInput, totalStockMassInput: String(data.groups[0].totalStockMassG),
      recipeConcentratePlan: data, dropperStyle: tipKey };
    props.onSnapshotChange(snapshot);
    props.onWorkflowPlanChange(data);
  }, [dataKey, tipKey, legacy, restoreError, props.onSnapshotChange, props.onWorkflowPlanChange]);
  useEffect(() => {
    const sync = () => {
      if (isRecipe) return;
      const inputs = loadDiyConcentrateInputs();
      setSharedCalibrations(inputs.lotusCalibrationInputs ?? {});
      setDefaultAcknowledgedStyles(inputs.lotusDefaultCalibrationAcknowledgedStyles ?? []);
    };
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
    return () => window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
  }, [isRecipe]);
  useEffect(() => {
    if (hasSeenConcentrateTour(tourCard)) return;
    tourReturnFocusRef.current = 'heading';
    setTourOpen(true);
  }, [tourCard]);

  const renderDiyModeControls = () => <div role="tablist" aria-label="DIY workflow mode" className="grid grid-cols-2 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1">
    <button
      type="button"
      role="tab"
      data-testid="concentrate-diy-mode-recipe"
      aria-selected={props.diyMode === 'recipe'}
      onClick={() => props.onDiyModeChange('recipe')}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${props.diyMode === 'recipe' ? 'border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200 shadow-sm' : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'}`}
    >
      From a recipe
    </button>
    <button
      type="button"
      role="tab"
      data-testid="concentrate-diy-mode-stock-builder"
      aria-selected={props.diyMode === 'stock-builder'}
      onClick={() => props.onDiyModeChange('stock-builder')}
      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${props.diyMode === 'stock-builder' ? 'border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200 shadow-sm' : 'border border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'}`}
    >
      Single salt
    </button>
  </div>;
  const renderTourButton = () => <button
    ref={tourTriggerRef}
    type="button"
    data-testid="concentrate-tour-trigger"
    aria-label="Open Concentrates tour"
    onClick={() => { tourReturnFocusRef.current = 'trigger'; setTourOpen(true); }}
    className={tourButtonClass}
  >
    <CircleHelp className="h-4 w-4" aria-hidden="true" />
    <span>Tour</span>
  </button>;
  const renderRecipePicker = () => <label className="block text-xs font-semibold text-slate-300">
    Recipe
    <select
      aria-label="Saved recipe or blank"
      data-testid="concentrate-recipe-picker"
      className={inputClass}
      value={props.selectedRecipeId ?? (recipeHandoff ? '__current__' : '')}
      onChange={event => {
        if (event.target.value !== '__current__') props.onSelectedRecipeIdChange(event.target.value || null);
      }}
    >
      <option value="">Blank recipe</option>
      {recipeHandoff && !props.selectedRecipeId && <option value="__current__">{recipeHandoff.name} (current recipe)</option>}
      {props.savedRecipes.map(recipe => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}
    </select>
  </label>;
  if (isRecipe && !recipeHandoff) return <>
    <div className="space-y-4">
      <ConcentrateWorkspaceHeader
        headingRef={workspaceHeadingRef}
        title="DIY"
        subtitle="Start from a saved recipe or begin with a blank one."
        actions={<>{renderTourButton()}{renderDiyModeControls()}</>}
      />
      <section className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4 shadow-xl sm:p-5" data-testid="concentrate-empty-state" data-concentrate-section="choose">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Choose</div>
        {renderRecipePicker()}
      </section>
    </div>
    {tourOpen && <ConcentrateGuidedTour
      steps={tourSteps}
      onClose={closeTour}
      onFinish={finishTour}
      onNavigateToCalculator={navigateToCalculatorFromTour}
      mobileDialogMaxHeightVh={42}
      renderStepVisual={step => step.illustrationKey
        ? <GuidedTourIllustration illustrationKey={step.illustrationKey} />
        : null}
    />}
  </>;
  return <div className={`concentrate-workspace ${!isRecipe && activeDiyTab === 'lotus' ? 'space-y-3 sm:space-y-4' : 'space-y-4'}`}>
    <ConcentrateWorkspaceHeader
      headingRef={workspaceHeadingRef}
      title={!isRecipe && toolMode === 'lotus' ? 'Lotus drops' : 'DIY'}
      subtitle={!isRecipe && toolMode === 'lotus'
        ? 'Prepare fixed-strength dropper stocks.'
        : 'Make a concentrate from a saved recipe or one salt.'}
      actions={<>
        {props.workflow !== 'lotus' && renderDiyModeControls()}
        {isRecipe && <button className={buttonClass} onClick={props.onClearRecipeHandoff}>Clear recipe</button>}
        {renderTourButton()}
      </>}
    />
    {!isRecipe && toolMode === 'lotus' && <section className="rounded-2xl border border-rose-300/20 bg-gradient-to-br from-rose-400/[0.08] via-slate-800/75 to-amber-400/[0.045] p-4 shadow-xl sm:p-5" data-testid="lotus-selected-dropper" data-concentrate-section="choose">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Pipette className="h-4 w-4 text-rose-200" aria-hidden="true" /> Choose your stock
        </h2>
        <span
          data-testid="lotus-selected-calibration-status"
          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
            selectedLotusCalibrated
              ? 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200'
              : 'border-amber-300/25 bg-amber-400/10 text-amber-200'
          }`}
        >
          {`${tipKey === 'straight' ? 'Straight' : 'Round'} tip · ${dropperRates[tipKey].toFixed(1)} drops/mL · ${selectedLotusCalibrated ? 'measured' : 'default'}`}
        </span>
      </div>
      <div className="mt-3 space-y-3">
        <div data-testid="lotus-dropper-field">
          <div className="mb-2 text-xs font-semibold text-slate-300">Choose a concentrate bottle</div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {LOTUS_DROPPER_DEFINITIONS.map(dropper => {
              const dropperSalt = SALTS.find(item => item.id === dropper.saltId);
              const form = dropperSalt?.hydrationForms[forms[dropper.saltId] ?? dropperSalt.defaultFormIdx ?? 0];
              const accent = ION_MAP[dropper.ionId].color;
              return <ConcentrateChoiceTile
                key={dropper.id}
                testId={`lotus-choice-${dropper.id}`}
                title={dropper.label}
                description={`${dropperSalt?.name ?? dropper.saltId} · ${form?.label ?? 'Common form'}${dropper.isBonus ? ' · not Lotus' : ''}`}
                badge={dropper.ionId === 'magnesium' ? 'Mg' : dropper.ionId === 'calcium' ? 'Ca' : dropper.ionId === 'potassium' ? 'K' : 'Na'}
                accent={accent}
                selected={selectedLotusDropperId === dropper.id}
                onClick={() => setSelectedLotusDropperId(dropper.id)}
              />;
            })}
          </div>
        </div>
        <div
          className="min-w-0 rounded-xl border border-slate-700/70 bg-slate-950/35 p-2.5"
          data-testid="lotus-selected-mineral"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">Selected mineral</div>
              <span className="mt-1 block min-w-0">
                <strong className="block text-sm" style={{ color: getSaltColorTokens(selectedLotusSalt).primary }}>{selectedLotusSalt.name}</strong>
                <span className="text-[10px] text-slate-400">{selectedLotusSalt.formula} · {selectedLotusForm?.label}</span>
              </span>
              {selectedLotusDropper.isBonus && (
                <span className="mt-1 inline-flex rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
                  Bonus · not Lotus
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>}
    {isRecipe ? <section className="rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4 shadow-xl sm:p-5" data-testid="concentrate-recipe-overview" data-concentrate-section="choose">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Choose</div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:items-start">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-fuchsia-100">{recipeHandoff?.name}</div>
          <p className="mt-1 text-xs text-slate-400">Choose a recipe, then choose how its salts are grouped.</p>
          <div className="mt-3">{renderRecipePicker()}</div>
        </div>
        <div className="min-w-0">
          <div className="mb-2 text-xs font-semibold text-slate-300">Bottle layout</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {recipeLayoutChoices.map(choice => {
              const definitions = recipeStockGroups(recipeTargets, choice.layout);
              const bottleAccents = definitions.map(group => {
                const token = group.id === 'hardness'
                  ? ION_MAP.calcium.color
                  : group.id === 'alkalinity'
                    ? ION_MAP.bicarbonate.color
                    : group.id === 'citrate'
                      ? ION_MAP.citrates.color
                      : ION_MAP[SALTS.find(item => item.id === group.saltIds[0])?.ions[0]?.ionId ?? 'magnesium'].color;
                const badge = group.id === 'hardness'
                  ? 'GH'
                  : group.id === 'alkalinity'
                    ? 'KH'
                    : group.id === 'citrate'
                      ? 'Cit'
                      : (SALTS.find(item => item.id === group.saltIds[0])?.formula ?? 'Salt').replace(/[₀-₉]/g, '').slice(0, 3);
                return { badge, accent: token };
              });
              const title = choice.layout === 'all-in-one'
                ? 'All-in-one'
                : choice.layout === 'gh-kh' ? 'GH + KH' : 'Separate salts';
              return <ConcentrateChoiceTile
                key={choice.layout}
                testId={`diy-layout-${choice.layout === 'individual' ? 'separate-salts' : choice.layout}`}
                title={title}
                description={`${choice.bottles} ${choice.bottles === 1 ? 'bottle' : 'bottles'} · strongest 1:${choice.strongestParts.toLocaleString()}`}
                badge={bottleAccents[0]?.badge ?? 'Salt'}
                accent={bottleAccents[0]?.accent ?? ION_MAP.magnesium.color}
                bottles={bottleAccents}
                selected={strategy === choice.layout}
                onClick={() => setStrategy(choice.layout)}
              />;
            })}
          </div>
        </div>
      </div>
    </section> : null}
    {restoreError && <div role="alert" className="rounded-xl border border-red-400/40 p-4 text-sm text-red-200">{restoreError} No stock was silently converted.
      <p className="mt-2">The saved record has not been changed. Starting a new plan keeps a local recovery copy first.</p>
      <button className={`${buttonClass} mt-3`} onClick={() => {
        if (!isRecipe && !archiveDiyConcentrateInputsForRecovery()) { setRestoreError('Could not preserve a local recovery copy. Free browser storage before replacing this plan.'); return; }
        setRestoreError('');
      }}>Start a new mass plan</button></div>}
    {legacy ? <section className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-5 space-y-3">
      <h3 className="font-semibold text-amber-100">Legacy volume-based stock — historical record</h3>
      <p className="text-sm">These original settings are not grams of finished concentrate. Do not use this rebuild for an already-prepared bottle; prepare a new stock.</p>
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(legacy, null, 2)}</pre>
      <label className="block text-xs">New target stock weight (g)<input className={inputClass} value={rebuildMass} onChange={e => setRebuildMass(e.target.value)} /></label>
      <button className={buttonClass} disabled={!Number.isFinite(Number(rebuildMass)) || Number(rebuildMass) <= 0} onClick={() => {
        setLegacyOriginal(legacy);
        const oldGroups = Array.isArray(legacy.groups) ? legacy.groups.filter(isRecord) : [];
        if (legacy.strategy === 'individual' || legacy.strategy === 'gh-kh' || legacy.strategy === 'all-in-one') setStrategy(legacy.strategy);
        setGroups(Object.fromEntries([...activeGroups.map(g => ({ ...g })), ...oldGroups.filter(g => typeof g.id === 'string')].map(g => {
          const id = String(g.id);
          const old = oldGroups.find(row => row.id === id);
          const oldStrength = Number(old?.strength ?? legacy.strength);
          return [id, { ...emptyGroup(id), strength: Number.isFinite(oldStrength) && oldStrength > 0 ? oldStrength : 20, totalStockMassG: Number(rebuildMass) }];
        })));
        setLegacy(null);
      }}>Rebuild by weight</button>
    </section> : !restoreError && <div ref={cardsRef} className="space-y-4">
      {isRecipe ? (
        <DiyRecipeDilutionWorkspace
          layout={strategy}
          saltTargets={recipeTargets}
          forms={recipeForms}
          dropsPerMl={dropperRates[tipKey]}
          dropperSetup={sharedDropperPanel}
          initialMixer={props.initialDiyRecipeMixer}
          onMixerChange={props.onDiyRecipeMixerChange}
          groups={activeGroups.map(group => {
            const state = groupFor(group.id);
            return {
              ...group,
              totalStockMassG: state.totalStockMassG,
              strength: state.strength,
              batchScale: state.batchScale ?? 1,
              scaleReadsTenth: state.scaleReadsTenth,
              hasPinnedTarget: Boolean(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop),
            };
          })}
          onPlanChange={applyDiyRecipeDilutionPlan}
        />
      ) : toolMode === 'lotus' ? (
        <LotusMassPreparationPanel
          dropper={selectedLotusDropper}
          style={tipKey}
          fallbackStraightDropsPerMl={props.dropsPerMl}
          calibration={shared[tipKey]}
          hasAnyMeasuredCalibration={hasAnyDiyDropperCalibration(shared)}
          defaultAcknowledged={defaultAcknowledgedStyles.length > 0}
          selectedDefaultAcknowledged={defaultAcknowledgedStyles.includes(tipKey)}
          bottleVolumeMl={props.lotusBottleVolumeMl}
          customBottleVolumeMl={props.lotusCustomBottleVolumeMl}
          onBottleVolumeChange={updateLotusBottleVolume}
          scaleReadsTenth={props.lotusScaleReadsTenth}
          onScaleReadsTenthChange={props.onLotusScaleReadsTenthChange}
          initialMixer={props.initialLotusMixer}
          onMixerChange={props.onLotusMixerChange}
          dropperSetup={
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5">
                <span className="text-xs font-semibold text-slate-200">Dropper tip style</span>
                <div className="grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-slate-700/70 bg-slate-900/70 p-1" role="group" aria-label="Lotus dropper tip style">
                  {(['straight', 'round'] as const).map(style => (
                    <button key={style} type="button" aria-pressed={tipKey === style} onClick={() => setTipKey(style)}
                      className={`min-h-10 rounded-md px-3 py-2 text-xs font-semibold capitalize transition ${
                        tipKey === style
                          ? 'bg-cyan-400/10 text-cyan-100 shadow-sm ring-1 ring-cyan-200/20'
                          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                      }`}>
                      {style === 'straight' ? 'Straight' : 'Round'}
                    </button>
                  ))}
                </div>
              </div>
              <SharedDropperCalibrationPanel
                dropperRates={dropperRates}
                sharedCalibrations={shared}
                selectedStyle={tipKey}
                defaultAcknowledgedStyles={defaultAcknowledgedStyles}
                onCalibrationChange={updateSharedCalibration}
                onUseDefault={acknowledgeDefaultRate}
                allowDefaultAcknowledgement
              />
            </div>
          }
        />
      ) : activeGroups.map(g => {
        const state = groupFor(g.id);
        let targets = Object.fromEntries(g.saltIds.map(id => [id, recipeTargets[id] ?? 0]));
        let groupForms = Object.fromEntries(g.saltIds.map(id => [id, recipeForms[id] ?? SALTS.find(s => s.id === id)?.defaultFormIdx ?? 0]));
        let strength = state.strength * (state.batchScale ?? 1);
        if (state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) {
          // Reformulation is a planning estimate. A measurement of the old
          // composition must not be treated as exact for the new composition.
          const pinned = computeRecipeMassStrengthForPhysicalSaltPpm({ saltTargets: targets, formIdxBySaltId: groupForms,
            totalStockMassG: state.totalStockMassG, finalWaterMassKg, calibration: waterEstimate, compositionKey: '', tipKey,
            physicalSaltPpmPerDrop: state.caCo3PpmPerDrop
              ? state.caCo3PpmPerDrop / physicalSaltCaCo3EquivalentFactor(g.saltIds[0], groupForms[g.saltIds[0]] ?? 0)
              : state.physicalSaltPpmPerDrop! });
          strength = pinned.valid ? pinned.strength : NaN;
        }
        const stockCardKey = 'diy-single-salt';
        return <MassStockCard key={stockCardKey} name={g.name} state={state} saltTargets={targets} forms={groupForms} strength={strength}
          finalLiters={finalLiters} finalWaterMassKg={finalWaterMassKg} finalLitersInput={finalLitersInput} volumeUnit={props.volumeUnit}
          onFinalLitersChange={updateFinalLitersInput}
          onToggleVolumeUnit={toggleMassVolumeUnit} tipKey={tipKey} waterEstimate={waterEstimate} percentMode={false} editableRecipeDose={false}
          onUpdate={patch => update(g.id, patch)} allowSaltMassEdit={false} diySingleSalt diyControls={diyControls}
          dropperSetup={sharedDropperPanel}
          initialMixer={props.initialDiySingleSaltMixer}
          onMixerChange={props.onDiySingleSaltMixerChange} />;
      })}
      {(isRecipe || toolMode === 'lotus') && <button className={`${buttonClass} ml-2`} onClick={async () => {
        setExportError('');
        if (!cardsRef.current) return;
        try {
          await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
          const { default: html2canvas } = await import('html2canvas');
          const canvas = await html2canvas(cardsRef.current, { backgroundColor: '#0f172a', scale: 2 });
          const anchor = document.createElement('a'); anchor.href = canvas.toDataURL('image/jpeg', 0.92); anchor.download = 'mass-concentrate-plan.jpg'; anchor.click();
        } catch { setExportError('Could not export the image. Use the text preparation download on each stock instead.'); }
      }}>Download plan image</button>}
      {exportError && <p role="alert" className="text-sm text-amber-200">{exportError}</p>}
    </div>}
    {tourOpen && <ConcentrateGuidedTour
      steps={tourSteps}
      onClose={closeTour}
      onFinish={finishTour}
      onNavigateToCalculator={navigateToCalculatorFromTour}
      mobileDialogMaxHeightVh={42}
      renderStepVisual={step => step.illustrationKey
        ? <GuidedTourIllustration illustrationKey={step.illustrationKey} />
        : null}
    />}
  </div>;
}

type DiyRecipeGroupSetting = {
  id: string;
  name: string;
  saltIds: string[];
  totalStockMassG: number;
  strength: number;
  batchScale: number;
  scaleReadsTenth?: boolean;
  hasPinnedTarget?: boolean;
};

function DiyRecipeDilutionWorkspace({ layout, saltTargets, forms, groups, onPlanChange, dropsPerMl, dropperSetup, initialMixer, onMixerChange }: {
  layout: RecipeStockLayout;
  saltTargets: Record<string, number>;
  forms: Record<string, number>;
  groups: DiyRecipeGroupSetting[];
  onPlanChange: (plan: DiyRecipeDilutionPlan) => void;
  dropsPerMl: number;
  dropperSetup: ReactNode;
  initialMixer?: ConcentrateMixerState;
  onMixerChange?: (mixer: ConcentrateMixerState) => void;
}) {
  const [brewVolumeMl, setBrewVolumeMl] = useState(initialMixer?.brewVolumeMl ?? DEFAULT_MIXER_BREW_VOLUME_ML);
  const [volumeUnit, setVolumeUnit] = useState<'mL' | 'L' | 'Gal'>(initialMixer?.volumeUnit ?? 'mL');
  const [mixDropInputs, setMixDropInputs] = useState<Record<string, string>>(() => initialMixer?.mixDropInputs ?? {});
  const [stockDropMeasurements, setStockDropMeasurements] = useState<Record<string, LotusStockDropMeasurement>>(
    () => loadDiyConcentrateInputs().lotusStockDropMeasurements ?? {},
  );
  const updateMixer = (patch: Partial<ConcentrateMixerState>) => {
    const next = { brewVolumeMl, mixDropInputs, volumeUnit, ...patch };
    setBrewVolumeMl(next.brewVolumeMl);
    setVolumeUnit(next.volumeUnit);
    setMixDropInputs(next.mixDropInputs);
    onMixerChange?.(next);
  };
  const updateStockDropMeasurement = (key: string, nextMeasurement: LotusStockDropMeasurement) => {
    const nextMeasurements = { ...stockDropMeasurements, [key]: nextMeasurement };
    setStockDropMeasurements(nextMeasurements);
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      lotusStockDropMeasurements: nextMeasurements,
    });
  };
  const [initialDilutionParts] = useState(() => {
    const stockDosePerLiter = groups.reduce((sum, group) => {
      const effectiveStrength = group.strength * (group.batchScale || 1);
      return Number.isFinite(effectiveStrength) && effectiveStrength > 0
        ? sum + group.totalStockMassG / effectiveStrength
        : sum;
    }, 0);
    return stockDosePerLiter > 0 ? Math.max(1, Math.round(1000 / stockDosePerLiter)) : 100;
  });
  const [requestedDilution, setRequestedDilution] = useState<{
    byLayout: Partial<Record<RecipeStockLayout, number>>;
    last: number;
  }>(() => ({ byLayout: { [layout]: initialDilutionParts }, last: initialDilutionParts }));
  const dilutionParts = requestedDilution.byLayout[layout] ?? requestedDilution.last;
  const [scaleSmallSaltBatch, setScaleSmallSaltBatch] = useState(() => groups.some(group => group.scaleReadsTenth ?? group.batchScale > 1));
  const plan = buildDiyRecipeDilutionPlan({
    saltTargets,
    formIdxBySaltId: forms,
    groups: groups.map(group => ({
      id: group.id,
      saltIds: group.saltIds,
      totalStockMassG: group.totalStockMassG / Math.max(1, group.batchScale || 1),
    })),
    dilutionParts,
    scaleSmallSaltBatch,
    minimumSaltMassMg: 100,
  });
  const planSignature = plan
    ? JSON.stringify(plan.groups.map(group => [
      group.id, group.strength, group.totalStockMassG, plan.batchScale, plan.scaleSmallSaltBatch,
    ]))
    : '';
  const groupSignature = JSON.stringify(groups.map(group => [
    group.id,
    group.totalStockMassG,
    group.strength,
    group.batchScale,
    group.scaleReadsTenth,
  ]));
  const latestPlanRef = useRef(plan);
  latestPlanRef.current = plan;
  const latestGroupsRef = useRef(groups);
  latestGroupsRef.current = groups;
  const latestOnPlanChangeRef = useRef(onPlanChange);
  latestOnPlanChangeRef.current = onPlanChange;
  const lastSyncedPlanSignatureRef = useRef('');

  useEffect(() => {
    if (!planSignature || planSignature === lastSyncedPlanSignatureRef.current) return;
    const timer = window.setTimeout(() => {
      const currentPlan = latestPlanRef.current;
      if (!currentPlan?.safe) return;
      const currentGroups = latestGroupsRef.current;
      const needsSync = currentPlan.groups.some(planned => {
        const current = currentGroups.find(group => group.id === planned.id);
        return !current
          || Math.abs(current.strength - planned.strength) > 1e-8
          || Math.abs(current.totalStockMassG - planned.unroundedTotalStockMassG) > 1e-8
          || Math.abs(current.batchScale - currentPlan.batchScale) > 1e-8
          || current.scaleReadsTenth !== currentPlan.scaleSmallSaltBatch
          || current.hasPinnedTarget === true;
      });
      lastSyncedPlanSignatureRef.current = planSignature;
      if (needsSync) latestOnPlanChangeRef.current(currentPlan);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [groupSignature, planSignature]);

  if (!plan) return <section className="rounded-2xl border border-amber-300/25 bg-amber-400/[0.06] p-4 text-sm text-amber-100" data-testid="diy-recipe-dilution-empty">
    Add at least one positive salt amount to build this recipe concentrate.
  </section>;
  if (!plan.safe) return <section
    className="rounded-2xl border border-red-300/30 bg-red-400/[0.07] p-4 text-sm text-red-100"
    data-testid="diy-recipe-no-safe-dilution"
    role="alert"
  >
    No safe concentrate strength is available for this recipe. {plan.limitingReason}
  </section>;

  const maxSafeDilutionParts = Math.max(1, plan.maxSafeDilutionParts);
  const hasUnknownSolubilityLimit = plan.groups.some(group => group.salts.some(salt =>
    getMassStockDissolvingLimit(salt.saltId, forms[salt.saltId] ?? 0)?.reliable === false,
  ));
  const bottleCapacityLiters = plan.groups.length
    ? Math.min(...plan.groups.map(group => group.totalStockMassG / group.doseGPerLiter))
    : 0;
  const totalStockMassG = plan.groups.reduce((sum, group) => sum + group.totalStockMassG, 0);
  const totalDoseGPerLiter = plan.totalDoseGPerLiter;
  const weighPrecision = scaleSmallSaltBatch ? 1 : 2;
  const saltRows = plan.groups.flatMap(group => {
    const groupInfo = groups.find(item => item.id === group.id);
    const stockPlan = buildMassStockPlan({ totalStockMassG: group.totalStockMassG, salts: group.salts });
    return group.salts.map(saltMass => {
      const salt = SALTS.find(item => item.id === saltMass.saltId);
      const target = saltTargets[saltMass.saltId] ?? 0;
      const formIdx = forms[saltMass.saltId] ?? salt?.defaultFormIdx ?? 0;
      const form = salt?.hydrationForms[formIdx];
      const ionTotals = computeIonTotals({ [saltMass.saltId]: target }, {}, 1);
      const solubilityInfo = getMassStockDissolvingLimit(saltMass.saltId, formIdx);
      const solubilityLimit = solubilityInfo?.reliable ? solubilityInfo.limitGPer100MlWater : null;
      const actualSolubility = stockPlan.valid && stockPlan.waterMassG > 0
        ? saltMass.physicalMassMg / 1000 / stockPlan.waterMassG * 100
        : Number.NaN;
      return {
        groupId: group.id,
        groupName: groupInfo?.name ?? group.id,
        saltId: saltMass.saltId,
        name: salt?.name ?? saltMass.saltId,
        color: salt ? getSaltColorTokens(salt).primary : undefined,
        target,
        formLabel: form?.label ?? 'selected form',
        physicalMassMg: saltMass.physicalMassMg,
        gh: computeGH(ionTotals),
        kh: computeKH(ionTotals),
        solubilityLimit,
        actualSolubility,
      };
    });
  });

  return <main className="space-y-3" data-testid="diy-recipe-strength-workspace">
    <section
      className="rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/[0.08] via-slate-800/80 to-fuchsia-500/[0.05] p-4 shadow-xl sm:p-5"
      data-testid="recipe-dose-result"
    >
      <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 rounded-xl border border-cyan-200/15 bg-slate-950/30 p-3">
          <label htmlFor="diy-recipe-dilution-control" className="block text-xs font-semibold text-cyan-100">
            Concentrate strength
          </label>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
              <span className="text-sm text-slate-300">1 part concentrate to</span>
              <strong className="text-2xl font-bold tabular-nums text-cyan-100">{plan.dilutionParts}</strong>
              <span className="text-sm text-slate-300">parts water</span>
            </div>
            {!hasUnknownSolubilityLimit && <button
              type="button"
              data-testid="diy-recipe-use-safe-cap"
              onClick={() => setRequestedDilution(previous => ({
                byLayout: { ...previous.byLayout, [layout]: plan.safeCapDilutionParts },
                last: plan.safeCapDilutionParts,
              }))}
              className="rounded-lg border border-cyan-300/35 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
            >
              Use safe cap 1:{plan.safeCapDilutionParts}
            </button>}
          </div>
          {!hasUnknownSolubilityLimit && <p className="mt-1.5 text-[11px] text-slate-300" data-testid="diy-recipe-safe-cap-reason">
            Safe cap 1:{plan.safeCapDilutionParts} — {plan.safeCapLimitingReason}. Limits assume ~20 °C; a cold bottle can form crystals.
          </p>}
          <input
            id="diy-recipe-dilution-control"
            type="range"
            min="1"
            max={maxSafeDilutionParts}
            step="1"
            value={plan.dilutionParts}
            onChange={event => {
              const next = Number(event.target.value);
              setRequestedDilution(previous => ({
                byLayout: { ...previous.byLayout, [layout]: next },
                last: next,
              }));
            }}
            aria-label="Water parts per concentrate part"
            data-testid="diy-recipe-dilution-control"
            className="mt-3 block min-h-11 w-full cursor-pointer accent-cyan-300"
            disabled={plan.maxSafeDilutionParts < 1}
          />
          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
            The 1 part concentrate is the combined dose from all bottles; the other {plan.dilutionParts} parts are brewing water by mass.
          </p>
          <p className="mt-2 text-xs font-semibold text-cyan-100" data-testid="diy-recipe-dose-summary">
            Dose all bottles together: {n(totalDoseGPerLiter, weighPrecision)} g total stock per 1 L of brewing water.
            {' '}{plan.groups.map(group => `${groups.find(item => item.id === group.id)?.name ?? group.id}: ${n(group.doseGPerLiter, weighPrecision)} g`).join(' + ')}.
          </p>
          <p
            className="mt-2 rounded-lg border border-amber-300/20 bg-amber-400/[0.06] px-2.5 py-2 text-[10px] leading-relaxed text-amber-100"
            data-testid="diy-recipe-dilution-limit"
            aria-live="polite"
          >
            Hard limit — maximum safe: 1 part to {plan.maxSafeDilutionParts} parts water. {plan.limitingReason}
          </p>
          {plan.cautions.map(caution => <p key={caution} data-testid="diy-recipe-dilution-caution" className="mt-2 text-[10px] leading-relaxed text-amber-100">
            {caution}
          </p>)}
        </div>

        <section
          className="rounded-xl border border-emerald-300/25 bg-emerald-400/[0.07] p-3"
          data-testid="diy-recipe-drinking-water"
          aria-label="Final drinking-water values"
        >
          <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-100/70">
            Final drinking water
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[
              ['GH', `${n(plan.drinkingWater.gh, 1)} mg/L as CaCO₃`],
              ['KH', `${n(plan.drinkingWater.kh, 1)} mg/L as CaCO₃`],
              ['TDS', `${n(plan.drinkingWater.tds, 1)} mg/L`],
            ].map(([label, value]) => <div key={label} className="min-w-0 rounded-lg border border-emerald-200/10 bg-slate-950/25 px-2 py-2">
              <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
              <div className="mt-1 break-words text-xs font-bold tabular-nums text-emerald-100 sm:text-sm">{value}</div>
            </div>)}
          </div>
        </section>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-700/60 bg-slate-800/65 p-4 shadow-xl sm:p-5" data-testid="mass-recipe-preparation-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Bottle contents</h3>
          <p className="mt-1 text-xs text-slate-400">Weigh the listed salts in each bottle, then add water to its total stock weight.</p>
        </div>
        <div className="min-w-0 rounded-xl border border-slate-700/60 bg-slate-950/30 px-3 py-2 text-right" data-testid="diy-recipe-batch-size">
          <div className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">Preparation batch</div>
          <div className="mt-0.5 text-sm font-bold tabular-nums text-cyan-100">
            {n(plan.batchScale, 2)}× batch · {n(totalStockMassG, weighPrecision)} g total stock
          </div>
          {scaleSmallSaltBatch && <div className="mt-0.5 text-[10px] text-slate-400">
            Covers about {n(bottleCapacityLiters, 1)} L of this recipe
          </div>}
        </div>
      </div>

      <label className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-slate-700/50 bg-slate-950/25 px-3 py-2 text-xs text-slate-200">
        <input
          type="checkbox"
          checked={scaleSmallSaltBatch}
          onChange={event => setScaleSmallSaltBatch(event.target.checked)}
          className="h-4 w-4 shrink-0 accent-cyan-300"
          aria-label="My scale reads 0.1 g"
        />
        <span>My scale reads 0.1 g</span>
        <span className="ml-auto text-right text-[10px] text-slate-500">Grow the batch until every salt is at least 0.1 g.</span>
      </label>
      {scaleSmallSaltBatch && <p className="mt-2 text-xs leading-relaxed text-slate-300" data-testid="diy-recipe-rounding-note">
        All weighable amounts use 0.1 g steps. Largest per-salt difference from the recipe: {n(plan.maxConcentrationDifferencePercent, 2)}%.
        {' '}Drinking-water readings and safety checks use these rounded weights.
      </p>}

      <div className="mt-3 grid min-w-0 gap-3" data-testid="diy-recipe-bottle-contents">
        {plan.groups.map(group => {
          const source = groups.find(item => item.id === group.id);
          const stockPlan = buildMassStockPlan({ totalStockMassG: group.totalStockMassG, salts: group.salts });
          return <section
            key={group.id}
            className="min-w-0 rounded-xl border border-slate-700/55 bg-slate-950/25 p-3"
            data-testid={`diy-recipe-bottle-${group.id}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="min-w-0 text-xs font-semibold text-fuchsia-100">{source?.name ?? group.id}</h4>
              <span className="shrink-0 rounded-full border border-slate-700/60 bg-slate-900/60 px-2 py-1 text-[10px] tabular-nums text-slate-300">
                {n(group.totalStockMassG, weighPrecision)} g total stock
              </span>
              <span
                className="basis-full rounded-lg border border-cyan-200/15 bg-cyan-300/[0.06] px-2.5 py-1.5 text-[10px] font-semibold tabular-nums text-cyan-100 sm:basis-auto"
                data-testid={`diy-recipe-bottle-dose-${group.id}`}
              >
                Add {n(group.doseGPerLiter, weighPrecision)} g of this bottle per 1 L brewing water
              </span>
            </div>
            {scaleSmallSaltBatch && group.salts.length > 1 && group.totalStockMassG > 200 && <p
              className="mt-2 rounded-lg border border-amber-300/25 bg-amber-400/[0.07] px-3 py-2 text-xs leading-relaxed text-amber-100"
              role="note"
              data-testid={`diy-recipe-large-bottle-${group.id}`}
            >
              This multi-salt bottle needs {n(group.totalStockMassG, 1)} g total stock. Choose Separate salts; that usually keeps each bottle near 100 g.
            </p>}
            <div className="mt-2 space-y-2">
              {group.salts.map(saltMass => {
                const salt = saltRows.find(row => row.groupId === group.id && row.saltId === saltMass.saltId);
                return <div
                  key={saltMass.saltId}
                  className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border border-slate-700/45 bg-slate-900/35 px-3 py-2"
                  data-testid={`diy-recipe-salt-row-${saltMass.saltId}`}
                >
                  <span className="min-w-0 text-xs font-semibold" style={salt?.color ? { color: salt.color } : undefined}>
                    {salt?.name ?? saltMass.saltId}
                    <span className="ml-1 text-[10px] font-normal text-slate-500">· {salt?.formLabel}</span>
                  </span>
                  <strong
                    className="shrink-0 text-xs font-bold tabular-nums text-slate-100"
                    data-testid={`diy-recipe-salt-weight-${saltMass.saltId}`}
                  >
                    {n(saltMass.physicalMassMg / 1000, scaleSmallSaltBatch ? 1 : 3)} g salt
                  </strong>
                </div>;
              })}
            </div>
            {stockPlan.valid && <div className="mt-3 rounded-lg border border-emerald-300/15 bg-emerald-400/[0.04] p-3">
              <ConcentratePreparationSteps
                totalStockMassG={stockPlan.totalStockMassG}
                waterMassG={stockPlan.waterMassG}
                doseGPerLiter={group.doseGPerLiter}
                weightPrecision={scaleSmallSaltBatch ? 1 : 3}
                saltLabel={group.salts.map(saltMass =>
                  `${n(saltMass.physicalMassMg / 1000, scaleSmallSaltBatch ? 1 : 3)} g ${SALTS.find(item => item.id === saltMass.saltId)?.name ?? saltMass.saltId}`,
                ).join(' + ')}
              />
            </div>}
            {group.salts.some(salt => getMassStockDissolvingLimit(salt.saltId, forms[salt.saltId] ?? 0)?.reliable === false) && (
              <p className="mt-2 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-xs leading-relaxed text-amber-100" role="status">
                No reliable dissolving limit for this salt. Check that it dissolves completely.
              </p>
            )}
            {(() => {
              if (!stockPlan.valid) return null;
              const calciteWarning = buildCalciteWarning({
                salts: group.salts.map(s => ({
                  saltId: s.saltId,
                  formIdx: forms[s.saltId],
                  physicalMassMg: s.physicalMassMg,
                })),
                addedWaterMassG: stockPlan.waterMassG,
                mode: 'diy',
                chalkFreeUpToParts: plan.chalkOnsetDilutionParts,
              });
              if (!calciteWarning) return null;
              return (
                <div
                  className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-xs leading-relaxed text-amber-100"
                  role="status"
                  data-testid={`diy-recipe-chalk-warning-${group.id}`}
                >
                  <p>{calciteWarning.body}</p>
                  {calciteWarning.detail && <p className="mt-1.5 text-amber-200/95">{calciteWarning.detail}</p>}
                </div>
              );
            })()}
            {group.solidWarnings.map((message, index) => (
              <SolidFormingPairWarningCard
                key={`${group.id}-${index}`}
                message={message}
                testId={`diy-recipe-solid-warning-${group.id}-${index}`}
              />
            ))}
          </section>;
        })}
      </div>

      <div className="mt-4">
        <ConcentrateDoseSection
          sectionTestId="diy-recipe-dose-section"
          mixerTestId="diy-recipe-mixer"
          brewVolumeSectionTestId="diy-recipe-brew-volume-section"
          brewVolumeValueTestId="diy-recipe-brew-volume-value"
          brewVolumeSliderTestId="diy-recipe-brew-volume-slider"
          volumeUnitsAriaLabel="DIY recipe brew volume units"
          subtitle="Enter drops from your recipe bottles. Starts at zero."
          dropperSetup={dropperSetup}
          finishedStockItems={plan.groups.map(group => {
            const source = groups.find(item => item.id === group.id);
            const storageKey = `diy-recipe:${group.id}`;
            return {
              id: group.id,
              label: source?.name ?? group.id,
              measurement: stockDropMeasurements[storageKey],
              onChange: next => updateStockDropMeasurement(storageKey, next),
            };
          })}
          recommendedDoseLine={buildDiyRecipeRecommendedDoseLine({
            brewVolumeMl,
            scaleReadsTenth: scaleSmallSaltBatch,
            bottles: plan.groups.map(group => {
              const source = groups.find(item => item.id === group.id);
              const resolved = resolveBottleDropMassG({
                dropsPerMl,
                densityGPerMl: 1,
                measurement: stockDropMeasurements[`diy-recipe:${group.id}`],
              });
              return {
                id: group.id,
                name: source?.name ?? group.id,
                doseGPerLiter: group.doseGPerLiter,
                gramsPerDrop: resolved.gramsPerDrop,
              };
            }),
          })}
          recommendedDoseTestId="diy-recipe-recommended-dose-line"
          brewVolumeMl={brewVolumeMl}
          volumeUnit={volumeUnit}
          onChangeBrewVolumeMl={nextMl => updateMixer({ brewVolumeMl: nextMl })}
          onChangeVolumeUnit={nextUnit => updateMixer({ volumeUnit: nextUnit })}
          onResetBrewVolume={() => updateMixer({ brewVolumeMl: DEFAULT_MIXER_BREW_VOLUME_ML, volumeUnit: 'mL' })}
          bottles={plan.groups.map(group => {
            const source = groups.find(item => item.id === group.id);
            const resolved = resolveBottleDropMassG({
              dropsPerMl,
              densityGPerMl: 1,
              measurement: stockDropMeasurements[`diy-recipe:${group.id}`],
            });
            return {
              id: group.id,
              label: source?.name ?? group.id,
              gramsPerDrop: resolved.gramsPerDrop,
              measured: resolved.measured,
              rowTestId: `diy-recipe-mixer-bottle-${group.id}`,
              inputTestId: `diy-recipe-mixer-drops-${group.id}`,
            };
          })}
          dropInputs={mixDropInputs}
          onChangeDropInput={(bottleId, nextValue) => updateMixer({ mixDropInputs: { ...mixDropInputs, [bottleId]: nextValue } })}
          scaleReadsTenth={scaleSmallSaltBatch}
          finishedWater={calculateDiyRecipeMixerResult({
            brewVolumeMl,
            bottles: plan.groups.map(group => {
              const resolved = resolveBottleDropMassG({
                dropsPerMl,
                densityGPerMl: 1,
                measurement: stockDropMeasurements[`diy-recipe:${group.id}`],
              });
              return {
                id: group.id,
                totalStockMassG: group.totalStockMassG,
                gramsPerDrop: resolved.gramsPerDrop,
                drops: Number(mixDropInputs[group.id] ?? 0),
                salts: group.salts.map(saltMass => ({
                  saltId: saltMass.saltId,
                  formIdx: forms[saltMass.saltId] ?? SALTS.find(item => item.id === saltMass.saltId)?.defaultFormIdx ?? 0,
                  physicalMassMg: saltMass.physicalMassMg,
                })),
              };
            }),
          })}
          finishedStrengthTestId="diy-recipe-mixed-strength"
          finishedIonsTestId="diy-recipe-mixed-ion-breakdown"
        />
      </div>

      <details className="mt-4 rounded-2xl border border-slate-700/60 bg-slate-900/50 p-4 shadow-lg sm:p-5" data-testid="diy-recipe-advanced" data-concentrate-section="details">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 marker:hidden">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Details</span>
            <span className="mt-0.5 block text-xs text-slate-400">Per-salt mg/L, hardness contributions, and solubility</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">Show</span>
        </summary>
        <div className="mt-3 space-y-2">
          {saltRows.map(row => <div key={`${row.groupId}-${row.saltId}`} className="min-w-0 rounded-lg border border-slate-700/50 bg-slate-900/35 px-3 py-2 text-[10px] text-slate-300">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="text-xs" style={row.color ? { color: row.color } : undefined}>{row.name}</strong>
              <span className="tabular-nums">Target: {n(row.target, 2)} mg/L of salt</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-slate-400">
              <span>GH: {n(row.gh, 2)} mg/L as CaCO₃</span>
              <span>KH: {n(row.kh, 2)} mg/L as CaCO₃</span>
              {row.solubilityLimit !== null && Number.isFinite(row.actualSolubility) && <>
                <span>Solubility: {n(row.actualSolubility, 2)} / {n(row.solubilityLimit, 2)} g per 100 g water</span>
                <span>Margin: {n(Math.max(0, row.solubilityLimit - row.actualSolubility), 2)} g</span>
              </>}
            </div>
          </div>)}
        </div>
      </details>
    </section>
  </main>;
}

function MassStockCard({ name, state, saltTargets, forms, strength, finalLiters, finalWaterMassKg, finalLitersInput, volumeUnit, onFinalLitersChange, onToggleVolumeUnit, tipKey, waterEstimate, onUpdate, percentMode, editableRecipeDose, allowSaltMassEdit, diySingleSalt, diyControls, dropperSetup, initialMixer, onMixerChange }: {
  name: string; state: Group; saltTargets: Record<string, number>; forms: Record<string, number>; strength: number; finalLiters: number; finalWaterMassKg: number;
  finalLitersInput: string; volumeUnit: 'liters' | 'gallons'; onFinalLitersChange: (value: string) => void; onToggleVolumeUnit: () => void;
  tipKey: 'straight' | 'round';
  waterEstimate: StockDropCalibration; onUpdate: (patch: Partial<Group>) => void; percentMode: boolean; editableRecipeDose: boolean; allowSaltMassEdit: boolean; diySingleSalt: boolean; diyControls: ReactNode;
  dropperSetup?: ReactNode;
  initialMixer?: ConcentrateMixerState;
  onMixerChange?: (mixer: ConcentrateMixerState) => void;
}) {
  const [singleBrewVolumeMl, setSingleBrewVolumeMl] = useState(
    initialMixer?.brewVolumeMl ?? (Number.isFinite(finalLiters) && finalLiters > 0 ? Math.round(finalLiters * 1000) : DEFAULT_MIXER_BREW_VOLUME_ML),
  );
  const [singleMixerUnit, setSingleMixerUnit] = useState<'mL' | 'L' | 'Gal'>(initialMixer?.volumeUnit ?? 'mL');
  const [singleMixDropInputs, setSingleMixDropInputs] = useState<Record<string, string>>(() => initialMixer?.mixDropInputs ?? {});
  const updateSingleMixer = (patch: Partial<ConcentrateMixerState>) => {
    const next = {
      brewVolumeMl: singleBrewVolumeMl,
      mixDropInputs: singleMixDropInputs,
      volumeUnit: singleMixerUnit,
      ...patch,
    };
    setSingleBrewVolumeMl(next.brewVolumeMl);
    setSingleMixerUnit(next.volumeUnit);
    setSingleMixDropInputs(next.mixDropInputs);
    onMixerChange?.(next);
    if (patch.brewVolumeMl !== undefined && Number.isFinite(patch.brewVolumeMl) && patch.brewVolumeMl > 0) {
      const nextLiters = patch.brewVolumeMl / 1000;
      onFinalLitersChange(String(volumeUnit === 'gallons' ? Number((nextLiters / 3.785411784).toFixed(4)) : Number(nextLiters.toFixed(4))));
    }
  };
  const [massInput, setMassInput] = useState(Number.isFinite(state.totalStockMassG) ? n(state.totalStockMassG, 2) : '');
  const [strengthInput, setStrengthInput] = useState(Number.isFinite(state.strength) ? n(state.strength, 2) : '');
  const initialDoseMassG = state.totalStockMassG / strength * finalWaterMassKg;
  const [doseMassInput, setDoseMassInput] = useState(
    Number.isFinite(initialDoseMassG) && initialDoseMassG > 0 ? n(initialDoseMassG, 3) : '',
  );
  const [dropsInput, setDropsInput] = useState(state.calibration?.basis === 'stock' ? String(state.calibration.drops) : '');
  const [weighedInput, setWeighedInput] = useState(state.calibration?.basis === 'stock' ? String(state.calibration.massG) : '');
  const [targetMgInput, setTargetMgInput] = useState(String(state.desiredSaltMassMg ?? 40));
  const initialSaltId = Object.keys(saltTargets)[0] ?? '';
  const canUseCaCo3Target = Object.keys(saltTargets).length === 1
    && physicalSaltCaCo3EquivalentFactor(initialSaltId, forms[initialSaltId] ?? 0) > 0;
  const [dropTargetInput, setDropTargetInput] = useState(String(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop ?? (canUseCaCo3Target ? 5 : 1)));
  const [dropBasis, setDropBasis] = useState<'salt-mg' | 'caco3'>(state.caCo3PpmPerDrop ? 'caco3' : state.physicalSaltPpmPerDrop ? 'salt-mg' : canUseCaCo3Target ? 'caco3' : 'salt-mg');
  const dropTargetEditedRef = useRef(Boolean(state.caCo3PpmPerDrop || state.physicalSaltPpmPerDrop));
  const [calibrationError, setCalibrationError] = useState('');
  const [dropTargetError, setDropTargetError] = useState('');
  const [jpgStatus, setJpgStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const preparationCardRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (Number.isFinite(state.totalStockMassG) && state.totalStockMassG > 0) {
      setMassInput(n(state.totalStockMassG, 2));
    }
    const nextStrength = state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop ? strength : state.strength;
    setStrengthInput(Number.isFinite(nextStrength) ? n(nextStrength, 2) : '');
  }, [state.totalStockMassG, state.strength, state.physicalSaltPpmPerDrop, state.caCo3PpmPerDrop, strength]);
  useEffect(() => {
    if (!Number.isFinite(state.totalStockMassG) || state.totalStockMassG <= 0 || !Number.isFinite(strength) || strength <= 0) return;
    const doseGramsPerLiter = state.totalStockMassG / strength;
    const doseMassG = doseGramsPerLiter * finalWaterMassKg;
    if (Number.isFinite(doseMassG) && doseMassG > 0) {
      setDoseMassInput(n(doseMassG, 6));
    }
  }, [state.totalStockMassG, strength, finalWaterMassKg]);
  useEffect(() => {
    // Keep the shared DIY controls mounted as the selected salt changes, but
    // restore this salt's own card inputs just as a keyed card previously did.
    setMassInput(String(state.totalStockMassG));
    setStrengthInput(String(
      state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop ? strength : state.strength,
    ));
    setDoseMassInput(
      Number.isFinite(initialDoseMassG) && initialDoseMassG > 0
        ? String(initialDoseMassG)
        : '',
    );
    setDropsInput(state.calibration?.basis === 'stock' ? String(state.calibration.drops) : '');
    setWeighedInput(state.calibration?.basis === 'stock' ? String(state.calibration.massG) : '');
    setTargetMgInput(String(state.desiredSaltMassMg ?? 40));
    setDropTargetInput(String(
      state.caCo3PpmPerDrop
      ?? state.physicalSaltPpmPerDrop
      ?? (canUseCaCo3Target ? 5 : 1),
    ));
    dropTargetEditedRef.current = Boolean(state.caCo3PpmPerDrop || state.physicalSaltPpmPerDrop);
    setDropBasis(
      state.caCo3PpmPerDrop
        ? 'caco3'
        : state.physicalSaltPpmPerDrop
          ? 'salt-mg'
          : canUseCaCo3Target ? 'caco3' : 'salt-mg',
    );
    setCalibrationError('');
    setDropTargetError('');
    setJpgStatus('idle');
  }, [state.id]);
  const requestedTargetValue = dropTargetInput.trim() ? Number(dropTargetInput) : Number.NaN;
  const isUneditedDefaultTarget = diySingleSalt
    && !dropTargetEditedRef.current
    && !state.caCo3PpmPerDrop
    && !state.physicalSaltPpmPerDrop;
  const targetPlan = diySingleSalt && !percentMode
    ? planSingleSaltDropTarget({
      saltTargets,
      formIdxBySaltId: forms,
      targetValue: requestedTargetValue,
      targetBasis: dropBasis,
      totalStockMassG: state.totalStockMassG,
      finalWaterMassKg,
      calibration: waterEstimate,
      compositionKey: '',
      tipKey,
      lowerUnsafeDefault: isUneditedDefaultTarget,
    })
    : null;
  const effectiveStrength = targetPlan?.valid
    ? targetPlan.strength
    : targetPlan?.requestedStrength ?? strength;
  useEffect(() => {
    if (targetPlan?.valid && targetPlan.lowered && isUneditedDefaultTarget) {
      setDropTargetInput(n(targetPlan.targetValue, 2));
    }
  }, [targetPlan, isUneditedDefaultTarget]);
  useEffect(() => {
    if (!diySingleSalt || targetPlan?.valid !== true
      || Math.abs(state.strength - targetPlan.strength) < 1e-10) return;
    onUpdate({
      strength: targetPlan.strength,
      batchScale: 1,
      ...(isUneditedDefaultTarget ? {
        physicalSaltPpmPerDrop: undefined,
        caCo3PpmPerDrop: undefined,
      } : {}),
    });
  }, [diySingleSalt, isUneditedDefaultTarget, onUpdate, state.strength, targetPlan]);
  const unscaledSalts = recipeStockSaltMasses(saltTargets, forms, effectiveStrength);
  const scaleReadsTenth = diySingleSalt && Boolean(state.scaleReadsTenth);
  const singleSaltScalePlan = scaleReadsTenth && unscaledSalts.length === 1
    ? planSingleSaltTenthGramBatch({
      saltMassG: unscaledSalts[0].physicalMassMg / 1000,
      totalStockMassG: state.totalStockMassG,
      doseGPerLiter: state.totalStockMassG / effectiveStrength,
    })
    : null;
  const resultStockMassG = singleSaltScalePlan?.totalStockMassG ?? state.totalStockMassG;
  const resultStrength = singleSaltScalePlan?.strength ?? effectiveStrength;
  const weighPrecision = scaleReadsTenth ? 1 : 3;
  const salts = recipeStockSaltMasses(saltTargets, forms, resultStrength);
  const activeSingleSaltId = salts[0]?.saltId ?? Object.keys(saltTargets)[0] ?? '';
  const activeSingleSaltFormIdx = forms[activeSingleSaltId] ?? 0;
  const equivalentFactor = salts.length === 1 ? physicalSaltCaCo3EquivalentFactor(salts[0].saltId, forms[salts[0].saltId] ?? 0) : 0;
  const compositionKey = stockCompositionKey(salts, resultStockMassG, forms);
  const measured = resolveStockDropCalibration(state.calibration, compositionKey, tipKey);
  const calibration = measured.basis === 'stock' ? state.calibration : waterEstimate;
  const result = computeRecipeMassDropEquivalents({ saltTargets, formIdxBySaltId: forms, strength: resultStrength, totalStockMassG: resultStockMassG, calibration, finalWaterMassKg, compositionKey, tipKey });
  const warnings = checkMassConcentrate({
    strength: resultStrength,
    saltTargets,
    formIdxBySaltId: forms,
    totalStockMassG: resultStockMassG,
    fixedConcentration: diySingleSalt && Boolean(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop),
    enforceModelCap: !(diySingleSalt && !percentMode),
  });
  const targetError = diySingleSalt && targetPlan?.valid === false
    ? targetPlan.reason
    : scaleReadsTenth && !singleSaltScalePlan
      ? 'This salt and dose cannot be prepared accurately with 0.1 g steps. Turn off the scale option or adjust the dose.'
      : '';
  const preparedMass = result.valid && !targetError ? result : null;
  const saltMassG = salts.reduce((total, item) => total + item.physicalMassMg / 1000, 0);
  const minWaterAndBottle = computeMinimumWaterAndBottleG({ salts, formIdxBySaltId: forms });
  const minBottleG = minWaterAndBottle.minStockMassG > 0 ? Math.ceil(minWaterAndBottle.minStockMassG) : null;
  const minWaterG = minWaterAndBottle.minWaterMassG > 0 ? Math.ceil(minWaterAndBottle.minWaterMassG * 10) / 10 : null;
  const exceedsDissolvingLimit = minWaterAndBottle.minWaterMassG > 0
    && (!result.valid || result.waterMassG + 1e-9 < minWaterAndBottle.minWaterMassG);
  const saltGPer100MlWater = result.valid && result.waterMassG > 0
    ? saltMassG / result.waterMassG * 100
    : Number.NaN;
  const unsupportedSolubilitySalt = salts.find(salt =>
    getMassStockDissolvingLimit(salt.saltId, forms[salt.saltId] ?? 0)?.reliable === false,
  );
  const solubilityInfo = salts.length === 1
    ? getMassStockDissolvingLimit(salts[0].saltId, forms[salts[0].saltId] ?? 0)
    : unsupportedSolubilitySalt
      ? getMassStockDissolvingLimit(unsupportedSolubilitySalt.saltId, forms[unsupportedSolubilitySalt.saltId] ?? 0)
      : null;
  const safeDissolvingLimitGPer100Ml = solubilityInfo
    ? solubilityInfo.limitGPer100MlWater * solubilityInfo.safetyFactor
    : null;
  const isSolubilityUnknown = Boolean(unsupportedSolubilitySalt) || solubilityInfo?.reliable === false;
  const willDissolve = !unsupportedSolubilitySalt && solubilityInfo?.reliable !== false && !exceedsDissolvingLimit
    && (safeDissolvingLimitGPer100Ml == null || saltGPer100MlWater <= safeDissolvingLimitGPer100Ml);
  const activeGramsPerDrop = measured.gramsPerDrop ?? waterEstimate.massG / waterEstimate.drops;
  const showDropperPrecisionTip = !percentMode && shouldShowDropperPrecisionTip({
    totalStockMassG: resultStockMassG,
    strength: resultStrength,
    gramsPerDrop: activeGramsPerDrop,
  });
  const singleSaltSafeCap = diySingleSalt && !percentMode
    ? computeSingleSaltSafeCap({
      saltTargets,
      formIdxBySaltId: forms,
      targetBasis: dropBasis,
      totalStockMassG: state.totalStockMassG,
      finalWaterMassKg,
      calibration: waterEstimate,
      compositionKey: '',
      tipKey,
    })
    : null;
  const recommendedStrength = percentMode || salts.some(salt =>
    getMassStockDissolvingLimit(salt.saltId, forms[salt.saltId] ?? 0)?.reliable === false,
  ) ? null : recommendMassConcentrateStrength({
    saltTargets, formIdxBySaltId: forms, totalStockMassG: resultStockMassG,
    gramsPerDrop: activeGramsPerDrop,
  });
  const parsedDoseMassG = doseMassInput.trim() === '' ? Number.NaN : Number(doseMassInput);
  const parsedDoseGramsPerLiter = Number.isFinite(finalWaterMassKg) && finalWaterMassKg > 0
    ? parsedDoseMassG / finalWaterMassKg
    : Number.NaN;
  const requestedDoseStrength = computeRecipeMassStrengthForDose({
    totalStockMassG: resultStockMassG,
    doseGramsPerLiter: parsedDoseGramsPerLiter,
  });
  const doseExceedsSafeRecommendation = editableRecipeDose && requestedDoseStrength.valid
    && (recommendedStrength === null || requestedDoseStrength.strength > recommendedStrength);
  const safeDoseGramsPerLiter = recommendedStrength && recommendedStrength > 0
    ? resultStockMassG / recommendedStrength
    : null;
  const blocked = !result.valid || warnings.some(w => w.severity === 'error') || Boolean(targetError);
  const saltLabel = salts.map(s => `${n(s.physicalMassMg / 1000, scaleReadsTenth ? 1 : 3)} g ${SALTS.find(item => item.id === s.saltId)?.name ?? s.saltId}`).join(' + ');
  const doseMassG = result.valid ? percentMode ? Number(targetMgInput) / result.totalSaltMgPerStockG : result.doseMassG : NaN;
  const diyPpmCaCo3PerDrop = preparedMass && equivalentFactor > 0 && preparedMass.totalSaltMgPerDrop !== null
    ? preparedMass.totalSaltMgPerDrop * equivalentFactor / finalWaterMassKg : null;
  const dropMass = result.valid ? result.gramsPerDrop : null;
  const exactDrops = dropMass ? doseMassG / dropMass : NaN;
  const roundedDrops = Number.isFinite(exactDrops) ? Math.round(exactDrops) : NaN;
  const physicalDeliveredMg = result.valid && dropMass ? roundedDrops * dropMass * result.totalSaltMgPerStockG : NaN;
  const recipeDeliveredIons = result.valid && result.ionPpmPerDrop && Number.isFinite(roundedDrops)
    ? Object.entries(result.ionPpmPerDrop).map(([ion, ppm]) => `${ion}: ${n(ppm * roundedDrops)} mg/L`).join(' · ') : '';
  const isChlorideSaltWithoutDoseEditor = diySingleSalt
    && (Object.hasOwn(saltTargets, 'nacl') || Object.hasOwn(saltTargets, 'kcl'));
  const updateDropTarget = (value: string, basis: 'salt-mg' | 'caco3' = dropBasis) => {
    setDropTargetInput(value);
    if (diySingleSalt) {
      dropTargetEditedRef.current = true;
      const targetValue = value.trim() ? Number(value) : Number.NaN;
      const next = planSingleSaltDropTarget({
        saltTargets,
        formIdxBySaltId: forms,
        targetValue,
        targetBasis: basis,
        totalStockMassG: state.totalStockMassG,
        finalWaterMassKg,
        calibration: waterEstimate,
        compositionKey: '',
        tipKey,
      });
      setDropTargetError(next.valid ? '' : next.reason);
      if (next.valid) {
        onUpdate({
          strength: next.strength,
          batchScale: 1,
          physicalSaltPpmPerDrop: basis === 'salt-mg' ? targetValue : undefined,
          caCo3PpmPerDrop: basis === 'caco3' ? targetValue : undefined,
        });
      }
      return;
    }
    const targetValue = value.trim() ? Number(value) : Number.NaN;
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setDropTargetError('Enter a positive target per drop.');
      return;
    }

    const physicalSaltPpmPerDrop = basis === 'caco3' && equivalentFactor > 0
      ? targetValue / equivalentFactor
      : targetValue;
    const next = computeRecipeMassStrengthForPhysicalSaltPpm({
      saltTargets,
      formIdxBySaltId: forms,
      totalStockMassG: state.totalStockMassG,
      calibration: waterEstimate,
      finalWaterMassKg,
      compositionKey,
      tipKey,
      physicalSaltPpmPerDrop,
    });
    if (!next.valid) {
      setDropTargetError(next.reason);
      return;
    }

    onUpdate({
      strength: next.strength,
      batchScale: 1,
      physicalSaltPpmPerDrop: basis === 'caco3' ? undefined : targetValue,
      caCo3PpmPerDrop: basis === 'caco3' ? targetValue : undefined,
    });
    setDropTargetError('');
    setCalibrationError('');
  };
  const savePreparationJpg = async () => {
    const source = preparationCardRef.current;
    if (!source || jpgStatus === 'saving') return;
    setJpgStatus('saving');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(source, {
        backgroundColor: '#1e293b',
        scale: 2,
        useCORS: true,
        logging: false,
        onclone: clonedDocument => clonedDocument
          .querySelectorAll<HTMLElement>('[data-diy-preparation-export-ignore]')
          .forEach(element => element.remove()),
      });
      const jpg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
      if (!jpg) throw new Error('Preparation card JPG could not be created.');
      const url = URL.createObjectURL(jpg);
      const link = document.createElement('a');
      const saltSlug = (SALTS.find(item => item.id === state.saltIds[0])?.name ?? 'single-salt')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      link.href = url;
      link.download = `diy-${saltSlug || 'single-salt'}-preparation.jpg`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setJpgStatus('saved');
      window.setTimeout(() => setJpgStatus('idle'), 2200);
    } catch {
      setJpgStatus('error');
    }
  };
  if (diySingleSalt) return <div data-testid="mass-stock-card">
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.06fr)_minmax(390px,0.94fr)]" data-testid="mass-diy-layout">
    <div className="space-y-4" data-testid="mass-diy-controls">
      {diyControls}
      <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-5" data-testid="mass-stock-setup">
      <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200/70">
        <span className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
          <span>Concentrate weight</span>
        </span>
        <HelpTip
          testId={`mass-water-volume-help-${state.id}`}
          label="Water weighing explanation"
          text="Use the brew water slider in Dose below to change the finished brewing-water amount."
          align="right"
        />
      </div>
      <div className="mt-3">
        <label className="block rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Concentrate weight</span>
          <span className="mt-1 flex items-center gap-2">
            <input aria-label={`${name} target stock weight in grams`} className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" inputMode="decimal"
              value={massInput} onChange={e => { setMassInput(e.target.value); onUpdate({ totalStockMassG: e.target.value.trim() ? Number(e.target.value) : NaN, batchScale: 1 }); }} />
            <span className="text-sm text-slate-400">g</span>
          </span>
        </label>
      </div>
    </section>

    {!isChlorideSaltWithoutDoseEditor && <section className="rounded-2xl border border-cyan-300/25 bg-slate-800/70 p-4 shadow-xl sm:p-5" data-testid="mass-stock-dose">
      <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200/70">
        <Droplet className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
        <span>Dose target</span>
        <HelpTip
          testId={`mass-dose-help-${state.id}`}
          label="Dose target explanation"
          text="Choose whether the per-drop target is expressed as mg/L as CaCO₃ or mg/L of salt. The planned strength uses your stock weight and water calibration; verify drops with the finished stock before relying on them."
        />
      </div>
      {percentMode ? <label className="mt-3 block rounded-xl border border-cyan-200/20 bg-slate-950/25 px-3 py-2.5">
        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Salt dose (mg)</span>
        <input aria-label={`${name} desired salt dose in milligrams`} className="mt-1 w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none"
          inputMode="decimal" value={targetMgInput} onChange={e => { setTargetMgInput(e.target.value); onUpdate({ desiredSaltMassMg: e.target.value.trim() ? Number(e.target.value) : NaN }); }} />
      </label> : <>
        <div className={`mt-3 grid ${canUseCaCo3Target ? 'grid-cols-2' : 'grid-cols-1'} gap-1 rounded-lg border border-cyan-200/15 bg-slate-950/30 p-1`} role="group" aria-label="Drop target basis">
          {canUseCaCo3Target && <button type="button" onClick={() => { setDropBasis('caco3'); updateDropTarget(dropTargetInput, 'caco3'); }} aria-pressed={dropBasis === 'caco3'} disabled={equivalentFactor <= 0}
            className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${dropBasis === 'caco3' ? 'bg-cyan-400/15 text-cyan-100 shadow-sm' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'} disabled:cursor-not-allowed disabled:opacity-40`}>mg/L as CaCO₃</button>}
          <button type="button" onClick={() => { setDropBasis('salt-mg'); updateDropTarget(dropTargetInput, 'salt-mg'); }} aria-pressed={dropBasis === 'salt-mg'}
            className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${dropBasis === 'salt-mg' ? 'bg-cyan-400/15 text-cyan-100 shadow-sm' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}>mg/L of salt per drop</button>
        </div>
        {diySingleSalt && canUseCaCo3Target && <SingleSaltTargetIllustration
          saltId={activeSingleSaltId}
          formIdx={activeSingleSaltFormIdx}
          targetValue={Number(dropTargetInput)}
          basis={dropBasis}
        />}
        <label className="mt-3 block rounded-xl border border-cyan-200/20 bg-slate-950/25 px-3 py-2.5">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {dropBasis === 'caco3' ? 'Target mg/L as CaCO₃ per drop' : 'Target mg/L of salt per drop'}
          </span>
          <span className="mt-1 flex items-center gap-2">
            <input aria-label={dropBasis === 'caco3'
              ? diySingleSalt ? 'DIY mg/L as CaCO3 per drop' : `${name} mg/L as CaCO3 per drop`
              : diySingleSalt ? 'DIY mg/L of salt per drop' : `${name} mg/L of salt per drop`}
              className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" inputMode="decimal"
              value={targetPlan?.valid && targetPlan.lowered ? n(targetPlan.targetValue, 2) : dropTargetInput} onChange={e => updateDropTarget(e.target.value)} />
            <span className="shrink-0 text-[10px] text-slate-400">{dropBasis === 'caco3' ? 'mg/L as CaCO₃' : 'mg/L of salt'}</span>
          </span>
        </label>
        {singleSaltSafeCap && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              data-testid="diy-single-use-safe-cap"
              onClick={() => updateDropTarget(n(singleSaltSafeCap.safeCapTarget, 2), dropBasis)}
              className="rounded-lg border border-cyan-300/35 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-400/25"
            >
              Use safe cap {n(singleSaltSafeCap.safeCapTarget, 2)} {dropBasis === 'caco3' ? 'mg/L as CaCO₃' : 'mg/L'}
            </button>
            <p className="text-[11px] text-slate-300" data-testid="diy-single-safe-cap-reason">
              Safe cap {n(singleSaltSafeCap.safeCapTarget, 2)} — {singleSaltSafeCap.limitingReason}. Limits assume ~20 °C; a cold bottle can form crystals.
            </p>
          </div>
        )}
        <p className="mt-2 text-xs text-cyan-100/65">Stock strength and preparation update automatically.</p>
        {targetPlan?.valid && targetPlan.lowered && <p role="status" className="mt-2 text-xs text-amber-200">
          Default adjusted only as far as the existing hard safety check requires.
        </p>}
        {(diySingleSalt ? targetError : dropTargetError) && <p role="alert" className="mt-2 text-xs text-amber-200">{diySingleSalt ? targetError : dropTargetError}</p>}
      </>}
      {(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) && <p className="mt-2 text-xs text-amber-100">
        Pinned target: {n(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop!)} {state.caCo3PpmPerDrop ? 'mg/L as CaCO₃' : 'mg/L of salt'} per drop.
      </p>}
      {(!Number.isFinite(doseMassG) || doseMassG <= 0) && <p role="alert" className="mt-3 text-xs text-red-200">Enter a positive, finite salt dose and brewing-water amount.</p>}
      {!blocked && Number.isFinite(doseMassG) && doseMassG > 0 && <div className="mt-3 rounded-xl border border-emerald-300/20 bg-emerald-400/[0.07] p-3 text-sm text-emerald-50">
        {!diySingleSalt && <>
          <p>Dose <strong className="text-lg text-emerald-200">{n(doseMassG, weighPrecision)} g stock</strong> for {n(finalLiters)} L brewing water.</p>
          <p className="mt-1 text-xs text-emerald-100">Per 1 L brewing water: {n(resultStockMassG / resultStrength, weighPrecision)} g of this bottle.</p>
        </>}
        {doseMassG > resultStockMassG && <p className="mt-2 text-xs text-amber-200">This dose needs more than one prepared bottle. Prepare enough stock at the same mass fraction.</p>}
        <p className="mt-2 text-xs">{measured.basis === 'stock' ? 'Measured finished-stock calibration' : 'Water-based planning estimate — not measured finished stock'}.</p>
        {diyPpmCaCo3PerDrop !== null && <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-emerald-200/15 bg-slate-950/25 px-3 py-2" data-testid="mass-diy-per-drop-equivalent">
          <div>
            <p className="text-[10px] font-semibold text-emerald-100">CaCO₃-equivalent per drop</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-emerald-200">+{n(diyPpmCaCo3PerDrop)} mg/L as CaCO₃ <span className="text-[10px] font-normal text-slate-400">in {n(finalLiters)} L</span></p>
          </div>
          <span className="shrink-0 text-[10px] font-medium text-slate-400">{measured.basis === 'stock' ? 'Measured stock' : 'Estimated'}</span>
        </div>}
        <details className="mt-2 rounded-lg border border-emerald-200/15 bg-slate-950/20 px-3 py-2" data-testid={`mass-stock-dose-details-${state.id}`}>
          <summary className="cursor-pointer text-xs text-emerald-100/80">Dose details</summary>
          {Number.isFinite(exactDrops) && <p className="mt-2 text-xs">Exact: {n(exactDrops)} drops · Rounded: {roundedDrops} drops → {n(physicalDeliveredMg)} mg of salt ({n(physicalDeliveredMg / finalWaterMassKg)} mg/L of salt).</p>}
          {recipeDeliveredIons && <p className="mt-1 text-xs text-slate-300">Rounded-drop ions: {recipeDeliveredIons}</p>}
          {diyPpmCaCo3PerDrop !== null && <p className="mt-1 text-xs text-slate-300">The CaCO₃-equivalent per-drop value is a planning reference, not an additional ion or independent GH/KH target.</p>}
          {(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) && <p className="mt-1 text-xs text-amber-100">
            Pinned planning target: {n(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop!)} {state.caCo3PpmPerDrop ? 'mg/L as CaCO₃' : 'mg/L of salt'} per drop. Stock weight, final-water amount, and water-tip estimate update the planned strength. Verify the newly prepared stock before relying on drops.
          </p>}
        </details>
      </div>}
    </section>}

    </div>
    <div className="space-y-4 lg:sticky lg:top-4" data-testid="mass-diy-preparation">
    <section ref={preparationCardRef} className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[0.08] via-slate-800/75 to-slate-800/70 p-4 shadow-xl sm:p-5" data-testid="mass-stock-preparation-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-200/75">
          <ListChecks className="h-4 w-4 text-emerald-200/80" aria-hidden="true" />
          <span>Preparation</span>
        </div>
        <button type="button" onClick={savePreparationJpg} disabled={jpgStatus === 'saving'} data-diy-preparation-export-ignore
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200/25 bg-slate-950/25 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-100 hover:border-emerald-200/55 hover:bg-emerald-400/10 disabled:cursor-wait disabled:opacity-70"
          aria-label="Save preparation card as JPG">{jpgStatus === 'saving' ? 'Saving…' : jpgStatus === 'saved' ? 'Saved JPG' : jpgStatus === 'error' ? 'Try again' : 'Save JPG'}</button>
      </div>
      <h2 className="mt-1 text-base font-semibold text-white">Make this concentrate</h2>
      {diySingleSalt && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] px-3 py-2 text-xs font-semibold text-amber-100" data-testid="mass-single-scale-toggle">
        <input
          type="checkbox"
          checked={scaleReadsTenth}
          onChange={event => onUpdate({ scaleReadsTenth: event.target.checked })}
          className="h-4 w-4 accent-amber-300"
          aria-label="My scale reads 0.1 g"
        />
        My scale reads 0.1 g
      </label>}
      {scaleReadsTenth && singleSaltScalePlan && <p className="mt-2 rounded-lg border border-amber-300/15 bg-amber-400/[0.04] px-3 py-2 text-xs text-amber-100" data-testid="mass-single-scale-summary">
        Batch size: {n(singleSaltScalePlan.totalStockMassG, 1)} g total stock · largest salt difference from recipe: {n(singleSaltScalePlan.largestDifferencePercent, 2)}%.
      </p>}
      {!blocked && preparedMass && <div className="mt-3">
        <ConcentratePreparationSteps
          totalStockMassG={preparedMass.totalStockMassG}
          waterMassG={preparedMass.waterMassG}
          saltLabel={saltLabel}
          doseGPerLiter={resultStockMassG / resultStrength}
          weightPrecision={scaleReadsTenth ? 1 : 3}
        />
      </div>}
      {exceedsDissolvingLimit && !state.physicalSaltPpmPerDrop && !state.caCo3PpmPerDrop && minWaterG !== null && minBottleG !== null && (
        <div className="mt-3 rounded-xl border border-rose-300/30 bg-rose-400/[0.08] p-3 text-xs text-rose-100" role="alert" data-testid="mass-min-bottle-notice">
          <p>
            This combination cannot dissolve within the 85% limit at 20 °C — needs at least <strong>{n(minWaterG, 1)} g</strong> of water (smallest bottle for this: <strong>{minBottleG} g</strong>).
          </p>
          <button
            type="button"
            onClick={() => {
              setMassInput(String(minBottleG));
              onUpdate({ totalStockMassG: minBottleG, batchScale: 1 });
            }}
            className="mt-2 rounded-lg border border-rose-200/40 bg-rose-400/15 px-3 py-1.5 text-xs font-semibold text-rose-50 hover:bg-rose-400/25"
          >
            Use {minBottleG} g bottle
          </button>
        </div>
      )}
      {showDropperPrecisionTip && !blocked && (
        <p className="mt-2 rounded-lg border border-sky-300/20 bg-sky-400/[0.06] px-3 py-2 text-xs text-sky-100" data-testid="mass-dropper-precision-tip">
          A weaker bottle is easier to dose precisely.
        </p>
      )}
      <div data-testid="mass-stock-dissolving-status" className={`mt-3 flex items-center justify-between gap-3 rounded-xl border px-3 py-3 ${isSolubilityUnknown ? 'border-amber-300/25 bg-amber-400/[0.08] text-amber-50' : willDissolve ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-50' : 'border-rose-300/30 bg-rose-400/[0.08] text-rose-50'}`}>
        <span className="flex items-center gap-2">
          {willDissolve
            ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            : <AlertTriangle className={`h-4 w-4 ${isSolubilityUnknown ? 'text-amber-300' : 'text-rose-300'}`} aria-hidden="true" />}
          {unsupportedSolubilitySalt || solubilityInfo?.reliable === false
            ? 'No reliable dissolving limit. Check that it dissolves completely.'
            : willDissolve ? 'Dissolves at this concentration' : 'Exceeds 85% dissolving limit'}
        </span>
        <strong className="text-right text-[10px] tabular-nums">
          {solubilityInfo?.reliable === false
            ? `Precautionary ceiling ${solubilityInfo.limitGPer100MlWater} g per 100 g water`
            : `${Number.isFinite(saltGPer100MlWater) ? saltGPer100MlWater.toFixed(2) : '—'} / ${safeDissolvingLimitGPer100Ml == null ? '—' : safeDissolvingLimitGPer100Ml.toFixed(2)} g per 100 g water`}
        </strong>
      </div>
      {warnings.map((warning, i) => isSolidFormingPairWarning(warning)
        ? <SolidFormingPairWarningCard key={i} message={warning.message} testId={`mass-solid-warning-${state.id}-${i}`} />
        : <p key={i} role={warning.severity === 'error' ? 'alert' : undefined}
          className={`mt-2 text-xs ${warning.severity === 'error' ? 'text-red-200' : warning.severity === 'warning' ? 'text-amber-200' : 'text-slate-400'}`}>{warning.message}</p>)}
    </section>

    <ConcentrateDoseSection
      sectionTestId="diy-single-dose-section"
      mixerTestId="diy-single-mixer"
      brewVolumeSectionTestId="diy-single-brew-volume-section"
      brewVolumeValueTestId="diy-single-brew-volume-value"
      brewVolumeSliderTestId="diy-single-brew-volume-slider"
      volumeUnitsAriaLabel="DIY single salt brew volume units"
      subtitle="Enter drops from this concentrate bottle. Starts at zero."
      dropperSetup={dropperSetup}
      beforeMixer={
        <div className="space-y-2">
          {state.calibration && measured.basis === 'unavailable' && (
            <p className="rounded-xl border border-amber-300/25 bg-amber-300/5 p-3 text-xs text-amber-200">
              The stock composition or tip changed. Recalibrate this finished stock before using measured drops.
            </p>
          )}
          <details className="rounded-xl border border-sky-300/20 bg-slate-950/35 p-3" data-testid="mass-stock-calibration">
            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-sky-100 marker:hidden">
              <span>Weigh drops from this bottle (optional)</span>
              <span className="text-[10px] font-normal text-slate-400">
                {measured.basis === 'stock' ? 'Measured' : 'Drop figures are estimates'}
              </span>
            </summary>
            <p className="mt-2 text-xs text-slate-400">
              Tare a receiving cup, hold the dropper vertically, and weigh counted drops of this finished concentrate. Separate from water-tip calibration.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs">Counted stock drops<input aria-label={`${name} counted stock drops`} className={inputClass} value={dropsInput} onChange={event => setDropsInput(event.target.value)} /></label>
              <label className="text-xs">Measured stock weight (g)<input aria-label={`${name} measured stock weight`} className={inputClass} value={weighedInput} onChange={event => setWeighedInput(event.target.value)} /></label>
            </div>
            <button type="button" className={`${buttonClass} mt-3`} onClick={() => {
              if (![Number(dropsInput), Number(weighedInput)].every(value => Number.isFinite(value) && value > 0)) { setCalibrationError('Enter a positive drop count and actual stock weight.'); return; }
              onUpdate({ calibration: { basis: 'stock', drops: Number(dropsInput), massG: Number(weighedInput), compositionKey, tipKey } });
              setCalibrationError('');
            }}>Use measured stock calibration</button>
            {calibrationError && <p role="status" className="mt-2 text-xs text-amber-200">{calibrationError}</p>}
          </details>
        </div>
      }
      brewVolumeMl={singleBrewVolumeMl}
      volumeUnit={singleMixerUnit}
      onChangeBrewVolumeMl={nextMl => updateSingleMixer({ brewVolumeMl: nextMl })}
      onChangeVolumeUnit={nextUnit => updateSingleMixer({ volumeUnit: nextUnit })}
      onResetBrewVolume={() => updateSingleMixer({ brewVolumeMl: DEFAULT_MIXER_BREW_VOLUME_ML, volumeUnit: 'mL' })}
      bottles={[{
        id: activeSingleSaltId || 'single',
        label: SALTS.find(item => item.id === activeSingleSaltId)?.name ?? name,
        gramsPerDrop: dropMass ?? (waterEstimate.massG / waterEstimate.drops),
        measured: measured.basis === 'stock',
        rowTestId: 'diy-single-mixer-bottle',
        inputTestId: 'diy-single-mixer-drops',
      }]}
      dropInputs={singleMixDropInputs}
      onChangeDropInput={(bottleId, nextValue) => updateSingleMixer({ mixDropInputs: { ...singleMixDropInputs, [bottleId]: nextValue } })}
      scaleReadsTenth={scaleReadsTenth}
      finishedWater={calculateSingleSaltMixerResult({
        brewVolumeMl: singleBrewVolumeMl,
        saltId: activeSingleSaltId,
        formIdx: activeSingleSaltFormIdx,
        totalStockMassG: resultStockMassG,
        physicalMassMg: salts[0]?.physicalMassMg ?? 0,
        gramsPerDrop: dropMass ?? (waterEstimate.massG / waterEstimate.drops),
        drops: Number(singleMixDropInputs[activeSingleSaltId || 'single'] ?? 0),
      })}
      finishedStrengthTestId="diy-single-mixed-strength"
      finishedIonsTestId="diy-single-mixed-ion-breakdown"
    />

    <details className="rounded-2xl border border-slate-700/60 bg-slate-900/50 p-4 shadow-lg sm:p-5" data-testid="mass-stock-advanced-strength" data-concentrate-section="details">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 marker:hidden">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Details</span>
          <span className="mt-0.5 block text-xs text-slate-400">Bottle strength, per-drop figures, solubility, and advanced settings</span>
        </div>
        <span className="text-[11px] font-semibold text-slate-400">Show</span>
      </summary>
      <div className="mt-3 space-y-3">
        {!percentMode && <label className="block text-xs">Recipe strength (× one-liter equivalents)
          <input aria-label={`${name} recipe strength`} className={inputClass} inputMode="decimal" value={strengthInput}
            onChange={e => { setStrengthInput(e.target.value); onUpdate({ strength: e.target.value.trim() ? Number(e.target.value) : NaN, batchScale: 1, physicalSaltPpmPerDrop: undefined, caCo3PpmPerDrop: undefined }); }} />
        </label>}
        {!percentMode && <div className="space-y-2">
          <button className={buttonClass} disabled={recommendedStrength === null} onClick={() => onUpdate({ strength: recommendedStrength!, batchScale: 1, physicalSaltPpmPerDrop: undefined, caCo3PpmPerDrop: undefined })}>
            {recommendedStrength === null ? 'No concern-free recommendation at this weight' : `Use conservative recommendation ×${recommendedStrength}`}
          </button>
          <p className="text-xs text-slate-400">Uses the 85% dissolving limit at ~20 °C, reactive-pair checks, and the ×500 model cap. A cold bottle can form crystals.</p>
        </div>}
      </div>
    </details>
    </div>
    </div>
  </div>;
  return <article className="space-y-4" data-testid="mass-stock-card">
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.06fr)_minmax(390px,0.94fr)]" data-testid={`mass-recipe-layout-${state.id}`}>
      <div className="space-y-4" data-testid={`mass-recipe-controls-${state.id}`}>
        <section className="rounded-2xl border border-slate-700/60 bg-slate-800/70 p-4 shadow-xl sm:p-5">
          <h3 className="font-semibold text-fuchsia-100">{name}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label data-testid="mass-recipe-stock-weight" className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5 text-xs">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Concentrate weight</span>
              <span className="mt-1 flex items-center gap-2">
                <input aria-label={`${name} target stock weight in grams`} className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" inputMode="decimal" placeholder="e.g. 100" value={massInput}
                  onChange={e => {
                    const value = e.target.value;
                    const totalStockMassG = value.trim() ? Number(value) : Number.NaN;
                    setMassInput(value);
                    const patch: Partial<Group> = { totalStockMassG, batchScale: 1 };
                    if (editableRecipeDose && !state.physicalSaltPpmPerDrop && !state.caCo3PpmPerDrop) {
                      const next = computeRecipeMassStrengthForDose({
                        totalStockMassG,
                        doseGramsPerLiter: parsedDoseGramsPerLiter,
                      });
                      if (next.valid) patch.strength = next.strength;
                    }
                    onUpdate(patch);
                  }} />
                <span className="text-sm text-slate-400">g</span>
              </span>
            </label>
            {!percentMode && <label className="rounded-xl border border-slate-700/60 bg-slate-950/25 px-3 py-2.5 text-xs">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Recipe strength</span>
              <span className="mt-1 flex items-center gap-2">
                <input aria-label={`${name} recipe strength`} className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" inputMode="decimal" value={strengthInput}
                  onChange={e => { setStrengthInput(e.target.value); onUpdate({ strength: e.target.value.trim() ? Number(e.target.value) : NaN, batchScale: 1, physicalSaltPpmPerDrop: undefined, caCo3PpmPerDrop: undefined }); }} />
                <span className="text-sm text-slate-400">×</span>
              </span>
              <span className="mt-1 block text-[10px] text-slate-500">One-liter recipe equivalents</span>
            </label>}
          </div>
          {!result.valid ? <p role="alert" className="mt-3 text-sm text-red-200">{result.reason}</p> : <>
            <div className="mt-3 rounded-xl border border-slate-700/60 bg-slate-950/25 p-3">
              <p className="text-xs text-slate-400">{n(result.strengthPercentWw)}% w/w · {n(result.totalSaltMgPerStockG)} mg salt / g stock</p>
              <div className="mt-2 space-y-2">{salts.map(s => {
                const salt = SALTS.find(item => item.id === s.saltId)!;
                const form = salt.hydrationForms[forms[salt.id] ?? salt.defaultFormIdx ?? 0];
                return <div key={salt.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span style={{ color: getSaltColorTokens(salt).primary }}>{salt.name} <small className="text-slate-400">({form?.label})</small></span>
                  {allowSaltMassEdit && salts.length === 1 ? <label className="text-xs">Salt mass (g)<input aria-label={`${name} salt mass in grams`} className={`${inputClass} max-w-32`} inputMode="decimal" value={n(s.physicalMassMg / 1000, 6)}
                    onChange={e => { const next = Number(e.target.value); if (Number.isFinite(next) && next > 0 && s.physicalMassMg > 0) {
                      const scaled = scaleMassStockForSaltEdit(state, s.physicalMassMg / 1000, next);
                      if (scaled) onUpdate({ ...scaled, strength: state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop ? strength : state.strength, physicalSaltPpmPerDrop: undefined, caCo3PpmPerDrop: undefined });
                    } }} /></label>
                    : <strong>{n(s.physicalMassMg / 1000)} g</strong>}
                </div>;
              })}</div>
            </div>
            {(state.batchScale ?? 1) !== 1 && <p className="text-xs text-slate-400">Prepared batch scaled ×{n(state.batchScale ?? 1)} at unchanged mass fraction. This bottle contains ×{n(strength)} one-liter recipe equivalents; the reference strength control stays ×{n(state.strength)}.</p>}
            {(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) && <p className="text-xs text-amber-100">Pinned target: {n(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop!)} {state.caCo3PpmPerDrop ? 'mg/L as CaCO₃' : 'mg/L of salt'} per drop.</p>}
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-950/50 p-3 text-sm">
              <span>Water <strong className="block text-cyan-200">{n(result.waterMassG)} g</strong></span>
              <span>Total contents <strong className="block text-fuchsia-100">{n(result.totalStockMassG)} g</strong></span>
            </div>
          </>}
        </section>

        {!isChlorideSaltWithoutDoseEditor && <section className="rounded-2xl border border-cyan-300/25 bg-slate-800/70 p-4 shadow-xl sm:p-5">
          <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-200/70">
            <Droplet className="h-4 w-4 text-cyan-300/80" aria-hidden="true" />
            <span>Dose target</span>
            <HelpTip testId={`mass-dose-help-${state.id}`} label="Dose target explanation"
              text="Choose whether the per-drop target is expressed as mg/L as CaCO₃ or mg/L of salt. The planned strength uses your stock weight and water calibration; verify drops with the finished stock before relying on them." />
          </div>
          {percentMode && <label className="mt-3 block rounded-xl border border-cyan-200/20 bg-slate-950/25 px-3 py-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Salt dose (mg)</span>
            <input aria-label={`${name} desired salt dose in milligrams`} className="mt-1 w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" value={targetMgInput}
              onChange={e => { setTargetMgInput(e.target.value); onUpdate({ desiredSaltMassMg: e.target.value.trim() ? Number(e.target.value) : NaN }); }} />
          </label>}
          {!percentMode && <>
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-cyan-200/15 bg-slate-950/30 p-1" role="group" aria-label="Drop target basis">
              <button type="button" onClick={() => { setDropBasis('caco3'); updateDropTarget(dropTargetInput, 'caco3'); }} aria-pressed={dropBasis === 'caco3'} disabled={equivalentFactor <= 0}
                className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${dropBasis === 'caco3' ? 'bg-cyan-400/15 text-cyan-100 shadow-sm' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'} disabled:cursor-not-allowed disabled:opacity-40`}>mg/L as CaCO₃</button>
              <button type="button" onClick={() => { setDropBasis('salt-mg'); updateDropTarget(dropTargetInput, 'salt-mg'); }} aria-pressed={dropBasis === 'salt-mg'}
                className={`rounded-md px-2 py-1.5 text-[11px] font-semibold transition ${dropBasis === 'salt-mg' ? 'bg-cyan-400/15 text-cyan-100 shadow-sm' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}>mg/L of salt per drop</button>
            </div>
            <label className="mt-3 block rounded-xl border border-cyan-200/20 bg-slate-950/25 px-3 py-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {dropBasis === 'caco3' ? 'Target mg/L as CaCO₃ per drop' : 'Target mg/L of salt per drop'}
              </span>
              <span className="mt-1 flex items-center gap-2">
                <input aria-label={dropBasis === 'caco3'
                  ? `${name} mg/L as CaCO3 per drop`
                  : `${name} mg/L of salt per drop`}
                  className="w-full bg-transparent text-xl font-semibold tabular-nums text-white outline-none" inputMode="decimal"
                  value={dropTargetInput} onChange={e => updateDropTarget(e.target.value)} />
                <span className="shrink-0 text-[10px] text-slate-400">{dropBasis === 'caco3' ? 'mg/L as CaCO₃' : 'mg/L of salt'}</span>
              </span>
            </label>
            <p className="mt-2 text-xs text-cyan-100/65">Stock strength and preparation update automatically.</p>
            {dropTargetError && <p role="alert" className="mt-2 text-xs text-amber-200">{dropTargetError}</p>}
          </>}
          {(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) && <p className="mt-2 text-xs text-amber-100">
            Pinned target: {n(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop!)} {state.caCo3PpmPerDrop ? 'mg/L as CaCO₃' : 'mg/L of salt'} per drop.
          </p>}
          {(!Number.isFinite(doseMassG) || doseMassG <= 0) && <p role="alert" className="mt-3 text-xs text-red-200">Enter a positive, finite salt dose and brewing-water amount.</p>}
          {(editableRecipeDose || (!blocked && Number.isFinite(doseMassG) && doseMassG > 0)) && <div
            data-testid={editableRecipeDose ? 'recipe-dose-result' : undefined}
            className={`mt-3 rounded-xl border p-4 text-sm ${
              doseExceedsSafeRecommendation
                ? 'border-amber-300/30 bg-amber-400/[0.08]'
                : 'border-emerald-400/30 bg-emerald-400/10'
            }`}
          >
            {editableRecipeDose && <div className="flex flex-wrap items-center gap-2">
              <label className="flex flex-wrap items-baseline gap-x-1.5 font-medium text-emerald-100">
                <span>Dose</span>
                <input
                  aria-label={`${name} dose in grams`}
                  data-testid={`recipe-dose-grams-${state.id}`}
                  className="min-w-[1ch] border-0 bg-transparent p-0 text-right text-lg font-bold tabular-nums text-emerald-200 outline-none focus-visible:underline focus-visible:decoration-emerald-200 focus-visible:underline-offset-4"
                  style={{ width: `${Math.max(1, doseMassInput.length)}ch` }}
                  inputMode="decimal"
                  value={doseMassInput}
                  onChange={event => {
                    const value = event.target.value;
                    setDoseMassInput(value);
                    const requestedDoseMassG = value.trim() === '' ? Number.NaN : Number(value);
                    const next = computeRecipeMassStrengthForDose({
                      totalStockMassG: state.totalStockMassG,
                      doseGramsPerLiter: Number.isFinite(finalWaterMassKg) && finalWaterMassKg > 0
                        ? requestedDoseMassG / finalWaterMassKg
                        : Number.NaN,
                    });
                    if (next.valid) {
                      onUpdate({
                        strength: next.strength,
                        batchScale: 1,
                        physicalSaltPpmPerDrop: undefined,
                        caCo3PpmPerDrop: undefined,
                      });
                      setCalibrationError('');
                    }
                  }}
                />
                <span>g stock for {n(finalLiters)} L brewing water.</span>
              </label>
            </div>}
            {editableRecipeDose && !requestedDoseStrength.valid && <p role="alert" data-testid="recipe-dose-input-error" className="mt-2 text-xs text-red-200">
              Enter a positive, finite dose in g/L. The last valid stock strength remains in use.
            </p>}
            {doseExceedsSafeRecommendation && <div role="alert" data-testid="recipe-dose-safety" className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-xs text-amber-100">
              <p>This dose makes the stock too concentrated for the conservative modeled safety recommendation.</p>
              {safeDoseGramsPerLiter !== null
                ? <p className="mt-1">Use at least <strong>{n(safeDoseGramsPerLiter, 5)} g/L</strong> (about {n(safeDoseGramsPerLiter * finalWaterMassKg, 5)} g for this brew) at up to ×{n(recommendedStrength!)} strength to preserve the recipe target.</p>
                : <p className="mt-1">No safe grams-per-liter recommendation is available for this stock weight and recipe. Increase the stock weight or revise the recipe.</p>}
            </div>}
            {!blocked && Number.isFinite(doseMassG) && doseMassG > 0 && <>
              {!editableRecipeDose && <p>Dose <strong className="text-lg text-emerald-200">{n(doseMassG, 5)} g stock</strong> for {n(finalLiters)} L brewing water.</p>}
              {doseMassG > state.totalStockMassG && <p className="mt-2 text-xs text-amber-200">This dose needs more than one prepared bottle. Prepare enough stock at the same mass fraction.</p>}
              <p className="mt-2 text-xs">{measured.basis === 'stock' ? 'Measured finished-stock calibration' : 'Water-based planning estimate — not measured finished stock'}.</p>
              <details className="mt-2 rounded-lg border border-emerald-200/15 bg-slate-950/20 px-3 py-2" data-testid={`mass-stock-dose-details-${state.id}`}>
                <summary className="cursor-pointer text-xs text-emerald-100/80">Dose details</summary>
                {Number.isFinite(exactDrops) && <p className="mt-2 text-xs">Exact: {n(exactDrops)} drops · Rounded: {roundedDrops} drops → {n(physicalDeliveredMg)} mg of salt ({n(physicalDeliveredMg / finalWaterMassKg)} mg/L of salt).</p>}
                {recipeDeliveredIons && <p className="mt-1 text-xs text-slate-400">Rounded-drop ions: {recipeDeliveredIons}</p>}
                {diySingleSalt && equivalentFactor > 0 && result.totalSaltMgPerDrop !== null && <p className="mt-1 text-xs text-slate-400">DIY spreadsheet basis: {n(result.totalSaltMgPerDrop * equivalentFactor / finalWaterMassKg)} mg/L as CaCO₃ per drop. This equivalent is not an additional ion or an independent GH/KH target.</p>}
                {(state.physicalSaltPpmPerDrop || state.caCo3PpmPerDrop) && <p className="mt-1 text-xs text-amber-100">Pinned planning target: {n(state.caCo3PpmPerDrop ?? state.physicalSaltPpmPerDrop!)} {state.caCo3PpmPerDrop ? 'mg/L as CaCO₃' : 'mg/L of salt'} per drop. Stock weight, final-water amount, and water-tip estimate update the planned strength. Verify the newly prepared stock before relying on drops.</p>}
              </details>
              {state.calibration && measured.basis === 'unavailable' && <p className="mt-2 text-xs text-amber-200">The stock composition or tip changed. Recalibrate this finished stock before using measured drops.</p>}
            </>}
          </div>}
        </section>}
      </div>

      <div className="space-y-4" data-testid={`mass-recipe-preparation-${state.id}`}>
        <section ref={preparationCardRef} className="rounded-2xl border border-emerald-300/25 bg-gradient-to-br from-emerald-400/[0.08] via-slate-800/75 to-slate-800/70 p-4 shadow-xl sm:p-5" data-testid="mass-recipe-preparation-card">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-200/75">
              <ListChecks className="h-4 w-4 text-emerald-200/80" aria-hidden="true" />
              <span>Preparation</span>
            </div>
            <span className="text-right text-[10px] text-slate-400">Salt + water · not the bottle</span>
          </div>
          <h4 className="mt-1 text-base font-semibold text-white">Make this concentrate</h4>
          {!blocked && preparedMass && <div className="mt-3">
            <ConcentratePreparationSteps totalStockMassG={result.totalStockMassG} waterMassG={result.waterMassG} saltLabel={saltLabel} />
          </div>}
          {preparedMass && <div className={`mt-3 flex items-center justify-between gap-3 rounded-xl border px-3 py-3 ${willDissolve ? 'border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-50' : 'border-rose-300/30 bg-rose-400/[0.08] text-rose-50'}`}>
            <span className="flex items-center gap-2">
              {willDissolve ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />}
              {solubilityInfo?.reliable === false
                ? 'No reliable dissolving limit. Check that it dissolves completely.'
                : willDissolve ? 'Dissolves at this concentration' : 'May not fully dissolve'}
            </span>
            <strong className="text-right text-[10px] tabular-nums">
              {solubilityInfo?.reliable === false
                ? `Precautionary ceiling ${solubilityInfo.limitGPer100MlWater} g per 100 g water`
                : `${Number.isFinite(saltGPer100MlWater) ? saltGPer100MlWater.toFixed(2) : '—'} / ${solubilityInfo ? (solubilityInfo.limitGPer100MlWater * solubilityInfo.safetyFactor).toFixed(2) : '—'} g per 100 g water`}
            </strong>
          </div>}
          {warnings.map((warning, i) => isSolidFormingPairWarning(warning)
            ? <SolidFormingPairWarningCard key={i} message={warning.message} testId={`mass-solid-warning-${state.id}-${i}`} />
            : <p key={i} role={warning.severity === 'error' ? 'alert' : undefined}
              className={`mt-2 text-xs ${warning.severity === 'error' ? 'text-red-200' : warning.severity === 'warning' ? 'text-amber-200' : 'text-slate-400'}`}>{warning.message}</p>)}
          {preparedMass && <button className="mt-3 rounded-lg border border-emerald-200/25 bg-slate-950/25 px-3 py-2 text-xs font-semibold text-emerald-100 hover:border-emerald-200/55 hover:bg-emerald-400/10"
            disabled={blocked || !Number.isFinite(doseMassG) || doseMassG <= 0} onClick={() => downloadText(`${state.id}-stock-preparation.txt`,
              [name, `${n(preparedMass.strengthPercentWw)}% w/w; total stock ${n(preparedMass.totalStockMassG)} g`,
                ...buildConcentratePreparationSteps({ totalStockMassG: preparedMass.totalStockMassG, waterMassG: preparedMass.waterMassG, saltLabel }),
                CONCENTRATE_WEIGHT_NOTE, `Dose ${n(doseMassG)} g stock for ${n(finalLiters)} L. Drops: ${measured.basis === 'stock' ? 'measured finished-stock' : 'water-based estimate; verify finished stock'}.`,
                ...warnings.map(w => w.message)].join('\n\n'))}>Download preparation text</button>}
        </section>

        <details className="rounded-xl border border-sky-300/20 bg-slate-900/55 p-4" data-testid="mass-stock-calibration">
          <summary className="cursor-pointer text-sm font-semibold text-sky-100">
            Calibrate this finished stock by weight
            <span className="mt-1 block text-xs font-normal text-slate-400">Separate from water-tip calibration</span>
          </summary>
          <p className="mt-3 text-xs text-slate-400">Tare a receiving cup. Hold the dropper vertically and weigh counted drops of this actual finished stock. Use the same tip. This calibration is saved to this stock separately from the shared water calibration.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs">Counted stock drops<input aria-label={`${name} counted stock drops`} className={inputClass} value={dropsInput} onChange={event => setDropsInput(event.target.value)} /></label>
            <label className="text-xs">Measured stock weight (g)<input aria-label={`${name} measured stock weight`} className={inputClass} value={weighedInput} onChange={event => setWeighedInput(event.target.value)} /></label>
          </div>
          <button type="button" className={`${buttonClass} mt-3`} onClick={() => {
            if (![Number(dropsInput), Number(weighedInput)].every(value => Number.isFinite(value) && value > 0)) { setCalibrationError('Enter a positive drop count and actual stock weight.'); return; }
            onUpdate({ calibration: { basis: 'stock', drops: Number(dropsInput), massG: Number(weighedInput), compositionKey, tipKey } });
            setCalibrationError('');
          }}>Use measured stock calibration</button>
          {calibrationError && <p role="status" className="mt-2 text-xs text-amber-200">{calibrationError}</p>}
        </details>

        <details className="rounded-2xl border border-slate-700/60 bg-slate-900/45 p-4" data-testid="mass-stock-advanced-strength">
          <summary className="cursor-pointer text-sm font-semibold text-slate-200">Advanced stock safety</summary>
          <div className="mt-3 space-y-3">
            {!percentMode && <div className="space-y-2">
              <button className={buttonClass} disabled={recommendedStrength === null} onClick={() => onUpdate({ strength: recommendedStrength!, batchScale: 1, physicalSaltPpmPerDrop: undefined, caCo3PpmPerDrop: undefined })}>
                {recommendedStrength === null ? 'No concern-free recommendation at this weight' : `Use conservative recommendation ×${recommendedStrength}`}
              </button>
              <p className="text-xs text-slate-400">Uses the 85% dissolving limit at ~20 °C, reactive-pair checks, and the ×500 model cap. A cold bottle can form crystals.</p>
            </div>}
          </div>
        </details>
      </div>
    </div>
  </article>;
}
