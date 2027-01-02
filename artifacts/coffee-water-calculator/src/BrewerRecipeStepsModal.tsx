// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type SaltRow, num, formatBatchAmount, formatVolumeValue, volumeUnitShortLabel, mergeRecipeStepTargets, computeModeledTds, SaltIonBadges, MineralAnalysisLabel, STEP_CARD, STEP_NUMBER, STEP_TITLE, STEP_EYEBROW, STEP_ROW, STEP_ROW_BLOCK, STEP_AMOUNT } from './calculatorShared';
import type { VolumeUnit } from './volumeUnits';
import { type MineralWaterEntry, computeWatermancerBottledIons, completeIonTotals } from './watermancerSolver';
import { type NerdLevel } from '@/profiles';
import { createRecipeShareCardModel, buildRecipeCardAdditionalIonRows, buildRecipeShareCardSvg, rasterizeRecipeShareCard, embedWaterRecipeJsonInPng } from './waterRecipeImage';
import { SALTS, computeSaltMg, computeSupplementalIonTotals, computeIonTotals, computeGH, computeKH, type IonId, computeSaltIonPpmTotal, ION_MAP, getSaltColorTokens } from '@/waterData';
import { watermancerSilicaDoseMg, watermancerSilicaPpm as calculateWatermancerSilicaPpm, EIDON_SILICA_LABEL_BASIS } from './watermancerSilica';
import { resolveWatermancerRecipeAnalysis } from './watermancerMetricValues';
import { serializeRecipeFile, recipeFilenameSlug } from '@/recipes';
import { useState, useEffect, type CSSProperties } from 'react';
import { X, Download, Share2 } from 'lucide-react';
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
    const mass = computeSaltMg(target, liters || 1, form.molarMass, salt.anhydrousMass);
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
  const volumeLabel = `${formatVolumeValue(liters || 1, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)} water`;
  const formatWaterVolume = (volumeMl: number) => formatAmount(volumeMl, 'mL', 'L');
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
  const savedConcentrate = concentrateBottles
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
  const useMixingVessel = batchMl > 1000 && dosedStepSaltCount > 0;
  const mixingVesselMl = useMixingVessel ? Math.min(500, batchMl) : batchMl;
  const shareCardInput: Parameters<typeof createRecipeShareCardModel>[0] = {
    recipeName: recipeName !== 'Custom' ? recipeName : 'Mineral recipe',
    batchLabel: `${formatVolumeValue(liters || 1, volumeUnit)} ${volumeUnitShortLabel(volumeUnit)} batch · Weighed salts`,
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
    saltTitle: silicaDrops > 0
      ? '02 · Add minerals and silica'
      : '02 · Add the minerals in order',
    saltIntro: silicaDrops > 0
      ? 'Add one salt at a time and stir until fully dissolved before adding the next. Add the silica drops after the salts.'
      : 'Add one salt at a time. Stir until fully dissolved before adding the next.',
    saltSteps: [
      ...orderedRecipeSalts.map((salt, index) => {
      const saltIndex = SALTS.findIndex(item => item.id === salt.id);
      const formIndex = saltIndex >= 0
        ? recipeRows[saltIndex]?.formIdx ?? salt.defaultFormIdx ?? 0
        : salt.defaultFormIdx ?? 0;
      const form = salt.hydrationForms[formIndex] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
      return {
        name: `${index + 1}. ${nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}`,
        formula: salt.formula,
        form: nerdLevel === 'brewer' ? saltGroup(salt) : form.label,
        amount: amountLabel(salt, stepSaltTargets),
        contributionPpm: computeSaltIonPpmTotal(salt.id, stepSaltTargets[salt.id] ?? 0),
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
  const cupBottleGrams = brewScale && savedConcentrate ? savedConcentrate.grams * brewScale : 0;
  const cupBottleDrops = savedConcentrate ? cupDrops(cupBottleGrams, savedConcentrate.gramsPerDrop) : null;
  const cupSilicaMg = silicaDoseMg * (brewScale ?? 0);
  const cupHasAdditions = cupWaters.length > 0 || orderedRecipeSalts.length > 0 || cupSilicaMg > 0;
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
    saltSteps: [
      ...orderedRecipeSalts.map((salt, index) => ({
        ...shareCardInput.saltSteps[index],
        amount: cupMgLabel(cupSaltMg(salt)),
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
      // The card's salts are the weighed amounts: with its waters they make the finished water as they are.
      waterCoversSalts: false,
    },
  });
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
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>1</span>
              <div className="min-w-0 flex-1">
                <div className={STEP_TITLE}>Brew with RO / distilled water</div>
                <div className={`mt-2 ${STEP_ROW}`}>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <div className="min-w-0">
                      <div className={STEP_EYEBROW}>Weigh it</div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-100">Brewed coffee</div>
                    </div>
                    <HelpTip
                      testId="recipe-post-brew-cup-help"
                      label="Brewed coffee explanation"
                      align="left"
                      text="Weigh the coffee in the cup, not the water you brewed with: the grounds keep about twice their weight in water. 250 g of water and 15 g of coffee leave about 220 g."
                    />
                  </div>
                  <label className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-600/60 bg-slate-950/60 px-2 py-1 text-white">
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
                      className="w-16 bg-transparent text-right text-[17px] font-extrabold leading-none tabular-nums text-white outline-none"
                    />
                    <span className="text-xs font-semibold text-slate-400">g</span>
                  </label>
                </div>
                {!brewScale && <p role="alert" className="mt-2 text-xs text-amber-200">Enter the coffee's weight.</p>}
              </div>
            </li>
            {brewScale && (
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>2</span>
              <div className="min-w-0 flex-1">
                <div className={STEP_TITLE}>Add to the cup</div>
                <div className="mt-2">
                  {cupWaters.map((water, index) => {
                    return (
                      <div key={`cup-water-${water.id}`} className={STEP_ROW} data-testid="recipe-post-brew-water">
                        <div className="min-w-0">
                          <div className={STEP_EYEBROW}>Mineral water</div>
                          <div className="mt-0.5 truncate text-sm font-semibold text-slate-100">{water.name}</div>
                        </div>
                        <span className={STEP_AMOUNT}>
                          {gramsLabel(water.grams)}
                        </span>
                      </div>
                    );
                  })}
                  {orderedRecipeSalts.map((salt, index) => (
                    <div key={`cup-salt-${salt.id}`} className={STEP_ROW} data-testid="recipe-post-brew-salt">
                      <div
                        className="min-w-0 text-sm font-semibold text-[color:var(--salt-primary)]"
                        style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}
                      >
                        {index + 1}. {nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}
                      </div>
                      <span className={STEP_AMOUNT}>
                        <MilligramTooltipText text={cupMgLabel(cupSaltMg(salt))} />
                      </span>
                    </div>
                  ))}
                  {cupSilicaMg > 0 && (
                    <div className={STEP_ROW}>
                      <div className="min-w-0 text-sm font-semibold text-violet-300">{orderedRecipeSalts.length + 1}. Eidon Silica supplement</div>
                      <span className={STEP_AMOUNT}>
                        <MilligramTooltipText text={cupMgLabel(cupSilicaMg)} />
                      </span>
                    </div>
                  )}
                  {savedConcentrate && cupBottleDrops && (
                    <div className={STEP_ROW_BLOCK} data-testid="recipe-post-brew-bottle">
                      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/80">Or, instead of the salts</div>
                      <div className="mt-0.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 text-sm font-semibold text-slate-100">
                          {savedConcentrate.bottleName}
                          <div className="mt-0.5 text-[10px] font-normal text-slate-500">From My bottles</div>
                        </div>
                        <span className={STEP_AMOUNT}>
                          {gramsLabel(cupBottleGrams)} · {dropsText(cupBottleDrops.drops)}
                        </span>
                      </div>
                      {roundingNote(cupBottleDrops) && <p className="mt-1 text-[10px] text-amber-100/80" data-testid="recipe-post-brew-rounding">{roundingNote(cupBottleDrops)}</p>}
                    </div>
                  )}
                  {!cupHasAdditions && <p className="text-xs text-slate-400" data-testid="recipe-post-brew-empty">Nothing to add yet: this recipe has no waters or salts.</p>}
                </div>
              </div>
            </li>
            )}
            {brewScale && (
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>3</span>
              <div className={`min-w-0 ${STEP_TITLE}`}>Stir and taste</div>
            </li>
            )}
          </ol>
          ) : (
          <ol className="space-y-2.5">
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>1</span>
              <div className="min-w-0 flex-1">
                <div className={STEP_TITLE}>Prepare the water</div>
                {remainingWaterMl > 0 ? (
                  <div className={`mt-2 ${STEP_ROW}`}>
                    <div className="min-w-0">
                      <div className={STEP_EYEBROW}>RO / distilled water</div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-100">Add purified water</div>
                    </div>
                    <span className={STEP_AMOUNT}>
                      {formatWaterVolume(remainingWaterMl)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Prepare {volumeLabel} of water.
                  </div>
                )}
                <div>
                  {configuredBaseWaters.map((water, index) => {
                    return (
                    <div
                      key={`step-base-${water.id}`}
                      className={STEP_ROW}
                    >
                      <div className="min-w-0">
                        <div className={STEP_EYEBROW}>Base water</div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-slate-100">{water.name || 'Unnamed base water'}</div>
                      </div>
                      <span className={STEP_AMOUNT}>
                        {formatWaterVolume(water.volume)}
                      </span>
                    </div>
                    );
                  })}
                  {configuredAdditionWaters.map((water, index) => {
                    return (
                    <div
                      key={`step-addition-${water.id}`}
                      className={STEP_ROW}
                    >
                      <div className="min-w-0">
                        <div className={STEP_EYEBROW}>Addition water</div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-slate-100">{water.name || 'Unnamed addition water'}</div>
                      </div>
                      <span className={STEP_AMOUNT}>
                        {formatWaterVolume(water.volume)}
                      </span>
                    </div>
                    );
                  })}
                </div>
              </div>
            </li>
            {(orderedRecipeSalts.length > 0 || silicaDrops > 0) && (
             <li className={STEP_CARD}>
               <span className={STEP_NUMBER}>2</span>
                <div className="min-w-0 flex-1">
                  <div className={STEP_TITLE}>
                    {orderedRecipeSalts.length > 0
                      ? 'Add the minerals in order'
                      : 'Add the silica supplement'}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    {orderedRecipeSalts.length > 0
                      ? 'Add one salt at a time. Stir until fully dissolved before adding the next.'
                      : 'Add the silica supplement after preparing the water.'}
                  </div>
                  <div className="mt-2">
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
                      return (
                          <div key={`step-salt-${salt.id}`} className={STEP_ROW_BLOCK}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <div
                                  className="text-sm font-semibold text-[color:var(--salt-primary)]"
                                  style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}
                                >
                                {index + 1}. {nerdLevel === 'brewer' ? simpleSaltNames[salt.id] ?? salt.name : salt.name}
                              </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-500">
                                 {nerdLevel === 'brewer' ? (
                                   <><span>{saltGroup(salt)} ·</span><SaltIonBadges salt={salt} /></>
                                 ) : (
                                   <><span>{form.label} ·</span><SaltIonBadges salt={salt} /></>
                                 )}
                              </div>
                            </div>
                              <div className="shrink-0 text-right">
                                <span className={`inline-block ${STEP_AMOUNT}`}>
                                  <MilligramTooltipText text={amountLabel(salt, stepSaltTargets)} />
                                </span>
                                {saltContributionPpm > 0 && (
                                  <div className="mt-1 text-[10px] font-medium tabular-nums text-slate-500">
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
                        className={STEP_ROW_BLOCK}
                        data-testid="recipe-silica-step"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-violet-300">
                              {orderedRecipeSalts.length + 1}. Eidon Silica supplement
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-slate-500">
                               SiO₂ ·{' '}
                               <MilligramTooltip amountMg={EIDON_SILICA_LABEL_BASIS.silicaMgPerDrop} suffix="/drop">
                                 {EIDON_SILICA_LABEL_BASIS.silicaMgPerDrop.toFixed(1)} mg/drop
                               </MilligramTooltip>{' '}
                               · {orderedRecipeSalts.length > 0 ? 'add after the salts' : 'add after preparing the water'}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <span className={`inline-block ${STEP_AMOUNT}`}>
                               {silicaDrops} {silicaDrops === 1 ? 'drop' : 'drops'} ·{' '}
                               <MilligramTooltip amountMg={silicaDoseMg}>
                                 {silicaDoseMg.toFixed(1)} mg
                               </MilligramTooltip>
                            </span>
                            <div className="mt-1 text-[10px] font-medium tabular-nums text-slate-500">
                              {silicaConcentrationPpm.toFixed(2)} mg/L
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {savedConcentrate && (
                      <div
                        className={STEP_ROW_BLOCK}
                        data-testid="recipe-saved-concentrate-step"
                      >
                        <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/80">Or, instead of the salts</div>
                        <div className="mt-0.5 flex items-start justify-between gap-2">
                          <div className="min-w-0 text-sm font-semibold text-slate-100">
                            {savedConcentrate.bottleName}
                            <div className="mt-0.5 text-[10px] font-normal text-slate-500">
                              {savedConcentrate.drops === null
                                ? `From My bottles · weigh it (${savedConcentrate.exactDrops.toFixed(1)} drops)`
                                : 'From My bottles'}
                            </div>
                          </div>
                          <span className={STEP_AMOUNT}>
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
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>3</span>
              <div className="min-w-0 flex-1">
                  <div className={STEP_TITLE}>Combine the salt concentrate</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Reserve {formatWaterVolume(mixingVesselMl)} of the prepared water for the salt concentrate. Dissolve the salts completely, then add the concentrate to the remaining water, rinse the vessel into the batch, and stir thoroughly.
                  </div>
                </div>
              </li>
            )}
            <li className={STEP_CARD}>
              <span className={STEP_NUMBER}>{useMixingVessel ? 4 : orderedRecipeSalts.length > 0 || silicaDrops > 0 ? 3 : 2}</span>
              <div className="min-w-0 flex-1">
                <div className={STEP_TITLE}>Verify and brew</div>
                <div className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Modeled total ≈ <span className="font-extrabold tabular-nums text-white">{tdsTarget.toFixed(0)} ppm</span>. A TDS meter estimates from conductivity, so its reading can differ.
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
           </div>
           </div>
          </div>
        </div>
      </div>
    </div>
  );
}
