import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ListChecks, Pin, PinOff } from 'lucide-react';
import { ACTIVE_ION_IDS, ION_MAP, type IonId } from './waterData';
import { WatermancerMetricSummary, type WatermancerMetricSource } from './WatermancerMetricSummary';
import { WatermancerIonRelationshipDisplay } from './WatermancerIonRelationshipDisplay';
import { WatermancerCustomIonRatio } from './WatermancerCustomIonRatio.tsx';
import type { WatermancerMetricValues } from './watermancerMetricValues';
import type { CustomIonRatioPair, CustomIonRatioSide } from './watermancerCustomIonRatio';
import { WatermancerBicarbonateEquivalent } from './WatermancerBicarbonateEquivalent';
import { TasteCupMini } from './TasteCup';
import { formatLiveIonPpm as formatPpm } from './compactDockReadings';

type RatioSummary = {
  id: 'gh-kh' | 'mg-ca' | 'cl-so4';
  label: string;
  value: string;
  detail?: string;
};

/** How much of an ion's target the mix covers, 0–100; an ion with no target is full once present. */
export function ionTargetCoverage(actual: number, target: number): number {
  if (target > 0) return Math.min(Math.max(actual / target, 0), 1) * 100;
  return actual > 0.05 ? 100 : 0;
}

