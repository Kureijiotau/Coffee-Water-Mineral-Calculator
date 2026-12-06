import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const SPRING = 'Empirical Water — Spring profile';

const magnesiumBottle = {
  id: 'bottle-e2e-magnesium',
  name: 'Magnesium bottle',
  origin: 'diy-single',
  saltIds: ['mgso4'],
  ionMgPerG: { magnesium: 10, sulfate: 39.5 },
  gramsPerDrop: 0.05,
  dropsMeasured: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

async function openMixer(page: Page, { withBottle = false } = {}): Promise<void> {
  await page.addInitScript(bottle => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    sessionStorage.setItem('e2e-seeded', 'yes');
    for (const tour of ['concentrates', 'brewer', 'alchemist', 'watermancer', 'mixer']) {
      localStorage.setItem(`watermancer.${tour}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${tour}-tour.update`, '1');
    }
    if (bottle) {
      localStorage.setItem('coffee-water-diy-concentrate-inputs', JSON.stringify({
        bottleShelf: { records: [bottle], deletions: [] },
      }));
    }
  }, withBottle ? magnesiumBottle : null);
  await page.goto('/');
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeVisible();
}

async function pick(page: Page, kind: 'water' | 'recipe' | 'bottle' | 'target', search: string): Promise<void> {
  await page.getByTestId(`mixer-add-${kind}`).click();
  const picker = page.getByTestId(`mixer-picker-${kind}`);
  await picker.getByTestId(`mixer-picker-search-${kind}`).fill(search);
  await picker.getByTestId(`mixer-option-${kind}`).first().click();
}

function rowNamed(page: Page, name: string) {
  return page.getByTestId('mixer-part').filter({ has: page.getByTestId('mixer-part-name').getByText(name, { exact: true }) });
}

async function setAmount(page: Page, name: string, value: string): Promise<void> {
  const amount = rowNamed(page, name).getByTestId('mixer-part-amount');
  await amount.fill(value);
  await amount.press('Tab');
}

async function showBreakdown(page: Page) {
  await page.getByRole('button', { name: 'Show full ion breakdown' }).click();
  return page.getByTestId('mixer-breakdown');
}

test('pours waters by amount and tops the rest up with 0 TDS water', async ({ page }) => {
  await openMixer(page);
  await expect(page.getByTestId('mixer-amount-summary')).toContainText('1');

  await pick(page, 'water', 'Spring profile');
  const row = rowNamed(page, SPRING);
  await expect(row).toHaveCount(1);
  await expect(row.getByTestId('mixer-part-amount')).toHaveValue('0');

  await row.getByTestId('mixer-part-increase').click();
  await expect(row.getByTestId('mixer-part-amount')).toHaveValue('0.01');
  await setAmount(page, SPRING, '0.5');
  await expect(page.getByTestId('mixer-topup-amount')).toHaveText('0.5 L');

  const breakdown = await showBreakdown(page);
  // Half Spring water, half 0 TDS water.
  await expect(breakdown.getByTestId('mixer-breakdown-calcium')).toContainText('8.75');
  await expect(breakdown.getByTestId('mixer-breakdown-sulfate')).toContainText('10.36');
});

test('points to the existing row when the same water is picked again', async ({ page }) => {
  await openMixer(page);
  await pick(page, 'water', 'Spring profile');
  await pick(page, 'water', 'Spring profile');
  await expect(page.getByTestId('mixer-part')).toHaveCount(1);
  await expect(rowNamed(page, SPRING)).toHaveAttribute('data-highlighted', 'true');
  await expect(page.getByTestId('status-mixer-import')).toContainText('already in the mix');
});

test('flags pours over the finished amount without scaling anything', async ({ page }) => {
  await openMixer(page);
  await pick(page, 'water', 'Spring profile');
  await setAmount(page, SPRING, '1.2');
  await expect(page.getByTestId('mixer-over')).toHaveText('0.2 L over');
  await expect(rowNamed(page, SPRING).getByTestId('mixer-part-amount')).toHaveValue('1.2');
  await page.getByTestId('mixer-blend-name').fill('Too much');
  await expect(page.getByTestId('mixer-save')).toBeDisabled();
});

test('adds a water from typed readings', async ({ page }) => {
  await openMixer(page);
  await page.getByTestId('mixer-add-water').click();
  await page.getByTestId('mixer-enter-readings').click();
  await page.getByTestId('mixer-manual-name').fill('Tap at home');
  await page.getByTestId('mixer-manual-ion-calcium').fill('20');
  await page.getByTestId('mixer-manual-add').click();
  await expect(rowNamed(page, 'Tap at home')).toHaveCount(1);
});

test('doses a bottle from My bottles in drops or grams', async ({ page }) => {
  await openMixer(page, { withBottle: true });
  await pick(page, 'bottle', 'Magnesium');
  const row = rowNamed(page, 'Magnesium bottle');
  await setAmount(page, 'Magnesium bottle', '7');
  await expect(row.getByTestId('mixer-part-unit')).toHaveText('drops');
  // Saved before bottles kept their dropper tip.
  await expect(row.getByTestId('mixer-part-calibration')).toHaveText('Weighed drops · dropper tip not recorded');

  await row.getByTestId('mixer-part-unit').click();
  await expect(row.getByTestId('mixer-part-unit')).toHaveText('g');
  await expect(row.getByTestId('mixer-part-amount')).toHaveValue('0.35');
  await row.getByTestId('mixer-part-increase').click();
  await expect(row.getByTestId('mixer-part-amount')).toHaveValue('0.4');

  // 0.4 g of a 10 mg/g bottle in 1 L.
  const breakdown = await showBreakdown(page);
  await expect(breakdown.getByTestId('mixer-breakdown-magnesium')).toContainText('4');
});

