export type ConcentrateTourBranch = 'recipe' | 'stock-builder' | 'lotus';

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

const RECIPE_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'concentrate-recipe-overview',
    title: 'Your recipe',
    description: 'This recipe came from Calculator. Choose a bottle arrangement, set concentrate strength, and review the drinking-water values here.',
    illustrationKey: 'recipe-concentrate-overview',
  },
  {
    targetTestId: 'mass-recipe-stock-arrangement',
    title: 'Choose a stock arrangement',
    description: [
      'Separate salts — one stock per active salt; more control, more bottles.',
      'GH + KH — compatible salts are grouped into hardness, alkalinity, and citrate stocks. Only groups used by this recipe appear.',
      'All-in-one — all active salts share one stock, keeping recipe proportions together for simpler dosing; safe strength may be lower.',
    ].join('\n'),
    illustrationKey: 'recipe-stock-arrangement',
  },
  {
    targetTestId: 'diy-recipe-dilution-control',
    title: 'Set concentrate strength',
    description: 'Choose 1 part concentrate to N parts water. The app keeps the bottle mix inside its modeled precipitation limits.',
    illustrationKey: 'recipe-stock-weight',
  },
  {
    targetTestId: 'diy-recipe-drinking-water',
    title: 'Review your drinking water',
    description: 'See the recipe’s final GH, KH and TDS for drinking water. Changing the bottle strength keeps these recipe values the same.',
    illustrationKey: 'recipe-dose-result',
  },
  {
    targetTestId: 'mass-recipe-preparation-card',
    title: 'Check bottle contents',
    description: 'Each bottle lists its salts and weights. Open Advanced recipe details for per-salt targets and solubility information.',
    illustrationKey: 'recipe-preparation',
  },
];

const STOCK_BUILDER_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'mass-stock-composition',
    title: 'Choose a mineral',
    description: 'Select one salt and its hydration form. The form changes the amount to weigh.',
    illustrationKey: 'stock-builder-mineral',
  },
  {
    targetTestId: 'mass-shared-calibration-fields',
    title: 'Calibrate the dropper',
    description: 'Measure plain-water drops for each tip style. The selected style is used for the dose estimate.',
    illustrationKey: 'stock-builder-calibration',
  },
  {
    targetTestId: 'mass-stock-setup',
    title: 'Set stock and brew size',
    description: 'Choose the finished concentrate weight and the amount of brewing water this stock should treat.',
    illustrationKey: 'stock-builder-setup',
  },
  {
    targetTestId: 'mass-stock-dose',
    title: 'Choose the dose target',
    description: 'Set a per-drop target in CaCO₃-equivalent ppm or physical salt mg/L. Stock strength and preparation update automatically as you change it.',
    illustrationKey: 'stock-builder-dose',
  },
  {
    targetTestId: 'mass-stock-preparation-card',
    title: 'Follow the preparation',
    description: 'Tare the bottle, add the salt, then add water to the finished target weight. Leave headspace so you can shake it.',
    illustrationKey: 'stock-builder-preparation',
  },
];

const LOTUS_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'lotus-dropper-field',
    title: 'Choose a dropper',
    description: 'Pick the mineral stock you want to prepare. Its salt and hydration form are shown beside the selector.',
    illustrationKey: 'lotus-dropper',
  },
  {
    targetTestId: 'mass-shared-calibration-fields',
    title: 'Calibrate this tip',
    description: 'Measure plain-water drops for this selected tip. Calibrate the other style separately if you use it.',
    illustrationKey: 'lotus-calibration',
  },
  {
    targetTestId: 'lotus-brew-volume-section',
    title: 'Set brewing-water volume',
    description: 'Choose the amount of brewing water. The ppm contribution per drop updates with this volume.',
    illustrationKey: 'lotus-volume',
  },
  {
    targetTestId: 'lotus-per-drop-summary',
    title: 'Read the per-drop amount',
    description: 'Compare the Lotus reference with your calibrated estimate to see how much of this ion each drop adds.',
    illustrationKey: 'lotus-per-drop',
  },
  {
    targetTestId: 'lotus-bottle-volume',
    title: 'Choose a bottle size',
    description: 'Choose a 60 or 100 mL bottle. Watermancer keeps the stock strength fixed and calculates the salt and water to weigh.',
    illustrationKey: 'lotus-stock-preparation',
  },
];

export function getConcentrateTourSteps(
  branch: ConcentrateTourBranch,
  hasRecipeHandoff: boolean,
): ConcentrateTourStep[] {
  if (branch === 'recipe' && !hasRecipeHandoff) {
    return [{
      targetTestId: 'concentrate-empty-state',
      title: 'Start with a recipe',
      description: 'Choose a recipe in Calculator, then open its concentrate plan to see the stock weights and dose.',
      action: 'calculator',
      illustrationKey: 'recipe-concentrate-empty',
    }];
  }

  if (branch === 'recipe') return RECIPE_STEPS;
  if (branch === 'stock-builder') return STOCK_BUILDER_STEPS;
  return LOTUS_STEPS;
}
