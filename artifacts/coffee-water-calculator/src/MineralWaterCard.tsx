// Part of the calculator screen, moved out of App.tsx unchanged.
import type { ReactNode, Dispatch, SetStateAction } from 'react';
import { Suspense, useState } from 'react';
import { Database, Droplet, Gauge, Info, Check, Share2, Trash2, X, RotateCcw, Pencil, ScanLine, Import } from 'lucide-react';
import { RECIPE_IMPORT_ACCEPT } from './recipeImport';
import { ACTIVE_ION_IDS, ION_MAP, type IonId } from '@/waterData';
import { newLocalWaterId } from '@/localWaters';
import { DeferredPanelBoundary, DeferredPanelFallback } from './components/DeferredPanelBoundary';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { StableNumberInput } from './components/StableNumberInput';
import { ionVisualStyle } from './WatermancerIonProfileCard';
import { formatBatchAmount, num } from './calculatorShared';
import { WaterVolumeStepper, fmt } from './calculatorControls';
import { WaterMetadataFields, MineralWaterContributionSummary, WaterHardnessRatioFooter } from './calculatorReadings';
import { metadataToNumbers, formatIonDeviation, MineralWaterBeaker, LabelScanner, COMPARISON_ION_LABELS, COMPARISON_ION_IDS, API_BASE, metadataToStrings } from './calculatorScreenShared';
import type { WaterComparisonSource } from './waterComparisonSource';
import { findDuplicateWater, type WaterDuplicate } from './waterDuplicates';

// Label scanning is hidden until it works on the live site (it calls Gemini and the server has no key).
// Owner’s pick, 2026-12-25. Set to true to bring it back.
const LABEL_SCAN_ENABLED = false;

function duplicateNote(duplicate: WaterDuplicate<{ name: string }>, where: string): string {
  return `This looks like "${duplicate.water.name}", already in ${where} (${duplicate.reason === 'name' ? 'same name' : 'same minerals'}).`;
}

export type MineralWaterCardProps = {
  /** Fills in one water from any recipe card, picture or text. */
  importWaterFile: (id: string, file: File) => Promise<void>;
  addMineralWater: (partial?: { name?: string | undefined; ions?: Partial<Record<import("./waterData").IonId, string>> | undefined; metadata?: Partial<Record<keyof import("./localWaters").WaterMetadata, string>> | undefined; volumeMl?: string | undefined; sourceLocalId?: string | undefined; } | undefined) => import("./watermancerSolver").MineralWaterEntry;
  alchemistMineralWaterOpen: boolean;
  batchMl: number;
  closestWaterMatch: { water: import("./calculatorScreenShared").CommunityWater; ions: Record<string, number>; distance: number; } | undefined;
  communityLoading: boolean;
  /** How many waters the database holds, once known; shown on the browse button. */
  communityWaterCount: number;
  communityShareStatus: Record<string, "sharing" | "shared" | "error" | "duplicate">;
  communityWatersLoaded: boolean;
  editingSavedWaterIds: Set<string>;
  handleScannedMineralWater: (ions: Partial<Record<import("./waterData").IonId, string>>) => void;
  hasMineralWater: boolean;
  loadCommunityWaters: (options?: { background?: boolean; fresh?: boolean }) => Promise<import("./calculatorScreenShared").CommunityWater[]>;
  localWaters: import("./localWaters").LocalWater[];
  mineralWaters: import("./watermancerSolver").MineralWaterEntry[];
  openCommunityModal: () => void;
  removeMineralWater: (id: string) => void;
  saveWaters: (waters: import("./localWaters").LocalWater[]) => void;
  selectedWaterComparisonSource: WaterComparisonSource;
  setAlchemistMineralWaterOpen: Dispatch<SetStateAction<boolean>>;
  setCommunityShareStatus: Dispatch<SetStateAction<Record<string, "sharing" | "shared" | "error" | "duplicate">>>;
  setEditingSavedWaterIds: Dispatch<SetStateAction<Set<string>>>;
  setSelectedWaterComparisonKey: Dispatch<SetStateAction<string>>;
  setWaterComparisonOpen: Dispatch<SetStateAction<boolean>>;
  showAlchemist: boolean;
  showWatermancer: boolean;
  swapWatermancerRatio: (key: import("./WatermancerIonProfileCard").RatioSwapKey) => void;
  updateMineralWater: (id: string, patch: Partial<import("./watermancerSolver").MineralWaterEntry>) => void;
  waterComparisonOpen: boolean;
  waterComparisonSources: WaterComparisonSource[];
  watermancerRatioSwaps: Record<import("./WatermancerIonProfileCard").RatioSwapKey, boolean>;
};

