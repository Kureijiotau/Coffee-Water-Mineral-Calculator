// Touch building blocks for the phone studio: bottom sheets, hold-to-repeat buttons and gliding numbers.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const reducedMotion = () => typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Bottom sheet ──────────────────────────────────────────────────────────────

const sheetStack: number[] = [];
let sheetSerial = 0;

// One history entry per open sheet, so Back closes the top one. Entries are added and removed a moment after
// sheets open and close, so one sheet handing over to another (More → Start over) nets out to nothing.
const historyStack: Array<{ close: () => void }> = [];
let historySyncTimer: number | undefined;
let ownPops = 0;
const historyLevel = () => Number((window.history.state as { phoneSheet?: number } | null)?.phoneSheet ?? 0);

function syncHistory() {
  historySyncTimer = undefined;
  const wanted = historyStack.length;
  const current = historyLevel();
  try {
    if (wanted > current) {
      for (let level = current + 1; level <= wanted; level += 1) {
        window.history.pushState({ ...(window.history.state ?? {}), phoneSheet: level }, '');
      }
    } else if (wanted < current) {
      ownPops += 1;
      window.history.go(wanted - current);
    }
  } catch {
    // Without history entries, Back simply leaves as before.
  }
}

function scheduleHistorySync() {
  if (historySyncTimer === undefined) historySyncTimer = window.setTimeout(syncHistory, 0);
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ownPops > 0) {
      ownPops -= 1;
      return;
    }
    // Back (or forward) moved to another level: close the sheets above it, top first.
    historyStack.slice(historyLevel()).reverse().forEach(entry => entry.close());
  });
}

const lockPage = () => {
  document.documentElement.classList.add('phone-sheet-open');
};
const unlockPage = () => {
  if (sheetStack.length === 0) document.documentElement.classList.remove('phone-sheet-open');
};

/** How far the on-screen keyboard covers the bottom of the page, so a sheet can sit above it (iOS). */
function useKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const update = () => setInset(Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, [active]);
  return inset;
}

