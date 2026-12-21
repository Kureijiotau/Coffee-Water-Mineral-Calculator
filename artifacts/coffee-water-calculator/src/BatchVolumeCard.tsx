// Part of the calculator screen, moved out of App.tsx unchanged.
import { useRef, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { Droplet, FlaskConical, AlertTriangle, Layers, X } from 'lucide-react';
import { findStrongestSafeConcentrateStrength } from '@/waterData';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { StableNumberInput } from './components/StableNumberInput';
import { MilligramTooltipText } from './MilligramTooltip';
import { volumeUnitShortLabel, num } from './calculatorShared';
import { VolumeInput, litersToVolumeInput, volumeToLiters } from './calculatorControls';
import { createVolumeInputValues, updateVolumeInputValue } from './volumeUnits';
import { SplitStockCard, STRENGTH_OPTIONS } from './calculatorReadings';
import { volumeUnitLabel, VolumeUnitToggle } from './calculatorScreenShared';

export type BatchVolumeCardProps = {
  activeWatermancerSaltTargets: Record<string, number>;
  concDoseMlPerBatch: number;
  concDoseMlPerLiter: number;
  concentrateMl: string;
  concentrateOn: boolean;
  concentrateStrength: number;
  concFeasibility: { level: "green" | "amber" | "red"; label: string; };
  concL: number;
  concSaltTargets: Record<string, number>;
  concWarnings: import("./waterData").ConcentrateWarning[];
  handleSendRecipeToConcentrate: () => void;
  L: number;
  rows: import("./calculatorShared").SaltRow[];
  setConcentrateMl: Dispatch<SetStateAction<string>>;
  setConcentrateStrength: Dispatch<SetStateAction<number>>;
  onChangeLiters: (value: string) => void;
  setSplitMls: Dispatch<SetStateAction<Record<string, string>>>;
  setSplitMode: Dispatch<SetStateAction<boolean>>;
  setSplitStrengths: Dispatch<SetStateAction<Record<string, number>>>;
  setVolumeUnit: Dispatch<SetStateAction<import("./volumeUnits").VolumeUnit>>;
  showAlchemist: boolean;
  showBrewer: boolean;
  showRecipeMode: boolean;
  showWatermancer: boolean;
  splitGroupWarnings: Record<string, import("./waterData").ConcentrateWarning[]>;
  splitMls: Record<string, string>;
  splitMode: boolean;
  splitStrengths: Record<string, number>;
  stockGroups: import("./waterData").StockGroup[];
  volumeUnit: import("./volumeUnits").VolumeUnit;
};

export function BatchVolumeCard({ activeWatermancerSaltTargets, concDoseMlPerBatch, concDoseMlPerLiter, concentrateMl, concentrateOn, concentrateStrength, concFeasibility, concL, concSaltTargets, concWarnings, handleSendRecipeToConcentrate, L, rows, setConcentrateMl, setConcentrateStrength, onChangeLiters, setSplitMls, setSplitMode, setSplitStrengths, setVolumeUnit, showAlchemist, showBrewer, showRecipeMode, showWatermancer, splitGroupWarnings, splitMls, splitMode, splitStrengths, stockGroups, volumeUnit }: BatchVolumeCardProps): ReactNode {
  // Only the toggle recalls the other unit's batch. Restoring a recipe supplies
  // its own volume and amounts together and must never trigger another resize.
  const batches = useRef(createVolumeInputValues('1'));
  const toggleUnit = () => {
    const nextUnit = volumeUnit === 'liters' ? 'gallons' : 'liters';
    batches.current = updateVolumeInputValue(batches.current, volumeUnit, litersToVolumeInput(L, volumeUnit));
    setVolumeUnit(nextUnit);
    onChangeLiters(String(volumeToLiters(batches.current[nextUnit], nextUnit)));
  };

  return (
    <>{(showRecipeMode || showWatermancer) && <div
                data-jump="Batch volume" data-testid={showBrewer ? 'brewer-batch-volume' : showAlchemist ? 'alchemist-batch-volume' : showWatermancer ? 'watermancer-batch-volume' : undefined}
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
                   onChangeLiters={onChangeLiters}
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
                 onToggle={toggleUnit}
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
           </div>}</>
  );
}
