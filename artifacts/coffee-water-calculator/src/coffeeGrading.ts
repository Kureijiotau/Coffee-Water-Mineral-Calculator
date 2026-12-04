import { getAccountSyncStorageKey, notifyAccountSyncLocalChange } from './accountSyncStorage';

/**
 * Coffee grades live under the storage key and account-sync fields first used
 * for water tastings, so the account database needs no new column.
 */
export const COFFEE_GRADE_STORAGE_KEY = 'cwm.waterTastings.v1';

/** The eight sections of the SCA Coffee Value Assessment affective form, in card order. */
export const CVA_SECTIONS = [
  { id: 'fragrance', label: 'Fragrance' },
  { id: 'aroma', label: 'Aroma' },
  { id: 'flavor', label: 'Flavor' },
  { id: 'aftertaste', label: 'Aftertaste' },
  { id: 'acidity', label: 'Acidity' },
  { id: 'sweetness', label: 'Sweetness' },
  { id: 'mouthfeel', label: 'Mouthfeel' },
  { id: 'overall', label: 'Overall' },
] as const;

export type CvaSectionId = typeof CVA_SECTIONS[number]['id'];
export type CvaScores = Record<CvaSectionId, number>;

/** The form's "impression of quality" words for 1 to 9. */
export const CVA_QUALITY_WORDS = [
  'Extremely low',
  'Very low',
  'Moderately low',
  'Slightly low',
  'Neither high nor low',
  'Slightly high',
  'Moderately high',
  'Very high',
  'Extremely high',
] as const;

export const CVA_DEFECTS = [
  { id: 'moldy', label: 'Moldy' },
  { id: 'phenolic', label: 'Phenolic' },
  { id: 'potato', label: 'Potato' },
] as const;

export type CvaDefectId = typeof CVA_DEFECTS[number]['id'];

export interface CvaFlavorTag {
  id: string;
  label: string;
  children?: readonly { id: string; label: string }[];
}

/** The flavor check-all-that-apply list from the CVA descriptive form, in form order. */
export const CVA_FLAVOR_TAGS: readonly CvaFlavorTag[] = [
  { id: 'floral', label: 'Floral' },
  {
    id: 'fruity',
    label: 'Fruity',
    children: [
      { id: 'berry', label: 'Berry' },
      { id: 'dried-fruit', label: 'Dried fruit' },
      { id: 'citrus-fruit', label: 'Citrus fruit' },
    ],
  },
  {
    id: 'sour-fermented',
    label: 'Sour / fermented',
    children: [
      { id: 'sour', label: 'Sour' },
      { id: 'fermented', label: 'Fermented' },
    ],
  },
  { id: 'green-vegetative', label: 'Green / vegetative' },
  {
    id: 'other',
    label: 'Other',
    children: [
      { id: 'chemical', label: 'Chemical' },
      { id: 'musty-earthy', label: 'Musty / earthy' },
      { id: 'woody', label: 'Woody' },
    ],
  },
  {
    id: 'roasted',
    label: 'Roasted',
    children: [
      { id: 'cereal', label: 'Cereal' },
      { id: 'burnt', label: 'Burnt' },
      { id: 'tobacco', label: 'Tobacco' },
    ],
  },
  {
    id: 'nutty-cocoa',
    label: 'Nutty / cocoa',
    children: [
      { id: 'nutty', label: 'Nutty' },
      { id: 'cocoa', label: 'Cocoa' },
    ],
  },
  { id: 'spice', label: 'Spice' },
  {
    id: 'sweet',
    label: 'Sweet',
    children: [
      { id: 'vanilla', label: 'Vanilla / vanillin' },
      { id: 'brown-sugar', label: 'Brown sugar' },
    ],
  },
];

const FLAVOR_TAG_LABELS = new Map<string, string>(
  CVA_FLAVOR_TAGS.flatMap(tag => [
    [tag.id, tag.label] as const,
    ...(tag.children ?? []).map(child => [child.id, child.label] as const),
  ]),
);

export function flavorTagLabel(id: string): string {
  return FLAVOR_TAG_LABELS.get(id) ?? id;
}

export const BREW_METHODS = ['Pour-over', 'Espresso', 'AeroPress', 'Immersion', 'Cupping'] as const;

