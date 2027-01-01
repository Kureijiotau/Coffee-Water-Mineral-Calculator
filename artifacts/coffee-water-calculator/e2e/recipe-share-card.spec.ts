import { readFile } from 'node:fs/promises';
import { expect, test, type Download, type Page } from '@playwright/test';
import { SALTS } from '../src/waterData';
import { encodeWaterRecipeSharePayload, type WaterRecipeSharePayload } from '../src/waterRecipeShare';
import { extractWaterRecipeJsonFromPng } from '../src/waterRecipeImage';

const targetInputs = [
  'Magnesium Sulfate target ppm',
  'Magnesium Chloride target ppm',
  'Magnesium Citrate target ppm',
  'Calcium Chloride target ppm',
  'Calcium Citrate target ppm',
  'Sodium Bicarbonate target ppm',
  'Sodium Chloride target ppm',
  'Potassium Bicarbonate target ppm',
  'Potassium Chloride target ppm',
] as const;

const expectedSaltLabels = [
  'Magnesium Sulfate',
  'Magnesium Chloride',
  'Magnesium Citrate',
  'Calcium Chloride',
  'Calcium Citrate',
  'Sodium Bicarbonate',
  'Sodium Chloride',
  'Potassium Bicarbonate',
  'Potassium Chloride',
] as const;

function readPngDimensions(bytes: Buffer): { width: number; height: number } {
  expect(bytes.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  );
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
}

async function captureDownload(download: Download): Promise<Buffer> {
  expect(download.suggestedFilename()).toBe('mineral-recipe.WATER.png');
  const failure = await download.failure();
  expect(failure).toBeNull();
  const path = await download.path();
  expect(path).not.toBeNull();
  const bytes = await readFile(path!);
  expect(bytes.byteLength).toBeGreaterThan(100_000);
  return bytes;
}

