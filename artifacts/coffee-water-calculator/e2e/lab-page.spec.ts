import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// The real tool pages, answered the way the API answers them (artifacts/api-server/src/routes/lab.ts).
const toolPage = (file: string) => readFileSync(new URL(`../../api-server/src/data/lab/${file}.html`, import.meta.url), 'utf8');
const PAGES: Record<string, string> = {
  'sey-dial': toolPage('sey-sweetness-dial'),
  'calcite-card': toolPage('calcite-out-card'),
  'taste-dials': toolPage('four-taste-dials'),
};
const PASSWORD = 'test lab password';

async function serveLab(page: Page) {
  const asked: string[] = [];
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('**/api/lab/*', route => {
    const tool = new URL(route.request().url()).pathname.split('/').pop() ?? '';
    asked.push(tool);
    if (route.request().headers().authorization !== `Bearer ${PASSWORD}`) {
      return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Wrong password.' }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ html: PAGES[tool] }) });
  });
  return asked;
}

async function unlock(page: Page, password: string) {
  await page.getByLabel('Lab password').fill(password);
  await page.getByRole('button', { name: 'Open' }).click();
}

test('the hidden lab asks for the password, then runs each tool in its own tab', async ({ page }) => {
  const asked = await serveLab(page);
  await page.goto('/lab');
  await unlock(page, 'nope');
  await expect(page.getByRole('alert')).toHaveText('Wrong password.');
  await expect(page.getByLabel('Lab password')).toBeVisible();

  await unlock(page, PASSWORD);
  const tabs = page.getByRole('group', { name: 'Lab tools' });
  await expect(tabs.getByRole('button')).toHaveCount(3);
  await expect(tabs.getByRole('button', { name: 'Sey sweetness dial' })).toHaveAttribute('aria-pressed', 'true');
  const sey = page.frameLocator('iframe[title="Sey sweetness dial"]');
  await expect(sey.getByRole('heading', { name: 'Sey sweetness dial' })).toBeVisible();
  await expect(sey.locator('#naV')).toHaveText(/\d\.\d/);

  await tabs.getByRole('button', { name: 'Calcite out card' }).click();
  const calcite = page.frameLocator('iframe[title="Calcite out card"]');
  await expect(calcite.getByRole('heading', { name: 'Calcite out' })).toBeVisible();
  await expect(calcite.locator('#tds')).toHaveText(/\d/);

  await tabs.getByRole('button', { name: 'Four taste dials' }).click();
  const dials = page.frameLocator('iframe[title="Four taste dials"]');
  await expect(dials.getByRole('heading', { name: 'Four taste dials' })).toBeVisible();
  await expect(dials.locator('#v-acid')).toHaveText(/\d\.\d/);

  // Going back shows the tool already open instead of loading it again.
  const requestsSoFar = asked.length;
  await tabs.getByRole('button', { name: 'Sey sweetness dial' }).click();
  await expect(page.locator('iframe[title="Sey sweetness dial"]')).toBeVisible();
  await expect(page.locator('iframe[title="Four taste dials"]')).toBeHidden();
  expect(asked).toHaveLength(requestsSoFar);

  // The password is remembered on this device until Lock.
  await page.reload();
  await expect(sey.getByRole('heading', { name: 'Sey sweetness dial' })).toBeVisible();
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByLabel('Lab password')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('the lab tabs fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await serveLab(page);
  await page.goto('/lab');
  await unlock(page, PASSWORD);
  const tabs = page.getByRole('group', { name: 'Lab tools' });
  await expect(tabs.getByRole('button', { name: 'Calcite out card' })).toContainText('Calcite out');
  const overflow = await tabs.evaluate(element => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.frameLocator('iframe[title="Sey sweetness dial"]').getByRole('heading', { name: 'Sey sweetness dial' })).toBeVisible();
});
