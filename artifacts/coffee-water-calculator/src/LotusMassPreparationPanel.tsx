import { useEffect, useState } from 'react';
import { AlertTriangle, Droplet, RotateCcw, Scale } from 'lucide-react';
import { ConcentratePreparationSteps } from './concentratePreparation';
import { ConcentrateIonRows, ionProfileTds } from './ConcentrateIonRows';
import { calculateConcentrateMix, concentrateStockIonMgPerDrop, lotusFinishedStockIonPpm } from './fixedConcentrateMix';
import {
  ACCOUNT_SYNC_REMOTE_CHANGE_EVENT,
  loadDiyConcentrateInputs,
  saveDiyConcentrateInputs,
} from './accountSyncStorage';
import {
  LOTUS_BOTTLE_VOLUME_ML,
  LOTUS_BREW_VOLUME_ML,
  LOTUS_DROPPER_DEFINITIONS,
  LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
  calculateLotusDiyRecipeDoses,
  lotusCalibratedStockPlan,
  lotusMassStockPlan,
  lotusMeasuredDropsPerMl,
  lotusMeasuredStockDropMassG,
  lotusStockPlan,
  type LotusDropperCalibration,
  type LotusDropperStyle,
  type LotusStockDropMeasurement,
} from './lotusConcentrate';
import { LOTUS_RECIPES } from './lotusRecipes';
import { computeGH, computeKH, SALTS } from './waterData';
import type { ConcentrateMixerState, FixedBottleVolumeMl } from './concentrateWorkspaceState';
import {
  MAX_CONCENTRATE_BOTTLE_VOLUME_ML,
  MIN_CONCENTRATE_BOTTLE_VOLUME_ML,
  parseCustomBottleVolumeMl,
} from './concentrateBottleVolume';
import { planLotusTenthGramStock } from './lotusTenthGramStockPlan';

const US_GALLON_IN_ML = 3785.411784;
const DROP_MASS_SOURCE_LABELS = {
  'stock-measurement': 'Finished-stock measurement',
  calibration: 'Water calibration',
  'lotus-reference': 'Lotus reference estimate',
} as const;

