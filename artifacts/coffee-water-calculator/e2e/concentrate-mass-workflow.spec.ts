import { expect, test } from '@playwright/test';
import { pickConcentrateRecipe } from './helpers/recipePicker';
import { calibrateTip, chooseTip, dropperChipRate, openDropperWindow, closeDropperWindow } from './helpers/dropper';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
  });
});

async function disableFirstVisitConcentrateTour(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
  });
}

async function openDiyRecipe(page: import('@playwright/test').Page, recipe: {
  id: string;
  name: string;
  salts: Record<string, { target: string; formIdx: number }>;
}) {
  await disableFirstVisitConcentrateTour(page);
  await page.addInitScript(value => localStorage.setItem('cwc-saved-recipes', JSON.stringify([value])), recipe);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await pickConcentrateRecipe(page, `Recipe · ${recipe.name}`);
}

/** The hard strength limit the Strength card reports, as water parts per concentrate part. */
async function hardLimit(page: import('@playwright/test').Page): Promise<number> {
  const text = await page.getByTestId('diy-recipe-dilution-limit').innerText();
  return Number(text.match(/Hard limit 1:(\d+)/)?.[1]);
}

async function chooseRecipeLayout(page: import('@playwright/test').Page, layout: 'all-in-one' | 'gh-kh' | 'separate-salts') {
  await page.getByTestId(`diy-layout-${layout}`).click();
}

test('lays out Single salt as one column: choose, drop target, make, mixer, details', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  const ids = ['mass-diy-controls', 'mass-stock-dose', 'mass-stock-preparation-card', 'diy-single-dose-section', 'mass-stock-advanced-strength'];
  for (const width of [1280, 402]) {
    await page.setViewportSize({ width, height: 900 });
    const boxes = await Promise.all(ids.map(id => page.getByTestId(id).boundingBox()));
    boxes.forEach(box => expect(box).not.toBeNull());
    for (let index = 1; index < boxes.length; index += 1) {
      expect(boxes[index]!.y).toBeGreaterThan(boxes[index - 1]!.y);
      expect(Math.abs(boxes[index]!.x - boxes[0]!.x)).toBeLessThanOrEqual(2);
    }
  }
  await expect(page.getByTestId('mass-stock-advanced-strength')).not.toHaveAttribute('open', '');
});

