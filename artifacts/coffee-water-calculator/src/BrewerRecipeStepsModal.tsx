// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type SaltRow, num, formatBatchAmount, formatVolumeValue, volumeUnitShortLabel, mergeRecipeStepTargets, computeModeledTds, saltVisualStyle, SaltIonBadges, MineralAnalysisLabel } from './calculatorShared';
import { type VolumeUnit, US_GALLON_IN_LITERS } from './volumeUnits';
import { type MineralWaterEntry, computeWatermancerBottledIons, completeIonTotals } from './watermancerSolver';
import { type NerdLevel } from '@/profiles';
import { createRecipeShareCardModel, buildRecipeCardAdditionalIonRows, buildRecipeShareCardSvg, rasterizeRecipeShareCard, embedWaterRecipeJsonInPng } from './waterRecipeImage';
import { SALTS, computeSaltMg, computeSupplementalIonTotals, computeIonTotals, computeGH, computeKH, type IonId, computeSaltIonPpmTotal, ION_MAP, getSaltColorTokens } from '@/waterData';
import { watermancerSilicaDoseMg, watermancerSilicaPpm as calculateWatermancerSilicaPpm, EIDON_SILICA_LABEL_BASIS } from './watermancerSilica';
import { resolveWatermancerRecipeAnalysis } from './watermancerMetricValues';
import { serializeRecipeFile, recipeFilenameSlug } from '@/recipes';
import { useState, useEffect, type CSSProperties } from 'react';
import { X, AlertTriangle, Download, Share2, Droplet } from 'lucide-react';
import MilligramTooltip, { MilligramTooltipText } from './MilligramTooltip';
import type { ShelfBottle } from './bottleShelf';
import { formatSavedConcentrateDose, savedConcentrateDose } from './savedConcentrateDose';
import { HelpTip } from './HelpTip';
import { CUP_DROP_WEIGH_PERCENT, cupDrops, loadPostBrewCupG, loadPostBrewMode, postBrewScale, savePostBrewCupG, savePostBrewMode } from './postBrewCup';

