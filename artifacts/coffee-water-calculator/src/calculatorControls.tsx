// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type ReactNode, useRef, useEffect, useCallback, useState } from 'react';
import { type VolumeUnit, volumeInputToLiters, US_GALLON_IN_LITERS, createVolumeInputValues, updateVolumeInputValue } from './volumeUnits';
import { StableNumberInput } from './components/StableNumberInput';
import { Minus, Plus } from 'lucide-react';
import { num } from './calculatorShared';

export function HoldStepperButton({
  onStep,
  disabled,
  label,
  children,
  className,
}: {
  onStep: () => void;
  disabled: boolean;
  label: string;
  children: ReactNode;
  className: string;
}) {
  const HOLD_REPEAT_INTERVAL_MS = 90;
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const onStepRef = useRef(onStep);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const clearHold = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => clearHold, [clearHold]);

  const startHold = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    suppressClickRef.current = true;
    onStepRef.current();
    clearHold();
    timeoutRef.current = window.setTimeout(() => {
      intervalRef.current = window.setInterval(() => onStepRef.current(), HOLD_REPEAT_INTERVAL_MS);
    }, 350);
  };

  const finishHold = (event?: React.PointerEvent<HTMLButtonElement>) => {
    clearHold();
    if (
      event
      && event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <button
      type="button"
      onContextMenu={event => event.preventDefault()}
      onPointerDown={startHold}
      onPointerUp={finishHold}
      onPointerCancel={event => {
        finishHold(event);
        suppressClickRef.current = false;
      }}
      onClick={() => {
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        onStep();
      }}
      disabled={disabled}
      className={`adjustment-stepper-button volume-input ${className}`}
      aria-label={label}
    >
      {children}
    </button>
  );
}

export function volumeToLiters(value: string | number, unit: VolumeUnit): number {
  return volumeInputToLiters(value, unit);
}

export function litersToVolumeInput(liters: string | number, unit: VolumeUnit): string {
  const parsed = typeof liters === 'number' ? liters : parseFloat(liters);
  if (!Number.isFinite(parsed) || parsed < 0) return '';
  if (unit === 'liters') return String(liters);
  return String(parsed / US_GALLON_IN_LITERS);
}

export function VolumeInput({
  liters,
  unit,
  onChangeLiters,
  onUnitChangeLiters,
  ariaLabel,
  placeholder,
  className,
  showStepper = false,
}: {
  liters: number;
  unit: VolumeUnit;
  onChangeLiters: (value: string) => void;
  onUnitChangeLiters?: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  className: string;
  showStepper?: boolean;
}) {
  const [inputValues, setInputValues] = useState(() =>
    createVolumeInputValues(litersToVolumeInput(liters, 'liters')),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const inputValuesRef = useRef(inputValues);
  inputValuesRef.current = inputValues;
  const onChangeLitersRef = useRef(onChangeLiters);
  onChangeLitersRef.current = onChangeLiters;
  const onUnitChangeLitersRef = useRef(onUnitChangeLiters);
  onUnitChangeLitersRef.current = onUnitChangeLiters;
  const previousUnitRef = useRef(unit);
  const hasInitializedRef = useRef(false);
  const pendingUnitSyncLitersRef = useRef<number | null>(null);
  const notifyUnitValue = (value: string) => {
    (onUnitChangeLitersRef.current ?? onChangeLitersRef.current)(value);
  };

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      previousUnitRef.current = unit;
      const nextLiters = volumeToLiters(inputValuesRef.current[unit], unit);
      pendingUnitSyncLitersRef.current = nextLiters;
      notifyUnitValue(String(nextLiters));
      return;
    }

    if (previousUnitRef.current !== unit) {
      previousUnitRef.current = unit;
      const nextLiters = volumeToLiters(inputValuesRef.current[unit], unit);
      pendingUnitSyncLitersRef.current = nextLiters;
      notifyUnitValue(String(nextLiters));
      return;
    }

    if (pendingUnitSyncLitersRef.current !== null) {
      const pendingLiters = pendingUnitSyncLitersRef.current;
      pendingUnitSyncLitersRef.current = null;
      if (Number(liters) === pendingLiters) return;
    }

    if (inputRef.current === document.activeElement) return;
    setInputValues(previous => updateVolumeInputValue(
      previous,
      unit,
      litersToVolumeInput(liters, unit),
    ));
  }, [liters, unit]);

  const stepValue = (direction: -1 | 1) => {
    const currentValue = Number(inputValues[unit]) || 0;
    const nextValue = Math.max(0, Number((currentValue + direction * 0.1).toFixed(2)));
    const nextInput = String(nextValue);
    setInputValues(previous => updateVolumeInputValue(previous, unit, nextInput));
    onChangeLiters(String(volumeToLiters(nextInput, unit)));
  };

  const input = (
    <StableNumberInput
      ref={inputRef}
      inputMode="decimal"
      min="0"
      step="0.1"
      value={inputValues[unit]}
      onChange={event => {
        const nextValue = event.target.value;
        setInputValues(previous => updateVolumeInputValue(previous, unit, nextValue));
        if (!nextValue.trim()) {
          onChangeLiters('');
          return;
        }
        if (!nextValue.endsWith('.') && Number.isFinite(Number(nextValue))) {
          onChangeLiters(String(volumeToLiters(nextValue, unit)));
        }
      }}
      onKeyDown={event => {
        if (event.key === 'e' || event.key === 'E' || event.key === '+' || event.key === '-') {
          event.preventDefault();
          return;
        }
        if (!showStepper) return;
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          stepValue(event.key === 'ArrowUp' ? 1 : -1);
        }
      }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={`volume-input ${className}`}
    />
  );

  if (!showStepper) return input;

  return (
    <div className="grid grid-cols-[2rem_minmax(0,4.5rem)_2rem] items-center gap-1">
      <button
        type="button"
        onClick={() => stepValue(-1)}
        onContextMenu={event => event.preventDefault()}
        disabled={liters <= 0}
        aria-label={`Decrease ${ariaLabel}`}
        title="Decrease by 0.1"
        className="adjustment-stepper-button group flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-300/20 bg-slate-950/40 text-cyan-200/70 transition-all hover:border-cyan-200/60 hover:bg-cyan-400/15 hover:text-cyan-100 active:scale-90 active:bg-cyan-300/25 disabled:cursor-not-allowed disabled:opacity-25 focus:outline-none focus:ring-2 focus:ring-cyan-300/60"
      >
        <Minus className="h-3.5 w-3.5 transition-transform group-active:scale-75" aria-hidden="true" />
      </button>
      {input}
      <button
        type="button"
        onClick={() => stepValue(1)}
        onContextMenu={event => event.preventDefault()}
        aria-label={`Increase ${ariaLabel}`}
        title="Increase by 0.1"
        className="adjustment-stepper-button group flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-400/10 text-cyan-100 transition-all hover:border-cyan-200/70 hover:bg-cyan-400/25 hover:shadow-[0_0_16px_rgba(34,211,238,0.18)] active:scale-90 active:bg-cyan-300/30 focus:outline-none focus:ring-2 focus:ring-cyan-300/60"
      >
        <Plus className="h-3.5 w-3.5 transition-transform group-active:scale-75" aria-hidden="true" />
      </button>
    </div>
  );
}