export function WatermancerCompactReadings({
  actualIons,
  targetIons,
  targetMetrics,
  finalMetrics,
  metricSource,
  onMetricSourceChange,
  targetLabel,
  previewRatios,
  followEnabled,
  onToggleFollow,
  ratios,
  monovalentRatio,
  ionRelationshipView,
  onIonRelationshipViewChange,
  pairwiseIonRatios,
  customIonRatioPair,
  customIonRatioValues,
  onCycleCustomIonRatioSide,
  onSwapRatio,
  expanded,
  onToggleExpanded,
  onOpenRecipeSteps,
  tourTargetId,
  hasTarget = true,
}: {
  actualIons: Partial<Record<IonId, number>>;
  targetIons: Partial<Record<IonId, number>>;
  targetMetrics: WatermancerMetricValues;
  finalMetrics: WatermancerMetricValues;
  metricSource: WatermancerMetricSource;
  onMetricSourceChange: (source: WatermancerMetricSource) => void;
  targetLabel: string;
  previewRatios: boolean;
  followEnabled: boolean;
  onToggleFollow: () => void;
  ratios: RatioSummary[];
  monovalentRatio: { value: string; total: number; severity: 'normal' | 'warning' | 'high' };
  ionRelationshipView: 'combined' | 'pairwise';
  onIonRelationshipViewChange: (view: 'combined' | 'pairwise') => void;
  pairwiseIonRatios: { potassium: number; magnesium: number; sodium: number; calcium: number };
  customIonRatioPair: CustomIonRatioPair;
  customIonRatioValues: Partial<Record<IonId, number>>;
  onCycleCustomIonRatioSide: (side: CustomIonRatioSide) => void;
  onSwapRatio: (key: RatioSummary['id']) => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  /** Opens the recipe steps; shown in the pinned dock on phones. */
  onOpenRecipeSteps?: () => void;
  /** Lets a guided tour spotlight the readings. */
  tourTargetId?: string;
  /** No target picked: plain readings, with no target numbers, fill bars or over-target colour. */
  hasTarget?: boolean;
}) {
  const [changedIonIds, setChangedIonIds] = useState<IonId[]>([]);
  const [changedRatioIds, setChangedRatioIds] = useState<RatioSummary['id'][]>([]);
  // Phones and short screens keep the wrapped dock short: ratios fold behind a chip until tapped.
  const [phoneRatiosOpen, setPhoneRatiosOpen] = useState(false);
  const previousReadingsRef = useRef({ actualIons, targetIons, ratios });
  const changeTimerRef = useRef<number | null>(null);
  const dockRef = useRef<HTMLElement | null>(null);
  const visibleIonIds = ACTIVE_ION_IDS.filter(id => (
    id !== 'citrates' || (actualIons[id] ?? 0) > 0 || (targetIons[id] ?? 0) > 0
  ));

  useEffect(() => {
    const previous = previousReadingsRef.current;
    const changed = visibleIonIds.filter(id => (
      Math.abs((actualIons[id] ?? 0) - (previous.actualIons[id] ?? 0)) > 0.00005
      || Math.abs((targetIons[id] ?? 0) - (previous.targetIons[id] ?? 0)) > 0.00005
    ));
    const changedRatios = ratios
      .filter(ratio => {
        const old = previous.ratios.find(previousRatio => previousRatio.id === ratio.id);
        return !old || old.label !== ratio.label || old.value !== ratio.value || old.detail !== ratio.detail;
      })
      .map(ratio => ratio.id);
    previousReadingsRef.current = { actualIons, targetIons, ratios };
    if (changed.length === 0 && changedRatios.length === 0) return;
    setChangedIonIds(changed);
    setChangedRatioIds(changedRatios);
    if (changeTimerRef.current !== null) window.clearTimeout(changeTimerRef.current);
    changeTimerRef.current = window.setTimeout(() => {
      setChangedIonIds([]);
      setChangedRatioIds([]);
      changeTimerRef.current = null;
    }, 1800);
  }, [actualIons, targetIons, ratios]);

  useEffect(() => () => {
    if (changeTimerRef.current !== null) window.clearTimeout(changeTimerRef.current);
  }, []);

  // While pinned, the dock covers the bottom of the screen. Reserve that space as
  // scroll padding so focusing or scrolling to a control stops above the dock
  // instead of leaving it underneath (font sizes vary by device, so measure).
  useEffect(() => {
    const dock = dockRef.current;
    if (!followEnabled || !dock) return;
    const root = document.documentElement;
    let lastCovered = -1;
    const reserveDockSpace = () => {
      const covered = Math.ceil(Math.max(0, window.innerHeight - dock.getBoundingClientRect().top));
      if (covered === lastCovered) return;
      lastCovered = covered;
      root.style.scrollPaddingBottom = `${covered + 12}px`;
      // Floating buttons (Recipe steps) sit just above the dock, however many rows it wraps to. The value goes on
      // those buttons only: a custom property on the page root restyles every element (about 0.14 s at 4x CPU
      // slowdown each time the dock changes height, such as when a recipe is picked).
      document.querySelectorAll<HTMLElement>('[data-follows-dock]').forEach(element => {
        element.style.setProperty('--compact-dock-space', `${covered}px`);
      });
    };
    reserveDockSpace();
    const observer = new ResizeObserver(reserveDockSpace);
    observer.observe(dock);
    window.addEventListener('resize', reserveDockSpace);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', reserveDockSpace);
      root.style.removeProperty('scroll-padding-bottom');
      document.querySelectorAll<HTMLElement>('[data-follows-dock]').forEach(element => {
        element.style.removeProperty('--compact-dock-space');
      });
    };
  }, [followEnabled]);

  const updateSummary = changedIonIds.length > 0
    ? `Updated ${changedIonIds.map(id => `${ION_MAP[id].formula} ${formatPpm(actualIons[id] ?? 0)}${hasTarget ? `/${formatPpm(targetIons[id] ?? 0)}` : ''}`).join(' · ')}`
    : changedRatioIds.length > 0 ? 'Ratios updated' : 'Live';

  return (
    <section
      ref={dockRef}
      data-tour-target={tourTargetId}
      aria-label="Current ion readings"
      className={`${followEnabled
        ? 'fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-[45] mx-auto w-[calc(100%-1.5rem)] max-w-[1500px] shadow-2xl shadow-slate-950/50'
        : 'relative'
      } app-card rounded-2xl border border-cyan-300/25 bg-slate-900/95 shadow-xl shadow-slate-950/30`}
    >
      <div className="flex min-h-10 items-center justify-between gap-2 px-2.5 py-1.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <TasteCupMini ions={actualIons} />
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200">
            <span className="sm:hidden">Ions</span>
            <span className="hidden sm:inline">Current ion readings</span>
          </div>
          <span
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={`min-w-0 max-w-[34vw] truncate text-[9px] font-semibold uppercase tracking-wider sm:max-w-[20rem] ${updateSummary === 'Live' ? 'text-emerald-300/80' : 'text-cyan-200'}`}
          >
            {updateSummary}
          </span>
          <span className="hidden truncate text-[9px] text-slate-500 lg:inline">Final mix · mg/L{hasTarget ? ` · ${targetLabel} targets` : ''}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 max-sm:[&>button]:min-h-10 max-sm:[&>button]:min-w-10">
          {followEnabled && onOpenRecipeSteps && (
            // Phones only: the floating Recipe steps button moves into the pinned dock
            // so it no longer covers the controls scrolling underneath it.
            <button
              type="button"
              onClick={onOpenRecipeSteps}
              aria-label="Open recipe steps"
              data-testid="watermancer-dock-recipe-steps"
              data-tour-target="watermancer-recipe-steps"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-cyan-300/45 bg-indigo-600/90 px-2 text-[10px] font-semibold text-white transition hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 sm:hidden"
            >
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              Steps
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFollow}
            aria-pressed={followEnabled}
            aria-label={followEnabled ? 'Unpin compact ion readings from the screen' : 'Keep compact ion readings visible while scrolling'}
            title={followEnabled ? 'Unpin readings' : 'Keep readings visible while scrolling'}
            className={`inline-flex h-8 w-9 items-center justify-center rounded-lg border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 sm:w-auto sm:gap-1.5 sm:px-2 ${
              followEnabled
                ? 'border-emerald-300/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
                : 'border-cyan-300/20 bg-slate-950/30 text-cyan-100 hover:bg-cyan-500/10'
            }`}
          >
            {followEnabled ? <PinOff className="h-4 w-4" aria-hidden="true" /> : <Pin className="h-4 w-4" aria-hidden="true" />}
            <span className="hidden text-[10px] font-semibold sm:inline">{followEnabled ? 'Pinned' : 'Pin'}</span>
          </button>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="watermancer-ion-breakdown"
            onClick={onToggleExpanded}
            aria-label={expanded ? 'Hide full ion breakdown' : 'Show full ion breakdown'}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-cyan-300/20 bg-cyan-500/10 px-2 text-[10px] font-semibold text-cyan-100 transition hover:bg-cyan-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
          >
            <span className="hidden sm:inline">{expanded ? 'Less detail' : 'Full breakdown'}</span>
            <span className="sm:hidden">{expanded ? 'Close' : 'Details'}</span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="border-t border-cyan-300/10 px-2 py-1.5"
        aria-label={previewRatios ? 'Live ions and ratio preview based on selected targets' : 'Live ions and current mixture ratios'}
      >
        {/* Chips wrap onto more rows instead of scrolling sideways, so nothing is cut off. */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <WatermancerMetricSummary
            targetMetrics={targetMetrics}
            finalMetrics={finalMetrics}
            source={metricSource}
            preview={previewRatios}
            targetLabel={targetLabel}
            onSourceChange={onMetricSourceChange}
            compact
            hasTarget={hasTarget}
          />
          <div data-testid="watermancer-ion-chips" className="flex min-w-0 flex-wrap items-center gap-1">
          {visibleIonIds.map(id => {
            const ion = ION_MAP[id];
            const actual = Math.max(actualIons[id] ?? 0, 0);
            const target = hasTarget ? Math.max(targetIons[id] ?? 0, 0) : 0;
            const overshoot = hasTarget && (target > 0 ? actual > target + 0.05 : actual > 0.05);
            const changed = changedIonIds.includes(id);
            const coverage = ionTargetCoverage(actual, target);
            return (
              <div
                key={id}
                data-watermancer-ion={id}
                role="group"
                aria-label={`${changed ? 'Updated. ' : ''}${ion.name}: ${formatPpm(actual)} milligrams per liter${hasTarget ? `, target ${formatPpm(target)} milligrams per liter` : ''}${overshoot ? ', above target' : ''}`}
                title={hasTarget && target > 0 ? `${ion.name}: ${Math.round(actual / target * 100)}% of target` : ion.name}
                className={`relative flex h-8 shrink-0 items-center gap-1 overflow-hidden rounded-md border px-1.5 pb-0.5 text-[10px] tabular-nums transition-colors duration-300 ${changed ? 'border-cyan-300/40 bg-cyan-500/20' : 'border-slate-700/50 bg-slate-950/40 hover:bg-slate-800/80'}`}
              >
                <span className="font-semibold" style={{ color: ion.color.foreground }}>{ion.formula}</span>
                <span className={`font-semibold ${overshoot ? 'text-rose-300' : 'text-slate-100'}`}>{formatPpm(actual)}</span>
                {/* On phones and short screens the bar stands in for the target number. */}
                {hasTarget && <span className="dock-ion-target text-slate-500">/{formatPpm(target)}</span>}
                {/* Fill bar: how much of this ion's target the mix covers so far; rose once it goes over. */}
                {hasTarget && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-slate-700/50">
                    <span
                      data-watermancer-ion-fill={id}
                      className="block h-full transition-[width] duration-500 ease-out"
                      style={{ width: `${coverage}%`, background: overshoot ? '#fb7185' : ion.color.foreground }}
                    />
                  </span>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setPhoneRatiosOpen(open => !open)}
            aria-expanded={phoneRatiosOpen}
            aria-controls="watermancer-dock-ratios"
            data-testid="watermancer-dock-ratios-toggle"
            className="dock-ratios-toggle h-8 shrink-0 items-center gap-0.5 rounded-md border border-slate-700/50 px-1.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400 transition hover:text-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-200"
          >
            Ratios
            <ChevronDown className={`h-3 w-3 transition-transform ${phoneRatiosOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          </div>
          <div id="watermancer-dock-ratios" className={`dock-ratios ${phoneRatiosOpen ? '' : 'dock-ratios--folded'} min-w-0 flex-wrap items-center gap-1`}>
          <span className="shrink-0 px-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
            {previewRatios && hasTarget ? 'Preview' : 'Ratios'}
          </span>
          {ratios.map(ratio => (
            <button
              key={ratio.id}
              type="button"
              data-watermancer-ratio={ratio.id}
              onClick={() => onSwapRatio(ratio.id)}
              aria-label={`${ratio.label} ratio ${ratio.value}${ratio.detail ? `, ${ratio.detail}` : ''}. Activate to reverse the ratio order.`}
              title={`Reverse ${ratio.label} order · current value ${ratio.value}`}
              className={`flex h-8 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] tabular-nums transition-colors hover:bg-cyan-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-200 ${changedRatioIds.includes(ratio.id) ? 'bg-cyan-500/20 ring-1 ring-cyan-300/30' : ''}`}
            >
              <span className="font-semibold uppercase tracking-wide text-slate-500">{ratio.label}</span>
              <span className="font-semibold text-slate-100">{ratio.value}</span>
            </button>
          ))}
          <WatermancerIonRelationshipDisplay
            compact
            view={ionRelationshipView}
            onViewChange={onIonRelationshipViewChange}
            {...pairwiseIonRatios}
            combined={monovalentRatio}
          />
          <WatermancerCustomIonRatio
            pair={customIonRatioPair}
            ionValues={customIonRatioValues}
            onCycleSide={onCycleCustomIonRatioSide}
          />
          </div>
        </div>
      </div>
      {!previewRatios && (
        <WatermancerBicarbonateEquivalent ions={actualIons} compact />
      )}
    </section>
  );
}