import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  TWO_WATER_RECIPE_CARD_FIXTURE,
  TWO_WATER_RECIPE_CARD_SHARE_TOKEN,
} from '../src/testFixtures/twoWaterRecipeCard.ts';
import { buildRecipeShareCardSvg, createWaterRecipeQrDataUrl, embedWaterRecipeJsonInPng } from '../src/waterRecipeImage.ts';

/** A picture of somebody else's recipe, with nothing hidden inside. */
async function pictureOf(browser: Browser, rows: string[], height = 120 + rows.length * 60): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: 700, height } });
  await page.setContent(`<body style="margin:40px;background:#fff;color:#111;font:30px/60px Arial, sans-serif">${
    rows.map(row => `<div>${row}</div>`).join('')
  }</body>`);
  const picture = await page.screenshot();
  await page.close();
  return picture;
}

async function importPicture(page: Page, buffer: Buffer, testId = ''): Promise<void> {
  const input = testId
    ? page.getByTestId(testId)
    : page.locator('input[type="file"][accept^="image/*,.WATER"]').first();
  await input.setInputFiles({ name: 'their-recipe.png', mimeType: 'image/png', buffer });
}

// Reading a picture keeps a processor busy, so these take turns: other tests measure speed.
test.describe.configure({ mode: 'default' });

const WEIGHED = ['Morning water', 'Epsom salt 2.4 g', 'Baking soda 1.7 g', 'Makes 20 L'];

test('reads a picture of any recipe, on the device, and applies it after a check', async ({ page, browser }) => {
  const requests: string[] = [];
  page.on('request', request => requests.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Mixer', exact: true })).toBeVisible();
  // The reader costs nothing until it is needed.
  expect(requests.filter(url => /\.onnx|\.wasm/.test(url))).toEqual([]);

  await importPicture(page, await pictureOf(browser, WEIGHED));
  const review = page.getByTestId('recipe-review');
  await expect(page.getByTestId('review-name')).toHaveValue('Morning water', { timeout: 45_000 });
  await expect(page.getByTestId('review-volume')).toHaveValue('20');
  await expect(review.getByLabel('Magnesium Sulfate amount')).toHaveValue('2.4');
  await expect(review.getByLabel('Sodium Bicarbonate amount')).toHaveValue('1.7');
  // Nothing was written about calcium, so nothing is filled in.
  await expect(page.getByTestId('review-ion-calcium')).toHaveValue('');
  expect(requests.filter(url => url.includes('/api/scan'))).toEqual([]);
  expect(requests.filter(url => !/^(?:blob:|data:|http:\/\/127\.0\.0\.1)/.test(url) && /onnx|wasm/.test(url))).toEqual([]);

  await page.getByTestId('review-use-alchemist').click();
  await expect(review).toHaveCount(0);
  await expect(page.getByTestId('recipe-import-button')).toBeVisible();
  // 120 mg/L of Epsom crystals is 58.6 mg/L of MgSO4.
  await expect.poll(() => page.locator('input').evaluateAll(
    inputs => inputs.map(input => Number((input as HTMLInputElement).value)).some(value => Math.abs(value - 58.6) < 0.05),
  )).toBe(true);
});

test('restores the exact recipe from the QR code in a screenshot of our own card', async ({ page, browser }) => {
  const code = await createWaterRecipeQrDataUrl(TWO_WATER_RECIPE_CARD_SHARE_TOKEN, 420);
  const picture = await pictureOf(browser, [
    'WATERMANCER · COFFEE WATER RECIPE', 'Calcium 99 mg/L', 'SHARE LINK', `<img src="${code}" width="420">`,
  ], 900);
  await page.goto('/');
  await importPicture(page, picture);
  await expect(page.getByTestId('recipe-review')).toBeVisible();
  // Exact data needs no checking, and wins over the words on the card.
  await expect(page.getByText(`Imported “${TWO_WATER_RECIPE_CARD_FIXTURE.name}” into Watermancer`)).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('recipe-review')).toHaveCount(0);
});

