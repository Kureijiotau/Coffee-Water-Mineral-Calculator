import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// The real tool pages, answered the way the API answers them (artifacts/api-server/src/routes/lab.ts).
const toolPage = (file: string) => readFileSync(new URL(`../../api-server/src/data/lab/${file}.html`, import.meta.url), 'utf8');
const PAGES: Record<string, string> = {
  'sey-dial': toolPage('sey-sweetness-dial'),
  'calcite-card': toolPage('calcite-out-card'),
  'taste-dials': toolPage('four-taste-dials'),
  'khgh-dial': toolPage('kh-gh-dial'),
  'ion-shapes': toolPage('ion-shapes'),
  'coconut-drops': toolPage('coconut-water-drops'),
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
  await expect(tabs.getByRole('button')).toHaveCount(6);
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

async function openDial(page: Page) {
  await serveLab(page);
  await page.goto('/lab');
  await unlock(page, PASSWORD);
  await page.getByRole('group', { name: 'Lab tools' }).getByRole('button', { name: 'KH / GH dial' }).click();
  const dial = page.frameLocator('iframe[title="KH / GH dial"]');
  await expect(dial.getByRole('heading', { name: 'KH / GH dial' })).toBeVisible();
  await dial.getByLabel('Calcite water pen reading in ppm').fill('30');
  await dial.getByLabel('Membrane water pen reading in ppm').fill('8');
  return dial;
}

test('the KH / GH dial reads the calcite water from the pen readings and shares them with Calcite out', async ({ page }) => {
  const dial = await openDial(page);
  // Membrane 8 ppm plus 22 ppm of calcium bicarbonate: (8 × 0.58 + 22 × 1.10) mg/L bicarbonate × 0.82.
  await expect(dial.locator('#watersNote')).toContainText('KH 23.6');

  // Full calcite water is the top of the KH slider.
  await dial.getByRole('slider', { name: 'KH' }).fill('23.7');
  await expect(dial.locator('#khAmt')).toContainText('Calcite water 1000 mL');
  await expect(dial.locator('#khV')).toHaveText('23.6');

  // The Calcite out card follows readings changed here.
  await dial.getByLabel('Membrane water pen reading in ppm').fill('10');
  await page.getByRole('group', { name: 'Lab tools' }).getByRole('button', { name: 'Calcite out card' }).click();
  await expect(page.frameLocator('iframe[title="Calcite out card"]').locator('#rb')).toHaveValue('10');
});

test('a Watermancer limit stops the KH slider, and the recipe keeps the salts', async ({ page }) => {
  const dial = await openDial(page);
  await dial.getByRole('button', { name: /Baking soda/ }).click();
  // Sodium stops at 3.4 mg/L: the membrane water's 1.6 leaves room for KH 7.7 in all.
  await dial.getByRole('slider', { name: 'KH' }).fill('40');
  await expect(dial.locator('#khV')).toHaveText('7.7');
  await expect(dial.locator('#khWall')).toContainText('Sodium 3.4');
  await expect(dial.locator('#flags')).toContainText('Watermancer limit: Sodium');

  // Clearing the limit lets it go on.
  await dial.locator('summary', { hasText: 'LIMITS AND ZONES' }).click();
  await dial.getByLabel('Watermancer limit for Sodium').fill('');
  await dial.getByRole('slider', { name: 'KH' }).fill('20');
  await expect(dial.locator('#khV')).toHaveText('20.0');

  const recipe = await dial.locator('body').evaluate(() => (window as unknown as { khghRecipe: () => {
    salts: Record<string, { target: string }>;
    sourceWaters: { mineralWaters: { volumeMl: string }[]; waterCoversSalts?: boolean };
  } }).khghRecipe());
  expect(Object.keys(recipe.salts).sort()).toEqual(['mgcl2', 'nahco3']);
  expect(recipe.sourceWaters.mineralWaters.map(water => water.volumeMl)).toEqual(['1000']);
  // The salts go on top of the waters, not cut back for them.
  expect(recipe.sourceWaters.waterCoversSalts).toBe(false);

  // The card is drawn like the app's recipe card: steps, then the water profile with GH : KH.
  const card = await dial.locator('body').evaluate(() => (window as unknown as { khghCardSvg: () => string }).khghCardSvg());
  expect(card).toContain('02 · ADD THE MINERALS IN ORDER');
  expect(card).toContain('MINERAL ANALYSIS');
  expect(card).toContain('GH : KH');
  expect(card).toContain('1. Baking soda');
});

test('the GH slider moves the salts together and keeps their shares', async ({ page }) => {
  const dial = await openDial(page);
  // Both salts add chloride, so the chloride + sulfate limit (20) would stop them first.
  await dial.locator('summary', { hasText: 'LIMITS AND ZONES' }).click();
  await dial.getByLabel('Watermancer limit for Chloride + sulfate').fill('');
  await dial.getByRole('button', { name: '+ CaCl2' }).click();
  await dial.getByRole('slider', { name: 'Calcium chloride in mg per liter' }).fill('10');
  await dial.getByRole('slider', { name: 'Magnesium chloride in mg per liter' }).fill('20');
  await dial.getByRole('slider', { name: 'GH' }).fill('60');
  await expect(dial.locator('#ghV')).toHaveText('60.0');
  const mg = Number((await dial.locator('#sv-mgcl2').innerText()).replace(/[^\d.]/g, ''));
  const ca = Number((await dial.locator('#sv-cacl2').innerText()).replace(/[^\d.]/g, ''));
  expect(mg / ca).toBeCloseTo(2, 1);
  await expect(dial.locator('#oGh')).toHaveText('60.0');

  // With the limit back, pushing GH higher stops at chloride + sulfate 20.
  await dial.getByRole('button', { name: 'Reset limits and zones' }).click();
  await dial.getByRole('slider', { name: 'GH' }).fill('40');
  await dial.getByRole('slider', { name: 'GH' }).fill('80');
  await expect(dial.locator('#ghWall')).toContainText('Chloride + sulfate 20');
});

test('the ion shapes tab moves ions and shapes the cup profile', async ({ page }) => {
  await serveLab(page);
  await page.goto('/lab');
  await unlock(page, PASSWORD);
  await page.getByRole('group', { name: 'Lab tools' }).getByRole('button', { name: 'Ion shapes' }).click();
  const tool = page.frameLocator('iframe[title="Ion shapes"]');
  await expect(tool.getByRole('heading', { name: 'Ion shapes' })).toBeVisible();
  // V87 to start: 1.7 + 4.5 + 3.0 + 1.2 + 12.4 + 11.4 + 4.7 mg/L.
  await expect(tool.locator('#tds')).toHaveText('38.9');
  await expect(tool.locator('#gh')).toHaveText('22.8');

  await tool.getByLabel('Magnesium mg per litre').fill('6');
  await expect(tool.locator('#tds')).toHaveText('40.4');
  await expect(tool.locator('#gh')).toHaveText('29.0');

  // Dragging a profile bar moves the ions behind it.
  const before = await tool.getByLabel('Sodium mg per litre').inputValue();
  await tool.getByRole('slider', { name: 'Sweetness' }).fill('90');
  await expect(tool.getByLabel('Sodium mg per litre')).not.toHaveValue(before);

  await tool.getByRole('button', { name: 'Test 16' }).click();
  await expect(tool.locator('#kh')).toHaveText('16.4');
  await expect(tool.getByRole('button', { name: 'Medium', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

/** The recipe a saved card carries, from its PNG's Watermancer-Recipe text chunk. */
function recipeInCard(png: Buffer) {
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), data = png.subarray(at + 8, at + 8 + length);
    if (type === 'iTXt' && data.toString('latin1', 0, 18) === 'Watermancer-Recipe') {
      let text = 19 + 2; // keyword, its 0, then the compression flag and method
      text = data.indexOf(0, text) + 1; // language tag
      text = data.indexOf(0, text) + 1; // translated keyword
      return JSON.parse(data.subarray(text).toString('utf8'));
    }
    at += 12 + length;
  }
  return null;
}

test('the ion shapes recipe card matches the salts and saves a card that imports', async ({ page }) => {
  await serveLab(page);
  await page.goto('/lab');
  await unlock(page, PASSWORD);
  await page.getByRole('group', { name: 'Lab tools' }).getByRole('button', { name: 'Ion shapes' }).click();
  const tool = page.frameLocator('iframe[title="Ion shapes"]');
  await tool.getByRole('button', { name: 'V87' }).click();
  const download = page.waitForEvent('download');
  await tool.getByRole('button', { name: 'Recipe card' }).click();
  const card = await download;
  expect(card.suggestedFilename()).toBe('v87.WATER.png');
  // V87 asks for more bicarbonate than its sodium and potassium can carry, and the page says so.
  await expect(tool.locator('#cardnote')).toContainText('Saved V87 · 5 salts');
  await expect(tool.locator('#cardnote')).toContainText('bicarbonate 12.4 → 10.6');

  const recipe = recipeInCard(readFileSync(await card.path()));
  expect(recipe.name).toBe('V87');
  expect(Object.keys(recipe.salts).sort()).toEqual(['cacl2', 'khco3', 'mgcl2', 'mgso4', 'nahco3']);
  expect(recipe.salts.mgso4.formIdx).toBe(1);
  expect(Number(recipe.finishedWaterIons.bicarbonate)).toBeCloseTo(10.61, 1);

  // Moving a slider clears the last card's note.
  await tool.getByLabel('Sodium mg per litre').fill('5');
  await expect(tool.locator('#cardnote')).toHaveText('');
});

test('the coconut water tool uses the calibrated dropper and works out each drop', async ({ page }) => {
  // A straight dropper measured at 25 drops per gram of water; the round one is not measured.
  await page.addInitScript(() => localStorage.setItem('coffee-water-diy-concentrate-inputs', JSON.stringify({
    lotusCalibrationInputs: { straight: { dropsInput: '25', weightInput: '1', style: 'straight' } },
  })));
  await serveLab(page);
  await page.goto('/lab');
  await unlock(page, PASSWORD);
  await page.getByRole('group', { name: 'Lab tools' }).getByRole('button', { name: 'Coconut water drops' }).click();
  const tool = page.frameLocator('iframe[title="Coconut water drops"]');
  await expect(tool.getByRole('heading', { name: 'Coconut water drops' })).toBeVisible();
  await expect(tool.locator('#info-straight')).toHaveText('25 drops/mL · calibrated');
  await expect(tool.locator('#info-round')).toHaveText('11.2 drops/mL · not calibrated');
  await tool.getByLabel('Coconut water in mL').fill('250');
  await tool.getByLabel('DI water in mL').fill('750');
  await expect(tool.locator('#ratio')).toHaveText('1 : 3');
  await expect(tool.locator('#shareV')).toHaveText('25%');

  // It opens on USDA's packaged coconut water: 165 mg potassium per 100 g, a quarter of the mix.
  await expect(tool.getByRole('button', { name: /Packaged/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(tool.locator('#m-potassium')).toHaveText('412.5');
  await expect(tool.locator('#d-chloride')).toHaveCount(0);
  await tool.getByRole('button', { name: /Fresh coconut/ }).click();
  await expect(tool.getByLabel('Sodium on the label in mg')).toHaveValue('105');
  await expect(tool.locator('#m-potassium')).toHaveText('625.0');

  // Typing a figure makes it your carton, keeping the rest.
  // 200 mg potassium per 100 mL of coconut water is 2000 mg/L; a quarter of the mix is 500 mg/L.
  await tool.getByLabel('Potassium on the label in mg').fill('200');
  await tool.getByLabel('Sodium on the label in mg').fill('50');
  await expect(tool.getByRole('button', { name: /My carton/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(tool.locator('#m-potassium')).toHaveText('500.0');
  await expect(tool.locator('#d-potassium')).toHaveText('0.020');
  await expect(tool.locator('#d-sodium')).toHaveText('0.0050');
  await expect(tool.locator('#d-magnesium')).toHaveText('0.0025');

  // Round drops are bigger: 500 mg/L ÷ 1000 ÷ 11.2 drops/mL.
  await tool.getByRole('button', { name: /Round/ }).click();
  await expect(tool.locator('#d-potassium')).toHaveText('0.045');

  // The slider keeps the total and moves the split.
  await tool.getByLabel('Coconut water share in percent').fill('50');
  await expect(tool.getByLabel('Coconut water in mL')).toHaveValue('500');
  await expect(tool.getByLabel('DI water in mL')).toHaveValue('500');
  await expect(tool.locator('#m-potassium')).toHaveText('1000.0');
});
