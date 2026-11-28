import {
  SALTS,
  type SaltRecipe,
} from './waterData';

export type Week1Recipe = {
  id: string;
  /** Shown when the recipe is handed to another tool (e.g. "Day 5 pourover recipe"). */
  name?: string;
  targets: Record<string, number>;
  formIdx: Record<string, number>;
  /** Batch size picked in the guide, in liters. */
  liters?: number;
};

/** One line of Robert's gram list, in his order and wording. */
export type Week1Ingredient = {
  saltId: string;
  formIdx: number;
  /** Grams per 1 L, as published. */
  grams: number;
  /** The salt as Robert names it in the gram list. */
  name: string;
  /** His per-salt line, e.g. "60ppm GH". */
  breakdown: string;
  /** His inline remark on this line, e.g. "(ehh, call it 0.15g)". */
  remark?: string;
};

export type Week1Day = {
  day: number;
  label: string;
  title: string;
  subtitle: string;
  /** Robert's GH/KH header, e.g. "60GH/15KH". */
  header: string;
  description: string;
  /** Robert's "Source" line, where the day has one. */
  source?: { text: string; href: string };
  ingredients: Week1Ingredient[];
  /** Robert's note under the gram list, where there is one. */
  doseNote?: string;
  targets: Record<string, number>;
  formIdx: Record<string, number>;
  displayTargets: Record<string, string>;
};

const massTargets = (
  masses: Record<string, number>,
  forms: Record<string, number>,
): Record<string, number> => Object.fromEntries(
  Object.entries(masses).map(([saltId, massMg]) => {
    const salt = SALTS.find(item => item.id === saltId);
    const formIdx = forms[saltId] ?? salt?.defaultFormIdx ?? 0;
    const form = salt?.hydrationForms[formIdx] ?? salt?.hydrationForms[0];
    return [saltId, salt && form ? (massMg * salt.anhydrousMass) / form.molarMass : 0];
  }),
);

export function equivalentSaltTarget(
  sourceSaltId: string,
  destinationSaltId: string,
  ionId: string,
  sourceTarget: number,
): number {
  const sourceSalt = SALTS.find(salt => salt.id === sourceSaltId);
  const destinationSalt = SALTS.find(salt => salt.id === destinationSaltId);
  const sourceFraction = sourceSalt?.ions.find(ion => ion.ionId === ionId)?.fraction ?? 0;
  const destinationFraction = destinationSalt?.ions.find(ion => ion.ionId === ionId)?.fraction ?? 0;
  if (!Number.isFinite(sourceTarget) || sourceTarget <= 0 || sourceFraction <= 0 || destinationFraction <= 0) {
    return 0;
  }
  return Number(((sourceTarget * sourceFraction) / destinationFraction).toFixed(6));
}

const EPSOM = { saltId: 'mgso4', formIdx: 1, name: 'epsom salt' } as const;
const CACL2 = { saltId: 'cacl2', formIdx: 0, name: 'calcium chloride anhydrous' } as const;
const BAKING_SODA = { saltId: 'nahco3', formIdx: 0, name: 'sodium bicarbonate' } as const;
const POTASSIUM_BICARBONATE = { saltId: 'khco3', formIdx: 0, name: 'potassium bicarbonate' } as const;
const MGCL2 = { saltId: 'mgcl2', formIdx: 1, name: 'magnesium chloride' } as const;
const SALT = { saltId: 'nacl', formIdx: 0, name: 'sodium chloride' } as const;
const TINY_DOSES = '(good luck measuring these tiny doses)';

type SourceDay = Omit<Week1Day, 'label' | 'title' | 'subtitle' | 'targets' | 'formIdx' | 'displayTargets'>;

