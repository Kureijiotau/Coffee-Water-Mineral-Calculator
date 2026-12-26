// Part of the calculator screen, moved out of App.tsx unchanged.
import type { ReactNode, Dispatch, SetStateAction } from 'react';
import { normalizeWatermancerStrengthPercent } from './watermancerTargetScaling';
import { ROBERT_ASAMI_RECIPES } from './externalRecipes';
import { WATERING_HOLE_WATER_RECIPES } from './wateringHoleWaterRecipes';
import { LOTUS_RECIPES } from './lotusRecipes';
import { EMPIRICAL_WATERS } from './empiricalWaters';
import { WatermancerIonProfileCard, SHOW_WATERMANCER_RATIO_CONTROLS } from './WatermancerIonProfileCard';

export type WatermancerTargetSectionProps = {
  onTasteFeedback: () => void;
  activeProfileId: string;
  allRecipes: import("./waterData").SaltRecipe[];
  handleDeleteRecipe: (recipeId?: string) => void;
  handleDeleteWmProfile: (id: string) => void;
  handleImportFile: (file: File) => Promise<void>;
  handleOpenIonRatios: () => void;
  handleProfileSortModeChange: (mode: import("./savedProfileSorting").ProfilePickerSortMode) => void;
  handleRenameSavedRecipe: (recipeId: string, name: string) => void;
  handleSaveWmProfile: (profile: import("./watermancerProfiles").WatermancerProfile) => void;
  handleSendRecipeToConcentrate: () => void;
  handleShareWatermancerPlan: () => Promise<void>;
  handleWatermancerMatchingModeChange: (mode: import("./watermancerPlan").WatermancerMatchingMode) => void;
  handleWatermancerSilicaTargetChange: (value: string) => void;
  handleWatermancerTargetOverrideChange: (targets: Partial<Record<import("./waterData").IonId, number>> | null) => void;
  handleWatermancerTargetSourceChange: (source: import("./WatermancerIonProfileCard").WatermancerTargetSourceId, options?: { restoreRecipe?: boolean }) => void;
  captureWatermancerRecipe: () => import("./watermancerProfiles").WatermancerProfileRecipe | undefined;
  openSignatureConcentrate: (recipe: import("./signatureRecipes").SignatureRecipe) => void;
  hasSaltRecipeTargets: boolean;
  ionProfileIons: Record<import("./waterData").IonId, number>;
  profiles: import("./waterData").WaterProfile[];
  profileSortMode: import("./savedProfileSorting").ProfilePickerSortMode;
  savedProfileValues: string[];
  savedRecipes: import("./waterData").SaltRecipe[];
  setShowResetConfirm: Dispatch<SetStateAction<boolean>>;
  setWatermancerStrengthPercent: Dispatch<SetStateAction<number>>;
  showWatermancer: boolean;
  watermancerComparisonProfiles: import("./WatermancerIonProfileCard").WatermancerComparisonProfile[];
  watermancerCurrentFinalIons: Record<import("./waterData").IonId, number>;
  watermancerCurrentStatus: import("./watermancerPlan").WatermancerSolverStatus;
  watermancerEffectiveIonTargets: Partial<Record<import("./waterData").IonId, number>>;
  watermancerIonTargets: Partial<Record<import("./waterData").IonId, number>>;
  watermancerMatchingMode: import("./watermancerPlan").WatermancerMatchingMode;
  watermancerRatioModeAvailable: boolean;
  watermancerShareStatus: "idle" | "downloaded" | "shared" | "error";
  watermancerSilicaTargetEnabled: boolean;
  watermancerSilicaTargetPpmInput: string;
  watermancerStrengthPercent: number;
  watermancerSupplementalIonTotals: { silica: number; lactate: number; glycinate: number; malate: number; };
  watermancerTargetSource: import("./WatermancerIonProfileCard").WatermancerTargetSourceId;
  wmProfiles: import("./watermancerProfiles").WatermancerProfile[];
};

export function WatermancerTargetSection({ onTasteFeedback, activeProfileId, captureWatermancerRecipe, openSignatureConcentrate, allRecipes, handleDeleteRecipe, handleDeleteWmProfile, handleImportFile, handleOpenIonRatios, handleProfileSortModeChange, handleRenameSavedRecipe, handleSaveWmProfile, handleSendRecipeToConcentrate, handleShareWatermancerPlan, handleWatermancerMatchingModeChange, handleWatermancerSilicaTargetChange, handleWatermancerTargetOverrideChange, handleWatermancerTargetSourceChange, hasSaltRecipeTargets, ionProfileIons, profiles, profileSortMode, savedProfileValues, savedRecipes, setShowResetConfirm, setWatermancerStrengthPercent, showWatermancer, watermancerComparisonProfiles, watermancerCurrentFinalIons, watermancerCurrentStatus, watermancerEffectiveIonTargets, watermancerIonTargets, watermancerMatchingMode, watermancerRatioModeAvailable, watermancerShareStatus, watermancerSilicaTargetEnabled, watermancerSilicaTargetPpmInput, watermancerStrengthPercent, watermancerSupplementalIonTotals, watermancerTargetSource, wmProfiles }: WatermancerTargetSectionProps): ReactNode {
  return (
    <>{showWatermancer && (
            <div className="order-1 scroll-mt-4 outline-none" data-testid="watermancer-ion-targets" data-jump="Target water" data-watermancer-stage="target" tabIndex={-1}>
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
              captureRecipe={captureWatermancerRecipe}
              onOpenSignatureConcentrate={openSignatureConcentrate}
              onSaveWmProfile={handleSaveWmProfile}
              onDeleteWmProfile={handleDeleteWmProfile}
               onDeleteRecipe={handleDeleteRecipe}
                onRenameRecipe={handleRenameSavedRecipe}
               hasSaltRecipeTargets={hasSaltRecipeTargets}
               onSendRecipeToConcentrate={handleSendRecipeToConcentrate}
               onShareRecipe={handleShareWatermancerPlan}
               shareStatus={watermancerShareStatus}
               onImportRecipeFile={handleImportFile}
              onTasteFeedback={onTasteFeedback}
               onReset={() => setShowResetConfirm(true)}
                onOpenIonRatios={handleOpenIonRatios}
            />
          </div>
         )}</>
  );
}
