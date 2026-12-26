import { expect, test } from '@playwright/test';

for (const width of [1280, 1100, 390, 340]) {
  test(`the painted hand travels from the center to the real header mark at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForFunction(() => {
      const flight = document.querySelector('.boot-art')?.getAnimations()[0];
      if (!flight) return false;
      flight.pause();
      return true;
    });
    const splash = page.getByRole('status', { name: 'Loading Watermancer' });
    await expect(splash.locator('.boot-ion')).toHaveCount(7);
    await expect(splash).toContainText('Ca²⁺');

    const points = await page.evaluate(() => {
      const art = document.querySelector('.boot-art')!;
      const flight = art.getAnimations()[0];
      const duration = flight.effect!.getComputedTiming().endTime as number;
      const center = (node: Element) => {
        const { left, top, width, height } = node.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2, width };
      };
      flight.currentTime = 0;
      const start = center(art);
      flight.currentTime = duration - 1;
      const end = center(art);
      const mark = center(document.querySelector('.watermancer-header__mark')!);
      flight.finish();
      return { start, end, mark };
    });
    expect(points.start.x).toBeCloseTo(width / 2, 0);
    expect(points.start.y).toBeCloseTo(400, 0);
    expect(points.end.width).toBeLessThan(points.start.width);
    expect(points.end.x).toBeCloseTo(points.mark.x, 0);
    expect(points.end.y).toBeCloseTo(points.mark.y, 0);
    await expect(splash).toHaveCount(0);
    await expect(page.locator('.watermancer-header__mark')).toBeVisible();
  });
}

test('the intro can be skipped and a reload keeps the tab on the shorter startup path', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.querySelector('.boot-art')?.getAnimations().length);
  await page.mouse.click(20, 20);
  await expect(page.locator('#boot-splash')).toHaveCount(0);
  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('#boot-splash:not([data-returning])')).toHaveCount(0);
  await expect(page.locator('.watermancer-header__mark')).toBeVisible();
});

test('the splash stays still with reduced motion and clears on mount', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'commit' });
  await page.locator('body').waitFor({ state: 'attached' });
  expect(await page.evaluate(() => document.querySelector('#boot-splash')?.getAnimations({ subtree: true }).length ?? 0)).toBe(0);
  await expect(page.locator('.watermancer-header__mark')).toBeVisible();
  await expect(page.locator('#boot-splash')).toHaveCount(0);
});
