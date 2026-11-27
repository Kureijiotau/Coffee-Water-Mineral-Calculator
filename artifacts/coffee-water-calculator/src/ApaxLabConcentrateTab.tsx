import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BottleWine, ChevronDown, CircleHelp, Pipette, Scale } from 'lucide-react';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
  withDiyLotusCalibration,
  withDiyLotusDefaultCalibrationAcknowledgement,
} from './accountSyncStorage';
import { ConcentrateIonRows, ionProfileTds } from './ConcentrateIonRows';
import { ConcentrateChoiceTile } from './ConcentrateChoiceTile';
import { ConcentrateDoseSection, DEFAULT_MIXER_BREW_VOLUME_ML } from './ConcentrateDoseSection';
import { ConcentrateWorkspaceHeader } from './ConcentrateWorkspaceHeader';
import {
  buildApaxRecommendedDoseLine,
  resolveBottleDropMassG,
} from './concentrateDoseModel';
import { calculateConcentrateMix, concentrateStockIonMgPerDrop } from './fixedConcentrateMix';
import {
  APAX_CONCENTRATE_DENSITY_G_PER_ML,
  APAX_LAB_RECIPES,
  getApaxBatchIngredients,
  getApaxConcentrateStrength,
  getApaxReferenceDose,
} from './apaxLabConcentrates';
import { buildCalciteWarning } from './calciteSaturation';
import {
  getDiyDropperRateForStyle,
  hasAnyDiyDropperCalibration,
  lotusMeasuredDropsPerMl,
  type LotusDropperCalibration,
  type LotusDropperStyle,
  type LotusStockDropMeasurement,
  type LotusStyleCalibrationInputs,
} from './lotusConcentrate';
import type { ConcentrateMixerState, FixedBottleVolumeMl } from './concentrateWorkspaceState';
import {
  MAX_CONCENTRATE_BOTTLE_VOLUME_ML,
  MIN_CONCENTRATE_BOTTLE_VOLUME_ML,
  parseCustomBottleVolumeMl,
} from './concentrateBottleVolume';
import { ConcentrateGuidedTour, type ConcentrateTourCloseReason } from './ConcentrateGuidedTour.tsx';
import { GuidedTourIllustration } from './GuidedTourIllustration';
import { getConcentrateTourSteps, hasSeenConcentrateTour, rememberConcentrateTour } from './concentrateGuidedTour';
import { APAX_PRAY_STEP, buildApaxPreparationPlan } from './apaxLabPreparation';
import { CONCENTRATE_WEIGHT_NOTE } from './concentratePreparation';
import prayingFrog from './assets/frog-pray.png';

const inputClass = 'mt-1 w-full rounded-lg border border-slate-600/70 bg-slate-950/60 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-cyan-300';
const tourButtonClass = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cyan-200/20 bg-cyan-300/[0.06] px-3 py-1.5 text-[11px] font-semibold text-cyan-100 transition hover:border-cyan-200/40 hover:bg-cyan-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200';
const APAX_TOUR_STEPS = getConcentrateTourSteps('apax', true);
/** Label colours of each real bottle, top to bottom (amber glass, black dropper). */
const APAX_LABEL_COLORS: Record<string, string[]> = {
  'apax-lab-tonik': ['#f6d6dc', '#a9dccb', '#ece8a8'],
  'apax-lab-jamm': ['#f7d9e0', '#e86d8c', '#f4a3ad'],
  'apax-lab-konflux': ['#fae9e8', '#f9c1c1', '#8a7378'],
  'apax-lab-lylac': ['#f3d6de', '#bcaee0', '#d9bfd0'],
};
/** One neutral colour for the Apax bottles: each is a mixed concentrate, not one mineral. */
const APAX_TILE_ACCENT = {
  foreground: 'rgb(165 243 252)',
  soft: 'rgba(34, 211, 238, 0.10)',
  border: 'rgba(103, 232, 249, 0.45)',
};
const displayNumber = (value: number) => new Intl.NumberFormat('en', {
  maximumFractionDigits: value < 10 ? 3 : 1,
  minimumFractionDigits: value < 10 ? 3 : 1,
}).format(value);

