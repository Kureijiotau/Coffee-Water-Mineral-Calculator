import { useEffect, useId, useMemo, useRef, useSyncExternalStore } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { HelpTip } from './HelpTip';
import { TASTE_CUP_GUIDE_WINDOW, readTasteCup, type TasteCupReading, type TasteCupWord } from './tasteCupModel';
import { ionShapePath, shapeSharpness, type ShapeIonId } from './ionShapes';
import { ION_MAP, computeKH, type IonId } from './waterData';

type Ions = Partial<Record<IonId, number>>;
type Rgb = number[];

const DISCLAIMER = {
  lead: 'A rough guide',
  detail: 'to taste, not your exact cup.',
};
const HELP = 'Reads the finished water (salts plus any mineral water) against the Watermancer all-rounder (the Guide’s starting framework blended with Daily driver). '
  + 'The gauge runs from hollow to muddy; gold marks the Guide’s 31–45 mg/L. Chloride with magnesium brings juiciness, calcium sweetness and body, '
  + 'magnesium acidity; sulfate dries the finish and KH softens acidity. Straying from the all-rounder’s proportions turns the cup muddy sooner. '
  + 'The sharper the swirl, the clearer the notes should pop.';

// Taste notes share the cupping colors in Coffee grading: sweetness, flavor (juiciness), acidity, mouthfeel (body).
const hslRgb = (h: number, s: number, l: number): Rgb => {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
};
const NOTES = [
  { name: 'Sweetness', key: 'sweetness', rgb: hslRgb(334, 0.85, 0.64) },
  { name: 'Juiciness', key: 'juiciness', rgb: hslRgb(16, 0.85, 0.64) },
  { name: 'Acidity', key: 'acidity', rgb: hslRgb(48, 0.85, 0.64) },
  { name: 'Body', key: 'body', rgb: hslRgb(212, 0.85, 0.64) },
] as const;
const DRYNESS_RGB: Rgb = [226, 214, 190];
const BROWN: Rgb = [86, 64, 46];
const PALE: Rgb = [186, 206, 222];
const WORD_COLORS: Record<TasteCupWord, string> = {
  Hollow: '#cbd5e1', Muddy: '#b08968', 'Clear, juicy': '#67e8f9', Clear: '#67e8f9', Dry: '#e7d8b8',
  Juicy: '#fda4af', Flat: '#fda4af', Thin: '#bae6fd', Heavy: '#fcd34d',
};

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c: Rgb, alpha: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;
const RANDOM = Array.from({ length: 400 }, (_, i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
});

// The cup holds ion shapes (owner, 2027-01-02): one shape per this many mg/L, in the ion's own color.
const SHAPE_IONS: { id: ShapeIonId; unit: number }[] = [
  { id: 'calcium', unit: 1.1 }, { id: 'magnesium', unit: 0.55 }, { id: 'sodium', unit: 0.6 }, { id: 'potassium', unit: 0.3 },
  { id: 'bicarbonate', unit: 3.4 }, { id: 'chloride', unit: 1.7 }, { id: 'sulfate', unit: 1.2 },
];
const MAX_SHAPES_PER_ION = 14;
const ION_RGB = Object.fromEntries(SHAPE_IONS.map(({ id }) => {
  const hex = ION_MAP[id].color.foreground;
  return [id, [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16))];
})) as Record<ShapeIonId, Rgb>;

// Outlines are built once at radius 100 and scaled when drawn.
const shapeCache = new Map<string, Path2D>();
function shapeOutline(id: ShapeIonId, sharp: number, amount: number): Path2D {
  const s = Math.round(sharp * 25) / 25;
  const a = id === 'calcium' ? Math.round(Math.min(6, Math.max(2, amount)) * 4) / 4 : 0;
  const key = `${id}|${s}|${a}`;
  let path = shapeCache.get(key);
  if (!path) shapeCache.set(key, path = new Path2D(ionShapePath(id, 100, { sharp: s, amount: a })));
  return path;
}

/** The numbers the drawing eases between; the word is not drawn. */
type CupState = Omit<TasteCupReading, 'word'>;
const EASED_KEYS = [
  'totalMgL', 'balance', 'fullness', 'mud', 'clarity', 'sweetness', 'juiciness', 'acidity', 'body', 'dryness', 'muddyFrom',
] as const satisfies readonly (keyof CupState)[];

