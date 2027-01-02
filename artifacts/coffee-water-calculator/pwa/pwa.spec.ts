import { chromium, expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { preview, type PreviewServer } from 'vite';

let site: PreviewServer;
let release = 'first';
const requests = new Set<string>();
const sw = readFileSync('dist/public/sw.js', 'utf8');
const html = readFileSync('dist/public/index.html', 'utf8');

// Serve distinct releases from memory without editing the production build.
test.beforeAll(async ({}, info) => {
  site = await preview({
    configFile: false,
    build: { outDir: 'dist/public' },
    preview: { host: '127.0.0.1', port: Number(new URL(info.project.use.baseURL!).port), strictPort: true },
    plugins: [{
      name: 'test-releases',
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          requests.add(req.url!);
          if (req.url === '/sw.js') {
            res.setHeader('Content-Type', 'text/javascript');
            res.setHeader('Cache-Control', 'no-store');
            const worker = sw.replace(/"version":"[^"]+"/, `"version":"${release}"`);
            res.end(release === 'broken' ? worker.replace('"shell":[', '"shell":["/assets/missing.css",') : worker);
          } else if (req.url === '/index.html' || req.url === '/') {
            res.setHeader('Content-Type', 'text/html');
            res.end(html.replace('<body>', `<body data-release="${release}">`));
          } else if (release === 'broken' && req.url?.endsWith('.css')) {
            res.setHeader('Content-Type', 'text/html');
            res.end(html);
          } else if (req.url?.startsWith('/api/')) {
            res.end('uncached');
          } else next();
        });
      },
    }],
  });
});
test.afterAll(async () => { await site?.close(); });

test.beforeEach(async ({ page }) => {
  requests.clear();
  release = 'first';
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.locator('body')).toHaveAttribute('data-release', 'first');
});

async function update(page: Page) {
  await page.evaluate(async () => (await navigator.serviceWorker.ready).update().then(() => undefined));
}