/** While `open`, the phone's Back gesture calls `onClose` instead of leaving the page. */
export function useBackToClose(open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const entry = { close: () => onCloseRef.current() };
    historyStack.push(entry);
    scheduleHistorySync();
    return () => {
      const index = historyStack.indexOf(entry);
      if (index >= 0) historyStack.splice(index, 1);
      scheduleHistorySync();
    };
  }, [open]);
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  tall = false,
  testId,
  action,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Stays pinned under the scrolling body (buttons of a form). */
  footer?: ReactNode;
  /** Opens near full height (long lists). */
  tall?: boolean;
  testId?: string;
  /** A control beside the title. */
  action?: ReactNode;
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const keyboardInset = useKeyboardInset(mounted && open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    setShown(false);
    const timer = window.setTimeout(() => setMounted(false), reducedMotion() ? 0 : 340);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Slide in: settle the starting position first, so the move animates from below the screen.
  useLayoutEffect(() => {
    if (!open || !mounted || shown) return;
    // Reopened before it finished closing: drop what a drag left behind.
    for (const element of [panelRef.current, backdropRef.current]) {
      if (element) {
        element.style.transform = '';
        element.style.transition = '';
        element.style.opacity = '';
      }
    }
    panelRef.current?.getBoundingClientRect();
    setShown(true);
  }, [open, mounted, shown]);

  // Stacking, page lock, Escape and focus while open.
  useEffect(() => {
    if (!open) return;
    sheetSerial += 1;
    idRef.current = sheetSerial;
    sheetStack.push(idRef.current);
    lockPage();
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || sheetStack[sheetStack.length - 1] !== idRef.current) return;
      event.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      const index = sheetStack.indexOf(idRef.current);
      if (index >= 0) sheetStack.splice(index, 1);
      unlockPage();
      const previous = restoreFocusRef.current;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]);

  useBackToClose(open, onClose);

  useEffect(() => {
    if (!shown) return;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
  }, [shown]);

  // Drag the grip or header down to close.
  const drag = useRef<{ startY: number; lastY: number; lastTime: number; velocity: number } | null>(null);
  const setOffset = (offset: number, animate: boolean) => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.transition = animate ? '' : 'none';
    panel.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
    const backdrop = backdropRef.current;
    if (backdrop) {
      backdrop.style.transition = animate ? '' : 'none';
      backdrop.style.opacity = offset ? String(Math.max(0, 1 - offset / Math.max(panel.offsetHeight, 1))) : '';
    }
  };
  const onDragStart = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, input, a')) return;
    drag.current = { startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, velocity: 0 };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  };
  const onDragMove = (event: React.PointerEvent) => {
    const state = drag.current;
    if (!state) return;
    const elapsed = Math.max(1, event.timeStamp - state.lastTime);
    state.velocity = (event.clientY - state.lastY) / elapsed;
    state.lastY = event.clientY;
    state.lastTime = event.timeStamp;
    const distance = event.clientY - state.startY;
    setOffset(distance > 0 ? distance : distance / 6, false);
  };
  const onDragEnd = () => {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    const distance = state.lastY - state.startY;
    const height = panelRef.current?.offsetHeight ?? 400;
    if (distance > Math.min(140, height * 0.3) || (distance > 24 && state.velocity > 0.6)) {
      // Carry on down from where the finger let go, rather than jumping back first.
      const panel = panelRef.current;
      if (panel) {
        panel.style.transition = '';
        panel.style.transform = 'translate3d(0, 100%, 0)';
      }
      if (backdropRef.current) {
        backdropRef.current.style.transition = '';
        backdropRef.current.style.opacity = '0';
      }
      onCloseRef.current();
    } else {
      setOffset(0, true);
    }
  };

  if (!mounted) return null;
  const z = 70 + sheetStack.indexOf(idRef.current) * 2;
  return createPortal(
    <div className="fixed inset-0" style={{ zIndex: z > 70 ? z : 70 }} data-testid={testId ? `${testId}-layer` : undefined}>
      <div
        ref={backdropRef}
        aria-hidden="true"
        onClick={() => onCloseRef.current()}
        onTouchMove={event => event.preventDefault()}
        className={`absolute inset-0 touch-none bg-slate-950/70 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-testid={testId}
        style={{ bottom: keyboardInset }}
        className={`phone-sheet absolute inset-x-0 mx-auto flex w-full max-w-lg flex-col rounded-t-[28px] border-t border-white/10 bg-slate-900 shadow-[0_-24px_60px_-20px_rgba(2,6,23,0.9)] outline-none transition-transform duration-[340ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:transition-none ${
          tall ? 'h-[92dvh]' : 'max-h-[92dvh]'
        } ${shown ? 'translate-y-0' : 'translate-y-full'}`}
      >
        <div
          className="shrink-0 cursor-grab touch-none select-none px-4 pb-2 pt-2.5 active:cursor-grabbing"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-600/80" aria-hidden="true" />
          <div className="mt-2 flex min-h-10 items-center gap-2">
            <h2 className="min-w-0 flex-1 truncate text-[17px] font-semibold text-white">{title}</h2>
            {action}
            <button
              type="button"
              onClick={() => onCloseRef.current()}
              aria-label={`Close ${title}`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300 transition active:scale-95 active:bg-slate-700"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 ${footer ? 'pb-3' : 'pb-[calc(1.25rem+env(safe-area-inset-bottom))]'}`}>
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-white/5 bg-slate-900 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

// ── Hold-to-repeat button ─────────────────────────────────────────────────────

// Holding starts repeating after HOLD_DELAY_MS at SLOW_RATE steps a second, then speeds up steadily to
// FAST_RATE over RAMP_MS and stays there.
const HOLD_DELAY_MS = 400;
const SLOW_RATE = 5;
const FAST_RATE = 20;
const RAMP_MS = 2500;

/** Time until the next repeat, `heldMs` after repeating began. */
function repeatDelay(heldMs: number): number {
  const progress = Math.min(1, Math.max(0, heldMs) / RAMP_MS);
  return 1000 / (SLOW_RATE + (FAST_RATE - SLOW_RATE) * progress);
}

/**
 * A tap steps once; holding keeps stepping, faster the longer it is held, up to a steady top speed. A tap
 * steps on release rather than on touch, so a scroll that happens to start on the button never changes anything.
 */
export function RepeatButton({
  onStep,
  label,
  disabled = false,
  className = '',
  children,
  testId,
}: {
  onStep: () => void;
  label: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
  testId?: string;
}) {
  const timer = useRef<number | undefined>(undefined);
  const repeated = useRef(false);
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);

  const start = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || event.button !== 0) return;
    repeated.current = false;
    stop();
    // Keep the press even if the finger drifts off the button while holding.
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Not every pointer can be captured; the hold still works without it.
    }
    let began = 0;
    const tick = () => {
      if (!repeated.current) began = performance.now();
      repeated.current = true;
      onStepRef.current();
      timer.current = window.setTimeout(tick, repeatDelay(performance.now() - began));
    };
    timer.current = window.setTimeout(tick, HOLD_DELAY_MS);
  };

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      data-testid={testId}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={event => event.preventDefault()}
      onClick={() => {
        if (repeated.current) {
          repeated.current = false;
          return;
        }
        onStepRef.current();
      }}
      className={`phone-press select-none touch-manipulation [-webkit-touch-callout:none] ${className}`}
    >
      {children}
    </button>
  );
}

