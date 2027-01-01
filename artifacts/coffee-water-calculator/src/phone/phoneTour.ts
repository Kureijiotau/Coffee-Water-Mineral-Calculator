// The phone view's own tours: one for the Recipe screen and one for the Lotus screen, each shown once on the
// first visit and replayed from the ? in the header. Concentrates keeps the full site's tours inside its tools.
import { LOTUS_STEPS } from '../calculatorGuidedTour';
import type { GuidedTourStep } from '../guidedTour';

export type PhoneTourScreen = 'recipe' | 'lotus';

const STORAGE_KEYS: Record<PhoneTourScreen, string> = {
  recipe: 'watermancer.phone-recipe-tour.v1',
  lotus: 'watermancer.phone-lotus-tour.v1',
};

const RECIPE_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'phone-recipe-button',
    title: 'Pick a recipe',
    description: 'Tap the name to pick a recipe, search, or start a blank one. Recipes you save are here too.',
  },
  {
    targetTestId: 'phone-readings',
    title: 'Watch the water',
    description: 'GH, KH, TDS and each mineral update as you go. Tap them for the full breakdown; the cup shows how it may taste.',
  },
  {
    targetTestId: 'phone-salts-section',
    title: 'Add salts',
    description: 'Tap − or + to change a salt by 1 mg, or 1 ppm with the switch. Hold to go faster, or tap the number to type.',
  },
  {
    targetTestId: 'phone-waters-section',
    title: 'Set the water',
    description: 'Choose the batch size, and add a mineral water if you use one. Purified water makes up the rest.',
  },
  {
    targetTestId: 'phone-save-button',
    title: 'Save it',
    description: 'Keep the recipe, with its mineral water and batch if you like.',
  },
  {
    targetTestId: 'phone-recipe-card',
    title: 'Get the recipe card',
    description: 'The steps and amounts to make it. Save it as a picture to share, or import it later.',
  },
  {
    targetTestId: 'phone-more-button',
    title: 'More',
    description: 'Import a recipe card or photo, download the recipe file, make a concentrate, see what’s new, or open the full site.',
  },
  {
    targetTestId: 'phone-tabs',
    title: 'Lotus and Concentrates',
    description: 'Switch to Lotus drops or Concentrates down here. Tap ? at the top to see a screen’s tour again.',
  },
];

// The Lotus tab's steps, with the readings that stay in the phone header.
const LOTUS_PHONE_STEPS: GuidedTourStep[] = LOTUS_STEPS.map(step => step.targetTestId === 'lotus-readings'
  ? {
    targetTestId: 'phone-readings',
    title: 'Readings stay in view',
    description: 'GH, KH, TDS and each mineral stay at the top as you add drops. Tap them to see the readings against the recipe.',
  }
  : step);

export function getPhoneTourSteps(screen: PhoneTourScreen): GuidedTourStep[] {
  return screen === 'lotus' ? LOTUS_PHONE_STEPS : RECIPE_STEPS;
}

export function phoneTourTitle(screen: PhoneTourScreen): string {
  return screen === 'lotus' ? 'Lotus tour' : 'Recipe tour';
}

export function hasSeenPhoneTour(screen: PhoneTourScreen): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEYS[screen]) === 'seen';
  } catch {
    return false;
  }
}

export function rememberPhoneTour(screen: PhoneTourScreen): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS[screen], 'seen');
  } catch {
    // The tour still works when storage is refused; it may show again next visit.
  }
}
