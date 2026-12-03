import { expect, test } from '@playwright/test';

test('help tips open and close with taps and stay on screen', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: /R\. Asami Guide/ }).click();
  const button = page.getByTestId('week1-guide-help').getByRole('button', { name: 'About these recipes' });
  const bubble = page.locator('#week1-guide-help-tooltip');

  await button.tap();
  await expect(bubble).toBeVisible();
  const box = await bubble.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);

  // A second tap closes it, even though the tap also focused and "hovered" the button.
  await button.tap();
  await expect(bubble).toBeHidden();

  // Tapping anywhere else closes it too.
  await button.tap();
  await expect(bubble).toBeVisible();
  await page.locator('#week1-title').tap();
  await expect(bubble).toBeHidden();
});
