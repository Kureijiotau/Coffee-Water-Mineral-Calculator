import { computeGH, computeKH, IONS, SALTS, type IonId } from './waterData';

export type SingleSaltTargetBasis = 'salt-mg' | 'caco3';

/**
 * What "ppm per drop" counts for a salt: GH or KH as CaCO₃ for salts that add hardness or
 * alkalinity, otherwise the mg/L of the salt's sodium or potassium (NaCl, KCl add no GH or KH).
 */
export type SingleSaltPpmKind = 'GH' | 'KH' | 'Na' | 'K';

export type SingleSaltTargetExplanation = {
  available: boolean;
  ppmKind: SingleSaltPpmKind | null;
  /** The ion whose color marks the ppm row. */
  ppmIon: IonId | null;
  saltMassMg: number;
  /** ppm the salt adds to 1 L, on the ppmKind scale. */
  ppmAdded: number;
};

const UNAVAILABLE: SingleSaltTargetExplanation = { available: false, ppmKind: null, ppmIon: null, saltMassMg: 0, ppmAdded: 0 };

/** ppm (on the salt's ppmKind scale) that 1 mg of the selected form adds to 1 L of water. */
export function singleSaltPpmPerMg(saltId: string, formIdx: number): { kind: SingleSaltPpmKind; ion: IonId; ppmPerMg: number } | null {
  const salt = SALTS.find(item => item.id === saltId);
  const form = salt?.hydrationForms[formIdx];
  if (!salt || !form) return null;
  const ionsPerMg: Partial<Record<IonId, number>> = {};
  const anhydrousMassPerMg = salt.anhydrousMass / form.molarMass;
  for (const contribution of salt.ions) {
    ionsPerMg[contribution.ionId] = (ionsPerMg[contribution.ionId] ?? 0)
      + anhydrousMassPerMg * contribution.fraction;
  }
  const completeIons = Object.fromEntries(IONS.map(ion => [ion.id, ionsPerMg[ion.id] ?? 0])) as Record<IonId, number>;
  const has = (ionId: IonId) => (ionsPerMg[ionId] ?? 0) > 0;
  const pick = has('calcium') || has('magnesium')
    ? { kind: 'GH' as const, ion: 'calcium' as const, ppmPerMg: computeGH(completeIons) }
    : has('bicarbonate') || has('carbonate')
      ? { kind: 'KH' as const, ion: 'bicarbonate' as const, ppmPerMg: computeKH(completeIons) }
      : has('sodium')
        ? { kind: 'Na' as const, ion: 'sodium' as const, ppmPerMg: completeIons.sodium }
        : has('potassium')
          ? { kind: 'K' as const, ion: 'potassium' as const, ppmPerMg: completeIons.potassium }
          : null;
  return pick && Number.isFinite(pick.ppmPerMg) && pick.ppmPerMg > 0 ? pick : null;
}

export function calculateSingleSaltTargetExplanation(input: {
  saltId: string;
  formIdx: number;
  targetValue: number;
  targetBasis: SingleSaltTargetBasis;
}): SingleSaltTargetExplanation {
  if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) return UNAVAILABLE;
  const scale = singleSaltPpmPerMg(input.saltId, input.formIdx);
  if (!scale) return UNAVAILABLE;
  const saltMassMg = input.targetBasis === 'caco3'
    ? input.targetValue / scale.ppmPerMg
    : input.targetValue;
  const ppmAdded = input.targetBasis === 'caco3'
    ? input.targetValue
    : input.targetValue * scale.ppmPerMg;
  return { available: true, ppmKind: scale.kind, ppmIon: scale.ion, saltMassMg, ppmAdded };
}
