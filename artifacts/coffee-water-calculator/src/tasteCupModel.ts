import { computeKH, type IonId } from './waterData';

/**
 * The taste cup: a rough read of how a finished water may taste, from its ions.
 *
 * This is the owner's taste model, not a published one. It is centred on the owner's all-rounder: halfway
 * between the middle of the Watermancer Guide's starting framework and the Daily driver signature recipe.
 * Near that mix the cup reads clear and juicy; too few minerals read hollow or thin; too many read muddy
 * (sooner when the proportions stray from the all-rounder). The notes follow the owner's ion rules, tuned to
 * their grades of 20 test waters (kept in tasteCupModel.test.ts): juiciness comes from chloride paired with
 * magnesium; calcium brings sweetness and body; magnesium (over calcium) brings acidity; sulfate dries the
 * finish; KH softens acidity, and above Daily driver's it mutes juiciness. See docs/decisions/taste-cup.md.
 */

type CoreIon = 'magnesium' | 'calcium' | 'sodium' | 'potassium' | 'bicarbonate' | 'sulfate' | 'chloride';
const CORE_IONS: CoreIon[] = ['magnesium', 'calcium', 'sodium', 'potassium', 'bicarbonate', 'sulfate', 'chloride'];

/**
 * The all-rounder in mg/L. Guide midpoints (Mg 4.75, Ca 1.05, Na 2.5, K 0.75, HCO₃ 11.75, SO₄ 3.5, Cl 11)
 * averaged with Daily driver (Mg 4.8, Ca 2.7, Na 2.2, K 1.1, HCO₃ 12.2, SO₄ 4.8, Cl 12.4).
 */
export const TASTE_CUP_ALL_ROUNDER: Readonly<Record<CoreIon, number>> = {
  magnesium: 4.775,
  calcium: 1.875,
  sodium: 2.35,
  potassium: 0.925,
  bicarbonate: 11.975,
  sulfate: 4.15,
  chloride: 11.7,
};
const ALL_ROUNDER_TOTAL = CORE_IONS.reduce((sum, id) => sum + TASTE_CUP_ALL_ROUNDER[id], 0);

/** The Watermancer Guide's total-mineral window, mg/L. */
export const TASTE_CUP_GUIDE_WINDOW = { low: 31, high: 45 } as const;
/** Below this total the cup is simply hollow. */
const HOLLOW_BELOW = 12;
/** KH (ppm as CaCO₃) where alkalinity starts, and finishes, softening acidity: 12.5 and 30 mg/L of HCO₃⁻. */
const KH_SOFTENS_FROM = computeKH({ bicarbonate: 12.5 });
const KH_SOFTENS_FULLY = computeKH({ bicarbonate: 30 });
/** KH (ppm as CaCO₃) where more buffer than Daily driver's (KH 10) starts, and finishes, muting juiciness. */
const KH_MUTES_FROM = 11.3;
const KH_MUTES_FULLY = 15.3;
/** Milligrams per milliequivalent, for pairing cations by charge. */
const MG_PER_MEQ = { magnesium: 12.153, calcium: 20.039, sodium: 22.99, potassium: 39.098 } as const;

export type TasteCupWord = 'Hollow' | 'Muddy' | 'Clear, juicy' | 'Clear' | 'Dry' | 'Juicy' | 'Flat' | 'Thin' | 'Heavy';

