// Part of the calculator screen, moved out of App.tsx unchanged.
import { useEffect, useRef, useState, type ReactNode, type Dispatch, type SetStateAction, type RefObject } from 'react';
import { Plus, Minus, Lock, LockOpen } from 'lucide-react';
import { SaltShakerIcon } from './SaltShakerIcon';
import { SALTS, CORE_SALT_IDS, computeSaltMg } from '@/waterData';
import { SectionHeader as SharedSectionHeader } from './components/SectionHeader';
import { StableNumberInput } from './components/StableNumberInput';
import MilligramTooltip, { MilligramTooltipText, formatMilligramsAsGrams } from './MilligramTooltip';
import { watermancerSilicaDoseMg } from './watermancerSilica';
import { formatBatchAmount, SaltIonBadges } from './calculatorShared';
import { HoldStepperButton } from './calculatorControls';
import { ShowAllSaltsButton } from './ShowAllSaltsButton';

import { saltColor } from './ChemColor';
export type WatermancerSaltTableProps = {
  activeWatermancerSaltTargets: Record<string, number>;
  adjustWatermancerDose: (saltId: string, currentMg: number, deltaMg: number) => void;
  batchMl: number;
  changeWatermancerSilicaDrops: (delta: number) => void;
  enterWatermancerManualMode: () => void;
  handleWatermancerSilicaTargetToggle: (enabled: boolean) => void;
  L: number;
  resetWatermancerSaltTable: () => void;
  rows: import("./calculatorShared").SaltRow[];
  setRows: Dispatch<SetStateAction<import("./calculatorShared").SaltRow[]>>;
  setShowWatermancerAllSalts: Dispatch<SetStateAction<boolean>>;
  setWatermancerDoseInputDrafts: Dispatch<SetStateAction<Record<string, string>>>;
  setWatermancerDoseOverridesMg: Dispatch<SetStateAction<Record<string, number>>>;
  setWatermancerUsedSaltIds: Dispatch<SetStateAction<string[]>>;
  showWatermancer: boolean;
  showWatermancerAllSalts: boolean;
  spotlightWatermancerIons: (ionIds: import("./waterData").IonId[]) => void;
  watermancerDoseInputDrafts: Record<string, string>;
  watermancerDoseInputRefs: RefObject<Record<string, HTMLInputElement | null>>;
  watermancerDoseOverridesMg: Record<string, number>;
  watermancerLockedDoseSaltIds: string[];
  toggleWatermancerDoseLock: (saltId: string) => void;
  watermancerSaltRows: { salt: import("./waterData").SaltInfo; index: number; option: { salt: import("./waterData").SaltInfo; form: import("./waterData").HydrationForm; targetPpm: number; mg: number; }; }[];
  watermancerSilicaConcentrationPpm: number;
  watermancerSilicaDrops: number;
  watermancerSilicaTargetEnabled: boolean;
  watermancerUsedSaltIds: string[];
};