export function LotusMassPreparationPanel({
  dropper,
  style,
  fallbackStraightDropsPerMl = LOTUS_NOMINAL_STRAIGHT_DROPS_PER_ML,
  calibration,
  hasAnyMeasuredCalibration = false,
  defaultAcknowledged = false,
  selectedDefaultAcknowledged = false,
  bottleVolumeMl,
  customBottleVolumeMl,
  scaleReadsTenth,
  onScaleReadsTenthChange,
  onBottleVolumeChange,
  initialMixer,
  onMixerChange,
}: {
  initialMixer?: ConcentrateMixerState;
  onMixerChange?: (mixer: ConcentrateMixerState) => void;
  dropper: typeof LOTUS_DROPPER_DEFINITIONS[number];
  style: LotusDropperStyle;
  fallbackStraightDropsPerMl?: number;
  calibration?: LotusDropperCalibration;
  hasAnyMeasuredCalibration?: boolean;
  defaultAcknowledged?: boolean;
  selectedDefaultAcknowledged?: boolean;
  bottleVolumeMl: FixedBottleVolumeMl;
  customBottleVolumeMl: number;
  scaleReadsTenth: boolean;
  onScaleReadsTenthChange: (enabled: boolean) => void;
  onBottleVolumeChange: (value: FixedBottleVolumeMl) => void;
}) {
  const [brewVolumeMl, setBrewVolumeMl] = useState(initialMixer?.brewVolumeMl ?? LOTUS_BREW_VOLUME_ML);
  const [customVolumeInput, setCustomVolumeInput] = useState(String(customBottleVolumeMl));
  const [volumeUnit, setVolumeUnit] = useState<'mL' | 'L' | 'Gal'>(initialMixer?.volumeUnit ?? 'mL');
  const [selectedRecipeId, setSelectedRecipeId] = useState('');
  const [mixDropInputs, setMixDropInputs] = useState<Record<string, string>>(
    () => initialMixer?.mixDropInputs ?? Object.fromEntries(LOTUS_DROPPER_DEFINITIONS.map(item => [item.id, '0'])),
  );
  const updateMixer = (patch: Partial<ConcentrateMixerState>) => {
    const next = { brewVolumeMl, mixDropInputs, volumeUnit, ...patch };
    setBrewVolumeMl(next.brewVolumeMl);
    setMixDropInputs(next.mixDropInputs);
    setVolumeUnit(next.volumeUnit);
    onMixerChange?.(next);
  };
  const [stockDropMeasurements, setStockDropMeasurements] = useState(
    () => loadDiyConcentrateInputs().lotusStockDropMeasurements ?? {},
  );
  useEffect(() => setCustomVolumeInput(String(customBottleVolumeMl)), [customBottleVolumeMl]);
  useEffect(() => {
    const refreshMeasurements = () => {
      setStockDropMeasurements(loadDiyConcentrateInputs().lotusStockDropMeasurements ?? {});
    };
    window.addEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, refreshMeasurements);
    return () => window.removeEventListener(ACCOUNT_SYNC_REMOTE_CHANGE_EVENT, refreshMeasurements);
  }, []);
  const stockDropMeasurement: LotusStockDropMeasurement = stockDropMeasurements[dropper.id]
    ?? { dropsInput: '', weightInput: '' };
  const updateStockDropMeasurement = (field: keyof LotusStockDropMeasurement, value: string) => {
    const nextMeasurements = {
      ...stockDropMeasurements,
      [dropper.id]: { ...stockDropMeasurement, [field]: value },
    };
    setStockDropMeasurements(nextMeasurements);
    saveDiyConcentrateInputs({
      ...loadDiyConcentrateInputs(),
      lotusStockDropMeasurements: nextMeasurements,
    });
  };
  const measuredStockDropMassG = lotusMeasuredStockDropMassG(stockDropMeasurement);
  const measuredDropsPerMl = lotusMeasuredDropsPerMl(calibration);
  const isCalibrated = measuredDropsPerMl !== null;
  const canPrepareWithSelectedRate = isCalibrated || selectedDefaultAcknowledged;
  const referencePlan = lotusStockPlan(dropper, style, LOTUS_BOTTLE_VOLUME_ML, fallbackStraightDropsPerMl);
  const calibratedPlan = lotusCalibratedStockPlan(
    dropper,
    style,
    LOTUS_BOTTLE_VOLUME_ML,
    fallbackStraightDropsPerMl,
    calibration,
  );
  const displayedVolumeScale = volumeUnit === 'mL'
    ? 1
    : volumeUnit === 'L' ? 1000 : US_GALLON_IN_ML;
  const displayedVolume = brewVolumeMl / displayedVolumeScale;
  const precision = volumeUnit === 'mL' ? 0 : volumeUnit === 'L' ? 2 : 3;
  const volumeText = `${Number(displayedVolume.toFixed(precision))} ${volumeUnit}`;
  const selectedRecipe = LOTUS_RECIPES.find(recipe => recipe.id === selectedRecipeId);
  const recipeDosePlan = selectedRecipe
    ? calculateLotusDiyRecipeDoses(selectedRecipe, style, brewVolumeMl, calibration, stockDropMeasurements)
    : null;
  const referenceScale = LOTUS_BREW_VOLUME_ML / brewVolumeMl;
  const sourceIonPpm = referencePlan.lotusReferenceIonPpmPerDrop * referenceScale;
  const calibratedIonPpm = calibratedPlan.ionPpmPerDrop * referenceScale;
  const baseStockPlan = lotusMassStockPlan(dropper, bottleVolumeMl);
  const scaleStockPlan = scaleReadsTenth && baseStockPlan.valid
    ? planLotusTenthGramStock({
      saltMassG: baseStockPlan.saltMassG,
      totalStockMassG: baseStockPlan.totalStockMassG,
      bottleVolumeMl,
    })
    : null;
  const stockPlan = canPrepareWithSelectedRate
    ? scaleReadsTenth
      ? baseStockPlan.valid && scaleStockPlan ? { ...baseStockPlan, ...scaleStockPlan } : null
      : baseStockPlan
    : null;
  const preparedStockPlan = stockPlan;
  const isPresetBottleVolume = bottleVolumeMl === 60 || bottleVolumeMl === 100;
  const customVolumeValue = parseCustomBottleVolumeMl(customVolumeInput);
  const selectCustomBottleVolume = () => {
    setCustomVolumeInput(String(customBottleVolumeMl));
    onBottleVolumeChange(customBottleVolumeMl);
  };
  const updateCustomBottleVolume = (value: string) => {
    setCustomVolumeInput(value);
    const parsed = parseCustomBottleVolumeMl(value);
    if (parsed !== null) onBottleVolumeChange(parsed);
  };
  const salt = SALTS.find(item => item.id === dropper.saltId) ?? SALTS[0];
  const hydrationForm = salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
  const ionLabel = ({
    magnesium: 'magnesium',
    calcium: 'calcium',
    potassium: 'potassium',
    sodium: 'sodium',
  } as Record<string, string>)[dropper.ionId] ?? dropper.ionId;
  const bottleMetrics = LOTUS_DROPPER_DEFINITIONS.map(item => {
    const plan = lotusCalibratedStockPlan(item, style, bottleVolumeMl, fallbackStraightDropsPerMl, calibration);
    const massPlan = lotusMassStockPlan(item, bottleVolumeMl);
    const saltDefinition = SALTS.find(saltDefinition => saltDefinition.id === item.saltId);
    const hydrationForm = saltDefinition?.hydrationForms[saltDefinition.defaultFormIdx ?? 0];
    const actualMassPlan = item.id === dropper.id && scaleStockPlan && massPlan.valid && saltDefinition && hydrationForm
      ? {
        ...massPlan,
        ...scaleStockPlan,
        saltMgPerStockG: scaleStockPlan.saltMassG * 1000 / scaleStockPlan.totalStockMassG,
        anhydrousEquivalentMassMg: scaleStockPlan.saltMassG * 1000
          * saltDefinition.anhydrousMass / hydrationForm.molarMass,
      }
      : massPlan;
    const stockIons = lotusFinishedStockIonPpm(item, bottleVolumeMl, actualMassPlan);
    const measuredDropMass = lotusMeasuredStockDropMassG(stockDropMeasurements[item.id]);
    const ionsMgPerDrop = concentrateStockIonMgPerDrop(
      stockIons,
      measuredDropMass === null ? plan.dropsPerMl : 1 / measuredDropMass,
    );
    return { dropper: item, plan, stockIons, ionsMgPerDrop };
  });
  const selectedBottleMetrics = bottleMetrics.find(item => item.dropper.id === dropper.id) ?? bottleMetrics[0];
  const concentrateGh = computeGH(selectedBottleMetrics.stockIons);
  const concentrateKh = computeKH(selectedBottleMetrics.stockIons);
  const concentrateTds = ionProfileTds(selectedBottleMetrics.stockIons);
  const perDropIonPpm = brewVolumeMl > 0
    ? ionProfileTds(selectedBottleMetrics.ionsMgPerDrop) * 1000 / brewVolumeMl
    : 0;
  const mixResult = calculateConcentrateMix({
    waterVolumeMl: brewVolumeMl,
    bottles: bottleMetrics.map(item => ({
      id: item.dropper.id,
      drops: Number(mixDropInputs[item.dropper.id] ?? 0),
      ionsMgPerDrop: item.ionsMgPerDrop,
    })),
  });

  return (
    <>
      {!hasAnyMeasuredCalibration && !defaultAcknowledged && <section
        className="rounded-xl border border-amber-300/40 bg-amber-300/[0.12] px-4 py-3 shadow-lg"
        data-testid="lotus-calibration-warning"
        role="note"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex min-w-0 items-start gap-2 text-sm font-semibold text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Calibrate your dropper. Default values are assumptions based on dropper style (straight or round tip).</span>
          </p>
          <span className="shrink-0 rounded-full border border-amber-200/25 bg-slate-950/30 px-2.5 py-1 text-xs font-semibold text-amber-100">
            {style === 'straight' ? 'Straight' : 'Round'} tip · {calibratedPlan.dropsPerMl.toFixed(1)} drops/mL · {isCalibrated ? 'measured' : 'default'}
          </span>
        </div>
      </section>}

      <section className="rounded-2xl border border-emerald-300/20 bg-emerald-400/[0.06] p-4 shadow-xl sm:p-5" data-testid="lotus-concentrate-strength">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-emerald-100">Concentrate strength</h3>
          <p className="text-xs text-slate-400">This is the bottle itself, not drinking water.</p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-orange-300/20 bg-slate-950/30 p-2.5 text-orange-100">
            <span className="block text-xs">GH · concentrate</span>
            <strong className="mt-1 block text-sm tabular-nums">{Math.round(concentrateGh).toLocaleString()} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-teal-300/20 bg-slate-950/30 p-2.5 text-teal-100">
            <span className="block text-xs">KH · concentrate</span>
            <strong className="mt-1 block text-sm tabular-nums">{Math.round(concentrateKh).toLocaleString()} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-cyan-300/20 bg-slate-950/30 p-2.5 text-cyan-100">
            <span className="block text-xs">TDS · concentrate</span>
            <strong className="mt-1 block text-sm tabular-nums">{Math.round(concentrateTds).toLocaleString()} mg/L</strong>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/[0.06] via-slate-800/75 to-slate-800/70 p-4 shadow-xl sm:p-5" data-testid="lotus-per-drop-summary">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">Per-drop strength</h3>
          <strong className="text-sm tabular-nums text-cyan-100" data-testid="lotus-total-ppm-per-drop">
            +{perDropIonPpm.toFixed(3)} mg/L added per drop · {volumeText} brewing water
          </strong>
        </div>
        <div className="grid gap-2 sm:grid-cols-2" data-testid={`lotus-per-drop-summary-${dropper.id}`}>
          <div className="rounded-lg border border-slate-700/70 bg-slate-950/35 p-2.5" data-testid="lotus-fixed-reference">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              {dropper.isBonus ? 'Optional Epsom reference · not Lotus' : 'Lotus source reference'}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-slate-100">
              +{sourceIonPpm.toFixed(3)} mg/L added {ionLabel} per drop
            </div>
            <div className="mt-0.5 text-[9px] text-slate-500">Published source model · {volumeText} final water</div>
          </div>
          <div className="rounded-lg border border-cyan-300/25 bg-cyan-400/[0.06] p-2.5" data-testid="lotus-calibrated-ppm-per-drop">
            <div className="text-[9px] font-semibold uppercase tracking-wider text-cyan-200/75">
              Your {style} dropper · {isCalibrated ? 'calibrated' : 'estimate'}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-cyan-100">
              +{calibratedIonPpm.toFixed(3)} mg/L added {ionLabel} per drop
            </div>
            <div className="mt-0.5 text-[9px] text-slate-500">
              {calibratedPlan.dropsPerMl.toFixed(1)} drops/mL · {volumeText} final water
            </div>
          </div>
        </div>
        <details className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2" data-testid="lotus-per-drop-ion-breakdown">
          <summary className="min-h-9 cursor-pointer text-xs font-semibold text-slate-200">Ion contents per drop</summary>
          <div className="mt-2">
            <ConcentrateIonRows values={selectedBottleMetrics.ionsMgPerDrop} unit="mg/drop" testId="lotus-per-drop-ion-rows" />
            <p className="mt-2 text-[10px] text-slate-400">
              {measuredStockDropMassG === null
                ? 'Estimated from the bottle composition and plain-water tip calibration.'
                : 'Uses the measured finished-stock drop weight.'}
            </p>
          </div>
        </details>
        {dropper.isBonus && (
          <p className="text-[9px] leading-relaxed text-amber-100/70">
            The Epsom reference matches Lotus’s magnesium contribution only; Epsom is not a Lotus product.
          </p>
        )}
      </section>
      <section
        className="space-y-3 rounded-2xl border border-emerald-300/20 bg-gradient-to-br from-emerald-400/[0.07] via-slate-800/75 to-slate-800/70 p-4 shadow-xl sm:p-5"
        data-testid="lotus-stock-preparation-section"
      >
        <div>
          <p className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-200/75">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" /> Fixed-strength stock
          </p>
          <h3 className="mt-1 text-base font-semibold text-white">Make this bottle</h3>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/[0.06] px-3 py-2 text-xs font-semibold text-amber-100" data-testid="lotus-scale-toggle">
          <input
            type="checkbox"
            checked={scaleReadsTenth}
            onChange={event => onScaleReadsTenthChange(event.target.checked)}
            aria-label="My scale reads 0.1 g"
            className="h-4 w-4 accent-amber-300"
          />
          My scale reads 0.1 g
        </label>
        {scaleReadsTenth && scaleStockPlan && <p className="rounded-lg border border-amber-300/15 bg-amber-400/[0.04] px-3 py-2 text-xs text-amber-100" data-testid="lotus-scale-plan-summary">
          Batch size: {scaleStockPlan.totalStockMassG.toFixed(1)} g total stock · largest salt difference from recipe: {scaleStockPlan.largestDifferencePercent.toFixed(2)}%.
        </p>}
        <div className={`grid gap-2 ${preparedStockPlan?.valid ? 'sm:grid-cols-3' : 'sm:grid-cols-1'}`}>
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5" data-testid="lotus-bottle-volume">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">Bottle size</span>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg border border-slate-700/70 bg-slate-950/50 p-1" role="group" aria-label="Lotus concentrate bottle volume">
              {([60, 100] as const).map(volume => (
                <button
                  key={volume}
                  type="button"
                  data-testid={`lotus-bottle-volume-${volume}`}
                  aria-pressed={bottleVolumeMl === volume}
                  onClick={() => onBottleVolumeChange(volume)}
                  className={`min-h-10 rounded-md px-2 text-xs font-semibold ${
                    bottleVolumeMl === volume
                      ? 'bg-emerald-400/20 text-emerald-100'
                      : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  {volume} mL
                </button>
              ))}
              <button
                type="button"
                data-testid="lotus-bottle-volume-custom"
                aria-pressed={!isPresetBottleVolume}
                onClick={selectCustomBottleVolume}
                className={`min-h-10 rounded-md px-2 text-xs font-semibold ${
                  !isPresetBottleVolume ? 'bg-emerald-400/20 text-emerald-100' : 'text-slate-400 hover:bg-slate-800'
                }`}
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
                  aria-label="Custom Lotus bottle volume in mL"
                  data-testid="lotus-custom-bottle-volume-input"
                  className="mt-1 min-h-10 w-full rounded-lg border border-slate-600/70 bg-slate-950/70 px-3 text-sm text-slate-100 outline-none focus:border-emerald-300"
                  value={customVolumeInput}
                  onChange={event => updateCustomBottleVolume(event.target.value)}
                />
                {customVolumeValue === null && (
                  <span className="mt-1 block text-amber-200" role="status" data-testid="lotus-custom-bottle-volume-error">
                    Enter a whole number from 10 to 500 mL.
                  </span>
                )}
              </label>
            )}
            <p className="mt-1 text-[9px] text-slate-500">Bottle capacity, not brewing water.</p>
          </div>
          {preparedStockPlan?.valid && (
            <div className="contents" data-testid="lotus-finished-stock-amounts">
              <div className="rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Salt to weigh</div>
                <strong className="mt-1 block text-xl font-semibold tabular-nums text-white" data-testid="lotus-stock-salt-mass">
                  {preparedStockPlan.saltMassG.toFixed(scaleReadsTenth ? 1 : 3)} <span className="text-xs font-medium text-slate-400">g</span>
                </strong>
                <div className="text-[9px] text-slate-500">{hydrationForm.label} {salt.name}</div>
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Water to add</div>
                <strong className="mt-1 block text-xl font-semibold tabular-nums text-white" data-testid="lotus-stock-water-mass">
                  {preparedStockPlan.waterMassG.toFixed(scaleReadsTenth ? 1 : 3)} <span className="text-xs font-medium text-slate-400">g</span>
                </strong>
                <div className="text-[9px] text-slate-500">Bottle excluded</div>
              </div>
            </div>
          )}
        </div>
        {!canPrepareWithSelectedRate && (
          <p className="text-[10px] text-amber-100/80">Calibrate this tip to show the preparation amounts.</p>
        )}
        {scaleReadsTenth && canPrepareWithSelectedRate && !scaleStockPlan && <p role="alert" className="text-xs text-amber-200" data-testid="lotus-scale-plan-error">
          Could not build this bottle accurately with 0.1 g steps. Turn off the scale option or choose a different bottle volume.
        </p>}
        {preparedStockPlan?.valid && (
          <>
            <div className="rounded-lg border border-emerald-300/20 bg-slate-950/25 p-3" data-testid="lotus-selected-stock-preparation">
              <p className="mb-2 text-[10px] text-slate-400">
                {bottleVolumeMl} mL bottle · target batch {preparedStockPlan.totalStockMassG.toFixed(scaleReadsTenth ? 1 : 1)} g finished stock, estimated at 1 g/mL.
              </p>
              {scaleReadsTenth && scaleStockPlan?.needsLargerBottle && <p className="mb-2 rounded-lg border border-amber-300/25 bg-amber-300/[0.08] px-3 py-2 text-xs text-amber-100" role="note" data-testid="lotus-larger-bottle-warning">
                This batch needs {scaleStockPlan.totalStockMassG.toFixed(1)} g, more than the selected {bottleVolumeMl} mL bottle. Choose a larger bottle before preparing it.
              </p>}
              <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">Preparation steps</h4>
              <ConcentratePreparationSteps
                totalStockMassG={preparedStockPlan.totalStockMassG}
                waterMassG={preparedStockPlan.waterMassG}
                saltLabel={`${preparedStockPlan.saltMassG.toFixed(scaleReadsTenth ? 1 : 3)} g ${hydrationForm.label} ${salt.name}`}
                weightPrecision={scaleReadsTenth ? 1 : 3}
              />
            </div>
          </>
        )}
        <details className="rounded-xl border border-cyan-300/20 bg-cyan-400/[0.04] p-3" data-testid="lotus-stock-drop-measurement">
          <summary className="min-h-9 cursor-pointer text-[10px] font-semibold text-cyan-100/80">
            Advanced · measure this finished stock
          </summary>
          <div className="mt-2">
          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
            Weigh drops from this {dropper.label} stock, not plain water. Saved separately for each stock.
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="rounded-lg border border-slate-700/60 bg-slate-950/35 px-3 py-2">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">Measured drops</span>
              <input
                inputMode="decimal"
                value={stockDropMeasurement.dropsInput}
                onChange={event => updateStockDropMeasurement('dropsInput', event.target.value)}
                aria-label={`${dropper.label} stock measured drops`}
                data-testid="lotus-stock-measured-drops"
                placeholder="e.g. 20"
                className="mt-1 min-h-9 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
              />
            </label>
            <label className="rounded-lg border border-slate-700/60 bg-slate-950/35 px-3 py-2">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">Weight of those drops</span>
              <span className="mt-1 flex items-center gap-2">
                <input
                  inputMode="decimal"
                  value={stockDropMeasurement.weightInput}
                  onChange={event => updateStockDropMeasurement('weightInput', event.target.value)}
                  aria-label={`${dropper.label} stock measured weight in grams`}
                  data-testid="lotus-stock-measured-weight"
                  placeholder="e.g. 1"
                  className="min-h-9 w-full bg-transparent text-sm font-semibold tabular-nums text-slate-100 outline-none"
                />
                <span className="text-xs text-slate-400">g</span>
              </span>
            </label>
          </div>
          {measuredStockDropMassG !== null ? (
            <p className="mt-2 text-[10px] font-medium text-emerald-200" data-testid="lotus-stock-measurement-status">
              Using finished-stock measurement · {measuredStockDropMassG.toFixed(4)} g/drop
            </p>
          ) : (stockDropMeasurement.dropsInput || stockDropMeasurement.weightInput) ? (
            <p role="alert" className="mt-2 text-[10px] text-amber-200">
              Enter a positive drop count and weight; recipe doses will use the fallback until both are valid.
            </p>
          ) : (
            <p className="mt-2 text-[10px] text-slate-500" data-testid="lotus-stock-measurement-status">
              Recipe doses use the active fallback basis until measured.
            </p>
          )}
          </div>
        </details>
      </section>
      <details
        className="rounded-2xl border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-400/[0.06] via-slate-800/75 to-violet-400/[0.045] p-4 shadow-xl sm:p-5"
        data-testid="lotus-recipe-dose-panel"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 marker:hidden">
          <span className="flex min-w-0 items-center gap-2.5">
            <Droplet className="h-4 w-4 shrink-0 text-fuchsia-200" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-100">Dose a published Lotus recipe</span>
              <span className="mt-0.5 block text-[10px] text-slate-400">
                {volumeText} · {style === 'round' ? 'Round' : 'Straight'} tip
              </span>
            </span>
          </span>
          <span className="shrink-0 rounded-full border border-fuchsia-300/20 bg-fuchsia-300/[0.07] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-fuchsia-100/80">
            DIY estimate
          </span>
        </summary>
        <div className="mt-3 space-y-3 border-t border-fuchsia-200/10 pt-3">
          <label className="block rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">
              Published recipe
            </span>
            <select
              aria-label="Published Lotus recipe"
              data-testid="lotus-recipe-dose-select"
              value={selectedRecipeId}
              onChange={event => setSelectedRecipeId(event.target.value)}
              className="mt-1 min-h-11 w-full bg-transparent text-sm font-semibold text-slate-100 outline-none"
            >
              <option value="">Choose a recipe</option>
              {LOTUS_RECIPES.map(recipe => (
                <option key={recipe.id} value={recipe.id}>{recipe.name}</option>
              ))}
            </select>
          </label>
          {recipeDosePlan && selectedRecipe && (
            <div className="space-y-3" data-testid="lotus-recipe-dose-results">
              <div className="grid gap-2 sm:grid-cols-2">
                {LOTUS_DROPPER_DEFINITIONS.filter(dropper => !dropper.isBonus).map(dropper => (
                  <div
                    key={dropper.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5"
                    data-testid={`lotus-recipe-dose-row-${dropper.id}`}
                  >
                    <span className="text-xs font-medium text-slate-300">{dropper.label}</span>
                    <div className="text-right">
                      <strong
                        className="block text-sm font-semibold tabular-nums text-white"
                        data-testid={`lotus-recipe-dose-count-${dropper.id}`}
                      >
                        {recipeDosePlan.counts[dropper.id as 'magnesium' | 'calcium' | 'potassium' | 'sodium']} drops
                      </strong>
                      <span
                        className="block text-[9px] text-slate-500"
                        data-testid={`lotus-recipe-dose-basis-${dropper.id}`}
                      >
                        {DROP_MASS_SOURCE_LABELS[recipeDosePlan.stockDropMassSources[dropper.id as 'magnesium' | 'calcium' | 'potassium' | 'sodium']]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Watermancer estimate for DIY stocks, not Lotus’s unpublished commercial concentrates.
                {' '}
                Basis is shown for each stock; unfinished or invalid stock measurements use the active fallback.
                {' '}
                <a
                  className="font-semibold text-cyan-200 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-100"
                  href={selectedRecipe.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lotus instructions
                </a>
              </p>
              <button
                type="button"
                className="min-h-10 rounded-lg border border-fuchsia-300/25 bg-fuchsia-300/[0.08] px-3 py-2 text-xs font-semibold text-fuchsia-100 hover:bg-fuchsia-300/[0.14]"
                onClick={() => setMixDropInputs(previous => ({
                  ...previous,
                  ...Object.fromEntries(
                    Object.entries(recipeDosePlan.counts).map(([id, count]) => [id, String(count)]),
                  ),
                }))}
              >
                Use these drops in the mixer
              </button>
            </div>
          )}
        </div>
      </details>

      <section
        className="space-y-3 rounded-2xl border border-violet-300/20 bg-gradient-to-br from-violet-400/[0.07] via-slate-800/75 to-cyan-400/[0.04] p-4 shadow-xl sm:p-5"
        data-testid="lotus-concentrate-mixer"
      >
        <div data-testid="lotus-brew-volume-section" className="space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Droplet className="h-4 w-4 text-violet-200" aria-hidden="true" /> Mix brewing water
            </h3>
            <p className="mt-1 text-[10px] text-slate-400">Enter drops from Lotus bottles only. Each bottle is calculated from its own stock.</p>
          </div>
          <strong className="text-sm tabular-nums text-violet-100" data-testid="lotus-brew-volume-value">{volumeText}</strong>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/35 p-1" role="group" aria-label="Lotus brew volume units">
            {(['mL', 'L', 'Gal'] as const).map(unit => (
              <button
                key={unit}
                type="button"
                aria-pressed={volumeUnit === unit}
                onClick={() => updateMixer({ volumeUnit: unit })}
                className={`min-h-10 rounded-md px-3 py-2 text-[10px] font-semibold transition ${
                  volumeUnit === unit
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
              updateMixer({ brewVolumeMl: LOTUS_BREW_VOLUME_ML, volumeUnit: 'mL' });
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-900/60 px-3 py-2 text-[10px] font-semibold text-slate-300 transition hover:border-cyan-200/40 hover:text-cyan-100"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
          </button>
        </div>
        <input
          type="range"
          aria-label="Final brewing water volume"
          aria-valuetext={volumeText}
          data-testid="lotus-brew-volume-slider"
          min={50 / displayedVolumeScale}
          max={2000 / displayedVolumeScale}
          step={10 / displayedVolumeScale}
          value={displayedVolume}
          onChange={event => updateMixer({ brewVolumeMl: Number(event.target.value) * displayedVolumeScale })}
          className="h-10 w-full cursor-pointer accent-cyan-300"
        />
        <div className="flex justify-between text-[9px] tabular-nums text-slate-500">
          <span>50 mL</span>
          <span className="text-cyan-100/65">Final brewing water</span>
          <span>2 L</span>
        </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {bottleMetrics.map(({ dropper: stock }) => (
            <label
              key={stock.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-slate-950/35 px-3 py-2.5"
              data-testid={`lotus-mixer-bottle-${stock.id}`}
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-medium text-slate-200">{stock.label}</span>
                {stock.isBonus && <span className="block text-[9px] text-amber-200/70">Optional · not Lotus</span>}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <input
                  aria-label={`Drops of ${stock.label}`}
                  data-testid={`lotus-mixer-drops-${stock.id}`}
                  className="min-h-10 w-16 rounded-lg border border-slate-700/70 bg-slate-900/70 px-2 text-right text-sm font-semibold tabular-nums text-white outline-none focus:border-violet-300"
                  type="number"
                  min="0"
                  step="1"
                  value={mixDropInputs[stock.id] ?? '0'}
                  onChange={event => updateMixer({ mixDropInputs: { ...mixDropInputs, [stock.id]: event.target.value } })}
                />
                <span className="text-[10px] text-slate-500">drops</span>
              </span>
            </label>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3" data-testid="lotus-mixed-strength">
          <div className="rounded-lg border border-orange-300/20 bg-slate-950/30 p-2.5 text-xs text-orange-100">
            GH · finished mix <strong className="block text-sm">{Math.round(mixResult.ghPpmAsCaco3).toLocaleString()} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-teal-300/20 bg-slate-950/30 p-2.5 text-xs text-teal-100">
            KH · finished mix <strong className="block text-sm">{Math.round(mixResult.khPpmAsCaco3).toLocaleString()} mg/L as CaCO₃</strong>
          </div>
          <div className="rounded-lg border border-cyan-300/20 bg-slate-950/30 p-2.5 text-xs text-cyan-100">
            TDS · finished mix <strong className="block text-sm">{Math.round(mixResult.tdsPpm).toLocaleString()} mg/L</strong>
          </div>
        </div>
        <details className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-3 py-2">
          <summary className="min-h-9 cursor-pointer text-xs font-semibold text-slate-200">Finished-mix ion breakdown</summary>
          <div className="mt-2">
            <ConcentrateIonRows values={mixResult.ions} unit="mg/L" testId="lotus-mixed-ion-breakdown" />
          </div>
        </details>
      </section>
    </>
  );
}
