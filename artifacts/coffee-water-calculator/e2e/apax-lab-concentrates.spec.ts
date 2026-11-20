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

test('builds an Apax-inspired concentrate with recipe-specific mass and strength', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();

  const apaxCard = page.getByTestId('concentrate-goal-apax');
  await expect(apaxCard).toBeVisible();
  await apaxCard.click();

  await expect(page.getByText('Inspired by popular commercial concentrates', { exact: false })).toBeVisible();
  const recipePicker = page.getByRole('combobox', { name: 'Apax-style concentrate recipe' });
  await expect(recipePicker).toHaveValue('apax-lab-tonik');
  await expect(page.getByTestId('apax-bottle')).toContainText('Tonik');
  await expect(page.getByTestId('apax-bottle')).toContainText('Magnesium Chloride');
  await expect(page.getByTestId('apax-bottle')).toContainText('Calcium Chloride');
  await expect(page.getByTestId('apax-strength')).toContainText('Concentrate strength');
  await expect(page.getByTestId('apax-strength-label')).toContainText('not drinking water');
  await expect(page.getByTestId('apax-strength-gh')).toContainText('GH');
  await expect(page.getByTestId('apax-strength-kh')).toContainText('KH');
  await expect(page.getByTestId('apax-strength-tds')).toContainText('TDS');

  const batchMass = page.getByRole('spinbutton', { name: 'Finished concentrate batch mass in grams' });
  await expect(batchMass).toHaveValue('100');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toContainText('328.9 mg');
  await batchMass.fill('200');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toContainText('657.7 mg');

  await recipePicker.selectOption('apax-lab-lylac');
  await expect(page.getByTestId('apax-bottle')).toContainText('Lylac');
  await expect(page.getByTestId('apax-ingredient-mgso4')).toBeVisible();

  await recipePicker.selectOption('apax-lab-konflux');
  await expect(page.getByTestId('apax-ingredient-silica')).toContainText('4 drops at 12.5 mg/drop');
});

test('keeps the Apax bottle separate from a DIY recipe', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('25');
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');

  await page.getByTestId('concentrate-goal-apax').click();

  await expect(page.getByRole('combobox', { name: 'Apax-style concentrate recipe' })).toHaveValue('apax-lab-tonik');
  await expect(page.getByTestId('apax-bottle')).toContainText('Tonik');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toBeVisible();
  await expect(page.getByTestId('apax-ingredient-mgso4')).toHaveCount(0);
});
