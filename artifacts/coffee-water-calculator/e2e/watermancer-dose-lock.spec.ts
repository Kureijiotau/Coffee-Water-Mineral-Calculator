import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ['concentrates', 'mixer', 'brewer', 'alchemist', 'watermancer']) {
      localStorage.setItem(`watermancer.${key}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${key}-tour.update`, '1');
    }
  });
});

test('Find the best match replaces adjusted doses but keeps the ones locked in', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();

  // Edited doses read Adjusted; tapping one locks it in.
  const magnesiumChloride = page.getByRole('textbox', { name: 'Magnesium Chloride dose in milligrams' });
  await magnesiumChloride.fill('30');
  const lock = page.getByTestId('watermancer-dose-lock-mgcl2');
  await expect(lock).toHaveText('Adjusted');
  await expect(lock).toHaveAttribute('aria-pressed', 'false');
  await lock.click();
  await expect(lock).toHaveText('Locked');
  await expect(lock).toHaveAttribute('aria-pressed', 'true');
  const adjustedBefore = await page.locator('[data-testid^="watermancer-dose-lock-"]').count();
  expect(adjustedBefore).toBeGreaterThan(1);

  // Precision Auto-match starts closed; open it to reach the search.
  await page.locator('[aria-controls="watermancer-auto-match-body"]').click();
  const findBest = page.getByRole('button', { name: /Find the best match/ });
  await findBest.click();
  await expect(page.getByText(/match found and applied automatically/)).toBeVisible({ timeout: 60_000 });

  // The locked dose stays put; every other adjusted dose went back to the match's suggestion.
  await expect(magnesiumChloride).toHaveValue('30');
  await expect(lock).toHaveText('Locked');
  await expect(page.locator('[data-testid^="watermancer-dose-lock-"]')).toHaveCount(1);

  // Unlocking lets the next search replace it too.
  await lock.click();
  await expect(lock).toHaveText('Adjusted');
  await findBest.click();
  await expect(page.locator('[data-testid^="watermancer-dose-lock-"]')).toHaveCount(0, { timeout: 60_000 });
});