/** Every slider starts here, so a fresh card already shows 79. */
export const CVA_START_SCORE = 5;
const CVA_DEFECT_PENALTY = 4;

export function createStartingScores(): CvaScores {
  return Object.fromEntries(
    CVA_SECTIONS.map(({ id }) => [id, CVA_START_SCORE]),
  ) as CvaScores;
}

/**
 * SCA-104 section 5.5: 0.65625 times the sum of the eight scores, plus 52.75,
 * minus 4 for a defective cup, rounded to the nearest 0.25. All 5s give 79 and
 * all 9s give 100. With a single cup there is no non-uniform cup to count: a
 * defective lone cup is every cup, so only the defect penalty applies.
 */
export function cvaScore(scores: CvaScores, defect?: CvaDefectId): number {
  const sum = CVA_SECTIONS.reduce((total, { id }) => total + scores[id], 0);
  const raw = 0.65625 * sum + 52.75 - (defect ? CVA_DEFECT_PENALTY : 0);
  return Math.round(raw * 4) / 4;
}

export interface CoffeeGradeWater {
  sourceId: string;
  name: string;
}

export interface CoffeeGradeCoffee {
  name?: string;
  brewMethod?: string;
}

export interface CoffeeGradeDraft {
  coffee: CoffeeGradeCoffee;
  scores: CvaScores;
  defect?: CvaDefectId;
  flavorTags: string[];
  water?: CoffeeGradeWater;
  notes?: string;
}

export interface CoffeeGrade extends CoffeeGradeDraft {
  id: string;
  scoringVersion: 3;
  createdAt: string;
  updatedAt: string;
}

export interface CoffeeGradeDeletionMarker {
  id: string;
  deletedAt: string;
}

export interface CoffeeGradeCollection {
  records: CoffeeGrade[];
  deletions: CoffeeGradeDeletionMarker[];
}

export type CoffeeGradeStorageError =
  | 'unavailable'
  | 'invalid-data'
  | 'invalid-records'
  | 'changed-data'
  | 'write-failed';

export type CoffeeGradeCollectionLoadResult =
  | { ok: true; collection: CoffeeGradeCollection }
  | { ok: false; error: CoffeeGradeStorageError };

export type CoffeeGradeSaveResult =
  | { ok: true }
  | { ok: false; error: CoffeeGradeStorageError };

export interface CoffeeGradeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const COLLECTION_VERSION = 2;
// The account API's limits; a longer value would make the whole sync fail.
export const COFFEE_TEXT_LIMIT = 200;
const WATER_TEXT_LIMIT = 500;
export const NOTES_LIMIT = 2000;
const ID_LIMIT = 200;
const TAG_LIMIT = 100;

const SECTION_IDS = new Set<string>(CVA_SECTIONS.map(section => section.id));
const DEFECT_IDS = new Set<string>(CVA_DEFECTS.map(defect => defect.id));
const COFFEE_FIELDS = new Set(['name', 'brewMethod']);
const WATER_FIELDS = new Set(['sourceId', 'name']);

