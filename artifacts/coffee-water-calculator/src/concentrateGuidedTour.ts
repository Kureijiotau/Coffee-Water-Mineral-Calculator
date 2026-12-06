export type ConcentrateTourBranch = 'recipe' | 'stock-builder' | 'lotus' | 'apax';
export type ConcentrateTourCard = 'diy' | 'lotus' | 'apax';

import type { GuidedTourStep } from './guidedTour';

export type ConcentrateTourStep = GuidedTourStep;

export const CONCENTRATE_TOUR_STORAGE_KEY = 'watermancer.concentrates-tour.v1';
export const CONCENTRATE_TOUR_CARD_STORAGE_PREFIX = 'watermancer.concentrates-tour.v2.';

export function hasSeenConcentrateTour(card?: ConcentrateTourCard): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(CONCENTRATE_TOUR_STORAGE_KEY) === 'seen') {
      return true;
    }
    if (!card) return false;
    return window.localStorage.getItem(`${CONCENTRATE_TOUR_CARD_STORAGE_PREFIX}${card}`) === 'seen';
  } catch {
    return false;
  }
}

export function rememberConcentrateTour(card?: ConcentrateTourCard): void {
  if (typeof window === 'undefined') return;
  try {
    if (card) {
      window.localStorage.setItem(`${CONCENTRATE_TOUR_CARD_STORAGE_PREFIX}${card}`, 'seen');
      return;
    }
    window.localStorage.setItem(CONCENTRATE_TOUR_STORAGE_KEY, 'seen');
  } catch {
    // Private browsing settings can disable local storage; keep the tour usable.
  }
}

/** Shared step: the small dropper switch in every card's title row. */
const DROPPER_STEP: ConcentrateTourStep = {
  targetTestId: 'dropper-tip-chip',
  title: 'Your dropper',
  description: 'Pick the tip you dose with. Tap its drops/mL to calibrate once, or use the default; every card shares the calibration.',
  illustrationKey: 'stock-builder-calibration',
};

/** Shared last step: bottles saved for the Mixer. */
const MY_BOTTLES_STEP: ConcentrateTourStep = {
  targetTestId: 'bottle-shelf-panel',
  title: 'Save bottles for the Mixer',
  description: 'Made a bottle? Tap the green Save to My bottles button under it in Mix brewing water. Saved bottles keep their dropper tip and drop weight, show up here to rename or delete, and can be dosed in the Mixer by drops or grams.',
};

const RECIPE_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'concentrate-recipe-overview',
    title: 'Choose your recipe and layout',
    description: 'Pick a saved or built-in recipe, then choose how its salts are grouped into bottles.',
    illustrationKey: 'recipe-concentrate-overview',
  },
  {
    targetTestId: 'recipe-dose-result',
    title: 'Make your concentrate',
    description: 'Set the strength (or use the safe cap) and bottle size, then weigh each bottle’s salt and water. Hover ? for the limits.',
    illustrationKey: 'recipe-dose-result',
  },
  DROPPER_STEP,
  {
    targetTestId: 'diy-recipe-dose-section',
    title: 'Dose your brewing water',
    description: 'Use the drop mixer to check finished GH, KH, TDS, and ions. Open Details at the bottom for solubility and advanced figures.',
    illustrationKey: 'lotus-volume',
  },
  MY_BOTTLES_STEP,
];

const STOCK_BUILDER_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'mass-diy-controls',
    title: 'Choose a salt and bottle',
    description: 'Pick a single mineral salt, its hydration form, and how much concentrate to make.',
    illustrationKey: 'stock-builder-mineral',
  },
  {
    targetTestId: 'mass-stock-dose',
    title: 'Set what each drop adds',
    description: 'Type what one drop should add. ppm per drop counts for the brewing water set in Mix brewing water below, so changing that amount changes the bottle; mg of salt per drop stays fixed whatever the mixer says. Use safe cap for the strongest bottle that still dissolves.',
    illustrationKey: 'stock-builder-dose',
  },
  {
    targetTestId: 'mass-stock-preparation-card',
    title: 'Make your bottle',
    description: 'Follow the short weigh steps, then Save JPG if you want a copy.',
    illustrationKey: 'stock-builder-preparation',
  },
  DROPPER_STEP,
  {
    targetTestId: 'diy-single-dose-section',
    title: 'Dose your brewing water',
    description: 'Set how much brewing water you make here; a ppm per drop target is counted for this amount. Then dial in drops. Open Details below for per-drop figures, finished-bottle drop weighing, and advanced settings.',
    illustrationKey: 'lotus-volume',
  },
  MY_BOTTLES_STEP,
];

const LOTUS_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'lotus-selected-dropper',
    title: 'Choose a Lotus stock',
    description: 'Pick which Lotus mineral stock you want to prepare, or the optional Epsom stock.',
    illustrationKey: 'lotus-dropper',
  },
  {
    targetTestId: 'lotus-stock-preparation-section',
    title: 'Make your bottle',
    description: 'Pick a bottle size (including Custom), then weigh salt plus distilled water.',
    illustrationKey: 'lotus-stock-preparation',
  },
  DROPPER_STEP,
  {
    targetTestId: 'lotus-dose-section',
    title: 'Dose your brewing water',
    description: 'Optionally weigh drops from a finished bottle, then mix drops into brewing water. Open Details below for bottle strength and per-drop ion breakdowns.',
    illustrationKey: 'lotus-volume',
  },
  MY_BOTTLES_STEP,
];

const APAX_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'apax-concentrate-setup',
    title: 'Choose a Peak Kitchen bottle',
    description: 'Pick Tony, Jamie, Lily, or Connie and a bottle size; each makes one fixed-strength bottle.',
  },
  {
    targetTestId: 'apax-bottle',
    title: 'Make your bottle',
    description: 'Weigh each ingredient in order and top up to the fill weight; weights scale with bottle size while strength stays fixed.',
    illustrationKey: 'recipe-preparation',
  },
  DROPPER_STEP,
  {
    targetTestId: 'apax-dose-section',
    title: 'Dose your brewing water',
    description: 'Review the 3 g/L reference dose and mix drops into brewing water. Open Details below for bottle strength and per-drop ion contents.',
    illustrationKey: 'lotus-volume',
  },
  MY_BOTTLES_STEP,
];

export function getConcentrateTourSteps(
  branch: ConcentrateTourBranch,
  hasRecipeHandoff: boolean,
): ConcentrateTourStep[] {
  if (branch === 'recipe' && !hasRecipeHandoff) {
    return [
      {
        targetTestId: 'concentrate-goal-cards',
        title: 'Choose a concentrate card',
        description: 'Pick DIY for your own recipes or single salts, Lotus drops for fixed-strength mineral bottles, or Peak Kitchen for ready-made blends.',
      },
      {
        targetTestId: 'concentrate-empty-state',
        title: 'Choose a recipe to start',
        description: 'Pick a saved or built-in recipe, or open Calculator to build one. Then follow Choose, Make, Dose, and Details.',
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
