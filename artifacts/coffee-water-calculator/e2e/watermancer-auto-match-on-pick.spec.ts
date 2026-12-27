import { expect, test } from '@playwright/test';

// Owner, 2026-12-27: a recipe with only ion targets picks its own salts (and uses waters already added) on pick.
test('a recipe with only ion targets picks its own salts, whatever was picked before', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  const pick = async (name: string) => {
    await picker.click();
    await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name, exact: true }).first().click();
    await expect(picker).toContainText(name);
  };
  const dose = (salt: string) => page.getByRole('textbox', { name: `${salt} dose in milligrams` });
  const ticked = page.getByTestId('watermancer-salts').locator('button[aria-pressed="true"]').filter({ hasText: /^Use$/ });

  // A recipe that brings its own salts is restored as saved, not matched.
  await pick('Daily driver');
  await expect(dose('Magnesium Chloride')).toHaveValue('24');
  await expect(dose('Magnesium Sulfate')).toHaveValue('11');

  // Daily driver's salts don't limit the next match.
  // Holy Water's published build is 152 mg Epsom salt and 46 mg potassium bicarbonate per litre.
  await pick('Holy Water');
  await expect(dose('Potassium Bicarbonate')).toHaveValue('46', { timeout: 60_000 });
  await expect(dose('Magnesium Sulfate')).toHaveValue('152');
  await expect(ticked).toHaveCount(2);

  // A quick second pick takes over from the search still running for the first.
  await pick('Daily driver');
  await pick('Holy Water');
  await pick('Daily driver');
  await expect(dose('Magnesium Chloride')).toHaveValue('24');
  await pick('Holy Water');
  await expect(dose('Potassium Bicarbonate')).toHaveValue('46', { timeout: 60_000 });
  await expect(ticked).toHaveCount(2);
});
