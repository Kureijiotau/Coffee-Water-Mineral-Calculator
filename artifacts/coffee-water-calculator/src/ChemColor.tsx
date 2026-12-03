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
const SALT_NAME_PATTERN = new RegExp(`(${NAMED_SALTS.map(salt => escape(salt.name)).join('|')})`, 'g');

/** Colors every full salt name ("Magnesium Sulfate", "Sodium Bicarbonate", ...) inside a sentence. */
export function colorizeSaltNames(text: string): ReactNode {
  const parts = text.split(SALT_NAME_PATTERN);
  if (parts.length === 1) return text;
  return parts.map((part, index) => {
    const salt = index % 2 === 1 ? NAMED_SALTS.find(item => item.name === part) : undefined;
    return salt
      ? <span key={index} className="font-semibold" style={{ color: getSaltColorTokens(salt).primary }} data-salt-color={salt.id}>{part}</span>
      : part;
  });
}
