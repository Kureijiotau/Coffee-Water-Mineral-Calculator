// Part of the calculator screen, moved out of App.tsx unchanged.
import { useState, type ReactNode, type Dispatch, type SetStateAction, type RefObject } from 'react';
import { FlaskConical, Download, Save, Import, Trash2, RotateCcw, ChevronDown } from 'lucide-react';
import { SubmitRecipeStrip } from './SubmitRecipeButton';
import { SaltShakerIcon } from './SaltShakerIcon';
import { CORE_SALT_IDS, ION_MAP, computeSaltMg, computeSaltTargetPpm } from '@/waterData';
import { StableNumberInput } from './components/StableNumberInput';
import { MilligramTooltipText, formatMilligramsAsGrams } from './MilligramTooltip';
import { MineralRecipePicker } from './WatermancerIonProfileCard';
import { SaltIonBadges } from './calculatorShared';
import { IonWatchDisclosure } from './calculatorReadings';
import { ShowAllSaltsButton } from './ShowAllSaltsButton';
import { computeRecipeStockSaltMassMg } from './calculatorScreenShared';
import type { SaltTableEntry } from './waterComparisonSource';

import { saltColor } from './ChemColor';
import { RECIPE_IMPORT_ACCEPT } from './recipeImport';
export type MineralRecipeCardProps = {
  /** Opens the tasting form, offered once a saved recipe is chosen (owner, 2026-12-27). */
  onTasteFeedback?: () => void;
  activeProfile: import("./waterData").WaterProfile;
  activeRecipe: import("./waterData").SaltRecipe | undefined;
  activeRecipeId: string;
  concentrateOn: boolean;
  concentrateStrength: number;
  concFeasibility: { level: "green" | "amber" | "red"; label: string; };
  directDoseInputDrafts: Record<string, string>;
  directDoseInputRefs: RefObject<Record<string, HTMLInputElement | null>>;
  displayedRecipeName: string;
  dosingSaltTargets: Record<string, number>;
  handleDeleteRecipe: (recipeId?: string) => void;
  handleExportRecipe: () => void;
  handleImportFile: (file: File) => Promise<void>;
  handleMineralRecipeChange: (value: string) => void;
  handleProfileSortModeChange: (mode: import("./savedProfileSorting").ProfilePickerSortMode) => void;
  handleSaveRecipe: (name: string) => void;
  handleUpdateRecipe: (recipeId: string) => void;
  /** The saved recipe these salts were edited from; Save offers to update it. */
  recipeEditedFrom: import("./waterData").SaltRecipe | null;
  suggestedRecipeName: string;
  handleSendRecipeToConcentrate: () => void;
  hasMineralWater: boolean;
  hasSaltRecipeTargets: boolean;
  importInputRef: RefObject<HTMLInputElement | null>;
  isSavedRecipeActive: boolean;
  L: number;
  mineralRecipePickerGroups: import("./WatermancerIonProfileCard").RecipePickerGroup[];
  mineralRecipeSelectorValue: string;
  profileSortMode: import("./savedProfileSorting").ProfilePickerSortMode;
  publishedTargetLabel: "Published target" | "Mineral target (ppm)";
  publishedTargetRecipe: import("./waterData").SaltRecipe | undefined;
  safeRows: import("./calculatorShared").SaltRow[];
  saltOnlyIons: Record<import("./waterData").IonId, number>;
  saltTableEntries: SaltTableEntry[];
  saltTargets: Record<string, number>;
  savedProfileValues: string[];
  selectedSourceRecipe: import("./waterData").SaltRecipe | undefined;
  setDirectDoseInputDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  setShowAdvancedHydrationForms: Dispatch<SetStateAction<boolean>>;
  setShowAllSalts: Dispatch<SetStateAction<boolean>>;
  setShowResetConfirm: Dispatch<SetStateAction<boolean>>;
  setTargetInputDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  showAdvancedHydrationForms: boolean;
  showAlchemist: boolean;
  showBrewer: boolean;
  showAllSalts: boolean;
  showRecipeMode: boolean;
  splitFeasibility: { level: "green" | "amber" | "red"; label: string; };
  splitMode: boolean;
  targetInputDrafts: Record<string, string>;
  updateRow: (i: number, patch: Partial<import("./calculatorShared").SaltRow>) => void;
  /** The recipe target whose water-adjusted dose is this one (the same target when no mineral water). */
  directDoseRecipeTarget?: (saltId: string, dosingTarget: number) => number;
};

