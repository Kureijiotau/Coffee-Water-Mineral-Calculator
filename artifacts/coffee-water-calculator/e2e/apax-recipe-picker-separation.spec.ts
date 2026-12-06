import { expect, test } from '@playwright/test';
import { concentrateRecipeLabels } from './helpers/recipePicker';

async function openAppWithoutFirstRunTours(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.update', '1');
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
  const concentrateLabels = await concentrateRecipeLabels(page);
  for (const name of names) expect(concentrateLabels).not.toContain(name);

  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await page.getByTestId('mixer-add-recipe').click();
  const mixerPicker = page.getByTestId('mixer-picker-recipe');
  await expect(mixerPicker).toBeVisible();
  for (const name of names) {
    await expect(mixerPicker.getByRole('button', { name: `Add ${name}`, exact: true })).toHaveCount(0);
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
  expect(await concentrateRecipeLabels(page)).toContain('Recipe · Club Soda');

  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await page.getByTestId('mixer-add-recipe').click();
  await expect(page.getByTestId('mixer-picker-recipe')
    .getByRole('button', { name: 'Add Club Soda', exact: true })).toBeVisible();
  const storedRecipes = await page.evaluate(
    () => JSON.parse(localStorage.getItem('cwc-saved-recipes') ?? '[]'),
  );
  expect(storedRecipes).toEqual([savedRecipe]);
});
