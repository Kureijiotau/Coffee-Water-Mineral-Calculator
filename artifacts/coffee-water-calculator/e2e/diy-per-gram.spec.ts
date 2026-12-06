import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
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
});

async function openSingleSalt(page: Page, saltId: string, formLabel?: string) {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption(saltId);
  if (formLabel) await page.getByLabel('DIY concentrate hydration form').selectOption({ label: formLabel });
}

const doseBy = (page: Page, mode: 'Drops' | 'Grams') => page.getByTestId('diy-dose-by').getByRole('button', { name: mode, exact: true });

test('a MgCl2 bottle dosed by weight holds a round 10 mg of MgCl2 per gram', async ({ page }) => {
  await openSingleSalt(page, 'mgcl2', 'Hexahydrate');
  await doseBy(page, 'Grams').click();
  await expect(doseBy(page, 'Grams')).toHaveAttribute('aria-pressed', 'true');

  const perGram = page.getByTestId('diy-per-gram-input');
  await expect(perGram).toHaveValue('10');
  await expect(page.getByTestId('diy-per-gram-preset-10')).toHaveAttribute('aria-pressed', 'true');
  // 1,000 mg of MgCl2 in a 100 g bottle is 2.135 g of hexahydrate flakes.
  const make = page.getByTestId('mass-stock-preparation-card');
  await expect(make).toContainText('2.135 g Magnesium Chloride');
  await expect(make).toContainText('100 g total');

  // A bigger bottle keeps the strength and scales the salt.
  await page.getByLabel('DIY single-salt concentrate target stock weight in grams').fill('200');
  await expect(make).toContainText('4.271 g Magnesium Chloride');
  await expect(perGram).toHaveValue('10');

  await page.getByTestId('diy-per-gram-preset-20').click();
  await expect(make).toContainText('8.542 g Magnesium Chloride');
  await page.getByTestId('diy-per-gram-preset-10').click();

  // The mixer takes grams of the bottle: 2 g adds 20 mg of MgCl2.
  const grams = page.getByTestId('diy-single-mixer-grams');
  await grams.fill('2');
  await expect(page.getByTestId('diy-single-mixer-grams-note')).toContainText('20 mg MgCl₂');
  await page.getByRole('button', { name: 'Increase grams of Magnesium Chloride' }).click();
  await expect(grams).toHaveValue('2.1');
  await expect(page.getByTestId('diy-single-mixer-grams-note')).toContainText('21 mg MgCl₂');

  // The setting survives a reload.
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('diy-per-gram-input')).toHaveValue('10');
  await expect(doseBy(page, 'Grams')).toHaveAttribute('aria-pressed', 'true');

  // Back to drops brings back the per-drop card and the drops mixer.
  await doseBy(page, 'Drops').click();
  await expect(page.getByTestId('diy-per-gram-input')).toHaveCount(0);
  await expect(page.getByText('Each drop adds')).toBeVisible();
  await expect(page.getByTestId('diy-single-mixer-drops')).toBeVisible();
});

test('gypsum only dissolves to about 1 mg per gram, so the bigger presets are off', async ({ page }) => {
  await openSingleSalt(page, 'caso4', 'Dihydrate (Gypsum)');
  await doseBy(page, 'Grams').click();
  await expect(page.getByTestId('diy-per-gram-input')).toHaveValue('1');
  for (const preset of [10, 20, 50]) {
    await expect(page.getByTestId(`diy-per-gram-preset-${preset}`)).toBeDisabled();
  }
  await expect(page.getByTestId('diy-per-gram-max')).toContainText(/Dissolves up to 1\.\d mg per g/);
  await page.getByTestId('diy-per-gram-input').fill('5');
  await expect(page.getByRole('alert').filter({ hasText: 'Too strong to stay dissolved' })).toBeVisible();
});

test('sodium chloride can be dosed by weight too', async ({ page }) => {
  await openSingleSalt(page, 'nacl');
  await doseBy(page, 'Grams').click();
  await expect(page.getByText('Each gram adds')).toBeVisible();
  // 1 g of NaCl to 100 g: no hydrate, so the weighing is round as well.
  await expect(page.getByTestId('mass-stock-preparation-card')).toContainText('1 g Sodium Chloride');
});
