import { expect, test } from '@playwright/test';

test('tabs and calculator actions fit narrow phones and tablets', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('tablist', { name: 'App workspace' }).getByRole('tab');
  await expect(tabs).toHaveCount(6);
  for (const width of [320, 375, 540, 768, 912]) {
    await page.setViewportSize({ width, height: 760 });
    const buttons = page.locator('.app-header__tabs button, .mode-switcher button, [data-jump="Mineral recipe"] .app-section-header button');
    const clipped = await buttons.evaluateAll(items => items.filter(button => {
      const box = button.getBoundingClientRect();
      const bounds = button.closest('.app-card')?.getBoundingClientRect();
      return box.left < 0 || box.right > (bounds?.right ?? window.innerWidth)
        || box.height < 40 || button.scrollWidth > button.clientWidth + 1;
    }).map(button => [button.textContent || button.getAttribute('title'), button.getBoundingClientRect().toJSON(), button.scrollWidth]));
    expect(clipped, `${width}px`).toEqual([]);
  }
  await page.getByTestId('mode-watermancer').tap();
  const row = page.locator('.watermancer-salt-table__row').first();
  await expect(row).toBeVisible();
  for (const width of [320, 640, 768, 895, 896, 1024]) {
    await page.setViewportSize({ width, height: 760 });
    expect(await row.evaluate(node => node.scrollWidth - node.clientWidth), `${width}px`).toBeLessThanOrEqual(1);
  }
});

test('jump between sections, dismiss the menu in place, and switch tools from down the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.getByTestId('mode-watermancer').tap();
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  const menu = page.getByRole('dialog', { name: 'Navigation' });
  const choose = async (name: string) => {
    await trigger.tap();
    await menu.getByRole('button', { name, exact: true }).tap();
    await expect(menu).toBeHidden();
  };
  await choose('Choose salts');
  const saltCard = page.getByTestId('watermancer-salts');
  await expect(saltCard).toBeFocused();
  const top = (await saltCard.boundingBox())!.y;
  expect(top).toBeGreaterThanOrEqual((await trigger.boundingBox())!.height);
  expect(top).toBeLessThan(100);
  const position = await page.evaluate(() => scrollY);
  // Tap at the visible location so Playwright doesn't scroll the sticky toolbar into the center.
  const button = (await trigger.boundingBox())!;
  await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
  await menu.getByRole('button', { name: 'Close navigation' }).tap();
  expect(await page.evaluate(() => scrollY)).toBe(position);
  await choose('Batch volume');
  await page.getByRole('textbox', { name: 'Final batch volume in liters' }).fill('20');
  await choose('Back to top');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await choose('Choose salts');
  await choose('Mixer');
  await expect(page.getByTestId('mixer-section-amount')).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await choose('Calculator');
  await choose('Batch volume');
  await expect(page.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('20');
});
