import type { GuidedTourStep } from './guidedTour';

export const MIXER_TOUR_STORAGE_KEY = 'watermancer.mixer-tour.v1';

/** The Mixer tour: finished amount, the three kinds of rows, the readings, then keeping the result. */
export const MIXER_TOUR_STEPS: GuidedTourStep[] = [
  {
    targetTestId: 'mixer-section-amount',
    title: 'Set the finished amount',
    description: 'Choose how much water you want in the end, in mL, L or gal. Whatever your pours don’t fill is topped up with 0 TDS water.',
  },
  {
    targetTestId: 'mixer-section-water',
    title: 'Pour mineral waters',
    description: 'Add bottled or tap waters (saved, built-in, community, or typed-in readings) and set how much of each to pour with − and +.',
  },
  {
    targetTestId: 'mixer-section-recipe',
    title: 'Pour recipes you made',
    description: 'Add a recipe you already made and pour it from its jug. Blends you save here show up in this list too.',
  },
  {
    targetTestId: 'mixer-section-bottle',
    title: 'Dose your bottles',
    description: 'Add bottles from My bottles and dose them in drops or grams; tap the unit to switch. Each bottle shows the dropper tip it was weighed with, so use that tip for drops. Save bottles in Concentrates.',
  },
  {
    targetTestId: 'mixer-section-target',
    title: 'Aim for a recipe (optional)',
    description: 'Pick a recipe to aim for and see how close the mix is and what is still missing. It never changes your amounts.',
  },
  {
    targetTestId: 'mixer-readings',
    title: 'Watch the readings',
    description: 'Every tap shows its effect here. Open it for the full ion breakdown.',
  },
  {
    targetTestId: 'mixer-section-finish',
    title: 'Save the blend or its recipe card',
    description: 'Name the mix, then Save blend to pour it again from the Recipes list, or open Recipe card to save it as an image.',
  },
  {
    targetTestId: 'button-import-mixer-recipe',
    title: 'Import any recipe card',
    description: 'A Mixer card brings every row back. Any other recipe (a saved card, a photo, a screenshot or text) is poured as one recipe, after you check what was read.',
  },
];

export function hasSeenMixerTour(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MIXER_TOUR_STORAGE_KEY) === 'seen';
  } catch {
    return false;
  }
}

export function rememberMixerTour(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MIXER_TOUR_STORAGE_KEY, 'seen');
  } catch {
    // Keep the tour usable when local storage is unavailable.
  }
}
