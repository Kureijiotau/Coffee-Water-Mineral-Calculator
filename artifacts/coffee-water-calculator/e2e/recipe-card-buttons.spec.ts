import { expect, test } from '@playwright/test';

// Owner, 2026-12-27: the Brewer and Alchemist recipe buttons behave like the Watermancer ones: no pop-ups,
// Save opens a name form, and an edited saved recipe can be updated in place.
test('Save names a recipe inline, and an edited saved recipe offers Update', async ({ page }) => {
  const popups: string[] = [];
  page.on('dialog', dialog => { popups.push(dialog.message()); void dialog.dismiss(); });
  await page.goto('/');
  await page.getByTestId('mode-brewer').click();
  const save = page.getByTestId('recipe-save-button');
  const download = page.getByTitle(/Download this recipe as a card|Add a salt first/).first();
  const epsom = page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm' });
  const picker = page.getByRole('button', { name: 'Select mineral recipe' });

  // Nothing to save or download until a salt is in.
  await expect(save).toBeDisabled();
  await expect(download).toBeDisabled();
  await epsom.fill('10');
  await expect(save).toBeEnabled();
  await expect(download).toBeEnabled();

  await save.click();
  const name = page.getByTestId('recipe-save-name');
  await expect(name).toHaveValue('Saved recipe 1');
  await name.fill('Morning cup');
  await name.press('Enter');
  await expect(picker).toContainText('Morning cup');
  await expect(save).toBeDisabled();

  // Edit it: Save offers Update first, Save as new second.
  await epsom.fill('14');
  await save.click();
  await expect(page.getByTestId('recipe-save-update')).toHaveText('Update “Morning cup”');
  await expect(page.getByTestId('recipe-save-confirm')).toHaveText('Save as new');
  await page.getByTestId('recipe-save-update').click();
  await expect(page.getByTestId('recipe-save-form')).toHaveCount(0);
  await expect(picker).toContainText('Morning cup');
  await expect(epsom).toHaveValue('14');
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter(key => (localStorage.getItem(key) ?? '').includes('Morning cup')).length)).toBeGreaterThan(0);

  // Escape closes the form without saving.
  await epsom.fill('16');
  await save.click();
  await page.getByTestId('recipe-save-name').press('Escape');
  await expect(page.getByTestId('recipe-save-form')).toHaveCount(0);
  expect(popups).toEqual([]);
});