/** Robert Asami's Week 1 filter recipes, as published at robertasami.com/water#rasamifilter. */
const SOURCE_DAYS: SourceDay[] = [
  {
    day: 1,
    header: '60GH/15KH',
    description: "Intended to be closest to getting you started with materials you may already have at home. It should NOT be considered an end point. This recipe is based off of Holy Water but with more common household minerals. If you go out of order and jump straight to the end, you've done this wrong and haven't learned anything.",
    source: { text: 'Based off of Holy Water', href: 'https://www.robertasami.com/water' },
    ingredients: [
      { ...EPSOM, grams: 0.148, breakdown: '60ppm GH', remark: '(ehh, call it 0.15g)' },
      { ...BAKING_SODA, grams: 0.025, breakdown: '15ppm KH' },
    ],
  },
  {
    day: 2,
    header: '40GH/15KH',
    description: 'The second recipe from the introductory blog post. This recipe is intended to create contrast with the Day 1 recipe. It should NOT be considered an end point. It is intended for lighter washed coffees, but is flexible to work with most light roasts. There is a lot of calcium to dissolve, you will likely need to stir it up quite well overnight.',
    source: { text: 'The second recipe from the introductory blog post', href: 'https://www.robertasami.com/coffee/water-you-doing' },
    ingredients: [
      { ...CACL2, grams: 0.044, breakdown: '40ppm GH' },
      { ...BAKING_SODA, grams: 0.025, breakdown: '15ppm KH' },
    ],
  },
  {
    day: 3,
    header: '60GH/15KH',
    description: 'This recipe starts to touch on blending minerals. Consider how you like this water vs. the day 2 recipe; this recipe gauges how you feel about magnesium.',
    ingredients: [
      { ...EPSOM, grams: 0.100, breakdown: '40ppm GH' },
      { ...CACL2, grams: 0.022, breakdown: '20ppm GH' },
      { ...BAKING_SODA, grams: 0.025, breakdown: '15ppm KH' },
    ],
  },
  {
    day: 4,
    header: '60GH/15KH',
    description: "Compared to the Day 3 recipe, we've flipped the primary GH mineral and are leaning heavier towards calcium. At this point, consider which way you lean - preferring calcium or magnesium.",
    ingredients: [
      { ...EPSOM, grams: 0.050, breakdown: '20ppm GH' },
      { ...CACL2, grams: 0.044, breakdown: '40ppm GH' },
      { ...BAKING_SODA, grams: 0.025, breakdown: '15ppm KH' },
    ],
  },
  {
    day: 5,
    header: '60GH/15KH',
    description: "Now we're playing with alternative minerals. For example, we used epsom salt as the Mg source; you could swap it for magnesium chloride flakes. Note that this requires different calculations, and this specific example introduces more chlorides (when used with CaCl2).",
    ingredients: [
      { ...EPSOM, grams: 0.074, breakdown: '30ppm GH' },
      { ...CACL2, grams: 0.033, breakdown: '30ppm GH' },
      { ...POTASSIUM_BICARBONATE, grams: 0.030, breakdown: '15ppm KH' },
    ],
  },
  {
    day: 6,
    header: '45GH/15KH/15ppm NaCl',
    description: "We're adding more complexity, and starting to introduce minerals that don't quite fit the GH/KH paradigm so far.",
    ingredients: [
      { ...MGCL2, grams: 0.030, breakdown: '15ppm GH' },
      { ...EPSOM, grams: 0.037, breakdown: '15ppm GH' },
      { ...CACL2, grams: 0.017, breakdown: '15ppm GH' },
      { ...BAKING_SODA, grams: 0.017, breakdown: '10ppm KH' },
      { ...POTASSIUM_BICARBONATE, grams: 0.010, breakdown: '5ppm KH' },
      { ...SALT, grams: 0.015, breakdown: '15ppm' },
    ],
    doseNote: TINY_DOSES,
  },
  {
    day: 7,
    header: '30GH/10KH, 20ppm NaCl',
    description: "If you skipped the first 6 days and expect this to be the best recipe, that is not the goal of this sequence. Now we're going for a different effect.",
    ingredients: [
      { ...EPSOM, grams: 0.037, breakdown: '15ppm GH' },
      { ...CACL2, grams: 0.017, breakdown: '15ppm GH' },
      { ...BAKING_SODA, grams: 0.008, breakdown: '5ppm KH' },
      { ...POTASSIUM_BICARBONATE, grams: 0.010, breakdown: '5ppm KH' },
      { ...SALT, grams: 0.020, breakdown: '20ppm' },
    ],
    doseNote: TINY_DOSES,
  },
];

export const WEEK1_INTRO = 'If you take “famous” recipes, it might taste good, but you likely miss building the fundamentals. This is a set of recipes to start you out through that journey.';

/** Robert's "Next steps" after Day 7: his opinions paragraph and his things to try. */
export const WEEK1_NEXT_STEPS = {
  opinions: 'After going through the above recipes, you may have some opinions such as: "I liked epsom salt more than CaCl2", "I can/can\'t see myself regularly working with recipes using many mineral sources", "I had a clear favorite recipe for my beans + grinder."',
  thingsToTryLead: 'Some things to try from here:',
  thingsToTry: [
    'Take your favorite recipe and iterate on it.',
    'Raise or lower buffer (KH) - we mostly stuck to 15KH, but you could go as low as 5.',
    'Try varying mineral sources - you may find a certain brand/source of sea salt tastes different.',
    'Find a "base" recipe for different bean types - for example, if you like your naturals to express juicy and fruity, you may seek a base water for that style, compared to a bright and floral base water for washed coffees.',
  ],
};

export const DAYS: Week1Day[] = SOURCE_DAYS.map(source => {
  const forms = Object.fromEntries(source.ingredients.map(item => [item.saltId, item.formIdx]));
  return {
    ...source,
    label: `DAY ${source.day}`,
    title: `Day ${source.day} pourover recipe`,
    subtitle: 'Pourover/Filter',
    formIdx: forms,
    targets: massTargets(Object.fromEntries(source.ingredients.map(item => [item.saltId, item.grams * 1000])), forms),
    displayTargets: Object.fromEntries(source.ingredients.map(item => [item.saltId, item.breakdown])),
  };
});

const DAY5_ORIGINAL_TARGETS = DAYS[4].targets;

export const DAY5_MGCL2_TARGET = equivalentSaltTarget(
  'mgso4',
  'mgcl2',
  'magnesium',
  DAY5_ORIGINAL_TARGETS.mgso4,
);
export const DAY5_NAHCO3_TARGET = equivalentSaltTarget(
  'khco3',
  'nahco3',
  'bicarbonate',
  DAY5_ORIGINAL_TARGETS.khco3,
);

export const ROBERT_ASAMI_WEEK1_SALT_RECIPES: SaltRecipe[] = DAYS.map(day => ({
  id: `robert-asami-week1-day-${day.day}`,
  name: day.title,
  salts: Object.fromEntries(
    Object.entries(day.targets)
      .filter(([, target]) => target > 0)
      .map(([saltId, target]) => [
        saltId,
        {
          target: String(target),
          formIdx: day.formIdx[saltId] ?? SALTS.find(salt => salt.id === saltId)?.defaultFormIdx ?? 0,
        },
      ]),
  ),
  source: 'Robert Asami · Week 1',
  method: day.subtitle,
  notes: day.description,
  conversion: 'exact',
}));

export const ROBERT_ASAMI_WEEK1_RECIPE_PICKER_GROUP = {
  label: 'Robert Asami · Week 1',
  options: ROBERT_ASAMI_WEEK1_SALT_RECIPES.map(recipe => ({
    value: `recipe:${recipe.id}`,
    label: recipe.name,
  })),
};