// ── Numbers that glide to their new value ─────────────────────────────────────

export function AnimatedNumber({ value, format, className = '' }: { value: number; format: (value: number) => string; className?: string }) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);
  useEffect(() => {
    const from = shownRef.current;
    const to = Number.isFinite(value) ? value : 0;
    if (from === to) return;
    if (reducedMotion() || Math.abs(to - from) < 1e-9) {
      shownRef.current = to;
      setShown(to);
      return;
    }
    const start = performance.now();
    const duration = 260;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const next = progress >= 1 ? to : from + (to - from) * eased;
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className={`tabular-nums ${className}`}>{format(shown)}</span>;
}

// ── Whole numbers that roll straight to their new value ───────────────────────

const ROLL_MS = 200;

/** Counts like drops: the old number rolls out and the new one in, with nothing in between. Rolls up when it grows. */
export function RollingNumber({ value, format, className = '' }: { value: number; format: (value: number) => string; className?: string }) {
  const text = format(value);
  const current = useRef({ text, value, key: 0 });
  const [leaving, setLeaving] = useState<{ text: string; key: number; up: boolean } | null>(null);
  const [entering, setEntering] = useState<{ key: number; up: boolean } | null>(null);
  useLayoutEffect(() => {
    const before = current.current;
    if (before.text === text) return;
    const key = before.key + 1;
    current.current = { text, value, key };
    if (reducedMotion()) return;
    const up = value > before.value;
    setLeaving({ text: before.text, key: before.key, up });
    setEntering({ key, up });
    const timer = window.setTimeout(() => {
      setLeaving(null);
      setEntering(null);
    }, ROLL_MS + 40);
    return () => window.clearTimeout(timer);
  }, [text, value]);
  const key = current.current.key;
  const motion = entering?.key === key ? (entering.up ? 'number-roll-in-up' : 'number-roll-in-down') : '';
  return (
    <span className={`number-roll tabular-nums ${className}`}>
      {leaving ? (
        <span key={leaving.key} aria-hidden="true" data-leaving="" className={leaving.up ? 'number-roll-out-up' : 'number-roll-out-down'}>{leaving.text}</span>
      ) : null}
      <span key={key} className={motion}>{current.current.text}</span>
    </span>
  );
}

/** True for a moment after `value` changes (not on first render): drives the brief glow on a changed reading. */
export function useChangePulse(value: number | string, duration = 650): boolean {
  const [pulsing, setPulsing] = useState(false);
  const previous = useRef(value);
  useLayoutEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    setPulsing(true);
    const timer = window.setTimeout(() => setPulsing(false), duration);
    return () => window.clearTimeout(timer);
  }, [value, duration]);
  return pulsing;
}

// ── Stepper: big − and + around a value you can also tap to type ─────────────