function resolveStorage(storage?: CoffeeGradeStorage): CoffeeGradeStorage | null {
  if (storage) return storage;
  try {
    if (typeof localStorage === 'undefined') return null;
    return {
      getItem: key => localStorage.getItem(getAccountSyncStorageKey(key)),
      setItem: (key, value) => localStorage.setItem(getAccountSyncStorageKey(key), value),
    };
  } catch {
    return null;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim() !== '' && value.length <= limit;
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isValidScores(value: unknown): value is CvaScores {
  if (!isObject(value)) return false;
  const entries = Object.entries(value);
  return entries.length === CVA_SECTIONS.length
    && entries.every(([key, score]) => (
      SECTION_IDS.has(key)
      && typeof score === 'number'
      && Number.isInteger(score)
      && score >= 1
      && score <= 9
    ));
}

function isValidCoffee(value: unknown): value is CoffeeGradeCoffee {
  return isObject(value) && Object.entries(value).every(([key, field]) => (
    COFFEE_FIELDS.has(key) && isText(field, COFFEE_TEXT_LIMIT)
  ));
}

function isValidWater(value: unknown): value is CoffeeGradeWater {
  return isObject(value)
    && Object.keys(value).every(key => WATER_FIELDS.has(key))
    && isText(value.sourceId, WATER_TEXT_LIMIT)
    && isText(value.name, WATER_TEXT_LIMIT);
}

function isValidGrade(value: unknown): value is CoffeeGrade {
  return isObject(value)
    && value.scoringVersion === 3
    && isText(value.id, ID_LIMIT)
    && isDate(value.createdAt)
    && isDate(value.updatedAt)
    && isValidCoffee(value.coffee)
    && isValidScores(value.scores)
    && (value.defect === undefined || (typeof value.defect === 'string' && DEFECT_IDS.has(value.defect)))
    && Array.isArray(value.flavorTags)
    && value.flavorTags.length <= TAG_LIMIT
    && value.flavorTags.every(tag => typeof tag === 'string' && FLAVOR_TAG_LABELS.has(tag))
    && new Set(value.flavorTags).size === value.flavorTags.length
    && (value.water === undefined || isValidWater(value.water))
    && (value.notes === undefined || isText(value.notes, NOTES_LIMIT));
}

function isValidRecordList(value: unknown): value is CoffeeGrade[] {
  if (!Array.isArray(value) || !value.every(isValidGrade)) return false;
  return new Set(value.map(record => record.id)).size === value.length;
}

function isValidDeletionMarkerList(value: unknown): value is CoffeeGradeDeletionMarker[] {
  if (!Array.isArray(value)) return false;
  if (!value.every(marker => isObject(marker) && isText(marker.id, ID_LIMIT) && isDate(marker.deletedAt))) {
    return false;
  }
  return new Set(value.map(marker => marker.id)).size === value.length;
}

function isValidCollection(value: unknown): value is CoffeeGradeCollection {
  return isObject(value)
    && isValidRecordList(value.records)
    && isValidDeletionMarkerList(value.deletions);
}

/** Water tastings (both earlier formats) were deleted for good on this day. */
const WATER_TASTINGS_RETIRED_AT = Date.parse('2026-12-04T00:00:00.000Z');

/**
 * Turns every water tasting from the retired formats into a deletion marker, so
 * the deletion spreads to the account and every device through the normal
 * merge. A marker is dated just after the tasting's last edit, and never before
 * the retirement day, so every device makes the very same marker.
 */
export function retireWaterTastings(
  records: readonly unknown[],
  deletions: readonly CoffeeGradeDeletionMarker[],
): { records: unknown[]; deletions: CoffeeGradeDeletionMarker[]; retired: number } {
  const kept: unknown[] = [];
  const markers = new Map(deletions.map(marker => [marker.id, marker]));
  let retired = 0;
  for (const record of records) {
    if (!isObject(record) || record.scoringVersion === 3 || typeof record.id !== 'string') {
      kept.push(record);
      continue;
    }
    const editedAt = typeof record.updatedAt === 'string' ? Date.parse(record.updatedAt) : NaN;
    const deletedAt = Math.max(
      WATER_TASTINGS_RETIRED_AT,
      Number.isFinite(editedAt) ? editedAt + 1 : 0,
    );
    const previous = markers.get(record.id);
    if (!previous || Date.parse(previous.deletedAt) < deletedAt) {
      markers.set(record.id, { id: record.id, deletedAt: new Date(deletedAt).toISOString() });
    }
    retired += 1;
  }
  return { records: kept, deletions: [...markers.values()], retired };
}

function serializeCollection(collection: CoffeeGradeCollection): string {
  return JSON.stringify({
    version: COLLECTION_VERSION,
    records: collection.records,
    deletions: collection.deletions,
  });
}

export function loadCoffeeGradeCollection(
  storage?: CoffeeGradeStorage,
): CoffeeGradeCollectionLoadResult {
  const target = resolveStorage(storage);
  if (!target) return { ok: false, error: 'unavailable' };

  let raw: string | null;
  try {
    raw = target.getItem(COFFEE_GRADE_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'unavailable' };
  }
  if (raw === null) return { ok: true, collection: { records: [], deletions: [] } };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return { ok: false, error: 'invalid-data' };
  }

  // The first water tasting format stored a bare list.
  const stored = Array.isArray(parsed)
    ? { records: parsed, deletions: [] }
    : isObject(parsed)
      && parsed.version === COLLECTION_VERSION
      && Array.isArray(parsed.records)
      && isValidDeletionMarkerList(parsed.deletions)
      ? { records: parsed.records, deletions: parsed.deletions }
      : null;
  if (!stored) return { ok: false, error: 'invalid-data' };

  const kept = retireWaterTastings(stored.records, stored.deletions);
  const collection = { records: kept.records, deletions: kept.deletions };
  if (!isValidCollection(collection)) return { ok: false, error: 'invalid-data' };
  if (kept.retired > 0) {
    try {
      target.setItem(COFFEE_GRADE_STORAGE_KEY, serializeCollection(collection));
    } catch {
      // The tastings stay hidden and are written away at the next save.
    }
  }
  return { ok: true, collection };
}

export function saveCoffeeGradeCollection(
  collection: CoffeeGradeCollection,
  expectedCollection: CoffeeGradeCollection,
  storage?: CoffeeGradeStorage,
  notifyLocalChange = storage === undefined,
): CoffeeGradeSaveResult {
  if (!isValidCollection(collection) || !isValidCollection(expectedCollection)) {
    return { ok: false, error: 'invalid-records' };
  }
  const target = resolveStorage(storage);
  if (!target) return { ok: false, error: 'unavailable' };

  const current = loadCoffeeGradeCollection(target);
  if (!current.ok) return current;
  if (JSON.stringify(current.collection) !== JSON.stringify(expectedCollection)) {
    return { ok: false, error: 'changed-data' };
  }

  try {
    target.setItem(COFFEE_GRADE_STORAGE_KEY, serializeCollection(collection));
    if (notifyLocalChange) notifyAccountSyncLocalChange();
    return { ok: true };
  } catch {
    return { ok: false, error: 'write-failed' };
  }
}

export function replaceCoffeeGradeCollection(
  collection: CoffeeGradeCollection,
  storage?: CoffeeGradeStorage,
  notifyLocalChange = storage === undefined,
): CoffeeGradeSaveResult {
  const current = loadCoffeeGradeCollection(storage);
  if (!current.ok) return current;
  return saveCoffeeGradeCollection(collection, current.collection, storage, notifyLocalChange);
}

function trimmed(value: string | undefined, limit: number): string | undefined {
  const text = value?.trim().slice(0, limit).trim();
  return text ? text : undefined;
}

function normalizeDraft(draft: CoffeeGradeDraft): CoffeeGradeDraft {
  const name = trimmed(draft.coffee.name, COFFEE_TEXT_LIMIT);
  const brewMethod = trimmed(draft.coffee.brewMethod, COFFEE_TEXT_LIMIT);
  const waterName = trimmed(draft.water?.name, WATER_TEXT_LIMIT);
  const notes = trimmed(draft.notes, NOTES_LIMIT);
  return {
    coffee: {
      ...(name ? { name } : {}),
      ...(brewMethod ? { brewMethod } : {}),
    },
    scores: Object.fromEntries(
      CVA_SECTIONS.map(({ id }) => [id, draft.scores[id]]),
    ) as CvaScores,
    ...(draft.defect ? { defect: draft.defect } : {}),
    flavorTags: [...new Set(draft.flavorTags)].filter(tag => FLAVOR_TAG_LABELS.has(tag)),
    ...(draft.water?.sourceId && waterName
      ? { water: { sourceId: draft.water.sourceId, name: waterName } }
      : {}),
    ...(notes ? { notes } : {}),
  };
}

function createRecordId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `coffee-grade-${uuid ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`;
}

