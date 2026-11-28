import { CACO3_FACTOR, SALTS, type SaltRecipe, type SaltRecipeEntry, type SourceRecipeAmount } from '@/waterData';

export interface ExternalRecipe extends SaltRecipe {
  source: string;
  sourceUrl: string;
  attribution: string;
  method: string;
  notes: string;
  conversion: 'exact' | 'approximation';
  /** GH and KH (ppm as CaCO₃) the source states, kept so tests can check the conversion. */
  publishedGh?: number;
  publishedKh?: number;
}

const sourceUrl = 'https://www.robertasami.com/water';
const source = 'Robert Asami — Watering Hole';

/** How the source names each salt, and the hydration form that name means. */
const INGREDIENTS = {
  epsom: { saltId: 'mgso4', formIdx: 1, label: 'Epsom salt (MgSO₄·7H₂O)' },
  mgFlake: { saltId: 'mgcl2', formIdx: 1, label: 'Magnesium chloride flakes (MgCl₂·6H₂O)' },
  cacl2Anhydrous: { saltId: 'cacl2', formIdx: 0, label: 'Calcium chloride, anhydrous' },
  cacl2Dihydrate: { saltId: 'cacl2', formIdx: 1, label: 'Calcium chloride dihydrate' },
  gypsum: { saltId: 'caso4', formIdx: 1, label: 'Gypsum (CaSO₄·2H₂O)' },
  bakingSoda: { saltId: 'nahco3', formIdx: 0, label: 'Baking soda (NaHCO₃)' },
  potassiumBicarbonate: { saltId: 'khco3', formIdx: 0, label: 'Potassium bicarbonate (KHCO₃)' },
  salt: { saltId: 'nacl', formIdx: 0, label: 'Salt (NaCl)' },
} as const;
type IngredientKey = keyof typeof INGREDIENTS;

const trim = (value: number) => Number(value.toFixed(4)).toString();

/**
 * The calculator's salt targets are mg/L of the anhydrous salt. The source
 * publishes grams of the salt as you weigh it (Epsom crystals, magnesium
 * chloride flakes, ...), so each weight is converted with that form's molar mass.
 */
function fromPublishedGrams(grams: Partial<Record<IngredientKey, number>>): {
  salts: Record<string, SaltRecipeEntry>;
  sourceAmounts: SourceRecipeAmount[];
} {
  const salts: Record<string, SaltRecipeEntry> = {};
  const sourceAmounts: SourceRecipeAmount[] = [];
  for (const [key, gramsPerLiter] of Object.entries(grams) as Array<[IngredientKey, number]>) {
    const ingredient = INGREDIENTS[key];
    const salt = SALTS.find(item => item.id === ingredient.saltId)!;
    const form = salt.hydrationForms[ingredient.formIdx];
    salts[ingredient.saltId] = {
      target: trim(gramsPerLiter * 1000 * salt.anhydrousMass / form.molarMass),
      formIdx: ingredient.formIdx,
    };
    sourceAmounts.push({ label: ingredient.label, amount: `${gramsPerLiter} g per L` });
  }
  return { salts, sourceAmounts };
}

/** For recipes published as GH/KH per salt instead of grams. */
function fromHardness(parts: Array<{ ingredient: IngredientKey; gh?: number; kh?: number; ppm?: number }>) {
  const salts: Record<string, SaltRecipeEntry> = {};
  const sourceAmounts: SourceRecipeAmount[] = [];
  for (const part of parts) {
    const ingredient = INGREDIENTS[part.ingredient];
    const salt = SALTS.find(item => item.id === ingredient.saltId)!;
    let target: number;
    let amount: string;
    if (part.gh !== undefined) {
      const cation = salt.ions.find(ion => ion.ionId === 'calcium' || ion.ionId === 'magnesium')!;
      target = part.gh / CACO3_FACTOR[cation.ionId]! / cation.fraction;
      amount = `${part.gh} GH`;
    } else if (part.kh !== undefined) {
      const bicarbonate = salt.ions.find(ion => ion.ionId === 'bicarbonate')!;
      target = part.kh / CACO3_FACTOR.bicarbonate! / bicarbonate.fraction;
      amount = `${part.kh} KH`;
    } else {
      target = part.ppm!;
      amount = `${part.ppm} ppm`;
    }
    salts[ingredient.saltId] = { target: trim(target), formIdx: ingredient.formIdx };
    sourceAmounts.push({ label: ingredient.label, amount });
  }
  return { salts, sourceAmounts };
}

