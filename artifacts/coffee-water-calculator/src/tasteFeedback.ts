// Shared by the calculator and the write-only API. Keep this module free of UI and browser state.
import { z } from 'zod/v4';
import { BREW_METHODS } from './brewMethods';
import { readTasteCup } from './tasteCupModel';
import {
  ACTIVE_ION_IDS, IONS, SALTS, computeIonTotals, computeSaltMg, computeSaltTargetPpm, type IonId,
} from './waterData';

export const ROAST_LEVELS = ['Very light', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark', 'Very dark'] as const;
// No aroma: it comes from the coffee, not the water. Bitterness and clarity added (owner, 2026-12-27).
export const SENSES = ['sweetness', 'juiciness', 'acidity', 'body', 'dryness', 'bitterness', 'clarity'] as const;
export type Sense = typeof SENSES[number];
export const INTENSITIES = ['Not perceptible', 'Faint', 'Light', 'Moderate', 'Pronounced', 'Strong', 'Very strong'] as const;

const ionIds = IONS.map(ion => ion.id);
const ionProfile = z.record(z.enum(ionIds), z.number().nonnegative().max(100_000));
const volume = z.number().positive().max(100_000_000);
const label = z.string().trim().min(1).max(120);

const recipeSchema = z.strictObject({
  batchMl: volume,
  pureWaterMl: volume.or(z.literal(0)),
  waters: z.array(z.strictObject({
    name: z.string().trim().max(200),
    volumeMl: volume,
    ions: ionProfile,
  })).max(32),
  salts: z.array(z.strictObject({
    id: z.string().max(64),
    formIdx: z.number().int().nonnegative(),
    mg: z.number().positive().max(100_000_000),
  })).max(SALTS.length),
  silicaDrops: z.number().int().nonnegative(),
  finalIons: ionProfile,
});
export type TasteRecipe = z.infer<typeof recipeSchema>;

const submissionSchema = z.strictObject({
  id: z.uuid(),
  name: label,
  recipe: recipeSchema,
  method: z.enum(BREW_METHODS),
  grinder: label,
  roast: z.enum(ROAST_LEVELS),
  intensities: z.record(z.enum(SENSES), z.number().int().min(0).max(INTENSITIES.length - 1)),
  notes: z.string().trim().max(1500).optional(),
});
export type TasteSubmission = z.infer<typeof submissionSchema>;

// Only the amounts and ion profiles in this particular cup belong in the inbox.
// Never forward saved profile IDs, account data, water metadata or unused rows.
export interface TasteRecipeInput {
  name: string;
  batchMl: number;
  waters: { name: string; volumeMl: string; ions: Partial<Record<IonId, string>> }[];
  watermancer: boolean;
  targets: Record<string, number>;
  rows: { formIdx: number }[];
  silicaDrops: number;
  finalIons: Record<IonId, number>;
}

export function captureTasteRecipe(input: TasteRecipeInput): TasteRecipe {
  const { batchMl, watermancer, targets, rows, silicaDrops, finalIons } = input;
  const waters = input.waters.filter(row => Number(row.volumeMl) !== 0).map(row => ({
    name: row.name,
    volumeMl: Number(row.volumeMl),
    // Alchemist models only the active ions from its water sources.
    ions: Object.fromEntries(ionIds.map(id => [
      id, watermancer || ACTIVE_ION_IDS.includes(id) ? Number(row.ions[id] ?? 0) : 0,
    ])) as Record<IonId, number>,
  }));
  const pureWaterMl = Math.max(0, batchMl - waters.reduce((ml, water) => ml + water.volumeMl, 0));
  const salts = SALTS.flatMap((salt, index) => {
    const ppm = targets[salt.id] ?? 0;
    if (ppm === 0) return [];
    const formIdx = rows[index]?.formIdx ?? salt.defaultFormIdx ?? 0;
    const mg = computeSaltMg(ppm, batchMl / 1000, salt.hydrationForms[formIdx]?.molarMass, salt.anhydrousMass);
    return [{ id: salt.id, formIdx, mg }];
  });
  return { batchMl, pureWaterMl, waters, salts, silicaDrops, finalIons: { ...finalIons } };
}

// These are unrounded calculator values. Allow only floating point summation error.
function equalAmount(a: number, b: number) {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, a, b);
}

type Check<T> = { ok: true; value: T } | { ok: false; error: string };

export function checkTasteRecipe(input: unknown): Check<TasteRecipe> {
  const parsed = recipeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Check the batch size, water amounts, ion values and salt doses.' };
  const recipe = parsed.data;
  const { batchMl, waters, pureWaterMl, salts, finalIons } = recipe;
  if (!equalAmount(pureWaterMl + waters.reduce((ml, w) => ml + w.volumeMl, 0), batchMl)) {
    return { ok: false, error: 'Make the water amounts match the batch size.' };
  }
  const base: Partial<Record<IonId, number>> = {};
  for (const water of waters) {
    if (!ionIds.some(id => water.ions[id] > 0)) {
      return { ok: false, error: 'Enter the mineral content of each water you used.' };
    }
    for (const id of ionIds) base[id] = (base[id] ?? 0) + water.ions[id] * water.volumeMl / batchMl;
  }
  const targets: Record<string, number> = {};
  for (const dose of salts) {
    const salt = SALTS.find(item => item.id === dose.id);
    const form = salt?.hydrationForms[dose.formIdx];
    if (!salt || !form || Object.hasOwn(targets, dose.id)) {
      return { ok: false, error: 'Check the salts and their hydration forms.' };
    }
    targets[salt.id] = computeSaltTargetPpm(dose.mg, batchMl / 1000, form.molarMass, salt.anhydrousMass);
  }
  const calculated = computeIonTotals(targets, base, 1);
  if (!ionIds.some(id => calculated[id] > 0) || !ionIds.some(id => finalIons[id] > 0)) {
    return { ok: false, error: 'Add salts or mineral water to your batch first. Ion targets alone can’t be tasted.' };
  }
  if (!ionIds.every(id => equalAmount(calculated[id], finalIons[id]))) {
    return { ok: false, error: 'Check that the water and salt amounts produce the final ions shown.' };
  }
  return { ok: true, value: { ...recipe, finalIons: calculated } };
}

export function checkTasteSubmission(input: unknown): Check<TasteSubmission & { prediction: ReturnType<typeof readTasteCup> }> {
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Complete the recipe, brew details and every intensity.' };
  const recipe = checkTasteRecipe(parsed.data.recipe);
  if (!recipe.ok) return recipe;
  return { ok: true, value: { ...parsed.data, recipe: recipe.value, prediction: readTasteCup(recipe.value.finalIons) } };
}