export interface TasteCupReading {
  /** Every ion added up, mg/L: the same total as the modeled TDS. */
  totalMgL: number;
  /** 0–1: how close the proportions are to the all-rounder's. */
  balance: number;
  /** 0–1: how far the water is from plain distilled. */
  fullness: number;
  /** 0–1 each. */
  mud: number;
  clarity: number;
  sweetness: number;
  juiciness: number;
  acidity: number;
  body: number;
  dryness: number;
  /** Total (mg/L) where this mix starts turning muddy; later when balanced. */
  muddyFrom: number;
  word: TasteCupWord;
}

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function readTasteCup(ions: Partial<Record<IonId, number>>): TasteCupReading {
  const amounts = Object.fromEntries(
    Object.entries(ions).map(([id, value]) => [id, Number.isFinite(value) ? Math.max(0, value as number) : 0]),
  ) as Partial<Record<IonId, number>>;
  const totalMgL = Object.values(amounts).reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const ion = (id: CoreIon) => amounts[id] ?? 0;

  // Balance: one minus the share of the mix that sits outside the all-rounder's proportions. Ions the
  // all-rounder lacks (carbonate, citrates, phosphates) all count as out of proportion.
  const offShare = totalMgL > 0
    ? 0.5 * (
      CORE_IONS.reduce((sum, id) => sum + Math.abs(ion(id) / totalMgL - TASTE_CUP_ALL_ROUNDER[id] / ALL_ROUNDER_TOTAL), 0)
      + (totalMgL - CORE_IONS.reduce((sum, id) => sum + ion(id), 0)) / totalMgL
    )
    : 0;
  const balance = 1 - smooth(0.05, 0.55, offShare);

  const fullness = smooth(4, ALL_ROUNDER_TOTAL, totalMgL);
  const muddyFrom = ALL_ROUNDER_TOTAL * (1.6 + 1.2 * balance);
  const mud = clamp01(
    smooth(muddyFrom, muddyFrom + 60, totalMgL)
    + ((1 - balance) ** 1.5) * 0.15 * smooth(ALL_ROUNDER_TOTAL * 1.2, ALL_ROUNDER_TOTAL * 2, totalMgL),
  );
  const kh = computeKH(amounts);
  const meq = {
    magnesium: ion('magnesium') / MG_PER_MEQ.magnesium,
    calcium: ion('calcium') / MG_PER_MEQ.calcium,
    sodium: ion('sodium') / MG_PER_MEQ.sodium,
    potassium: ion('potassium') / MG_PER_MEQ.potassium,
  };
  const cations = meq.magnesium + meq.calcium + meq.sodium + meq.potassium;
  const share = (id: keyof typeof meq) => (cations > 0 ? meq[id] / cations : 0);
  const hardness = meq.magnesium + meq.calcium;
  // Magnesium's share of the hardness: 1 is all magnesium, 0 all calcium.
  const magnesiumLed = hardness > 0 ? meq.magnesium / hardness : 0;
  const chlorideLift = smooth(1, 9, ion('chloride'));

  // Juiciness: chloride, best paired with magnesium (calcium, potassium and sodium pair less well). Without
  // chloride, magnesium alone gives a little. It peaks near Daily driver: more chloride, an all-magnesium
  // hardness, more buffer than Daily driver's or too many minerals take some away.
  const chloridePairing = clamp01(
    1.94 * share('magnesium') + 0.68 * share('calcium') + 0.39 * share('sodium') + 0.49 * share('potassium'),
  );
  const juiciness = clamp01(
    fullness * (1 - mud)
    * (chlorideLift * chloridePairing + (1 - chlorideLift) * 0.25 * smooth(1, 4, ion('magnesium')))
    * (1 - 0.28 * smooth(ALL_ROUNDER_TOTAL, ALL_ROUNDER_TOTAL * 1.4, totalMgL))
    * (1 - 0.16 * smooth(10, 22, ion('chloride')))
    * (1 - 0.21 * smooth(0.8, 1, magnesiumLed))
    * (1 - 0.3 * smooth(KH_MUTES_FROM, KH_MUTES_FULLY, kh)),
  );
  // Dryness: sulfate, which chloride's juiciness only partly offsets; too little buffer adds a dry edge.
  const dryness = clamp01(
    smooth(9.3, 17.6, ion('sulfate')) * (1 - 0.47 * juiciness)
    + 0.57 * fullness * (1 - smooth(2, 8, kh))
    + 0.09 * smooth(ALL_ROUNDER_TOTAL * 1.6, ALL_ROUNDER_TOTAL * 3.4, totalMgL),
  );
  // Sweetness: rides on juiciness, lifted by calcium; it needs some buffer, and fades with too many minerals
  // or an all-magnesium hardness.
  const sweetness = clamp01(
    (0.28 + 0.72 * juiciness) ** 1.67
    * (0.71 + 0.93 * smooth(0, 10, ion('calcium')))
    * smooth(1, 9, kh)
    * (1 - 0.43 * smooth(ALL_ROUNDER_TOTAL * 1.2, ALL_ROUNDER_TOTAL * 2.4, totalMgL))
    * (1 - 0.35 * smooth(0.64, 1, magnesiumLed)),
  );
  const clarity = fullness * (1 - mud) * (0.45 + 0.55 * balance) * (1 - 0.3 * dryness);
  // Acidity: magnesium over calcium brings it (water with no hardness sits low), chloride and sulfate lift it,
  // and KH softens it.
  const acidity = clamp01(
    0.94 * fullness * (1 - mud)
    * (1 - smooth(KH_SOFTENS_FROM, KH_SOFTENS_FULLY, kh))
    * (0.23 + 0.77 * smooth(0.1, 0.91, hardness > 0 ? magnesiumLed : 0.39))
    * (0.7 + 0.3 * chlorideLift)
    * (1 + 0.6 * smooth(10, 40, ion('sulfate'))),
  );
  // Body: the mineral total, filled out by chloride and calcium.
  const body = clamp01(
    fullness * smooth(6, 73, totalMgL) * (0.55 + 0.45 * smooth(2, 14, ion('chloride')))
    * (1 + 0.14 * smooth(3, 12, ion('calcium'))),
  );

  const reading = { totalMgL, balance, fullness, mud, clarity, sweetness, juiciness, acidity, body, dryness, muddyFrom };
  return { ...reading, word: tasteCupWord(reading) };
}

function tasteCupWord(m: Omit<TasteCupReading, 'word'>): TasteCupWord {
  if (m.totalMgL < HOLLOW_BELOW) return 'Hollow';
  if (m.mud > 0.55) return 'Muddy';
  if (m.clarity > 0.75) return m.juiciness > 0.7 ? 'Clear, juicy' : 'Clear';
  if (m.dryness > 0.55) return 'Dry';
  if (m.juiciness > 0.6) return 'Juicy';
  if (m.balance < 0.3) return 'Flat';
  if (m.totalMgL < TASTE_CUP_GUIDE_WINDOW.low) return 'Thin';
  return 'Heavy';
}
