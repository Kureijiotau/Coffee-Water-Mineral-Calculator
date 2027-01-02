import {
  ACTIVE_ION_IDS,
  SALTS,
  computeIonTotals,
  type IonId,
  type SaltRecipe,
  type SaltRecipeEntry,
} from './waterData';

/**
 * A recipe made by the app's owner, shipped with the app, with how to make and dial it.
 * Listed in Watermancer only: its salts sit on top of a bottled water, and Alchemist
 * would trim them for what that water brings.
 */
export interface SignatureRecipe extends SaltRecipe {
  about: {
    description: string;
    dialIn: string;
    /** The salts made once as a bottle, then poured by weight into each batch. */
    concentrate: {
      bottleG: number;
      /** Litres of finished water one bottle makes. */
      makesLiters: number;
      salts: { saltId: string; form: string; grams: number }[];
      steps: string[];
      /** How one litre is poured from the bottle and the waters. */
      perLiter: { label: string; grams: number }[];
    };
  };
}

function formIndex(saltId: string, label: string): number {
  const index = SALTS.find(salt => salt.id === saltId)?.hydrationForms.findIndex(form => form.label.startsWith(label)) ?? -1;
  if (index < 0) throw new Error(`No ${label} form for ${saltId}`);
  return index;
}

/** A salt weighed as its form, written as the mg/L of anhydrous salt the app works in. */
function weighedPerLiter(saltId: string, formLabel: string, mgPerLiter: number): [string, SaltRecipeEntry] {
  const salt = SALTS.find(item => item.id === saltId);
  const formIdx = formIndex(saltId, formLabel);
  const form = salt?.hydrationForms[formIdx];
  if (!salt || !form) throw new Error(`Unknown salt ${saltId}`);
  return [saltId, { target: String(mgPerLiter * salt.anhydrousMass / form.molarMass), formIdx }];
}

// The Evian figures the recipe was dialed with (no chloride listed).
const EVIAN_IONS: Partial<Record<IonId, number>> = {
  calcium: 80, magnesium: 26, sodium: 6.5, potassium: 1, bicarbonate: 360, sulfate: 14,
};
const EVIAN_ML_PER_LITER = 34;

// One gram of the master concentrate in each litre.
const DAILY_DRIVER_SALTS = Object.fromEntries([
  weighedPerLiter('mgso4', 'Heptahydrate', 11),
  weighedPerLiter('mgcl2', 'Hexahydrate', 24),
  weighedPerLiter('nacl', 'Anhydrous', 5),
  weighedPerLiter('kcl', 'Anhydrous', 2),
]);

const dailyDriverIons = computeIonTotals(
  Object.fromEntries(Object.entries(DAILY_DRIVER_SALTS).map(([id, entry]) => [id, Number(entry.target)])),
  EVIAN_IONS,
  EVIAN_ML_PER_LITER / 1000,
);

export const DAILY_DRIVER: SignatureRecipe = {
  id: 'daily-driver',
  name: 'Daily driver',
  attribution: 'Watermancer signature recipe',
  method: 'Water recipe',
  conversion: 'exact',
  notes: 'Evian is the buffer; the master concentrate drives GH and balance.',
  salts: DAILY_DRIVER_SALTS,
  finishedWaterIons: Object.fromEntries(
    ACTIVE_ION_IDS.map(id => [id, Number((dailyDriverIons[id] ?? 0).toFixed(4))]),
  ),
  sourceWaters: {
    liters: '1',
    volumeUnit: 'liters',
    mineralWaters: [{
      name: 'Evian',
      ions: Object.fromEntries(Object.entries(EVIAN_IONS).map(([id, value]) => [id, String(value)])),
      metadata: {},
      volumeMl: String(EVIAN_ML_PER_LITER),
    }],
    additionWaters: [],
    waterCoversSalts: false,
  },
  about: {
    description: 'A low-TDS (40 ppm), highly articulate water for modern light-roast washed and fermented coffees. High sweetness and juicy fruit without an astringent, drying finish, so it is forgiving and easy to brew with.',
    dialIn: 'Dialed on a Pietro with Pro Brew burrs, around 8 or coarser. Evian is the buffer and the master concentrate drives GH and balance: adjust either to taste.',
    concentrate: {
      bottleG: 250,
      makesLiters: 250,
      salts: [
        { saltId: 'mgso4', form: 'heptahydrate', grams: 2.75 },
        { saltId: 'mgcl2', form: 'hexahydrate', grams: 6 },
        { saltId: 'nacl', form: '', grams: 1.25 },
        { saltId: 'kcl', form: '', grams: 0.5 },
      ],
      steps: [
        'Put the empty bottle on the scale and tare it.',
        'Add the salts (10.50 g in all).',
        'Add 100–150 g of warm distilled (0 TDS) water.',
        'Shake until the salts dissolve and it runs clear.',
        'Top up with distilled water to exactly 250 g.',
      ],
      perLiter: [
        { label: 'Evian', grams: 34 },
        { label: 'Master concentrate', grams: 1 },
        { label: 'Distilled (0 TDS) water', grams: 965 },
      ],
    },
  },
};

export const SIGNATURE_RECIPES: SignatureRecipe[] = [DAILY_DRIVER];

export function findSignatureRecipe(id: string | null | undefined): SignatureRecipe | undefined {
  return SIGNATURE_RECIPES.find(recipe => recipe.id === id);
}

export const SIGNATURE_RECIPE_PICKER_GROUP = {
  label: 'Watermancer signature',
  flair: 'signature' as const,
  options: SIGNATURE_RECIPES.map(recipe => ({ value: `recipe:${recipe.id}`, label: recipe.name, flair: 'signature' as const })),
};
