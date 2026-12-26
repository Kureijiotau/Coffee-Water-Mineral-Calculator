import { expect, test } from '@playwright/test';

test('Daily driver includes weighed doses and all six intensity choices without sending the local preview', async ({ page }) => {
  const posts: string[] = [];
  await page.route('**/api/taste-feedback', route => {
    posts.push(route.request().method());
    return route.abort();
  });
  await page.goto('/');
  await page.getByTestId('mode-watermancer').click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('option', { name: 'Daily driver', exact: true }).click();
  const open = page.getByRole('button', { name: 'Submit your recipe' });
  await open.click();

  const form = page.getByRole('dialog', { name: 'How did it taste?' });
  const button = form.getByRole('button', { name: 'Preview submission' });
  const name = form.getByRole('textbox', { name: 'Recipe name' });
  await expect(name).toHaveValue('Daily driver');
  await form.locator('summary').click();
  const ingredients = form.locator('details');
  await expect(ingredients).toContainText('Evian');
  await expect(ingredients).toContainText('34 mL');
  await expect(ingredients).toContainText('966 mL');
  await expect(ingredients).toContainText('Hexahydrate');
  await expect(ingredients).toContainText('24 mg');
  await expect(ingredients).toContainText('Final ions');
  await form.locator('summary').click();

  await expect(form.getByRole('slider')).toHaveCount(6);
  await expect(form.getByRole('slider', { name: 'Fragrance' })).toHaveCount(0);
  await expect(form).toContainText('0 of 6 set');
  await expect(form).not.toContainText(/score|defect|flavor tags/i);
  await form.getByText('Pour-over', { exact: true }).click();
  await form.getByLabel('Roast level').selectOption('Light');
  await form.getByLabel('Grinder').fill('C40');
  for (const sense of ['Sweetness', 'Juiciness', 'Acidity', 'Body', 'Dryness']) {
    await form.getByRole('slider', { name: sense }).press('Home');
  }
  await expect(button).toBeDisabled();
  await expect(form.getByRole('slider', { name: 'Sweetness' })).toHaveAttribute('aria-valuetext', 'Not perceptible');
  const aroma = form.getByRole('slider', { name: 'Aroma' });
  await aroma.click();
  await expect(aroma).toHaveAttribute('aria-valuetext', 'Moderate');
  await expect(button).toBeEnabled();
  await name.fill('  ');
  await expect(button).toBeDisabled();
  await name.fill('Morning cup');
  await button.click();
  const preview = page.getByRole('dialog', { name: 'Submission preview' });
  await expect(preview).toContainText('Morning cup');
  await expect(preview).toContainText('Nothing was sent or saved.');
  await preview.getByRole('button', { name: 'Edit' }).click();
  await expect(form).toContainText('6 of 6 set');
  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(posts).toEqual([]);
});

test('a recipe needs ingredients, and Brewer excludes the Alchemist water source', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  const open = page.getByRole('button', { name: 'Submit your recipe' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'How did it taste?' });
  await expect(dialog).toContainText('Add salts or mineral water');
  await expect(dialog.getByRole('slider')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Back to calculator' }).click();

  await page.getByText('Craft with mineral water as a base.', { exact: true }).click();
  await page.getByRole('button', { name: 'Add water source' }).click();
  const source = page.getByTestId('mineral-water-entry').first();
  await source.getByTestId('mineral-water-name').fill('Tasting spring');
  await source.getByTestId('mineral-water-volume').fill('500');
  await source.getByTestId('mineral-water-ion-sodium').fill('8');
  await open.click();
  await dialog.locator('summary').click();
  await expect(dialog.locator('details')).toContainText('Tasting spring');
  await expect(dialog.locator('[data-ion-color=sodium]')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('mode-brewer').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm' }).fill('10');
  await open.click();
  await dialog.locator('summary').click();
  await expect(dialog.locator('details')).not.toContainText('Tasting spring');
  await expect(dialog.locator('[data-ion-color=sodium]')).toHaveCount(0);
  await expect(dialog.locator('[data-salt-color=mgso4]')).toBeVisible();
});
