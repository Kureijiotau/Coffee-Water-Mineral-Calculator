import { ACTIVE_ION_IDS, IONS, computeGH, computeKH, type IonId } from './waterData';
import type { WaterMetadata } from './localWaters';
import { readBottleDraft, type BottleDraft } from './bottleShelf';
import {
  isValidWaterMixRecipe,
  isValidWaterMixSourceSnapshot,
  migrateWaterMixRecipe,
  migrateWaterMixSourceSnapshot,
  normalizeWaterMixSourceSnapshot,
  waterMixSourceSnapshotKey,
  WATER_MIX_FILE_KIND,
  WATER_MIXER_STORAGE_KEY,
  type WaterMixRecipe,
  type WaterMixSourceSnapshot,
} from './waterMixer';
import {
  deletionMarkerFor,
  isDeletionMarker,
  mergeSyncedCollections,
  type SyncedCollection,
} from './syncCollections';

/**
 * The Mixer pours ready-made solutions by amount: mineral waters, recipes
 * poured from a jug already made, and concentrate bottles from My bottles.
 * Whatever is left of the finished amount is topped up with 0 TDS water.
 */

export type MixerVolumeUnit = 'ml' | 'l' | 'gal';
export type BottleDoseUnit = 'drops' | 'g';
export type MixerLiquidKind = 'water' | 'recipe';

export type MixerLiquidPart = {
  id: string;
  kind: MixerLiquidKind;
  source: WaterMixSourceSnapshot;
  volumeMl: number;
};

/** A copy of the bottle as it was picked, so a blend still opens if the bottle is deleted. */
export type MixerBottle = BottleDraft & { shelfId: string };

export type MixerBottlePart = {
  id: string;
  kind: 'bottle';
  bottle: MixerBottle;
  /** The dose is kept in grams; `unit` is only how the row shows it. */
  grams: number;
  unit: BottleDoseUnit;
};

export type MixerPart = MixerLiquidPart | MixerBottlePart;

export type MixerTarget = {
  name: string;
  sourceId?: string;
  ions: Record<IonId, number>;
};

export type MixerBlendState = {
  name: string;
  finishedMl: number;
  unit: MixerVolumeUnit;
  parts: MixerPart[];
  target: MixerTarget | null;
};

export const MIXER_VOLUME_UNITS: MixerVolumeUnit[] = ['ml', 'l', 'gal'];
export const MIXER_VOLUME_UNIT_LABELS: Record<MixerVolumeUnit, string> = { ml: 'mL', l: 'L', gal: 'gal' };
const ML_PER_UNIT: Record<MixerVolumeUnit, number> = { ml: 1, l: 1000, gal: 3785.411784 };
/** One click of a pour row's − / + buttons, in the row's unit. */
export const LIQUID_STEP: Record<MixerVolumeUnit, number> = { ml: 10, l: 0.01, gal: 0.01 };
const UNIT_DECIMALS: Record<MixerVolumeUnit, number> = { ml: 1, l: 3, gal: 3 };
export const BOTTLE_GRAM_STEP = 0.1;

