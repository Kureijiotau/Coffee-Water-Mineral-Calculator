import { useId } from 'react';

function sparklePath(cx: number, cy: number, size: number) {
  return `M${cx} ${cy - size} Q${cx} ${cy} ${cx + size} ${cy} Q${cx} ${cy} ${cx} ${cy + size} Q${cx} ${cy} ${cx - size} ${cy} Q${cx} ${cy} ${cx} ${cy - size} Z`;
}

/**
 * The mark for the owner's signature recipes: a water drop inside a star, with a slow glow
 * and two small sparkles that twinkle in turn.
 */
export function SignatureSigil({ className = 'h-4 w-4' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 24 24"
      className={`signature-sigil shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
      data-testid="signature-sigil"
    >
      <defs>
        <linearGradient id={`${id}-star`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#67e8f9" />
        </linearGradient>
        <linearGradient id={`${id}-drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cffafe" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path
        d="M12 1.2 L15.59 7.66 L22.84 9.08 L17.8 14.49 L18.7 21.82 L12 18.7 L5.3 21.82 L6.2 14.49 L1.16 9.08 L8.41 7.66 Z"
        fill="rgba(34, 211, 238, 0.12)"
        stroke={`url(#${id}-star)`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.4 C12 8.4 9.2 11.6 9.2 13.9 A2.8 2.8 0 0 0 14.8 13.9 C14.8 11.6 12 8.4 12 8.4 Z"
        fill={`url(#${id}-drop)`}
      />
      <path d="M10.9 13.4 Q11 12.2 11.8 11.3" stroke="rgba(255,255,255,0.75)" strokeWidth="0.7" strokeLinecap="round" fill="none" />
      <path className="signature-sparkle" d={sparklePath(22.4, 2.2, 3.6)} fill="#fef3c7" />
      <path className="signature-sparkle signature-sparkle-late" d={sparklePath(1.4, 19.4, 2.9)} fill="#a5f3fc" />
    </svg>
  );
}
