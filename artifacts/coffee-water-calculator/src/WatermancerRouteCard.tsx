// Part of the calculator screen, moved out of App.tsx unchanged.
import type { ReactNode } from 'react';
import { Droplet, ChevronDown } from 'lucide-react';
import { ION_MAP } from '@/waterData';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { HardnessCard as SharedHardnessCard, SimpleMetricCard as SharedSimpleMetricCard, TdsCard as SharedTdsCard } from './components/MetricCards';
import { watermancerDeviationBeyondPolicy } from './watermancerSolver';
import { TasteCupPanel } from './TasteCup';
import type { IonId } from './waterData';

export type WatermancerRouteCardProps = {
  activeWatermancerRoute: import("./watermancerPlan").WatermancerRouteCandidate;
  originalTargetGh: number;
  originalTargetKh: number;
  originalTargetTds: number;
  ratioRouteIsMatched: boolean;
  reviewDeviationCount: number;
  reviewFinalGh: number;
  reviewFinalKh: number;
  reviewFinalTds: number;
  reviewSaltGh: number;
  reviewSaltKh: number;
  reviewSaltTds: number;
  reviewTotalDeviation: number;
  reviewWaterGh: number;
  reviewWaterKh: number;
  reviewWaterTds: number;
  showWatermancer: boolean;
  watermancerCurrentDeviations: import("./watermancerPlan").WatermancerIonDeviation[];
  watermancerCurrentRatioEvaluation: import("./watermancerRatios").WatermancerRatioEvaluation | null;
  watermancerMatchingMode: import("./watermancerPlan").WatermancerMatchingMode;
  watermancerPlan: import("./watermancerPlan").WatermancerPlan;
  watermancerTargetSourceLabel: string;
  /** False until a target is picked: the target column and deviation have nothing to show. */
  hasTarget?: boolean;
  tasteIons?: Partial<Record<IonId, number>>;
};