export function MineralRecipeCard({ onTasteFeedback, activeProfile, activeRecipe, activeRecipeId, concentrateOn, concentrateStrength, concFeasibility, directDoseInputDrafts, directDoseInputRefs, displayedRecipeName, dosingSaltTargets, handleDeleteRecipe, handleExportRecipe, handleImportFile, handleMineralRecipeChange, handleProfileSortModeChange, handleSaveRecipe, handleUpdateRecipe, recipeEditedFrom, suggestedRecipeName, handleSendRecipeToConcentrate, hasMineralWater, hasSaltRecipeTargets, importInputRef, isSavedRecipeActive, L, mineralRecipePickerGroups, mineralRecipeSelectorValue, profileSortMode, publishedTargetLabel, publishedTargetRecipe, safeRows, saltOnlyIons, saltTableEntries, saltTargets, savedProfileValues, selectedSourceRecipe, setDirectDoseInputDrafts, setShowAdvancedHydrationForms, setShowAllSalts, setShowResetConfirm, setTargetInputDrafts, showAdvancedHydrationForms, showAlchemist, showBrewer, showAllSalts, showRecipeMode, splitFeasibility, splitMode, targetInputDrafts, updateRow, directDoseRecipeTarget }: MineralRecipeCardProps): ReactNode {
  const [savingName, setSavingName] = useState<string | null>(null);
  const noSalts = !hasSaltRecipeTargets;
  // The eight core salts always show; others show once dosed or with Show all salts on (owner, 2026-12-27).
  const saltInUse = (saltId: string) => (saltTargets[saltId] ?? 0) > 0 || (dosingSaltTargets[saltId] ?? 0) > 0;
  const saltEntryShown = (entry: SaltTableEntry) => entry.kind === 'salt'
    && (showAllSalts || CORE_SALT_IDS.has(entry.salt.id) || saltInUse(entry.salt.id));
  const visibleSaltTableEntries = saltTableEntries.filter((entry, index) => {
    if (entry.kind === 'salt') return saltEntryShown(entry);
    // A group heading shows only while one of its salts does.
    for (let next = index + 1; next < saltTableEntries.length && saltTableEntries[next].kind === 'salt'; next += 1) {
      if (saltEntryShown(saltTableEntries[next])) return true;
    }
    return false;
  });
  const hiddenSaltCount = saltTableEntries.filter(entry => entry.kind === 'salt' && !saltEntryShown(entry)).length;
  const toolbarButton = 'flex items-center gap-1.5 text-xs min-h-9 rounded-lg px-3 py-1.5 border transition sm:min-h-0 sm:px-2.5 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <>{showRecipeMode && <div
              data-jump="Mineral recipe" data-testid={showBrewer ? 'brewer-mineral-recipe' : 'alchemist-mineral-recipe'}
              className="app-card app-panel-surface order-2 bg-slate-800/70 backdrop-blur rounded-2xl shadow-2xl shadow-emerald-950/20 border border-emerald-400/25 overflow-hidden"
            >
            <div className="app-section-header flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 border-b border-slate-700/40 bg-gradient-to-r from-sky-500/10 via-transparent to-indigo-500/10 text-slate-300">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
                <SaltShakerIcon className="h-5 w-5 text-cyan-300" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-100">
                   {showRecipeMode ? 'Mineral Recipe' : 'Target Mineral Profile'}
                </h2>
               <span className="truncate text-xs text-sky-200/70 font-normal normal-case">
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
               <div className="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-2 max-lg:basis-full max-lg:[&>button]:min-h-11 max-sm:[&>button]:min-w-11 max-sm:[&>button]:justify-center max-sm:[&>button[aria-haspopup]]:w-full">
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
              {/* Save | Import, Download, Make Concentrate | Delete, Reset at the end (owner, 2026-12-27). */}
              <button
                type="button"
                onClick={() => setSavingName(current => (current === null ? suggestedRecipeName : null))}
                disabled={noSalts || isSavedRecipeActive}
                aria-expanded={savingName !== null}
                data-testid="recipe-save-button"
                className={`${toolbarButton} text-violet-200 hover:text-violet-100 bg-violet-500/10 hover:bg-violet-500/20 border-violet-400/25 hover:border-violet-300/45`}
                title={noSalts ? 'Add a salt first' : isSavedRecipeActive ? 'Already saved' : 'Save the current salts as a named recipe on this device'}
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                data-testid="recipe-import-button"
                className={`${toolbarButton} text-sky-200 hover:text-sky-100 bg-sky-500/10 hover:bg-sky-500/20 border-sky-400/25 hover:border-sky-300/45`}
                title="Import any recipe: card, photo, screenshot or text"
              >
                 <Import className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Import</span>
              </button>
              <button
                type="button"
                onClick={handleExportRecipe}
                disabled={noSalts}
                className={`${toolbarButton} text-emerald-200 hover:text-emerald-100 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-400/25 hover:border-emerald-300/45`}
                title={noSalts ? 'Add a salt first' : 'Download this recipe as a card'}
              >
                 <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download</span>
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
              {isSavedRecipeActive && (
                <button
                  type="button"
                  onClick={() => handleDeleteRecipe()}
                  className={`${toolbarButton} sm:ml-auto text-rose-300 hover:text-rose-100 bg-rose-500/10 hover:bg-rose-500/20 border-rose-400/25 hover:border-rose-300/45`}
                  title="Delete this saved recipe"
                  aria-label="Delete this saved recipe"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className={`${toolbarButton} ${isSavedRecipeActive ? '' : 'sm:ml-auto'} text-amber-200 hover:text-amber-100 bg-amber-500/10 hover:bg-amber-500/20 border-amber-400/25 hover:border-amber-300/45`}
                title="Reset all inputs to defaults"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                 accept={RECIPE_IMPORT_ACCEPT}
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
          {savingName !== null && !noSalts && (
            <form
              className="mx-4 my-3 flex flex-wrap items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/[0.07] px-3 py-2 sm:mx-6"
              data-testid="recipe-save-form"
              onSubmit={event => {
                event.preventDefault();
                if (!savingName.trim()) return;
                handleSaveRecipe(savingName);
                setSavingName(null);
              }}
            >
              <label htmlFor="recipe-save-name" className="sr-only">Recipe name</label>
              <input
                id="recipe-save-name"
                data-testid="recipe-save-name"
                autoFocus
                value={savingName}
                onChange={event => setSavingName(event.target.value)}
                onKeyDown={event => { if (event.key === 'Escape') setSavingName(null); }}
                maxLength={80}
                className="min-h-9 min-w-0 flex-1 basis-40 rounded-lg border border-slate-600 bg-slate-900/70 px-2.5 text-sm text-slate-100 focus:border-violet-300/70 focus:outline-none focus:ring-2 focus:ring-violet-300/30"
              />
              {recipeEditedFrom && (
                <button
                  type="button"
                  data-testid="recipe-save-update"
                  onClick={() => { handleUpdateRecipe(recipeEditedFrom.id); setSavingName(null); }}
                  className="min-h-9 rounded-lg border border-violet-300/50 bg-violet-500/25 px-3 text-xs font-semibold text-violet-50 transition hover:bg-violet-500/35"
                >
                  Update “{recipeEditedFrom.name}”
                </button>
              )}
              <button
                type="submit"
                data-testid="recipe-save-confirm"
                disabled={!savingName.trim()}
                className="min-h-9 rounded-lg border border-violet-400/30 bg-violet-500/15 px-3 text-xs font-semibold text-violet-100 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {recipeEditedFrom ? 'Save as new' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setSavingName(null)}
                aria-label="Cancel saving"
                className="min-h-9 rounded-lg border border-slate-600 px-3 text-xs text-slate-300 transition hover:bg-slate-700/50"
              >
                Cancel
              </button>
            </form>
          )}
          {showRecipeMode && onTasteFeedback && isSavedRecipeActive && savingName === null && (
            <div className="px-4 pb-3 sm:px-6"><SubmitRecipeStrip onClick={onTasteFeedback} /></div>
          )}
             <div className="mineral-recipe-table">
             <div className="mineral-recipe-table__intro flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-[11px] leading-relaxed sm:px-6">
               <span>Targets in ppm or mg.</span>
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
            {visibleSaltTableEntries.map(entry => {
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
             const isExtraSalt = !CORE_SALT_IDS.has(salt.id);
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
              const recipeTarget = Number.isFinite(targetPpm) && directDoseRecipeTarget
                ? directDoseRecipeTarget(salt.id, targetPpm)
                : targetPpm;
              // 6 significant figures: short enough to read, still exact to the 0.01 mg shown.
              updateRow(i, { target: Number.isFinite(recipeTarget) ? String(Number(recipeTarget.toPrecision(6))) : '' });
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
                 key={salt.id}
                  data-testid={showBrewer ? `brewer-salt-row-${groupId}-${salt.id}` : undefined}
                  className={`mineral-recipe-table__row grid grid-cols-2 sm:grid-cols-[1.7fr_1fr_1fr] gap-x-3 gap-y-2 px-4 sm:px-6 py-3 sm:py-3 sm:items-center border-b last:border-b-0 hover:bg-slate-700/20 transition-colors ${
                    i % 2 === 0 ? 'mineral-recipe-table__row--stripe' : ''
                  } ${
                   isExtraSalt && showAllSalts ? 'salt-row-reveal' : ''
                  } ${
                    showBrewer && groupId === 'gh'
                      ? 'bg-indigo-500/10 border-l-2 border-indigo-400/50'
                      : showBrewer && groupId === 'kh'
                        ? 'bg-amber-500/10 border-l-2 border-amber-400/50'
                        : ''
                 }`}
               >
                 <div className="mineral-recipe-table__salt-cell col-span-2 sm:col-span-1 flex min-w-0 flex-col items-center gap-1 text-center">
                    <span className="text-sm font-semibold" style={{ color: saltColor(salt.id) }}>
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
                         placeholder={target > 0 ? String(Number(target.toFixed(4))) : '0'}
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
                          placeholder={recipeMass > 0 ? String(Number(recipeMass.toFixed(2))) : '0'}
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
            <ShowAllSaltsButton
              showAll={showAllSalts}
              hiddenCount={hiddenSaltCount}
              onToggle={() => setShowAllSalts(value => !value)}
              className="border-t border-slate-700/50 bg-slate-950/20"
            />
            </>
              {showAlchemist && (
                <div data-testid="alchemist-ion-watch">
                  <IonWatchDisclosure
                    ions={saltOnlyIons}
                    activeProfile={activeProfile}
                  />
                </div>
             )}
             </div>
            </div>}</>
  );
}
