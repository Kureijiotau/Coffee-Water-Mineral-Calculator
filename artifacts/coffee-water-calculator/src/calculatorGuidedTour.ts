import type { GuidedTourStep } from './guidedTour';

export type CalculatorTourMode = 'brewer' | 'alchemist' | 'watermancer' | 'lotus';

const TOUR_STORAGE_KEYS: Record<CalculatorTourMode, string> = {
  brewer: 'watermancer.brewer-tour.v1',
  alchemist: 'watermancer.alchemist-tour.v1',
  watermancer: 'watermancer.watermancer-tour.v1',
  lotus: 'watermancer.lotus-tour.v1',
};

/** The latest update seen of each tour, so new steps are shown once to people who saw it before. */
const TOUR_UPDATE_STORAGE_KEYS: Record<CalculatorTourMode, string> = {
  brewer: 'watermancer.brewer-tour.update',
  alchemist: 'watermancer.alchemist-tour.update',
  watermancer: 'watermancer.watermancer-tour.update',
  lotus: 'watermancer.lotus-tour.update',
};

/** Steps added in update 1 (2026-12): importing recipe cards, and Watermancer's Strength. */
const IMPORT_CARD_DESCRIPTION = 'Tap Import and pick a recipe card, yours or someone else’s: a saved card, a screenshot, a photo or a text file. You can also paste or drop it here. You check what was read before it’s used.';

function importCardStep(targetTestId: string): GuidedTourStep {
  return {
    targetTestId,
    title: 'Import any recipe card',
    description: IMPORT_CARD_DESCRIPTION,
    illustrationKey: 'import-recipe-card',
    addedInUpdate: 1,
  };
}

const BREWER_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'brewer-batch-volume',
    title: 'Set your batch volume',
    description: 'Choose how much finished water you’re making. The recipe doses are calculated for this amount.',
    illustrationKey: 'brewer-batch-volume',
  },
  {
    targetTestId: 'brewer-mineral-recipe',
    title: 'Build the mineral recipe',
    description: 'Set each mineral target here. Brewer groups GH and KH contributors and updates the direct salt amounts in milligrams.',
    illustrationKey: 'brewer-mineral-recipe',
  },
  importCardStep('recipe-import-button'),
  {
    targetTestId: 'brewer-salt-summary',
    title: 'Check the recipe summary',
    description: 'GH, KH, TDS, and their ratio give you a quick check of the salt recipe.',
    illustrationKey: 'brewer-salt-summary',
  },
  {
    targetTestId: 'salt-units-explainer-trigger',
    title: 'See how salts break down',
    description: 'After the tour, open the Salt & ion guide to see how each salt breaks down into ions and how those ions contribute to GH and KH.',
    illustrationKey: 'brewer-salt-summary',
  },
  {
    targetTestId: 'brewer-recipe-steps',
    title: 'Follow the dosing steps',
    description: 'Open the checklist to weigh salts or dose calibrated concentrate into RO or distilled water. Save it as an image to keep a recipe card you can import later.',
    illustrationKey: 'brewer-recipe-steps',
  },
];

const ALCHEMIST_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'alchemist-batch-volume',
    title: 'Set your batch volume',
    description: 'Choose the final amount you want to make. Salt targets and direct doses use this batch size.',
    illustrationKey: 'alchemist-batch-volume',
  },
  {
    targetTestId: 'alchemist-mineral-water-base',
    title: 'Add mineral water if needed',
    description: 'This optional, collapsed section lets you count bottled or mineral water toward the finished recipe.',
    illustrationKey: 'alchemist-mineral-water-base',
  },
  {
    targetTestId: 'alchemist-mineral-recipe',
    title: 'Create or choose a recipe',
    description: 'Choose, save, share, or import a mineral recipe. Adjust salt targets and hydration forms, or send it to Concentrates.',
    illustrationKey: 'alchemist-mineral-recipe',
  },
  importCardStep('recipe-import-button'),
  {
    targetTestId: 'alchemist-ion-watch',
    title: 'Review the ion check',
    description: 'Aiki’s check shows whether modeled ions are within the selected profile’s ranges. It does not change your recipe.',
    illustrationKey: 'alchemist-ion-watch',
  },
  {
    targetTestId: 'alchemist-salt-summary',
    title: 'Review the salt-only summary',
    description: 'This shows GH, KH, and TDS from salts. Mineral-water contributions are accounted for separately.',
    illustrationKey: 'alchemist-salt-summary',
  },
  {
    targetTestId: 'salt-units-explainer-trigger',
    title: 'See how salts break down',
    description: 'After the tour, open the Salt & ion guide to see how each salt breaks down into ions and how those ions contribute to GH and KH.',
    illustrationKey: 'alchemist-salt-summary',
  },
  {
    targetTestId: 'alchemist-recipe-steps',
    title: 'Open Recipe steps',
    description: 'Review the preparation instructions for this recipe, then save them as an image: a recipe card you can import again later.',
    illustrationKey: 'alchemist-recipe-steps',
  },
];

