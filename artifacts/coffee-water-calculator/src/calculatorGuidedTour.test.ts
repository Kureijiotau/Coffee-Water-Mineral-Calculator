import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCalculatorTourSteps,
  getCalculatorTourUpdateSteps,
  hasSeenCalculatorTour,
  rememberCalculatorTour,
  rememberCalculatorTourUpdate,
} from './calculatorGuidedTour';

const storedValues = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storedValues.get(key) ?? null,
  setItem: (key: string, value: string) => { storedValues.set(key, value); },
};

beforeEach(() => {
  storedValues.clear();
  vi.stubGlobal('window', { localStorage: localStorageMock });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('calculator guided tours', () => {
  it('keeps Brewer guidance focused on its recipe workflow', () => {
    const steps = getCalculatorTourSteps('brewer');
    expect(steps.map(step => [
      step.targetTestId,
      step.illustrationKey,
    ])).toEqual([
      ['brewer-batch-volume', 'brewer-batch-volume'],
      ['brewer-mineral-recipe', 'brewer-mineral-recipe'],
      ['recipe-import-button', 'import-recipe-card'],
      ['brewer-salt-summary', 'brewer-salt-summary'],
      ['salt-units-explainer-trigger', 'brewer-salt-summary'],
      ['brewer-recipe-steps', 'brewer-recipe-steps'],
    ]);
    expect(steps[4].description).toContain('Salt & ion guide');
  });

  it('includes Alchemist source-water, ion-check, and recipe-step guidance', () => {
    const steps = getCalculatorTourSteps('alchemist');
    expect(steps.map(step => [
      step.targetTestId,
      step.illustrationKey,
    ])).toEqual([
      ['alchemist-batch-volume', 'alchemist-batch-volume'],
      ['alchemist-mineral-water-base', 'alchemist-mineral-water-base'],
      ['alchemist-mineral-recipe', 'alchemist-mineral-recipe'],
      ['recipe-import-button', 'import-recipe-card'],
      ['alchemist-ion-watch', 'alchemist-ion-watch'],
      ['alchemist-salt-summary', 'alchemist-salt-summary'],
      ['salt-units-explainer-trigger', 'alchemist-salt-summary'],
      ['alchemist-recipe-steps', 'alchemist-recipe-steps'],
    ]);
    expect(steps[6].description).toContain('Salt & ion guide');
  });

  it('covers the Watermancer target-to-result workflow', () => {
    expect(getCalculatorTourSteps('watermancer').map(step => step.targetTestId)).toEqual([
      'watermancer-ion-targets',
      'watermancer-import-recipe',
      'watermancer-strength-toggle',
      'watermancer-batch-volume',
      'watermancer-water-sources',
      'watermancer-salts',
      'watermancer-auto-match',
      'watermancer-final-mixture',
      'watermancer-recipe-steps',
    ]);
    expect(getCalculatorTourSteps('watermancer')[0].description)
      .toContain('add water and salts first');
    expect(getCalculatorTourSteps('watermancer')[0].description)
      .toContain('new profile');
  });

  it('maps all nine Watermancer steps to distinct illustrations only', () => {
    expect(getCalculatorTourSteps('watermancer').map(step => [
      step.targetTestId,
      step.illustrationKey,
    ])).toEqual([
      ['watermancer-ion-targets', 'ion-targets'],
      ['watermancer-import-recipe', 'import-recipe-card'],
      ['watermancer-strength-toggle', 'recipe-strength'],
      ['watermancer-batch-volume', 'batch-volume'],
      ['watermancer-water-sources', 'source-waters'],
      ['watermancer-salts', 'salts'],
      ['watermancer-auto-match', 'auto-match'],
      ['watermancer-final-mixture', 'final-mixture'],
      ['watermancer-recipe-steps', 'recipe-steps'],
    ]);
  });

  it('remembers first visits independently for all calculator modes', () => {
    expect(hasSeenCalculatorTour('brewer')).toBe(false);
    expect(hasSeenCalculatorTour('alchemist')).toBe(false);
    expect(hasSeenCalculatorTour('watermancer')).toBe(false);

    rememberCalculatorTour('brewer');
    rememberCalculatorTour('watermancer');

    expect(hasSeenCalculatorTour('brewer')).toBe(true);
    expect(hasSeenCalculatorTour('alchemist')).toBe(false);
    expect(hasSeenCalculatorTour('watermancer')).toBe(true);
  });

  it('explains importing recipe cards in every calculator tour', () => {
    for (const mode of ['brewer', 'alchemist', 'watermancer'] as const) {
      const step = getCalculatorTourSteps(mode).find(candidate => candidate.illustrationKey === 'import-recipe-card');
      expect(step?.title).toBe('Import a saved recipe card');
      expect(step?.description).toContain('recipe card');
    }
    const strength = getCalculatorTourSteps('watermancer').find(step => step.targetTestId === 'watermancer-strength-toggle');
    expect(strength?.description).toContain('0 to 200%');
  });

  it('shows only the new steps, once, to people who saw a tour before', () => {
    // Saw the first tours before update 1.
    storedValues.set('watermancer.watermancer-tour.v1', 'seen');
    storedValues.set('watermancer.brewer-tour.v1', 'seen');

    expect(getCalculatorTourUpdateSteps('watermancer').map(step => step.targetTestId)).toEqual([
      'watermancer-import-recipe',
      'watermancer-strength-toggle',
    ]);
    expect(getCalculatorTourUpdateSteps('brewer').map(step => step.targetTestId)).toEqual(['recipe-import-button']);

    rememberCalculatorTourUpdate('watermancer');
    expect(getCalculatorTourUpdateSteps('watermancer')).toEqual([]);
    expect(getCalculatorTourUpdateSteps('brewer')).toHaveLength(1);
  });

  it('counts the whole tour as seeing its new steps', () => {
    rememberCalculatorTour('alchemist');
    expect(getCalculatorTourUpdateSteps('alchemist')).toEqual([]);
  });

  it('keeps tour state usable when local storage is unavailable', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => { throw new Error('storage unavailable'); },
        setItem: () => { throw new Error('storage unavailable'); },
      },
    });

    expect(hasSeenCalculatorTour('watermancer')).toBe(false);
    expect(() => rememberCalculatorTour('watermancer')).not.toThrow();
    expect(() => rememberCalculatorTourUpdate('watermancer')).not.toThrow();
    expect(getCalculatorTourUpdateSteps('watermancer')).toHaveLength(2);
  });
});
