import { useEffect } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Pipette, X } from 'lucide-react';
import {
  closeDropperCalibration,
  openDropperCalibration,
  shouldPromptDropperCalibration,
  useDropperCalibrationOpen,
  useSharedDropperCalibration,
} from './dropperCalibration';
import type { LotusDropperStyle } from './lotusConcentrate';

const TIP_LABEL: Record<LotusDropperStyle, string> = { straight: 'Straight', round: 'Round' };

/**
 * The one place to calibrate droppers for every Concentrates sub-tab.
 * Opens by itself on the first Concentrates visit, and from the dropper chip in each title row.
 */
export function DropperCalibrationDialog({ fallbackStraightDropsPerMl }: { fallbackStraightDropsPerMl: number }) {
  const open = useDropperCalibrationOpen();
  const dropper = useSharedDropperCalibration(fallbackStraightDropsPerMl);

  useEffect(() => {
    if (shouldPromptDropperCalibration()) openDropperCalibration();
  }, []);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={next => { if (!next) closeDropperCalibration(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          data-testid="dropper-calibration-dialog"
          className="fixed left-1/2 top-1/2 z-[91] flex max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-y-auto rounded-2xl border border-sky-200/25 bg-slate-900 p-4 text-slate-100 shadow-2xl shadow-black/60 outline-none sm:p-5"
        >
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogPrimitive.Title className="flex items-center gap-2 text-base font-semibold text-white">
                <Pipette className="h-4 w-4 text-sky-200" aria-hidden="true" />
                Calibrate your dropper
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-slate-400">
                Do it once and every concentrate doses precisely. Drops vary by dropper, so the defaults are only
                guesses based on tip style.
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close asChild>
              <button type="button" aria-label="Close dropper calibration" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-700/70 text-slate-300 hover:bg-slate-800">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </DialogPrimitive.Close>
          </header>

          <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-slate-300">
            <li>Tare a small cup on your scale.</li>
            <li>Hold the dropper straight up and count plain-water drops into the cup (100 is a good number).</li>
            <li>Enter the drop count and the weight below for each tip you use.</li>
          </ol>

          <div className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="mass-shared-calibration">
            {(['straight', 'round'] as const).map(style => {
              const calibration = dropper.calibrations[style];
              const measured = dropper.isMeasured(style);
              const drops = Number(calibration?.dropsInput ?? 0);
              const weightG = Number(calibration?.weightInput ?? 0);
              const usingDefault = !measured && dropper.acknowledgedStyles.includes(style);
              return (
                <fieldset key={style} className="min-w-0 rounded-xl border border-slate-700/60 bg-slate-950/30 px-3 py-2.5" data-testid={`dropper-calibration-${style}`}>
                  <legend className="px-1 text-xs font-semibold text-slate-200">{TIP_LABEL[style]} tip</legend>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Drops counted
                    <input
                      aria-label={`${TIP_LABEL[style]} tip measured drops`}
                      className="mt-1 min-h-10 w-full rounded-lg border border-slate-600/70 bg-slate-950/60 px-3 text-base font-semibold tabular-nums text-white outline-none focus:border-sky-300"
                      inputMode="decimal"
                      placeholder="e.g. 100"
                      value={calibration?.dropsInput ?? ''}
                      onChange={event => dropper.updateCalibration(style, 'dropsInput', event.target.value)}
                    />
                  </label>
                  <label className="mt-2 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Water weight
                    <span className="mt-1 flex items-center gap-2">
                      <input
                        aria-label={`${TIP_LABEL[style]} tip water weight in grams`}
                        className="min-h-10 w-full rounded-lg border border-slate-600/70 bg-slate-950/60 px-3 text-base font-semibold tabular-nums text-white outline-none focus:border-sky-300"
                        inputMode="decimal"
                        placeholder="e.g. 5"
                        value={calibration?.weightInput ?? ''}
                        onChange={event => dropper.updateCalibration(style, 'weightInput', event.target.value)}
                      />
                      <span className="text-sm text-slate-400">g</span>
                    </span>
                  </label>
                  <p className="mt-2 text-xs text-slate-400" data-testid={`dropper-calibration-${style}-rate`}>
                    {measured
                      ? `${dropper.rates[style].toFixed(1)} drops/mL measured · ${(weightG / drops).toFixed(4)} g/drop`
                      : `${dropper.rates[style].toFixed(1)} drops/mL ${usingDefault ? 'default (accepted)' : 'default guess'}`}
                  </p>
                  {!measured && (
                    <button
                      type="button"
                      data-testid={`dropper-use-default-${style}`}
                      disabled={usingDefault}
                      onClick={() => dropper.acceptDefault(style)}
                      className="mt-2 min-h-9 w-full rounded-lg border border-amber-200/25 bg-amber-300/[0.08] px-3 text-xs font-semibold text-amber-100 hover:bg-amber-300/[0.15] disabled:cursor-default disabled:opacity-60"
                    >
                      {usingDefault ? 'Using the default' : 'Use default'}
                    </button>
                  )}
                </fieldset>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            You can reopen this any time from the dropper chip at the top of DIY, Lotus drops or Peak Kitchen.
          </p>
          <div className="mt-3 flex justify-end">
            <DialogPrimitive.Close asChild>
              <button type="button" data-testid="dropper-calibration-done" className="min-h-10 rounded-lg border border-sky-200/30 bg-sky-400/15 px-4 text-sm font-semibold text-sky-50 hover:bg-sky-400/25">
                Done
              </button>
            </DialogPrimitive.Close>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Tiny dropper picker for a sub-tab title row: which tip this sub-tab doses with,
 * its drops per mL and whether that is measured, plus a way into the calibration window.
 */
export function DropperTipChip({
  style,
  onStyleChange,
  fallbackStraightDropsPerMl,
  label = 'Dropper tip',
}: {
  style: LotusDropperStyle;
  onStyleChange: (style: LotusDropperStyle) => void;
  fallbackStraightDropsPerMl: number;
  label?: string;
}) {
  const dropper = useSharedDropperCalibration(fallbackStraightDropsPerMl);
  const measured = dropper.isMeasured(style);
  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/40 p-0.5" data-testid="dropper-tip-chip">
      <div className="flex" role="group" aria-label={label}>
        {(['straight', 'round'] as const).map(option => (
          <button
            key={option}
            type="button"
            aria-pressed={style === option}
            onClick={() => onStyleChange(option)}
            className={`min-h-10 rounded-md px-2 text-[11px] font-semibold transition sm:min-h-8 ${style === option ? 'bg-sky-400/15 text-sky-100' : 'text-slate-400 hover:text-slate-200'}`}
          >
            {TIP_LABEL[option]}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="dropper-calibration-open"
        aria-label={`Dropper calibration: ${dropper.rates[style].toFixed(1)} drops per mL, ${measured ? 'measured' : 'default'}`}
        onClick={openDropperCalibration}
        className={`flex min-h-10 items-center gap-1 rounded-md px-2 text-[10px] font-semibold tabular-nums hover:bg-white/5 sm:min-h-8 ${measured ? 'text-emerald-200' : 'text-amber-200'}`}
      >
        <Pipette className="h-3 w-3" aria-hidden="true" />
        <span data-testid="dropper-tip-chip-rate">{dropper.rates[style].toFixed(1)}/mL · {measured ? 'measured' : 'default'}</span>
      </button>
    </div>
  );
}
