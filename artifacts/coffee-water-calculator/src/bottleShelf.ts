import { IONS, SALTS, computeIonTotals, type IonId } from './waterData';
import {
  deletionMarkerFor,
  isDeletionMarker,
  mergeSyncedCollections,
  type SyncedCollection,
} from './syncCollections';

/**
 * "My bottles": concentrate bottles the user has made, saved from the
 * Concentrates tab so the Mixer can dose them. A bottle stores what one gram of
 * it holds, so drops and grams convert through its drop weight.
 */

export type BottleOrigin = 'diy-recipe' | 'diy-single' | 'lotus' | 'peak-kitchen';

export const BOTTLE_ORIGIN_LABELS: Record<BottleOrigin, string> = {
  'diy-recipe': 'DIY recipe',
  'diy-single': 'DIY single salt',
  lotus: 'Lotus drops',
  'peak-kitchen': 'Peak Kitchen',
};

export type ShelfBottle = {
  id: string;
  name: string;
  origin: BottleOrigin;
  /** Salts dissolved in the bottle, for names and colors. */
  saltIds: string[];
  /** Milligrams of each ion in one gram of the bottle. */
  ionMgPerG: Partial<Record<IonId, number>>;
  /** Milligrams of silica (SiO₂) in one gram of the bottle; not an ion. */
  silicaMgPerG?: number;
  /** Weight of one drop from the bottle's dropper. */
  gramsPerDrop: number;
  /** True when the drop weight was measured from this bottle, not estimated. */
  dropsMeasured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BottleDraft = Omit<ShelfBottle, 'id' | 'createdAt' | 'updatedAt'>;

export type BottleShelf = SyncedCollection<ShelfBottle>;

export const MAX_SHELF_BOTTLES = 200;
export const MAX_BOTTLE_NAME_LENGTH = 80;

const ORIGINS = Object.keys(BOTTLE_ORIGIN_LABELS) as BottleOrigin[];
const ION_IDS = new Set<string>(IONS.map(ion => ion.id));
const SALT_IDS = new Set(SALTS.map(salt => salt.id));

export function emptyBottleShelf(): BottleShelf {
  return { records: [], deletions: [] };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const finiteNonNegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Ion milligrams in each gram of a bottle made from these salts. */
export function ionMgPerGramFromSalts(
  salts: Array<{ saltId: string; formIdx: number; physicalMassMg: number }>,
  totalStockMassG: number,
): Partial<Record<IonId, number>> {
  if (!Number.isFinite(totalStockMassG) || totalStockMassG <= 0) return {};
  const anhydrousMgPerG: Record<string, number> = {};
  for (const entry of salts) {
    const salt = SALTS.find(item => item.id === entry.saltId);
    if (!salt || !Number.isFinite(entry.physicalMassMg) || entry.physicalMassMg <= 0) continue;
    const form = salt.hydrationForms[entry.formIdx]
      ?? salt.hydrationForms[salt.defaultFormIdx ?? 0]
      ?? salt.hydrationForms[0];
    if (!form) continue;
    const anhydrousMg = entry.physicalMassMg * salt.anhydrousMass / form.molarMass;
    anhydrousMgPerG[salt.id] = (anhydrousMgPerG[salt.id] ?? 0) + anhydrousMg / totalStockMassG;
  }
  // computeIonTotals is linear, so salt mg per gram gives ion mg per gram.
  return positiveIons(computeIonTotals(anhydrousMgPerG, {}, 1));
}

/** Ion milligrams in each gram of a bottle described per drop. */
export function ionMgPerGramFromDrop(
  ionsMgPerDrop: Partial<Record<IonId, number>>,
  gramsPerDrop: number,
): Partial<Record<IonId, number>> {
  if (!Number.isFinite(gramsPerDrop) || gramsPerDrop <= 0) return {};
  return positiveIons(Object.fromEntries(
    Object.entries(ionsMgPerDrop).map(([id, mg]) => [id, (mg ?? 0) / gramsPerDrop]),
  ));
}

function positiveIons(ions: Partial<Record<string, number>>): Partial<Record<IonId, number>> {
  return Object.fromEntries(
    Object.entries(ions).filter((entry): entry is [IonId, number] =>
      ION_IDS.has(entry[0]) && typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0),
  ) as Partial<Record<IonId, number>>;
}

/** A bottle ready to save, or nothing while the bottle holds nothing yet. */
export function shelfDraft(draft: BottleDraft): BottleDraft | undefined {
  const ionMgPerG = positiveIons(draft.ionMgPerG);
  const silicaMgPerG = draft.silicaMgPerG !== undefined && Number.isFinite(draft.silicaMgPerG) && draft.silicaMgPerG > 0
    ? draft.silicaMgPerG
    : undefined;
  if (Object.keys(ionMgPerG).length === 0 && silicaMgPerG === undefined) return undefined;
  if (!Number.isFinite(draft.gramsPerDrop) || draft.gramsPerDrop <= 0 || draft.gramsPerDrop > 1) return undefined;
  return {
    name: draft.name.trim().slice(0, MAX_BOTTLE_NAME_LENGTH) || 'Bottle',
    origin: draft.origin,
    saltIds: draft.saltIds.filter(saltId => SALT_IDS.has(saltId)),
    ionMgPerG,
    ...(silicaMgPerG !== undefined ? { silicaMgPerG } : {}),
    gramsPerDrop: draft.gramsPerDrop,
    dropsMeasured: draft.dropsMeasured,
  };
}

export function readShelfBottle(value: unknown): ShelfBottle | null {
  if (!isRecord(value)) return null;
  const { id, createdAt, updatedAt } = value;
  if (typeof id !== 'string' || !id || id.length > 200) return null;
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return null;
  if (typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt))) return null;
  const contents = readBottleDraft(value);
  return contents ? { id, ...contents, createdAt, updatedAt } : null;
}

