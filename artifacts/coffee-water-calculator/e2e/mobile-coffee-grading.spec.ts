import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    const clearedFlag = '__mobile_coffee_grading_cleared__';
    if (sessionStorage.getItem(clearedFlag) === 'yes') return;
    localStorage.removeItem('cwm.waterTastings.v1');
    localStorage.removeItem('cwm.coffeeGrading.lastChoices.v1');
    sessionStorage.setItem(clearedFlag, 'yes');
  });
});

test('the coffee card fits a phone and keeps the score and Save in reach', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Coffee grading', exact: true }).tap();
  await expect(page.getByTestId('value-coffee-score')).toHaveText('79.00');

  const viewport = page.viewportSize()!;
  for (const id of ['fragrance', 'aroma', 'flavor', 'aftertaste', 'acidity', 'sweetness', 'mouthfeel', 'overall']) {
    const box = (await page.getByTestId(`input-cva-${id}`).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.width).toBeGreaterThanOrEqual(150);
    expect(box.height).toBeGreaterThanOrEqual(36);
  }
  for (const testId of ['button-save-grade', 'button-brew-cupping', 'button-defect-potato', 'button-flavor-sweet']) {
    const box = (await page.getByTestId(testId).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.height).toBeGreaterThanOrEqual(40);
  }

  // Lower down the card, the score and Save stay pinned at the top.
  await page.getByTestId('select-coffee-water').scrollIntoViewIfNeeded();
  const save = (await page.getByTestId('button-save-grade').boundingBox())!;
  expect(save.y).toBeGreaterThanOrEqual(0);
  expect(save.y).toBeLessThan(100);
  await page.getByTestId('input-cva-overall').fill('8');
  await expect(page.getByTestId('value-coffee-score')).toHaveText('81.00');

  await page.getByTestId('button-save-grade').tap();
  await expect(page.getByTestId('count-coffee-grades')).toHaveText('1');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