export function MineralWaterCard({ addMineralWater, importWaterFile, alchemistMineralWaterOpen, batchMl, closestWaterMatch, communityLoading, communityWaterCount, communityShareStatus, communityWatersLoaded, editingSavedWaterIds, handleScannedMineralWater, hasMineralWater, loadCommunityWaters, localWaters, mineralWaters, openCommunityModal, removeMineralWater, saveWaters, selectedWaterComparisonSource, setAlchemistMineralWaterOpen, setCommunityShareStatus, setEditingSavedWaterIds, setSelectedWaterComparisonKey, setWaterComparisonOpen, showAlchemist, showWatermancer, swapWatermancerRatio, updateMineralWater, waterComparisonOpen, waterComparisonSources, watermancerRatioSwaps }: MineralWaterCardProps): ReactNode {
  // Which community water a share turned out to duplicate, by entry, for the button's tooltip.
  const [shareDuplicateOf, setShareDuplicateOf] = useState<Record<string, string>>({});
  return (
    <>{(showAlchemist || showWatermancer) && <div
            data-jump="Mineral water" data-testid={showAlchemist ? 'alchemist-mineral-water-base' : showWatermancer ? 'watermancer-water-sources' : undefined}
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

             {showWatermancer && LABEL_SCAN_ENABLED && (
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
                  <span className="text-slate-600 group-open:rotate-90 transition-transform ml-auto">▶</span>
                </summary>
                {localWaters.length === 0 ? (
                  <div className="mt-2 text-xs text-slate-500 italic">No saved waters yet. Browse the water database or add your own.</div>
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

             {/* Add buttons: pick a known water from the database, or enter one by hand */}
             <div className="grid gap-2 sm:grid-cols-2">
               <button
                 type="button"
                 onClick={openCommunityModal}
                 data-testid="button-browse-water-database"
                 title="Pick a bottled water whose minerals are already known"
                 className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-200 hover:text-emerald-50 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 hover:border-emerald-300/70 rounded-xl px-4 py-3 shadow-[0_0_18px_rgb(52_211_153/0.12)] transition w-full"
               >
                 <Database className="w-4 h-4" aria-hidden="true" />
                 Browse water database
                 {communityWaterCount > 0 && (
                   <span className="rounded-full bg-emerald-300/15 px-2 py-0.5 text-[11px] font-medium tabular-nums text-emerald-100/90">{communityWaterCount}</span>
                 )}
               </button>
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
                No mineral waters added yet. Pick a saved one, browse the water database, or add manually.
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
                        value={showWatermancer && entry.volumeMl ? formatBatchAmount(num(entry.volumeMl)) : entry.volumeMl}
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
                          aria-label={`${ION_MAP[id].name} in this water, mg/L`}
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
                       const duplicate = findDuplicateWater({ name: entry.name.trim(), ions: entry.ions }, localWaters);
                       if (duplicate && !window.confirm(`${duplicateNote(duplicate, 'My waters')} Save it anyway?`)) return;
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
                      const markDuplicate = (name: string) => {
                        setShareDuplicateOf(current => ({ ...current, [entry.id]: name }));
                        setCommunityShareStatus(current => ({ ...current, [entry.id]: 'duplicate' }));
                      };
                      const catalog = (await loadCommunityWaters()).filter(water => water.shared === 'yes');
                      const inCommunity = findDuplicateWater({ name: entry.name.trim(), ions: entry.ions }, catalog);
                      if (inCommunity) {
                        markDuplicate(inCommunity.water.name);
                        window.alert(`${duplicateNote(inCommunity, 'the community')} No need to share it again.`);
                        return;
                      }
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
                        if (response.status === 409) {
                          const body = await response.json().catch(() => ({})) as { existing?: unknown };
                          markDuplicate(typeof body.existing === 'string' ? body.existing : 'another water');
                          return;
                        }
                        if (!response.ok) {
                          throw new Error(`Share request failed with status ${response.status}`);
                        }
                        setCommunityShareStatus(current => ({ ...current, [entry.id]: 'shared' }));
                        void loadCommunityWaters({ fresh: true });
                      } catch (error) {
                        console.error('Error sharing water with the community:', error);
                        setCommunityShareStatus(current => ({ ...current, [entry.id]: 'error' }));
                      }
                    }}
                    disabled={communityShareStatus[entry.id] === 'sharing'}
                    title={communityShareStatus[entry.id] === 'duplicate' ? `Already in the community as "${shareDuplicateOf[entry.id] ?? 'another water'}"` : undefined}
                    className={`text-xs font-medium rounded-lg px-3 py-1.5 transition shrink-0 ${
                      communityShareStatus[entry.id] === 'sharing'
                        ? 'cursor-wait text-violet-200/60 bg-violet-500/10 border border-violet-500/20'
                        : communityShareStatus[entry.id] === 'shared' || communityShareStatus[entry.id] === 'duplicate'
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
                        : communityShareStatus[entry.id] === 'duplicate'
                          ? <><Check className="w-3 h-3 inline mr-1" />In community</>
                        : communityShareStatus[entry.id] === 'error'
                          ? 'Retry share'
                          : <><Share2 className="w-3 h-3 inline mr-1" />Share</>}
                  </button>
                  <label
                    title="Fill in this water from a recipe card, screenshot, photo or text"
                    className="cursor-pointer text-xs font-medium rounded-lg px-3 py-1.5 transition shrink-0 text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 focus-within:ring-2 focus-within:ring-cyan-400/60"
                  >
                    <Import className="w-3 h-3 inline mr-1" aria-hidden="true" />Import
                    <input
                      type="file"
                      accept={RECIPE_IMPORT_ACCEPT}
                      data-testid="mineral-water-import"
                      aria-label={`Import a recipe into ${entry.name.trim() || 'this water'}`}
                      className="sr-only"
                      onChange={event => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) void importWaterFile(entry.id, file);
                      }}
                    />
                  </label>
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
        </div>}</>
  );
}
