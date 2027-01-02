import { expect, test, type Page } from '@playwright/test';

// The What's new card. The shared test setup marks every note read, so each test clears that first.
const SEEN_KEY = 'watermancer.whats-new.v1';

/** Runs once per tab, before the page's own scripts: a reload keeps what the app saved after it. */
async function startWith(page: Page, mode: 'first-visit' | 'returning') {
  await page.addInitScript(([key, firstVisit]) => {
    if (sessionStorage.getItem('whats-new-test')) return;
    sessionStorage.setItem('whats-new-test', '1');
    if (firstVisit) localStorage.clear();
    else localStorage.removeItem(key);
  }, [SEEN_KEY, mode === 'first-visit'] as const);
}

const card = (page: Page) => page.getByTestId('whats-new');

test('a returning visitor sees the new notes once, after the opening animation', async ({ page }) => {
  await startWith(page, 'returning');
  await page.goto('/');
  await expect(card(page)).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#boot-splash')).toHaveCount(0);
  await expect(card(page)).toContainText("What's new");
  await expect(card(page)).toContainText('Lotus drops');
  await expect(card(page)).not.toContainText(/\blab\b/i);
  // A day's second release (-2) still shows its date.
  await expect(card(page)).not.toContainText('Invalid Date');

  await page.getByTestId('whats-new-close').click();
  await expect(card(page)).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), SEEN_KEY)).toMatch(/^\d{4}-\d{2}-\d{2}(-\d)?$/);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Watermancer' })).toBeVisible();
  await expect(page.locator('#boot-splash')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(1000);
  await expect(card(page)).toBeHidden();
});

test('a tour that opens for this visit goes first, then the notes', async ({ page }) => {
  await startWith(page, 'returning');
  await page.addInitScript(() => {
    if (sessionStorage.getItem('whats-new-tour-test')) return;
    sessionStorage.setItem('whats-new-tour-test', '1');
    for (const mode of ['brewer', 'alchemist', 'watermancer']) {
      localStorage.removeItem(`watermancer.${mode}-tour.v1`);
      localStorage.removeItem(`watermancer.${mode}-tour.update`);
    }
  });
  await page.goto('/');
  const tour = page.getByTestId('calculator-guided-tour-dialog');
  await expect(tour).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#boot-splash')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(1500);
  await expect(card(page)).toBeHidden();

  await tour.getByRole('button', { name: 'Skip', exact: true }).click();
  await expect(tour).toBeHidden();
  await expect(card(page)).toBeVisible({ timeout: 5_000 });
});

test('a first visit skips the notes and marks them read', async ({ page }) => {
  await startWith(page, 'first-visit');
  await page.goto('/');
  await expect(page.locator('#boot-splash')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(1000);
  await expect(card(page)).toBeHidden();
  expect(await page.evaluate(key => localStorage.getItem(key), SEEN_KEY)).toMatch(/^\d{4}-\d{2}-\d{2}(-\d)?$/);
});

test("the phone's More menu opens What's new", async ({ page }) => {
  await page.goto('/?view=phone');
  await expect(page.getByTestId('phone-studio')).toBeVisible();
  await page.getByTestId('phone-more-button').click();
  await page.getByTestId('phone-more-whats-new').click();
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toContainText('mg');
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
});
