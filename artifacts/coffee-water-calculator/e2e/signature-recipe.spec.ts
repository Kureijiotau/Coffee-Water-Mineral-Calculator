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
  // Unused salts fold away; opening the fold shows them switched off.
  await expect(dose('Calcium Chloride')).toHaveCount(0);
  await page.getByTestId('watermancer-salts-fold-toggle').click();
  await expect(dose('Calcium Chloride')).toHaveValue('0');
  await expect(page.getByTestId('watermancer-salts').locator('.watermancer-salt-table__row', { hasText: 'Calcium Chloride' })
    .getByRole('button', { name: 'Not used', exact: true })).toBeVisible();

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

test('changing the final batch scales Daily driver without a new match', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();

  const batch = page.getByRole('textbox', { name: 'Final batch volume in liters' });
  const evian = page.getByTestId('mineral-water-volume');
  const dose = (salt: string) => page.getByRole('textbox', { name: `${salt} dose in milligrams` });
  const cup = page.getByTestId('watermancer-final-mixture').getByTestId('taste-cup-panel');
  await batch.clear();
  await batch.pressSequentially('20');
  await expect(evian).toHaveValue('680');
  await expect(dose('Magnesium Chloride')).toHaveValue('480');
  await expect(dose('Sodium Chloride')).toHaveValue('100');
  await expect(dose('Potassium Chloride')).toHaveValue('40');
  await expect(dose('Magnesium Sulfate')).toHaveValue('220');
  await expect(cup).toContainText('40.2 mg/L of minerals');

  await batch.fill('1');
  await page.getByRole('button', { name: 'Increase Final batch volume in liters' }).click();
  await expect(evian).toHaveValue('37.4');
  await expect(dose('Magnesium Chloride')).toHaveValue('26.4');
  await expect(dose('Sodium Chloride')).toHaveValue('5.5');
  await expect(dose('Potassium Chloride')).toHaveValue('2.2');
  await expect(dose('Magnesium Sulfate')).toHaveValue('12.1');
  await expect(cup).toContainText('40.2 mg/L of minerals');

  await page.getByRole('button', { name: 'Open recipe steps' }).first().click();
  const steps = page.getByRole('dialog');
  await expect(steps.getByText('37.4 mL', { exact: true })).toBeVisible();
  await expect(steps.getByText('26.4 mg', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await batch.press('ArrowDown');
  await expect(batch).toHaveValue('1');
  await expect(evian).toHaveValue('34');
  await expect(dose('Magnesium Chloride')).toHaveValue('24');
});

test('resizing keeps water edits, dose locks and zero doses through smaller batches and unit changes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();

  const batch = page.getByRole('textbox', { name: 'Final batch volume in liters' });
  const evian = page.getByTestId('mineral-water-volume');
  const magnesium = page.getByRole('textbox', { name: 'Magnesium Chloride dose in milligrams' });
  const sodium = page.getByRole('textbox', { name: 'Sodium Chloride dose in milligrams' });
  const lock = page.getByTestId('watermancer-dose-lock-mgcl2');
  await evian.fill('35');
  await magnesium.fill('30');
  await lock.click();
  await sodium.fill('0');
  await batch.clear();
  await batch.pressSequentially('0.25');
  await expect(evian).toHaveValue('8.75');
  await expect(magnesium).toHaveValue('7.5');
  await expect(page.getByRole('textbox', { name: 'Potassium Chloride dose in milligrams' })).toHaveValue('0.5');
  await page.getByRole('button', { name: 'Increase water volume by 1 mL' }).click();
  await expect(evian).toHaveValue('9.75');

  await page.getByRole('button', { name: 'Switch volume units to gallons' }).click();
  await expect(magnesium).toHaveValue('113.562');
  await page.getByRole('button', { name: 'Switch volume units to liters' }).click();
  await expect(batch).toHaveValue('0.25');
  await batch.fill('1');
  await expect(evian).toHaveValue('39');
  await expect(magnesium).toHaveValue('30');
  await expect(lock).toHaveText('Locked');
  await expect(sodium).toHaveValue('0');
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

test('post-brew gives Daily driver per cup, with the saved bottle in drops', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();
  const about = page.getByTestId('signature-recipe-about');
  await about.locator('summary').click();
  await about.getByTestId('signature-recipe-open-concentrate').click();
  const dropper = page.getByTestId('dropper-calibration-dialog');
  if (await dropper.isVisible().catch(() => false)) await dropper.getByTestId('dropper-calibration-done').click();
  await page.getByRole('button', { name: /^Save .* to My bottles$/ }).first().click();
  await page.getByRole('tab', { name: 'Calculator' }).click();

  const openSteps = page.getByRole('button', { name: 'Open recipe steps' }).first();
  await openSteps.click();
  await page.getByTestId('recipe-post-brew-on').click();
  const cup = page.getByTestId('recipe-post-brew-cup');
  const steps = page.getByTestId('recipe-post-brew-steps');
  const bottle = steps.getByTestId('recipe-post-brew-bottle');
  // The coffee stands in for the 966 mL of distilled water: 250 g takes 250/966 of each pour.
  await cup.fill('250');
  await expect(steps.getByTestId('recipe-post-brew-water')).toContainText('Evian');
  await expect(steps.getByTestId('recipe-post-brew-water')).toContainText('8.80 g');
  await expect(steps).toContainText('6.21 mg');
  await expect(bottle).toContainText('0.26 g · 5 drops');
  await expect(bottle.getByTestId('recipe-post-brew-rounding')).toHaveCount(0);
  // 217 g needs 4.49 drops of 0.05 g: 4 drops is 11% weak, so weighing is suggested.
  await cup.fill('217');
  await expect(bottle).toContainText('0.22 g · 4 drops');
  await expect(bottle.getByTestId('recipe-post-brew-rounding')).toContainText('11% weak');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Save Recipe Image/ }).click();
  expect((await download).suggestedFilename()).toMatch(/-post-brew\.WATER\.png$/);

  await page.keyboard.press('Escape');
  await openSteps.click();
  await expect(cup).toHaveValue('217');
  await page.getByTestId('recipe-post-brew-off').click();
  await expect(page.getByText('Add the minerals in order').first()).toBeVisible();
  await expect(steps).toHaveCount(0);
});