export function createCoffeeGrade(
  draft: CoffeeGradeDraft,
  now = new Date(),
  id = createRecordId(),
): CoffeeGrade {
  const timestamp = now.toISOString();
  return {
    id,
    scoringVersion: 3,
    ...normalizeDraft(draft),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function updateCoffeeGrade(
  record: CoffeeGrade,
  draft: CoffeeGradeDraft,
  now = new Date(),
): CoffeeGrade {
  const updatedAt = new Date(Math.max(now.getTime(), Date.parse(record.updatedAt) + 1));
  return {
    id: record.id,
    scoringVersion: 3,
    ...normalizeDraft(draft),
    createdAt: record.createdAt,
    updatedAt: updatedAt.toISOString(),
  };
}

export function createCoffeeGradeDeletionMarker(
  record: CoffeeGrade,
  now = new Date(),
  previous?: CoffeeGradeDeletionMarker,
): CoffeeGradeDeletionMarker {
  const deletedAt = new Date(Math.max(
    now.getTime(),
    Date.parse(record.updatedAt) + 1,
    previous ? Date.parse(previous.deletedAt) + 1 : 0,
  )).toISOString();
  return { id: record.id, deletedAt };
}

export function sortCoffeeGradesNewestFirst(records: readonly CoffeeGrade[]): CoffeeGrade[] {
  return records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => Date.parse(b.record.createdAt) - Date.parse(a.record.createdAt) || a.index - b.index)
    .map(({ record }) => record);
}

/** History by coffee name, A–Z; unnamed cups go last. Only the shown list is sorted. */
export function sortCoffeeGradesByName(records: readonly CoffeeGrade[]): CoffeeGrade[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
  return records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => {
      const nameA = a.record.coffee.name;
      const nameB = b.record.coffee.name;
      if (!nameA || !nameB) return Number(!nameA) - Number(!nameB) || a.index - b.index;
      return collator.compare(nameA, nameB) || a.index - b.index;
    })
    .map(({ record }) => record);
}

