import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
  });
});

test('dosing by weight fits a phone screen', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption('mgcl2');
  await page.getByTestId('diy-dose-by').getByRole('button', { name: 'Grams', exact: true }).tap();
  await expect(page.getByTestId('diy-per-gram-input')).toHaveValue('10');

  const viewportWidth = page.viewportSize()!.width;
  for (const testId of ['diy-dose-by', 'diy-per-gram-preset-50', 'diy-single-mixer-grams']) {
    const box = (await page.getByTestId(testId).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth);
    expect(box.height).toBeGreaterThanOrEqual(32);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