test('shows the simplified DIY flow in salt-to-preparation order', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  await expect(page.getByTestId('concentrate-workspace-heading')).toHaveText('DIY');
  await expect(page.getByTestId('concentrate-diy-mode-stock-builder')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Advanced stock targets', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Stock strength percent w/w')).toHaveCount(0);
  await expect(page.getByTestId('dropper-tip-chip')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ppm per drop', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'mg of salt per drop', exact: true })).toBeVisible();

  const ordered = await page.evaluate(() => {
    const salt = document.querySelector('[aria-label="DIY concentrate salt"]');
    const weight = document.querySelector('[aria-label="DIY single-salt concentrate target stock weight in grams"]');
    const target = document.querySelector('[aria-label="DIY ppm per drop"]');
    const basis = document.querySelector('[aria-label="Drop target basis"]');
    const preparation = document.querySelector('[data-testid="mass-stock-preparation-card"]');
    const mixer = document.querySelector('[data-testid="diy-single-dose-section"]');
    const elements = [salt, weight, target, basis, preparation, mixer];
    return elements.every(Boolean) && elements.slice(0, -1).every((element, index) =>
      Boolean(element!.compareDocumentPosition(elements[index + 1]!) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  expect(ordered).toBe(true);
});

test('shows the shared scale note and keeps DIY single-salt preparation on 0.1 g steps', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption('nacl');

  const preparationCard = page.getByTestId('mass-stock-preparation-card');
  const scaleToggle = page.getByTestId('mass-single-scale-toggle').getByRole('checkbox');
  await expect(scaleToggle).not.toBeChecked();
  await scaleToggle.check();

  await expect(page.getByTestId('mass-single-scale-summary')).toBeVisible();
  const preparation = preparationCard.getByTestId('mass-stock-preparation');
  const scaleNote = page.locator('[data-testid^="mass-make-help-"]');
  await scaleNote.getByRole('button').focus();
  await expect(scaleNote.getByRole('tooltip')).toContainText('A scale is more precise than bottle markings.');
  await expect(preparation).not.toContainText('For 1 L of brewing water, add');
  await expect(preparationCard).not.toContainText(/Dose .* g stock for .* L brewing water/);
  const displayedWeights = await preparation.locator('li').allTextContents();
  for (const weight of displayedWeights.join(' ').match(/\d+(?:\.\d+)? g/g) ?? []) {
    expect(weight).toMatch(/^\d+(?:\.\d)? g$/);
  }

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByTestId('mass-single-scale-toggle').getByRole('checkbox')).toBeChecked();
});

test('simplified DIY flow calibrates both tips independently and keeps the choice after reload', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  await calibrateTip(page, 'round', '60', '5');
  await chooseTip(page, 'round');
  await expect(dropperChipRate(page)).toContainText('12.0/mL · measured');
  await chooseTip(page, 'straight');
  await expect(dropperChipRate(page)).toContainText('default');
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByRole('group', { name: 'Dropper tip style' }).getByRole('button', { name: 'Straight', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(dropperChipRate(page)).toContainText('default');
  await expect(page.getByTestId('dropper-calibration-dialog')).toHaveCount(0);
  await openDropperWindow(page);
  await expect(page.getByTestId('dropper-calibration-round-rate')).toContainText('measured');
  await closeDropperWindow(page);
});

test('resets the legacy DIY plan once while preserving measured dropper calibration', async ({ page }) => {
  await page.goto('/');
  const calibration = { basis: 'stock', drops: 100, massG: 5, compositionKey: 'legacy-stock', tipKey: 'straight' };
  const lotusCalibration = { straight: { dropsInput: '80', weightInput: '4', style: 'straight' } };
  await page.evaluate(({ calibration, lotusCalibration }) => localStorage.setItem('coffee-water-diy-concentrate-inputs', JSON.stringify({
    massStockPlan: {
      version: 2, basis: 'mass', workspaceMode: 'diy', toolMode: 'percent', selectedSaltId: 'mgso4',
      dropperStyle: 'straight', percentWw: 5, strategy: 'individual', finalLiters: 1,
      recipe: { mgso4: { target: 30, formIdx: 0 } },
      groups: [{ id: 'diy-mgso4', totalStockMassG: 75, strength: 20, saltIds: ['mgso4'], calibration }],
    },
    lotusCalibrationInputs: lotusCalibration,
  })), { calibration, lotusCalibration });
  await page.reload();
  await page.getByTestId('tab-concentrates').click();

  await expect(page.getByLabel('DIY single-salt concentrate target stock weight in grams')).toHaveValue('100');
  await expect(page.getByLabel('Stock strength percent w/w')).toHaveCount(0);
  await expect(page.getByText('Advanced stock targets', { exact: true })).toHaveCount(0);
  await expect.poll(async () => page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('coffee-water-diy-concentrate-inputs') ?? '{}');
    return {
      version: stored.concentrateWorkspaceMigrationVersion,
      goal: stored.concentrateWorkspaceState?.selectedGoal,
      mode: stored.concentrateWorkspaceState?.diyMode,
      oldPlanRemoved: stored.massStockPlan === undefined,
      lotusCalibration: stored.lotusCalibrationInputs,
    };
  })).toEqual({
    version: 1,
    goal: 'diy',
    mode: 'stock-builder',
    oldPlanRemoved: true,
    lotusCalibration,
  });
});

test('keeps supporting explanations tucked away and dose math collapsed', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  const waterHelp = page.locator('[data-testid^="mass-water-volume-help-"]').first();
  await expect(waterHelp.getByRole('tooltip')).toBeHidden();
  await waterHelp.getByRole('button').click();
  await expect(waterHelp.getByRole('tooltip')).toContainText('brewing-water amount');

  const doseHelp = page.locator('[data-testid^="mass-dose-help-"]').first();
  await expect(doseHelp.getByRole('tooltip')).toBeHidden();
  await doseHelp.getByRole('button').focus();
  await expect(doseHelp.getByRole('tooltip')).toContainText('dropper calibration');
  await expect(page.getByTestId('mass-stock-advanced-strength')).not.toHaveAttribute('open', '');
});

test('resets the legacy volume plan but keeps measured calibration inputs', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('coffee-water-diy-concentrate-inputs', JSON.stringify({
    stockVolumeInput: '59', calibrationDropsInput: '100', calibrationWeightInput: '5',
  })));
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByTestId('mass-stock-card')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-water-diy-concentrate-inputs') ?? '{}'));
  expect(saved.stockVolumeInput).toBeUndefined();
  expect(saved.massStockPlan).toBeUndefined();
  expect(saved.calibrationDropsInput).toBe('100');
  expect(saved.calibrationWeightInput).toBe('5');
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByTestId('mass-stock-card')).toBeVisible();
  await expect(page.getByText('Legacy volume-based stock — historical record')).toHaveCount(0);
});