test('reads our own card by its words when the hidden data and QR are lost', async ({ page, browser }) => {
  const ions = [
    { id: 'calcium', name: 'Calcium', formula: 'Ca²⁺', value: 23.4, category: 'Cations' },
    { id: 'magnesium', name: 'Magnesium', formula: 'Mg²⁺', value: 7.7, category: 'Cations' },
    { id: 'sodium', name: 'Sodium', formula: 'Na⁺', value: 11.4, category: 'Cations' },
    { id: 'potassium', name: 'Potassium', formula: 'K⁺', value: 12.3, category: 'Cations' },
    { id: 'bicarbonate', name: 'Bicarbonate', formula: 'HCO₃⁻', value: 49.4, category: 'Anions' },
    { id: 'chloride', name: 'Chloride', formula: 'Cl⁻', value: 63.8, category: 'Anions' },
    { id: 'sulfate', name: 'Sulfate', formula: 'SO₄²⁻', value: 0, category: 'Anions' },
  ] as const;
  const { svg, width, height } = buildRecipeShareCardSvg({
    recipeName: 'Simple and Sweet',
    batchLabel: '1.00 L batch',
    waterSteps: [{ label: 'RO / distilled water', name: 'Add purified water', amount: '1.00 L' }],
    saltTitle: '02 · Add the minerals in order',
    saltIntro: '',
    saltSteps: [],
    finalStep: 'Check that the water is clear before brewing.',
    tdsTarget: 0,
    analysis: { ions: [...ions], tds: 168, gh: 90.1, kh: 40.5 },
  });
  // A plain screenshot of the card: no data inside the PNG and no QR code.
  const shot = await browser.newPage({ viewport: { width, height } });
  await shot.setContent(`<body style="margin:0">${svg}</body>`);
  const picture = await shot.screenshot();
  await shot.close();

  await page.goto('/');
  await importPicture(page, picture);
  await expect(page.getByTestId('recipe-review')).toBeVisible({ timeout: 45_000 });
  for (const ion of ions.filter(item => item.value > 0)) {
    await expect(page.getByTestId(`review-ion-${ion.id}`)).toHaveValue(String(ion.value), { timeout: 45_000 });
  }
});

test('asks for what is missing and never ends in a dead end', async ({ page, browser }) => {
  await page.goto('/');
  await importPicture(page, await pictureOf(browser, ['Epsom salt 2.4 g', 'Baking soda 1.7 g']));
  await expect(page.getByTestId('review-notes')).toContainText('Set the batch size', { timeout: 45_000 });
  await expect(page.getByTestId('review-use-alchemist')).toBeDisabled();
  await page.getByTestId('review-volume').fill('20');
  await expect(page.getByTestId('review-use-alchemist')).toBeEnabled();
  await page.keyboard.press('Escape');

  await importPicture(page, await pictureOf(browser, ['~']));
  await expect(page.getByTestId('review-notes')).toContainText('No amounts could be read', { timeout: 45_000 });
  await page.getByTestId('review-ion-calcium').fill('40');
  await expect(page.getByTestId('review-use-watermancer')).toBeEnabled();
});

test('pours a read recipe into the Mixer, and cancelling leaves it usable', async ({ page, browser }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  const picture = await pictureOf(browser, WEIGHED);
  await importPicture(page, picture, 'input-import-mixer-recipe');
  await page.getByTestId('review-use-mixer').click({ timeout: 45_000 });
  await expect(page.getByTestId('status-mixer-import')).toContainText('Added “Morning water” as a recipe row.');
  await importPicture(page, picture, 'input-import-mixer-recipe');
  await expect(page.getByTestId('recipe-review')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('mixer-part')).toHaveCount(1);
  await expect(page.getByTestId('button-import-mixer-recipe')).toBeEnabled();
});

test('opens a pasted recipe, and ignores other pasted text', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Mixer', exact: true })).toBeVisible();
  const paste = (text: string) => page.evaluate(value => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
  }, text);
  await paste('Meet me at 5 on 12 May');
  await page.waitForTimeout(500);
  await expect(page.getByTestId('recipe-review')).toHaveCount(0);
  await paste('Light roast\nCa 12 ppm\nMg 18 ppm\nHCO3 35 ppm');
  await expect(page.getByTestId('review-ion-magnesium')).toHaveValue('18');
  await page.getByTestId('review-use-watermancer').click();
  await expect(page.getByText('Profile · Light roast').first()).toBeVisible();
});

test('ignores unrelated text pasted on the Mixer tab', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('button-import-mixer-recipe')).toBeEnabled();
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'Meet me at 5 on 12 May');
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
  });
  await page.waitForTimeout(500);
  await expect(page.getByTestId('status-mixer-import')).toHaveCount(0);
  await expect(page.getByTestId('recipe-review')).toHaveCount(0);
});

