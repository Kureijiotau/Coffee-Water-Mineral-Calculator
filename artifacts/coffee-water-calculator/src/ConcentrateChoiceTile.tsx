import type { CSSProperties } from 'react';

type Accent = {
  foreground: string;
  soft: string;
  border: string;
};

function BottleGlyph({ badge, accent }: { badge: string; accent: Accent }) {
  return (
    <span
      className="grid h-12 w-8 shrink-0 place-items-center rounded-lg border bg-slate-950/45"
      style={{ borderColor: accent.border, color: accent.foreground }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 30 44" className="h-9 w-6" fill="none">
        <path d="M11 3h8v7l3 4v24a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 8 38V14l3-4V3Z" fill="currentColor" opacity=".18" />
        <path d="M11 3h8v7l3 4v24a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 8 38V14l3-4V3Z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 23h12v12H9z" fill="currentColor" opacity=".28" />
        <path d="M9 14h12M9 23h12" stroke="currentColor" strokeWidth="1.2" opacity=".8" />
        <text x="15" y="31" textAnchor="middle" fill="currentColor" fontSize="5.5" fontWeight="700">{badge}</text>
      </svg>
    </span>
  );
}

export function ConcentrateChoiceTile({
  testId,
  title,
  description,
  badge,
  accent,
  bottles,
  selected,
  onClick,
}: {
  testId: string;
  title: string;
  description: string;
  badge: string;
  accent: Accent;
  bottles?: Array<{ badge: string; accent: Accent }>;
  selected: boolean;
  onClick: () => void;
}) {
  const visibleBottles = (bottles ?? [{ badge, accent }]).slice(0, 3);
  const hiddenBottleCount = Math.max(0, (bottles?.length ?? 1) - visibleBottles.length);
  const style: CSSProperties | undefined = selected
    ? {
      borderColor: accent.border,
      backgroundColor: accent.soft,
      boxShadow: `0 0 0 1px ${accent.border}, 0 8px 28px ${accent.soft}`,
    }
    : undefined;
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={selected}
      onClick={onClick}
      className="group flex min-h-[76px] min-w-0 items-center gap-3 rounded-xl border border-slate-700/70 bg-slate-950/35 px-3 py-2.5 text-left transition hover:border-slate-500/80 hover:bg-slate-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70"
      style={style}
    >
      <span className="flex min-w-8 shrink-0 items-center gap-0.5" aria-hidden="true">
        {visibleBottles.map((bottle, index) => (
          <BottleGlyph key={`${bottle.badge}-${index}`} badge={bottle.badge} accent={bottle.accent} />
        ))}
        {hiddenBottleCount > 0 && <span className="ml-1 text-[10px] font-semibold text-slate-400">+{hiddenBottleCount}</span>}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-100">{title}</span>
        <span className="mt-1 block text-[11px] leading-snug text-slate-400">{description}</span>
      </span>
    </button>
  );
}