export default function ApaxLabConcentrateTab({
  recipeId: controlledRecipeId,
  bottleVolumeMl: controlledBottleVolumeMl,
  customBottleVolumeMl: controlledCustomBottleVolumeMl,
  dropperStyle: controlledDropperStyle,
  silicaMgPerDrop: controlledSilicaMgPerDrop,
  fallbackStraightDropsPerMl = 20,
  onStateChange,
  initialMixer,
  onMixerChange,
}: {
  initialMixer?: ConcentrateMixerState;
  onMixerChange?: (mixer: ConcentrateMixerState) => void;
  recipeId?: string;
  bottleVolumeMl?: FixedBottleVolumeMl;
  customBottleVolumeMl?: number;
  dropperStyle?: LotusDropperStyle;
    silicaMgPerDrop?: string;
  fallbackStraightDropsPerMl?: number;
  onStateChange?: (state: {
    recipeId: string;
    batchMassG: string;
    bottleVolumeMl: FixedBottleVolumeMl;
    customBottleVolumeMl: number;
    dropperStyle: LotusDropperStyle;
    silicaMgPerDrop: string;
  }) => void;
}) {
  const [localRecipeId, setLocalRecipeId] = useState(APAX_LAB_RECIPES[0].id);
  const [localBottleVolumeMl, setLocalBottleVolumeMl] = useState<FixedBottleVolumeMl>(60);
  const [localCustomBottleVolumeMl, setLocalCustomBottleVolumeMl] = useState(150);
  const [customVolumeInput, setCustomVolumeInput] = useState('150');
  const [localDropperStyle, setLocalDropperStyle] = useState<LotusDropperStyle>('straight');
  const [localSilicaMgPerDrop, setLocalSilicaMgPerDrop] = useState('12.5');
  const [dropperSetupOpen, setDropperSetupOpen] = useState(true);
  const [brewVolumeMl, setBrewVolumeMl] = useState(initialMixer?.brewVolumeMl ?? DEFAULT_MIXER_BREW_VOLUME_ML);
  const [volumeUnit, setVolumeUnit] = useState<'mL' | 'L' | 'Gal'>(initialMixer?.volumeUnit ?? 'mL');
  const [mixDropInputs, setMixDropInputs] = useState<Record<string, string>>(
    () => initialMixer?.mixDropInputs ?? Object.fromEntries(APAX_LAB_RECIPES.map(item => [item.id, '0'])),
  );
  const updateMixer = (patch: Partial<ConcentrateMixerState>) => {
    const next = { brewVolumeMl, mixDropInputs, volumeUnit, ...patch };
    setBrewVolumeMl(next.brewVolumeMl);
    setVolumeUnit(next.volumeUnit);
    setMixDropInputs(next.mixDropInputs);
    onMixerChange?.(next);
  };
  const [sharedCalibrations, setSharedCalibrations] = useState<LotusStyleCalibrationInputs>(
    () => loadDiyConcentrateInputs().lotusCalibrationInputs ?? {},
  );
  const [stockDropMeasurements, setStockDropMeasurements] = useState<Record<string, LotusStockDropMeasurement>>(
    () => loadDiyConcentrateInputs().lotusStockDropMeasurements ?? {},
  );
  const [defaultAcknowledgedStyles, setDefaultAcknowledgedStyles] = useState<LotusDropperStyle[]>(
    () => loadDiyConcentrateInputs().lotusDefaultCalibrationAcknowledgedStyles ?? [],
  );
  const [tourOpen, setTourOpen] = useState(false);
  const automaticTourAttemptedRef = useRef(false);
  useEffect(() => {
    if (automaticTourAttemptedRef.current) return;
    automaticTourAttemptedRef.current = true;
    if (hasSeenConcentrateTour('apax')) return;
    setTourOpen(true);
  }, []);
  const [jpgStatus, setJpgStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const preparationCardRef = useRef<HTMLElement | null>(null);
  const tourTriggerRef = useRef<HTMLButtonElement>(null);
  const recipeId = controlledRecipeId ?? localRecipeId;
  const bottleVolumeMl = controlledBottleVolumeMl ?? localBottleVolumeMl;
  const customBottleVolumeMl = controlledCustomBottleVolumeMl ?? localCustomBottleVolumeMl;
  const isPresetBottleVolume = bottleVolumeMl === 60 || bottleVolumeMl === 100;
  const customVolumeValue = parseCustomBottleVolumeMl(customVolumeInput);
  const dropperStyle = controlledDropperStyle ?? localDropperStyle;
  const silicaMgPerDrop = controlledSilicaMgPerDrop ?? localSilicaMgPerDrop;
  const parsedSilicaMgPerDrop = silicaMgPerDrop.trim() ? Number(silicaMgPerDrop) : Number.NaN;
  const validSilicaDose = Number.isFinite(parsedSilicaMgPerDrop) && parsedSilicaMgPerDrop > 0;
  const calibration = sharedCalibrations[dropperStyle];
  const measuredDropsPerMl = lotusMeasuredDropsPerMl(calibration);
  const isCalibrated = measuredDropsPerMl !== null;
  const selectedDefaultAcknowledged = defaultAcknowledgedStyles.includes(dropperStyle);
  const dropperRates = {
    straight: getDiyDropperRateForStyle('straight', fallbackStraightDropsPerMl, sharedCalibrations),
    round: getDiyDropperRateForStyle('round', fallbackStraightDropsPerMl, sharedCalibrations),
  };
  const dropsPerMl = dropperRates[dropperStyle];

  useEffect(() => {
    const sync = () => {
      const inputs = loadDiyConcentrateInputs();
      setSharedCalibrations(inputs.lotusCalibrationInputs ?? {});
      setStockDropMeasurements(inputs.lotusStockDropMeasurements ?? {});
      setDefaultAcknowledgedStyles(inputs.lotusDefaultCalibrationAcknowledgedStyles ?? []);
    };
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
    return () => window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, sync);
  }, []);
  useEffect(() => setCustomVolumeInput(String(customBottleVolumeMl)), [customBottleVolumeMl]);

  const publishState = (next: Partial<{
    recipeId: string;
    bottleVolumeMl: FixedBottleVolumeMl;
    customBottleVolumeMl: number;
    dropperStyle: LotusDropperStyle;
    silicaMgPerDrop: string;
  }>) => {
    const nextBottleVolumeMl = next.bottleVolumeMl ?? bottleVolumeMl;
    const nextCustomBottleVolumeMl = next.customBottleVolumeMl ?? customBottleVolumeMl;
    onStateChange?.({
      recipeId,
      batchMassG: String(nextBottleVolumeMl),
      bottleVolumeMl: nextBottleVolumeMl,
      customBottleVolumeMl: nextCustomBottleVolumeMl,
      dropperStyle,
      silicaMgPerDrop,
      ...next,
    });
  };

  const updateRecipeId = (value: string) => {
    setLocalRecipeId(value);
    publishState({ recipeId: value });
  };
  const updateBottleVolume = (value: FixedBottleVolumeMl) => {
    setLocalBottleVolumeMl(value);
    publishState({ bottleVolumeMl: value });
  };
  const selectCustomBottleVolume = () => {
    setCustomVolumeInput(String(customBottleVolumeMl));
    updateBottleVolume(customBottleVolumeMl);
  };
  const updateCustomBottleVolume = (value: string) => {
    setCustomVolumeInput(value);
    const parsed = parseCustomBottleVolumeMl(value);
    if (parsed === null) return;
    setLocalBottleVolumeMl(parsed);
    setLocalCustomBottleVolumeMl(parsed);
    publishState({ bottleVolumeMl: parsed, customBottleVolumeMl: parsed });
  };
  const updateDropperStyle = (value: LotusDropperStyle) => {
    setLocalDropperStyle(value);
    publishState({ dropperStyle: value });
  };
  const updateSilicaDose = (value: string) => {
    setLocalSilicaMgPerDrop(value);
    publishState({ silicaMgPerDrop: value });
  };
  const updateCalibration = (
    style: LotusDropperStyle,
    field: 'dropsInput' | 'weightInput',
    value: string,
  ) => {
    const existing = sharedCalibrations[style] ?? { dropsInput: '', weightInput: '', style };
    const nextCalibration: LotusDropperCalibration = { ...existing, [field]: value, style };
    const nextInputs = withDiyLotusCalibration(loadDiyConcentrateInputs(), style, nextCalibration);
    setSharedCalibrations(nextInputs.lotusCalibrationInputs ?? {});
    saveDiyConcentrateInputs(nextInputs);
  };
  const useDefaultCalibration = (style: LotusDropperStyle) => {
    const nextInputs = withDiyLotusDefaultCalibrationAcknowledgement(loadDiyConcentrateInputs(), style);
    setDefaultAcknowledgedStyles(nextInputs.lotusDefaultCalibrationAcknowledgedStyles ?? []);
    saveDiyConcentrateInputs(nextInputs);
  };
  const updateStockDropMeasurement = (bottleId: string, nextMeasurement: LotusStockDropMeasurement) => {
    const nextMeasurements = {
      ...stockDropMeasurements,
      [bottleId]: nextMeasurement,
    };
    setStockDropMeasurements(nextMeasurements);
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      lotusStockDropMeasurements: nextMeasurements,
    });
  };
  const closeTour = (reason: ConcentrateTourCloseReason) => {
    if (reason === 'skip') rememberConcentrateTour('apax');
    setTourOpen(false);
  };
  const finishTour = () => {
    rememberConcentrateTour('apax');
    setTourOpen(false);
  };
  const recipe = APAX_LAB_RECIPES.find(item => item.id === recipeId) ?? APAX_LAB_RECIPES[0];
  const ingredients = useMemo(
    () => getApaxBatchIngredients(recipe, bottleVolumeMl, parsedSilicaMgPerDrop),
    [bottleVolumeMl, parsedSilicaMgPerDrop, recipe],
  );
  const preparationPlan = useMemo(
    () => buildApaxPreparationPlan(recipe, bottleVolumeMl, parsedSilicaMgPerDrop),
    [bottleVolumeMl, parsedSilicaMgPerDrop, recipe],
  );
  const targetBottleMassG = bottleVolumeMl * (APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id] ?? 1);
  const strength = useMemo(() => getApaxConcentrateStrength(recipe), [recipe]);
  const apaxRecipeChoices = useMemo(() => APAX_LAB_RECIPES.map(item => {
    const itemStrength = getApaxConcentrateStrength(item);
    const reference = getApaxReferenceDose(item, dropsPerMl);
    return {
      recipe: item,
      gh: Math.round(itemStrength.ghPpmAsCaco3 * reference.volumeMl / 1000),
      kh: Math.round(itemStrength.khPpmAsCaco3 * reference.volumeMl / 1000),
    };
  }), [dropsPerMl]);
  const selectedBottleDensity = APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id] ?? 1;
  const selectedBottleDropMass = resolveBottleDropMassG({
    dropsPerMl,
    densityGPerMl: selectedBottleDensity,
    measurement: stockDropMeasurements[recipe.id],
  });
  const selectedEffectiveDropsPerMl = selectedBottleDropMass.measured
    ? selectedBottleDensity / selectedBottleDropMass.gramsPerDrop
    : dropsPerMl;
  const referenceDose = useMemo(
    () => getApaxReferenceDose(recipe, selectedEffectiveDropsPerMl),
    [selectedEffectiveDropsPerMl, recipe],
  );
  const ionsMgPerDrop = useMemo(
    () => concentrateStockIonMgPerDrop(strength.ions, selectedEffectiveDropsPerMl),
    [selectedEffectiveDropsPerMl, strength],
  );
  const nonIonTdsPpm = Math.max(0, strength.tdsIncludingSilicaPpm - strength.ionTdsPpm);
  const nonIonTdsMgPerDrop = selectedEffectiveDropsPerMl > 0 ? nonIonTdsPpm / (1000 * selectedEffectiveDropsPerMl) : 0;
  const totalTdsMgPerDrop = ionProfileTds(ionsMgPerDrop);
  const positiveBrewVolume = Number.isFinite(brewVolumeMl) && brewVolumeMl > 0;
  const perDropPpmInBrewWater = positiveBrewVolume
    ? totalTdsMgPerDrop / (brewVolumeMl / 1000)
    : 0;
  const hasSavedCalibration = hasAnyDiyDropperCalibration(sharedCalibrations);
  const hasAcknowledgedDefault = defaultAcknowledgedStyles.length > 0;
  const apaxBottleMetrics = APAX_LAB_RECIPES.map(item => {
    const itemStrength = getApaxConcentrateStrength(item);
    const itemDensity = APAX_CONCENTRATE_DENSITY_G_PER_ML[item.id] ?? 1;
    const itemDropMass = resolveBottleDropMassG({
      dropsPerMl,
      densityGPerMl: itemDensity,
      measurement: stockDropMeasurements[item.id],
    });
    const itemDropsPerMl = itemDropMass.measured ? itemDensity / itemDropMass.gramsPerDrop : dropsPerMl;
    const itemIonsMgPerDrop = concentrateStockIonMgPerDrop(itemStrength.ions, itemDropsPerMl);
    const itemNonIonTdsMgPerDrop = itemDropsPerMl > 0
      ? Math.max(0, itemStrength.tdsIncludingSilicaPpm - itemStrength.ionTdsPpm) / (1000 * itemDropsPerMl)
      : 0;
    return {
      recipe: item,
      gramsPerDrop: itemDropMass.gramsPerDrop,
      measured: itemDropMass.measured,
      ionsMgPerDrop: itemIonsMgPerDrop,
      otherTdsMgPerDrop: itemNonIonTdsMgPerDrop,
    };
  });
  const apaxRecommendedDoseLine = buildApaxRecommendedDoseLine({
    bottleName: recipe.name,
    brewVolumeMl,
    dropsPerMl,
    densityGPerMl: selectedBottleDensity,
    measuredGramsPerDrop: selectedBottleDropMass.measured ? selectedBottleDropMass.gramsPerDrop : null,
  });
  const mixResult = calculateConcentrateMix({
    waterVolumeMl: brewVolumeMl,
    bottles: apaxBottleMetrics.map(item => ({
      id: item.recipe.id,
      drops: Number(mixDropInputs[item.recipe.id] ?? 0),
      ionsMgPerDrop: item.ionsMgPerDrop,
    })),
  });
  const mixedSilicaPpm = positiveBrewVolume
    ? apaxBottleMetrics.reduce((sum, item) => {
      const drops = Number(mixDropInputs[item.recipe.id] ?? 0);
      return sum + (Number.isFinite(drops) && drops > 0 ? drops * item.otherTdsMgPerDrop : 0);
    }, 0) / (brewVolumeMl / 1000)
    : 0;
  const savePreparationJpg = async () => {
    if (!preparationCardRef.current) return;
    setJpgStatus('saving');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(preparationCardRef.current, { backgroundColor: '#0f172a', scale: 2 });
      const anchor = document.createElement('a');
      anchor.href = canvas.toDataURL('image/jpeg', 0.92);
      anchor.download = `apax-${recipe.name.toLowerCase()}-preparation.jpg`;
      anchor.click();
      setJpgStatus('saved');
    } catch {
      setJpgStatus('error');
    }
  };

  return <div className="space-y-4" data-testid="apax-concentrate-workspace">
    <ConcentrateWorkspaceHeader
      title="Apax Lab"
      subtitle="Tonik · Jamm · Konflux · Lylac"
      actions={<>
      <button
        ref={tourTriggerRef}
        type="button"
        data-testid="concentrate-tour-trigger"
        aria-label="Open Concentrates tour"
        onClick={() => setTourOpen(true)}
        className={tourButtonClass}
      >
        <CircleHelp className="h-4 w-4" aria-hidden="true" />
        <span>Tour</span>
      </button>
      </>}
    />
    <div className="space-y-4" data-testid="apax-concentrate-setup">
    <section className="rounded-2xl border border-cyan-300/20 bg-slate-900/65 p-4 shadow-xl sm:p-5">
      <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Choose</div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_250px] sm:items-start">
        <div className="min-w-0" role="group" aria-label="Apax concentrate recipes" data-testid="apax-recipe-choices">
          <div className="mb-2 text-xs font-semibold text-slate-300">Choose a recipe</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {apaxRecipeChoices.map(choice => <ConcentrateChoiceTile
              key={choice.recipe.id}
              testId={`apax-recipe-choice-${choice.recipe.id.replace('apax-lab-', '')}`}
              title={choice.recipe.name}
              description={`GH ${choice.gh} · KH ${choice.kh} at 3 g/L`}
              // Each Apax product is one all-in-one bottle; GH and KH are in the text.
              badge={choice.recipe.name.charAt(0)}
              accent={APAX_TILE_ACCENT}
              bottles={[{ badge: choice.recipe.name.charAt(0), accent: APAX_TILE_ACCENT, labelColors: APAX_LABEL_COLORS[choice.recipe.id] }]}
              selected={recipe.id === choice.recipe.id}
              onClick={() => updateRecipeId(choice.recipe.id)}
            />)}
          </div>
        </div>

        <div className="min-w-0 text-xs text-slate-300" data-testid="apax-bottle-size">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Scale className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
            Finished bottle size
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-700/70 bg-slate-950/35 p-1" role="group" aria-label="Apax concentrate bottle volume">
            {([60, 100] as const).map(volume => (
              <button
                key={volume}
                type="button"
                data-testid={`apax-bottle-volume-${volume}`}
                aria-pressed={bottleVolumeMl === volume}
                className={`min-h-10 rounded-md px-2 text-sm font-semibold transition-colors ${
                  bottleVolumeMl === volume
                    ? 'bg-emerald-400/20 text-emerald-100'
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
                onClick={() => updateBottleVolume(volume)}
              >
                {volume} mL
              </button>
            ))}
            <button
              type="button"
              data-testid="apax-bottle-volume-custom"
              aria-pressed={!isPresetBottleVolume}
              className={`min-h-10 rounded-md px-2 text-sm font-semibold transition-colors ${
                !isPresetBottleVolume
                  ? 'bg-emerald-400/20 text-emerald-100'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
              onClick={selectCustomBottleVolume}
            >
              Custom
            </button>
          </div>
          {!isPresetBottleVolume && (
            <label className="mt-2 block text-[10px] font-medium text-slate-300">
              Custom bottle volume (10–500 mL)
              <input
                type="number"
                min={MIN_CONCENTRATE_BOTTLE_VOLUME_ML}
                max={MAX_CONCENTRATE_BOTTLE_VOLUME_ML}
                step="1"
                inputMode="numeric"
                aria-label="Custom Apax bottle volume in mL"
                data-testid="apax-custom-bottle-volume-input"
                className="mt-1 min-h-10 w-full rounded-lg border border-slate-600/70 bg-slate-950/70 px-3 text-sm text-slate-100 outline-none focus:border-emerald-300"
                value={customVolumeInput}
                onChange={event => updateCustomBottleVolume(event.target.value)}
              />
              {customVolumeValue === null && (
                <span className="mt-1 block text-amber-200" role="status" data-testid="apax-custom-bottle-volume-error">
                  Enter a whole number from 10 to 500 mL.
                </span>
              )}
            </label>
          )}
          <p className="mt-1.5 text-[10px] text-slate-500">Bottle capacity, not brewing-water volume.</p>
        </div>
      </div>
    </section>
    </div>

    <section
      ref={preparationCardRef}
      className="rounded-2xl border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-400/[0.08] via-slate-800/75 to-cyan-400/[0.05] p-4 shadow-xl sm:p-5"
      data-testid="apax-bottle"
      data-concentrate-section="make"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-white">
          <BottleWine className="h-5 w-5 text-fuchsia-200" aria-hidden="true" />
          {recipe.name} bottle
        </h3>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="rounded-full border border-fuchsia-300/20 bg-fuchsia-300/[0.07] px-2.5 py-1 text-xs font-semibold text-fuchsia-100">
            {bottleVolumeMl} mL bottle
          </span>
          <span data-testid="apax-target-fill-weight" className="rounded-full border border-emerald-300/25 bg-emerald-300/[0.08] px-2.5 py-1 text-xs font-semibold text-emerald-100">
            Target fill weight · {displayNumber(targetBottleMassG)} g
          </span>
          <button
            type="button"
            onClick={savePreparationJpg}
            disabled={jpgStatus === 'saving' || !preparationPlan.valid}
            data-testid="apax-preparation-image-download"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-200/25 bg-slate-950/25 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-100 hover:border-emerald-200/55 hover:bg-emerald-400/10 disabled:cursor-wait disabled:opacity-70"
            aria-label="Save Apax preparation as JPG"
          >
            {jpgStatus === 'saving' ? 'Saving…' : jpgStatus === 'saved' ? 'Saved JPG' : jpgStatus === 'error' ? 'Try again' : 'Save preparation JPG'}
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        Weigh each ingredient, then add water until the total contents reach the target fill weight.
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {ingredients.map(ingredient => (
          <div
            key={ingredient.id}
            data-testid={`apax-ingredient-${ingredient.saltId}`}
            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-600/50 bg-slate-950/35 px-3 py-2.5"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-slate-100">
                {ingredient.name}
              </span>
              {ingredient.formLabel && (
                <span className="block text-xs text-slate-400">{ingredient.formLabel}</span>
              )}
            </span>
            <strong className="shrink-0 text-sm tabular-nums text-cyan-200">
              {displayNumber(ingredient.massMg)} mg
            </strong>
          </div>
        ))}
      </div>
      {recipe.id === 'apax-lab-konflux' && <label className="mt-3 grid gap-1 rounded-xl border border-slate-600/60 bg-slate-950/30 p-3 text-xs text-slate-200 sm:grid-cols-[minmax(0,1fr)_150px] sm:items-center">
        <span>
          <span className="block font-semibold text-slate-100">Eidon Ionic Minerals Silica, liquid concentrate</span>
          <span className="mt-0.5 block text-[10px] text-slate-400">SiO₂ amount in each additive drop</span>
        </span>
        <span className="flex items-center gap-2">
          <input
            type="number"
            min="0.1"
            step="0.1"
            inputMode="decimal"
            aria-label="SiO2 mg per silica drop"
            data-testid="apax-silica-mg-per-drop"
            className={`${inputClass} !mt-0 min-h-11`}
            value={silicaMgPerDrop}
            onChange={event => updateSilicaDose(event.target.value)}
          />
          <span className="shrink-0 text-xs text-slate-400">mg/drop</span>
        </span>
        {!validSilicaDose && <span className="text-amber-200 sm:col-span-2" role="alert" data-testid="apax-silica-dose-error">Enter a positive SiO₂ amount per drop.</span>}
      </label>}

      <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-400/[0.04] p-3" data-testid="apax-preparation-card">
        <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-200/75">Numbered weigh steps</div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{CONCENTRATE_WEIGHT_NOTE}</p>
        {preparationPlan.valid ? <>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-200" data-testid="apax-preparation-steps">
            {preparationPlan.steps.map((step, index) => <li key={`${index}-${step}`}>
              {step}
              {step === APAX_PRAY_STEP && <img src={prayingFrog} width={28} height={28} alt="Praying frog" className="ml-1.5 inline-block h-7 w-7 align-middle" />}
            </li>)}
          </ol>
          {(() => {
            const saltEntries = recipe.ingredients
              .filter((ingredient): ingredient is Extract<typeof ingredient, { kind: 'salt' }> => ingredient.kind === 'salt')
              .map(ingredient => ({
                saltId: ingredient.saltId,
                formIdx: ingredient.formIdx,
                physicalMassMg: ingredient.bottleMgPer100Ml * bottleVolumeMl / 100,
              }));
            const totalSaltG = saltEntries.reduce((sum, entry) => sum + entry.physicalMassMg / 1000, 0);
            const estimatedBottleMassG = bottleVolumeMl * (APAX_CONCENTRATE_DENSITY_G_PER_ML[recipe.id] ?? 1.015);
            const addedWaterMassG = Math.max(0, estimatedBottleMassG - totalSaltG);
            const calciteWarning = buildCalciteWarning({
              salts: saltEntries,
              addedWaterMassG,
              mode: 'apax',
            });
            if (!calciteWarning) {
              return <p className="mt-2 text-xs text-slate-400">Shake before every use.</p>;
            }
            return (
              <div
                className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/[0.08] p-3 text-xs leading-relaxed text-amber-100"
                role="status"
                data-testid="apax-chalk-warning"
              >
                <p>{calciteWarning.body}</p>
                {calciteWarning.detail && <p className="mt-1.5 text-amber-200/95">{calciteWarning.detail}</p>}
              </div>
            );
          })()}
          <p className="mt-1 text-[10px] text-slate-500">A 0.001 g scale is best. With a 0.01 g scale, the smallest amounts can be off by about 10% in a 100 mL bottle.</p>
        </> : <p role="alert" className="mt-3 text-sm text-amber-200" data-testid="apax-preparation-error">
          Enter a valid bottle volume and positive silica dose per drop to show matching preparation steps.
        </p>}
        {jpgStatus === 'error' && <p role="status" className="mt-2 text-xs text-amber-200">Could not save the preparation image. Try again.</p>}
      </div>
    </section>

    <ConcentrateDoseSection
      sectionTestId="apax-dose-section"
      mixerTestId="apax-concentrate-mixer"
      brewVolumeSectionTestId="apax-brew-volume-section"
      brewVolumeValueTestId="apax-brew-volume-value"
      brewVolumeSliderTestId="apax-brew-volume-slider"
      brewVolumeInputTestId="apax-mix-water-volume"
      brewVolumeInputAriaLabel="Apax mixer brewing water in mL"
      volumeUnitsAriaLabel="Apax brew volume units"
      recommendedDoseLine={apaxRecommendedDoseLine}
      recommendedDoseTestId="apax-recommended-dose-line"
      subtitle="Add drops from Apax bottles only; leave unused bottles at zero."
      dropperSetup={<>
        {!hasSavedCalibration && !hasAcknowledgedDefault && <section
          className="rounded-xl border border-amber-300/40 bg-amber-300/[0.12] px-4 py-3 shadow-lg"
          data-testid="apax-calibration-warning"
          role="note"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex min-w-0 items-start gap-2 text-sm font-semibold text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Calibrate your dropper. Default values are assumptions based on dropper style (straight or round tip).</span>
            </p>
            <span className="shrink-0 rounded-full border border-amber-200/25 bg-slate-950/30 px-2.5 py-1 text-xs font-semibold text-amber-100" data-testid="apax-calibration-rate">
              {dropperStyle === 'straight' ? 'Straight' : 'Round'} tip · {dropsPerMl.toFixed(1)} drops/mL · {isCalibrated ? 'measured' : 'default'}
            </span>
          </div>
        </section>}

        <details
          className="rounded-xl border border-sky-300/20 bg-slate-900/45 p-3"
          data-testid="apax-dropper-setup"
          open={dropperSetupOpen}
          onToggle={event => setDropperSetupOpen(event.currentTarget.open)}
        >
          <summary className="group flex min-h-9 cursor-pointer list-none flex-wrap items-center justify-between gap-2 marker:hidden">
            <span className="text-xs font-semibold text-sky-100">Dropper tip</span>
            <span
              className="rounded-full border border-sky-200/20 bg-slate-950/35 px-2.5 py-1 text-[10px] font-semibold text-sky-100"
              data-testid="apax-selected-calibration-status"
            >
              {dropperStyle === 'straight' ? 'Straight' : 'Round'} tip · {dropsPerMl.toFixed(1)} drops/mL · {isCalibrated ? 'measured' : 'default'}
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="mt-3">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-700/70 bg-slate-950/45 p-1" role="group" aria-label="Apax dropper tip style">
                {(['straight', 'round'] as const).map(style => (
                  <button
                    key={style}
                    type="button"
                    aria-pressed={dropperStyle === style}
                    className={`min-h-9 rounded-md px-3 text-xs font-semibold capitalize ${
                      dropperStyle === style ? 'bg-sky-300/20 text-sky-100' : 'text-slate-400 hover:bg-slate-800'
                    }`}
                    onClick={() => updateDropperStyle(style)}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>
            <details
              className="mt-2 rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2"
              data-testid="apax-dropper-calibration"
              open={!isCalibrated && !hasSavedCalibration && !selectedDefaultAcknowledged}
            >
              <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-200 marker:hidden">
                <span className="flex items-center gap-2"><Pipette className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" /> Dropper calibration</span>
                <span className="text-[10px] text-slate-400">
                  {dropperStyle === 'straight' ? 'Straight' : 'Round'} tip · {dropsPerMl.toFixed(1)} drops/mL · {isCalibrated ? 'measured' : 'default'}
                </span>
              </summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(['straight', 'round'] as const).map(style => {
                  const saved = sharedCalibrations[style];
                  const rate = dropperRates[style];
                  const savedDrops = Number(saved?.dropsInput ?? 0);
                  const savedWeight = Number(saved?.weightInput ?? 0);
                  const savedRate = lotusMeasuredDropsPerMl(saved);
                  return (
                    <fieldset key={style} className="min-w-0 rounded-lg border border-slate-700/60 p-2.5">
                      <legend className="px-1 text-xs font-semibold capitalize text-slate-200">{style} tip</legend>
                      <label className="block text-[10px] font-semibold text-slate-400">
                        {style === 'straight' ? 'Straight' : 'Round'} tip measured drops
                        <input
                          aria-label={`${style === 'straight' ? 'Straight' : 'Round'} tip measured drops`}
                          className={`${inputClass} min-h-10`}
                          inputMode="decimal"
                          placeholder="e.g. 100"
                          value={saved?.dropsInput ?? ''}
                          onChange={event => updateCalibration(style, 'dropsInput', event.target.value)}
                        />
                      </label>
                      <label className="mt-2 block text-[10px] font-semibold text-slate-400">
                        {style === 'straight' ? 'Straight' : 'Round'} tip water weight in grams
                        <span className="flex items-center gap-2">
                          <input
                            aria-label={`${style === 'straight' ? 'Straight' : 'Round'} tip water weight in grams`}
                            className={`${inputClass} min-h-10`}
                            inputMode="decimal"
                            placeholder="e.g. 4"
                            value={saved?.weightInput ?? ''}
                            onChange={event => updateCalibration(style, 'weightInput', event.target.value)}
                          />
                          <span>g</span>
                        </span>
                      </label>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {savedRate !== null && savedDrops > 0 && savedWeight > 0
                          ? `${rate.toFixed(1)} drops/mL measured`
                          : `${rate.toFixed(1)} drops/mL default`}
                      </p>
                      {style === dropperStyle && savedRate === null && (
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          {defaultAcknowledgedStyles.includes(style) && (
                            <span className="text-[10px] font-medium text-emerald-200">Using the default for this tip.</span>
                          )}
                          <button
                            type="button"
                            data-testid="apax-use-default"
                            onClick={() => useDefaultCalibration(style)}
                            className="min-h-9 rounded-lg border border-amber-200/25 bg-amber-300/[0.08] px-3 text-xs font-semibold text-amber-100 hover:bg-amber-300/[0.15] focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200"
                          >
                            Use default
                          </button>
                        </div>
                      )}
                    </fieldset>
                  );
                })}
              </div>
            </details>
          </div>
        </details>
      </>}
      finishedStockItems={[{
        id: recipe.id,
        label: `${recipe.name} bottle`,
        measurement: stockDropMeasurements[recipe.id],
        onChange: next => updateStockDropMeasurement(recipe.id, next),
      }]}
      brewVolumeMl={brewVolumeMl}
      volumeUnit={volumeUnit}
      onChangeBrewVolumeMl={nextMl => updateMixer({ brewVolumeMl: nextMl })}
      onChangeVolumeUnit={nextUnit => updateMixer({ volumeUnit: nextUnit })}
      onResetBrewVolume={() => updateMixer({ brewVolumeMl: DEFAULT_MIXER_BREW_VOLUME_ML, volumeUnit: 'mL' })}
      bottles={apaxBottleMetrics.map(item => ({
        id: item.recipe.id,
        label: item.recipe.name,
        gramsPerDrop: item.gramsPerDrop,
        measured: item.measured,
        inputTestId: `apax-mix-drop-count-${item.recipe.id}`,
      }))}
      dropInputs={mixDropInputs}
      onChangeDropInput={(bottleId, nextValue) => updateMixer({ mixDropInputs: { ...mixDropInputs, [bottleId]: nextValue } })}
      finishedWater={mixResult}
      finishedStrengthTestId="apax-mixed-strength"
      finishedIonsTestId="apax-mixed-ion-breakdown"
      formatFinishedValue={displayNumber}
      extraIonRow={mixedSilicaPpm > 0 ? (
        <p data-testid="apax-mixed-silica" className="mt-1.5 rounded-lg border border-slate-500/40 bg-slate-500/10 px-2.5 py-2 text-xs text-slate-200">
          Silica · {displayNumber(mixedSilicaPpm)} mg/L · not counted in TDS
        </p>
      ) : null}
    />

    <details
      className="rounded-2xl border border-slate-700/60 bg-slate-900/50 p-4 shadow-lg sm:p-5"
      data-testid="apax-details-section"
      data-concentrate-section="details"
    >
      <summary className="group flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 marker:hidden">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Details</span>
          <span className="mt-0.5 block text-xs text-slate-400">Bottle strength, per-drop figures, and ion contents</span>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-4 space-y-4">
        <section
          className="rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.06] p-4 shadow-xl sm:p-5"
          data-testid="apax-strength"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-emerald-100">Concentrate strength</h3>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div data-testid="apax-strength-gh" className="rounded-xl border border-orange-300/20 bg-slate-950/30 p-3">
              <span className="block text-xs text-orange-200">GH · concentrate</span>
              <strong className="mt-1 block text-lg tabular-nums text-orange-100">{Math.round(strength.ghPpmAsCaco3).toLocaleString()}</strong>
              <span className="text-[10px] text-slate-400">mg/L as CaCO₃</span>
            </div>
            <div data-testid="apax-strength-kh" className="rounded-xl border border-teal-300/20 bg-slate-950/30 p-3">
              <span className="block text-xs text-teal-200">KH · concentrate</span>
              <strong className="mt-1 block text-lg tabular-nums text-teal-100">{Math.round(strength.khPpmAsCaco3).toLocaleString()}</strong>
              <span className="text-[10px] text-slate-400">mg/L as CaCO₃</span>
            </div>
            <div data-testid="apax-strength-tds" className="rounded-xl border border-cyan-300/20 bg-slate-950/30 p-3">
              <span className="block text-xs text-cyan-200">TDS · ions only · concentrate</span>
              <strong className="mt-1 block text-lg tabular-nums text-cyan-100">{Math.round(strength.tdsPpm).toLocaleString()}</strong>
              <span className="text-[10px] text-slate-400">mg/L in concentrate</span>
            </div>
          </div>
          {strength.tdsIncludingSilicaPpm > strength.ionTdsPpm && (
            <p
              data-testid="apax-strength-tds-including-silica"
              className="mt-2 text-xs text-slate-300"
            >
              TDS including silica · concentrate: {Math.round(strength.tdsIncludingSilicaPpm).toLocaleString()} mg/L
            </p>
          )}
          <p data-testid="apax-reference-dose" className="mt-2 text-xs text-slate-300">
            3 g/L reference dose: {displayNumber(referenceDose.volumeMl)} mL · {displayNumber(referenceDose.drops)} drops
            {' '}at {displayNumber(selectedEffectiveDropsPerMl)} drops/mL ({displayNumber(referenceDose.densityGPerMl)} g/mL).
          </p>
        </section>

        <section className="rounded-2xl border border-cyan-300/20 bg-slate-900/55 p-4 shadow-lg sm:p-5" data-testid="apax-per-drop-results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-cyan-100">Per-drop strength</h3>
            <strong className="text-sm tabular-nums text-cyan-100">
              {displayNumber(perDropPpmInBrewWater)} mg/L added per drop · {Math.round(brewVolumeMl)} mL brewing water
            </strong>
          </div>
          <details className="mt-3 rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2" data-testid="apax-per-drop-ion-breakdown">
            <summary className="min-h-9 cursor-pointer text-xs font-semibold text-slate-200">Ion contents per drop</summary>
            <div className="mt-2">
              <ConcentrateIonRows values={ionsMgPerDrop} unit="mg/drop" testId="apax-per-drop-ion-rows" />
              {nonIonTdsMgPerDrop > 0 && (
                <div data-testid="apax-per-drop-silica" className="mt-1.5 rounded-lg border border-slate-500/40 bg-slate-500/10 px-2.5 py-2 text-xs text-slate-200">
                  Silica · {displayNumber(nonIonTdsMgPerDrop)} mg/drop · not counted in TDS
                </div>
              )}
            </div>
          </details>
        </section>
      </div>
    </details>
    {tourOpen && <ConcentrateGuidedTour
      steps={APAX_TOUR_STEPS}
      onClose={closeTour}
      onFinish={finishTour}
      renderStepVisual={step => step.illustrationKey
        ? <GuidedTourIllustration illustrationKey={step.illustrationKey} />
        : null}
    />}
  </div>;
}
