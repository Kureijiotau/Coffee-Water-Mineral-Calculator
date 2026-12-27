import { expect, test } from '@playwright/test';

test('tap a zero intensity, reach the last slider and preview the tasting on a phone', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-brewer').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm' }).fill('10');
  // Offered once the recipe is saved.
  await page.getByTestId('recipe-save-button').tap();
  await page.getByTestId('recipe-save-name').fill('Phone brew');
  await page.getByTestId('recipe-save-confirm').tap();
  await page.getByRole('button', { name: 'Submit your recipe' }).tap();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Recipe name').fill('Phone brew');
  await dialog.getByText('Espresso', { exact: true }).tap();
  await dialog.getByLabel('Roast level').selectOption('Medium');
  await dialog.getByLabel('Grinder').fill('K6');
  const sliders = dialog.getByRole('slider');
  await sliders.first().tap({ position: { x: 10, y: 20 } });
  await expect(sliders.first()).toHaveAttribute('aria-valuetext', 'Not perceptible');
  for (let i = 1; i < 7; i++) await sliders.nth(i).tap();
  await expect(sliders.last()).toHaveAttribute('aria-valuetext', 'Moderate');
  await dialog.getByLabel(/Notes/).fill('Cooling down');
  await expect(dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).resolves.toBe(true);
  await dialog.getByRole('button', { name: 'Preview submission' }).tap();
  await expect(dialog).toContainText('Cooling down');
  await dialog.getByRole('button', { name: 'Done' }).tap();
  await expect(dialog).toHaveCount(0);
});