test('a card of waters with no salts becomes the targets, saved as a profile', async ({ page }) => {
  const messages: string[] = [];
  let answer = true;
  page.on('dialog', dialog => { messages.push(dialog.message()); void (answer ? dialog.accept() : dialog.dismiss()); });
  await page.goto('/');
  const ONE_PIXEL_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  const card = Buffer.from(embedWaterRecipeJsonInPng(ONE_PIXEL_PNG, JSON.stringify({
    kind: 'coffee-water-recipe',
    version: 1,
    name: 'RO over calcite',
    salts: {},
    finishedWaterIons: { calcium: 28, bicarbonate: 86 },
    sourceWaters: {
      liters: '1',
      volumeUnit: 'liters',
      mineralWaters: [{ name: 'Calcite', ions: { calcium: '28', bicarbonate: '86' }, metadata: {}, volumeMl: '1000' }],
      additionWaters: [],
    },
  })));
  const savedNames = () => page.evaluate(() => (
    JSON.parse(localStorage.getItem('cwm.watermancerProfiles') ?? '[]') as Array<{ name: string }>
  ).map(profile => profile.name));
  await importPicture(page, card);
  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(targetPicker).toContainText('Profile · RO over calcite');
  await expect(page.getByText('Ceiling: 28.0 ppm')).toBeVisible();
  await expect(page.getByText('Ceiling: 86.0 ppm')).toBeVisible();
  // The values go in as targets, not as a water of their own.
  await expect(page.getByTestId('mineral-water-entry')).toHaveCount(0);
  await expect(page.getByTestId('recipe-review')).toHaveCount(0);
  expect(messages).toEqual([]);
  await expect.poll(savedNames).toEqual(['RO over calcite']);

  // The same card again is asked about, and a copy gets a name of its own.
  answer = false;
  await importPicture(page, card);
  await expect.poll(() => messages.length).toBe(1);
  expect(messages[0]).toBe('“RO over calcite” already has these ion values. Save anyway?');
  await expect.poll(savedNames).toEqual(['RO over calcite']);
  answer = true;
  await importPicture(page, card);
  await expect(targetPicker).toContainText('Profile · RO over calcite 2');
  await expect.poll(savedNames).toEqual(['RO over calcite', 'RO over calcite 2']);
});

test('fills in a water from a recipe card, or from text after a check', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-watermancer').click();
  await page.getByRole('button', { name: 'Add water source' }).first().click();
  const water = page.getByTestId('mineral-water-entry').first();
  const ion = (name: string) => water.getByRole('textbox', { name: `${name} in this water, mg/L` });
  await water.getByTestId('mineral-water-volume').fill('500');

  const ONE_PIXEL_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  await water.getByTestId('mineral-water-import').setInputFiles({
    name: 'calcite.WATER.png',
    mimeType: 'image/png',
    buffer: Buffer.from(embedWaterRecipeJsonInPng(ONE_PIXEL_PNG, JSON.stringify({
      kind: 'coffee-water-recipe',
      version: 1,
      name: 'Calcite + Brita',
      salts: {},
      finishedWaterIons: { sodium: 1.5, calcium: 28.02, bicarbonate: 86.41 },
      finishedWaterMetadata: { tds: 117.53999999999999 },
    }))),
  });
  await expect(water.getByTestId('mineral-water-name')).toHaveValue('Calcite + Brita');
  await expect(ion('Calcium')).toHaveValue('28.02');
  await expect(ion('Bicarbonate')).toHaveValue('86.41');
  await expect(ion('Magnesium')).toHaveValue('');
  await expect(water.getByTestId('mineral-water-volume')).toHaveValue('500');
  await water.getByText('Reported water metadata').click();
  await expect(water.locator('input[value="117.54"]')).toHaveCount(1);
  // Filling in a water never adds one, and never touches the targets.
  await expect(page.getByTestId('mineral-water-entry')).toHaveCount(1);

  await water.getByTestId('mineral-water-import').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Ca 12 ppm\nMg 18 ppm\nHCO3 35 ppm\nTDS 70'),
  });
  await page.getByTestId('review-use-water').click();
  await expect(ion('Magnesium')).toHaveValue('18');
  await expect(ion('Calcium')).toHaveValue('12');
  await expect(ion('Sodium')).toHaveValue('');
  // Text with no name keeps the water's own.
  await expect(water.getByTestId('mineral-water-name')).toHaveValue('Calcite + Brita');
  await expect(water.locator('input[value="70"]')).toHaveCount(1);
});

test('a recipe read without a name is saved as "Saved profile 1"', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Mixer', exact: true })).toBeVisible();
  await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'Ca 12 ppm\nMg 18 ppm\nHCO3 35 ppm');
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
  });
  await expect(page.getByTestId('review-name')).toHaveValue('');
  await page.getByTestId('review-use-watermancer').click();
  await expect(page.getByRole('button', { name: 'Select mineral recipe' })).toContainText('Profile · Saved profile 1');
  await expect(page.getByText('Ceiling: 18.0 ppm')).toBeVisible();
});
