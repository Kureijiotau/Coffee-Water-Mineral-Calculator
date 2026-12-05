import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { embedWaterRecipeJsonInPng } from '../src/waterRecipeImage.ts';

const legacyRecipeFixture = 'src/fixtures/legacy-water/coffee-water-recipe-v1.json';
const legacyRecipeName = 'Magnesia (MgCl₂ MgSO₄ NaCl)';
const ONE_PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

async function openMixer(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeVisible();
}

async function importJson(
  page: Page,
  payload: string | Buffer,
  name: string,
): Promise<void> {
  await page.getByTestId('input-import-mixer-recipe').setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: typeof payload === 'string' ? Buffer.from(payload) : payload,
  });
}

async function importPackagedPng(page: Page, payload: string | Buffer, name: string): Promise<void> {
  const text = typeof payload === 'string' ? payload : payload.toString('utf8');
  const packaged = embedWaterRecipeJsonInPng(
    ONE_PIXEL_PNG,
    text,
  );
  await page.getByTestId('input-import-mixer-recipe').setInputFiles({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(packaged),
  });
}

/** The imported recipe's row, poured as the whole litre so the readings equal the recipe's. */
async function pourWholeJug(page: Page): Promise<void> {
  const row = page.getByTestId('mixer-part').filter({ hasText: legacyRecipeName });
  await expect(row).toHaveAttribute('data-part-kind', 'recipe');
  const amount = row.getByTestId('mixer-part-amount');
  await amount.fill('1');
  await amount.press('Tab');
}

async function expectReadings(page: Page, readings: Record<string, string>): Promise<void> {
  const show = page.getByRole('button', { name: 'Show full ion breakdown' });
  if (await show.isVisible()) await show.click();
  const breakdown = page.getByTestId('mixer-breakdown');
  for (const [ion, value] of Object.entries(readings)) {
    await expect(breakdown.getByTestId(`mixer-breakdown-${ion}`)).toContainText(value);
  }
}

const legacyReadings = {
  calcium: '0.43',
  magnesium: '5.92',
  sodium: '5.18',
  bicarbonate: '11.4',
  sulfate: '4.02',
};

test('imports legacy recipe readings and keeps the recovered recipe after reload', async ({ page }) => {
  const fixture = await readFile(legacyRecipeFixture);
  await openMixer(page);

  await importJson(page, fixture, 'legacy-magnesia.WATER');

  await expect(page.getByTestId('status-mixer-import')).toContainText(
    `Added “${legacyRecipeName}” as a recipe row.`,
  );
  await pourWholeJug(page);
  await expectReadings(page, legacyReadings);

  await page.reload();
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeVisible();

  // The mix is remembered, and the recipe stays in the Recipe list.
  await expectReadings(page, { calcium: '0.43', bicarbonate: '11.4' });
  await page.getByTestId('mixer-part-remove').click();
  await page.getByTestId('mixer-add-recipe').click();
  await page.getByTestId('mixer-picker-recipe')
    .getByRole('group', { name: 'Imported recipes' })
    .getByRole('button', { name: `Add ${legacyRecipeName}`, exact: true })
    .click();
  await pourWholeJug(page);
  await expectReadings(page, { calcium: '0.43', bicarbonate: '11.4' });
});

test('imports packaged legacy recipe-card PNG readings into Mixer', async ({ page }) => {
  const fixture = await readFile(legacyRecipeFixture);
  await openMixer(page);

  await importPackagedPng(page, fixture, 'legacy-magnesia.WATER.png');

  await expect(page.getByTestId('status-mixer-import')).toContainText(
    `Added “${legacyRecipeName}” as a recipe row.`,
  );
  await pourWholeJug(page);
  await expectReadings(page, legacyReadings);
});

test('keeps the invalid PNG feedback visible when recipe metadata is missing', async ({ page }) => {
  await openMixer(page);

  await page.getByTestId('input-import-mixer-recipe').setInputFiles({
    name: 'plain.WATER.png',
    mimeType: 'image/png',
    buffer: ONE_PIXEL_PNG,
  });

  await expect(page.getByTestId('status-mixer-import')).toHaveText(
    'That PNG does not contain embedded recipe readings for the Mixer.',
  );
  await expect(page.getByTestId('mixer-part')).toHaveCount(0);
});

test('rejects unsupported versions and does not migrate a same-name custom recipe', async ({ page }) => {
  await openMixer(page);

  await importJson(page, JSON.stringify({
    kind: 'coffee-water-recipe',
    version: 99,
    name: legacyRecipeName,
    salts: {
      mgso4: { target: '4.883476553307854', formIdx: 1 },
      mgcl2: { target: '11.2390986763469', formIdx: 1 },
      nacl: { target: '13', formIdx: 0 },
    },
  }), 'unsupported-recipe.json');

  await expect(page.getByTestId('status-mixer-import')).toHaveText(
    'That file is not a supported coffee-water recipe or session.',
  );
  await expect(page.getByTestId('mixer-part')).toHaveCount(0);

  await importJson(page, JSON.stringify({
    kind: 'coffee-water-recipe',
    version: 1,
    name: legacyRecipeName,
    salts: {
      mgso4: { target: '5', formIdx: 1 },
      mgcl2: { target: '11.2390986763469', formIdx: 1 },
      nacl: { target: '13', formIdx: 0 },
    },
  }), 'same-name-custom-recipe.json');

  await expect(page.getByTestId('status-mixer-import')).toContainText(
    `Added “${legacyRecipeName}” as a recipe row.`,
  );
  await pourWholeJug(page);
  await expectReadings(page, { calcium: '0', bicarbonate: '0' });
  await page.getByTestId('mixer-add-recipe').click();
  await expect(page.getByTestId('mixer-picker-recipe')
    .getByRole('group', { name: 'Imported recipes' })
    .getByText('Legacy recipe · zero-mineral RO estimate')).toHaveCount(1);
});