test('keeps DIY image export without a preparation text download button', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByRole('button', { name: 'Download preparation text' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save preparation card as JPG' })).toBeVisible();
});

test('keeps recipe bottles proportioned by one shared strength control', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'stage-3-shared-recipe',
    name: 'Shared strength recipe',
    salts: {
      mgso4: { target: '30', formIdx: 1 },
      nahco3: { target: '10', formIdx: 0 },
    },
  });
  const waterValues = page.getByTestId('diy-recipe-drinking-water');
  await expect(page.getByTestId('diy-recipe-bottle-mgso4')).toBeVisible();
  await expect(page.getByTestId('diy-recipe-bottle-nahco3')).toBeVisible();
  await expect(waterValues).toContainText('GH');
  await expect(waterValues).toContainText('KH');
  await expect(waterValues).toContainText('as CaCO₃');
  await expect(waterValues).toContainText('TDS');
  const targetValues = (await waterValues.innerText()).replace(/\s+/g, ' ').trim();
  expect(targetValues).not.toMatch(/\bppm\b/i);
  const advanced = page.getByTestId('diy-recipe-advanced');
  await expect(advanced).not.toHaveAttribute('open', '');
  await advanced.locator('summary').click();
  await expect(advanced).toContainText('mg/L of salt');
  await expect(advanced).not.toContainText(/\bppm\b/i);
  await page.getByTestId('diy-recipe-dilution-control').press('End');
  await expect.poll(async () => (await waterValues.innerText()).replace(/\s+/g, ' ').trim()).toBe(targetValues);

  await chooseRecipeLayout(page, 'all-in-one');
  const combined = page.getByTestId('diy-recipe-bottle-all-in-one');
  await expect(combined).toBeVisible();
  await expect(combined.getByTestId('diy-recipe-salt-row-mgso4')).toBeVisible();
  await expect(combined.getByTestId('diy-recipe-salt-row-nahco3')).toBeVisible();
});

test('shows the per-liter dose for every separate recipe bottle', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'holy-water-bottle-dose-regression',
    name: 'Holy Water',
    salts: {
      mgso4: { target: '152', formIdx: 1 },
      khco3: { target: '46', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'separate-salts');
  await page.getByTestId('diy-recipe-dilution-control').fill('100');

  const magnesiumBottle = page.getByTestId('diy-recipe-bottle-mgso4');
  const potassiumBottle = page.getByTestId('diy-recipe-bottle-khco3');
  await expect(magnesiumBottle).toContainText('Add 8.71 g of this bottle per 1 L brewing water');
  await expect(potassiumBottle).toContainText('Add 1.29 g of this bottle per 1 L brewing water');
  await expect(page.getByTestId('diy-recipe-dose-summary')).toHaveText(/Dose per 1 L\s*10 g/);

  await expect(magnesiumBottle).toContainText(/For 1 L of brewing water, add 8\.71\d? g of this bottle\./);
  await expect(potassiumBottle).toContainText('For 1 L of brewing water, add 1.288 g of this bottle.');
  await chooseRecipeLayout(page, 'gh-kh');
  await expect(page.getByTestId('diy-recipe-bottle-dose-hardness')).toContainText('8.71 g');
  await expect(page.getByTestId('diy-recipe-bottle-dose-alkalinity')).toContainText('1.29 g');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download plan image' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('mass-concentrate-plan.jpg');
  expect(await download.failure()).toBeNull();
  await chooseRecipeLayout(page, 'all-in-one');
  // Magnesium + bicarbonate is a warning, not a block (safety amendment 1), so All-in-one
  // keeps the chosen 1:100 instead of clamping to 1:21. The safe cap stays below the warning.
  await expect(page.getByTestId('diy-recipe-dilution-control')).toHaveValue('100');
  await expect(page.getByTestId('diy-recipe-bottle-dose-all-in-one')).toContainText('10 g');
  await expect(page.getByText(/Magnesium hydroxide can form over time/).first()).toBeVisible();
  const safeCapText = await page.getByTestId('diy-recipe-use-safe-cap').innerText();
  const safeCap = Number(safeCapText.match(/1:(\d+)/)?.[1]);
  expect(safeCap).toBeGreaterThan(1);
  expect(safeCap).toBeLessThan(21);
});

test('keeps recipe dilution and advanced details simple across phone and reload', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'stage-3-persisted-recipe',
    name: 'Persisted strength recipe',
    salts: { mgso4: { target: '30', formIdx: 1 } },
  });
  const dilution = page.getByTestId('diy-recipe-dilution-control');
  await dilution.press('End');
  const selectedRatio = await dilution.inputValue();
  await expect(page.getByTestId('diy-recipe-advanced')).not.toHaveAttribute('open', '');

  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const controlBox = await dilution.boundingBox();
  expect(controlBox).not.toBeNull();
  expect(controlBox!.x).toBeGreaterThanOrEqual(0);
  expect(controlBox!.x + controlBox!.width).toBeLessThanOrEqual(375);
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByTestId('diy-recipe-dilution-control')).toHaveValue(selectedRatio);
});

