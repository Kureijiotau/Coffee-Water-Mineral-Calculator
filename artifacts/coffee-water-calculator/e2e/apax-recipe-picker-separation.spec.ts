import { expect, test } from '@playwright/test';

async function openAppWithoutFirstRunTours(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
  });
  await page.goto('/');
}

test('keeps Apax-inspired recipes out of the calculator and Watermancer recipe pickers', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);

  for (const mode of ['mode-brewer', 'mode-alchemist', 'mode-watermancer']) {
    await page.getByTestId(mode).click();
    await page.getByRole('button', { name: 'Select mineral recipe' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
    await expect(dialog.getByRole('group', { name: 'PeakKitchen' })).toHaveCount(0);
    for (const name of ['Tonik', 'Jamm', 'Lylac', 'Konflux', 'Club Soda', 'Jelly', 'Lily', 'Conflate']) {
      await expect(dialog.getByRole('option', { name, exact: true })).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
  }
});