async function openRecipeSteps(page: Page): Promise<void> {
  await page.getByRole('button', {
    name: /open recipe steps|see how to make this recipe and save it as an image/i,
  }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function configureLongMineralRecipe(page: Page): Promise<void> {
  await page.getByTestId('show-all-salts').click();
  for (const [index, name] of targetInputs.entries()) {
    await page.getByRole('textbox', { name }).fill(String(index + 4));
  }
  await openRecipeSteps(page);

  const dialog = page.getByRole('dialog');
  for (const salt of expectedSaltLabels) {
    await expect(dialog.getByText(salt, { exact: false }).first()).toBeVisible();
  }
}

async function downloadShareCard(page: Page): Promise<Buffer> {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save Recipe Image' }).click();
  return captureDownload(await downloadPromise);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('downloads a complete deterministic PNG for a long mineral recipe', async ({ page }) => {
  await configureLongMineralRecipe(page);
  await page.evaluate(() => {
    const originalCreateObjectURL = URL.createObjectURL.bind(URL);
    const captureWindow = window as typeof window & { __recipeShareCardSvg?: string };
    URL.createObjectURL = (blob: Blob | MediaSource) => {
      if (blob instanceof Blob && blob.type.startsWith('image/svg+xml')) {
        void blob.text().then(svg => {
          captureWindow.__recipeShareCardSvg = svg;
        });
      }
      return originalCreateObjectURL(blob);
    };
  });

  const first = await downloadShareCard(page);
  const second = await downloadShareCard(page);
  const firstDimensions = readPngDimensions(first);
  const secondDimensions = readPngDimensions(second);

  expect(firstDimensions).toEqual({ width: 3600, height: 4371 });
  expect(secondDimensions).toEqual(firstDimensions);
  await expect(page.getByRole('button', { name: 'Save Recipe Image' })).toBeEnabled();

  await expect.poll(() => page.evaluate(() => (
    window as typeof window & { __recipeShareCardSvg?: string }
  ).__recipeShareCardSvg ?? '')).not.toBe('');
  const svg = await page.evaluate(() => (
    window as typeof window & { __recipeShareCardSvg?: string }
  ).__recipeShareCardSvg ?? '');
  expect(svg).toContain('FINAL · VERIFY AND BREW');
  for (const salt of expectedSaltLabels) {
    expect(svg).toContain(salt);
  }
  expect(svg).not.toContain('Save Recipe Image');
  expect(svg).not.toContain('Close recipe steps');
});

test('a saved card still carries its exact recipe for import', async ({ page }) => {
  await configureLongMineralRecipe(page);
  const card = await downloadShareCard(page);
  // Import reads this data first, so the card's look never changes what comes back.
  const saved = JSON.parse(extractWaterRecipeJsonFromPng(card) ?? '{}') as { kind?: string; salts?: Record<string, unknown> };
  expect(saved.kind).toBe('coffee-water-recipe');
  expect(Object.keys(saved.salts ?? {})).toHaveLength(targetInputs.length);
});

test('restores the save action and reports a conversion failure', async ({ page }) => {
  await openRecipeSteps(page);
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = function toBlob(callback: BlobCallback) {
      callback(null);
    };
  });

  const saveButton = page.getByRole('button', { name: 'Save Recipe Image' });
  await saveButton.click();

  await expect(page.getByRole('status')).toContainText(
    'Couldn’t create the share-card image in this browser.',
  );
  await expect(saveButton).toBeEnabled();
  await expect(saveButton).toHaveText('Save Recipe Image');
});

test('restores both waters and recipe readings from a shared WATER payload', async ({ page }) => {
  const sharedPayload: WaterRecipeSharePayload = {
    kind: 'coffee-water-recipe-share',
    version: 1,
    name: 'mixer-blend',
    liters: '1',
    volumeUnit: 'liters',
    rows: SALTS.map(salt => ({
      target: salt.id === 'mgso4' ? '85' : salt.id === 'mgcl2' ? '125' : '',
      formIdx: salt.id === 'mgso4' ? 0 : salt.id === 'mgcl2' ? 1 : salt.defaultFormIdx ?? 0,
    })),
    mineralWaters: [
      {
        id: 'source-a',
        name: 'North spring',
        ions: {
          calcium: '18', magnesium: '4', sodium: '7', potassium: '1',
          chloride: '12', sulfate: '8', bicarbonate: '28', citrates: '2',
        },
        metadata: {},
        volumeMl: '640',
      },
      {
        id: 'source-b',
        name: 'South spring',
        ions: {
          calcium: '42', magnesium: '9', sodium: '21', potassium: '3',
          chloride: '31', sulfate: '17', bicarbonate: '64', citrates: '5',
        },
        metadata: {},
        volumeMl: '360',
      },
    ],
    additionWaters: [],
    finishedIons: {
      calcium: 26.64, magnesium: 6.5, sodium: 12.04, potassium: 1.72,
      chloride: 18.84, sulfate: 11.24, bicarbonate: 40.96, citrates: 3.08,
    },
  };

  await page.getByRole('button', { name: 'Watermancer' }).click();

  const importInput = page.locator('input[type="file"][accept*=".WATER"]');
  await importInput.setInputFiles({
    name: 'mixer-blend.WATER',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeWaterRecipeSharePayload(sharedPayload)),
  });

  const waterNames = page.locator('input[placeholder="Water name (e.g. Solán de Cabras)"]');
  await expect(waterNames).toHaveCount(2);
  await expect(waterNames.nth(0)).toHaveValue('North spring');
  await expect(waterNames.nth(1)).toHaveValue('South spring');
  await expect(waterNames.nth(0).locator('xpath=..').locator('input').nth(1)).toHaveValue('640');
  await expect(waterNames.nth(1).locator('xpath=..').locator('input').nth(1)).toHaveValue('360');

  await expect(page.getByLabel('Magnesium Sulfate hydration form')).toHaveValue('0');
  await expect(page.getByLabel('Magnesium Chloride hydration form')).toHaveValue('1');
  await expect(page.getByText('Magnesium Sulfate', { exact: true })).toBeVisible();
  await expect(page.getByText('Magnesium Chloride', { exact: true })).toBeVisible();
  await page.getByRole('group', { name: 'Ion readings display' })
    .getByRole('button', { name: 'Classic', exact: true }).click();
  await expect(page.locator('[data-watermancer-ion-row="calcium"]')).toContainText('26.6');

  await page.reload();
});