function drawCup(
  cx: CanvasRenderingContext2D,
  W: number,
  H: number,
  S: CupState,
  ions: Ions,
  time: number,
  mini: boolean,
  /** Spare canvas: the notes are drawn here unblurred, then blurred once as a whole (much lighter than per note). */
  layer: CanvasRenderingContext2D | null = null,
) {
  // The small cup is a still copy of the big one, gauge and all, scaled to fit the pinned strip.
  const R = mini ? W / 2 - 6 : Math.min(W * 0.33, H * 0.33);
  const x0 = W / 2;
  const y0 = mini ? H / 2 : H * 0.52;
  // Sharper the clearer the cup; plain distilled water stays crisp too.
  const focus = Math.max(smooth(0.25, 0.85, S.clarity * 0.7 + S.juiciness * 0.3), 1 - S.fullness);
  const clearWater = 1 - S.fullness;
  const tint = (c: Rgb) => mix(mix(c, PALE, (1 - S.fullness) * 0.6), BROWN, S.mud * 0.35);
  const circle = (r: number) => { cx.beginPath(); cx.arc(x0, y0, r, 0, 7); };

  if (!mini) {
    const glow = S.sweetness * 0.7 + S.juiciness * 0.3;
    const g = cx.createRadialGradient(x0, y0, 0, x0, y0, R * 1.7);
    g.addColorStop(0, `rgba(103,232,249,${0.32 * glow})`);
    g.addColorStop(0.5, `rgba(253,230,138,${0.12 * glow})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g;
    cx.fillRect(x0 - R * 1.7, y0 - R * 1.7, R * 3.4, R * 3.4);
  }

  cx.save();
  circle(R);
  cx.clip();
  cx.fillStyle = css(
    mix(mix(tint([60, 140, 165]), [8, 12, 28], 0.5), [150, 205, 230], clearWater),
    0.35 + 0.4 * S.fullness - 0.1 * clearWater + (mini ? 0.2 : 0),
  );
  cx.fillRect(x0 - R, y0 - R, 2 * R, 2 * R);
  // Canvas blur ignores the pixel-ratio scale, so the small cup scales it back up to look the same.
  const blur = mini
    ? (R * 0.05 * (1 - focus) + S.mud * 5 * (R / 100)) * cx.getTransform().a
    : R * 0.05 * (1 - focus) + S.mud * 5;
  const blurLayer = blur > 0.3 ? layer : null;
  if (blurLayer) {
    blurLayer.setTransform(1, 0, 0, 1, 0, 0);
    blurLayer.clearRect(0, 0, blurLayer.canvas.width, blurLayer.canvas.height);
    blurLayer.setTransform(cx.getTransform());
  } else {
    cx.filter = blur > 0.3 ? `blur(${blur}px)` : 'none';
  }
  const nx = blurLayer ?? cx;
  // Shapes take turns around a sunflower spiral, so every ion is spread through the cup.
  const counts = SHAPE_IONS.map(({ id, unit }) => {
    const amount = ions[id] ?? 0;
    const count = amount < 0.05 ? 0 : Math.min(MAX_SHAPES_PER_ION, Math.max(1, Math.round(amount / unit)));
    return mini ? Math.ceil(count / 3) : count;
  });
  const shapes: { id: ShapeIonId; ion: number; n: number }[] = [];
  for (let n = 0; n < MAX_SHAPES_PER_ION; n++) {
    SHAPE_IONS.forEach(({ id }, ion) => { if (n < counts[ion]) shapes.push({ id, ion, n }); });
  }
  const baseSize = R * (mini ? 0.18 : 0.115) * Math.min(1.35, Math.max(0.8, Math.sqrt((mini ? 14 : 34) / Math.max(1, shapes.length))));
  const sharp = shapeSharpness(computeKH(ions), ions.sodium, ions.calcium);
  shapes.forEach(({ id, ion, n }, slot) => {
    const seed = ion * 20 + n;
    const radius = R * 0.83 * Math.sqrt((slot + 0.5) / shapes.length);
    const angle = slot * 2.399963 + time * (0.05 + 0.05 * (1 - radius / R));
    const size = baseSize * (1 - 0.12 * (1 - focus));
    const upright = id === 'chloride' || id === 'calcium' || id === 'sulfate';
    const spin = upright
      ? Math.sin(time * 0.4 + seed) * 0.16
      : RANDOM[seed] * 6.283 + time * (0.06 + 0.1 * RANDOM[seed + 3]) * (RANDOM[seed + 5] > 0.5 ? 1 : -1);
    nx.save();
    nx.translate(x0 + Math.cos(angle) * radius, y0 + Math.sin(angle) * radius);
    nx.rotate(spin);
    nx.scale(size / 100, size / 100);
    nx.fillStyle = css(mix(ION_RGB[id], tint(ION_RGB[id]), 0.35), 0.94 * (1 - S.mud * 0.3));
    nx.fill(shapeOutline(id, sharp, ions[id] ?? 0), 'evenodd');
    nx.restore();
  });
  if (blurLayer) {
    cx.filter = `blur(${blur}px)`;
    cx.drawImage(blurLayer.canvas, 0, 0, W, H);
  }
  cx.filter = 'none';
  if (S.mud > 0.01) {
    cx.fillStyle = css(BROWN, S.mud * 0.28);
    cx.fillRect(x0 - R, y0 - R, 2 * R, 2 * R);
  }
  if (S.dryness > 0.01) {
    cx.fillStyle = css(DRYNESS_RGB, S.dryness * 0.26);
    cx.fillRect(x0 - R, y0 - R, 2 * R, 2 * R);
  }
  // Gentle ripples, brighter in clear water.
  for (let k = 0; k < 3; k++) {
    const p = (time * 0.04 + k / 3) % 1;
    circle(p * R);
    cx.strokeStyle = `rgba(255,255,255,${(1 - p) * (0.14 * (0.3 + S.clarity) + 0.3 * clearWater)})`;
    cx.lineWidth = mini ? 0.7 : 1.5;
    cx.stroke();
  }
  const hl = cx.createRadialGradient(x0 - R * 0.35, y0 - R * 0.4, 0, x0 - R * 0.35, y0 - R * 0.4, R * 0.7);
  hl.addColorStop(0, `rgba(255,255,255,${0.06 + 0.26 * S.clarity + 0.28 * clearWater})`);
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = hl;
  cx.fillRect(x0 - R, y0 - R, 2 * R, 2 * R);
  cx.restore();

  circle(R + R * 0.05);
  cx.strokeStyle = 'rgba(241,245,249,.82)';
  cx.lineWidth = mini ? 1.6 : Math.max(2, R * 0.09);
  cx.stroke();
  circle(R - (mini ? 0.5 : 1));
  cx.strokeStyle = 'rgba(148,163,184,.55)';
  cx.lineWidth = mini ? 0.8 : 1.5;
  cx.stroke();

  // Gauge: hollow at the lower left, muddy at the lower right, gold for the Guide's window.
  const GR = R * 1.32, start = Math.PI * 0.75, span = Math.PI * 1.5, max = 120;
  const at = (mgL: number) => start + (Math.min(max, mgL) / max) * span;
  const zones: [number, number, Rgb, number][] = [
    [0, 12, PALE, 0.35],
    [12, TASTE_CUP_GUIDE_WINDOW.low, [125, 211, 252], 0.45],
    [TASTE_CUP_GUIDE_WINDOW.low, S.muddyFrom, [103, 232, 249], 0.85],
    [S.muddyFrom, S.muddyFrom + 30, [180, 140, 90], 0.6],
    [S.muddyFrom + 30, max, BROWN, 0.9],
    [TASTE_CUP_GUIDE_WINDOW.low, TASTE_CUP_GUIDE_WINDOW.high, [253, 224, 71], 0.95],
  ];
  cx.lineWidth = mini ? 2.5 : 7;
  cx.lineCap = 'butt';
  zones.forEach(([from, to, color, alpha]) => {
    if (from >= max) return;
    cx.beginPath();
    cx.arc(x0, y0, GR, at(from), at(Math.min(max, to)));
    cx.strokeStyle = css(color, alpha);
    cx.stroke();
  });
  const needle = at(S.totalMgL);
  cx.fillStyle = '#f8fafc';
  cx.beginPath();
  cx.arc(x0 + Math.cos(needle) * GR, y0 + Math.sin(needle) * GR, mini ? 2 : 6, 0, 7);
  cx.fill();
  if (mini) return;
  cx.font = '600 11px Outfit, system-ui, sans-serif';
  cx.textAlign = 'right';
  cx.fillStyle = '#cbd5e1';
  cx.fillText('Hollow', x0 + Math.cos(start) * GR - 4, y0 + Math.sin(start) * GR + 18);
  cx.textAlign = 'left';
  cx.fillStyle = '#b08968';
  cx.fillText('Muddy', x0 + Math.cos(start + span) * GR + 4, y0 + Math.sin(start + span) * GR + 18);
}

// Calmer and lighter (owner's pick, 2026-12-25): fewer frames, slower drift, one blur pass per frame.
const FRAME_MS = 1000 / 20;
const DRIFT_SPEED = 0.75;

/**
 * Draws the cup and eases it toward the latest reading. The big cup animates only while on screen, at most 20
 * frames a second, and draws a still picture for people who prefer reduced motion. The small cup is always a still
 * picture, redrawn at once whenever the water changes (owner's pick, sweep 2, 2026-12-26).
 */
function useCupCanvas(reading: TasteCupReading, ions: Ions, width: number, height: number, mini: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef<CupState>(reading);
  targetRef.current = reading;
  const ionsRef = useRef<Ions>(ions);
  ionsRef.current = ions;
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const cx = canvas?.getContext('2d');
    if (!canvas || !cx) return;
    const screenDpr = window.devicePixelRatio || 1;
    // The small still cup draws at 2-3x so its detail stays sharp; it only paints when the water changes.
    const dpr = mini ? Math.max(2, Math.min(3, screenDpr)) : Math.min(2, screenDpr);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const still = mini || (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    const state: CupState = { ...targetRef.current };
    const shown: Ions = { ...ionsRef.current };
    let time = 0, last = 0, raf = 0, visible = true;
    const frameMs = FRAME_MS;
    let layer: CanvasRenderingContext2D | null = null;
    if (!mini) {
      const spare = document.createElement('canvas');
      spare.width = canvas.width;
      spare.height = canvas.height;
      layer = spare.getContext('2d');
    }

    const paint = () => {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx.clearRect(0, 0, width, height);
      drawCup(cx, width, height, state, shown, time, mini, layer);
    };
    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      raf = requestAnimationFrame(frame);
      if (last && now - last < frameMs) return;
      const dt = last ? Math.min(0.15, Math.max(0, (now - last) / 1000)) : 0;
      last = now;
      time += dt * DRIFT_SPEED;
      const ease = 1 - Math.exp(-dt * 0.9);
      const target = targetRef.current;
      for (const key of EASED_KEYS) state[key] += (target[key] - state[key]) * ease;
      for (const { id } of SHAPE_IONS) shown[id] = (shown[id] ?? 0) + ((ionsRef.current[id] ?? 0) - (shown[id] ?? 0)) * ease;
      paint();
    };
    const start = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    if (still) {
      redrawRef.current = () => {
        Object.assign(state, targetRef.current);
        for (const { id } of SHAPE_IONS) shown[id] = ionsRef.current[id] ?? 0;
        paint();
      };
      paint();
      return () => { redrawRef.current = () => {}; };
    }

    paint();
    const observer = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) start();
      });
    observer?.observe(canvas);
    start();
    return () => {
      observer?.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [width, height, mini]);

  // Still cups (the small one, or reduced motion): repaint once whenever the reading changes.
  useEffect(() => { redrawRef.current(); }, [reading, ions]);
  return canvasRef;
}

// Hide / show: remembered on this device, and shared by every cup on the page.
const HIDDEN_KEY = 'watermancer.taste-cup-hidden.v1';
const hiddenListeners = new Set<() => void>();
function readHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}
let tasteCupHidden = typeof window === 'undefined' ? false : readHidden();
function setTasteCupHidden(hidden: boolean) {
  tasteCupHidden = hidden;
  try {
    if (hidden) window.localStorage.setItem(HIDDEN_KEY, '1');
    else window.localStorage.removeItem(HIDDEN_KEY);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts until the page reloads.
  }
  hiddenListeners.forEach(listener => listener());
}
/** Whether the person hid the taste cups on this device. */
export function useTasteCupHidden(): boolean {
  return useSyncExternalStore(
    listener => {
      hiddenListeners.add(listener);
      return () => hiddenListeners.delete(listener);
    },
    () => tasteCupHidden,
    () => false,
  );
}

/** The big cup with its taste bars: how a finished water may taste. */
export function TasteCupPanel({ ions, className = '' }: { ions: Ions; className?: string }) {
  const hidden = useTasteCupHidden();
  if (hidden) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setTasteCupHidden(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/50 px-3 py-1.5 text-xs font-semibold text-slate-400 transition-colors hover:border-cyan-300/40 hover:text-cyan-200"
          data-testid="taste-cup-show"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Show taste cup
        </button>
      </div>
    );
  }
  return <TasteCupPanelBody ions={ions} className={className} />;
}

function TasteCupPanelBody({ ions, className }: { ions: Ions; className: string }) {
  const reading = useMemo(() => readTasteCup(ions), [ions]);
  const canvasRef = useCupCanvas(reading, ions, 300, 290, false);
  const disclaimerId = useId();
  const rows: [string, string, number][] = [
    ...NOTES.map((note): [string, string, number] => [note.name, css(note.rgb, 1), reading[note.key]]),
    ['Dryness', css(DRYNESS_RGB, 1), reading.dryness],
  ];
  return (
    <section
      className={`relative rounded-xl border border-cyan-300/20 bg-slate-950/35 p-3 sm:p-4 ${className}`}
      data-jump="Taste cup" data-testid="taste-cup-panel"
      aria-label="Taste cup"
      aria-describedby={disclaimerId}
    >
      <button
        type="button"
        onClick={() => setTasteCupHidden(true)}
        className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-800/70 hover:text-slate-200"
        data-testid="taste-cup-hide"
        title="Hide the taste cup everywhere"
      >
        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Hide
      </button>
      <div className="grid items-center gap-3 sm:grid-cols-[300px_minmax(0,1fr)]">
        <canvas
          ref={canvasRef}
          className="mx-auto block w-full max-w-[300px]"
          style={{ aspectRatio: '300 / 290' }}
          role="img"
          aria-label={`Taste cup: ${reading.word}`}
        />
        <div className="min-w-0 sm:max-md:pt-5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            How this water may taste
            <HelpTip testId="taste-cup-help" label="How the taste cup works" text={HELP} align="left" />
          </div>
          <div className="mt-1 text-3xl font-bold leading-none" style={{ color: WORD_COLORS[reading.word] }} data-testid="taste-cup-word">
            {reading.word}
          </div>
          <div className="mt-1 text-xs tabular-nums text-slate-400">{reading.totalMgL.toFixed(1)} mg/L of minerals</div>
          <div className="mt-3 grid gap-1.5">
            {rows.map(([name, color, value]) => (
              <div key={name} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2 text-xs font-semibold">
                <span style={{ color }}>{name}</span>
                <span
                  className="block h-2 overflow-hidden rounded bg-slate-800"
                  role="meter"
                  aria-label={name}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(value * 100)}
                >
                  <span className="block h-full rounded transition-[width] duration-500" style={{ width: `${Math.round(value * 100)}%`, background: color }} />
                </span>
              </div>
            ))}
          </div>
          <p
            id={disclaimerId}
            className="mt-4 border-l-2 border-cyan-300/50 bg-gradient-to-r from-cyan-400/[0.07] to-transparent py-2 pl-3 text-balance text-[13px] leading-[1.45] text-slate-300"
            data-testid="taste-cup-disclaimer"
          >
            <strong className="font-semibold text-cyan-200">{DISCLAIMER.lead}</strong> {DISCLAIMER.detail}
          </p>
        </div>
      </div>
    </section>
  );
}

/** The small live cup and its word, for the pinned ion readings bar. Hidden along with the big cup. */
export function TasteCupMini({ ions }: { ions: Ions }) {
  const hidden = useTasteCupHidden();
  return hidden ? null : <TasteCupMiniBody ions={ions} />;
}

function TasteCupMiniBody({ ions }: { ions: Ions }) {
  const reading = useMemo(() => readTasteCup(ions), [ions]);
  const canvasRef = useCupCanvas(reading, ions, 34, 34, true);
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5" data-testid="taste-cup-mini" title={`${DISCLAIMER.lead} ${DISCLAIMER.detail}`}>
      <canvas ref={canvasRef} style={{ width: 34, height: 34 }} role="img" aria-label={`Taste cup: ${reading.word}`} />
      {/* The narrowest phones keep just the cup, so the bar's own label still fits. */}
      <span className="text-[11px] font-bold max-[359px]:sr-only" style={{ color: WORD_COLORS[reading.word] }}>{reading.word}</span>
    </span>
  );
}
