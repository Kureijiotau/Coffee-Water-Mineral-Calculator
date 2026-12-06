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

export type DropperTip = 'straight' | 'round';

export const DROPPER_TIP_LABELS: Record<DropperTip, string> = {
  straight: 'Straight tip',
  round: 'Round tip',
};

/**
 * How a bottle's drop weight was found, so a dose in drops is given with the
 * same dropper tip later. 'bottle': drops of this bottle were weighed;
 * 'dropper': the tip was weighed with water; 'default': the usual drop for the tip.
 */
export type BottleDropCalibration = {
  tip: DropperTip;
  source: 'bottle' | 'dropper' | 'default';
  /** The weighing behind it: this many drops weighed this many grams. */
  drops?: number;
  weightG?: number;
};

type Weighing = { drops: number; weightG: number };

const isWeighing = (value: Weighing | null | undefined): value is Weighing =>
  Boolean(value) && Number.isFinite(value!.drops) && value!.drops > 0 && Number.isFinite(value!.weightG) && value!.weightG > 0;

/** The calibration behind a bottle's drop: its own weighing first, then the tip's water weighing. */
export function bottleDropCalibration(
  tip: DropperTip,
  bottleWeighing?: Weighing | null,
  dropperWeighing?: Weighing | null,
): BottleDropCalibration {
  if (isWeighing(bottleWeighing)) return { tip, source: 'bottle', drops: bottleWeighing.drops, weightG: bottleWeighing.weightG };
  if (isWeighing(dropperWeighing)) return { tip, source: 'dropper', drops: dropperWeighing.drops, weightG: dropperWeighing.weightG };
  return { tip, source: 'default' };
}

const grams = (value: number) => `${Number(value.toFixed(3))} g`;

/** One line on how the drop weight was found, e.g. "Straight tip · 20 drops of this bottle weighed 1.02 g". */
export function bottleCalibrationText(bottle: Pick<BottleDraft, 'calibration' | 'dropsMeasured'>): string {
  const calibration = bottle.calibration;
  if (!calibration) return bottle.dropsMeasured ? 'Weighed drops · dropper tip not recorded' : 'Estimated drops · dropper tip not recorded';
  const tip = DROPPER_TIP_LABELS[calibration.tip];
  const weighing = calibration.drops && calibration.weightG ? `${calibration.drops} drops` : '';
  if (calibration.source === 'bottle') {
    return weighing ? `${tip} · ${weighing} of this bottle weighed ${grams(calibration.weightG!)}` : `${tip} · drops of this bottle weighed`;
  }
  if (calibration.source === 'dropper') {
    return weighing ? `${tip} · drop size from water: ${weighing} weighed ${grams(calibration.weightG!)}` : `${tip} · drop size from water`;
  }
  return `${tip} · usual drop size, not weighed`;
}

/** A few words for the recipe card, e.g. "straight tip, weighed drops". */
export function bottleCalibrationShort(bottle: Pick<BottleDraft, 'calibration' | 'dropsMeasured'>): string {
  const calibration = bottle.calibration;
  const basis = calibration
    ? calibration.source === 'bottle' ? 'weighed drops' : calibration.source === 'dropper' ? 'drops from water weighing' : 'estimated drops'
    : bottle.dropsMeasured ? 'weighed drops' : 'estimated drops';
  return calibration ? `${DROPPER_TIP_LABELS[calibration.tip].toLocaleLowerCase()}, ${basis}` : basis;
}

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
  /** The dropper tip and weighing behind `gramsPerDrop`; missing on bottles saved before it was kept. */
  calibration?: BottleDropCalibration;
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
    ...withCalibration(readBottleDropCalibration(draft.calibration)),
  };
}

const withCalibration = (calibration: BottleDropCalibration | undefined) => calibration ? { calibration } : {};

const TIPS: DropperTip[] = ['straight', 'round'];
const SOURCES: BottleDropCalibration['source'][] = ['bottle', 'dropper', 'default'];

