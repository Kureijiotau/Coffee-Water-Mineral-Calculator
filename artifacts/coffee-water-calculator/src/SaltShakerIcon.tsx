import { ionColor } from './ChemColor';

function crystal(cx: number, cy: number, half: number): string {
  return `M${cx} ${cy - half}L${cx + half} ${cy}L${cx} ${cy + half}L${cx - half} ${cy}Z`;
}

/**
 * A glass salt shaker with a domed, holed cap, half full, and three crystals tumbling
 * beside it in the magnesium, calcium and sodium colors. Drawn in the app's thin-line style.
 */
export function SaltShakerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className} data-testid="icon-salt-shaker">
      <path d="M7 6.2V5.1a4 2.7 0 0 1 8 0v1.1z" fill="currentColor" fillOpacity={0.18} stroke="currentColor" strokeWidth={1.15} strokeLinejoin="round" />
      <circle cx="9.5" cy="4.6" r="0.5" fill="currentColor" />
      <circle cx="11" cy="4" r="0.5" fill="currentColor" />
      <circle cx="12.5" cy="4.6" r="0.5" fill="currentColor" />
      <path d="M6.5 6.2h9" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" />
      <path d="M7.25 11.2h7.5l.35 4.4a1.6 1.6 0 0 1-1.6 1.75H8.5a1.6 1.6 0 0 1-1.6-1.75z" fill="currentColor" fillOpacity={0.28} />
      <path d="M7.4 6.2 6.75 15.6a2 2 0 0 0 2 2.15h4.5a2 2 0 0 0 2-2.15L14.6 6.2" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9.2" cy="14.2" r="0.4" fill="currentColor" fillOpacity={0.8} />
      <circle cx="11.6" cy="15.4" r="0.4" fill="currentColor" fillOpacity={0.8} />
      <circle cx="12.9" cy="13.1" r="0.4" fill="currentColor" fillOpacity={0.8} />
      <path d={crystal(3.6, 4.2, 1.05)} fill={ionColor('magnesium')} />
      <path d={crystal(2.4, 8.5, 0.9)} fill={ionColor('calcium')} />
      <path d={crystal(4, 12.2, 0.8)} fill={ionColor('sodium')} />
    </svg>
  );
}
