import { ACTIVE_ION_IDS, SALTS, computeIonTotals, type IonId, type SaltRecipe } from './waterData';
import { newRecipeId } from './recipes';
import { US_GALLON_IN_LITERS, type VolumeUnit } from './volumeUnits';
import type { RecipeReading, SaltUnit } from './recipeTextParser';

/**
 * A recipe as read from a picture or pasted text, while a person checks it.
 * Every value is what the input boxes hold, so blank stays blank.
 */

export type DraftField = 'amount' | 'unit' | 'form';

export interface DraftSalt {
  saltId: string;
  amount: string;
  unit: SaltUnit | '';
  formIdx: number;
  /** Parts that were guessed or hard to read. */
  check: DraftField[];
}

export interface RecipeDraft {
  name: string;
  volume: string;
  volumeUnit: VolumeUnit;
  salts: DraftSalt[];
  ions: Partial<Record<IonId, string>>;
  checkIons: IonId[];
}

/** mg/L of bicarbonate that 1 ppm of KH (as CaCO3) stands for. */
const BICARBONATE_PER_KH = (2 * 61.017) / 100.087;

const tidy = (value: number, digits = 2): string => String(Number(value.toFixed(digits)));

const positive = (text: string): number | null => {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() && Number.isFinite(value) && value >= 0 ? value : null;
};

export function draftFromReading(reading: RecipeReading, fallbackName: string): RecipeDraft {
  const gallons = reading.volumeLiters === null ? 0 : reading.volumeLiters / US_GALLON_IN_LITERS;
  const inGallons = gallons > 0 && Math.abs(gallons - Math.round(gallons * 4) / 4) < 0.0005;
  const ions: RecipeDraft['ions'] = {};
  const checkIons: IonId[] = [];
  for (const id of ACTIVE_ION_IDS) {
    const read = reading.ions[id];
    if (!read) continue;
    ions[id] = tidy(read.value);
    if (read.unsure) checkIons.push(id);
  }
  // KH is nearly all bicarbonate at brewing pH. GH never says how much is
  // calcium and how much is magnesium, so nothing is filled in from it.
  if (!reading.salts.length && ions.bicarbonate === undefined && reading.kh !== null) {
    ions.bicarbonate = tidy(reading.kh * BICARBONATE_PER_KH, 1);
  }
  return {
    name: reading.name ?? fallbackName,
    volume: reading.volumeLiters === null ? '' : tidy(inGallons ? gallons : reading.volumeLiters, 3),
    volumeUnit: inGallons ? 'gallons' : 'liters',
    salts: reading.salts.map(item => {
      const info = SALTS.find(candidate => candidate.id === item.saltId)!;
      const weighed = item.unit !== 'ppm';
      return {
        saltId: item.saltId,
        amount: tidy(item.amount, 4),
        unit: item.unit ?? '',
        formIdx: item.formIdx ?? info.defaultFormIdx ?? 0,
        check: [
          ...(item.unsure ? ['amount' as const] : []),
          ...(item.unit === null ? ['unit' as const] : []),
          ...(item.formIdx === null && weighed && info.hydrationForms.length > 1 ? ['form' as const] : []),
        ],
      };
    }),
    ions,
    checkIons,
  };
}

export function draftLiters(draft: RecipeDraft): number | null {
  const value = positive(draft.volume);
  if (!value) return null;
  return draft.volumeUnit === 'gallons' ? value * US_GALLON_IN_LITERS : value;
}

export function needsBatchSize(draft: RecipeDraft): boolean {
  return draft.salts.some(item => item.unit === 'g' || item.unit === 'mg') && draftLiters(draft) === null;
}

/** mg/L of the anhydrous salt: how the app states every salt target. */
export function draftSaltTarget(item: DraftSalt, liters: number | null): number | null {
  const amount = positive(item.amount);
  const info = SALTS.find(candidate => candidate.id === item.saltId);
  if (amount === null || !info || !item.unit) return null;
  if (item.unit === 'ppm') return amount;
  let crystals: number;
  if (item.unit === 'g/L') crystals = amount * 1000;
  else if (item.unit === 'mg/L') crystals = amount;
  else if (liters) crystals = (item.unit === 'g' ? amount * 1000 : amount) / liters;
  else return null;
  const form = info.hydrationForms[item.formIdx] ?? info.hydrationForms[0];
  return (crystals * info.anhydrousMass) / form.molarMass;
}

