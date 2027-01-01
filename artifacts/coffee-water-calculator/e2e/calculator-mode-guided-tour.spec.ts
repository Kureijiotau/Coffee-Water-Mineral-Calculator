import { expect, test, type Locator, type Page } from '@playwright/test';

type RecipeMode = 'Brewer' | 'Alchemist';
const tourDialog = (page: Page, mode: RecipeMode) => page.getByRole('dialog', { name: `${mode} tour` });

async function openFreshCalculator(page: Page, width = 1280, height = 900) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('watermancer.test.initialized') === 'true') return;
    localStorage.clear();
    // These tours belong to the full site, also at phone widths (the phone view has its own spec).
    localStorage.setItem('watermancer.phone-view.v1', 'full');
    // What's new has its own spec; here it would only wait for each tour to close.
    localStorage.setItem('watermancer.whats-new.v1', '9999-12-31');
    sessionStorage.setItem('watermancer.test.initialized', 'true');
  });
  await page.goto('/');
}

test('opens each recipe-mode tour once independently and allows replay', async ({ page }) => {
  await openFreshCalculator(page);

  await expect(tourDialog(page, 'Alchemist')).toBeVisible();
  await expect(page.getByTestId('calculator-guided-tour-trigger')).toContainText('Alchemist tour');
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('1 of 8');
  await expect(page.getByTestId('calculator-guided-tour-spotlight')).toHaveAttribute(
    'data-target-testid',
    'alchemist-batch-volume',
  );
  await expect(page.getByTestId('calculator-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'alchemist-batch-volume');
  await page.getByRole('button', { name: 'Skip', exact: true }).click();

  await page.getByTestId('mode-brewer').click();
  await expect(tourDialog(page, 'Brewer')).toBeVisible();
  await expect(page.getByTestId('calculator-guided-tour-trigger')).toContainText('Brewer tour');
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('1 of 6');
  await expect(page.getByTestId('calculator-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'brewer-batch-volume');
  await page.getByRole('button', { name: 'Skip', exact: true }).click();

  await page.getByTestId('mode-alchemist').click();
  await expect(tourDialog(page, 'Alchemist')).toBeHidden();
  await page.getByTestId('calculator-guided-tour-trigger').click();
  await expect(tourDialog(page, 'Alchemist')).toBeVisible();
});

test('keeps the guided-tour spotlight outline compact', async ({ page }) => {
  await openFreshCalculator(page);

  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  await expect(spotlight).toBeVisible();
  await expect.poll(() => spotlight.evaluate(element => getComputedStyle(element).borderTopWidth))
    .toBe('1px');
  await expect.poll(() => spotlight.evaluate(element => getComputedStyle(element).boxShadow))
    .toContain('2px');
});

test('opens the Lotus tour once on the first Lotus visit and offers replay', async ({ page }) => {
  await openFreshCalculator(page);
  await expect(tourDialog(page, 'Alchemist')).toBeVisible();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();

  await page.getByTestId('mode-lotus').click();
  const lotus = page.getByRole('dialog', { name: 'Lotus tour' });
  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  await expect(lotus).toBeVisible();
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('1 of 4');
  await expect(spotlight).toHaveAttribute('data-target-testid', 'lotus-recipe-section');
  for (const target of ['lotus-bottles-section', 'lotus-readings', 'lotus-recipe-steps']) {
    await lotus.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(spotlight).toHaveAttribute('data-target-testid', target);
  }
  await lotus.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(lotus).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('watermancer.lotus-tour.v1'))).toBe('seen');

  await page.getByTestId('mode-alchemist').click();
  await page.getByTestId('mode-lotus').click();
  await expect(lotus).toBeHidden();
  await expect(page.getByTestId('calculator-guided-tour-trigger')).toContainText('Lotus tour');
  await page.getByTestId('calculator-guided-tour-trigger').click();
  await expect(lotus).toBeVisible();
});

test('announces calculator tour steps without exposing diagrams and traps keyboard focus', async ({ page }) => {
  await openFreshCalculator(page);

  const dialog = tourDialog(page, 'Alchemist');
  const title = dialog.getByRole('heading', { level: 2 });
  const description = page.locator('#calculator-guided-tour-description');
  const visual = page.getByTestId('calculator-guided-tour-visual');

  await expect(title).toHaveText('Set your batch volume');
  await expect(title).toHaveAttribute('aria-live', 'polite');
  await expect(description).toHaveText(
    'Choose the final amount you want to make. Salt targets and direct doses use this batch size.',
  );
  await expect(description).toHaveAttribute('aria-live', 'polite');
  await expect(description).toHaveAttribute('aria-atomic', 'true');
  await expect(visual).toHaveAttribute('aria-hidden', 'true');
  expect(await dialog.ariaSnapshot()).not.toContain('Finished batch');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(title).toHaveText('Add mineral water if needed');
  await expect(description).toHaveText(
    'This optional, collapsed section lets you count bottled or mineral water toward the finished recipe.',
  );
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(title).toHaveText('Set your batch volume');
  await expect(description).toHaveText(
    'Choose the final amount you want to make. Salt targets and direct doses use this batch size.',
  );

  await expect(dialog).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Skip', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Skip', exact: true })).toBeFocused();
});

