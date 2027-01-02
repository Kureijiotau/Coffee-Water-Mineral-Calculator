import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import { senseColor } from './TasteFeedbackDialog';
import type { saveLabRecipeCard } from './labRecipeCard';

/**
 * What the lab's tools can ask of the app, through `window.parent.watermancerLab` (their frames share this page's
 * origin): the Ion shapes recipe card, made with the app's own salt matching and card (labRecipeCard.ts).
 */
export type WatermancerLabBridge = { saveRecipeCard: typeof saveLabRecipeCard };
declare global {
  interface Window { watermancerLab?: WatermancerLabBridge }
}
import { loadDiyConcentrateInputs } from './accountSyncStorage';
import { getDiyDropperRateForStyle, lotusMeasuredDropsPerMl } from './lotusConcentrate';

/**
 * The owner's hidden lab at /lab (docs/decisions/lab-page.md): standalone tools, one tab each, served by the API
 * only with the lab password. Nothing in the app links here.
 */
const api = import.meta.env.VITE_API_URL ?? '';
const KEY_STORAGE = 'watermancer.lab-key.v1';
const TAB_STORAGE = 'watermancer.lab-tab.v1';

const readStored = (key: string) => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } };
const writeStored = (key: string, value: string) => {
  try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* Storage is optional. */ }
};

/** Sey's wordmark, copied from the header of seycoffee.com at the owner's request (2026-12-29); it is Sey's trademark. */
function SeyLogo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 36" width={27} height={10} className={className} aria-hidden="true">
      <path fill="currentColor" d="M20.63 26.49c0 5.185-3.827 9.51-10.444 9.51-3.472 0-7.18-.781-10.035-2.708v-6.055c2.821 2.856 5.917 4.285 9.984 4.285 3.124 0 5.766-1.498 5.766-4.562 0-3.748-4.792-6.07-8.71-8.41C4.015 16.65 0 14.06 0 9.332 0 3.723 4.848 0 10.915 0c2.935 0 5.75.746 8.333 2.226V7.73c-2.652-2.167-5.26-3.252-8.303-3.252-3.03 0-6.316 1.257-6.316 4.11 0 2.617 2.233 4.007 5.473 5.851 5.531 3.148 10.529 5.849 10.529 12.052zm19.636-6.339h13.556v-4.504H40.266V4.931h14.06V.453H35.235v35.094h19.57v-4.478H40.266V20.151zM89.223.453l-9.533 13.11L70.285.453h-6.074L77.193 18v17.597h5.157V18L95.33.453h-6.107z" />
    </svg>
  );
}

/** A reverse-osmosis filter housing: head with inlet and outlet, threaded sump, cartridge inside. */
function RoHousingMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" width={18} height={18} fill="none" className={className} aria-hidden="true">
      <path d="M1.75 5.25h3.5v2.5h-3.5M26.25 5.25h-3.5v2.5h3.5" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
      <rect x="5.25" y="3.5" width="17.5" height="6" rx="1.6" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.35" />
      <path d="M7.25 9.5h13.5v13a3 3 0 0 1-3 3h-7.5a3 3 0 0 1-3-3v-13Z" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
      <path d="M7.25 12h13.5" stroke="currentColor" strokeOpacity=".72" strokeWidth="1.1" />
      <rect x="11.25" y="14" width="5.5" height="9" rx="1.4" stroke="currentColor" strokeOpacity=".72" strokeWidth="1.1" />
    </svg>
  );
}

