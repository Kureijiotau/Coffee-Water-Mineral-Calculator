import type { ReactNode } from 'react';
import { ION_MAP, SALTS, getSaltColorTokens, type IonId } from './waterData';

/**
 * The app's color coding in one place: a salt takes the color of its first
 * ion (its cation), and an ion name or formula takes that ion's color.
 */
export function saltColor(saltId: string): string | undefined {
  const salt = SALTS.find(item => item.id === saltId);
  return salt ? getSaltColorTokens(salt).primary : undefined;
}

export function ionColor(ionId: string): string | undefined {
  return ION_MAP[ionId as IonId]?.color.foreground;
}

export function SaltName({ saltId, children, className = '' }: { saltId: string; children?: ReactNode; className?: string }) {
  const salt = SALTS.find(item => item.id === saltId);
  return <span className={className} style={{ color: saltColor(saltId) }} data-salt-color={saltId}>
    {children ?? salt?.name ?? saltId}
  </span>;
}

export function IonName({ ionId, children, className = '', formula = false }: { ionId: string; children?: ReactNode; className?: string; formula?: boolean }) {
  const ion = ION_MAP[ionId as IonId];
  return <span className={className} style={{ color: ionColor(ionId) }} data-ion-color={ionId}>
    {children ?? (formula ? ion?.formula : ion?.name) ?? ionId}
  </span>;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAMED_SALTS = [...SALTS].sort((a, b) => b.name.length - a.name.length);

/** The word "water" (or "waters"), never inside a longer word such as "Watermancer". */
export const WATER_WORD_PATTERN = /\bwaters?\b/gi;

/** Start and end of every "water" word in a text, for the page-wide water highlight. */
export function waterWordRanges(text: string): Array<[number, number]> {
  return [...text.matchAll(WATER_WORD_PATTERN)].map(match => [match.index!, match.index! + match[0].length]);
}

/**
 * "Water" has its own color, used by nothing else: pale glacier blue with a faint glow
 * (`.water-word` in index.css). Everywhere else the page-wide highlight paints it; spans
 * like this one are for text that also needs bold or must survive a JPG export.
 */
export function WaterWord({ children = 'water', className = '' }: { children?: ReactNode; className?: string }) {
  return <span className={`water-word ${className}`.trim()} data-water-word>{children}</span>;
}

const AMOUNT_PATTERN = String.raw`\d+(?:\.\d+)?\s?(?:mg|g|mL|L)\b`;
const CHEM_TEXT_PATTERN = new RegExp(`(${NAMED_SALTS.map(salt => escape(salt.name)).join('|')}|\\bwaters?\\b|${AMOUNT_PATTERN})`, 'gi');
const AMOUNT_ONLY = new RegExp(`^${AMOUNT_PATTERN}$`);

/**
 * Colors salt names and "water" inside a sentence. With `emphasizeAmounts`, weights and
 * volumes ("8.58 g", "100 mL") are bold and brighter, and "water" is bold too, so a recipe
 * step reads at a glance.
 */
export function colorizeChemText(text: string, { emphasizeAmounts = false }: { emphasizeAmounts?: boolean } = {}): ReactNode {
  const parts = text.split(CHEM_TEXT_PATTERN);
  if (parts.length === 1) return text;
  return parts.map((part, index) => {
    if (index % 2 === 0 || !part) return part;
    const salt = NAMED_SALTS.find(item => item.name === part);
    if (salt) return <span key={index} className="font-semibold" style={{ color: getSaltColorTokens(salt).primary }} data-salt-color={salt.id}>{part}</span>;
    if (/^waters?$/i.test(part)) return <WaterWord key={index} className={emphasizeAmounts ? 'font-semibold' : ''}>{part}</WaterWord>;
    if (emphasizeAmounts && AMOUNT_ONLY.test(part)) return <strong key={index} className="font-semibold tabular-nums text-white" data-amount>{part}</strong>;
    return part;
  });
}

/** Colors every full salt name ("Magnesium Sulfate", "Sodium Bicarbonate", ...) and "water" inside a sentence. */
export function colorizeSaltNames(text: string): ReactNode {
  return colorizeChemText(text);
}
