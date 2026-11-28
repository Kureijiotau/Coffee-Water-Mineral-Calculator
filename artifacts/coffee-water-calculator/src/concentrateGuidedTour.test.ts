import { describe, expect, it } from 'vitest';
import { getConcentrateTourSteps } from './concentrateGuidedTour';

describe('getConcentrateTourSteps', () => {
  it('follows Choose, Make, Dose and mentions Details for DIY From a recipe', () => {
    const steps = getConcentrateTourSteps('recipe', true);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['concentrate-recipe-overview', 'Choose your recipe and layout'],
      ['recipe-dose-result', 'Make your concentrate'],
      ['diy-recipe-dose-section', 'Dose your brewing water'],
    ]);
    expect(steps.map(step => step.description).join(' ')).toContain('Details');
  });

  it('follows Choose, Make, Dose and mentions Details for DIY Single salt', () => {
    const steps = getConcentrateTourSteps('stock-builder', false);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['mass-stock-composition', 'Choose a salt and target'],
      ['mass-stock-preparation-card', 'Make your bottle'],
      ['diy-single-dose-section', 'Dose your brewing water'],
    ]);
    expect(steps.map(step => step.description).join(' ')).toContain('Details');
  });

  it('follows Choose, Make, Dose and mentions Details for Lotus drops without stale wording', () => {
    const steps = getConcentrateTourSteps('lotus', false);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['lotus-selected-dropper', 'Choose a Lotus stock'],
      ['lotus-stock-preparation-section', 'Make your bottle'],
      ['lotus-dose-section', 'Dose your brewing water'],
    ]);
    const copy = steps.map(step => step.description).join(' ');
    expect(copy).toContain('Details');
    expect(copy).not.toContain('60 or 100 mL');
  });

  it('follows Choose, Make, Dose and mentions Details for Apax Lab without stale wording', () => {
    const steps = getConcentrateTourSteps('apax', true);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['apax-concentrate-setup', 'Choose a Peak Kitchen bottle'],
      ['apax-bottle', 'Make your bottle'],
      ['apax-dose-section', 'Dose your brewing water'],
    ]);
    const copy = steps.map(step => step.description).join(' ');
    expect(copy).toContain('Details');
    expect(copy).not.toContain('60 or 100 mL');
    expect(copy).not.toContain('finished mass includes salt and water');
  });

  it('keeps an empty recipe route available when no recipe is selected', () => {
    const steps = getConcentrateTourSteps('recipe', false);

    expect(steps[0].targetTestId).toBe('concentrate-goal-cards');
    expect(steps[1]).toMatchObject({
      targetTestId: 'concentrate-empty-state',
      title: 'Choose a recipe to start',
      action: 'calculator',
    });
  });
});
