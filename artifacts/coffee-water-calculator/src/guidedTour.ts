export type WatermancerTourIllustrationKey =
  | 'ion-targets'
  | 'batch-volume'
  | 'source-waters'
  | 'salts'
  | 'auto-match'
  | 'final-mixture'
  | 'recipe-steps';

export type CalculatorTourIllustrationKey =
  | 'brewer-batch-volume'
  | 'brewer-mineral-recipe'
  | 'brewer-salt-summary'
  | 'brewer-recipe-steps'
  | 'alchemist-batch-volume'
  | 'alchemist-mineral-water-base'
  | 'alchemist-mineral-recipe'
  | 'alchemist-ion-watch'
  | 'alchemist-salt-summary'
  | 'alchemist-recipe-steps'
  | 'import-recipe-card'
  | 'recipe-strength';

export type ConcentrateTourIllustrationKey =
  | 'recipe-concentrate-empty'
  | 'recipe-concentrate-overview'
  | 'recipe-stock-arrangement'
  | 'recipe-stock-weight'
  | 'recipe-dose-result'
  | 'recipe-preparation'
  | 'stock-builder-mineral'
  | 'stock-builder-calibration'
  | 'stock-builder-setup'
  | 'stock-builder-dose'
  | 'stock-builder-preparation'
  | 'lotus-dropper'
  | 'lotus-calibration'
  | 'lotus-volume'
  | 'lotus-per-drop'
  | 'lotus-stock-preparation';

export type GuidedTourIllustrationKey =
  | WatermancerTourIllustrationKey
  | CalculatorTourIllustrationKey
  | ConcentrateTourIllustrationKey;

export type GuidedTourStep = {
  targetTestId: string;
  title: string;
  description: string;
  action?: 'calculator';
  illustrationKey?: GuidedTourIllustrationKey;
  /**
   * The tour update that added this step. People who finished the tour before
   * that update are shown only the added steps, once.
   */
  addedInUpdate?: number;
};

let openTours = 0;

/** A tour counts itself open while it is on screen, so other pop-ups (What's new) wait their turn. */
export function noteGuidedTourOpen(): () => void {
  openTours += 1;
  return () => {
    openTours = Math.max(0, openTours - 1);
  };
}

export function isGuidedTourOpen(): boolean {
  return openTours > 0;
}
