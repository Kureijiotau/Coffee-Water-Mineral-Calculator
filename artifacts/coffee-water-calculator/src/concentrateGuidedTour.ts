export type ConcentrateTourBranch = 'recipe' | 'stock-builder' | 'lotus' | 'apax';

import type { GuidedTourStep } from './guidedTour';

export type ConcentrateTourStep = GuidedTourStep;

export const CONCENTRATE_TOUR_STORAGE_KEY = 'watermancer.concentrates-tour.v1';

export function hasSeenConcentrateTour(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CONCENTRATE_TOUR_STORAGE_KEY) === 'seen';
  } catch {
    return false;
  }
}

export function rememberConcentrateTour(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONCENTRATE_TOUR_STORAGE_KEY, 'seen');
  } catch {
    // Private browsing settings can disable local storage; keep the tour usable.
  }
}

const PICK_GOAL_STEP: ConcentrateTourStep = {
  targetTestId: 'concentrate-goal-cards',
  title: 'Pick a goal card',
  description: 'Choose DIY for your own stock or a saved recipe, Lotus drops for fixed-strength dropper stocks, or Apax Lab for inspired recipes.',
};

const RECIPE_STEPS: ConcentrateTourStep[] = [
  {
    ...PICK_GOAL_STEP,
  },
  {
    targetTestId: 'concentrate-recipe-overview',
    title: 'Set up your concentrate',
    description: 'Choose a saved recipe and bottle layout. Then adjust the shared strength; the salt weights update together.',
    illustrationKey: 'recipe-concentrate-overview',
  },
  {
    targetTestId: 'diy-recipe-drinking-water',
    title: 'Mix to brewing water',
    description: 'Review the drinking-water GH, KH, and TDS values. Changing concentrate strength keeps these recipe targets the same.',
    illustrationKey: 'recipe-dose-result',
  },
];

const STOCK_BUILDER_STEPS: ConcentrateTourStep[] = [
  {
    ...PICK_GOAL_STEP,
  },
  {
    targetTestId: 'mass-stock-setup',
    title: 'Set up your concentrate',
    description: 'Choose the finished stock weight and brewing-water volume. Calibrate the dropper above and select the tip you use.',
    illustrationKey: 'stock-builder-setup',
  },
  {
    targetTestId: 'mass-stock-dose',
    title: 'Mix to brewing water',
    description: 'Set the salt amount per drop and review the dose for your brewing water. The preparation card lists salt and water weights.',
    illustrationKey: 'stock-builder-dose',
  },
];

const LOTUS_STEPS: ConcentrateTourStep[] = [
  {
    ...PICK_GOAL_STEP,
  },
  {
    targetTestId: 'lotus-bottle-volume',
    title: 'Set up your concentrate',
    description: 'Choose the Lotus dropper and tip, calibrate that tip, and select a bottle size of 60 or 100 mL.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'lotus-brew-volume-section',
    title: 'Mix to brewing water',
    description: 'Set brewing-water volume and drops from each stock. Review the finished mix values and ion breakdown.',
    illustrationKey: 'lotus-volume',
  },
];

const APAX_STEPS: ConcentrateTourStep[] = [
  {
    ...PICK_GOAL_STEP,
  },
  {
    targetTestId: 'apax-concentrate-setup',
    title: 'Set up your concentrate',
    description: 'Choose a product, dropper tip, and bottle size (60 or 100 mL). This changes preparation amounts, not concentrate strength.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'apax-mix-water-volume',
    title: 'Mix to brewing water',
    description: 'Set brewing-water volume and drops from each Apax bottle. Review the finished mix values and ion breakdown.',
    illustrationKey: 'lotus-volume',
  },
];

export function getConcentrateTourSteps(
  branch: ConcentrateTourBranch,
  hasRecipeHandoff: boolean,
): ConcentrateTourStep[] {
  if (branch === 'recipe' && !hasRecipeHandoff) {
    return [
      { ...PICK_GOAL_STEP },
      {
        targetTestId: 'concentrate-empty-state',
        title: 'Set up your concentrate',
        description: 'Choose a saved recipe or open Calculator to create one. The recipe picker and bottle layout are here.',
        action: 'calculator',
        illustrationKey: 'recipe-concentrate-empty',
      },
    ];
  }

  if (branch === 'recipe') return RECIPE_STEPS;
  if (branch === 'stock-builder') return STOCK_BUILDER_STEPS;
  if (branch === 'apax') return APAX_STEPS;
  return LOTUS_STEPS;
}
