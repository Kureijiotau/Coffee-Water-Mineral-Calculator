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

const RECIPE_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'concentrate-recipe-overview',
    title: 'Choose your recipe and layout',
    description: 'Pick a saved recipe or switch to Single salt, then choose how the salts are grouped into bottles.',
    illustrationKey: 'recipe-concentrate-overview',
  },
  {
    targetTestId: 'recipe-dose-result',
    title: 'Make your concentrate',
    description: 'Set the shared dilution strength, toggle 0.1 g scale mode if needed, and weigh each bottle’s salt and water.',
    illustrationKey: 'recipe-dose-result',
  },
  {
    targetTestId: 'diy-recipe-dose-section',
    title: 'Dose your brewing water',
    description: 'Pick your dropper tip at the top (tap its rate to calibrate), then use the drop mixer to check finished GH, KH, TDS, and ions. Open Details at the bottom for solubility and advanced figures.',
    illustrationKey: 'lotus-volume',
  },
];

const STOCK_BUILDER_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'mass-stock-composition',
    title: 'Choose a salt and target',
    description: 'Pick a single mineral salt, its hydration form, bottle weight, and your per-drop target.',
    illustrationKey: 'stock-builder-setup',
  },
  {
    targetTestId: 'mass-stock-preparation-card',
    title: 'Make your bottle',
    description: 'Follow the weighed salt and distilled-water steps, with an optional 0.1 g scale mode and Save JPG export.',
    illustrationKey: 'stock-builder-dose',
  },
  {
    targetTestId: 'diy-single-dose-section',
    title: 'Dose your brewing water',
    description: 'Pick your dropper tip at the top (tap its rate to calibrate) and dial drops into your brewing water. Open Details below for bottle strength, solubility, and advanced settings.',
    illustrationKey: 'lotus-volume',
  },
];

const LOTUS_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'lotus-selected-dropper',
    title: 'Choose a Lotus stock',
    description: 'Pick which Lotus mineral stock you want to prepare, or the optional Epsom stock.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'lotus-stock-preparation-section',
    title: 'Make your bottle',
    description: 'Pick a bottle size (including Custom), toggle 0.1 g scale mode if needed, and weigh salt plus distilled water.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'lotus-dose-section',
    title: 'Dose your brewing water',
    description: 'Pick your dropper tip at the top (tap its rate to calibrate), optionally weigh drops from a finished bottle, and mix drops into brewing water. Open Details below for bottle strength and per-drop ion breakdowns.',
    illustrationKey: 'lotus-volume',
  },
];

const APAX_STEPS: ConcentrateTourStep[] = [
  {
    targetTestId: 'apax-concentrate-setup',
    title: 'Choose a Peak Kitchen bottle',
    description: 'Pick Tony, Jamie, Lily, or Connie to prepare a fixed-strength bottle.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'apax-bottle',
    title: 'Make your bottle',
    description: 'Choose any bottle size (preset or Custom) and follow the weighed ingredient steps; strength stays fixed while weights scale with bottle size.',
    illustrationKey: 'lotus-stock-preparation',
  },
  {
    targetTestId: 'apax-dose-section',
    title: 'Dose your brewing water',
    description: 'Pick your dropper tip at the top (tap its rate to calibrate), review the 3 g/L reference dose, and mix drops into brewing water. Open Details below for bottle strength and per-drop ion contents.',
    illustrationKey: 'lotus-volume',
  },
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
        description: 'Pick a saved recipe or open Calculator to build one, then follow Choose, Make, Dose, and Details.',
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