/** Four dial segments in the app's sense colors: acidity, sweetness, body and clarity. */
function TasteDialsMark({ active }: { active: boolean }) {
  const arc = (from: number, to: number) => {
    const point = (angle: number) => [14 + 9.5 * Math.cos(angle), 14 + 9.5 * Math.sin(angle)].map(value => value.toFixed(2)).join(' ');
    return `M${point(from)}A9.5 9.5 0 0 1 ${point(to)}`;
  };
  const gap = 0.3;
  const senses = ['acidity', 'sweetness', 'body', 'clarity'];
  return (
    <svg viewBox="0 0 28 28" width={18} height={18} fill="none" aria-hidden="true" className={active ? '' : 'opacity-60'}>
      {senses.map((sense, index) => {
        const start = -Math.PI / 2 + index * (Math.PI / 2);
        return <path key={sense} d={arc(start + gap / 2, start + Math.PI / 2 - gap / 2)} stroke={senseColor(sense)} strokeWidth="3" strokeLinecap="round" />;
      })}
      <path d="M14 14 18.2 9.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="14" cy="14" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** Two slider rails: KH in bicarbonate teal, GH in magnesium yellow. */
function KhGhMark({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 28 28" width={18} height={18} fill="none" aria-hidden="true" className={active ? '' : 'opacity-60'}>
      <path d="M4 9.5h20M4 18.5h20" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="11" cy="9.5" r="3.2" fill="#2fb8ad" />
      <circle cx="18" cy="18.5" r="3.2" fill="#d4b62a" />
    </svg>
  );
}

/** Kiki beside bouba: a spiky magnesium star and a round sodium blob, in their ion colors. */
function IonShapesMark({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 28 28" width={18} height={18} fill="none" aria-hidden="true" className={active ? '' : 'opacity-60'}>
      <path d="M9.5 7.8L10.7 11.6L14.3 10.1L12.1 13.4L15.5 15.4L11.6 15.7L12.2 19.6L9.5 16.7L6.8 19.6L7.4 15.7L3.5 15.4L6.9 13.4L4.7 10.1L8.3 11.6Z" fill="#fde047" />
      <path d="M19.6 8.6c3 0 5 2.4 5 5.4s-2.2 5.3-5.1 5.3c-2.8 0-4.6-2.3-4.6-5.2 0-3 1.8-5.5 4.7-5.5Z" fill="#fb7185" />
    </svg>
  );
}

/** Half a coconut: husk, flesh, and a drop of its water in bicarbonate teal. */
function CoconutMark({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 28 28" width={18} height={18} fill="none" aria-hidden="true" className={active ? '' : 'opacity-60'}>
      <path d="M3.5 12.5h21a10.5 10.5 0 0 1-21 0Z" fill="#92400e" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M6.2 12.5h15.6a7.8 7.8 0 0 1-15.6 0Z" fill="#f5f0e1" />
      <path d="M14 2.5c1.6 2.2 2.4 3.6 2.4 4.7a2.4 2.4 0 0 1-4.8 0c0-1.1.8-2.5 2.4-4.7Z" fill="#5eead4" />
    </svg>
  );
}

/**
 * The app's dropper calibration (dropperCalibration.ts): drops per mL for each tip, and whether it was measured.
 * Passed into the lab tools as window.WATERMANCER_DROPPERS.
 */
function dropperRates() {
  const calibrations = loadDiyConcentrateInputs().lotusCalibrationInputs ?? {};
  // The Brewer's straight-dropper rate (App.tsx DROPPER_CALIBRATION_STORAGE_KEY), the fallback for an unmeasured tip.
  const straight = Number(readStored('coffee-water-dropper-calibration'));
  const fallback = Number.isFinite(straight) && straight > 0 ? straight : 20;
  return Object.fromEntries((['straight', 'round'] as const).map(style => [style, {
    dropsPerMl: getDiyDropperRateForStyle(style, fallback, calibrations),
    measured: lotusMeasuredDropsPerMl(calibrations[style]) !== null,
  }]));
}
const withDroppers = (html: string) => html.replace(/<head>/i, match => `${match}<script>window.WATERMANCER_DROPPERS=${JSON.stringify(dropperRates())};</script>`);

type ToolId = 'sey-dial' | 'calcite-card' | 'taste-dials' | 'khgh-dial' | 'ion-shapes' | 'coconut-drops';
const TOOLS: { id: ToolId; label: string; short: string; activeClass: string; iconClass: string; icon: (active: boolean, className: string) => ReactNode }[] = [
  {
    id: 'sey-dial', label: 'Sey sweetness dial', short: 'Sey dial',
    activeClass: 'border-rose-400/40 bg-rose-500/15 text-rose-200', iconClass: 'text-rose-200',
    icon: (_active, className) => <SeyLogo className={className} />,
  },
  {
    id: 'calcite-card', label: 'Calcite out card', short: 'Calcite out',
    activeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200', iconClass: 'text-cyan-200',
    icon: (_active, className) => <RoHousingMark className={className} />,
  },
  {
    id: 'taste-dials', label: 'Four taste dials', short: 'Taste dials',
    activeClass: 'border-indigo-400/40 bg-indigo-500/20 text-indigo-200', iconClass: 'text-indigo-200',
    icon: active => <TasteDialsMark active={active} />,
  },
  {
    id: 'khgh-dial', label: 'KH / GH dial', short: 'KH / GH',
    activeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200', iconClass: 'text-emerald-200',
    icon: active => <KhGhMark active={active} />,
  },
  {
    id: 'ion-shapes', label: 'Ion shapes', short: 'Ion shapes',
    activeClass: 'border-yellow-300/40 bg-yellow-400/10 text-yellow-100', iconClass: 'text-yellow-100',
    icon: active => <IonShapesMark active={active} />,
  },
  {
    id: 'coconut-drops', label: 'Coconut water drops', short: 'Coconut',
    activeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200', iconClass: 'text-amber-200',
    icon: active => <CoconutMark active={active} />,
  },
];
const isToolId = (value: string): value is ToolId => TOOLS.some(tool => tool.id === value);

const button = 'inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-600/70 bg-slate-800/60 px-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-700/70';

export default function LabPage() {
  useEffect(() => {
    window.watermancerLab = {
      // Loaded on the first tap, so opening the lab stays light.
      saveRecipeCard: async input => (await import('./labRecipeCard')).saveLabRecipeCard(input),
    };
    return () => { delete window.watermancerLab; };
  }, []);
  const [key, setKey] = useState(() => readStored(KEY_STORAGE));
  const [draft, setDraft] = useState('');
  const [tab, setTab] = useState<ToolId>(() => {
    const saved = readStored(TAB_STORAGE);
    return isToolId(saved) ? saved : 'sey-dial';
  });
  // Each tool's page, kept once opened so switching tabs doesn't reset it.
  const [pages, setPages] = useState<Partial<Record<ToolId, string>>>({});
  const [error, setError] = useState('');

  const lock = () => { writeStored(KEY_STORAGE, ''); setKey(''); setPages({}); };

  useEffect(() => {
    if (!key || pages[tab] !== undefined) return;
    let cancelled = false;
    setError('');
    void (async () => {
      try {
        const response = await fetch(`${api}/api/lab/${tab}`, { headers: { Authorization: 'Bearer ' + key }, cache: 'no-store' });
        const body = await response.json().catch(() => ({})) as { html?: string; error?: string };
        if (cancelled) return;
        if (!response.ok || typeof body.html !== 'string') {
          if (response.status === 401) lock();
          setError(body.error ?? 'Couldn’t open this tool.');
          return;
        }
        const html = withDroppers(body.html);
        setPages(current => ({ ...current, [tab]: html }));
      } catch {
        if (!cancelled) setError('Couldn’t reach the server.');
      }
    })();
    return () => { cancelled = true; };
  }, [key, tab, pages]);

  const open = (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    writeStored(KEY_STORAGE, value);
    setDraft('');
    setKey(value);
  };

  const selectTab = (id: ToolId) => {
    writeStored(TAB_STORAGE, id);
    setTab(id);
  };

  return (
    <main className="mx-auto flex h-dvh max-w-6xl flex-col gap-3 px-3 py-3 text-slate-100 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <a href={import.meta.env.BASE_URL} className={button}><ArrowLeft className="h-4 w-4" aria-hidden />Watermancer</a>
        <h1 className="mr-auto text-xl font-bold">Lab</h1>
        {key && <button type="button" className={button} onClick={lock}><Lock className="h-4 w-4" aria-hidden />Lock</button>}
      </div>
      {!key && (
        <form onSubmit={open} className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-4">
          <label className="min-w-0 flex-1 text-sm font-semibold text-slate-200">Lab password
            <input type="password" autoComplete="current-password" value={draft} onChange={event => setDraft(event.target.value)}
              className="mt-1 block min-h-11 w-full rounded-xl border border-slate-600 bg-slate-950/60 px-3 text-base text-white outline-none focus:border-cyan-300" />
          </label>
          <button className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200"><KeyRound className="h-4 w-4" aria-hidden />Open</button>
        </form>
      )}
      {key && (
        <div role="group" aria-label="Lab tools" className="grid w-full max-w-full shrink-0 grid-cols-6 gap-1 rounded-xl border border-slate-700/60 bg-slate-900/40 p-1 sm:w-[64rem]">
          {TOOLS.map(tool => {
            const active = tool.id === tab;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => selectTab(tool.id)}
                aria-pressed={active}
                aria-label={tool.label}
                data-testid={`lab-tab-${tool.id}`}
                className={`inline-flex min-h-10 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-[11px] font-semibold leading-tight transition sm:flex-row sm:gap-1.5 sm:px-2 sm:text-xs ${
                  active ? `${tool.activeClass} shadow-sm` : 'border-transparent text-slate-400 hover:bg-slate-700/50 hover:text-slate-200'
                }`}
              >
                {tool.icon(active, active ? tool.iconClass : 'text-slate-500')}
                <span className="sm:hidden">{tool.short}</span>
                <span className="hidden sm:inline">{tool.label}</span>
              </button>
            );
          })}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      {key && (
        <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-950">
          {TOOLS.map(tool => pages[tool.id] !== undefined && (
            <iframe
              key={tool.id}
              title={tool.label}
              srcDoc={pages[tool.id]}
              allow="clipboard-write; web-share"
              className={`h-full w-full border-0 ${tool.id === tab ? '' : 'hidden'}`}
            />
          ))}
          {pages[tab] === undefined && !error && <p className="p-4 text-sm text-slate-400">Opening…</p>}
        </div>
      )}
    </main>
  );
}
