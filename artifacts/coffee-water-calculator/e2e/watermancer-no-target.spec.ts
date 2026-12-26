import { expect, test } from '@playwright/test';

// Owner's pick (sweep 2, 2026-12-26): Watermancer opens with no target until one is picked.
test('opens with no target, then shows the target once a recipe is picked', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(picker).toContainText('Choose a recipe');
  await expect(page.getByTestId('watermancer-ion-ceiling-magnesium')).toHaveText('No target');
  const chips = page.getByTestId('watermancer-ion-chips');
  await expect(chips).not.toContainText('/');
  await expect(page.locator('[data-watermancer-ion-fill]')).toHaveCount(0);

  const match = page.getByTestId('watermancer-auto-match');
  await match.scrollIntoViewIfNeeded();
  await expect(page.getByTestId('watermancer-auto-match-status')).toHaveText('No target');
  await match.getByRole('button').first().click();
  const find = page.locator('.watermancer-best-match-button');
  await expect(find).toBeDisabled();
  await expect(find).toContainText('Pick a target first');

  await picker.click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();
  await expect(picker).toContainText('Daily driver');
  await expect(page.getByTestId('watermancer-ion-ceiling-magnesium')).toContainText('Ceiling:');
  await expect(chips).toContainText('/');
  await expect(find).toBeEnabled();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('coffee-water-watermancer-target-source')))
    .toBe('recipe:daily-driver');
});

test('community waters and reset close on Esc and hand focus back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const browse = page.getByRole('button', { name: 'Browse water database' }).first();
  await browse.click();
  await expect(page.getByRole('dialog', { name: 'Community waters' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(browse).toBeFocused();

  const reset = page.locator('button:visible', { hasText: /^Reset$/ }).first();
  await reset.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(reset).toBeFocused();
});