test('offers installation, then opens unvisited workspaces and runs Daily driver offline', async ({ page, context }) => {
  await expect(page.getByRole('button', { name: 'Install Watermancer' })).toBeVisible();
  // The normal test context is private browsing, where Chrome blocks installation.
  const profile = await chromium.launchPersistentContext('', test.info().project.use.launchOptions);
  try {
    const tab = await profile.newPage();
    await tab.goto(page.url());
    await tab.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const cdp = await profile.newCDPSession(tab);
    expect((await cdp.send('Page.getAppManifest')).errors).toEqual([]);
    expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
  } finally {
    await profile.close();
  }
  await page.evaluate(() => {
    const offer = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(offer, { prompt: async () => {
      window.dispatchEvent(new Event('appinstalled'));
      return { outcome: 'accepted' };
    } });
    window.dispatchEvent(offer);
  });
  await page.getByRole('button', { name: 'Install Watermancer' }).tap();
  await expect(page.getByRole('button', { name: 'Install Watermancer' })).toHaveCount(0);
  expect([...requests].some(path => /textReader|\.wasm|\.onnx/.test(path))).toBe(false);
  expect(await page.evaluate(async () => (await fetch('/api/check')).text())).toBe('uncached');
  expect(await page.evaluate(async () => Boolean(await caches.match('/api/check')))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Offline features' })).toBeVisible();
  for (const [name, testId] of [
    ['Concentrates', 'concentrate-goal-diy'], ['Mixer', 'mixer-section-amount'],
    ['Coffee grading', 'input-coffee-name'], ['R. Asami Guide', 'week1-guide-help'],
    ['Watermancer Guide', 'watermancer-guide'], ['Calculator', 'mode-watermancer'],
  ]) {
    await page.getByRole('tab', { name, exact: true }).tap();
    await expect(page.getByTestId(testId)).toBeVisible();
  }
  await dailyDriver(page);
  await expect(page.getByTestId('watermancer-final-mixture')).toContainText('40.2 mg/L of minerals');
});

async function dailyDriver(page: Page) {
  await page.getByTestId('mode-watermancer').tap();
  await page.getByRole('button', { name: 'Select mineral recipe' }).tap();
  await page.getByRole('option', { name: 'Daily driver', exact: true }).tap();
  await page.getByRole('textbox', { name: 'Final batch volume in liters' }).fill('20');
  await expect(page.getByTestId('mineral-water-volume')).toHaveValue('680');
}

test('Later keeps the current release, one tap updates and restores the recipe', async ({ page }) => {
  await dailyDriver(page);
  release = 'second';
  await update(page);
  await page.getByRole('button', { name: 'Later', exact: true }).tap();
  await expect(page.locator('body')).toHaveAttribute('data-release', 'first');
  await page.getByRole('button', { name: 'Update Watermancer' }).tap();
  await expect(page.locator('body')).toHaveAttribute('data-release', 'second');
  await expect(page.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('20');
  await expect(page.getByTestId('mineral-water-volume')).toHaveValue('680');
  await expect(page.getByRole('textbox', { name: 'Magnesium Chloride dose in milligrams' })).toHaveValue('480');
  await expect(page.getByRole('button', { name: 'Update Watermancer' })).toHaveCount(0);
});

test('a failed release leaves the offline app usable and the next good release preserves a grading draft', async ({ page, context }) => {
  release = 'broken';
  await update(page);
  await expect.poll(() => requests.has('/assets/missing.css')).toBe(true);
  await page.waitForFunction(async () => !(await navigator.serviceWorker.ready).installing);
  await expect(page.getByRole('button', { name: 'Update Watermancer' })).toHaveCount(0);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-release', 'first');
  await page.getByTestId('tab-coffee-grading').tap();
  await page.getByTestId('input-coffee-name').fill('Washed pacamara');
  release = 'third';
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Update', exact: true }).tap();
  await expect(page.locator('body')).toHaveAttribute('data-release', 'third');
  await expect(page.getByTestId('input-coffee-name')).toHaveValue('Washed pacamara');
});

test('updating in one tab leaves a second tab in control of its own changes', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole('textbox', { name: 'Final batch volume in liters' }).fill('7');
  release = 'new';
  await update(page);
  await page.getByRole('button', { name: 'Update', exact: true }).tap();
  await expect(page.locator('body')).toHaveAttribute('data-release', 'new');
  await expect(other.locator('body')).toHaveAttribute('data-release', 'first');
  await expect(other.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('7');
  await other.getByRole('button', { name: 'Update', exact: true }).tap();
  await expect(other.locator('body')).toHaveAttribute('data-release', 'new');
  await expect(other.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('7');
});

test('the phone view updates by itself and keeps the open recipe', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.phone-recipe-tour.v1', 'seen');
    localStorage.setItem('watermancer.whats-new.v1', '9999-12-31');
  });
  await page.goto('/?view=phone');
  await expect(page.getByTestId('phone-studio')).toBeVisible();
  await page.getByTestId('phone-recipe-button').tap();
  await page.getByTestId('phone-library-search').fill('Daily driver');
  await page.getByTestId('phone-library-option').filter({ hasText: 'Daily driver' }).first().tap();
  await expect(page.getByTestId('phone-tds')).toHaveText('40.2');

  release = 'phone';
  await update(page);
  await expect(page.locator('body')).toHaveAttribute('data-release', 'phone');
  await expect(page.getByTestId('phone-studio')).toBeVisible();
  await expect(page.getByTestId('phone-tds')).toHaveText('40.2');
});

test('on a phone, a page from before phones could update is reloaded into the new release', async ({ page }) => {
  // Older pages never answer the worker's question.
  await page.addInitScript(() => {
    const add = ServiceWorkerContainer.prototype.addEventListener;
    ServiceWorkerContainer.prototype.addEventListener = function (type: string, ...rest: [EventListenerOrEventListenerObject, (boolean | AddEventListenerOptions)?]) {
      if (type !== 'message') add.call(this, type, ...rest);
    };
  });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  release = 'fourth';
  await update(page);
  await expect(page.locator('body')).toHaveAttribute('data-release', 'fourth');
});