test('shows DIY mixing cautions only for the selected strength and formats limits plainly', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'holy-water-warning-regression',
    name: 'Holy Water',
    salts: { mgso4: { target: '152', formIdx: 1 }, khco3: { target: '46', formIdx: 0 } },
  });
  const control = page.getByTestId('diy-recipe-dilution-control');
  await control.fill('100');
  await expect(page.getByTestId('diy-recipe-dilution-limit')).toContainText('Hard limit');
  await expect(page.getByTestId('diy-recipe-dilution-limit')).not.toContainText(/[×x]\d|\d+\.\d{3}/);
  await expect(page.getByTestId('diy-recipe-dilution-caution')).toHaveCount(0);
  await control.fill('420');
  await expect(page.getByTestId('diy-recipe-dilution-caution')).toContainText('above 50% of its dissolving limit');
  await expect(page.getByTestId('diy-recipe-dilution-caution')).toContainText('dissolve slowly');
  await control.fill('100');
  await expect(page.getByTestId('diy-recipe-dilution-caution')).toHaveCount(0);
});

test('keeps the unified dilution control scoped to DIY Recipe', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('diy-recipe-dilution-control')).toHaveCount(0);
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('diy-recipe-dilution-control')).toHaveCount(0);
});

test('uses salt-first mass preparation in the Watermancer Guide', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Watermancer Guide', exact: true }).click();
  await page.getByRole('button', { name: 'Step 4: Prepare 1 mg per drop stocks', exact: true }).click();
  await page.getByLabel('Target stock weight in grams').fill('50');
  const guide = page.getByTestId('guide-stock-preparation');
  await expect(guide).toContainText('g/water drop');
  await expect(guide).toContainText('tare it once');
  await expect(guide).toContainText('Add 1.000 g of the selected salt to the bottle');
  await expect(guide).toContainText('splash of your measured water');
  await expect(guide).toContainText('total contents weigh 50 g');
  await expect(guide).toContainText('headspace');
  await expect(guide).toContainText('shake/mix');
  await expect(guide).not.toContainText('20–30%');
  await expect(guide).toContainText('This approximation does not apply to finished concentrate.');
  await expect(guide).not.toContainText('mL stock');
});

test('clears a malformed pre-migration plan once and starts with clean DIY state', async ({ page }) => {
  await page.goto('/');
  const original = JSON.stringify({ massStockPlan: { version: 2, basis: 'mass', strategy: 'individual', finalLiters: 1,
    groups: [{ id: 'bad', totalStockMassG: 100, strength: 20, saltIds: ['unknown'], calibration: null }] } });
  await page.evaluate(value => localStorage.setItem('coffee-water-diy-concentrate-inputs', value), original);
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('mass-stock-card')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('coffee-water-diy-concentrate-inputs') ?? '{}'));
  expect(migrated.concentrateWorkspaceMigrationVersion).toBe(1);
  expect(migrated.concentrateWorkspaceState?.selectedGoal).toBe('diy');
  expect(migrated.massStockPlan).toBeUndefined();
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('mass-stock-card')).toBeVisible();
  expect(await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('coffee-water-diy-concentrate-inputs') ?? '{}');
    return stored.concentrateWorkspaceMigrationVersion;
  })).toBe(1);
});

test('automatically applies the DIY CaCO3-equivalent target to preparation and preserves it', async ({ page }) => {
  await disableFirstVisitConcentrateTour(page);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  const preparation = page.getByTestId('mass-stock-preparation-card');
  const previousPreparation = await preparation.innerText();
  const targetInput = page.getByLabel('DIY ppm per drop');
  await targetInput.fill('2');
  await expect(page.getByRole('button', { name: 'Set strength from drop target' })).toHaveCount(0);
  await expect(preparation).not.toHaveText(previousPreparation);
  const updatedPreparation = await preparation.innerText();
  await targetInput.fill('');
  const targetError = page.getByText('Enter a positive target for one active salt.', { exact: true });
  await expect(targetError).toBeVisible();
  await expect(preparation).not.toContainText(/Add \d/);
  await expect(preparation).not.toContainText('Place the bottle on the scale');
  await targetInput.fill('2');
  await expect(targetError).toHaveCount(0);
  await expect(page.getByTestId('mass-diy-per-drop-equivalent')).toContainText('+2 ppm');
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByRole('button', { name: 'ppm per drop', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('DIY ppm per drop')).toHaveValue('2');
  await expect(page.getByTestId('mass-diy-per-drop-equivalent')).toContainText('+2 ppm');
});

test('explains mg of salt and ppm per drop for the mixer brew volume', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByRole('button', { name: 'mg of salt per drop', exact: true }).click();
  await page.getByLabel('DIY mg of salt per drop').fill('2');

  const explainer = page.getByTestId('single-salt-target-explainer');
  await expect(explainer).toContainText('Crystals per drop');
  await expect(explainer).toContainText('2.0 mg');
  // 2 mg of Epsom salt adds 0.8 ppm GH to 1 L, so 1.8 ppm to the default 450 mL brew.
  await expect(explainer).toContainText('GH added to 450 mL');
  await expect(explainer).toContainText('1.8 ppm');
  await expect(explainer).toContainText('mg of salt per drop');
  await expect(explainer).toHaveAttribute('title', /brewing water set in the mixer/);
  await expect(page.getByTestId('single-salt-target-bar-salt-mg-typed')).toHaveCount(1);

  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  await page.getByLabel('DIY ppm per drop').fill('2');
  await expect(explainer).toContainText('2.0 ppm');
  // 2 ppm in 1 L needs 4.9 mg per drop, so 2.2 mg in 450 mL.
  await expect(explainer).toContainText('2.2 mg');
  await expect(page.getByTestId('single-salt-target-bar-caco3-typed')).toHaveCount(1);

  await page.getByLabel('DIY concentrate salt').selectOption('nacl');
  await expect(page.getByRole('button', { name: 'ppm per drop', exact: true })).toHaveCount(0);
});

