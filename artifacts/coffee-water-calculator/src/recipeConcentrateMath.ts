// Moved out of App.tsx unchanged; see the commit history there for earlier changes.
import { type IonId, SALTS, IONS } from '@/waterData';

const DIY_CACO3_EQUIVALENT_MOLAR_MASS = 100.0869;
const DIY_EQUIVALENT_CATION_MOLAR_MASSES: Partial<Record<IonId, number>> = {
  calcium: 40.078,
  magnesium: 24.305,
  sodium: 22.990,
  potassium: 39.098,
};
const DIY_EQUIVALENT_CATION_MASSES: Partial<Record<IonId, number>> = {
  calcium: DIY_CACO3_EQUIVALENT_MOLAR_MASS,
  magnesium: DIY_CACO3_EQUIVALENT_MOLAR_MASS,
  sodium: DIY_CACO3_EQUIVALENT_MOLAR_MASS / 2,
  potassium: DIY_CACO3_EQUIVALENT_MOLAR_MASS / 2,
};

function diyCaCo3EquivalentPerAnhydrousGram(salt: typeof SALTS[number]): number {
  const cation = salt.ions.find(contribution => (
    DIY_EQUIVALENT_CATION_MOLAR_MASSES[contribution.ionId] != null
  ));
  if (!cation) return 0;
  const cationMolarMass = DIY_EQUIVALENT_CATION_MOLAR_MASSES[cation.ionId] ?? 0;
  const equivalentMolarMass = DIY_EQUIVALENT_CATION_MASSES[cation.ionId] ?? 0;
  return cationMolarMass > 0 && equivalentMolarMass > 0
    ? cation.fraction * equivalentMolarMass / cationMolarMass
    : 0;
}

export function computeDiyConcentrateStrengthForCaCo3PpmPerDrop({
  saltId,
  targetPpm,
  stockWeightG,
  dropWeightG,
  finalLiters,
  caCo3PpmPerDrop,
}: {
  saltId: string;
  targetPpm: number;
  stockWeightG: number;
  dropWeightG: number;
  finalLiters: number;
  caCo3PpmPerDrop: number;
}): number {
  const salt = SALTS.find(item => item.id === saltId);
  const caCo3EquivalentPerAnhydrousGram = salt
    ? diyCaCo3EquivalentPerAnhydrousGram(salt)
    : 0;
  if (
    !salt
    || !Number.isFinite(targetPpm) || targetPpm <= 0
    || !Number.isFinite(stockWeightG) || stockWeightG <= 0
    || !Number.isFinite(dropWeightG) || dropWeightG <= 0
    || !Number.isFinite(finalLiters) || finalLiters <= 0
    || !Number.isFinite(caCo3PpmPerDrop) || caCo3PpmPerDrop <= 0
    || caCo3EquivalentPerAnhydrousGram <= 0
  ) {
    return 0;
  }
  const caCo3PpmPerDropAtStrengthOne = targetPpm
    * caCo3EquivalentPerAnhydrousGram
    * dropWeightG
    / stockWeightG
    / finalLiters;
  return caCo3PpmPerDropAtStrengthOne > 0
    ? caCo3PpmPerDrop / caCo3PpmPerDropAtStrengthOne
    : 0;
}

export type RecipeConcentrateSaltDropContribution = {
  saltId: string;
  saltName: string;
  targetPpm: number;
  formLabel: string;
  saltMgPerMl: number;
  saltMgPerDrop: number;
  ionPpmPerDrop: Partial<Record<IonId, number>>;
};

export type RecipeConcentrateDropEquivalents = {
  valid: boolean;
  totalSaltMgPerMl: number;
  totalSaltEquivalentMgPerMl: number;
  totalSaltMgPerDrop: number;
  saltEquivalentPpmPerDrop: number;
  dropsPerLiter: number;
  batchDrops: number;
  ionPpmPerDrop: Partial<Record<IonId, number>>;
  perSalt: RecipeConcentrateSaltDropContribution[];
};

export function computeRecipeConcentrateStrengthForPhysicalSaltPpm({
  saltTargets,
  formIdxBySaltId = {},
  stockVolumeMl = 1000,
  dropsPerMl,
  finalLiters,
  physicalSaltPpmPerDrop,
}: {
  saltTargets: Record<string, number>;
  formIdxBySaltId?: Record<string, number>;
  stockVolumeMl?: number;
  dropsPerMl: number;
  finalLiters: number;
  physicalSaltPpmPerDrop: number;
}): number {
  if (
    !Number.isFinite(physicalSaltPpmPerDrop)
    || physicalSaltPpmPerDrop <= 0
    || !Number.isFinite(stockVolumeMl)
    || stockVolumeMl <= 0
    || !Number.isFinite(finalLiters)
    || finalLiters <= 0
  ) {
    return 0;
  }
  const strengthOne = computeRecipeConcentrateDropEquivalents({
    saltTargets,
    formIdxBySaltId,
    strength: 1,
    stockVolumeMl,
    dropsPerMl,
    finalLiters,
  });
  const physicalPpmAtStrengthOne = strengthOne.valid
    ? strengthOne.totalSaltMgPerDrop / finalLiters
    : 0;
  return physicalPpmAtStrengthOne > 0 && Number.isFinite(physicalPpmAtStrengthOne)
    ? physicalSaltPpmPerDrop / physicalPpmAtStrengthOne
    : 0;
}