export const DEFAULT_FINISHED_ML = 1000;
export const MAX_FINISHED_ML = 200_000;
export const MAX_MIXER_PARTS = 40;
export const MAX_MIXER_BLENDS = 200;
export const MAX_MIXER_BLEND_NAME_LENGTH = 80;
/** Pours closer than this to the finished amount count as exactly full. */
const OVER_TOLERANCE_ML = 0.05;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const finiteNonNegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function trimNumber(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = roundTo(value, decimals);
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function emptyIons(): Record<IonId, number> {
  return Object.fromEntries(IONS.map(ion => [ion.id, 0])) as Record<IonId, number>;
}

/** Every ion, with missing or unusable readings as 0. */
function completeIons(ions: Record<string, unknown>): Record<IonId, number> {
  return Object.fromEntries(IONS.map(ion => {
    const value = ions[ion.id];
    return [ion.id, finiteNonNegative(value) ? value : 0];
  })) as Record<IonId, number>;
}

function newId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

export function emptyMixerBlendState(): MixerBlendState {
  return { name: '', finishedMl: DEFAULT_FINISHED_ML, unit: 'l', parts: [], target: null };
}

// ── Amounts ────────────────────────────────────────────────────────────────

export function mlToUnit(ml: number, unit: MixerVolumeUnit): number {
  return ml / ML_PER_UNIT[unit];
}

export function unitToMl(value: number, unit: MixerVolumeUnit): number {
  return value * ML_PER_UNIT[unit];
}

export function formatVolumeInUnit(ml: number, unit: MixerVolumeUnit): string {
  return trimNumber(mlToUnit(ml, unit), UNIT_DECIMALS[unit]);
}

/** Step a value along a grid: an off-grid value moves to the next grid line first. */
function stepOnGrid(value: number, step: number, direction: 1 | -1): number {
  const position = value / step;
  const nearest = Math.round(position);
  const onGrid = Math.abs(position - nearest) < 1e-6;
  const next = onGrid
    ? nearest + direction
    : direction > 0 ? Math.ceil(position) : Math.floor(position);
  return Math.max(0, next * step);
}

export function stepLiquidVolume(volumeMl: number, unit: MixerVolumeUnit, direction: 1 | -1): number {
  const next = stepOnGrid(mlToUnit(volumeMl, unit), LIQUID_STEP[unit], direction);
  return unitToMl(roundTo(next, UNIT_DECIMALS[unit]), unit);
}

export function bottleDoseInUnit(part: Pick<MixerBottlePart, 'grams' | 'unit' | 'bottle'>): number {
  return part.unit === 'drops' ? part.grams / part.bottle.gramsPerDrop : part.grams;
}

export function formatBottleDose(part: Pick<MixerBottlePart, 'grams' | 'unit' | 'bottle'>): string {
  return trimNumber(bottleDoseInUnit(part), part.unit === 'drops' ? 1 : 3);
}

/** Grams after one click: a whole drop, or 0.1 g. */
export function stepBottleDose(part: Pick<MixerBottlePart, 'grams' | 'unit' | 'bottle'>, direction: 1 | -1): number {
  if (part.unit === 'drops') {
    const drops = stepOnGrid(part.grams / part.bottle.gramsPerDrop, 1, direction);
    return drops * part.bottle.gramsPerDrop;
  }
  return roundTo(stepOnGrid(part.grams, BOTTLE_GRAM_STEP, direction), 3);
}

/** Grams for a dose typed in the row's unit. */
export function bottleGramsFromInput(value: number, unit: BottleDoseUnit, gramsPerDrop: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return unit === 'drops' ? value * gramsPerDrop : value;
}

// ── Parts ──────────────────────────────────────────────────────────────────

/** Picking the same water, recipe or bottle twice finds the row already there. */
export function mixerPartKey(
  part: { kind: MixerLiquidKind; source: Pick<WaterMixSourceSnapshot, 'name' | 'ions' | 'sourceId'> } | { kind: 'bottle'; bottle: Pick<MixerBottle, 'shelfId'> },
): string {
  if (part.kind === 'bottle') return `bottle:${part.bottle.shelfId}`;
  return `${part.kind}:${part.source.sourceId?.trim() || waterMixSourceSnapshotKey(part.source)}`;
}

export function newLiquidPart(kind: MixerLiquidKind, source: WaterMixSourceSnapshot, volumeMl = 0): MixerLiquidPart {
  return {
    id: newId('part'),
    kind,
    source: normalizeWaterMixSourceSnapshot(source),
    volumeMl: Math.max(0, volumeMl),
  };
}

export function newBottlePart(bottle: MixerBottle, unit: BottleDoseUnit = 'drops', grams = 0): MixerBottlePart {
  return { id: newId('part'), kind: 'bottle', bottle: { ...bottle, saltIds: [...bottle.saltIds], ionMgPerG: { ...bottle.ionMgPerG } }, grams: Math.max(0, grams), unit };
}

/** Add a part unless the same pick is already in the mix; then say which row it is. */
export function addMixerPart(
  state: MixerBlendState,
  part: MixerPart,
): { state: MixerBlendState; partId: string; added: boolean } {
  const key = mixerPartKey(part);
  const existing = state.parts.find(item => mixerPartKey(item) === key);
  if (existing) return { state, partId: existing.id, added: false };
  if (state.parts.length >= MAX_MIXER_PARTS) return { state, partId: '', added: false };
  return { state: { ...state, parts: [...state.parts, part] }, partId: part.id, added: true };
}

export function updateMixerPart(state: MixerBlendState, partId: string, update: (part: MixerPart) => MixerPart): MixerBlendState {
  return { ...state, parts: state.parts.map(part => part.id === partId ? update(part) : part) };
}

export function removeMixerPart(state: MixerBlendState, partId: string): MixerBlendState {
  return { ...state, parts: state.parts.filter(part => part.id !== partId) };
}

/**
 * Gives each bottle row the drop weight its My bottles record has now (it changes when the
 * drops are weighed and the bottle updated). A row dosed in drops keeps its drop count, so the
 * readout follows what those drops really weigh; a row dosed in grams keeps its grams.
 * Returns the same state when nothing changed.
 */
export function syncMixerBottleDrops(
  state: MixerBlendState,
  bottles: ReadonlyArray<Pick<BottleDraft, 'gramsPerDrop' | 'dropsMeasured' | 'calibration'> & { id: string }>,
): MixerBlendState {
  const byId = new Map(bottles.map(bottle => [bottle.id, bottle]));
  let changed = false;
  const parts = state.parts.map(part => {
    if (part.kind !== 'bottle') return part;
    const saved = byId.get(part.bottle.shelfId);
    if (!saved || !(saved.gramsPerDrop > 0)) return part;
    const sameDrop = saved.gramsPerDrop === part.bottle.gramsPerDrop
      && saved.dropsMeasured === part.bottle.dropsMeasured
      && JSON.stringify(saved.calibration ?? null) === JSON.stringify(part.bottle.calibration ?? null);
    if (sameDrop) return part;
    changed = true;
    const grams = part.unit === 'drops' && part.bottle.gramsPerDrop > 0
      ? part.grams / part.bottle.gramsPerDrop * saved.gramsPerDrop
      : part.grams;
    const { calibration: _previous, ...bottle } = part.bottle;
    return {
      ...part,
      grams,
      bottle: {
        ...bottle,
        gramsPerDrop: saved.gramsPerDrop,
        dropsMeasured: saved.dropsMeasured,
        ...(saved.calibration ? { calibration: saved.calibration } : {}),
      },
    };
  });
  return changed ? { ...state, parts } : state;
}

// ── The blend ──────────────────────────────────────────────────────────────

export type MixerBlendResult = {
  finishedMl: number;
  liquidMl: number;
  /** Bottle doses count toward the total as 1 g ≈ 1 mL. */
  bottleMl: number;
  usedMl: number;
  topUpMl: number;
  overMl: number;
  /** The water actually in the jug: the finished amount, or more when the parts overflow it. */
  totalMl: number;
  finalIons: Record<IonId, number>;
  finalMetadata?: WaterMetadata;
  gh: number;
  kh: number;
  /** Modeled TDS: the sum of the ion readings, not a meter reading. */
  tds: number;
  hasParts: boolean;
  /** Ready for the recipe card and Save: something poured and nothing over. */
  canFinish: boolean;
};

export function calculateMixerBlend(state: Pick<MixerBlendState, 'finishedMl' | 'parts'>): MixerBlendResult {
  const finishedMl = finiteNonNegative(state.finishedMl) ? state.finishedMl : 0;
  const ionMg = emptyIons();
  let liquidMl = 0;
  let bottleMl = 0;
  let silicaMg = 0;
  let silicaKnown = true;
  let silicaReported = false;

  for (const part of state.parts) {
    if (part.kind === 'bottle') {
      const grams = finiteNonNegative(part.grams) ? part.grams : 0;
      if (grams <= 0) continue;
      bottleMl += grams;
      for (const [ionId, mgPerG] of Object.entries(part.bottle.ionMgPerG)) {
        if (finiteNonNegative(mgPerG) && ionId in ionMg) ionMg[ionId as IonId] += grams * mgPerG;
      }
      if (part.bottle.silicaMgPerG) {
        silicaMg += grams * part.bottle.silicaMgPerG;
        silicaReported = true;
      }
      continue;
    }
    const volumeMl = finiteNonNegative(part.volumeMl) ? part.volumeMl : 0;
    if (volumeMl <= 0) continue;
    liquidMl += volumeMl;
    const liters = volumeMl / 1000;
    for (const ion of IONS) {
      const reading = part.source.ions[ion.id];
      if (finiteNonNegative(reading)) ionMg[ion.id] += reading * liters;
    }
    const silica = part.source.metadata?.silica;
    if (finiteNonNegative(silica)) {
      silicaMg += silica * liters;
      silicaReported = true;
    } else {
      silicaKnown = false;
    }
  }

  const usedMl = liquidMl + bottleMl;
  const rawOver = usedMl - finishedMl;
  const overMl = rawOver > OVER_TOLERANCE_ML ? rawOver : 0;
  const topUpMl = Math.max(0, finishedMl - usedMl);
  const totalMl = Math.max(finishedMl, usedMl);
  const totalLiters = totalMl / 1000;
  const finalIons = emptyIons();
  if (totalLiters > 0) {
    for (const ion of IONS) finalIons[ion.id] = ionMg[ion.id] / totalLiters;
  }
  const tds = IONS.reduce((sum, ion) => sum + finalIons[ion.id], 0);
  const hasParts = usedMl > 0;
  const finalMetadata: WaterMetadata | undefined = silicaKnown && silicaReported && totalLiters > 0
    ? { silica: silicaMg / totalLiters }
    : undefined;

  return {
    finishedMl,
    liquidMl,
    bottleMl,
    usedMl,
    topUpMl,
    overMl,
    totalMl,
    finalIons,
    ...(finalMetadata ? { finalMetadata } : {}),
    gh: computeGH(finalIons),
    kh: computeKH(finalIons),
    tds,
    hasParts,
    canFinish: finishedMl > 0 && hasParts && overMl === 0,
  };
}

// ── Aim for a target ───────────────────────────────────────────────────────

export type MixerTargetGap = {
  ionId: IonId;
  target: number;
  actual: number;
  /** Still needed to reach the target; 0 once reached. */
  needed: number;
  /** Above the target; 0 while below it. */
  over: number;
};

export function mixerTargetGaps(finalIons: Record<IonId, number>, targetIons: Record<IonId, number>): MixerTargetGap[] {
  return ACTIVE_ION_IDS
    .map(ionId => {
      const target = Math.max(0, targetIons[ionId] ?? 0);
      const actual = Math.max(0, finalIons[ionId] ?? 0);
      return { ionId, target, actual, needed: Math.max(0, target - actual), over: Math.max(0, actual - target) };
    })
    .filter(gap => gap.target > 0 || gap.actual > 0);
}

/**
 * How close the mix is to the target, 0–100: 100 minus the total difference
 * across ions as a share of the target's total. Null when the target is empty.
 */
export function mixerTargetCloseness(finalIons: Record<IonId, number>, targetIons: Record<IonId, number>): number | null {
  const targetTotal = ACTIVE_ION_IDS.reduce((sum, ionId) => sum + Math.max(0, targetIons[ionId] ?? 0), 0);
  if (targetTotal <= 0) return null;
  const difference = ACTIVE_ION_IDS.reduce(
    (sum, ionId) => sum + Math.abs(Math.max(0, finalIons[ionId] ?? 0) - Math.max(0, targetIons[ionId] ?? 0)),
    0,
  );
  return Math.max(0, 100 * (1 - difference / targetTotal));
}

export function mixerTargetFrom(source: Pick<WaterMixSourceSnapshot, 'name' | 'ions' | 'sourceId'>): MixerTarget {
  return {
    name: source.name.trim() || 'Target',
    ...(source.sourceId ? { sourceId: source.sourceId } : {}),
    ions: completeIons(source.ions),
  };
}

// ── Reading stored blends ──────────────────────────────────────────────────

function readSnapshot(value: unknown): WaterMixSourceSnapshot | null {
  if (!isValidWaterMixSourceSnapshot(value)) return null;
  return migrateWaterMixSourceSnapshot(normalizeWaterMixSourceSnapshot(value));
}

function readPart(value: unknown): MixerPart | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id || value.id.length > 200) return null;
  if (value.kind === 'water' || value.kind === 'recipe') {
    const source = readSnapshot(value.source);
    if (!source || !finiteNonNegative(value.volumeMl)) return null;
    return { id: value.id, kind: value.kind, source, volumeMl: value.volumeMl };
  }
  if (value.kind === 'bottle') {
    const bottleValue = value.bottle;
    const contents = readBottleDraft(bottleValue);
    if (!contents || !isRecord(bottleValue)) return null;
    const shelfId = bottleValue.shelfId;
    if (typeof shelfId !== 'string' || !shelfId || shelfId.length > 200) return null;
    if (!finiteNonNegative(value.grams) || (value.unit !== 'drops' && value.unit !== 'g')) return null;
    return { id: value.id, kind: 'bottle', bottle: { ...contents, shelfId }, grams: value.grams, unit: value.unit };
  }
  return null;
}

