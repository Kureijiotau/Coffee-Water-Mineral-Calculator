import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ['concentrates', 'mixer', 'brewer', 'alchemist', 'watermancer']) {
      localStorage.setItem(`watermancer.${key}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${key}-tour.update`, '1');
    }
  });
});

test('the taste cup reads Daily driver in Review match and in the readings bar, and hides everywhere', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Daily driver', exact: true }).click();

  const review = page.getByTestId('watermancer-final-mixture');
  const panel = review.getByTestId('taste-cup-panel');
  await expect(panel.getByTestId('taste-cup-word')).toHaveText('Clear, juicy');
  await expect(panel).toContainText('40.2 mg/L of minerals');
  await expect(panel.getByTestId('taste-cup-disclaimer')).toBeVisible();
  await expect(panel).toHaveAccessibleDescription(/A rough guide to taste, not your exact cup\./);
  await expect(panel.getByRole('img', { name: 'Taste cup: Clear, juicy' })).toBeVisible();
  await expect(page.getByTestId('taste-cup-mini')).toContainText('Clear, juicy');

  // Taking out the chloride salts takes most of the juiciness with them (magnesium alone leaves a little),
  // live in the readings bar.
  for (const salt of ['Magnesium Chloride', 'Sodium Chloride', 'Potassium Chloride']) {
    await page.getByRole('textbox', { name: `${salt} dose in milligrams` }).fill('0');
  }
  await expect(page.getByTestId('taste-cup-mini')).not.toContainText('juicy');
  await expect.poll(async () => Number(await panel.getByRole('meter', { name: 'Juiciness' }).getAttribute('aria-valuenow')))
    .toBeLessThan(30);

  await panel.getByTestId('taste-cup-hide').click();
  await expect(page.getByTestId('taste-cup-panel')).toHaveCount(0);
  await expect(page.getByTestId('taste-cup-mini')).toHaveCount(0);
  await expect(review.getByTestId('taste-cup-show')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Alchemist', exact: true }).click();
  await expect(page.getByTestId('taste-cup-show')).toBeVisible();
  await expect(page.getByTestId('taste-cup-panel')).toHaveCount(0);
  await page.getByTestId('taste-cup-show').click();
  await expect(page.getByTestId('taste-cup-panel')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('watermancer.taste-cup-hidden.v1'))).toBeNull();
});

test('Alchemist keeps the finished-water cup apart from the salt-only summary', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('button', { name: 'Select mineral recipe' }).first().click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option').filter({ hasText: 'Kimoi' }).first().click();

  const summary = page.getByTestId('alchemist-salt-summary');
  await expect(summary.getByTestId('taste-cup-panel')).toHaveCount(0);
  const panel = page.getByTestId('taste-cup-panel');
  // Kimoi's chloride comes mostly with sodium and calcium, so it reads clear rather than clear and juicy.
  await expect(panel.getByTestId('taste-cup-word')).toHaveText('Clear');
  await expect(panel).toContainText('53.4 mg/L of minerals');

  // With a hard mineral water the cup reads the water Alchemist really makes: the salts cut back for what the
  // water brings, plus the water (the recipe steps' estimated final TDS), never the full recipe on top of it.
  await page.getByText('Craft with mineral water as a base.', { exact: true }).click();
  await page.getByRole('button', { name: 'Add water source' }).click();
  const water = page.getByTestId('mineral-water-entry').first();
  await water.getByTestId('mineral-water-volume').fill('300');
  await water.getByRole('textbox', { name: 'Calcium in this water, mg/L' }).fill('80');
  await water.getByRole('textbox', { name: 'Magnesium in this water, mg/L' }).fill('26');
  await water.getByRole('textbox', { name: 'Bicarbonate in this water, mg/L' }).fill('360');
  await expect(panel).toContainText('161.5 mg/L of minerals');
  await expect(panel.getByTestId('taste-cup-word')).toHaveText('Muddy');
  await expect(summary).toContainText('53.4');
});

test('the Mixer reads its blend', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /Mixer/ }).click();
  const panel = page.getByTestId('taste-cup-panel');
  await expect(panel.getByTestId('taste-cup-word')).toHaveText('Hollow');
  await page.getByTestId('mixer-add-recipe').click();
  await page.getByTestId('mixer-option-recipe').filter({ hasText: 'Kimoi' }).first().click();
  await page.locator('ul[aria-label="Recipes"] li').first().locator('input').first().fill('1');
  await expect(panel.getByTestId('taste-cup-word')).toHaveText('Clear');
  await expect(page.getByTestId('taste-cup-mini')).toContainText('Clear');
});
