import { expect, test, type Page } from '@playwright/test';

const tourDialog = (page: Page) => page.getByRole('dialog', { name: 'Mixer tour' });

const EXPECTED_STEPS = [
  ['mixer-section-amount', 'Set the finished amount'],
  ['mixer-section-water', 'Pour mineral waters'],
  ['mixer-section-recipe', 'Pour recipes you made'],
  ['mixer-section-bottle', 'Dose your bottles'],
  ['mixer-section-target', 'Aim for a recipe (optional)'],
  ['mixer-readings', 'Watch the readings'],
  ['mixer-section-finish', 'Save the blend or its recipe card'],
  ['button-import-mixer-recipe', 'Import a saved recipe card'],
];

async function openMixerFirstTime(page: Page, width = 1280, height = 900) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    sessionStorage.setItem('e2e-seeded', 'yes');
    // Every other tour was seen; the Mixer tour was not.
    for (const tour of ['concentrates', 'brewer', 'alchemist', 'watermancer']) {
      localStorage.setItem(`watermancer.${tour}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${tour}-tour.update`, '1');
    }
    localStorage.removeItem('watermancer.mixer-tour.v1');
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeVisible();
}

for (const [label, width, height] of [['desktop', 1280, 900], ['phone', 375, 812]] as const) {
  test(`walks the Mixer tour on first visit with every step on screen (${label})`, async ({ page }) => {
    await openMixerFirstTime(page, width, height);
    const dialog = tourDialog(page);
    await expect(dialog).toBeVisible();
    const progress = page.getByTestId('mixer-guided-tour-progress');
    const spotlight = page.getByTestId('mixer-guided-tour-spotlight');

    for (const [index, [target, title]] of EXPECTED_STEPS.entries()) {
      await expect(progress).toHaveText(`${index + 1} of ${EXPECTED_STEPS.length}`);
      await expect(spotlight).toHaveAttribute('data-target-testid', target);
      await expect(dialog.getByRole('heading', { level: 2 })).toHaveText(title);
      await expect(
        page.locator(`[data-testid="${target}"], [data-tour-target="${target}"]`).first(),
        `step ${index + 1} target ${target}`,
      ).toBeVisible();
      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(box!.y + box!.height).toBeLessThanOrEqual(height);
      await page.getByRole('button', { name: index === EXPECTED_STEPS.length - 1 ? 'Finish' : 'Next', exact: true }).click();
    }

    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('mixer-tour-trigger')).toBeFocused();
    expect(await page.evaluate(() => localStorage.getItem('watermancer.mixer-tour.v1'))).toBe('seen');
  });
}

test('remembers Skip, and the Mixer tour button replays it', async ({ page }) => {
  await openMixerFirstTime(page);
  await expect(tourDialog(page)).toBeVisible();
  await page.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(tourDialog(page)).toBeHidden();

  await page.reload();
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeVisible();
  await expect(tourDialog(page)).toBeHidden();

  const trigger = page.getByTestId('mixer-tour-trigger');
  await trigger.click();
  await expect(tourDialog(page)).toBeVisible();
  await expect(page.getByTestId('mixer-guided-tour-progress')).toHaveText(`1 of ${EXPECTED_STEPS.length}`);
  await page.keyboard.press('Escape');
  await expect(tourDialog(page)).toBeHidden();
  await expect(trigger).toBeFocused();
});