function readTarget(value: unknown): MixerTarget | null {
  if (!isRecord(value) || typeof value.name !== 'string' || !value.name.trim() || !isRecord(value.ions)) return null;
  const ions = value.ions;
  if (!Object.values(ions).every(finiteNonNegative)) return null;
  return {
    name: value.name.trim().slice(0, MAX_MIXER_BLEND_NAME_LENGTH),
    ...(typeof value.sourceId === 'string' && value.sourceId ? { sourceId: value.sourceId } : {}),
    ions: completeIons(ions),
  };
}

/** A blend state from storage or a file; null when it cannot be used. */
export function readMixerBlendState(value: unknown): MixerBlendState | null {
  if (!isRecord(value)) return null;
  const unit = value.unit;
  if (unit !== 'ml' && unit !== 'l' && unit !== 'gal') return null;
  if (!finiteNonNegative(value.finishedMl) || value.finishedMl > MAX_FINISHED_ML) return null;
  if (!Array.isArray(value.parts)) return null;
  const parts = value.parts.map(readPart).filter((part): part is MixerPart => part !== null).slice(0, MAX_MIXER_PARTS);
  const target = value.target === null || value.target === undefined ? null : readTarget(value.target);
  return {
    name: typeof value.name === 'string' ? value.name.slice(0, MAX_MIXER_BLEND_NAME_LENGTH) : '',
    finishedMl: value.finishedMl,
    unit,
    parts,
    target,
  };
}