export function BrewerRecipeStepsModal({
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
  concentrateBottles,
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
  /** My bottles, for a signature recipe whose salts a saved concentrate can replace. */
  concentrateBottles?: ShelfBottle[];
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
  const formatAmount = (value: number, unit: string, largeUnit: string) => {
    if (nerdLevel === 'watermancer') {
      return value >= 1000
        ? `${formatBatchAmount(value / 1000, 6)} ${largeUnit}`
        : `${formatBatchAmount(value)} ${unit}`;
    }
    if (value >= 1000) return `${(value / 1000).toFixed(2)} ${largeUnit}`;
    // Whole mg only where rounding stays under 0.5%; small doses keep their decimals, never "0 mg".
    const shown = value >= 100 ? value.toFixed(0)
      : value >= 10 ? String(Number(value.toFixed(1)))
        : value >= 0.005 ? String(Number(value.toFixed(2)))
          : '<0.01';
    return `${shown} ${unit}`;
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
    return formatAmount(mass, 'mg', 'g');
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
  const formatWaterVolume = (volumeMl: number) => formatAmount(volumeMl, 'mL', 'L');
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
  // A saved bottle holding exactly these salts can be dosed instead of weighing each one.
  const savedConcentrate = concentrateBottles && !concentrateOn
    ? savedConcentrateDose(stepSaltTargets, liters, concentrateBottles)
    : undefined;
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
  const shareCardInput: Parameters<typeof createRecipeShareCardModel>[0] = {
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
    concentrateAlternative: savedConcentrate
      ? { name: savedConcentrate.bottleName, amount: formatSavedConcentrateDose(savedConcentrate) }
      : undefined,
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
  };
  const shareCardModel = createRecipeShareCardModel(shareCardInput);

  // Post-brew: brew with RO / distilled water, then add the minerals to the cup. The coffee
  // takes the place of the recipe's purified water, so every other pour scales by cup ÷ that water.
  const [postBrewChosen, setPostBrewChosen] = useState(loadPostBrewMode);
  const [cupInput, setCupInput] = useState(() => String(loadPostBrewCupG()));
  const canPostBrew = remainingWaterMl > 0;
  const showPostBrew = postBrewChosen && canPostBrew;
  const cupG = Number(cupInput);
  const brewScale = postBrewScale(cupG, remainingWaterMl);
  const choosePostBrew = (on: boolean) => {
    setPostBrewChosen(on);
    savePostBrewMode(on);
  };
  const updateCup = (value: string) => {
    setCupInput(value);
    savePostBrewCupG(Number(value));
  };
  const gramsLabel = (grams: number) => `${grams >= 10 ? grams.toFixed(1) : grams.toFixed(2)} g`;
  const cupWaters = brewScale
    ? [...configuredBaseWaters, ...configuredAdditionWaters].map(water => ({
      id: water.id,
      name: water.name || 'Unnamed mineral water',
      grams: water.volume * brewScale,
    }))
    : [];
  const cupSaltMg = (salt: typeof SALTS[number]) => {
    const saltIndex = SALTS.findIndex(item => item.id === salt.id);
    const formIndex = saltIndex >= 0
      ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    return computeSaltMg(stepSaltTargets[salt.id] ?? 0, liters || 1, form.molarMass, salt.anhydrousMass) * (brewScale ?? 0);
  };
  const cupMgLabel = (mg: number) => `${mg >= 10 ? mg.toFixed(1) : mg.toFixed(2)} mg`;
  const cupStockMl = brewScale && concentrateOn ? concentrateDoseMlPerLiter * (liters || 1) * brewScale : 0;
  const cupStockDrops = cupStockMl > 0 && dropsPerMl > 0 ? cupDrops(cupStockMl, 1 / dropsPerMl) : null;
  const cupBottleGrams = brewScale && savedConcentrate ? savedConcentrate.grams * brewScale : 0;
  const cupBottleDrops = savedConcentrate ? cupDrops(cupBottleGrams, savedConcentrate.gramsPerDrop) : null;
  const cupSilicaMg = silicaDoseMg * (brewScale ?? 0);
  const cupHasAdditions = cupWaters.length > 0 || (concentrateOn ? cupStockMl > 0 : orderedRecipeSalts.length > 0 || cupSilicaMg > 0);
  const dropsText = (drops: number) => `${drops} ${drops === 1 ? 'drop' : 'drops'}`;
  const roundingNote = (drops: ReturnType<typeof cupDrops>) => drops && Math.abs(drops.offPercent) > CUP_DROP_WEIGH_PERCENT
    ? `${dropsText(drops.drops)} is ${Math.abs(drops.offPercent).toFixed(0)}% ${drops.offPercent > 0 ? 'strong' : 'weak'}; weigh it for an exact cup.`
    : '';
  const postBrewCardModel = showPostBrew && brewScale ? createRecipeShareCardModel({
    ...shareCardInput,
    batchLabel: `Post-brew · ${gramsLabel(cupG)} cup`,
    waterSteps: [
      { label: 'Brew', name: 'Brew with RO / distilled water', amount: `${gramsLabel(cupG)} coffee` },
      ...cupWaters.map(water => ({ label: 'Add to the cup', name: water.name, amount: gramsLabel(water.grams) })),
    ],
    saltTitle: '02 · Add to the cup',
    saltIntro: 'Stir each into the brewed coffee.',
    saltSteps: concentrateOn
      ? (cupStockMl > 0 ? [{
        name: '1. Concentrate',
        formula: '',
        form: 'From the stock',
        amount: `${cupStockMl.toFixed(2)} mL${cupStockDrops ? ` · ${dropsText(cupStockDrops.drops)}` : ''}`,
        contributionPpm: 0,
      }] : [])
      : [
        ...orderedRecipeSalts.map((salt, index) => ({
          ...shareCardInput.saltSteps[index],
          amount: cupMgLabel(cupSaltMg(salt)),
          note: undefined,
        })),
        ...(cupSilicaMg > 0 ? [{
          name: `${orderedRecipeSalts.length + 1}. Eidon Silica supplement`,
          formula: 'SiO₂',
          form: 'Liquid',
          amount: cupMgLabel(cupSilicaMg),
          contributionPpm: silicaConcentrationPpm,
          contributionLabel: 'mg/L',
        }] : []),
      ],
    concentrateAlternative: savedConcentrate && cupBottleDrops
      ? { name: savedConcentrate.bottleName, amount: `${gramsLabel(cupBottleGrams)} · ${dropsText(cupBottleDrops.drops)}` }
      : undefined,
    mixingNote: undefined,
    finalStep: 'Stir and taste. Added after brewing, the minerals change body, sweetness and acidity, not extraction.',
    concentrateGuide: undefined,
  }) : null;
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
      const rendered = buildRecipeShareCardSvg(postBrewCardModel ?? shareCardModel);
      const blob = await rasterizeRecipeShareCard(rendered.svg, rendered.width, rendered.height, 'png', 3);
      const packagedPng = embedWaterRecipeJsonInPng(await blob.arrayBuffer(), recipeCardPayload);
       downloadBlob(
         new Blob([packagedPng], { type: 'image/png' }),
         `${recipeFilenameSlug(recipeName !== 'Custom' ? recipeName : 'Mineral recipe')}${postBrewCardModel ? '-post-brew' : ''}.WATER.png`,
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{showPostBrew ? 'Post-brew, per cup' : 'Step-by-step'}</div>
              {!showPostBrew && (
                <div className="text-[10px] text-slate-500">
                  {orderedRecipeSalts.length + (silicaDrops > 0 ? 1 : 0) + (useMixingVessel ? 3 : 2)} actions
                </div>
              )}
            </div>
            {canPostBrew && (
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-slate-700/60 bg-slate-950/40 p-0.5" role="group" aria-label="When the minerals go in">
                  {([['Brewing water', false], ['Post-brew', true]] as const).map(([label, on]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => choosePostBrew(on)}
                      aria-pressed={showPostBrew === on}
                      data-testid={on ? 'recipe-post-brew-on' : 'recipe-post-brew-off'}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${showPostBrew === on ? 'bg-cyan-400/15 text-cyan-100 shadow-sm' : 'text-slate-500 hover:bg-white/5 hover:text-slate-300'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <HelpTip
                  testId="recipe-post-brew-help"
                  label="Post-brew explanation"
                  align="right"
                  text="Post-brew: brew with RO or distilled water, then add the recipe's minerals to the brewed coffee. The coffee takes the place of the recipe's purified water, so the cup ends up with the same minerals. Added after brewing, they change body, sweetness and acidity, but not extraction."
                />
              </div>
            )}
          </div>
           <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.72fr)]">
           <div className="min-w-0">
          {showPostBrew ? (
          <ol className="space-y-2.5" data-testid="recipe-post-brew-steps">
            <li className="flex gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100 ring-1 ring-sky-300/20">1</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-200">Brew with RO / distilled water</div>
                <div className={`mt-3 flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${waterStepStyles[0]}`}>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-70">Weigh it</div>
                      <div className="mt-0.5 text-xs font-semibold sm:text-sm">Brewed coffee</div>
                    </div>
                    <HelpTip
                      testId="recipe-post-brew-cup-help"
                      label="Brewed coffee explanation"
                      align="left"
                      text="Weigh the coffee in the cup, not the water you brewed with: the grounds keep about twice their weight in water. 250 g of water and 15 g of coffee leave about 220 g."
                    />
                  </div>
                  <label className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 ${waterStepValueStyles[0]}`}>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="1"
                      value={cupInput}
                      onChange={event => updateCup(event.target.value)}
                      aria-label="Brewed coffee in grams"
                      aria-invalid={!brewScale}
                      data-testid="recipe-post-brew-cup"
                      className="w-16 bg-transparent text-right font-mono text-base font-bold leading-none tabular-nums text-cyan-50 outline-none sm:text-lg"
                    />
                    <span className="font-mono text-sm font-bold">g</span>
                  </label>
                </div>
                {!brewScale && <p role="alert" className="mt-2 text-xs text-amber-200">Enter the coffee's weight.</p>}
              </div>
            </li>
            {brewScale && (
            <li className="flex gap-3 rounded-xl border border-sky-400/15 bg-slate-900/35 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-xs font-bold text-sky-100 ring-1 ring-sky-300/20">2</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-200">Add to the cup</div>
                <div className="mt-2 space-y-2">
                  {cupWaters.map((water, index) => {
                    const styleIndex = (index + 1) % waterStepStyles.length;
                    return (
                      <div key={`cup-water-${water.id}`} className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${waterStepStyles[styleIndex]}`} data-testid="recipe-post-brew-water">
                        <div className="min-w-0">
                          <div className="text-[9px] font-semibold uppercase tracking-[0.14em] opacity-70">Mineral water</div>
                          <div className="mt-0.5 truncate text-xs font-semibold sm:text-sm">{water.name}</div>
                        </div>
                        <span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${waterStepValueStyles[styleIndex]}`}>
                          {gramsLabel(water.grams)}
                        </span>
                      </div>
                    );
                  })}
                  {concentrateOn ? (cupStockMl > 0 && (
                    <div className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${saltStepStyles[0]}`} data-testid="recipe-post-brew-stock">
                      <div className="min-w-0 text-xs font-semibold sm:text-sm">Concentrate</div>
                      <span className={`shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${saltStepValueStyles[0]}`}>
                        {cupStockMl.toFixed(2)} mL{cupStockDrops ? ` · ${dropsText(cupStockDrops.drops)}` : ''}
                      </span>
                    </div>
                  )) : orderedRecipeSalts.map((salt, index) => (
                    <div key={`cup-salt-${salt.id}`} className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 ${saltStepStyles[index % saltStepStyles.length]}`} style={saltVisualStyle(salt)} data-testid="recipe-post-brew-salt">
                      <div
                        className="min-w-0 text-xs font-semibold text-[color:var(--salt-primary)] sm:text-sm"
                        style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}
                      >
                        {index + 1}. {nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}
                      </div>
                      <span className={`inline-block shrink-0 rounded-md border px-2 py-1 font-mono text-base font-bold leading-none tabular-nums sm:text-lg ${saltStepValueStyles[index % saltStepValueStyles.length]}`}>
                        <MilligramTooltipText text={cupMgLabel(cupSaltMg(salt))} />
                      </span>
                    </div>
                  ))}
                  {!concentrateOn && cupSilicaMg > 0 && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-violet-300/35 bg-violet-500/[0.08] px-2 py-1.5">
                      <div className="min-w-0 text-xs font-semibold text-violet-100 sm:text-sm">{orderedRecipeSalts.length + 1}. Eidon Silica supplement</div>
                      <span className="shrink-0 rounded-md border border-violet-300/35 bg-violet-400/10 px-2 py-1 font-mono text-base font-bold leading-none tabular-nums text-violet-100 sm:text-lg">
                        <MilligramTooltipText text={cupMgLabel(cupSilicaMg)} />
                      </span>
                    </div>
                  )}
                  {savedConcentrate && cupBottleDrops && (
                    <div className="rounded-lg border border-amber-200/45 bg-gradient-to-r from-amber-400/[0.12] via-slate-900/40 to-cyan-400/[0.08] px-2 py-1.5" data-testid="recipe-post-brew-bottle">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">Or, instead of the salts</div>
                      <div className="mt-0.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 text-xs font-semibold text-amber-50 sm:text-sm">
                          {savedConcentrate.bottleName}
                          <div className="mt-0.5 text-[10px] font-normal text-amber-100/65">From My bottles</div>
                        </div>
                        <span className="inline-block shrink-0 rounded-md border border-amber-200/40 bg-amber-300/15 px-2 py-1 font-mono text-base font-bold leading-none tabular-nums text-amber-50 sm:text-lg">
                          {gramsLabel(cupBottleGrams)} · {dropsText(cupBottleDrops.drops)}
                        </span>
                      </div>
                      {roundingNote(cupBottleDrops) && <p className="mt-1 text-[10px] text-amber-100/80" data-testid="recipe-post-brew-rounding">{roundingNote(cupBottleDrops)}</p>}
                    </div>
                  )}
                  {concentrateOn && roundingNote(cupStockDrops) && <p className="text-[10px] text-amber-100/80">{roundingNote(cupStockDrops)}</p>}
                  {!cupHasAdditions && <p className="text-xs text-slate-400" data-testid="recipe-post-brew-empty">Nothing to add yet: this recipe has no waters or salts.</p>}
                </div>
              </div>
            </li>
            )}
            {brewScale && (
            <li className="flex gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/20">3</span>
              <div className="min-w-0 text-sm font-medium text-slate-200">Stir and taste</div>
            </li>
            )}
          </ol>
          ) : (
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
                    {savedConcentrate && (
                      <div
                        className="rounded-lg border border-amber-200/45 bg-gradient-to-r from-amber-400/[0.12] via-slate-900/40 to-cyan-400/[0.08] px-2 py-1.5"
                        data-testid="recipe-saved-concentrate-step"
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">Or, instead of the salts</div>
                        <div className="mt-0.5 flex items-start justify-between gap-2">
                          <div className="min-w-0 text-xs font-semibold text-amber-50 sm:text-sm">
                            {savedConcentrate.bottleName}
                            <div className="mt-0.5 text-[10px] font-normal text-amber-100/65">
                              {savedConcentrate.drops === null
                                ? `From My bottles · weigh it (${savedConcentrate.exactDrops.toFixed(1)} drops)`
                                : 'From My bottles'}
                            </div>
                          </div>
                          <span className="inline-block shrink-0 rounded-md border border-amber-200/40 bg-amber-300/15 px-2 py-1 font-mono text-base font-bold leading-none tabular-nums text-amber-50 sm:text-lg">
                            {formatSavedConcentrateDose(savedConcentrate)}
                          </span>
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
                  Modeled total ≈ <span className="inline-flex rounded-md border border-emerald-300/45 bg-emerald-400/20 px-1.5 py-0.5 font-mono font-bold tabular-nums text-emerald-100">{tdsTarget.toFixed(0)} ppm</span>. A TDS meter estimates from conductivity, so its reading can differ.
                </div>
              </div>
            </li>
          </ol>
          )}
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
               data-light-surface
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