const WATERMANCER_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'watermancer-ion-targets',
    title: 'Choose your ion targets',
    description: 'Start with a saved profile or set ion goals directly. You can also work backwards: add water and salts first, then tap Save to keep the result as a new profile. Picking it later brings the same waters and salts back.',
    illustrationKey: 'ion-targets',
  },
  importCardStep('watermancer-import-recipe'),
  {
    targetTestId: 'watermancer-strength-toggle',
    title: 'Scale the recipe with Strength',
    description: 'Strength scales every ion target, from 0 to 200% of the profile (100% is the profile as it is). Make the same water lighter or stronger, then use Find the best match to update the waters and salts.',
    illustrationKey: 'recipe-strength',
    addedInUpdate: 1,
  },
  {
    targetTestId: 'watermancer-batch-volume',
    title: 'Set your finished volume',
    description: 'Choose how much water you want to make. Water amounts and salt doses are based on this batch size.',
    illustrationKey: 'batch-volume',
  },
  {
    targetTestId: 'watermancer-water-sources',
    title: 'Add source waters',
    description: 'Optionally add bottled or mineral water. Its modeled ions count toward your final targets.',
    illustrationKey: 'source-waters',
  },
  {
    targetTestId: 'watermancer-salts',
    title: 'Choose salts and doses',
    description: 'Select which salts Watermancer may use. Editing a dose holds it fixed while the match adjusts the other selected salts.',
    illustrationKey: 'salts',
  },
  {
    targetTestId: 'watermancer-auto-match',
    title: 'Run Precision Auto-match',
    description: 'Tap it open, then use Find the best match to apply the best available salt and water plan for your selected targets.',
    illustrationKey: 'auto-match',
  },
  {
    targetTestId: 'watermancer-final-mixture',
    title: 'Review the final mixture',
    description: 'Compare the modeled final ions and summary with your target profile before preparing the water.',
    illustrationKey: 'final-mixture',
  },
  {
    targetTestId: 'watermancer-recipe-steps',
    title: 'Open Recipe steps',
    description: 'Review the water and salt amounts for the current plan, along with its preparation steps. Save them as an image to keep a recipe card you can import later.',
    illustrationKey: 'recipe-steps',
  },
];

/** The Lotus tab (2027-01-01). The phone's Lotus screen uses the same steps. */
export const LOTUS_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'lotus-recipe-section',
    title: 'Pick a recipe to match',
    description: 'Choose one of Lotus’s recipes, one of yours, or any recipe in the app. The % shows how close your drops come, and Match with Lotus picks the closest whole drops.',
  },
  {
    targetTestId: 'lotus-bottles-section',
    title: 'Set the batch and the drops',
    description: 'Set your batch and your dropper tip, then tap − or + for whole drops of each bottle. Turn off a bottle you don’t have.',
  },
  {
    targetTestId: 'lotus-readings',
    title: 'Check the readings',
    description: 'GH, KH, TDS and each mineral change with every drop. With a recipe picked, its targets show beside them.',
  },
  {
    targetTestId: 'lotus-recipe-steps',
    title: 'Get the recipe card',
    description: 'Drops per bottle, ready to follow. Save the drops as your own recipe, or the card as a picture to share or import later.',
  },
];

export function getCalculatorTourSteps(mode: CalculatorTourMode): GuidedTourStep[] {
  if (mode === 'brewer') return BREWER_STEPS;
  if (mode === 'alchemist') return ALCHEMIST_STEPS;
  if (mode === 'lotus') return LOTUS_STEPS;
  return WATERMANCER_STEPS;
}

/** The latest tour update, or 0 when the tour has had none. */
export function calculatorTourUpdate(mode: CalculatorTourMode): number {
  return Math.max(0, ...getCalculatorTourSteps(mode).map(step => step.addedInUpdate ?? 0));
}

/** Steps added since the update this person last saw. */
export function getCalculatorTourUpdateSteps(mode: CalculatorTourMode): GuidedTourStep[] {
  const seen = seenCalculatorTourUpdate(mode);
  return getCalculatorTourSteps(mode).filter(step => (step.addedInUpdate ?? 0) > seen);
}

function seenCalculatorTourUpdate(mode: CalculatorTourMode): number {
  if (typeof window === 'undefined') return 0;
  try {
    const value = Number(window.localStorage.getItem(TOUR_UPDATE_STORAGE_KEYS[mode]));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

/** Mark the tour's new steps as seen; finishing or skipping the whole tour counts too. */
export function rememberCalculatorTourUpdate(mode: CalculatorTourMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUR_UPDATE_STORAGE_KEYS[mode], String(calculatorTourUpdate(mode)));
  } catch {
    // Keep the tour usable when local storage is unavailable.
  }
}

export function getCalculatorTourLabel(mode: CalculatorTourMode): string {
  return mode === 'brewer' ? 'Brewer' : mode === 'alchemist' ? 'Alchemist' : mode === 'lotus' ? 'Lotus' : 'Watermancer';
}

export function hasSeenCalculatorTour(mode: CalculatorTourMode): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEYS[mode]) === 'seen';
  } catch {
    return false;
  }
}

export function rememberCalculatorTour(mode: CalculatorTourMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEYS[mode], 'seen');
    window.localStorage.setItem(TOUR_UPDATE_STORAGE_KEYS[mode], String(calculatorTourUpdate(mode)));
  } catch {
    // Keep the tour usable when local storage is unavailable.
  }
}