// ── The mix in progress, kept on this device ───────────────────────────────

export const MIXER_DRAFT_STORAGE_KEY = 'cwm.mixerDraft';

export function loadMixerDraft(): MixerBlendState {
  try {
    const raw = localStorage.getItem(MIXER_DRAFT_STORAGE_KEY);
    if (!raw) return emptyMixerBlendState();
    return readMixerBlendState(JSON.parse(raw)) ?? emptyMixerBlendState();
  } catch {
    return emptyMixerBlendState();
  }
}

export function saveMixerDraft(state: MixerBlendState): void {
  try {
    localStorage.setItem(MIXER_DRAFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Local storage is best effort in private browsing and embedded previews.
  }
}

// ── Saved blends ───────────────────────────────────────────────────────────

export type MixerBlend = MixerBlendState & {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** Readings of the finished jug, used when the blend is poured as a recipe. */
  finalIons: Record<IonId, number>;
  finalMetadata?: WaterMetadata;
  /** Salts the old Mixer added; the readings above include them, the rows do not. */
  legacySaltTargets?: Record<string, number>;
};

export type MixerBlendCollection = SyncedCollection<MixerBlend>;

export const MIXER_BLENDS_CHANGE_EVENT = 'cwm:mixer-blends-change';

export function emptyMixerBlendCollection(): MixerBlendCollection {
  return { records: [], deletions: [] };
}

function readMetadata(value: unknown): WaterMetadata | undefined {
  if (!isRecord(value)) return undefined;
  const metadata: WaterMetadata = {};
  for (const key of ['silica', 'ph', 'tds', 'alkalinity'] as const) {
    if (finiteNonNegative(value[key])) metadata[key] = value[key];
  }
  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

export function readMixerBlend(value: unknown): MixerBlend | null {
  if (!isRecord(value)) return null;
  const { id, name, createdAt, updatedAt, finalIons, legacySaltTargets } = value;
  if (typeof id !== 'string' || !id || id.length > 200) return null;
  if (typeof name !== 'string' || !name.trim()) return null;
  if (typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return null;
  if (typeof updatedAt !== 'string' || !Number.isFinite(Date.parse(updatedAt))) return null;
  if (!isRecord(finalIons) || !Object.values(finalIons).every(finiteNonNegative)) return null;
  const state = readMixerBlendState(value);
  if (!state || !(state.finishedMl > 0)) return null;
  const finalMetadata = readMetadata(value.finalMetadata);
  const salts = isRecord(legacySaltTargets) && Object.values(legacySaltTargets).every(finiteNonNegative)
    ? legacySaltTargets as Record<string, number>
    : undefined;
  return {
    ...state,
    name: name.trim().slice(0, MAX_MIXER_BLEND_NAME_LENGTH),
    id,
    // The account hands dates back in this one form; reading them the same way keeps every device's copy identical.
    createdAt: new Date(createdAt).toISOString(),
    updatedAt: new Date(updatedAt).toISOString(),
    finalIons: completeIons(finalIons),
    ...(finalMetadata ? { finalMetadata } : {}),
    ...(salts && Object.keys(salts).length > 0 ? { legacySaltTargets: salts } : {}),
  };
}

export function readMixerBlendCollection(value: unknown): MixerBlendCollection | undefined {
  if (!isRecord(value) || !Array.isArray(value.records) || !Array.isArray(value.deletions)) return undefined;
  const records = value.records.map(readMixerBlend).filter((blend): blend is MixerBlend => blend !== null);
  const deletions = value.deletions
    .filter(isDeletionMarker)
    .map(marker => ({ id: marker.id, deletedAt: new Date(marker.deletedAt).toISOString() }));
  return {
    records: records.slice(0, MAX_MIXER_BLENDS),
    deletions: deletions.slice(0, 1000),
  };
}

/** A blend saved by the old two-water Mixer, as rows in the new one. */
export function convertLegacyMixRecipe(recipe: WaterMixRecipe): MixerBlend | null {
  const finishedMl = recipe.volumeAMl + recipe.volumeBMl;
  if (!(finishedMl > 0) || finishedMl > MAX_FINISHED_ML) return null;
  const migrated = migrateWaterMixRecipe(recipe);
  const toPart = (source: WaterMixSourceSnapshot, volumeMl: number, side: 'a' | 'b'): MixerLiquidPart => ({
    id: `${recipe.id}-${side}`,
    kind: source.sourceKind === 'saved-recipe' ? 'recipe' : 'water',
    source: normalizeWaterMixSourceSnapshot(source),
    volumeMl,
  });
  const salts = Object.fromEntries(
    Object.entries(recipe.saltTargets ?? {}).filter(([, target]) => finiteNonNegative(target) && target > 0),
  );
  return {
    id: recipe.id,
    name: recipe.name.trim().slice(0, MAX_MIXER_BLEND_NAME_LENGTH),
    createdAt: recipe.createdAt,
    updatedAt: recipe.updatedAt,
    finishedMl,
    unit: 'ml',
    parts: [
      toPart(migrated.sourceA, recipe.volumeAMl, 'a'),
      toPart(migrated.sourceB, recipe.volumeBMl, 'b'),
    ].filter(part => part.volumeMl > 0),
    target: null,
    finalIons: completeIons(migrated.finalIons),
    ...(recipe.finalMetadata ? { finalMetadata: recipe.finalMetadata } : {}),
    ...(Object.keys(salts).length > 0 ? { legacySaltTargets: salts } : {}),
  };
}

/** Blends the old two-water Mixer saved on this device, converted to the new rows. */
export function loadLegacyMixerBlends(): MixerBlendCollection {
  try {
    const raw = localStorage.getItem(WATER_MIXER_STORAGE_KEY);
    if (!raw) return emptyMixerBlendCollection();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return emptyMixerBlendCollection();
    const records = parsed
      .filter(isValidWaterMixRecipe)
      .map(convertLegacyMixRecipe)
      .filter((blend): blend is MixerBlend => blend !== null && Number.isFinite(Date.parse(blend.updatedAt)))
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, MAX_MIXER_BLENDS);
    return { records, deletions: [] };
  } catch {
    return emptyMixerBlendCollection();
  }
}

export function mergeMixerBlendCollections(first: MixerBlendCollection, second: MixerBlendCollection): MixerBlendCollection {
  return mergeSyncedCollections<MixerBlend>(first, second);
}

/**
 * Save the mix under a name. A blend with the same name is replaced, so
 * saving again after a change updates it.
 */
export function saveMixerBlend(
  collection: MixerBlendCollection,
  name: string,
  state: MixerBlendState,
  now: Date = new Date(),
): { collection: MixerBlendCollection; blend: MixerBlend; replaced: boolean } | null {
  const cleanName = name.trim().slice(0, MAX_MIXER_BLEND_NAME_LENGTH);
  const result = calculateMixerBlend(state);
  if (!cleanName || !result.canFinish) return null;
  const existing = collection.records.find(blend => blend.name.trim().toLocaleLowerCase() === cleanName.toLocaleLowerCase());
  if (!existing && collection.records.length >= MAX_MIXER_BLENDS) return null;
  const stamp = existing
    ? new Date(Math.max(now.getTime(), Date.parse(existing.updatedAt) + 1)).toISOString()
    : now.toISOString();
  const blend: MixerBlend = {
    id: existing?.id ?? newId('blend'),
    name: cleanName,
    createdAt: existing?.createdAt ?? stamp,
    updatedAt: stamp,
    finishedMl: state.finishedMl,
    unit: state.unit,
    parts: state.parts.filter(part => part.kind === 'bottle' ? part.grams > 0 : part.volumeMl > 0),
    target: state.target,
    finalIons: { ...result.finalIons },
    ...(result.finalMetadata ? { finalMetadata: { ...result.finalMetadata } } : {}),
  };
  const records = [...collection.records.filter(item => item.id !== blend.id), blend]
    .sort((a, b) => a.id.localeCompare(b.id));
  return {
    collection: { records, deletions: collection.deletions.filter(marker => marker.id !== blend.id) },
    blend,
    replaced: Boolean(existing),
  };
}

export function deleteMixerBlend(collection: MixerBlendCollection, id: string, now: Date = new Date()): MixerBlendCollection {
  const blend = collection.records.find(item => item.id === id);
  if (!blend) return collection;
  return {
    records: collection.records.filter(item => item.id !== id),
    deletions: [...collection.deletions.filter(marker => marker.id !== id), deletionMarkerFor(blend, now)],
  };
}

/** The rows of a saved blend, ready to keep mixing. */
export function mixerBlendStateFrom(blend: MixerBlend): MixerBlendState {
  return {
    name: blend.name,
    finishedMl: blend.finishedMl,
    unit: blend.unit,
    parts: blend.parts.map(part => ({ ...part })),
    target: blend.target,
  };
}

/** A saved blend poured as a recipe from its jug. */
export function mixerBlendSource(blend: MixerBlend): WaterMixSourceSnapshot & { id: string; provenance: string } {
  return {
    id: `mixer-blend:${blend.id}`,
    name: blend.name,
    sourceKind: 'saved-recipe',
    sourceId: `mixer-blend:${blend.id}`,
    provenance: 'Saved Mixer blend',
    ions: { ...blend.finalIons },
    ...(blend.finalMetadata ? { metadata: { ...blend.finalMetadata } } : {}),
  };
}

// ── Recipe card file ───────────────────────────────────────────────────────

export const MIXER_FILE_VERSION = 2;

export function serializeMixerBlendFile(state: MixerBlendState, result: MixerBlendResult): string {
  return JSON.stringify({
    kind: WATER_MIX_FILE_KIND,
    version: MIXER_FILE_VERSION,
    name: state.name.trim() || 'Mixer blend',
    finishedMl: state.finishedMl,
    unit: state.unit,
    parts: state.parts.filter(part => part.kind === 'bottle' ? part.grams > 0 : part.volumeMl > 0),
    target: state.target,
    finalIons: { ...result.finalIons },
    ...(result.finalMetadata ? { finalMetadata: { ...result.finalMetadata } } : {}),
  });
}

/** A Mixer card file (version 2) as a blend to restore; null for any other file. */
export function parseMixerBlendFile(payload: unknown): MixerBlendState | null {
  if (!isRecord(payload) || payload.kind !== WATER_MIX_FILE_KIND || payload.version !== MIXER_FILE_VERSION) return null;
  const state = readMixerBlendState(payload);
  return state && state.parts.length > 0 ? state : null;
}

/** An old two-water Mixer file or shared card, as rows in the new Mixer. */
export function legacyMixToState(input: {
  name: string;
  sourceA: WaterMixSourceSnapshot;
  sourceB: WaterMixSourceSnapshot;
  volumeAMl: number;
  volumeBMl: number;
}): MixerBlendState | null {
  const finishedMl = input.volumeAMl + input.volumeBMl;
  if (!(finishedMl > 0) || finishedMl > MAX_FINISHED_ML) return null;
  const toPart = (source: WaterMixSourceSnapshot, volumeMl: number) =>
    newLiquidPart(source.sourceKind === 'saved-recipe' ? 'recipe' : 'water', migrateWaterMixSourceSnapshot(source), volumeMl);
  return {
    name: input.name.trim().slice(0, MAX_MIXER_BLEND_NAME_LENGTH),
    finishedMl,
    unit: 'ml',
    parts: [toPart(input.sourceA, input.volumeAMl), toPart(input.sourceB, input.volumeBMl)].filter(part => part.volumeMl > 0),
    target: null,
  };
}
