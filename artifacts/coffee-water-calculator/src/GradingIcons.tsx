import type { ReactNode } from 'react';
import { FLAVOR_WHEEL_COLORS } from './coffeeGradeColors';

const soft = { fill: 'currentColor', fillOpacity: 0.2 } as const;

/** Small line drawings for the grading card's brew methods, drawn in the chip's own color. */
const ICONS: Record<string, ReactNode> = {
  // A cone dripper with a drop falling into the cup.
  'Pour-over': (
    <>
      <path d="M4.5 4.5h15" />
      <path d="M6 4.5l4 6.5h4l4-6.5" {...soft} />
      <path d="M12 13.4v.1" strokeWidth={2.4} />
      <path d="M7.5 16.5h9l-1 4.5h-7z" {...soft} />
    </>
  ),
  // A little cup on a saucer, with steam.
  Espresso: (
    <>
      <path d="M9.5 3.5c-1 1.1 1 2.1 0 3.5M13.5 3.5c-1 1.1 1 2.1 0 3.5" />
      <path d="M6 10h10v3.5a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z" {...soft} />
      <path d="M16 11.5h1.2a2 2 0 0 1 0 4H16" />
      <path d="M3.5 20.5h17" />
    </>
  ),
  // The plunger pressed into the chamber, sitting on a mug.
  AeroPress: (
    <>
      <path d="M8.5 3h7" strokeWidth={2.4} />
      <path d="M9.6 3v5M14.4 3v5" />
      <rect x="7.5" y="7" width="9" height="9" rx="1.2" {...soft} />
      <path d="M5.5 16h13" />
      <path d="M8.5 18.3h7l-.7 3h-5.6z" />
    </>
  ),
  // A French press: knob, plunger and a carafe half full.
  Immersion: (
    <>
      <circle cx="12" cy="3.3" r="1.2" />
      <path d="M12 4.5v4" />
      <rect x="7" y="8.5" width="10" height="12" rx="1.6" />
      <path d="M7.4 13h9.2v6a1.2 1.2 0 0 1-1.2 1.2H8.6a1.2 1.2 0 0 1-1.2-1.2z" fill="currentColor" fillOpacity={0.3} stroke="none" />
      <path d="M17 11h1.3a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5H17" />
    </>
  ),
  // A cupping bowl with a round spoon ready to slurp.
  Cupping: (
    <>
      <path d="M3.5 12.5h17a8.5 7.5 0 0 1-17 0z" {...soft} />
      <ellipse cx="9.5" cy="9" rx="2.4" ry="1.7" transform="rotate(-25 9.5 9)" {...soft} />
      <path d="M11.6 8l7.4-4.5" />
    </>
  ),
};

/** A ring wedge from one angle to the next, in degrees clockwise from the top. */
function wedge(from: number, to: number, outer = 10, inner = 4): string {
  const point = (angle: number, radius: number) => {
    const t = ((angle - 90) * Math.PI) / 180;
    return `${(12 + radius * Math.cos(t)).toFixed(2)} ${(12 + radius * Math.sin(t)).toFixed(2)}`;
  };
  return `M${point(from, outer)}A${outer} ${outer} 0 0 1 ${point(to, outer)}L${point(to, inner)}A${inner} ${inner} 0 0 0 ${point(from, inner)}Z`;
}

const WHEEL_STEP = 360 / FLAVOR_WHEEL_COLORS.length;

/** A tiny flavor wheel: one wedge per flavor family, in the same colors as the chips. */
export function FlavorWheelIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" data-testid="icon-flavor-wheel">
      {FLAVOR_WHEEL_COLORS.map((color, i) => (
        <path key={color} d={wedge(i * WHEEL_STEP + 1.5, (i + 1) * WHEEL_STEP - 1.5)} fill={color} />
      ))}
    </svg>
  );
}

export function BrewMethodIcon({ method, className }: { method: string; className?: string }) {
  const icon = ICONS[method];
  if (!icon) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      data-testid={`icon-brew-${method.toLowerCase()}`}
    >
      {icon}
    </svg>
  );
}