function recipe(input: {
  id: string;
  name: string;
  attribution: string;
  method: 'Filter' | 'Espresso' | 'Filter / tap-water proxy';
  built: ReturnType<typeof fromPublishedGrams>;
  gh?: number;
  kh?: number;
  approximation?: string;
  /** A remark that does not make the conversion approximate. */
  remark?: string;
}): ExternalRecipe {
  const published = input.built.sourceAmounts.map(item => `${item.amount.replace(' per L', '')} ${item.label}`).join(', ');
  return {
    id: input.id,
    name: input.name,
    salts: input.built.salts,
    sourceAmounts: input.built.sourceAmounts,
    source,
    sourceUrl,
    attribution: input.attribution,
    method: input.method,
    notes: `Published per litre of distilled water: ${published}.${input.approximation ? ` ${input.approximation}` : ''}${input.remark ? ` ${input.remark}` : ''}`,
    conversion: input.approximation ? 'approximation' : 'exact',
    ...(input.gh !== undefined ? { publishedGh: input.gh } : {}),
    ...(input.kh !== undefined ? { publishedKh: input.kh } : {}),
  };
}

/**
 * Salt-only recipes from Robert Asami's Watering Hole (page updated 11/26/2026).
 * Left out: recipes that need bottled or carbonated water (Dongze, HustinJam's
 * Gerolsteiner and Vichy, Empirical Glacial, Kimoi lv.3), ones without per-litre
 * amounts (arabica.standard.error, APAX Konflux concentrate), Still Coffee (its
 * parts and its stated total disagree), and the Week 1 days (in their own group).
 */