/** A stored calibration, or nothing when it is missing or unusable; the bottle stays usable either way. */
export function readBottleDropCalibration(value: unknown): BottleDropCalibration | undefined {
  if (!isRecord(value)) return undefined;
  const { tip, source, drops, weightG } = value;
  if (typeof tip !== 'string' || !TIPS.includes(tip as DropperTip)) return undefined;
  if (typeof source !== 'string' || !SOURCES.includes(source as BottleDropCalibration['source'])) return undefined;
  const weighing = { drops, weightG } as Weighing;
  return {
    tip: tip as DropperTip,
    source: source as BottleDropCalibration['source'],
    ...(source !== 'default' && isWeighing(weighing) && weighing.drops <= 10000 && weighing.weightG <= 10000
      ? { drops: weighing.drops, weightG: weighing.weightG }
      : {}),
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
  const { name, origin, saltIds, ionMgPerG, silicaMgPerG, gramsPerDrop, dropsMeasured, calibration } = value;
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
    ...withCalibration(readBottleDropCalibration(calibration)),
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

function sameMix(a: BottleDraft, b: BottleDraft): boolean {
  return a.origin === b.origin
    && [...a.saltIds].sort().join() === [...b.saltIds].sort().join()
    && IONS.every(ion => sameNumber(a.ionMgPerG[ion.id], b.ionMgPerG[ion.id]))
    && sameNumber(a.silicaMgPerG, b.silicaMgPerG);
}

/** Bottles saved before the tip was kept match either tip. */
const sameTip = (a: BottleDraft, b: BottleDraft) => !a.calibration || !b.calibration || a.calibration.tip === b.calibration.tip;

const sameDrop = (a: BottleDraft, b: BottleDraft) => sameNumber(a.gramsPerDrop, b.gramsPerDrop)
  && a.dropsMeasured === b.dropsMeasured
  && a.calibration?.source === b.calibration?.source;

/** True when two bottles hold the same thing and drip the same drop, found the same way. */
export function sameBottleContents(a: BottleDraft, b: BottleDraft): boolean {
  return sameMix(a, b) && sameTip(a, b) && sameDrop(a, b);
}

export function findShelfBottleLike(shelf: BottleShelf, draft: BottleDraft): ShelfBottle | undefined {
  return shelf.records.find(bottle => sameBottleContents(bottle, draft));
}

/** A saved bottle of the same mix and tip whose drop weight was found differently, e.g. before weighing. */
export function findOutdatedShelfBottle(shelf: BottleShelf, draft: BottleDraft): ShelfBottle | undefined {
  if (findShelfBottleLike(shelf, draft)) return undefined;
  return shelf.records.find(bottle => sameMix(bottle, draft) && sameTip(bottle, draft));
}

/** Give a saved bottle a new drop weight and calibration; its name and contents stay. */
export function updateBottleDrop(shelf: BottleShelf, id: string, draft: BottleDraft, now: Date = new Date()): BottleShelf {
  const calibration = readBottleDropCalibration(draft.calibration);
  return {
    ...shelf,
    records: shelf.records.map(bottle => {
      if (bottle.id !== id) return bottle;
      const { calibration: _previous, ...rest } = bottle;
      return {
        ...rest,
        gramsPerDrop: draft.gramsPerDrop,
        dropsMeasured: draft.dropsMeasured,
        ...withCalibration(calibration),
        updatedAt: new Date(Math.max(now.getTime(), Date.parse(bottle.updatedAt) + 1)).toISOString(),
      };
    }),
  };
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
  const { calibration, ...contents } = draft;
  const bottle: ShelfBottle = {
    ...contents,
    id: newBottleId(),
    name: uniqueBottleName(shelf, draft.name),
    saltIds: [...draft.saltIds],
    ionMgPerG: positiveIons(draft.ionMgPerG),
    ...(draft.silicaMgPerG && draft.silicaMgPerG > 0 ? { silicaMgPerG: draft.silicaMgPerG } : {}),
    ...withCalibration(readBottleDropCalibration(calibration)),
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