/** What a bottle holds, read from storage or a file; null when any part is unusable. */
export function readBottleDraft(value: unknown): BottleDraft | null {
  if (!isRecord(value)) return null;
  const { name, origin, saltIds, ionMgPerG, silicaMgPerG, gramsPerDrop, dropsMeasured } = value;
  if (typeof name !== 'string' || !name.trim() || name.length > MAX_BOTTLE_NAME_LENGTH) return null;
  if (typeof origin !== 'string' || !ORIGINS.includes(origin as BottleOrigin)) return null;
  if (!Array.isArray(saltIds) || saltIds.length > 20 || !saltIds.every(saltId => typeof saltId === 'string' && SALT_IDS.has(saltId))) return null;
  if (!isRecord(ionMgPerG)) return null;
  const ions: Partial<Record<IonId, number>> = {};
  for (const [ionId, mg] of Object.entries(ionMgPerG)) {
    if (!ION_IDS.has(ionId) || !finiteNonNegative(mg)) return null;
    if (mg > 0) ions[ionId as IonId] = mg;
  }
  if (silicaMgPerG !== undefined && !finiteNonNegative(silicaMgPerG)) return null;
  if (typeof gramsPerDrop !== 'number' || !Number.isFinite(gramsPerDrop) || gramsPerDrop <= 0 || gramsPerDrop > 1) return null;
  if (typeof dropsMeasured !== 'boolean') return null;
  return {
    name,
    origin: origin as BottleOrigin,
    saltIds: [...saltIds] as string[],
    ionMgPerG: ions,
    ...(typeof silicaMgPerG === 'number' && silicaMgPerG > 0 ? { silicaMgPerG } : {}),
    gramsPerDrop,
    dropsMeasured,
  };
}

/** Keep the valid bottles and deletions; an unreadable shelf reads as missing. */
export function readBottleShelf(value: unknown): BottleShelf | undefined {
  if (!isRecord(value) || !Array.isArray(value.records) || !Array.isArray(value.deletions)) return undefined;
  const records = value.records.map(readShelfBottle).filter((bottle): bottle is ShelfBottle => bottle !== null);
  const deletions = value.deletions.filter(isDeletionMarker).map(marker => ({ id: marker.id, deletedAt: marker.deletedAt }));
  return {
    records: records.slice(0, MAX_SHELF_BOTTLES),
    deletions: deletions.slice(0, 1000),
  };
}