export function WatermancerRouteCard({ activeWatermancerRoute, originalTargetGh, originalTargetKh, originalTargetTds, ratioRouteIsMatched, reviewDeviationCount, reviewFinalGh, reviewFinalKh, reviewFinalTds, reviewSaltGh, reviewSaltKh, reviewSaltTds, reviewTotalDeviation, reviewWaterGh, reviewWaterKh, reviewWaterTds, showWatermancer, watermancerCurrentDeviations, watermancerCurrentRatioEvaluation, watermancerMatchingMode, watermancerPlan, watermancerTargetSourceLabel, tasteIons, hasTarget = true }: WatermancerRouteCardProps): ReactNode {
  return (
    <>{showWatermancer && activeWatermancerRoute && (
             <div className="app-card app-panel-surface order-5 scroll-mt-4 outline-none bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/25 overflow-hidden" data-testid="watermancer-final-mixture" data-jump="Final mixture" data-watermancer-stage="final-mixture" tabIndex={-1}>
              <SharedSectionHeader icon={<Droplet className="w-4 h-4" />} title="4. Review match — Final mixture" />
            <div className="border-b border-slate-700/40 px-4 pt-3 text-xs text-slate-400 sm:px-6">
               Your final water at this batch size.
            </div>
             <div className="app-card-body">
              {tasteIons && <div className="mb-4"><TasteCupPanel ions={tasteIons} /></div>}
              <div className={`grid grid-cols-1 gap-4 ${hasTarget ? 'lg:grid-cols-2' : ''}`}>
                {hasTarget && <div className="space-y-3 rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-3 lg:grid lg:grid-rows-[auto_repeat(3,minmax(0,1fr))_auto] lg:gap-3 lg:space-y-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                     {watermancerTargetSourceLabel} ion targets
                  </div>
                  <div className="grid gap-3 lg:contents">
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} GH target`} value={originalTargetGh} unit="ppm CaCO₃" tone="hardness" />
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} KH target`} value={originalTargetKh} unit="ppm CaCO₃" tone="buffer" />
                     <SharedSimpleMetricCard label={`${watermancerTargetSourceLabel} TDS target`} value={originalTargetTds} unit="mg/L" tone="tds" />
                  </div>
                  <div className="flex items-center justify-center gap-3 rounded-xl border border-indigo-400/20 bg-indigo-500/5 px-4 py-3">
                     <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{watermancerTargetSourceLabel} GH : KH ratio</span>
                    <span className="h-4 w-px bg-slate-700" />
                    {originalTargetKh > 0 && originalTargetGh >= 0 && Number.isFinite(originalTargetGh / originalTargetKh) ? (
                      <span className="text-lg font-semibold text-indigo-300 tabular-nums">
                        {(originalTargetGh / originalTargetKh).toFixed(1)}<span className="text-slate-400 font-normal text-sm mx-1">:</span>1
                      </span>
                    ) : (
                      <span className="text-lg font-semibold text-slate-500">—</span>
                    )}
                  </div>
                </div>}

                <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-cyan-500/5 p-3 lg:grid lg:grid-rows-[auto_repeat(3,minmax(0,1fr))_auto] lg:gap-3 lg:space-y-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                    Selected water + salts
                  </div>
                  <div className="grid gap-3 lg:contents">
                    <SharedHardnessCard label="General Hardness (GH)" value={reviewFinalGh} saltValue={reviewSaltGh} bottledValue={reviewWaterGh} />
                    <SharedHardnessCard label="Carbonate Hardness (KH)" value={reviewFinalKh} saltValue={reviewSaltKh} bottledValue={reviewWaterKh} />
                    <SharedTdsCard value={reviewFinalTds} saltValue={reviewSaltTds} bottledValue={reviewWaterTds} />
                  </div>
                  <div className="flex items-center justify-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-500/5 px-4 py-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Final GH : KH ratio</span>
                    <span className="h-4 w-px bg-slate-700" />
                    {reviewFinalKh > 0 && reviewFinalGh >= 0 && Number.isFinite(reviewFinalGh / reviewFinalKh) ? (
                      <span className="text-lg font-semibold text-emerald-300 tabular-nums">
                        {(reviewFinalGh / reviewFinalKh).toFixed(1)}<span className="text-slate-400 font-normal text-sm mx-1">:</span>1
                      </span>
                    ) : (
                      <span className="text-lg font-semibold text-slate-500">—</span>
                    )}
                  </div>
                </div>
              </div>
                  {hasTarget && <details className={`group mt-4 overflow-hidden rounded-xl border ${
                  watermancerMatchingMode === 'ratios'
                     ? ratioRouteIsMatched
                       ? 'border-emerald-400/20 bg-emerald-500/5'
                       : 'border-amber-400/20 bg-amber-500/5'
                     : reviewTotalDeviation <= 0.05
                       ? 'border-emerald-400/20 bg-emerald-500/5'
                       : 'border-amber-400/20 bg-amber-500/5'
               }`}>
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3 outline-none transition-colors hover:bg-white/[0.025] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 [&::-webkit-details-marker]:hidden">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {watermancerMatchingMode === 'ratios' ? 'Positive floor deficit' : 'Final total deviation'}
                        </div>
                        <div className="mt-1 text-[10px] text-slate-500">
                          {watermancerMatchingMode === 'ratios'
                            ? 'Targets are floors; zeros are ceilings'
                            : 'Ion gaps past tolerance, added up'}
                        </div>
                      </div>
                      <div className="flex items-baseline gap-2 text-right">
                        <span className={`text-xl font-semibold tabular-nums ${
                          watermancerMatchingMode === 'ratios'
                            ? ratioRouteIsMatched ? 'text-emerald-300' : 'text-amber-300'
                            : reviewTotalDeviation <= 0.05 ? 'text-emerald-300' : 'text-amber-300'
                        }`}>
                          {(watermancerMatchingMode === 'ratios'
                            ? watermancerCurrentRatioEvaluation?.floorDeficitTotal ?? 0
                            : reviewTotalDeviation).toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400">ppm</span>
                        <span className="text-[10px] text-slate-500">
                          {watermancerMatchingMode === 'ratios'
                            ? watermancerCurrentRatioEvaluation?.zeroTargetProtectionSatisfied
                              ? 'floors / ceilings safe'
                              : `${watermancerCurrentRatioEvaluation?.zeroTargetViolations.length ?? 0} zero-target violation${(watermancerCurrentRatioEvaluation?.zeroTargetViolations.length ?? 0) === 1 ? '' : 's'}`
                            : reviewDeviationCount === 0
                              ? 'within tolerance'
                              : `${reviewDeviationCount} ion${reviewDeviationCount === 1 ? '' : 's'} beyond tolerance`}
                        </span>
                        <ChevronDown className="ml-1 h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </div>
                    </summary>
                    <div className="space-y-2 border-t border-slate-700/70 p-3">
                      <div className="hidden grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))] gap-3 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                        <span>Ion</span>
                        <span className="text-right">Target</span>
                        <span className="text-right">Final</span>
                        <span className="text-right">Difference</span>
                      </div>
                      {watermancerCurrentDeviations.map(({ id, actual, target, delta }) => {
                        const policyGap = watermancerDeviationBeyondPolicy(
                          { id, actual, target, delta },
                          watermancerPlan,
                        );
                        const zeroTargetViolation = watermancerCurrentRatioEvaluation?.zeroTargetViolations
                          .find(violation => violation.id === id);
                        const ratioFloorDeficit = watermancerCurrentRatioEvaluation?.floorDeficits[id] ?? 0;
                        const isBeyondTolerance = watermancerMatchingMode === 'ratios'
                          ? target <= 0
                            ? (zeroTargetViolation?.excess ?? 0) > 0.05
                            : ratioFloorDeficit > 0.05
                          : Math.abs(policyGap) > 0.05;
                        const statusLabel = watermancerMatchingMode === 'ratios'
                          ? target <= 0
                            ? isBeyondTolerance ? 'Ceiling exceeded' : 'Ceiling met'
                            : isBeyondTolerance ? 'Below floor' : 'Floor met'
                          : isBeyondTolerance ? 'Beyond tolerance' : 'Within tolerance';
                        return (
                          <div
                            key={id}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border border-slate-700/70 bg-slate-950/30 px-3 py-2.5 sm:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]"
                          >
                            <span className="min-w-0 text-xs font-semibold text-slate-200">
                              <span className="font-mono text-[color:var(--ion-light-fg)]">{ION_MAP[id].formula}</span>
                              <span className="ml-1.5 text-[10px] font-normal text-slate-400">{ION_MAP[id].name}</span>
                              <span className={`ml-2 hidden text-[9px] font-medium sm:inline ${
                                isBeyondTolerance ? 'text-amber-300' : 'text-emerald-300'
                              }`}>{statusLabel}</span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Target</span>
                              <span className="font-mono text-[11px] tabular-nums text-slate-300">{target.toFixed(1)} <span className="text-[9px] text-slate-500">ppm</span></span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Final</span>
                              <span className="font-mono text-[11px] tabular-nums text-slate-300">{actual.toFixed(1)} <span className="text-[9px] text-slate-500">ppm</span></span>
                            </span>
                            <span className="text-right sm:block">
                              <span className="block text-[9px] text-slate-500 sm:hidden">Difference · {statusLabel}</span>
                              <span className={`font-mono text-[11px] font-semibold tabular-nums ${
                                isBeyondTolerance ? 'text-amber-300' : 'text-emerald-300'
                              }`}>
                                {delta >= 0 ? '+' : '−'}{Math.abs(delta).toFixed(1)} <span className="text-[9px] font-normal">ppm</span>
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </details>}
            </div>
          </div>
        )}</>
  );
}