test('starts the Watermancer tour once and offers replay', async ({ page }) => {
  await openFreshCalculator(page);
  await expect(tourDialog(page, 'Alchemist')).toBeVisible();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();

  await page.getByTestId('mode-watermancer').click();
  await expect(tourDialog(page, 'Watermancer')).toBeVisible();
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('1 of 9');
  await expect(page.getByTestId('calculator-guided-tour-spotlight')).toHaveAttribute(
    'data-target-testid',
    'watermancer-ion-targets',
  );
  await page.getByRole('button', { name: 'Skip', exact: true }).click();

  await expect(page.getByTestId('calculator-guided-tour-trigger')).toHaveAccessibleName(
    'Open Watermancer tour',
  );
  await page.getByTestId('calculator-guided-tour-trigger').click();
  await expect(tourDialog(page, 'Watermancer')).toBeVisible();
});

test('follows the Watermancer tour from targets through the final mixture', async ({ page }) => {
  await openFreshCalculator(page);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();

  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  const targets = [
    'watermancer-ion-targets',
    'watermancer-import-recipe',
    'watermancer-strength-toggle',
    'watermancer-batch-volume',
    'watermancer-water-sources',
    'watermancer-salts',
    'watermancer-auto-match',
    'watermancer-final-mixture',
    'watermancer-recipe-steps',
  ];
  const illustrations = [
    'ion-targets',
    'import-recipe-card',
    'recipe-strength',
    'batch-volume',
    'source-waters',
    'salts',
    'auto-match',
    'final-mixture',
    'recipe-steps',
  ];
  const visual = page.getByTestId('calculator-guided-tour-visual');
  for (const [index, target] of targets.entries()) {
    await expect(spotlight).toHaveAttribute('data-target-testid', target);
    await expect(visual).toHaveAttribute('data-illustration-key', illustrations[index]);
    if (index < targets.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
});

test('follows the approved visible step order in both calculator modes', async ({ page }) => {
  await openFreshCalculator(page);

  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  const alchemistTargets = [
    ['alchemist-batch-volume', 'alchemist-batch-volume'],
    ['alchemist-mineral-water-base', 'alchemist-mineral-water-base'],
    ['alchemist-mineral-recipe', 'alchemist-mineral-recipe'],
    ['recipe-import-button', 'import-recipe-card'],
    ['alchemist-ion-watch', 'alchemist-ion-watch'],
    ['alchemist-salt-summary', 'alchemist-salt-summary'],
    ['salt-units-explainer-trigger', 'alchemist-salt-summary'],
    ['alchemist-recipe-steps', 'alchemist-recipe-steps'],
  ];
  for (const [index, [target, illustration]] of alchemistTargets.entries()) {
    await expect(spotlight).toHaveAttribute('data-target-testid', target);
    await expect(page.getByTestId('calculator-guided-tour-visual'))
      .toHaveAttribute('data-illustration-key', illustration);
    if (target === 'salt-units-explainer-trigger') {
      await expect(page.getByRole('heading', { name: 'See how salts break down' })).toBeVisible();
      await expect(page.locator('#calculator-guided-tour-description'))
        .toHaveText('After the tour, open the Salt & ion guide to see how each salt breaks down into ions and how those ions contribute to GH and KH.');
    }
    if (index < alchemistTargets.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Finish', exact: true }).click();

  await page.getByTestId('mode-brewer').click();
  await expect(tourDialog(page, 'Brewer')).toBeVisible();
  const brewerTargets = [
    ['brewer-batch-volume', 'brewer-batch-volume'],
    ['brewer-mineral-recipe', 'brewer-mineral-recipe'],
    ['recipe-import-button', 'import-recipe-card'],
    ['brewer-salt-summary', 'brewer-salt-summary'],
    ['salt-units-explainer-trigger', 'brewer-salt-summary'],
    ['brewer-recipe-steps', 'brewer-recipe-steps'],
  ];
  for (const [index, [target, illustration]] of brewerTargets.entries()) {
    await expect(spotlight).toHaveAttribute('data-target-testid', target);
    await expect(page.getByTestId('calculator-guided-tour-visual'))
      .toHaveAttribute('data-illustration-key', illustration);
    if (target === 'salt-units-explainer-trigger') {
      await expect(page.getByRole('heading', { name: 'See how salts break down' })).toBeVisible();
      await expect(page.locator('#calculator-guided-tour-description'))
        .toHaveText('After the tour, open the Salt & ion guide to see how each salt breaks down into ions and how those ions contribute to GH and KH.');
    }
    if (index < brewerTargets.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
});

test('keeps the Alchemist tour dialog and highlighted sections on a phone screen', async ({ page }) => {
  await openFreshCalculator(page, 375, 812);

  await expect(tourDialog(page, 'Alchemist')).toBeVisible();
  const dialog = await tourDialog(page, 'Alchemist').boundingBox();
  const target = await page.getByTestId('alchemist-batch-volume').boundingBox();
  expect(dialog).not.toBeNull();
  expect(target).not.toBeNull();
  expect(dialog!.x).toBeGreaterThanOrEqual(0);
  expect(dialog!.x + dialog!.width).toBeLessThanOrEqual(375);
  expect(target!.x).toBeGreaterThanOrEqual(0);
  expect(target!.x + target!.width).toBeLessThanOrEqual(375);
});

test('keeps illustrated Brewer and Alchemist tour cards within a phone viewport', async ({ page }) => {
  await openFreshCalculator(page, 375, 812);

  const dialog = tourDialog(page, 'Alchemist');
  const visual = page.getByTestId('calculator-guided-tour-visual');
  const checkBounds = async () => {
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.x).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(375);
    expect(dialogBox!.y + dialogBox!.height).toBeLessThanOrEqual(812);
    await expect(visual).toBeVisible();
  };

  for (let step = 0; step < 8; step += 1) {
    await checkBounds();
    if (step < 7) await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Finish', exact: true }).click();

  await page.getByTestId('mode-brewer').click();
  const brewerDialog = tourDialog(page, 'Brewer');
  for (let step = 0; step < 6; step += 1) {
    const dialogBox = await brewerDialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.x).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(375);
    expect(dialogBox!.y + dialogBox!.height).toBeLessThanOrEqual(812);
    await expect(visual).toBeVisible();
    if (step < 5) await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
});

test('keeps the Watermancer tour target visible on a phone screen', async ({ page }) => {
  await openFreshCalculator(page, 375, 812);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();

  await expect(tourDialog(page, 'Watermancer')).toBeVisible();
  const dialog = await tourDialog(page, 'Watermancer').boundingBox();
  const target = await page.getByTestId('watermancer-ion-targets').boundingBox();
  expect(dialog).not.toBeNull();
  expect(target).not.toBeNull();
  expect(dialog!.x).toBeGreaterThanOrEqual(0);
  expect(dialog!.x + dialog!.width).toBeLessThanOrEqual(375);
  expect(target!.x).toBeGreaterThanOrEqual(0);
  expect(target!.x + target!.width).toBeLessThanOrEqual(375);
});

test('shows the header of tall Alchemist and Watermancer tour sections', async ({ page }) => {
  await openFreshCalculator(page, 1280, 800);
  const tour = tourDialog(page, 'Alchemist');
  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(spotlight).toHaveAttribute('data-target-testid', 'alchemist-mineral-recipe');

  const assertHeaderVisible = async (header: Locator) => {
    await expect.poll(async () => {
      const bounds = await header.boundingBox();
      return bounds !== null && bounds.y >= 0 && bounds.y + bounds.height <= 800;
    }).toBe(true);
  };

  await assertHeaderVisible(page.getByTestId('alchemist-mineral-recipe').locator('h2'));
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();
  const watermancerTour = tourDialog(page, 'Watermancer');
  for (let step = 0; step < 5; step += 1) {
    await watermancerTour.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(spotlight).toHaveAttribute('data-target-testid', 'watermancer-salts');
  await assertHeaderVisible(page.getByTestId('watermancer-salts').locator('h2'));
});

test('keeps the illustrated spotlight and guide card in view on a phone', async ({ page }) => {
  await openFreshCalculator(page, 375, 812);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();

  const dialog = tourDialog(page, 'Watermancer');
  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  for (const target of [
    'watermancer-ion-targets',
    'watermancer-import-recipe',
    'watermancer-strength-toggle',
    'watermancer-batch-volume',
    'watermancer-water-sources',
    'watermancer-salts',
    'watermancer-auto-match',
    'watermancer-final-mixture',
    'watermancer-recipe-steps',
  ]) {
    await expect(spotlight).toHaveAttribute('data-target-testid', target);
    const dialogBox = await dialog.boundingBox();
    const spotlightBox = await spotlight.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(spotlightBox).not.toBeNull();
    expect(dialogBox!.x).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.y).toBeGreaterThanOrEqual(0);
    expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(375);
    expect(dialogBox!.y + dialogBox!.height).toBeLessThanOrEqual(812);
    const overlaps = dialogBox!.x < spotlightBox!.x + spotlightBox!.width
      && dialogBox!.x + dialogBox!.width > spotlightBox!.x
      && dialogBox!.y < spotlightBox!.y + spotlightBox!.height
      && dialogBox!.y + dialogBox!.height > spotlightBox!.y;
    expect(overlaps).toBe(false);
    if (target !== 'watermancer-recipe-steps') {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
});

test('navigates the Watermancer tour by keyboard and restores focus on Escape', async ({ page }) => {
  await openFreshCalculator(page);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();

  await expect(page.getByTestId('calculator-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'ion-targets');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('2 of 9');
  await expect(page.getByTestId('calculator-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'import-recipe-card');

  await page.keyboard.press('Escape');
  await expect(tourDialog(page, 'Watermancer')).toBeHidden();
  await expect(page.getByTestId('calculator-guided-tour-trigger')).toBeFocused();
});

test('closes a Watermancer tour with a missing target without marking it seen', async ({ page }) => {
  await openFreshCalculator(page);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();
  await page.getByTestId('watermancer-ion-targets').evaluate(element => element.remove());

  await expect(tourDialog(page, 'Watermancer')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('watermancer.watermancer-tour.v1'))).toBeNull();

  await expect.poll(() => page.evaluate(() => localStorage.getItem('cwm.calculatorMode'))).toBe('watermancer');
  await page.reload();
  await expect(tourDialog(page, 'Watermancer')).toBeVisible();
  await expect(page.getByTestId('calculator-guided-tour-progress')).toHaveText('1 of 9');
});

test('keeps Watermancer diagrams static with reduced motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFreshCalculator(page);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('mode-watermancer').click();

  const visual = page.getByTestId('calculator-guided-tour-visual');
  await expect(visual).toHaveAttribute('data-illustration-key', 'ion-targets');
  await expect.poll(() => visual.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});

test('shows returning visitors only the new steps, once, and keeps the full tour on the button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // Saw every tour before the import and Strength steps were added.
  await page.addInitScript(() => {
    if (sessionStorage.getItem('watermancer.test.initialized') === 'true') return;
    for (const mode of ['brewer', 'alchemist', 'watermancer']) {
      localStorage.setItem(`watermancer.${mode}-tour.v1`, 'seen');
      localStorage.removeItem(`watermancer.${mode}-tour.update`);
    }
    sessionStorage.setItem('watermancer.test.initialized', 'true');
  });
  await page.goto('/');

  const spotlight = page.getByTestId('calculator-guided-tour-spotlight');
  const progress = page.getByTestId('calculator-guided-tour-progress');
  await expect(page.getByRole('dialog', { name: 'New in the Alchemist tour' })).toBeVisible();
  await expect(progress).toHaveText('1 of 1');
  await expect(spotlight).toHaveAttribute('data-target-testid', 'recipe-import-button');
  await expect(page.getByRole('heading', { name: 'Import any recipe card' })).toBeVisible();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('watermancer.alchemist-tour.update'))).toBe('1');

  await page.getByTestId('mode-watermancer').click();
  const update = page.getByRole('dialog', { name: 'New in the Watermancer tour' });
  await expect(update).toBeVisible();
  await expect(progress).toHaveText('1 of 2');
  await expect(spotlight).toHaveAttribute('data-target-testid', 'watermancer-import-recipe');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(spotlight).toHaveAttribute('data-target-testid', 'watermancer-strength-toggle');
  await expect(page.getByRole('heading', { name: 'Scale the recipe with Strength' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(update).toBeHidden();

  await page.reload();
  await expect(page.getByTestId('watermancer-ion-targets')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByTestId('calculator-guided-tour-trigger').click();
  await expect(page.getByRole('dialog', { name: 'Watermancer tour', exact: true })).toBeVisible();
  await expect(progress).toHaveText('1 of 9');
});
