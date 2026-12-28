// Part of the calculator screen, moved out of App.tsx unchanged.
import { useRef, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { Droplet, FlaskConical } from 'lucide-react';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { volumeUnitShortLabel } from './calculatorShared';
import { VolumeInput, litersToVolumeInput, volumeToLiters } from './calculatorControls';
import { createVolumeInputValues, updateVolumeInputValue } from './volumeUnits';
import { volumeUnitLabel, VolumeUnitToggle } from './calculatorScreenShared';

export type BatchVolumeCardProps = {
  activeWatermancerSaltTargets: Record<string, number>;
  handleSendRecipeToConcentrate: () => void;
  L: number;
  onChangeLiters: (value: string) => void;
  setVolumeUnit: Dispatch<SetStateAction<import("./volumeUnits").VolumeUnit>>;
  showAlchemist: boolean;
  showBrewer: boolean;
  showRecipeMode: boolean;
  showWatermancer: boolean;
  volumeUnit: import("./volumeUnits").VolumeUnit;
};

export function BatchVolumeCard({ activeWatermancerSaltTargets, handleSendRecipeToConcentrate, L, onChangeLiters, setVolumeUnit, showAlchemist, showBrewer, showRecipeMode, showWatermancer, volumeUnit }: BatchVolumeCardProps): ReactNode {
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
          </div>
           </div>
           </div>}</>
  );
}
