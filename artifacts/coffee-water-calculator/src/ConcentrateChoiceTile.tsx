import type { CSSProperties } from 'react';

type Accent = {
  foreground: string;
  soft: string;
  border: string;
};

type Bottle = {
  /** Short mark drawn on the bottle, such as "Mg", "GH" or "T". */
  badge: string;
  /** Optional readable label under the bottle, such as "MgSO₄". */
  caption?: string;
  accent: Accent;
};

function BottleGlyph({ badge, caption, accent }: Bottle) {
  const fontSize = badge.length > 2 ? 6.5 : 8.5;
  return (
    <span className="flex min-w-[34px] shrink-0 flex-col items-center gap-1" aria-hidden="true">
      <span
        className="grid h-12 w-8 place-items-center rounded-lg border bg-slate-950/70"
        style={{ borderColor: accent.border, color: accent.foreground }}
      >
        <svg viewBox="0 0 30 44" className="h-10 w-7" fill="none">
          <path d="M11 3h8v7l3 4v24a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 8 38V14l3-4V3Z" fill="currentColor" opacity=".18" />
          <path d="M11 3h8v7l3 4v24a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 8 38V14l3-4V3Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M9 21h12v15H9z" fill="currentColor" opacity=".28" />
          <path d="M9 14h12M9 21h12" stroke="currentColor" strokeWidth="1.2" opacity=".8" />
          <text x="15" y={fontSize > 7 ? 31.6 : 31} textAnchor="middle" fill="currentColor" fontSize={fontSize} fontWeight="700">{badge}</text>
        </svg>
      </span>
      {caption && (
        <span className="whitespace-nowrap text-[9px] font-semibold leading-none" style={{ color: accent.foreground }}>
          {caption}
        </span>
      )}
    </span>
  );
}

export function ConcentrateChoiceTile({
  testId,
  title,
  description,
  details,
  badge,
  accent,
  bottles,
  stacked = false,
  selected,
  onClick,
}: {
  testId: string;
  title: string;
  /** One line under the title. Ignored when `details` is given. */
  description?: string;
  /** Short facts, each kept on its own line so they never break mid-phrase. */
  details?: string[];
  badge: string;
  accent: Accent;
  /** Every bottle this choice really makes; all of them are drawn. */
  bottles?: Bottle[];
  /** Bottles above the text, for tiles that draw several bottles. */
  stacked?: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  const drawnBottles = bottles ?? [{ badge, accent }];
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
      className={`group flex min-w-0 rounded-xl border border-slate-700/70 bg-slate-950/35 px-3 py-2.5 text-left transition hover:border-slate-500/80 hover:bg-slate-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200/70 ${stacked ? 'flex-col items-start gap-2' : 'min-h-[76px] items-center gap-3'}`}
      style={style}
    >
      <span className="flex shrink-0 flex-wrap items-start gap-1" aria-hidden="true">
        {drawnBottles.map((bottle, index) => <BottleGlyph key={`${bottle.badge}-${index}`} {...bottle} />)}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-100">{title}</span>
        {details
          ? details.map(line => <span key={line} className="mt-0.5 block whitespace-nowrap text-[11px] leading-snug text-slate-400">{line}</span>)
          : description && <span className="mt-1 block text-[11px] leading-snug text-slate-400">{description}</span>}
      </span>
    </button>
  );
}