/** Merge two copies of the shelf bottle by bottle, so neither device loses a save. */
export function mergeBottleShelves(
  first: BottleShelf | undefined,
  second: BottleShelf | undefined,
): BottleShelf | undefined {
  if (!first) return second;
  if (!second) return first;
  return mergeSyncedCollections(first, second);
}

const sameNumber = (a: number | undefined, b: number | undefined) =>
  Math.abs((a ?? 0) - (b ?? 0)) <= Math.max(1e-9, Math.abs(a ?? 0) * 1e-6);

/** True when two bottles hold the same thing and drip the same drop. */
export function sameBottleContents(a: BottleDraft, b: BottleDraft): boolean {
  return a.origin === b.origin
    && [...a.saltIds].sort().join() === [...b.saltIds].sort().join()
    && IONS.every(ion => sameNumber(a.ionMgPerG[ion.id], b.ionMgPerG[ion.id]))
    && sameNumber(a.silicaMgPerG, b.silicaMgPerG)
    && sameNumber(a.gramsPerDrop, b.gramsPerDrop);
}

export function findShelfBottleLike(shelf: BottleShelf, draft: BottleDraft): ShelfBottle | undefined {
  return shelf.records.find(bottle => sameBottleContents(bottle, draft));
}

function uniqueBottleName(shelf: BottleShelf, wanted: string): string {
  const base = wanted.trim().slice(0, MAX_BOTTLE_NAME_LENGTH - 4) || 'Bottle';
  const taken = new Set(shelf.records.map(bottle => bottle.name.trim().toLocaleLowerCase()));
  if (!taken.has(base.toLocaleLowerCase())) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base} ${n}`;
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate;
  }
}

function newBottleId(): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `bottle-${random}`;
}

/** Add a bottle unless the shelf already holds one with the same contents. */
export function addBottle(
  shelf: BottleShelf,
  draft: BottleDraft,
  now: Date = new Date(),
): { shelf: BottleShelf; bottle: ShelfBottle; added: boolean } {
  const existing = findShelfBottleLike(shelf, draft);
  if (existing) return { shelf, bottle: existing, added: false };
  if (shelf.records.length >= MAX_SHELF_BOTTLES) throw new Error('The shelf is full.');
  const stamp = now.toISOString();
  const bottle: ShelfBottle = {
    ...draft,
    id: newBottleId(),
    name: uniqueBottleName(shelf, draft.name),
    saltIds: [...draft.saltIds],
    ionMgPerG: positiveIons(draft.ionMgPerG),
    ...(draft.silicaMgPerG && draft.silicaMgPerG > 0 ? { silicaMgPerG: draft.silicaMgPerG } : {}),
    createdAt: stamp,
    updatedAt: stamp,
  };
  const records = [...shelf.records, bottle].sort((a, b) => a.id.localeCompare(b.id));
  return { shelf: { ...shelf, records }, bottle, added: true };
}

export function renameBottle(shelf: BottleShelf, id: string, name: string, now: Date = new Date()): BottleShelf {
  const trimmed = name.trim().slice(0, MAX_BOTTLE_NAME_LENGTH);
  if (!trimmed) return shelf;
  return {
    ...shelf,
    records: shelf.records.map(bottle => bottle.id === id && bottle.name !== trimmed
      ? { ...bottle, name: trimmed, updatedAt: new Date(Math.max(now.getTime(), Date.parse(bottle.updatedAt) + 1)).toISOString() }
      : bottle),
  };
}

export function removeBottle(shelf: BottleShelf, id: string, now: Date = new Date()): BottleShelf {
  const bottle = shelf.records.find(item => item.id === id);
  if (!bottle) return shelf;
  return {
    records: shelf.records.filter(item => item.id !== id),
    deletions: [...shelf.deletions.filter(marker => marker.id !== id), deletionMarkerFor(bottle, now)],
  };
}

export function sortedShelfBottles(shelf: BottleShelf): ShelfBottle[] {
  return [...shelf.records].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}