export const fmt = (n: number): string => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

export function WaterVolumeStepper({
  value,
  onChange,
  accent = 'sky',
}: {
  value: string;
  onChange: (value: string) => void;
  accent?: 'sky' | 'indigo';
}) {
  const HOLD_REPEAT_INTERVAL_MS = 100;
  const repeatTimeoutRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);
  const currentValue = Math.max(0, Math.round(num(value)));
  const currentValueRef = useRef(currentValue);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    currentValueRef.current = currentValue;
  }, [currentValue]);

  const stopRepeating = useCallback(() => {
    if (repeatTimeoutRef.current !== null) window.clearTimeout(repeatTimeoutRef.current);
    if (repeatIntervalRef.current !== null) window.clearInterval(repeatIntervalRef.current);
    repeatTimeoutRef.current = null;
    repeatIntervalRef.current = null;
  }, []);

  const adjust = useCallback((delta: number) => {
    const nextValue = Math.max(0, currentValueRef.current + delta);
    currentValueRef.current = nextValue;
    onChangeRef.current(String(nextValue));
  }, []);

  const startRepeating = useCallback((delta: number) => {
    stopRepeating();
    adjust(delta);
    repeatTimeoutRef.current = window.setTimeout(() => {
      repeatIntervalRef.current = window.setInterval(() => adjust(delta), HOLD_REPEAT_INTERVAL_MS);
    }, 350);
  }, [adjust, stopRepeating]);

  useEffect(() => stopRepeating, [stopRepeating]);

  const buttonTone = accent === 'indigo'
    ? 'border-indigo-400/40 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/25'
    : 'border-sky-400/40 bg-sky-500/10 text-sky-200 hover:bg-sky-500/25';

  return (
    <div className="flex items-center gap-2" aria-label="Water volume adjustment">
      <button
        type="button"
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          startRepeating(-1);
        }}
        onPointerUp={stopRepeating}
        onPointerCancel={stopRepeating}
        className={`adjustment-stepper-button flex h-8 w-8 items-center justify-center rounded-lg border text-lg font-semibold leading-none transition ${buttonTone}`}
        aria-label="Decrease water volume by 1 mL"
        title="Decrease by 1 mL (hold to repeat)"
      >
        −
      </button>
      <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-slate-300">{fmt(currentValue)} mL</span>
      <button
        type="button"
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          startRepeating(1);
        }}
        onPointerUp={stopRepeating}
        onPointerCancel={stopRepeating}
        className={`adjustment-stepper-button flex h-8 w-8 items-center justify-center rounded-lg border text-lg font-semibold leading-none transition ${buttonTone}`}
        aria-label="Increase water volume by 1 mL"
        title="Increase by 1 mL (hold to repeat)"
      >
        +
      </button>
    </div>
  );
}
