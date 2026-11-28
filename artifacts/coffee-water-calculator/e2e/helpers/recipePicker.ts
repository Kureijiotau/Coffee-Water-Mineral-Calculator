import { type Page } from '@playwright/test';

/** Opens the Concentrates recipe picker and picks an entry by its label (saved ones read "Recipe · Name"). */
export async function pickConcentrateRecipe(page: Page, label: string) {
  await page.getByTestId('concentrate-recipe-picker').click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: label, exact: true }).click();
}

/** Lists every entry in the Concentrates recipe picker, then closes it. */
export async function concentrateRecipeLabels(page: Page): Promise<string[]> {
  await page.getByTestId('concentrate-recipe-picker').click();
  const labels = await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option').allInnerTexts();
  await page.keyboard.press('Escape');
  return labels.map(label => label.trim());
}
