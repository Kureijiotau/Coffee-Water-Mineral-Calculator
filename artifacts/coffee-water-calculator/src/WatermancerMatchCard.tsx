// Part of the calculator screen, moved out of App.tsx unchanged.
import type { ReactNode, Dispatch, SetStateAction } from 'react';
import { type CSSProperties } from 'react';
import pepeImage from '@assets/ez_1785735003821.png';
import { Sparkles } from 'lucide-react';
import { SALTS, ACTIVE_ION_IDS, ION_MAP, computeSaltMg, getSaltColorTokens } from '@/waterData';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import MilligramTooltip from './MilligramTooltip';
import { formatWatermancerSaltDoseMg } from './watermancerSolver';
import { ionVisualStyle } from './WatermancerIonProfileCard';
import { SaltIonBadges, saltVisualStyle, num, formatBatchAmount } from './calculatorShared';
import { WATERMANCER_ION_SOURCE_OPTIONS } from './calculatorScreenShared';

import { IonName } from './ChemColor';
export type WatermancerMatchCardProps = {
  activeWatermancerSaltTargets: Record<string, number>;
  additionWaters: import("./watermancerSolver").MineralWaterEntry[];
  handleDismissWatermancerBestMatch: () => void;
  handleFindBestWatermancerMatch: () => void;
  handleUseWatermancerBestMatch: (previewOverride?: import("./App").WatermancerBestMatchPreview | undefined) => void;
  L: number;
  mineralWaters: import("./watermancerSolver").MineralWaterEntry[];
  rows: import("./calculatorShared").SaltRow[];
  setWatermancerBestMatchMessage: Dispatch<SetStateAction<string | null>>;
  setWatermancerIonSourcePreferences: Dispatch<SetStateAction<Record<import("./waterData").IonId, import("./watermancerPlan").WatermancerIonSourcePreference>>>;
  showWatermancer: boolean;
  watermancerActionRunning: boolean;
  watermancerBestMatchMessage: string | null;
  watermancerBestMatchPreview: import("./App").WatermancerBestMatchPreview | null;
  watermancerBestMatchRunning: boolean;
  watermancerCurrentStatus: import("./watermancerPlan").WatermancerSolverStatus;
  watermancerIonSourcePreferences: Record<import("./waterData").IonId, import("./watermancerPlan").WatermancerIonSourcePreference>;
  watermancerLiveResult: import("./watermancerPlan").WatermancerSolverResult;
  watermancerStatusLabel: "Matched" | "Partial match" | "Ready to match";
};

