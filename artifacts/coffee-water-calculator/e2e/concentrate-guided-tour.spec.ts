import { expect, test, type Page } from '@playwright/test';

const tourDialog = (page: Page) => page.getByRole('dialog', { name: 'Concentrates tour' });

async function openFreshConcentratesTour(page: Page, width = 1280, height = 900) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
  });
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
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
  expect(
    placement!.targetVisible,
    `${placement!.targetId} should remain in the viewport; target=${JSON.stringify(placement!.targetRect)}`,
  ).toBe(true);
  expect(placement!.dialogVisible, 'the explanation should remain in the viewport').toBe(true);
  expect(
    placement!.overlaps,
    `the explanation should not cover ${placement!.targetId}; target=${JSON.stringify(placement!.targetRect)}, dialog=${JSON.stringify(placement!.dialogRect)}`,
  ).toBe(false);
}

test('opens automatically on the first visit and supports Back, Next, and Skip', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('1 of 3');
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'concentrate-goal-cards');
  await expect(tourDialog(page)).toContainText('Pick a goal card');
  await expectSpotlightPlacement(page);

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('2 of 3');
  await expect(page.getByTestId('concentrate-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'stock-builder-setup');
  await expect(tourDialog(page)).toBeFocused();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('1 of 3');

  const stockBuilder = [
    ['mass-stock-setup', 'stock-builder-setup'],
    ['mass-stock-dose', 'stock-builder-dose'],
  ];
  for (let step = 0; step < stockBuilder.length; step += 1) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
      .toHaveAttribute('data-target-testid', stockBuilder[step][0]);
    await expect(page.getByTestId('concentrate-guided-tour-visual'))
      .toHaveAttribute('data-illustration-key', stockBuilder[step][1]);
  }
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

  await expect(title).toHaveText('Pick a goal card');
  await expect(title).toHaveAttribute('aria-live', 'polite');
  await expect(description).toContainText('DIY');
  await expect(description).toContainText('Lotus drops');
  await expect(description).toHaveAttribute('aria-live', 'polite');
  await expect(description).toHaveAttribute('aria-atomic', 'true');
  await expect(visual).toHaveCount(0);
  const accessibleDialog = await dialog.ariaSnapshot();
  expect(accessibleDialog).toContain('Pick a goal card');

  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(title).toHaveText('Set up your concentrate');
  await expect(description).toContainText('finished stock weight');
  await expect(visual).toHaveAttribute('aria-hidden', 'true');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(title).toHaveText('Pick a goal card');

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

  for (let step = 1; step < 3; step += 1) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('3 of 3');
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await page.getByTestId('tab-concentrates').click();
  await expect(tourDialog(page)).toBeHidden();
});

test('labels both concentrate help buttons as guided tours', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
  });
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const titleGroup = page.getByTestId('concentrate-title-group');
  const stockBuilderTour = titleGroup.getByRole('button', { name: 'Open Concentrates tour', exact: true });
  await expect(stockBuilderTour).toBeVisible();
  await expect(stockBuilderTour).toContainText('Concentrates tour');
  await expect(page.getByTestId('concentrate-header-actions').getByTestId('concentrate-tour-trigger')).toHaveCount(0);

  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByRole('heading', { name: 'DIY recipe' })).toBeVisible();
  const emptyStateTitle = page.getByTestId('concentrate-empty-state').getByTestId('concentrate-title-group');
  const recipeConcentrateTour = emptyStateTitle.getByRole('button', { name: 'Open Concentrates tour', exact: true });
  await expect(recipeConcentrateTour).toBeVisible();
  await expect(recipeConcentrateTour).toContainText('Concentrates tour');
});

test('uses only Lotus Drops targets and keeps each step visible on a small screen', async ({ page }) => {
  await openFreshConcentratesTour(page, 375, 667);

  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await page.getByTestId('concentrate-tour-trigger').click();

  const expectedTargets = [
    ['concentrate-goal-cards', ''],
    ['lotus-bottle-volume', 'lotus-stock-preparation'],
    ['lotus-brew-volume-section', 'lotus-volume'],
  ];
  for (let index = 0; index < expectedTargets.length; index += 1) {
    const spotlight = page.getByTestId('concentrate-guided-tour-spotlight');
    await expect(spotlight).toHaveAttribute('data-target-testid', expectedTargets[index][0]);
    if (expectedTargets[index][1]) {
      await expect(page.getByTestId('concentrate-guided-tour-visual'))
        .toHaveAttribute('data-illustration-key', expectedTargets[index][1]);
    } else {
      await expect(page.getByTestId('concentrate-guided-tour-visual')).toHaveCount(0);
    }
    await expectSpotlightPlacement(page);
    if (index < expectedTargets.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
  await expect(page.getByTestId('mass-stock-composition')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('guides Apax from goal selection through bottle setup and mixing', async ({ page }) => {
  await openFreshConcentratesTour(page);
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('concentrate-tour-trigger').click();

  await expect(page.getByTestId('concentrate-guided-tour-progress')).toHaveText('1 of 3');
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'concentrate-goal-cards');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'apax-concentrate-setup');
  await expect(tourDialog(page)).toContainText('dropper');
  await expect(tourDialog(page)).toContainText('bottle size');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'apax-mix-water-volume');
  await expect(tourDialog(page)).toContainText('brewing water');
});

test('uses the recipe branch and leaves recipe and calibration values unchanged', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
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
    ['concentrate-goal-cards', ''],
    ['concentrate-recipe-overview', 'recipe-concentrate-overview'],
    ['diy-recipe-drinking-water', 'recipe-dose-result'],
  ];
  for (let index = 0; index < expectedTargets.length; index += 1) {
    await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
      .toHaveAttribute('data-target-testid', expectedTargets[index][0]);
    if (!expectedTargets[index][1]) {
      await expect(page.getByTestId('concentrate-guided-tour-visual')).toHaveCount(0);
      await expect(tourDialog(page)).toContainText('Pick a goal card');
    } else {
      await expect(page.getByTestId('concentrate-guided-tour-visual'))
        .toHaveAttribute('data-illustration-key', expectedTargets[index][1]);
    }
    if (index < expectedTargets.length - 1) {
      await page.getByRole('button', { name: 'Next', exact: true }).click();
    }
  }
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  expect(await readValues()).toEqual(before);
});

test('offers a Calculator route when Recipe Concentrate has no recipe loaded', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByRole('heading', { name: 'DIY recipe' })).toBeVisible();
  await page.getByTestId('concentrate-tour-trigger').click();

  await expect(tourDialog(page)).toContainText('Pick a goal card');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(tourDialog(page)).toContainText('Set up your concentrate');
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'concentrate-empty-state');
  await expect(page.getByTestId('concentrate-guided-tour-visual'))
    .toHaveAttribute('data-illustration-key', 'recipe-concentrate-empty');
  await page.getByRole('button', { name: 'Open Calculator', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();
  await expect(page.getByRole('tab', { name: 'Calculator', exact: true })).toHaveAttribute('aria-selected', 'true');
});

test('closes safely when the next step target is no longer available', async ({ page }) => {
  await openFreshConcentratesTour(page);

  await page.evaluate(() => document.querySelector('[data-testid="mass-stock-setup"]')?.remove());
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