test('scales each yardstick row on its own, mg against mg and ppm against ppm', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByRole('button', { name: 'mg of salt per drop', exact: true }).click();
  await page.getByLabel('DIY mg of salt per drop').fill('1');

  const fill = (panel: 'caco3' | 'salt-mg', row: 'typed' | 'derived') => page
    .getByTestId(`single-salt-target-bar-${panel}-${row}`)
    .locator('[aria-hidden="true"]')
    .evaluate(element => Number.parseFloat((element as HTMLElement).style.width));
  // Typing mg: the ppm panel's crystals (derived) and GH (typed) are both the bigger value of their row.
  const ppmCrystals = await fill('caco3', 'derived');
  const ppmHardness = await fill('caco3', 'typed');
  const mgCrystals = await fill('salt-mg', 'typed');
  const mgHardness = await fill('salt-mg', 'derived');
  expect(Math.max(ppmCrystals, mgCrystals)).toBeCloseTo(100, 0);
  expect(Math.max(ppmHardness, mgHardness)).toBeCloseTo(100, 0);
  // Both rows compare the same two bottles, so their ratios match.
  expect(mgCrystals / ppmCrystals).toBeCloseTo(mgHardness / ppmHardness, 2);
});

test('moves the yardstick highlight to the chosen mode when swapping', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  const ppmPanel = page.getByTestId('single-salt-target-panel-caco3');
  const mgPanel = page.getByTestId('single-salt-target-panel-salt-mg');
  const ringed = page.getByTestId('single-salt-target-explainer').locator('.ring-1');
  // The highlighted panel is the only marker; no extra outline around a bar.

  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  await expect(ppmPanel).toHaveAttribute('data-selected', 'true');
  await expect(mgPanel).toHaveClass(/opacity-55/);
  await expect(ringed).toHaveCount(0);

  await page.getByRole('button', { name: 'mg of salt per drop', exact: true }).click();
  await expect(mgPanel).toHaveAttribute('data-selected', 'true');
  await expect(ppmPanel).toHaveClass(/opacity-55/);
  await expect(mgPanel).not.toHaveClass(/opacity-55/);
  await expect(ringed).toHaveCount(0);
});

test('shows the real water-based dissolving ratio and never offers a bigger bottle for a pinned target', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption('mgso4');
  await page.getByLabel('DIY single-salt concentrate target stock weight in grams').fill('100');
  await chooseTip(page, 'straight');
  await calibrateTip(page, 'straight', '160', '4');
  await page.getByRole('button', { name: 'mg of salt per drop', exact: true }).click();
  await page.getByLabel('DIY mg of salt per drop').fill('15');

  const status = page.getByTestId('mass-stock-dissolving-status');
  await expect(status).toContainText('150.00 / 60.92 g per 100 g water');
  await expect(status).toContainText('Exceeds 85% dissolving limit');
  await expect(page.getByTestId('mass-min-bottle-notice')).toHaveCount(0);
  await expect(page.getByTestId('diy-single-use-safe-cap')).toBeVisible();
});

test('labels an unsupported dissolving estimate without showing a pass or safe-cap control', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption('mggly');

  const status = page.getByTestId('mass-stock-dissolving-status');
  await expect(status).toContainText('No reliable dissolving limit');
  await expect(status).toContainText('Precautionary ceiling 10 g per 100 g water');
  await expect(status).not.toContainText('Dissolves at this concentration');
  await expect(page.getByTestId('diy-single-use-safe-cap')).toHaveCount(0);
});