export function Stepper({
  value,
  display,
  unit,
  label,
  onStep,
  onCommit,
  canDecrease = true,
  canIncrease = true,
  testId,
  size = 'lg',
  accent = 'emerald',
  motion = 'glide',
}: {
  value: number;
  display: (value: number) => string;
  unit: string;
  /** What the number is, for screen readers ("Magnesium Chloride target"). */
  label: string;
  onStep: (direction: 1 | -1) => void;
  /** A typed value, already parsed; null clears it. */
  onCommit: (value: number | null) => void;
  canDecrease?: boolean;
  canIncrease?: boolean;
  testId?: string;
  size?: 'lg' | 'md';
  accent?: 'emerald' | 'cyan';
  /** glide counts through the numbers between; roll goes straight to the new whole number. */
  motion?: 'glide' | 'roll';
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    if (!editing) return;
    const input = inputRef.current;
    input?.focus();
    input?.select();
  }, [editing]);

  const begin = () => {
    cancelled.current = false;
    setDraft(value > 0 ? display(value) : '');
    setEditing(true);
  };
  const finish = () => {
    if (!cancelled.current) {
      const cleaned = draft.trim().replace(',', '.');
      if (cleaned === '') onCommit(null);
      else {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed) && parsed >= 0) onCommit(parsed);
      }
    }
    setEditing(false);
  };

  const buttonSize = size === 'lg' ? 'h-14 w-14 text-2xl' : 'h-12 w-12 text-xl';
  const valueSize = size === 'lg' ? 'text-[30px]' : 'text-[24px]';
  const rowHeight = size === 'lg' ? 'h-14' : 'h-12';
  const valueLeading = size === 'lg' ? 'leading-[3.5rem]' : 'leading-[3rem]';
  const ring = accent === 'emerald' ? 'focus:ring-emerald-400/60' : 'focus:ring-cyan-400/60';
  return (
    <div className="flex items-center gap-2" data-testid={testId}>
      <RepeatButton
        onStep={() => onStep(-1)}
        label={`Less ${label}`}
        disabled={!canDecrease}
        testId={testId ? `${testId}-minus` : undefined}
        className={`${buttonSize} inline-flex shrink-0 items-center justify-center rounded-2xl bg-slate-700/70 font-light text-white active:bg-slate-600 disabled:opacity-30`}
      >
        −
      </RepeatButton>
      <div className="relative min-w-0 flex-1">
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            aria-label={label}
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onBlur={finish}
            onKeyDown={event => {
              if (event.key === 'Enter') event.currentTarget.blur();
              if (event.key === 'Escape') {
                cancelled.current = true;
                event.currentTarget.blur();
              }
            }}
            data-testid={testId ? `${testId}-input` : undefined}
            className={`${rowHeight} w-full rounded-2xl border-0 bg-slate-950/70 text-center ${valueSize} font-semibold tabular-nums text-white outline-none ring-2 ring-transparent ${ring} focus:ring-2`}
          />
        ) : (
          <button
            type="button"
            onClick={begin}
            aria-label={`${label}: ${display(value)} ${unit}. Tap to type.`}
            data-testid={testId ? `${testId}-value` : undefined}
            className={`flex ${rowHeight} w-full items-baseline justify-center gap-1.5 rounded-2xl active:bg-white/5`}
          >
            {motion === 'roll'
              ? <RollingNumber value={value} format={display} className={`${valueSize} min-w-[2ch] justify-items-end font-semibold ${valueLeading} text-white`} />
              : <AnimatedNumber value={value} format={display} className={`${valueSize} font-semibold ${valueLeading} text-white`} />}
            <span className="text-sm font-medium text-slate-400">{unit}</span>
          </button>
        )}
      </div>
      <RepeatButton
        onStep={() => onStep(1)}
        label={`More ${label}`}
        disabled={!canIncrease}
        testId={testId ? `${testId}-plus` : undefined}
        className={`${buttonSize} inline-flex shrink-0 items-center justify-center rounded-2xl bg-slate-700/70 font-light text-white active:bg-slate-600 disabled:opacity-30`}
      >
        +
      </RepeatButton>
    </div>
  );
}
