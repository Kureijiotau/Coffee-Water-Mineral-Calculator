import { expect, test, type Page } from '@playwright/test';

const tourDialog = (page: Page) => page.getByRole('dialog', { name: 'Concentrates tour' });

async function openFreshConcentratesTour(page: Page, width = 1280, height = 900) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
  });
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('watermancer.dropper-calibration-prompt.v1', 'seen'); localStorage.setItem('watermancer.phone-view.v1', 'full'); localStorage.setItem('watermancer.whats-new.v1', '9999-12-31'); });
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(tourDialog(page)).toBeVisible();
}

async function expectSpotlightPlacement(page: Page) {
  const placement = await page.evaluate(() => {
    const spotlight = document.querySelector<HTMLElement>('[data-testid="concentrate-guided-tour-spotlight"]');
    const targetId = spotlight?.dataset.targetTestid;
    const target = targetId
      ? document.querySelector<HTMLElement>(`[data-testid="${targetId}"]`)
      : null;
    const dialog = document.querySelector<HTMLElement>('[data-testid="concentrate-guided-tour-dialog"]');
    if (!target || !dialog) return null;
    const targetRect = target.getBoundingClientRect();
    const dialogRect = dialog.getBoundingClientRect();
    const pixelTolerance = 1;
    return {
      targetVisible: targetRect.top >= -pixelTolerance
        && targetRect.left >= -pixelTolerance
        && targetRect.bottom <= window.innerHeight + pixelTolerance
        && targetRect.right <= window.innerWidth + pixelTolerance,
      dialogVisible: dialogRect.top >= 0
        && dialogRect.left >= 0
        && dialogRect.bottom <= window.innerHeight
        && dialogRect.right <= window.innerWidth,
      targetRect: { top: targetRect.top, bottom: targetRect.bottom, left: targetRect.left, right: targetRect.right },
      dialogRect: { top: dialogRect.top, bottom: dialogRect.bottom, left: dialogRect.left, right: dialogRect.right },
      overlaps: targetRect.left < dialogRect.right
        && targetRect.right > dialogRect.left
        && targetRect.top < dialogRect.bottom
        && targetRect.bottom > dialogRect.top,
      targetId,
    };
  });
  expect(placement).not.toBeNull();
  expect(placement!.dialogVisible, 'the explanation should remain in the viewport').toBe(true);
  expect(
    placement!.overlaps,
    `the explanation should not cover ${placement!.targetId}; target=${JSON.stringify(placement!.targetRect)}, dialog=${JSON.stringify(placement!.dialogRect)}`,
  ).toBe(false);
}

test('opens automatically on first visit for DIY and follows Choose, Make, Dose, and Details', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('1 of 6');
  await expect(tourDialog(page)).toContainText('Choose');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('2 of 6');
  await expect(tourDialog(page)).toContainText('each drop adds');
  await expect(tourDialog(page)).toBeFocused();

  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('1 of 6');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('3 of 6');
  await expect(tourDialog(page)).toContainText('Make');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(tourDialog(page)).toContainText('Your dropper');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('5 of 6');
  await expect(tourDialog(page)).toContainText('Dose');
  await expect(tourDialog(page)).toContainText('Details');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('6 of 6');
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'bottle-shelf-panel');
  await expect(tourDialog(page)).toContainText('Save bottles for the Mixer');
  await expect(tourDialog(page)).toContainText('Save to My bottles');

  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();
  await expect(page.getByTestId('concentrate-workspace-heading')).toBeFocused();
});

test('announces Concentrates tour steps without exposing diagrams and traps keyboard focus', async ({ page }) => {
  await openFreshConcentratesTour(page);

  const dialog = tourDialog(page);
  const title = dialog.getByRole('heading', { level: 2 });
  const description = page.locator('#concentrate-guided-tour-description');
  const visual = page.getByTestId('concentrate-guided-tour-visual');

  await expect(title).toHaveAttribute('aria-live', 'polite');
  await expect(description).toHaveAttribute('aria-live', 'polite');
  await expect(description).toHaveAttribute('aria-atomic', 'true');
  await expect(visual).toHaveAttribute('aria-hidden', 'true');

  await expect(dialog).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Skip', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Next', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Skip', exact: true })).toBeFocused();
});