test('shows a non-blocking DIY chalk warning and the calculated chalk-free dilution', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'kimoi-chalk-ui-check',
    name: 'Kimoi Water',
    salts: {
      mgcl2: { target: '9.5', formIdx: 1 },
      mgso4: { target: '6', formIdx: 1 },
      cacl2: { target: '11.1', formIdx: 1 },
      nacl: { target: '10', formIdx: 0 },
      nahco3: { target: '16.8', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  const slider = page.getByTestId('diy-recipe-dilution-control');
  await slider.fill('20');
  const warning = page.getByTestId('diy-recipe-chalk-warning-all-in-one');
  await expect(warning).toContainText('Chalk can form in this bottle');
  await expect(warning).toContainText('Chalk-free up to about 1 part to 7.');
  await expect(warning).toContainText('Use separate calcium and bicarbonate bottles');
  await expect(slider).toHaveValue('20');
  await expect(page.getByTestId('diy-recipe-use-safe-cap')).toContainText('Use safe cap 1:');
});

test('shows live DIY CaCO3-equivalent mg/L per drop using finished-stock calibration when available', async ({ page }) => {
  await disableFirstVisitConcentrateTour(page);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();

  await page.getByTestId('mass-stock-advanced-strength').locator(':scope > summary').click();
  const perDrop = page.getByTestId('mass-diy-per-drop-equivalent');
  await expect(perDrop).toBeVisible();
  await expect(perDrop).toContainText('Each drop');
  await expect(perDrop).toContainText('5 ppm');
  await expect(perDrop).toContainText('estimate');

  await chooseTip(page, 'straight');
  const stockCalibration = page.getByTestId('mass-stock-calibration');
  await stockCalibration.locator('summary').click();
  await stockCalibration.locator('input').nth(0).fill('100');
  await stockCalibration.locator('input').nth(1).fill('4');
  await stockCalibration.getByRole('button', { name: 'Use measured stock calibration' }).click();
  await expect(perDrop).toContainText('measured stock');
  await expect(perDrop).toContainText('4 ppm');
});

test('hard-stops the shared DIY Recipe dilution at its modeled safety limit', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'stage-3-safety-recipe',
    name: 'Stage 3 safety recipe',
    salts: {
      cacl2: { target: '120', formIdx: 1 },
      mgso4: { target: '120', formIdx: 1 },
      nahco3: { target: '80', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');

  const slider = page.getByTestId('diy-recipe-dilution-slider');
  const ratio = page.getByTestId('diy-recipe-dilution-control');
  await expect(slider).toHaveAttribute('type', 'range');
  const safeLimit = await hardLimit(page);
  expect(safeLimit).toBeGreaterThan(1);

  await slider.press('End');
  await expect(ratio).toHaveValue(String(safeLimit));
  await slider.press('ArrowRight');
  await expect(ratio).toHaveValue(String(safeLimit));
  // Typing past the hard limit stops at it.
  await ratio.fill(String(safeLimit + 50));
  await ratio.blur();
  await expect(ratio).toHaveValue(String(safeLimit));
  await expect(page.getByTestId('diy-recipe-dilution-limit')).toBeAttached();
  await expect(page.getByTestId('diy-recipe-dilution-limit')).not.toContainText(/\bppm\b/i);
  await expect(page.getByTestId('diy-recipe-drinking-water')).toContainText('GH');
  await expect(page.getByTestId('diy-recipe-drinking-water')).toContainText('KH');
  await expect(page.getByTestId('diy-recipe-drinking-water')).toContainText('TDS');
  await expect(page.getByTestId('diy-recipe-bottle-contents')).toBeVisible();
});

test('restores each DIY bottle layout strength after a different layout clamps it', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'stage-3-layout-strength-recipe',
    name: 'Layout strength recipe',
    salts: {
      cacl2: { target: '120', formIdx: 1 },
      mgso4: { target: '120', formIdx: 1 },
      nahco3: { target: '80', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  const dilution = page.getByTestId('diy-recipe-dilution-control');
  await page.getByTestId('diy-recipe-dilution-slider').press('End');
  const allInOneStrength = await dilution.inputValue();

  await chooseRecipeLayout(page, 'gh-kh');
  const ghKhLimit = await hardLimit(page);
  if (ghKhLimit < Number(allInOneStrength)) {
    await expect(dilution).toHaveValue(String(ghKhLimit));
  }

  await chooseRecipeLayout(page, 'all-in-one');
  await expect(dilution).toHaveValue(allInOneStrength);
});

test('uses 0.1 g weights and keeps salts measurable in scale mode', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'stage-3-scale-recipe',
    name: 'Stage 3 scale recipe',
    salts: {
      nacl: { target: '1', formIdx: 0 },
      mgso4: { target: '2', formIdx: 1 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');

  const batchSize = page.getByTestId('diy-recipe-batch-size');
  await expect(batchSize).toContainText('1×');
  const scaleToggle = page.getByRole('checkbox', { name: 'My scale reads 0.1 g' });
  await expect(scaleToggle).not.toBeChecked();
  await scaleToggle.check();
  await expect(batchSize).toContainText('g total stock');
  const saltWeights = page.locator('[data-testid^="diy-recipe-salt-weight-"]');
  await expect(saltWeights).toHaveCount(2);
  for (const weight of await saltWeights.all()) {
    const grams = Number((await weight.innerText()).match(/[\d.]+/)?.[0]);
    expect(grams).toBeGreaterThanOrEqual(0.1);
    expect(grams * 10).toBeCloseTo(Math.round(grams * 10), 8);
  }
  await expect(page.getByTestId('diy-recipe-dose-summary')).not.toContainText(/\d+\.\d{2,}\s*g/);
  await expect(page.getByTestId('diy-recipe-dilution-limit')).toBeVisible();
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByRole('checkbox', { name: 'My scale reads 0.1 g' })).toBeChecked();
});

test('shows 0.1 g salt, dose and stock weights and stable scale mode for Holy Water', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'holy-water-rounded-weights', name: 'Holy Water',
    salts: { mgso4: { target: '152', formIdx: 1 }, khco3: { target: '46', formIdx: 0 } },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  await page.getByTestId('diy-recipe-dilution-control').fill('21');
  await page.getByLabel('My scale reads 0.1 g').check();
  await expect(page.getByTestId('diy-recipe-salt-weight-mgso4')).toHaveText('0.7 g salt');
  await expect(page.getByTestId('diy-recipe-salt-weight-khco3')).toHaveText('0.1 g salt');
  await expect(page.getByTestId('diy-recipe-bottle-all-in-one')).toContainText('105.3 g total stock');
  await expect(page.getByTestId('diy-recipe-bottle-dose-all-in-one')).toContainText('Add 47.6 g');
  await expect(page.getByTestId('diy-recipe-dose-summary')).toHaveText(/Dose per 1 L\s*47\.6 g/);
  await expect(page.getByTestId('diy-recipe-rounding-note')).toContainText('Largest per-salt difference from the recipe');
  await expect(page.getByTestId('diy-recipe-rounding-note')).not.toContainText('NaN');
  const steps = page.getByTestId('mass-stock-preparation');
  await expect(steps).toContainText('total contents weigh 105.3 g');
  await expect(steps).toContainText('add 47.6 g');
  await expect(steps).toContainText('0.7 g Magnesium Sulfate + 0.1 g Potassium Bicarbonate');
  await expect(steps).not.toContainText(/\d+\.\d{2,}\s*g/);
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByLabel('My scale reads 0.1 g')).toBeChecked();
  await expect(page.getByTestId('diy-recipe-bottle-all-in-one')).toContainText('105.3 g total stock');
});

test('explains when a multi-salt 0.1 g batch exceeds 200 g', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'kimoi-large-batch',
    name: 'Kimoi Water',
    salts: {
      mgcl2: { target: '9.5', formIdx: 1 },
      mgso4: { target: '6', formIdx: 1 },
      cacl2: { target: '11.1', formIdx: 1 },
      nacl: { target: '10', formIdx: 0 },
      nahco3: { target: '16.8', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  await page.getByTestId('diy-recipe-dilution-control').fill('40');
  await page.getByLabel('My scale reads 0.1 g').check();

  const largeBottleNote = page.getByTestId('diy-recipe-large-bottle-all-in-one');
  await expect(largeBottleNote).toBeVisible();
  await expect(largeBottleNote).toContainText('2230.2 g total stock');
  await expect(largeBottleNote).toContainText('Choose Separate salts');
  await expect(page.getByTestId('diy-recipe-salt-weight-mgso4')).toContainText('1.1 g salt');
});

test('handles 100 rapid ArrowRight changes on the DIY strength slider without update loops or raw floats', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await openDiyRecipe(page, {
    id: 'holy-water-burst-test',
    name: 'Holy Water',
    salts: {
      mgso4: { target: '100', formIdx: 1 },
      nahco3: { target: '40', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'separate-salts');
  const slider = page.getByTestId('diy-recipe-dilution-control');
  await slider.fill('10');
  await slider.focus();
  for (let i = 0; i < 100; i += 1) {
    await page.keyboard.press('ArrowRight');
  }

  expect(errors.filter(text => text.includes('Maximum update depth'))).toEqual([]);
  const bodyText = await page.getByTestId('diy-recipe-strength-workspace').innerText();
  expect(bodyText).not.toMatch(/\d+\.\d{5,}/);
});

test('keeps the Single salt bottle the same when the mixer brew volume changes', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByRole('button', { name: 'mg of salt per drop', exact: true }).click();
  await page.getByLabel('DIY mg of salt per drop').fill('1');
  await page.getByLabel('DIY single-salt concentrate target stock weight in grams').fill('100');

  const steps = page.getByTestId('mass-stock-preparation');
  await expect(steps).toContainText(/Add \d/);
  const before = await steps.innerText();
  const slider = page.getByRole('slider', { name: 'Final brewing water volume' });
  await slider.focus();
  for (let press = 0; press < 20; press += 1) await slider.press('ArrowRight');
  await expect(page.getByTestId('diy-single-brew-volume-value')).not.toHaveText('1000 mL');
  expect(await steps.innerText()).toBe(before);
  await expect(page.getByLabel('DIY mg of salt per drop')).toHaveValue('1');
});

test('ppm per drop follows the mixer brew water, so changing it changes the bottle', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  await page.getByLabel('DIY ppm per drop').fill('2');
  await expect(page.getByText(/ppm per drop in 450 mL/)).toBeVisible();

  const steps = page.getByTestId('mass-stock-preparation');
  await expect(steps).toContainText(/Add \d/);
  const saltBefore = Number((await steps.innerText()).match(/Add ([\d.]+) g/)![1]);
  const slider = page.getByRole('slider', { name: 'Final brewing water volume' });
  await slider.focus();
  for (let press = 0; press < 20; press += 1) await slider.press('ArrowRight');
  const volume = await page.getByTestId('diy-single-brew-volume-value').innerText();
  const brewMl = Number(volume.match(/[\d.]+/)![0]) * (volume.includes(' L') ? 1000 : 1);
  expect(brewMl).toBeGreaterThan(450);
  await expect(page.getByText(new RegExp(`ppm per drop in ${brewMl} mL`))).toBeVisible();
  // The same ppm in more water needs proportionally more salt in each drop.
  await expect.poll(async () => Number((await steps.innerText()).match(/Add ([\d.]+) g/)![1]))
    .toBeCloseTo(saltBefore * brewMl / 450, 1);
  await expect(page.getByLabel('DIY ppm per drop')).toHaveValue('2');
});

test('Strength card: bottle size, safe cap note and tucked-away explanation', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'strength-card-recipe',
    name: 'Strength card recipe',
    salts: {
      cacl2: { target: '120', formIdx: 1 },
      mgso4: { target: '120', formIdx: 1 },
      nahco3: { target: '80', formIdx: 0 },
    },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  const ratio = page.getByTestId('diy-recipe-dilution-control');
  const safeCapButton = page.getByTestId('diy-recipe-use-safe-cap');
  const safeCap = Number((await safeCapButton.innerText()).match(/1:(\d+)/)?.[1]);
  expect(safeCap).toBeGreaterThanOrEqual(1);

  // Stronger than the safe cap shows one short note; the safe cap button clears it.
  await page.getByTestId('diy-recipe-dilution-slider').press('End');
  await expect(page.getByTestId('diy-recipe-above-safe-cap')).toContainText('Above the safe cap');
  await safeCapButton.click();
  await expect(ratio).toHaveValue(String(safeCap));
  await expect(page.getByTestId('diy-recipe-above-safe-cap')).toHaveCount(0);

  // The long explanation lives behind the help tip.
  await expect(page.getByRole('tooltip', { name: 'About concentrate strength' })).toBeHidden();
  await page.getByRole('button', { name: 'About concentrate strength' }).hover();
  await expect(page.getByRole('tooltip', { name: 'About concentrate strength' })).toContainText('Hard limit 1:');

  // Bottle size changes the bottle, not the dose.
  const dose = (await page.getByTestId('diy-recipe-dose-summary').innerText()).match(/[\d.]+ g/)?.[0] ?? '';
  expect(dose).not.toBe('');
  const bottleSize = page.getByTestId('diy-recipe-bottle-size');
  await bottleSize.fill('250');
  await bottleSize.blur();
  await expect(bottleSize).toHaveValue('250');
  await expect(page.getByTestId('diy-recipe-batch-size')).toContainText('250 g total stock');
  await expect(page.getByTestId('diy-recipe-dose-summary')).toContainText(dose);
});

test('0.1 g scale mode grows the batch without changing the chosen bottle size', async ({ page }) => {
  await openDiyRecipe(page, {
    id: 'scale-bottle-size-recipe',
    name: 'Scale bottle size recipe',
    salts: { nacl: { target: '1', formIdx: 0 }, mgso4: { target: '2', formIdx: 1 } },
  });
  await chooseRecipeLayout(page, 'all-in-one');
  const bottleSize = page.getByTestId('diy-recipe-bottle-size');
  const batch = page.getByTestId('diy-recipe-batch-size');
  await bottleSize.fill('100');
  await bottleSize.blur();
  await expect(batch).toContainText('100 g total stock');

  const scale = page.getByRole('checkbox', { name: 'My scale reads 0.1 g' });
  await scale.check();
  await expect(batch).not.toContainText(/· 100 g total stock/);
  await expect(bottleSize).toHaveValue('100');

  await scale.uncheck();
  await expect(bottleSize).toHaveValue('100');
  await expect(batch).toContainText('1× batch · 100 g total stock');

  await scale.check();
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByTestId('diy-recipe-bottle-size')).toHaveValue('100');
});
