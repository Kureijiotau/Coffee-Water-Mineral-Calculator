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

test('keeps optional built-in recipes out of the Calculator, Concentrates, and Mixer pickers', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  const names = ['Club Soda', 'Jelly', 'Lily', 'Conflate'];

  for (const mode of ['mode-brewer', 'mode-alchemist', 'mode-watermancer']) {
    await page.getByTestId(mode).click();
    await page.getByRole('button', { name: 'Select mineral recipe' }).click();
    const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
    for (const name of names) {
      await expect(dialog.getByRole('option', { name, exact: true })).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
  }

  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  const concentratePicker = page.getByRole('combobox', { name: 'Saved recipe or blank' });
  for (const name of names) {
    await expect(concentratePicker.getByRole('option', { name, exact: true })).toHaveCount(0);
  }

  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  const mixerPicker = page.getByTestId('select-mixer-saved-source-a');
  for (const name of names) {
    await expect(mixerPicker.getByRole('option', { name: new RegExp(`^${name}(?: ·|$)`) })).toHaveCount(0);
  }
});

test('keeps a user-saved recipe visible even when its name matches an optional built-in', async ({ page }) => {
  const savedRecipe = {
    id: 'saved-club-soda-user',
    name: 'Club Soda',
    salts: { mgso4: { target: '12', formIdx: 1 } },
  };
  await page.addInitScript(recipe => {
    localStorage.setItem('cwc-saved-recipes', JSON.stringify([recipe]));
  }, savedRecipe);
  await openAppWithoutFirstRunTours(page);

  await page.getByTestId('mode-brewer').click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  const calculatorPicker = page.getByRole('dialog', { name: 'Mineral recipes' });
  await expect(calculatorPicker.getByRole('option', { name: 'Recipe · Club Soda', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByRole('combobox', { name: 'Saved recipe or blank' })
    .getByRole('option', { name: 'Club Soda', exact: true })).toBeAttached();

  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('select-mixer-saved-source-a')
    .getByRole('option', { name: /^Club Soda(?: ·|$)/ })).toBeAttached();
  const storedRecipes = await page.evaluate(
    () => JSON.parse(localStorage.getItem('cwc-saved-recipes') ?? '[]'),
  );
  expect(storedRecipes).toEqual([savedRecipe]);
});