export type CoffeeWaterGroup = 'Alchemist' | 'Watermancer';

export interface CoffeeWaterSource {
  sourceId: string;
  name: string;
}

export interface CoffeeWaterOption extends CoffeeWaterSource {
  group: CoffeeWaterGroup;
}

export function buildCoffeeWaterOptions(
  alchemistSources: ReadonlyArray<CoffeeWaterSource>,
  watermancerSources: ReadonlyArray<CoffeeWaterSource>,
): CoffeeWaterOption[] {
  const seenSourceIds = new Set<string>();
  const appendGroup = (
    sources: ReadonlyArray<CoffeeWaterSource>,
    group: CoffeeWaterGroup,
  ): CoffeeWaterOption[] => sources.map(source => {
    if (!source.sourceId.trim() || !source.name.trim()) {
      throw new Error('Coffee grading water sources need a source ID and name.');
    }
    if (seenSourceIds.has(source.sourceId)) {
      throw new Error(`Duplicate coffee grading water source ID: ${source.sourceId}`);
    }
    seenSourceIds.add(source.sourceId);
    return { sourceId: source.sourceId, name: source.name, group };
  });

  return [
    ...appendGroup(alchemistSources, 'Alchemist'),
    ...appendGroup(watermancerSources, 'Watermancer'),
  ];
}

function waterSortName(name: string): string {
  return name.trim().replace(/^(?:Recipe|Profile) · /i, '').trim();
}

export function sortCoffeeWaterOptionsByName(
  options: readonly CoffeeWaterOption[],
): CoffeeWaterOption[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });
  const groupOrder = (group: CoffeeWaterGroup) => group === 'Alchemist' ? 0 : 1;
  return options
    .map((option, index) => ({ option, index }))
    .sort((a, b) => (
      groupOrder(a.option.group) - groupOrder(b.option.group)
      || collator.compare(waterSortName(a.option.name), waterSortName(b.option.name))
      || a.index - b.index
    ))
    .map(({ option }) => option);
}

/** This device's last water and brew method, so the next card starts there. */
const LAST_CHOICES_KEY = 'cwm.coffeeGrading.lastChoices.v1';

export interface CoffeeGradeLastChoices {
  waterSourceId?: string;
  brewMethod?: string;
}

export function loadCoffeeGradeLastChoices(): CoffeeGradeLastChoices {
  try {
    const parsed = JSON.parse(localStorage.getItem(LAST_CHOICES_KEY) ?? '{}') as unknown;
    if (!isObject(parsed)) return {};
    return {
      ...(typeof parsed.waterSourceId === 'string' ? { waterSourceId: parsed.waterSourceId } : {}),
      ...(typeof parsed.brewMethod === 'string' ? { brewMethod: parsed.brewMethod } : {}),
    };
  } catch {
    return {};
  }
}

export function saveCoffeeGradeLastChoices(choices: CoffeeGradeLastChoices): void {
  try {
    localStorage.setItem(LAST_CHOICES_KEY, JSON.stringify(choices));
  } catch {
    // Only a convenience; the grade itself is already saved.
  }
}
