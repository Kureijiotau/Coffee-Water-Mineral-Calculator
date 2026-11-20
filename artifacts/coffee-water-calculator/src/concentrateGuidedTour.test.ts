import { describe, expect, it } from 'vitest';
import { getConcentrateTourSteps } from './concentrateGuidedTour';

describe('getConcentrateTourSteps', () => {
  it('frames Recipe mode as choose a goal, set up the recipe, then review brewing water', () => {
    const steps = getConcentrateTourSteps('recipe', true);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['concentrate-goal-cards', 'Pick a goal card'],
      ['concentrate-recipe-overview', 'Set up your concentrate'],
      ['diy-recipe-drinking-water', 'Mix to brewing water'],
    ]);
    expect(steps.every(step => step.action === undefined)).toBe(true);
  });

  it('explains the recipe picker and stock arrangement in the setup task', () => {
    const step = getConcentrateTourSteps('recipe', true).find(
      item => item.targetTestId === 'concentrate-recipe-overview',
    );

    expect(step).toMatchObject({
      title: 'Set up your concentrate',
      description: expect.stringContaining('saved recipe'),
    });
    expect(step?.description).toContain('bottle layout');
    expect(step?.description).toContain('strength');
  });

  it('guides Stock Builder from setup to brewing-water dose', () => {
    const steps = getConcentrateTourSteps('stock-builder', false);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['concentrate-goal-cards', 'Pick a goal card'],
      ['mass-stock-setup', 'Set up your concentrate'],
      ['mass-stock-dose', 'Mix to brewing water'],
    ]);
    expect(steps[1].description).toContain('dropper');
    expect(steps[1].description).toContain('stock weight');
    expect(steps[2].description).toContain('brewing water');
    expect(steps.every(step => step.action === undefined)).toBe(true);
  });

  it('guides Lotus Drops from bottle setup to its brewing-water mixer', () => {
    const steps = getConcentrateTourSteps('lotus', false);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['concentrate-goal-cards', 'Pick a goal card'],
      ['lotus-bottle-volume', 'Set up your concentrate'],
      ['lotus-brew-volume-section', 'Mix to brewing water'],
    ]);
    expect(steps[1].description).toContain('dropper');
    expect(steps[1].description).toContain('bottle size');
    expect(steps[2].description).toContain('drops');
    expect(steps.every(step => step.action === undefined)).toBe(true);
  });

  it('guides Apax Lab from bottle setup to its brewing-water mixer', () => {
    const getSteps = getConcentrateTourSteps as (
      branch: string,
      hasRecipeHandoff: boolean,
    ) => ReturnType<typeof getConcentrateTourSteps>;
    const steps = getSteps('apax', true);

    expect(steps.map(step => [step.targetTestId, step.title])).toEqual([
      ['concentrate-goal-cards', 'Pick a goal card'],
      ['apax-concentrate-setup', 'Set up your concentrate'],
      ['apax-mix-water-volume', 'Mix to brewing water'],
    ]);
    expect(steps[1].description).toContain('dropper');
    expect(steps[1].description).toContain('bottle size');
  });

  it('keeps an empty recipe route available after the goal-card task', () => {
    const steps = getConcentrateTourSteps('recipe', false);

    expect(steps[0].targetTestId).toBe('concentrate-goal-cards');
    expect(steps[1]).toMatchObject({
      targetTestId: 'concentrate-empty-state',
      title: 'Set up your concentrate',
      action: 'calculator',
    });
  });
});
