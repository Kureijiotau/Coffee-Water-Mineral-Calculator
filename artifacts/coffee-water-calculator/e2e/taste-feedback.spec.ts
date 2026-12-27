import { expect, test } from '@playwright/test';

test('Daily driver includes weighed doses and all seven intensity choices without sending the local preview', async ({ page }) => {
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
  // Offered once the profile is one of your own saved ones.
  await expect(open).toHaveCount(0);
  await page.getByTestId('watermancer-profile-save').click();
  await page.getByTestId('watermancer-save-current-name').fill('Daily driver');
  await page.getByTestId('watermancer-save-current-confirm').click();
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

  await expect(form.getByRole('slider')).toHaveCount(7);
  await expect(form.getByRole('slider', { name: 'Fragrance' })).toHaveCount(0);
  await expect(form.getByRole('slider', { name: 'Aroma' })).toHaveCount(0);
  await expect(form).toContainText('0 of 7 set');
  await expect(form).not.toContainText(/score|defect|flavor tags/i);
  await form.getByText('Pour-over', { exact: true }).click();
  await form.getByLabel('Roast level').selectOption('Light');
  await form.getByLabel('Grinder').fill('C40');
  for (const sense of ['Sweetness', 'Juiciness', 'Acidity', 'Body', 'Dryness', 'Bitterness']) {
    await form.getByRole('slider', { name: sense }).press('Home');
  }
  await expect(button).toBeDisabled();
  await expect(form.getByRole('slider', { name: 'Sweetness' })).toHaveAttribute('aria-valuetext', 'Not perceptible');
  const clarity = form.getByRole('slider', { name: 'Clarity' });
  await clarity.click();
  await expect(clarity).toHaveAttribute('aria-valuetext', 'Moderate');
  await expect(button).toBeEnabled();
  await name.fill('  ');
  await expect(button).toBeDisabled();
  await name.fill('Morning cup');
  await button.click();
  const preview = page.getByRole('dialog', { name: 'Submission preview' });
  await expect(preview).toContainText('Morning cup');
  await expect(preview).toContainText('Nothing was sent or saved.');
  await preview.getByRole('button', { name: 'Edit' }).click();
  await expect(form).toContainText('7 of 7 set');
  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(posts).toEqual([]);
});

test('a saved Alchemist recipe keeps its water source, and Brewer leaves it out', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  const open = page.getByRole('button', { name: 'Submit your recipe' });
  const dialog = page.getByRole('dialog', { name: 'How did it taste?' });
  await expect(open).toHaveCount(0);

  await page.getByText('Craft with mineral water as a base.', { exact: true }).click();
  await page.getByRole('button', { name: 'Add water source' }).click();
  const source = page.getByTestId('mineral-water-entry').first();
  await source.getByTestId('mineral-water-name').fill('Tasting spring');
  await source.getByTestId('mineral-water-volume').fill('500');
  await source.getByTestId('mineral-water-ion-sodium').fill('8');
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm' }).fill('10');
  await page.getByTestId('recipe-save-button').click();
  await page.getByTestId('recipe-save-name').fill('Tasting recipe');
  await page.getByTestId('recipe-save-confirm').click();
  await open.click();
  await dialog.locator('summary').click();
  await expect(dialog.locator('details')).toContainText('Tasting spring');
  await expect(dialog.locator('[data-ion-color=sodium]')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByTestId('mode-brewer').click();
  await open.click();
  await dialog.locator('summary').click();
  await expect(dialog.locator('details')).not.toContainText('Tasting spring');
  await expect(dialog.locator('[data-ion-color=sodium]')).toHaveCount(0);
  await expect(dialog.locator('[data-salt-color=mgso4]')).toBeVisible();
});