test('links to Concentrates while My bottles is empty', async ({ page }) => {
  await openMixer(page);
  await expect(page.getByTestId('mixer-shelf-empty')).toBeVisible();
  await page.getByTestId('mixer-open-concentrates').click();
  await expect(page.getByTestId('workspace-water-mixer')).toBeHidden();
});

test('shows how close the mix is to a target and what is still needed', async ({ page }) => {
  await openMixer(page);
  await pick(page, 'water', 'Spring profile');
  await setAmount(page, SPRING, '0.5');
  await pick(page, 'target', 'Kimoi');
  await expect(page.getByTestId('mixer-target-name')).toContainText('Kimoi');
  await expect(page.getByTestId('mixer-target-closeness')).toContainText('% close');
  const breakdown = await showBreakdown(page);
  await expect(breakdown).toContainText('Aiming for');
  await expect(breakdown.getByTestId('mixer-needed-magnesium')).not.toHaveText('—');

  await page.getByTestId('mixer-target-clear').click();
  await expect(page.getByTestId('mixer-target-closeness')).toHaveCount(0);
});

test('remembers the mix, resets with undo, and saves a blend that pours as a recipe', async ({ page }) => {
  await openMixer(page);
  await pick(page, 'water', 'Spring profile');
  await setAmount(page, SPRING, '0.25');

  await page.reload();
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await expect(rowNamed(page, SPRING).getByTestId('mixer-part-amount')).toHaveValue('0.25');

  await page.getByTestId('mixer-reset').click();
  await expect(page.getByTestId('mixer-part')).toHaveCount(0);
  await page.getByTestId('mixer-undo').click();
  await expect(rowNamed(page, SPRING)).toHaveCount(1);

  await page.getByTestId('mixer-blend-name').fill('Quarter Spring');
  await page.getByTestId('mixer-save').click();
  await expect(page.getByTestId('status-mixer-import')).toContainText('Saved “Quarter Spring”');
  await expect(page.getByTestId('mixer-saved-blend')).toContainText('Quarter Spring');

  await page.getByTestId('mixer-add-recipe').click();
  const blends = page.getByTestId('mixer-picker-recipe').getByRole('group', { name: 'Saved Mixer blends' });
  await blends.getByRole('button', { name: 'Add Quarter Spring' }).click();
  await expect(rowNamed(page, 'Quarter Spring')).toHaveAttribute('data-part-kind', 'recipe');
});

test('saves the recipe card and opens every row from it again', async ({ page }, testInfo) => {
  await openMixer(page, { withBottle: true });
  await pick(page, 'water', 'Spring profile');
  await setAmount(page, SPRING, '0.5');
  await pick(page, 'bottle', 'Magnesium');
  await setAmount(page, 'Magnesium bottle', '4');
  await page.getByTestId('mixer-blend-name').fill('Card blend');

  await page.getByTestId('mixer-open-card').click();
  const steps = page.getByTestId('mixer-card-steps');
  await expect(steps).toContainText(SPRING);
  // The 0 TDS top-up is poured first with the other waters: 1 L − 0.5 L − 0.2 g of bottle, shown to 0.01 L.
  await expect(steps.getByTestId('mixer-card-purified-water')).toContainText('RO / distilled water');
  await expect(steps.getByTestId('mixer-card-purified-water')).toContainText('0.5 L');
  await expect(steps.getByTestId('mixer-card-bottle')).toContainText('weighed drops');
  const cardSvg = decodeURIComponent((await page.getByAltText(/Mixer recipe card preview/).getAttribute('src'))!);
  // Water labels print in capitals on every recipe card.
  expect(cardSvg.indexOf('RO / DISTILLED WATER')).toBeGreaterThan(-1);
  expect(cardSvg.indexOf('RO / DISTILLED WATER')).toBeLessThan(cardSvg.indexOf(SPRING));
  expect(cardSvg).toContain('Add purified water');
  expect(cardSvg).not.toContain('Top up with');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('button-save-mixer-recipe-image').click(),
  ]);
  const path = testInfo.outputPath('mixer-card.png');
  await download.saveAs(path);
  await page.keyboard.press('Escape');

  await page.getByTestId('mixer-reset').click();
  await expect(page.getByTestId('mixer-part')).toHaveCount(0);
  await page.getByTestId('input-import-mixer-recipe').setInputFiles({
    name: 'mixer-card.png',
    mimeType: 'image/png',
    buffer: await readFile(path),
  });
  await expect(page.getByTestId('status-mixer-import')).toContainText('with all 2 parts');
  await expect(rowNamed(page, SPRING).getByTestId('mixer-part-amount')).toHaveValue('0.5');
  await expect(rowNamed(page, 'Magnesium bottle').getByTestId('mixer-part-amount')).toHaveValue('4');
});