/**
 * Convert a recipe's canonical salt targets into physical drop equivalents.
 * Salt mass includes the selected hydration form; ion mass remains based on
 * the canonical anhydrous-equivalent target so recipe proportions are kept.
 */
export function computeRecipeConcentrateDropEquivalents({
  saltTargets,
  formIdxBySaltId = {},
  strength,
  stockVolumeMl = 1000,
  dropsPerMl,
  finalLiters,
}: {
  saltTargets: Record<string, number>;
  formIdxBySaltId?: Record<string, number>;
  strength: number;
  stockVolumeMl?: number;
  dropsPerMl: number;
  finalLiters: number;
}): RecipeConcentrateDropEquivalents {
  const validInputs = Number.isFinite(strength) && strength > 0
    && Number.isFinite(stockVolumeMl) && stockVolumeMl > 0
    && Number.isFinite(dropsPerMl) && dropsPerMl > 0
    && Number.isFinite(finalLiters) && finalLiters > 0;
  const activeSalts = SALTS.flatMap(salt => {
    const target = Number(saltTargets[salt.id] ?? 0);
    if (!Number.isFinite(target) || target <= 0) return [];
    const requestedFormIdx = formIdxBySaltId[salt.id];
    const formIdx = Number.isInteger(requestedFormIdx)
      ? requestedFormIdx
      : salt.defaultFormIdx ?? 0;
    const form = salt.hydrationForms[formIdx] ?? salt.hydrationForms[salt.defaultFormIdx ?? 0] ?? salt.hydrationForms[0];
    if (!form) return [];
    return [{ salt, target, form }];
  });
  if (!validInputs || activeSalts.length === 0) {
    return {
      valid: false,
      totalSaltMgPerMl: 0,
      totalSaltEquivalentMgPerMl: 0,
      totalSaltMgPerDrop: 0,
      saltEquivalentPpmPerDrop: 0,
      dropsPerLiter: 0,
      batchDrops: 0,
      ionPpmPerDrop: {},
      perSalt: [],
    };
  }

  const perSalt = activeSalts.map(({ salt, target, form }) => {
    const saltMgPerMl = target * strength * form.molarMass / salt.anhydrousMass / stockVolumeMl;
    const saltMgPerDrop = saltMgPerMl / dropsPerMl;
    const ionPpmPerDrop = Object.fromEntries(
      salt.ions.map(contribution => [
        contribution.ionId,
        target * strength * contribution.fraction / stockVolumeMl / dropsPerMl / finalLiters,
      ]),
    ) as Partial<Record<IonId, number>>;
    return {
      saltId: salt.id,
      saltName: salt.name,
      targetPpm: target,
      formLabel: form.label,
      saltMgPerMl,
      saltMgPerDrop,
      ionPpmPerDrop,
    };
  });
  const totalSaltMgPerMl = perSalt.reduce((total, row) => total + row.saltMgPerMl, 0);
  const totalSaltEquivalentMgPerMl = activeSalts.reduce(
    (total, { target }) => total + target * strength / stockVolumeMl,
    0,
  );
  const totalSaltMgPerDrop = totalSaltMgPerMl / dropsPerMl;
  const saltEquivalentMgPerDrop = totalSaltEquivalentMgPerMl / dropsPerMl;
  const ionPpmPerDrop = Object.fromEntries(
    IONS.map(ion => [
      ion.id,
      perSalt.reduce((total, row) => total + (row.ionPpmPerDrop[ion.id] ?? 0), 0),
    ]),
  ) as Partial<Record<IonId, number>>;

  return {
    valid: true,
    totalSaltMgPerMl,
    totalSaltEquivalentMgPerMl,
    totalSaltMgPerDrop,
    saltEquivalentPpmPerDrop: saltEquivalentMgPerDrop / finalLiters,
    dropsPerLiter: stockVolumeMl / strength * dropsPerMl,
    batchDrops: stockVolumeMl / strength * dropsPerMl * finalLiters,
    ionPpmPerDrop,
    perSalt,
  };
}
