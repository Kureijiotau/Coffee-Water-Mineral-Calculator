import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ['concentrates', 'mixer', 'brewer', 'alchemist', 'watermancer']) {
      localStorage.setItem(`watermancer.${key}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${key}-tour.update`, '1');
    }
  });
});

test('Daily driver fills in Evian and its salts, and opens its master concentrate', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  // Nothing is picked yet, so the picker must not borrow the first entry's name.
  await expect(page.getByRole('button', { name: 'Select mineral recipe' })).toHaveText('Choose a recipe');
  await expect(page.getByTestId('signature-sigil')).toHaveCount(0);
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  const picker = page.getByRole('dialog', { name: 'Mineral recipes' });
  await expect(picker.getByRole('group', { name: 'Watermancer signature' })).toBeVisible();
  const dailyDriver = picker.getByRole('option', { name: 'Daily driver', exact: true });
  await expect(dailyDriver.getByTestId('signature-sigil')).toBeVisible();
  await dailyDriver.click();
  await expect(page.getByRole('button', { name: 'Select mineral recipe' }).getByTestId('signature-sigil')).toBeVisible();

  const waters = page.getByTestId('mineral-water-entry');
  await expect(waters).toHaveCount(1);
  await expect(waters.first().getByTestId('mineral-water-name')).toHaveValue('Evian');
  await expect(waters.first().getByTestId('mineral-water-volume')).toHaveValue('34');
  const dose = (salt: string) => page.getByRole('textbox', { name: `${salt} dose in milligrams` });
  await expect(dose('Magnesium Sulfate')).toHaveValue('11');
  await expect(dose('Magnesium Chloride')).toHaveValue('24');
  await expect(dose('Sodium Chloride')).toHaveValue('5');
  await expect(dose('Potassium Chloride')).toHaveValue('2');
  await expect(dose('Calcium Chloride')).toBeDisabled();

  const about = page.getByTestId('signature-recipe-about');
  await expect(about).toBeVisible();
  await about.locator('summary').click();
  await expect(about.getByTestId('signature-recipe-concentrate-salts')).toContainText('6.00 g');
  await about.getByTestId('signature-recipe-open-concentrate').click();

  const dropper = page.getByTestId('dropper-calibration-dialog');
  if (await dropper.isVisible().catch(() => false)) await dropper.getByTestId('dropper-calibration-done').click();
  await expect(page.getByText('Daily driver · master concentrate').first()).toBeVisible();
  await expect(page.getByText('250 g total stock').first()).toBeVisible();
  await expect(page.getByText('Add 1 g of this bottle per 1 L brewing water').first()).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Water parts per concentrate part' })).toHaveValue('1000');
});

test('Daily driver is not offered in Alchemist, which would trim its salts for the Evian', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Alchemist', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).first().click();
  const picker = page.getByRole('dialog', { name: 'Mineral recipes' });
  await expect(picker.getByRole('option', { name: /Kimoi Water/ }).first()).toBeVisible();
  await expect(picker.getByRole('option', { name: 'Daily driver', exact: true })).toHaveCount(0);
});

test('once its master concentrate is in My bottles, the recipe steps offer it instead of the salts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();

  const steps = page.getByRole('button', { name: 'Open recipe steps' }).first();
  await steps.click();
  await expect(page.getByText('Add the minerals in order').first()).toBeVisible();
  await expect(page.getByTestId('recipe-saved-concentrate-step')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Add the minerals in order')).toHaveCount(0);

  const about = page.getByTestId('signature-recipe-about');
  await about.locator('summary').click();
  await about.getByTestId('signature-recipe-open-concentrate').click();
  const dropper = page.getByTestId('dropper-calibration-dialog');
  if (await dropper.isVisible().catch(() => false)) await dropper.getByTestId('dropper-calibration-done').click();
  await page.getByRole('button', { name: /^Save .* to My bottles$/ }).first().click();

  await page.getByRole('tab', { name: 'Calculator' }).click();
  await steps.click();
  const line = page.getByTestId('recipe-saved-concentrate-step');
  await expect(line).toContainText('Or, instead of the salts');
  await expect(line).toContainText('1.00 g · 20 drops');
});