export function WatermancerSaltTable({ activeWatermancerSaltTargets, adjustWatermancerDose, batchMl, changeWatermancerSilicaDrops, enterWatermancerManualMode, handleWatermancerSilicaTargetToggle, L, resetWatermancerSaltTable, rows, setRows, setShowWatermancerAllSalts, setWatermancerDoseInputDrafts, setWatermancerDoseOverridesMg, setWatermancerUsedSaltIds, showWatermancer, showWatermancerAllSalts, spotlightWatermancerIons, watermancerDoseInputDrafts, watermancerDoseInputRefs, watermancerDoseOverridesMg, watermancerLockedDoseSaltIds, toggleWatermancerDoseLock, watermancerSaltRows, watermancerSilicaConcentrationPpm, watermancerSilicaDrops, watermancerSilicaTargetEnabled, watermancerUsedSaltIds }: WatermancerSaltTableProps): ReactNode {
  // Unused salts fold under “+ N more” so the list stays short (owner’s pick, 2026-12-25).
  // Picking a recipe, a match or a reset folds them again; toggling a salt here leaves the list as it is.
  const [foldUnused, setFoldUnused] = useState(() => watermancerUsedSaltIds.length > 0);
  const localUseToggleRef = useRef(false);
  // Salts turned off here stay in view until the list folds again, so nothing jumps under the pointer.
  const [stayOpenSaltIds, setStayOpenSaltIds] = useState<string[]>([]);
  const turnOffHere = (saltId: string) => {
    localUseToggleRef.current = true;
    setStayOpenSaltIds(current => (current.includes(saltId) ? current : [...current, saltId]));
  };
  const usedSaltKey = watermancerUsedSaltIds.join('|');
  useEffect(() => {
    if (localUseToggleRef.current) {
      localUseToggleRef.current = false;
      return;
    }
    setFoldUnused(usedSaltKey.length > 0);
    setStayOpenSaltIds([]);
  }, [usedSaltKey]);
  // The eight core salts always show; others show once in use or with Show all salts on (owner, 2026-12-27).
  const saltShown = (saltId: string) => showWatermancerAllSalts || CORE_SALT_IDS.has(saltId) || watermancerUsedSaltIds.includes(saltId);
  const listedSaltRows = watermancerSaltRows.filter(({ salt }) => saltShown(salt.id));
  const hiddenSaltCount = watermancerSaltRows.length - listedSaltRows.length;
  const usedSaltCount = listedSaltRows.filter(({ salt }) => watermancerUsedSaltIds.includes(salt.id)).length;
  const silicaInUse = watermancerSilicaTargetEnabled || watermancerSilicaDrops > 0;
  const unusedCount = listedSaltRows.length - usedSaltCount + (silicaInUse ? 0 : 1);
  const canFold = usedSaltCount > 0 && unusedCount > 0;
  const foldedAwayCount = unusedCount - listedSaltRows
    .filter(({ salt }) => !watermancerUsedSaltIds.includes(salt.id) && stayOpenSaltIds.includes(salt.id)).length;
  const folding = foldUnused && canFold;
  return (
    <>{showWatermancer && batchMl > 0 && (
           <div className="app-card app-panel-surface order-3 scroll-mt-4 outline-none bg-slate-800/70 backdrop-blur rounded-2xl shadow-xl border border-indigo-400/25 overflow-hidden" data-testid="watermancer-salts" data-jump="Choose salts" data-watermancer-stage="salts" tabIndex={-1}>
            <SharedSectionHeader
              icon={<SaltShakerIcon className="h-5 w-5" />}
             title="3. Choose salts"
            />
             <div className="app-card-body space-y-4">

                <div className="watermancer-salt-table mt-2 overflow-hidden rounded-xl border border-slate-700/60">
                   <div className="watermancer-salt-table__header hidden bg-slate-950/50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                     <span className="text-left">Salt</span>
                      <span>Form / strength</span>
                      <div className="flex items-center justify-center gap-1.5">
                        <span>Dose</span>
                        <button
                          type="button"
                          onClick={resetWatermancerSaltTable}
                          className="rounded border border-slate-600/70 bg-slate-900/60 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-slate-400 transition hover:border-indigo-300/50 hover:bg-indigo-500/15 hover:text-indigo-200"
                          aria-label="Reset salt doses"
                          title="Reset adjusted salt doses and return all salts to zero"
                        >
                          Reset
                        </button>
                      </div>
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Use</span>
                      <button
                        type="button"
                         onClick={() => {
                          localUseToggleRef.current = true;
                          enterWatermancerManualMode();
                            const enabledSalts = SALTS.filter(
                              salt => showWatermancerAllSalts || CORE_SALT_IDS.has(salt.id),
                            );
                            setWatermancerUsedSaltIds(enabledSalts.map(salt => salt.id));
                        }}
                        className="rounded border border-indigo-300/25 bg-indigo-500/10 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-indigo-200 transition hover:border-indigo-200/50 hover:bg-indigo-500/20 hover:text-indigo-100"
                        aria-label="Use all salts"
                        title="Enable all salts"
                      >
                        All
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-700/50">
                     {watermancerSaltRows.map(({ salt, index, option }) => {
                      if (!saltShown(salt.id)) return null;
                      const used = watermancerUsedSaltIds.includes(salt.id);
                      if (folding && !used && !stayOpenSaltIds.includes(salt.id)) return null;
                       const doseIsAdjusted = Object.prototype.hasOwnProperty.call(watermancerDoseOverridesMg, salt.id);
                       const doseIsLocked = doseIsAdjusted && watermancerLockedDoseSaltIds.includes(salt.id);
                        const activePpm = used ? Math.max(0, Number(activeWatermancerSaltTargets[salt.id] ?? 0)) : 0;
                       const activeMg = activePpm > 0
                         ? computeSaltMg(activePpm, L, option.form.molarMass, salt.anhydrousMass)
                        : 0;
                       const doseInputValue = Object.prototype.hasOwnProperty.call(watermancerDoseInputDrafts, salt.id)
                         ? watermancerDoseInputDrafts[salt.id]
                          : (used ? formatBatchAmount(activeMg) : '0');
                       const updateDoseInput = (
                         value: string,
                         selectionStart: number | null,
                         selectionEnd: number | null,
                       ) => {
                         setWatermancerDoseInputDrafts(current => ({ ...current, [salt.id]: value }));
                         enterWatermancerManualMode();
                         const parsed = Number(value);
                          const previous = Number(doseInputValue);
                           if (Number.isFinite(parsed) && Number.isFinite(previous) && parsed !== previous) {
                            spotlightWatermancerIons(
                              salt.ions.map(contribution => contribution.ionId),
                            );
                          }
                         setWatermancerDoseOverridesMg(current => ({
                           ...current,
                           [salt.id]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                         }));
                         // Typing a dose into an unused salt turns it on, like +.
                         if (!used && Number.isFinite(parsed) && parsed > 0) {
                           localUseToggleRef.current = true;
                           setWatermancerUsedSaltIds(current => (current.includes(salt.id) ? current : [...current, salt.id]));
                         }
                         if (selectionStart !== null && selectionEnd !== null) {
                           window.requestAnimationFrame(() => {
                             const input = watermancerDoseInputRefs.current[salt.id];
                             if (!input || input.value !== value) return;
                             input.setSelectionRange(selectionStart, selectionEnd);
                           });
                         }
                       };
                      return (
                             <div
                               key={salt.id}
                                className={`watermancer-salt-table__row bg-slate-900/25 ${
                                  used ? 'watermancer-salt-table__row--used' : ''
                                } ${
                                 showWatermancerAllSalts && !CORE_SALT_IDS.has(salt.id) ? 'salt-row-reveal' : ''
                               }`}
                             >
                            <div className="watermancer-salt-table__salt flex items-center gap-2 text-left sm:justify-start">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full transition ${
                                  used
                                    ? 'bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]'
                                    : 'bg-slate-700'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                              <div
                                 className="watermancer-salt-table__salt-name text-xs font-semibold" style={{ color: saltColor(salt.id) }}
                              >
                                {salt.name}
                              </div>
                              <SaltIonBadges salt={salt} className="mt-0.5 text-[10px]" />
                              </div>
                          </div>
                           <label className="watermancer-salt-table__hydration flex items-center gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 min-[896px]:hidden">Hydration form</span>
                            <select
                              value={rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0}
                              onChange={event => {
                                enterWatermancerManualMode();
                                const formIdx = Number(event.target.value);
                                setRows(current => current.map((row, rowIndex) => (
                                  rowIndex === index ? { ...row, formIdx } : row
                                )));
                              }}
                               className="min-w-0 flex-1 cursor-pointer rounded-lg border border-cyan-300/20 bg-slate-950/70 px-2 py-1.5 text-[11px] font-medium text-slate-200 outline-none transition hover:border-cyan-300/45 focus:border-cyan-300/70 focus:ring-2 focus:ring-cyan-400/20"
                              aria-label={`${salt.name} hydration form`}
                            >
                              {salt.hydrationForms.map((form, formIdx) => (
                                <option key={`${salt.id}-${formIdx}`} value={formIdx}>{form.label}</option>
                              ))}
                            </select>
                          </label>
                            <div className="watermancer-salt-table__dose">
                             <span className="watermancer-salt-table__dose-label text-[10px] font-semibold uppercase tracking-wider text-slate-500 min-[896px]:hidden">Dose</span>
                             <div className="watermancer-salt-table__dose-controls">
                            <HoldStepperButton
                              onStep={() => {
                                // Stepping down to 0 turns the salt off; keep the list as it is.
                                if (used && activeMg - 1 <= 0) turnOffHere(salt.id);
                                adjustWatermancerDose(salt.id, activeMg, -1);
                              }}
                              disabled={!used || activeMg <= 0}
                              label={`Decrease ${salt.name} dose by 1 mg`}
                               className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/60 text-slate-300 transition hover:border-cyan-300/50 hover:bg-cyan-500/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </HoldStepperButton>
                            <div className="watermancer-salt-table__dose-value">
                              <StableNumberInput
                                ref={input => { watermancerDoseInputRefs.current[salt.id] = input; }}
                                inputMode="decimal"
                                min="0"
                                step="0.1"
                                value={doseInputValue}
                                onFocus={() => setWatermancerDoseInputDrafts(current => ({
                                  ...current,
                                  [salt.id]: doseInputValue,
                                }))}
                                onBlur={() => {
                                  setWatermancerDoseInputDrafts(current => {
                                    const next = { ...current };
                                    delete next[salt.id];
                                    return next;
                                  });
                                  // Leaving a typed dose at 0 turns the salt back to Not used.
                                  const typedMg = Number(doseInputValue);
                                  if (used && doseIsAdjusted && !(Number.isFinite(typedMg) && typedMg > 0)) {
                                    turnOffHere(salt.id);
                                    adjustWatermancerDose(salt.id, 0, 0);
                                  }
                                }}
                                onChange={event => updateDoseInput(
                                  event.target.value,
                                  event.target.selectionStart,
                                  event.target.selectionEnd,
                                )}
                                onKeyDown={event => {
                                  if (event.key === '-' || event.key === '+' || event.key === 'e' || event.key === 'E') {
                                    event.preventDefault();
                                  }
                                }}
                                placeholder="0"
                                title={doseInputValue.trim() ? formatMilligramsAsGrams(Number(doseInputValue)) : undefined}
                                className="min-w-0 w-16 rounded-lg border border-cyan-400/30 bg-slate-950/70 px-1.5 py-1.5 text-center text-xs font-semibold tabular-nums text-cyan-100 outline-none transition focus:border-cyan-300/80 focus:ring-2 focus:ring-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label={`${salt.name} dose in milligrams`}
                              />
                              {used && doseIsAdjusted ? (
                                <button
                                  type="button"
                                  onClick={() => toggleWatermancerDoseLock(salt.id)}
                                  aria-pressed={doseIsLocked}
                                  aria-label={doseIsLocked ? `${salt.name} dose locked; unlock it` : `${salt.name} dose adjusted; lock it`}
                                  title={doseIsLocked
                                    ? 'Locked: Find the best match keeps this dose. Tap to unlock.'
                                    : 'Tap to lock this dose so Find the best match keeps it.'}
                                  data-testid={`watermancer-dose-lock-${salt.id}`}
                                  className={`watermancer-salt-table__dose-status watermancer-salt-table__dose-lock rounded border px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wider transition ${doseIsLocked
                                    ? 'border-amber-300/70 bg-amber-400/15 text-amber-200'
                                    : 'border-amber-300/30 text-amber-300 hover:border-amber-300/60 hover:bg-amber-400/10'}`}
                                >
                                  {doseIsLocked
                                    ? <Lock className="mr-0.5 inline h-2.5 w-2.5 align-[-1px]" aria-hidden="true" />
                                    : <LockOpen className="mr-0.5 inline h-2.5 w-2.5 align-[-1px]" aria-hidden="true" />}
                                  {doseIsLocked ? 'Locked' : 'Adjusted'}
                                </button>
                              ) : (
                                <span className="watermancer-salt-table__dose-status text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                                  {used ? 'Suggested' : ''}
                                </span>
                              )}
                            </div>
                              <span
                                className="watermancer-salt-table__dose-unit text-[10px] font-semibold uppercase tracking-wider text-slate-500"
                                title={doseInputValue.trim() ? formatMilligramsAsGrams(Number(doseInputValue)) : undefined}
                              >
                                mg
                              </span>
                            <HoldStepperButton
                              onStep={() => {
                                // + on an unused salt turns it on (owner, 2026-12-27); keep the list as it is.
                                if (!used) localUseToggleRef.current = true;
                                adjustWatermancerDose(salt.id, activeMg, 1);
                              }}
                              disabled={false}
                              label={`Increase ${salt.name} dose by 1 mg`}
                               className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-500/10 text-cyan-200 transition hover:border-cyan-200/60 hover:bg-cyan-500/20 active:scale-90"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </HoldStepperButton>
                             </div>
                          </div>
                           <div className="watermancer-salt-table__use">
                           <button
                            type="button"
                            onClick={() => {
                              if (used) turnOffHere(salt.id); else localUseToggleRef.current = true;
                              enterWatermancerManualMode();
                              setWatermancerUsedSaltIds(current => used
                                ? current.filter(id => id !== salt.id)
                                : [...current, salt.id]);
                            }}
                            aria-pressed={used}
                             className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow-sm transition active:scale-95 ${
                              used
                                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                                : 'border-slate-700 bg-slate-950/40 text-slate-500 hover:border-indigo-300/50 hover:bg-indigo-500/10 hover:text-indigo-200'
                            }`}
                          >
                             {used ? 'Use' : 'Not used'}
                          </button>
                           </div>
                        </div>
                      );
                    })}
                  {(!folding || silicaInUse) && (
                  <div
                    className={`watermancer-salt-table__row watermancer-salt-table__row--silica bg-slate-900/25 ${
                      watermancerSilicaDrops > 0 ? 'watermancer-salt-table__row--silica-active' : ''
                    }`}
                    role="group"
                    aria-label="Silica supplement dose"
                    data-testid="watermancer-silica-row"
                  >
                    <div className="watermancer-salt-table__salt flex items-center gap-2 text-left sm:justify-start">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full transition ${
                          watermancerSilicaDrops > 0
                            ? 'bg-violet-300 shadow-[0_0_10px_rgba(196,181,253,0.55)]'
                            : 'bg-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="watermancer-salt-table__salt-name text-xs font-semibold text-slate-100">
                          Eidon Ionic Minerals Silica
                        </div>
                        <div className="watermancer-salt-table__salt-formula mt-0.5 text-[10px]">SiO₂ </div>
                      </div>
                    </div>
                    <div className="watermancer-salt-table__hydration watermancer-salt-table__silica-strength flex items-center gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 min-[896px]:hidden">
                        Form / strength
                      </span>
                      <span className="text-[11px] font-medium text-slate-300">
                        <MilligramTooltipText text="Liquid · 12.5 mg SiO₂/drop" />
                      </span>
                    </div>
                    <div className="watermancer-salt-table__dose">
                      <span className="watermancer-salt-table__dose-label text-[10px] font-semibold uppercase tracking-wider text-slate-500 min-[896px]:hidden">
                        Dose
                      </span>
                      <div className="watermancer-salt-table__dose-controls">
                        <button
                          type="button"
                          onClick={() => changeWatermancerSilicaDrops(-1)}
                          disabled={watermancerSilicaDrops <= 0}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/60 text-slate-300 transition hover:border-violet-300/50 hover:bg-violet-500/10 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
                          aria-label="Decrease silica dose by one drop"
                          data-testid="watermancer-silica-decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <div className="watermancer-salt-table__dose-value" aria-live="polite" data-testid="watermancer-silica-dose">
                          <span className="whitespace-nowrap text-[11px] font-semibold tabular-nums text-violet-100">
                            {watermancerSilicaDrops} {watermancerSilicaDrops === 1 ? 'drop' : 'drops'} ·{' '}
                            <MilligramTooltip amountMg={watermancerSilicaDoseMg(watermancerSilicaDrops)}>
                              {watermancerSilicaDoseMg(watermancerSilicaDrops).toFixed(1)} mg
                            </MilligramTooltip>
                          </span>
                          <span className="text-[9px] font-semibold tabular-nums text-violet-200/70">
                            {watermancerSilicaConcentrationPpm.toFixed(2)} mg/L
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => changeWatermancerSilicaDrops(1)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-violet-400/35 bg-violet-500/10 text-violet-200 transition hover:border-violet-200/60 hover:bg-violet-500/20 active:scale-90"
                          aria-label="Increase silica dose by one drop"
                          data-testid="watermancer-silica-increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="watermancer-salt-table__use">
                      <button
                        type="button"
                        onClick={() => handleWatermancerSilicaTargetToggle(!watermancerSilicaTargetEnabled)}
                        aria-pressed={watermancerSilicaTargetEnabled}
                        aria-label={watermancerSilicaTargetEnabled ? 'Mark silica target not used' : 'Use silica target'}
                        data-testid="watermancer-silica-target-toggle"
                        className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow-sm transition active:scale-95 ${
                          watermancerSilicaTargetEnabled
                            ? 'border-violet-300/50 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25'
                            : 'border-slate-700 bg-slate-950/40 text-slate-500 hover:border-violet-300/50 hover:bg-violet-500/10 hover:text-violet-200'
                        }`}
                      >
                        {watermancerSilicaTargetEnabled ? 'Use' : 'Not used'}
                      </button>
                    </div>
                  </div>
                  )}
                  {(canFold || hiddenSaltCount > 0 || showWatermancerAllSalts) && (
                  <div className="flex divide-x divide-slate-700/50 border-t border-slate-700/50 bg-slate-950/30">
                  {canFold && (
                    <button
                      type="button"
                      onClick={() => setFoldUnused(current => !current)}
                      aria-expanded={!folding}
                      data-testid="watermancer-salts-fold-toggle"
                      className="flex w-full items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-200"
                    >
                      {folding ? <Plus className="h-3.5 w-3.5" aria-hidden="true" /> : <Minus className="h-3.5 w-3.5" aria-hidden="true" />}
                      {folding && foldedAwayCount > 0 ? `${foldedAwayCount} more` : 'Hide unused'}
                    </button>
                  )}
                  <ShowAllSaltsButton
                    showAll={showWatermancerAllSalts}
                    hiddenCount={hiddenSaltCount}
                    onToggle={() => {
                      // Showing every salt also unfolds the unused ones, so the new rows are in view.
                      if (!showWatermancerAllSalts) setFoldUnused(false);
                      setShowWatermancerAllSalts(value => !value);
                    }}
                  />
                  </div>
                  )}
                  </div>
                   <p className="border-t border-slate-700/50 px-3 py-2 text-[10px] leading-relaxed text-slate-500">
                    Edited doses stay put; the others adjust.
                 </p>
                </div>
            </div>
          </div>
        )}</>
  );
}
