import { computeGH, computeKH, IONS, SALTS, type IonId } from './waterData';

export type SingleSaltTargetBasis = 'salt-mg' | 'caco3';

export type SingleSaltTargetExplanation = {
  available: boolean;
  hardnessKind: 'GH' | 'KH' | null;
  saltMassMg: number;
  hardnessCaCo3Mg: number;
};

export function calculateSingleSaltTargetExplanation(input: {
  saltId: string;
  formIdx: number;
  targetValue: number;
  targetBasis: SingleSaltTargetBasis;
}): SingleSaltTargetExplanation {
  const salt = SALTS.find(item => item.id === input.saltId);
  const form = salt?.hydrationForms[input.formIdx];
  if (!salt || !form || !Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    return { available: false, hardnessKind: null, saltMassMg: 0, hardnessCaCo3Mg: 0 };
  }

  const isGhSalt = salt.ions.some(({ ionId }) => ionId === 'magnesium' || ionId === 'calcium');
  const isKhSalt = salt.ions.some(({ ionId }) => ionId === 'bicarbonate' || ionId === 'carbonate');
  const hardnessKind = isGhSalt ? 'GH' : isKhSalt ? 'KH' : null;
  if (!hardnessKind) return { available: false, hardnessKind: null, saltMassMg: 0, hardnessCaCo3Mg: 0 };

  const ionsPerMg: Partial<Record<IonId, number>> = {};
  const anhydrousMassPerMg = salt.anhydrousMass / form.molarMass;
  for (const contribution of salt.ions) {
    ionsPerMg[contribution.ionId] = (ionsPerMg[contribution.ionId] ?? 0)
      + anhydrousMassPerMg * contribution.fraction;
  }
  const completeIons = Object.fromEntries(IONS.map(ion => [ion.id, ionsPerMg[ion.id] ?? 0])) as Record<IonId, number>;
  const hardnessPerMgSalt = hardnessKind === 'GH'
    ? computeGH(completeIons)
    : computeKH(completeIons);
  if (!Number.isFinite(hardnessPerMgSalt) || hardnessPerMgSalt <= 0) {
    return { available: false, hardnessKind: null, saltMassMg: 0, hardnessCaCo3Mg: 0 };
  }

  const saltMassMg = input.targetBasis === 'caco3'
    ? input.targetValue / hardnessPerMgSalt
    : input.targetValue;
  const hardnessCaCo3Mg = input.targetBasis === 'caco3'
    ? input.targetValue
    : input.targetValue * hardnessPerMgSalt;
  return { available: true, hardnessKind, saltMassMg, hardnessCaCo3Mg };
}