export const ROBERT_ASAMI_RECIPES: ExternalRecipe[] = [
  recipe({
    id: 'roberta-omni', name: 'A Waste of Coffee — Omni', attribution: 'Recipe credited to Mitch Hale (A Waste of Coffee)',
    method: 'Filter', gh: 64, kh: 32,
    built: fromPublishedGrams({ epsom: 0.108, cacl2Anhydrous: 0.022, bakingSoda: 0.054 }),
  }),
  recipe({
    id: 'roberta-alex-levitt', name: 'Alex Levitt — Alex’s Water', attribution: 'Recipe credited to Alex Levitt',
    method: 'Filter', gh: 60, kh: 20,
    built: fromPublishedGrams({ epsom: 0.049, mgFlake: 0.041, cacl2Anhydrous: 0.022, bakingSoda: 0.034 }),
  }),
  recipe({
    id: 'roberta-aviary-filter', name: 'Aviary — Filter', attribution: 'Recipe credited to Aviary',
    // The page's per-salt breakdown (~39 + ~23 GH) matches these grams; Aviary's headline figure is 58 GH.
    method: 'Filter', gh: 62, kh: 27,
    built: fromPublishedGrams({ epsom: 0.095, cacl2Anhydrous: 0.026, bakingSoda: 0.044 }),
    remark: 'Aviary quotes 58 GH; these amounts give about 62 GH, matching the source’s per-salt breakdown.',
  }),
  recipe({
    id: 'roberta-aviary-espresso', name: 'Aviary — Espresso', attribution: 'Recipe credited to Aviary',
    method: 'Espresso', gh: 20, kh: 60,
    built: fromPublishedGrams({ epsom: 0.028, cacl2Anhydrous: 0.010, bakingSoda: 0.100 }),
  }),
  recipe({
    id: 'roberta-bkg-moka', name: 'BKG Coffee Roasters — Moka Pot', attribution: 'Recipe credited to BKG Coffee Roasters',
    method: 'Espresso', gh: 92.9, kh: 7.9,
    built: fromPublishedGrams({ epsom: 0.133, gypsum: 0.067, bakingSoda: 0.013 }),
  }),
  recipe({
    id: 'roberta-brewman-filter', name: 'Brewman — Filter', attribution: 'Recipe credited to Brewman',
    method: 'Filter / tap-water proxy', gh: 50, kh: 18,
    built: fromPublishedGrams({ epsom: 0.025, cacl2Anhydrous: 0.044, bakingSoda: 0.030 }),
    approximation: 'The source calls this a proxy for a natural Tokyo water.',
  }),
  recipe({
    id: 'roberta-cafe-by-chris-clarity', name: 'Cafe by Chris — Clarity', attribution: 'Recipe credited to Cafe by Chris',
    method: 'Filter', gh: 30, kh: 10,
    built: fromPublishedGrams({ epsom: 0.0368, cacl2Anhydrous: 0.0166, bakingSoda: 0.0168 }),
  }),
  recipe({
    id: 'roberta-hendon', name: 'Chris Hendon — Hendon Water', attribution: 'Recipe credited to Chris Hendon',
    method: 'Espresso', gh: 99, kh: 31,
    built: fromPublishedGrams({ epsom: 0.243, potassiumBicarbonate: 0.062 }),
  }),
  recipe({
    id: 'roberta-coffee-roast-co-sca', name: 'Coffee Roast Co. — SCA-target DIY', attribution: 'Recipe credited to Coffee Roast Co.',
    method: 'Espresso', gh: 116.2, kh: 0,
    built: fromPublishedGrams({ epsom: 0.175, cacl2Anhydrous: 0.050 }),
  }),
  recipe({
    id: 'roberta-dan-eils', name: 'Dan Eils — Pourover', attribution: 'Recipe credited to Dan Eils',
    method: 'Filter', gh: 118, kh: 50,
    built: fromPublishedGrams({ mgFlake: 0.100, cacl2Anhydrous: 0.076, potassiumBicarbonate: 0.100 }),
  }),
  recipe({
    id: 'roberta-fam-29th', name: 'Fam’s 29th Wave', attribution: 'Recipe credited to fam',
    method: 'Espresso', gh: 20, kh: 90,
    built: fromPublishedGrams({ epsom: 0.049, bakingSoda: 0.151 }),
  }),
  recipe({
    id: 'roberta-fam-69th', name: 'Fam’s 69th Wave', attribution: 'Recipe credited to fam',
    method: 'Espresso', gh: 60, kh: 90,
    built: fromPublishedGrams({ epsom: 0.148, bakingSoda: 0.151 }),
  }),
  recipe({
    id: 'roberta-kimoi-lv2', name: 'Kimoi — lv.2', attribution: 'Recipe credited to Kimoi.coffee',
    method: 'Filter', gh: 40, kh: 10,
    built: fromHardness([
      { ingredient: 'mgFlake', gh: 25 },
      { ingredient: 'gypsum', gh: 10 },
      { ingredient: 'cacl2Anhydrous', gh: 5 },
      { ingredient: 'bakingSoda', kh: 5 },
      { ingredient: 'potassiumBicarbonate', kh: 5 },
      { ingredient: 'salt', ppm: 10 },
    ]),
    approximation: 'Published as GH/KH per salt. Vera salt is shown as NaCl, and the 2 drops of silica per gallon are left out.',
  }),
  recipe({
    id: 'roberta-melbourne', name: 'Melbourne Water Replication', attribution: 'Recipe credited to Melbourne municipal water',
    method: 'Filter / tap-water proxy', gh: 50, kh: 20,
    built: fromPublishedGrams({ epsom: 0.122, bakingSoda: 0.034 }),
    approximation: 'The source calls this an approximation of Melbourne’s tap water.',
  }),
  recipe({
    id: 'roberta-nomad', name: 'Nomad — Brew Water', attribution: 'Recipe credited to Nomad',
    method: 'Filter', gh: 80, kh: 50,
    built: fromPublishedGrams({ cacl2Anhydrous: 0.066, mgFlake: 0.040, potassiumBicarbonate: 0.090, bakingSoda: 0.008 }),
  }),
  recipe({
    id: 'roberta-norml', name: 'Norml — Filter', attribution: 'Recipe credited to Norml',
    method: 'Filter', gh: 81, kh: 3.6,
    built: fromPublishedGrams({ epsom: 0.0375, gypsum: 0.05, mgFlake: 0.075, salt: 0.0175, bakingSoda: 0.006 }),
  }),
  recipe({
    id: 'roberta-long-ratio-soup', name: 'Robert Asami — Long Ratio Soup', attribution: 'Recipe by Robert Asami',
    method: 'Espresso', gh: 25, kh: 70,
    built: fromPublishedGrams({ epsom: 0.037, mgFlake: 0.010, cacl2Anhydrous: 0.0055, bakingSoda: 0.100, potassiumBicarbonate: 0.020, salt: 0.010 }),
  }),
  recipe({
    id: 'roberta-rpavalis-boiler', name: 'RPavalis — Non-scaling Boiler', attribution: 'Recipe credited to RPavalis',
    method: 'Espresso', gh: 0, kh: 50,
    built: fromPublishedGrams({ potassiumBicarbonate: 0.100 }),
  }),
  recipe({
    id: 'roberta-sw-qc', name: 'S&W — QC Water', attribution: 'Recipe credited to S&W',
    method: 'Filter', gh: 70, kh: 45,
    built: fromPublishedGrams({ epsom: 0.172, bakingSoda: 0.076 }),
  }),
  recipe({
    id: 'roberta-scenery', name: 'Scenery — Filter', attribution: 'Recipe credited to Scenery',
    method: 'Filter', gh: 36, kh: 18,
    built: fromPublishedGrams({ cacl2Anhydrous: 0.040, bakingSoda: 0.030 }),
    approximation: 'The source assumes calcium chloride and baking soda; anhydrous calcium chloride matches its stated GH.',
  }),
  recipe({
    id: 'roberta-sey-house-2025', name: 'Sey — House 2025', attribution: 'Recipe credited to Lance H (Sey)',
    method: 'Filter', gh: 35, kh: 10,
    built: fromPublishedGrams({ mgFlake: 0.030, cacl2Anhydrous: 0.022, potassiumBicarbonate: 0.020 }),
  }),
  recipe({
    id: 'roberta-sey-shop-2026', name: 'Sey — Shop Water 7/2026', attribution: 'Recipe credited to Sey',
    method: 'Filter', gh: 22, kh: 12,
    built: fromPublishedGrams({ cacl2Dihydrate: 0.024, epsom: 0.014, bakingSoda: 0.018, potassiumBicarbonate: 0.0017 }),
  }),
  recipe({
    id: 'roberta-holy-water', name: 'Holy Water', attribution: 'Recipe credited to StriveForTone',
    method: 'Filter', gh: 62, kh: 23,
    built: fromPublishedGrams({ epsom: 0.152, potassiumBicarbonate: 0.046 }),
  }),
  recipe({
    id: 'roberta-substance', name: 'Substance', attribution: 'Recipe credited to Substance',
    method: 'Filter', gh: 90, kh: 40,
    built: fromPublishedGrams({ gypsum: 0.108, epsom: 0.066, bakingSoda: 0.066 }),
  }),
  recipe({
    id: 'roberta-subtext', name: 'Subtext', attribution: 'Recipe credited to Subtext',
    method: 'Filter', gh: 75, kh: 25,
    built: fromPublishedGrams({ cacl2Anhydrous: 0.042, epsom: 0.092, bakingSoda: 0.042 }),
    approximation: 'The source notes that the salt types were assumed.',
  }),
  recipe({
    id: 'roberta-terebat', name: 'Terebat', attribution: 'Recipe credited to Terebat',
    method: 'Filter',
    built: fromPublishedGrams({ mgFlake: 0.04, bakingSoda: 0.01, salt: 0.02 }),
    approximation: 'The source uses spring salt; it is shown here as NaCl.',
  }),
  recipe({
    id: 'roberta-coffee-chronicler', name: 'The Coffee Chronicler — Natural Calcium', attribution: 'Recipe credited to Asser Christensen (The Coffee Chronicler)',
    method: 'Filter', gh: 40, kh: 10,
    built: fromPublishedGrams({ cacl2Dihydrate: 0.037, gypsum: 0.026, bakingSoda: 0.017, salt: 0.014 }),
    approximation: 'The source uses sea salt; it is shown here as NaCl.',
  }),
  recipe({
    id: 'roberta-picky-chemist-qc', name: 'The Picky Chemist — QC Water', attribution: 'Recipe credited to The Picky Chemist',
    method: 'Filter', gh: 63, kh: 23,
    built: fromPublishedGrams({ epsom: 0.155, bakingSoda: 0.040 }),
    approximation: 'The source builds it on Montcalm mineral water; this version uses distilled water.',
  }),
  recipe({
    id: 'roberta-tww-espresso', name: 'Third Wave Water — Espresso', attribution: 'Product recipe credited to Third Wave Water',
    method: 'Espresso', gh: 160, kh: 67,
    built: fromPublishedGrams({ epsom: 0.394, bakingSoda: 0.113 }),
    approximation: 'A calculator stand-in; the commercial packet has a different mineral breakdown.',
  }),
  recipe({
    id: 'roberta-tww-light', name: 'Third Wave Water — Light Roast', attribution: 'Product recipe credited to Third Wave Water',
    method: 'Filter', gh: 165.7, kh: 48,
    built: fromPublishedGrams({ epsom: 0.408, bakingSoda: 0.080 }),
    approximation: 'A calculator stand-in; the commercial packet has a different mineral breakdown.',
  }),
  recipe({
    id: 'roberta-oslo-tap', name: 'Tim Wendelboe — Oslo Tap', attribution: 'Recipe credited to Tim Wendelboe',
    method: 'Filter / tap-water proxy', gh: 37, kh: 28,
    built: fromPublishedGrams({ cacl2Anhydrous: 0.041, bakingSoda: 0.047 }),
    approximation: 'The source calls this a seasonal proxy for Oslo tap water.',
  }),
  recipe({
    id: 'roberta-vibrant', name: 'Vibrant — First Custom Water', attribution: 'Recipe credited to Vibrant Coffee Roasters',
    method: 'Filter', gh: 96, kh: 48,
    built: fromPublishedGrams({ cacl2Anhydrous: 0.053, mgFlake: 0.098, bakingSoda: 0.040, potassiumBicarbonate: 0.048 }),
    approximation: 'Vibrant doses Lotus drops; these grams are the source’s conversion of its ppm values.',
  }),
  recipe({
    id: 'roberta-wac-2022', name: 'World AeroPress Championship 2022', attribution: 'Competition water credited to the World AeroPress Championship',
    method: 'Filter', gh: 100, kh: 50,
    built: fromPublishedGrams({ mgFlake: 0.102, cacl2Anhydrous: 0.055, bakingSoda: 0.084 }),
  }),
  recipe({
    id: 'roberta-xliii', name: 'XLIII Coffee — Optimum Brewing Water', attribution: 'Recipe credited to XLIII Coffee',
    method: 'Filter', gh: 65, kh: 0,
    // 20 mL of an 8 g/L Epsom solution made up to 1 L.
    built: fromPublishedGrams({ epsom: 0.16 }),
  }),
];