export interface ReviewedRecipe {
  name: string;
  liters: number | null;
  volumeUnit: VolumeUnit;
  salts: SaltRecipe['salts'];
  /** The finished water: what was read, with gaps filled from the salts. */
  ions: Partial<Record<IonId, number>>;
  /** What the card's own base water must have held, beyond the salts. */
  baseIons: Partial<Record<IonId, number>>;
  /** The TDS written on the recipe, when there is one. */
  statedTds?: number;
}

export interface DraftCheck {
  recipe: ReviewedRecipe;
  /** Every salt left on the list has an amount the app can use. */
  saltsReady: boolean;
  tds: number;
  /** Ions the salts push well past what the recipe says. */
  tooHigh: { id: IonId; fromSalts: number; read: number }[];
}

export function checkDraft(draft: RecipeDraft): DraftCheck {
  const liters = draftLiters(draft);
  const targets: Record<string, number> = {};
  const salts: SaltRecipe['salts'] = {};
  let saltsReady = true;
  for (const item of draft.salts) {
    const target = draftSaltTarget(item, liters);
    if (target === null) { saltsReady = false; continue; }
    if (target <= 0) continue;
    targets[item.saltId] = target;
    salts[item.saltId] = { target: tidy(target, 4), formIdx: item.formIdx };
  }
  const fromSalts = computeIonTotals(targets, {}, 1);
  const hasSalts = Object.keys(salts).length > 0;
  const ions: ReviewedRecipe['ions'] = {};
  const baseIons: ReviewedRecipe['baseIons'] = {};
  const tooHigh: DraftCheck['tooHigh'] = [];
  for (const id of ACTIVE_ION_IDS) {
    const read = positive(draft.ions[id] ?? '');
    const salted = Number(fromSalts[id] ?? 0);
    if (read === null) {
      if (hasSalts) ions[id] = salted;
      continue;
    }
    ions[id] = read;
    if (!hasSalts) continue;
    // Cards round to one decimal, so small gaps are not a different water.
    if (read - salted > Math.max(1, read * 0.05)) baseIons[id] = Number((read - salted).toFixed(2));
    if (salted - read > Math.max(1.5, read * 0.12)) tooHigh.push({ id, fromSalts: salted, read });
  }
  return {
    recipe: {
      name: draft.name.trim(), liters, volumeUnit: draft.volumeUnit, salts, ions, baseIons,
    },
    saltsReady,
    tds: Object.values(ions).reduce((total, value) => total + (value ?? 0), 0),
    tooHigh,
  };
}

/** The salt recipe to save and open, with the water it was made for. */
export function saltRecipeFromReview(
  review: ReviewedRecipe,
  fallback: { liters: string; volumeUnit: VolumeUnit },
): SaltRecipe {
  const liters = review.liters === null ? fallback.liters : tidy(review.liters, 6);
  const baseWater = Object.keys(review.baseIons).length > 0;
  return {
    id: newRecipeId(),
    name: review.name || 'Imported recipe',
    salts: review.salts,
    finishedWaterIons: review.ions,
    finishedWaterMetadata: { tds: Object.values(review.ions).reduce((total, value) => total + (value ?? 0), 0) },
    sourceWaters: {
      liters,
      volumeUnit: review.liters === null ? fallback.volumeUnit : review.volumeUnit,
      mineralWaters: baseWater
        ? [{
          name: 'Imported source water',
          ions: Object.fromEntries(Object.entries(review.baseIons).map(([id, value]) => [id, String(value)])),
          metadata: {},
          volumeMl: String(Number(liters) * 1000),
        }]
        : [],
      additionWaters: [],
      // The salts read off the card go on top of its base water.
      waterCoversSalts: false,
    },
  };
}