export function WatermancerMatchCard({ activeWatermancerSaltTargets, additionWaters, handleDismissWatermancerBestMatch, handleFindBestWatermancerMatch, handleUseWatermancerBestMatch, L, mineralWaters, rows, setWatermancerBestMatchMessage, setWatermancerIonSourcePreferences, showWatermancer, watermancerActionRunning, watermancerBestMatchMessage, watermancerBestMatchPreview, watermancerBestMatchRunning, watermancerCurrentStatus, watermancerIonSourcePreferences, watermancerLiveResult, watermancerStatusLabel }: WatermancerMatchCardProps): ReactNode {
  return (
    <>{showWatermancer && watermancerLiveResult && (
            <div className="precision-match-card app-card app-panel-surface order-4 scroll-mt-4 outline-none overflow-hidden rounded-2xl border bg-slate-800/70 backdrop-blur" data-testid="watermancer-auto-match" data-jump="Auto-match" data-watermancer-stage="match" tabIndex={-1}>
             <SharedSectionHeader
                icon={<Sparkles className="h-4 w-4 text-cyan-300" />}
                 after={(
                   <span className="precision-match-card__badge">
                     <Sparkles className="h-3 w-3" aria-hidden="true" />
                     Advanced engine
                   </span>
                 )}
                 title="Precision Auto-match"
             />
              <div className="app-card-body">
                <div className="flex flex-wrap items-start justify-between gap-3">
                 <div>
                     <p className="text-xs font-semibold text-cyan-100">A refined mineral match, tuned across your selected waters and salts.</p>
                    <p className="mt-1 max-w-2xl text-[10px] leading-relaxed text-slate-400">
                          Run the precision match, then open the details only when you want to tune the result.
                   </p>
                 </div>
                   <div className="flex shrink-0 flex-col items-stretch gap-2">
                     <div className="flex items-center justify-end gap-2">
                        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                           watermancerCurrentStatus === 'matched'
                            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                             : watermancerCurrentStatus === 'partial'
                              ? 'border-amber-400/30 bg-amber-500/10 text-amber-300'
                              : 'border-rose-400/30 bg-rose-500/10 text-rose-300'
                        }`}>
                           {watermancerStatusLabel}
                       </span>
                     </div>
                   </div>
               </div>
                  <details className="mt-3 rounded-xl border border-indigo-400/25 bg-indigo-950/15">
                  <summary className="cursor-pointer list-none px-3 py-2.5 text-xs font-semibold text-indigo-100">
                    Guide the match
                    <span className="ml-2 text-[10px] font-normal text-slate-400">
                      Tell Watermancer where each ion should come from.
                    </span>
                  </summary>
                  <div className="border-t border-indigo-400/15 px-3 py-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {ACTIVE_ION_IDS.map(id => {
                        const preference = watermancerIonSourcePreferences[id] ?? 'dont-care';
                        return (
                          <div
                            key={id}
                            className="rounded-lg border border-slate-700/60 bg-slate-950/25 px-2.5 py-2"
                            style={{ ...ionVisualStyle(id), boxShadow: 'inset 3px 0 0 var(--ion-border)' }}
                          >
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-200">
                                Where should <span className="text-[color:var(--ion-fg)]" title={ION_MAP[id].name}>{ION_MAP[id].formula}</span> come from?
                              </span>
                              <span className="sr-only">{ION_MAP[id].name}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                              {WATERMANCER_ION_SOURCE_OPTIONS.map(option => {
                                const selected = preference === option.value;
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => {
                                      setWatermancerIonSourcePreferences(current => ({
                                        ...current,
                                        [id]: option.value,
                                      }));
                                      setWatermancerBestMatchMessage(null);
                                    }}
                                    className={`min-h-9 rounded-md border px-1.5 py-1.5 text-[11px] font-medium leading-tight transition sm:min-h-0 sm:text-[10px] ${
                                      selected
                                        ? 'border-cyan-300/70 bg-cyan-400/15 text-cyan-100 shadow-[0_0_10px_rgba(34,211,238,0.16)]'
                                        : 'border-slate-700/70 bg-slate-900/40 text-slate-500 hover:border-cyan-400/40 hover:text-cyan-200'
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                      Water only avoids salt contribution where possible. Salt only keeps the selected water out of that ion’s target. Coupled ions may still be reported as gaps or overshoots.
                    </p>
                   </div>
                 </details>
                    <div className="mt-3 rounded-xl border border-cyan-400/30 bg-cyan-950/15 p-3 shadow-[0_0_24px_rgba(34,211,238,0.06)] sm:p-4">
                    <div>
                   <button
                     type="button"
                      onClick={handleFindBestWatermancerMatch}
                      disabled={watermancerActionRunning}
                      aria-busy={watermancerBestMatchRunning}
                      className="watermancer-best-match-button group relative isolate flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border px-4 py-2.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-wait disabled:opacity-70"
                      title="Search your selected waters and salts for the best safe match."
                   >
                      <img
                        src={pepeImage}
                        alt=""
                        aria-hidden="true"
                        className="h-8 w-8 object-contain"
                      />
                      {watermancerBestMatchRunning ? (
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/90 border-r-transparent"
                        />
                      ) : (
                        <span aria-hidden="true" className="text-base leading-none">👉</span>
                      )}
                     <span aria-live="polite">
                        {watermancerBestMatchRunning ? 'Searching all match settings…' : 'Find the best match'}
                     </span>
                    </button>
                   </div>
                </div>
                {watermancerBestMatchPreview && (
                  <div className="mt-3 rounded-xl border border-violet-400/30 bg-violet-500/[0.08] p-4 text-violet-100">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
                          Review your recommended match
                        </div>
                        <p className="mt-1 text-xs font-semibold text-violet-50">
                          This match prioritizes useful mineral coverage while keeping bicarbonate within its limit.
                        </p>
                      </div>
                      <span className="rounded-full border border-violet-300/25 bg-violet-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-violet-200">
                         {watermancerBestMatchPreview.status === 'matched' ? 'Matched' : 'Partial match'}
                      </span>
                    </div>
                     <p className="mt-2 max-w-3xl text-[11px] leading-relaxed text-violet-100/80">
                       {watermancerBestMatchPreview.explanation}
                     </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Recommended water</div>
                        <div className="mt-1 text-sm font-semibold tabular-nums">
                          {[...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters]
                            .reduce((total, water) => total + num(water.volumeMl), 0)
                            .toFixed(0)} mL
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Salt doses</div>
                        <div className="mt-1 text-sm font-semibold">
                          {Object.values(watermancerBestMatchPreview.route.saltTargets).filter(target => target > 0.000001).length} selected
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-violet-200/60">Final deviation</div>
                        <div className="mt-1 text-sm font-semibold tabular-nums">
                          {watermancerBestMatchPreview.totalDeviation.toFixed(2)} ppm
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 lg:grid-cols-2">
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Recommended waters</div>
                        <div className="mt-2 space-y-1.5">
                          {[...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters].length > 0 ? (
                            [...watermancerBestMatchPreview.route.baseWaters, ...watermancerBestMatchPreview.route.additionWaters].map(water => (
                              <div key={water.id} className="flex items-center justify-between gap-3 text-[11px]">
                                <span className="min-w-0 truncate text-slate-200">
                                  {water.name || 'Unnamed water'}
                                  {watermancerBestMatchPreview.route.additionWaters.some(entry => entry.id === water.id) && (
                                    <span className="ml-1 text-[9px] uppercase tracking-wider text-cyan-300/70">added</span>
                                  )}
                                </span>
                                <span className="shrink-0 font-semibold tabular-nums text-violet-100">{num(water.volumeMl).toFixed(0)} mL</span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[11px] text-slate-500">No mineral water selected.</div>
                          )}
                        </div>
                      </div>
                      <div className="rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Recommended salts</div>
                        <div className="mt-2 space-y-1.5">
                          {SALTS.some(salt => (watermancerBestMatchPreview.route.saltTargets[salt.id] ?? 0) > 0.000001) ? (
                            SALTS.map((salt, index) => {
                              const targetPpm = watermancerBestMatchPreview.route.saltTargets[salt.id] ?? 0;
                              if (targetPpm <= 0.000001) return null;
                              const form = salt.hydrationForms[rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
                              const massMg = form && L > 0
                                ? computeSaltMg(targetPpm, L, form.molarMass, salt.anhydrousMass)
                                : 0;
                              return (
                                <div key={salt.id} className="flex items-center justify-between gap-3 rounded-md px-1.5 py-1" style={saltVisualStyle(salt)}>
                                  <span className="min-w-0">
                                    <span className="block truncate text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>{salt.name}</span>
                                    <span className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] text-slate-500">
                                      <span>{form?.label ?? ''} ·</span>
                                      <SaltIonBadges salt={salt} />
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-semibold tabular-nums text-[color:var(--salt-primary)]" style={{ '--salt-primary': getSaltColorTokens(salt).primary } as CSSProperties}>
                                    <MilligramTooltip amountMg={massMg}>
                                      {formatWatermancerSaltDoseMg(massMg)} mg
                                    </MilligramTooltip>
                                  </span>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-[11px] text-slate-500">No salt dose needed.</div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 rounded-lg border border-violet-300/15 bg-slate-950/20 px-3 py-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-violet-200/60">Final ions versus target</div>
                      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                        {watermancerBestMatchPreview.route.deviations
                          .filter(deviation => deviation.target > 0 || deviation.actual > 0.05)
                          .map(deviation => (
                            <div key={deviation.id} className="flex items-center justify-between gap-2 text-[10px]" style={ionVisualStyle(deviation.id)}>
                              <span className="truncate font-semibold text-[color:var(--ion-fg)]" title={ION_MAP[deviation.id].name}>{ION_MAP[deviation.id].formula}</span>
                              <span className={`shrink-0 tabular-nums ${
                                Math.abs(deviation.delta) <= 0.05 ? 'text-emerald-300' : deviation.delta > 0 ? 'text-amber-300' : 'text-rose-300'
                              }`}>
                                {deviation.actual.toFixed(1)} / {deviation.target.toFixed(1)}
                              </span>
                            </div>
                          ))}
                      </div>
                      <div className="mt-3 grid gap-3 border-t border-violet-300/10 pt-3 sm:grid-cols-2">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-200/70">Remaining gaps</div>
                          <div className="mt-1 space-y-1">
                            {watermancerBestMatchPreview.route.deviations.filter(deviation => deviation.delta < -0.05).length > 0 ? (
                              watermancerBestMatchPreview.route.deviations.filter(deviation => deviation.delta < -0.05).map(deviation => (
                                <div key={deviation.id} className="text-[10px] text-rose-200">
                                  <IonName ionId={deviation.id} className="font-semibold" />: {Math.abs(deviation.delta).toFixed(1)} ppm below
                                </div>
                              ))
                            ) : (
                              <div className="text-[10px] text-slate-500">No meaningful gaps.</div>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-200/70">Overshoots</div>
                          <div className="mt-1 space-y-1">
                            {watermancerBestMatchPreview.route.overshoots.length > 0 ? (
                              watermancerBestMatchPreview.route.overshoots.map(overshoot => (
                                <div key={overshoot.id} className="text-[10px] text-amber-200">
                                  <IonName ionId={overshoot.id} className="font-semibold" />: {overshoot.amount.toFixed(1)} ppm over
                                </div>
                              ))
                            ) : (
                              <div className="text-[10px] text-slate-500">No meaningful overshoots.</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleDismissWatermancerBestMatch}
                        className="rounded-lg border border-violet-300/25 px-3 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-300/10"
                      >
                        Keep current plan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseWatermancerBestMatch()}
                        className="rounded-lg border border-violet-200/50 bg-violet-300/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-300/30"
                      >
                        Use this match
                      </button>
                    </div>
                  </div>
                )}
                {watermancerBestMatchMessage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-3 rounded-lg border px-3 py-2 text-[10px] ${
                      watermancerBestMatchMessage.includes('found and applied automatically.')
                        ? 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-100'
                        : 'border-amber-400/25 bg-amber-500/[0.08] text-amber-100'
                    }`}
                  >
                    {watermancerBestMatchMessage}
                  </div>
                )}
               <div className="mt-3 grid gap-2 sm:grid-cols-3">
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Active plan</div>
                   <div className="mt-1 text-xs font-semibold text-slate-200">Primary match</div>
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Water volume</div>
                   <div className="mt-1 text-xs font-semibold tabular-nums text-slate-200">
                     {formatBatchAmount([...mineralWaters, ...additionWaters].reduce((total, water) => total + num(water.volumeMl), 0))} mL
                   </div>
                 </div>
                 <div className="rounded-lg border border-slate-700/60 bg-slate-900/35 px-3 py-2">
                   <div className="text-[10px] uppercase tracking-wider text-slate-500">Active salts</div>
                   <div className="mt-1 text-xs font-semibold text-slate-200">
                     {Object.values(activeWatermancerSaltTargets).filter(target => target > 0.000001).length} selected
                   </div>
                 </div>
                </div>
              </div>
            </div>
          )}</>
  );
}