test('remembers Skip, offers replay, and Escape restores focus to the Tour button', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await page.getByTestId('tab-concentrates').click();
  await expect(tourDialog(page)).toBeHidden();

  const replay = page.getByTestId('concentrate-tour-trigger');
  await replay.click();
  await expect(tourDialog(page)).toBeVisible();
  await expect(tourDialog(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(tourDialog(page)).toBeHidden();
  await expect(replay).toBeFocused();
});

test('remembers Finish after completing the tour', async ({ page }) => {
  await openFreshConcentratesTour(page);

  for (let step = 1; step < 6; step += 1) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('6 of 6');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await page.getByTestId('tab-concentrates').click();
  await expect(tourDialog(page)).toBeHidden();
});

test('auto-opens Lotus drops and Peak Kitchen tours only on first visit to each card', async ({ page }) => {
  await openFreshConcentratesTour(page, 375, 667);

  // Dismiss DIY first-visit tour
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();

  // First visit to Lotus drops auto-opens Lotus tour
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(tourDialog(page)).toBeVisible();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'lotus-selected-dropper');
  await expect(tourDialog(page)).toContainText('Choose a Lotus stock');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'lotus-stock-preparation-section');
  await expect(tourDialog(page)).not.toContainText('60 or 100 mL');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'dropper-tip-chip');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'lotus-dose-section');
  await expect(tourDialog(page)).toContainText('Details');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'bottle-shelf-panel');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();

  // First visit to Apax Lab auto-opens Apax tour
  await page.getByTestId('concentrate-goal-apax').click();
  await expect(tourDialog(page)).toBeVisible();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'apax-concentrate-setup');
  await expect(tourDialog(page)).toContainText('Choose a Peak Kitchen bottle');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'apax-bottle');
  await expect(tourDialog(page)).not.toContainText('60 or 100 mL');
  await expect(tourDialog(page)).not.toContainText('finished mass includes salt and water');
  await expect(tourDialog(page)).not.toContainText(/finished mass includes salt and water/i);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'dropper-tip-chip');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'apax-dose-section');
  await expect(tourDialog(page)).toContainText('Details');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'bottle-shelf-panel');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();

  // Returning to Lotus or Apax does not auto-open again
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(tourDialog(page)).toBeHidden();
  await page.getByTestId('concentrate-goal-apax').click();
  await expect(tourDialog(page)).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('uses the recipe branch and leaves recipe and calibration values unchanged', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
  });
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('watermancer.dropper-calibration-prompt.v1', 'seen'); localStorage.setItem('watermancer.phone-view.v1', 'full'); localStorage.setItem('watermancer.whats-new.v1', '9999-12-31'); });
  await page.reload();
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('30');
  await page.getByRole('button', { name: 'Make Concentrate', exact: true }).click();
  await expect(tourDialog(page)).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');

  const readValues = () => page.evaluate(() => ({
    dilution: document.querySelector<HTMLInputElement>('[data-testid="diy-recipe-dilution-control"]')?.value ?? '',
    saltWeights: Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="diy-recipe-salt-weight-"]'))
      .map(element => element.innerText),
  }));
  const before = await readValues();
  const expectedTargets = [
    ['concentrate-recipe-overview', 'recipe-concentrate-overview'],
    ['recipe-dose-result', 'recipe-dose-result'],
    ['dropper-tip-chip', 'stock-builder-calibration'],
    ['diy-recipe-dose-section', 'lotus-volume'],
  ];
  for (let index = 0; index < expectedTargets.length; index += 1) {
    await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
      .toHaveAttribute('data-target-testid', expectedTargets[index][0]);
    await expect(page.getByTestId('concentrate-guided-tour-visual'))
      .toHaveAttribute('data-illustration-key', expectedTargets[index][1]);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  // The last step points at My bottles and needs no drawing.
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'bottle-shelf-panel');
  await expect(page.getByTestId('concentrate-guided-tour-visual')).toHaveCount(0);
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  expect(await readValues()).toEqual(before);
});

test('closes safely when the next step target is no longer available', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await page.evaluate(() => {
    document.querySelector('[data-testid="mass-stock-dose"]')?.remove();
    document.querySelector('[data-testid="mass-stock-preparation-card"]')?.remove();
    document.querySelector('[data-testid="recipe-dose-result"]')?.remove();
  });
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();
});

test('uses a reduced-motion presentation when the browser requests it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFreshConcentratesTour(page);

  const duration = await page.getByTestId('concentrate-guided-tour-spotlight')
    .evaluate(element => getComputedStyle(element).transitionDuration);
  expect(duration.split(',').every(value => Number.parseFloat(value) === 0)).toBe(true);
});
