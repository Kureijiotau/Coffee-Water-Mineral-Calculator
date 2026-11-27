import { expect, test, type Page } from '@playwright/test';

async function openLotusDropsWithoutSavedCalibration(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
    const initializedKey = 'lotus-output-test-initialized';
    if (sessionStorage.getItem(initializedKey) === '1') return;
    localStorage.setItem('coffee-water-diy-concentrate-inputs', JSON.stringify({
      lotusCalibrationInputs: {},
      lotusStockDropMeasurements: {},
    }));
    sessionStorage.setItem(initializedKey, '1');
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('watermancer.concentrates-tour.v1', 'seen'));
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-lotus').click();
}

async function selectStyle(page: Page, style: 'Round' | 'Straight') {
  await page.getByRole('group', { name: 'Lotus dropper tip style' })
    .getByRole('button', { name: style, exact: true })
    .click();
}

async function selectLotusDropper(page: Page, id: 'magnesium' | 'calcium' | 'potassium' | 'sodium' | 'bonus-epsom') {
  const choice = page.getByTestId(`lotus-choice-${id}`);
  await choice.click();
  return choice;
}

test('uses a consistent card hierarchy across Lotus setup, preparation, and dose', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const cards = [
    page.getByTestId('lotus-selected-dropper'),
    page.getByTestId('lotus-stock-preparation-section'),
    page.getByTestId('lotus-concentrate-mixer'),
  ];
  for (const card of cards) {
    await expect(card).toHaveClass(/rounded-2xl/);
    await expect(card).toHaveClass(/p-4/);
  }
  await expect(page.getByTestId('mass-shared-calibration')).toHaveClass(/rounded-xl/);
});

test('places Lotus stock picker in Choose and tip style plus calibration at the top of Dose', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const setup = page.getByTestId('lotus-selected-dropper');
  await expect(setup).toContainText('Choose your stock');
  const dose = page.getByTestId('lotus-dose-section');
  await expect(dose.getByRole('group', { name: 'Lotus dropper tip style' })).toBeVisible();
  await expect(dose.getByTestId('mass-shared-calibration')).toBeVisible();
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('default');
  await expect(dose.getByTestId('mass-shared-calibration').locator('summary')).not.toContainText('Not calibrated');
  await expect(page.getByRole('button', { name: 'Open concentrate recipe steps' })).toHaveCount(0);
});

test('restores each Lotus tip calibration and active status when switching styles', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const status = page.getByTestId('lotus-selected-calibration-status');
  const straightDrops = page.getByRole('textbox', { name: 'Straight tip measured drops' });
  const straightWeight = page.getByRole('textbox', { name: 'Straight tip water weight in grams' });
  const roundDrops = page.getByRole('textbox', { name: 'Round tip measured drops' });
  const roundWeight = page.getByRole('textbox', { name: 'Round tip water weight in grams' });

  await selectStyle(page, 'Straight');
  await straightDrops.fill('100');
  await straightWeight.fill('4');
  await expect(status).toContainText('measured');

  await selectStyle(page, 'Round');
  await expect(status).toContainText('default');
  await roundDrops.fill('60');
  await roundWeight.fill('5');
  await expect(status).toContainText('measured');

  await selectStyle(page, 'Straight');
  await expect(straightDrops).toHaveValue('100');
  await expect(straightWeight).toHaveValue('4');
  await expect(status).toContainText('measured');

  await selectStyle(page, 'Round');
  await expect(roundDrops).toHaveValue('60');
  await expect(roundWeight).toHaveValue('5');
  await expect(status).toContainText('measured');
});

test('accepts an assumed Lotus drop rate without marking it measured', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const warning = page.getByTestId('lotus-calibration-warning');
  await expect(warning).toBeVisible();
  const calibrationCard = page.getByTestId('mass-shared-calibration');
  await expect(calibrationCard).toHaveAttribute('open', '');
  await page.getByTestId('lotus-use-default').click();

  await expect(calibrationCard).not.toHaveAttribute('open', '');
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('lotus-selected-calibration-status'))
    .toContainText('Straight tip · 20.0 drops/mL · default');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toBeVisible();
  await calibrationCard.locator('summary').click();
  await expect(calibrationCard).toHaveAttribute('open', '');
  await expect(page.getByRole('textbox', { name: 'Straight tip measured drops' })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Straight tip water weight in grams' })).toHaveValue('');

  await selectStyle(page, 'Round');
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('default');
  await page.getByTestId('lotus-use-default').click();
  await expect(calibrationCard).not.toHaveAttribute('open', '');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toBeVisible();
});

test('makes a Lotus bottle weighable in 0.1 g steps and remembers the option', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await page.getByTestId('lotus-use-default').click();

  const toggle = page.getByTestId('lotus-scale-toggle').getByRole('checkbox');
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page.getByTestId('lotus-scale-plan-summary')).toBeVisible();
  const preparation = page.getByTestId('lotus-selected-stock-preparation');
  await expect(preparation).toContainText('A scale is more precise than bottle markings.');
  await expect(preparation).toContainText('total contents weigh');
  await expect(page.getByTestId('lotus-stock-salt-mass')).toContainText(/\d+\.\d g/);
  await expect(page.getByTestId('lotus-stock-water-mass')).toContainText(/\d+\.\d g/);
  await page.getByTestId('lotus-details-section').locator(':scope > summary').click();
  await page.getByTestId('lotus-per-drop-ion-breakdown').locator('summary').click();
  await expect(page.getByTestId('lotus-per-drop-ion-rows')).toBeVisible();

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('lotus-scale-toggle').getByRole('checkbox')).toBeChecked();
});

test('hides the Lotus warning after one measured tip while labeling the other as default', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await expect(page.getByTestId('lotus-calibration-warning')).toHaveCount(0);

  await selectStyle(page, 'Round');
  await expect(page.getByTestId('lotus-calibration-warning')).toHaveCount(0);
  await expect(page.getByTestId('lotus-selected-calibration-status'))
    .toContainText('Round tip · 11.2 drops/mL · default');
});

test('selects one dropper and gates mass preparation on its tip calibration', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const selector = page.getByTestId('lotus-choice-magnesium');
  await expect(selector).toHaveAttribute('aria-pressed', 'true');
  const activeDropper = page.getByTestId('lotus-selected-dropper');
  await expect(activeDropper).toContainText('Magnesium Chloride');
  await expect(activeDropper).toContainText('Hexahydrate');

  const bottle60 = page.getByTestId('lotus-bottle-volume-60');
  const bottle100 = page.getByTestId('lotus-bottle-volume-100');
  await expect(bottle60).toBeVisible();
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toHaveCount(0);

  await selectStyle(page, 'Straight');
  await expect(bottle60).toBeVisible();
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await expect(bottle60).toBeEnabled();

  await bottle100.click();
  const prep = page.getByTestId('lotus-selected-stock-preparation');
  await expect(prep).toBeVisible();
  await expect(prep).toContainText('tare it once');
  await expect(prep).toContainText('100 g (salt + water; bottle excluded)');
  await expect(prep).toContainText('headspace');
  await expect(prep).toContainText('shake/mix until the salt dissolves');

  await selectStyle(page, 'Round');
  await expect(bottle60).toBeEnabled();
  await page.getByRole('textbox', { name: 'Round tip measured drops' }).fill('60');
  await page.getByRole('textbox', { name: 'Round tip water weight in grams' }).fill('5');
  await expect(bottle60).toBeEnabled();

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('lotus-choice-magnesium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lotus-bottle-volume-100')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toBeVisible();
});

test('supports a validated custom Lotus bottle size without changing fixed-strength drop contents', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');

  const saltMass = page.getByTestId('lotus-stock-salt-mass');
  await page.getByTestId('lotus-details-section').locator(':scope > summary').click();
  await page.getByTestId('lotus-per-drop-ion-breakdown').locator('summary').click();
  const dropRows = page.getByTestId('lotus-per-drop-ion-rows');
  const dropsBefore = await dropRows.evaluate(element => element.textContent);
  const initialSaltMassG = Number((await saltMass.innerText()).match(/[\d.]+/)?.[0]);
  await page.getByTestId('lotus-bottle-volume-custom').click();
  const customVolume = page.getByTestId('lotus-custom-bottle-volume-input');
  await customVolume.fill('120');

  await expect(page.getByTestId('lotus-bottle-volume-custom')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toContainText('120 mL bottle');
  const customSaltMassG = Number((await saltMass.innerText()).match(/[\d.]+/)?.[0]);
  expect(customSaltMassG).toBeCloseTo(initialSaltMassG * 2, 2);
  expect(await dropRows.evaluate(element => element.textContent)).toBe(dropsBefore);

  await customVolume.fill('');
  await expect(page.getByTestId('lotus-custom-bottle-volume-error')).toContainText('Enter a whole number from 10 to 500 mL.');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toContainText('120 mL bottle');
});

test('shows calibrated mg/L per drop separately from the fixed Lotus reference', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  const saltForms = [
    { value: 'magnesium', salt: 'Magnesium Chloride', form: 'Hexahydrate' },
    { value: 'calcium', salt: 'Calcium Chloride', form: 'Dihydrate' },
    { value: 'potassium', salt: 'Potassium Bicarbonate', form: 'Anhydrous' },
    { value: 'sodium', salt: 'Sodium Bicarbonate', form: 'Anhydrous' },
  ];

  for (const item of saltForms) {
    await selectLotusDropper(page, item.value as 'magnesium' | 'calcium' | 'potassium' | 'sodium');
    const selected = page.getByTestId('lotus-selected-dropper');
    await expect(selected).toContainText(item.salt);
    await expect(selected).toContainText(item.form);
  }

  await selectLotusDropper(page, 'bonus-epsom');
  const bonus = page.getByTestId('lotus-selected-dropper');
  await expect(bonus).toContainText('Magnesium Sulfate');
  await expect(bonus).toContainText('Heptahydrate (Epsom)');
  await expect(bonus).toContainText('Bonus · not Lotus');

  await selectLotusDropper(page, 'magnesium');
  await selectStyle(page, 'Straight');
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await page.getByTestId('lotus-bottle-volume-100').click();

  const fixedReference = page.getByTestId('lotus-fixed-reference');
  const calibratedDrop = page.getByTestId('lotus-calibrated-ppm-per-drop');
  await expect(fixedReference).toContainText('2.430 mg/L');
  await expect(calibratedDrop).toContainText('3.146 mg/L');
  await expect(calibratedDrop).toContainText('450 mL');
  const saltMassBefore = await page.getByTestId('lotus-stock-salt-mass').textContent();
  const waterMassBefore = await page.getByTestId('lotus-stock-water-mass').textContent();

  const volumeValue = page.getByTestId('lotus-brew-volume-value');
  const volumeSlider = page.getByTestId('lotus-brew-volume-slider');
  await expect(volumeValue).toHaveText('450 mL');
  await page.getByRole('group', { name: 'Lotus brew volume units' })
    .getByRole('button', { name: 'L', exact: true })
    .click();
  await expect(volumeValue).toHaveText('0.45 L');
  await volumeSlider.evaluate((element: HTMLInputElement) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(element, '0.9');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(volumeValue).toHaveText('0.9 L');
  await expect(fixedReference).toContainText('1.215 mg/L');
  await expect(calibratedDrop).toContainText('1.573 mg/L');
  await expect(page.getByTestId('lotus-stock-salt-mass')).toHaveText(saltMassBefore ?? '');
  await expect(page.getByTestId('lotus-stock-water-mass')).toHaveText(waterMassBefore ?? '');
  await page.getByRole('group', { name: 'Lotus brew volume units' })
    .getByRole('button', { name: 'Gal', exact: true })
    .click();
  await expect(volumeValue).toHaveText('0.238 Gal');
  await page.getByRole('button', { name: 'Reset brew volume' }).click();
  await expect(volumeValue).toHaveText('450 mL');
  await expect(fixedReference).toContainText('2.430 mg/L');
  await expect(calibratedDrop).toContainText('3.146 mg/L');

  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('120');
  await expect(calibratedDrop).toContainText('2.622 mg/L');
  await expect(fixedReference).toContainText('2.430 mg/L');
  await expect(page.getByTestId('lotus-stock-salt-mass')).toHaveText(saltMassBefore ?? '');
  await expect(page.getByTestId('lotus-stock-water-mass')).toHaveText(waterMassBefore ?? '');
});

test('shows a Lotus calibration warning, ion details, and a manual bottle mixer', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  const warning = page.getByTestId('lotus-calibration-warning');
  await expect(warning).toContainText('Calibrate your dropper');
  await expect(warning).toContainText('Straight tip');
  await expect(warning).toContainText('20.0 drops/mL');
  await expect(warning).toContainText('default');

  const volume60 = page.getByTestId('lotus-bottle-volume-60');
  const volume100 = page.getByTestId('lotus-bottle-volume-100');
  await expect(volume60).toHaveAttribute('aria-pressed', 'true');
  await expect(volume100).toBeVisible();

  await selectStyle(page, 'Straight');
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('25.0 drops/mL · measured');
  await volume100.click();
  await expect(volume100).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lotus-selected-stock-preparation')).toContainText('100 mL bottle');

  await page.getByTestId('lotus-details-section').locator(':scope > summary').click();
  await expect(page.getByTestId('lotus-concentrate-strength')).toContainText('concentrate');
  await expect(page.getByTestId('lotus-per-drop-summary')).toContainText('Per-drop strength');
  const perDropBreakdown = page.getByTestId('lotus-per-drop-ion-breakdown');
  await perDropBreakdown.locator('summary').click();
  await expect(perDropBreakdown).toContainText('Chloride');
  await expect(perDropBreakdown).toContainText('Magnesium');

  const mixer = page.getByTestId('lotus-concentrate-mixer');
  await expect(mixer.getByTestId('lotus-mixer-drops-magnesium')).toHaveValue('0');
  await mixer.getByTestId('lotus-mixer-drops-magnesium').fill('3');
  await mixer.getByTestId('lotus-mixer-drops-sodium').fill('2');
  const mixedBreakdown = page.getByTestId('lotus-mixed-ion-breakdown');
  await expect(page.getByTestId('concentrate-ion-breakdown')).toHaveAttribute('open', ''); // opens by itself once drops are added
  await expect(mixedBreakdown).toContainText('Magnesium');
  await expect(page.getByTestId('lotus-mixed-strength')).toContainText('finished mix');
  await expect(mixer).not.toContainText('Tonik');

  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);
});

test('supports the complete Lotus preparation flow at a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openLotusDropsWithoutSavedCalibration(page);

  const dropper = await selectLotusDropper(page, 'calcium');
  await expect(page.getByTestId('lotus-selected-dropper')).toContainText('Calcium Chloride');

  const tipGroup = page.getByRole('group', { name: 'Lotus dropper tip style' });
  const straightTip = tipGroup.getByRole('button', { name: 'Straight', exact: true });
  await straightTip.click();
  await expect(straightTip).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('measured');

  await page.getByTestId('lotus-bottle-volume-100').click();
  const preparation = page.getByTestId('lotus-selected-stock-preparation');
  await expect(preparation).toBeVisible();
  await expect(preparation.getByRole('listitem')).toHaveText([
    'Place the bottle on the scale and tare it once.',
    /^Add \d+\.\d{3} g Dihydrate Calcium Chloride to the bottle\.$/,
    'If you weigh the salt on parchment, use a splash of your measured water to rinse any clinging crystals into the bottle.',
    'Add water until the total contents weigh 100 g (salt + water; bottle excluded).',
    'Leave enough headspace for shaking.',
    'Cap the bottle and shake/mix until the salt dissolves.',
  ]);
  await expect(preparation).toContainText('A scale is more precise than bottle markings. 1 g of water is about 1 mL; concentrate is a little heavier, so follow the grams shown.');

  const volume = page.getByTestId('lotus-brew-volume-value');
  const slider = page.getByRole('slider', { name: 'Final brewing water volume' });
  const units = page.getByRole('group', { name: 'Lotus brew volume units' });
  await expect(volume).toHaveText('450 mL');
  await units.getByRole('button', { name: 'L', exact: true }).click();
  await slider.press('ArrowRight');
  await expect(volume).toHaveText('0.46 L');
  await page.getByRole('button', { name: 'Reset brew volume' }).click();
  await expect(volume).toHaveText('450 mL');

  const tapTargets = [
    dropper,
    straightTip,
    tipGroup.getByRole('button', { name: 'Round', exact: true }),
    page.getByRole('textbox', { name: 'Straight tip measured drops' }),
    page.getByRole('textbox', { name: 'Straight tip water weight in grams' }),
    page.getByTestId('lotus-bottle-volume-100'),
    units.getByRole('button', { name: 'mL', exact: true }),
    page.getByRole('button', { name: 'Reset brew volume' }),
    slider,
  ];
  for (const target of tapTargets) {
    const box = await target.boundingBox();
    expect(box?.height ?? 0, `${await target.getAttribute('aria-label') ?? await target.textContent()} tap height`).toBeGreaterThanOrEqual(40);
  }

  const documentWidth = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(documentWidth.scroll, 'page should not scroll horizontally on a phone').toBeLessThanOrEqual(documentWidth.client);
});

test('keeps the Lotus selection summary below the keyboard-accessible stock choices', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const section = page.getByTestId('lotus-selected-dropper');
  const dropper = page.getByTestId('lotus-choice-magnesium');
  await expect(section.getByTestId('lotus-selected-calibration-status')).toContainText('default');
  await expect(page.getByTestId('mass-shared-calibration').locator('summary')).not.toContainText('Not calibrated');

  const mineral = page.getByTestId('lotus-selected-mineral');
  const dropperBox = await page.getByTestId('lotus-dropper-field').boundingBox();
  const mineralBox = await mineral.boundingBox();
  expect(dropperBox).not.toBeNull();
  expect(mineralBox).not.toBeNull();
  expect(mineralBox!.y).toBeGreaterThan(dropperBox!.y);

  await dropper.focus();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('lotus-choice-calcium')).toBeFocused();
});

test('keeps the optional mineral marker inside its phone-width summary', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openLotusDropsWithoutSavedCalibration(page);

  const dropper = await selectLotusDropper(page, 'bonus-epsom');
  const mineral = page.getByTestId('lotus-selected-mineral');
  await expect(mineral).toContainText('Bonus · not Lotus');

  const dropperBox = await dropper.boundingBox();
  const mineralBox = await mineral.boundingBox();
  expect(dropperBox).not.toBeNull();
  expect(mineralBox).not.toBeNull();
  expect(mineralBox!.y).toBeGreaterThan(dropperBox!.y);

  const documentWidth = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(documentWidth.scroll, 'page should not scroll horizontally on a phone').toBeLessThanOrEqual(documentWidth.client);
});

test('offers a collapsed published-recipe dosing calculator below stock preparation', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);

  const preparation = page.getByTestId('lotus-stock-preparation-section');
  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await expect(panel).toBeVisible();
  await expect(panel.locator('summary')).toContainText('Dose a published Lotus recipe');
  await expect(panel).not.toHaveAttribute('open', '');

  const preparationBox = await preparation.boundingBox();
  const panelBox = await panel.boundingBox();
  expect(preparationBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(panelBox!.y).toBeGreaterThan(preparationBox!.y);

  await panel.locator('summary').click();
  const selector = panel.getByRole('combobox', { name: 'Published Lotus recipe' });
  await expect(selector).toHaveValue('');
  await expect(selector.locator('option')).toHaveCount(8);
  await expect(panel.getByTestId('lotus-recipe-dose-results')).toHaveCount(0);

  await selectStyle(page, 'Straight');
  await selector.selectOption('lotus-simple-and-sweet');
  await expect(panel.getByTestId('lotus-recipe-dose-results')).toBeVisible();
  await expect(panel.getByTestId('lotus-recipe-dose-count-magnesium')).toHaveText('3 drops');
  await expect(panel.getByTestId('lotus-recipe-dose-count-calcium')).toHaveText('6 drops');
  await expect(panel.getByTestId('lotus-recipe-dose-count-potassium')).toHaveText('3 drops');
  await expect(panel.getByTestId('lotus-recipe-dose-count-sodium')).toHaveText('5 drops');
  await expect(panel).toContainText('Watermancer estimate for DIY stocks');
  await expect(panel.getByRole('link', { name: 'Lotus instructions' }))
    .toHaveAttribute('href', 'https://lotuscoffeeproducts.com/pages/product-instructions');
});

test('recalculates Lotus recipe counts for brew volume and saved tip calibration', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await selectStyle(page, 'Straight');

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  await panel.getByRole('combobox', { name: 'Published Lotus recipe' })
    .selectOption('lotus-simple-and-sweet');

  const magnesiumCount = page.getByTestId('lotus-recipe-dose-count-magnesium');
  const calciumCount = page.getByTestId('lotus-recipe-dose-count-calcium');
  const potassiumCount = page.getByTestId('lotus-recipe-dose-count-potassium');
  const sodiumCount = page.getByTestId('lotus-recipe-dose-count-sodium');
  await expect(magnesiumCount).toHaveText('3 drops');
  await expect(panel).toContainText('Lotus reference estimate');

  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('5');
  await expect(page.getByTestId('lotus-recipe-dose-basis-magnesium')).toHaveText('Water calibration');
  await expect(magnesiumCount).toHaveText('2 drops');
  await expect(calciumCount).toHaveText('5 drops');
  await expect(potassiumCount).toHaveText('2 drops');
  await expect(sodiumCount).toHaveText('4 drops');

  const slider = page.getByRole('slider', { name: 'Final brewing water volume' });
  await slider.evaluate((element: HTMLInputElement) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(element, '900');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText('900 mL');
  await expect(magnesiumCount).toHaveText('5 drops');
  await expect(calciumCount).toHaveText('10 drops');
  await expect(potassiumCount).toHaveText('5 drops');
  await expect(sodiumCount).toHaveText('8 drops');
});

test('keeps published Lotus recipe counts unchanged when bottle volume changes', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await selectStyle(page, 'Straight');
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');

  const bottle60 = page.getByTestId('lotus-bottle-volume-60');
  const bottle100 = page.getByTestId('lotus-bottle-volume-100');
  await bottle100.click();
  const saltMass = page.getByTestId('lotus-stock-salt-mass');
  await expect(saltMass).toBeVisible();

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  const recipeSelector = panel.getByRole('combobox', { name: 'Published Lotus recipe' });
  const recipeIds = await recipeSelector.locator('option').evaluateAll(options =>
    options.map(option => (option as HTMLOptionElement).value).filter(Boolean),
  );
  expect(recipeIds.length, 'the published recipe list should not be empty').toBeGreaterThan(0);

  const doseCountIds = ['magnesium', 'calcium', 'potassium', 'sodium'] as const;
  const saltMassBefore = await saltMass.innerText();
  const brewVolumeBefore = await page.getByTestId('lotus-brew-volume-value').innerText();

  for (const recipeId of recipeIds) {
    await recipeSelector.selectOption(recipeId);
    const countsBefore = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));

    await bottle60.click();
    await expect(saltMass).not.toHaveText(saltMassBefore);
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText(brewVolumeBefore);

    const countsAfter = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));
    expect(countsAfter, `${recipeId} drop counts should not depend on finished stock mass`)
      .toEqual(countsBefore);

    await bottle100.click();
    await expect(saltMass).toHaveText(saltMassBefore);
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText(brewVolumeBefore);
  }
});

test('keeps published Lotus recipe counts unchanged with Round tips when bottle volume changes', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await selectStyle(page, 'Round');

  const roundStyle = page.getByRole('group', { name: 'Lotus dropper tip style' })
    .getByRole('button', { name: 'Round', exact: true });
  const roundDrops = page.getByRole('textbox', { name: 'Round tip measured drops' });
  const roundWeight = page.getByRole('textbox', { name: 'Round tip water weight in grams' });
  await roundDrops.fill('60');
  await roundWeight.fill('5');
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('measured');

  const bottle60 = page.getByTestId('lotus-bottle-volume-60');
  const bottle100 = page.getByTestId('lotus-bottle-volume-100');
  await bottle100.click();
  const saltMass = page.getByTestId('lotus-stock-salt-mass');
  await expect(saltMass).toBeVisible();

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  const recipeSelector = panel.getByRole('combobox', { name: 'Published Lotus recipe' });
  const recipeIds = await recipeSelector.locator('option').evaluateAll(options =>
    options.map(option => (option as HTMLOptionElement).value).filter(Boolean),
  );
  expect(recipeIds.length, 'the published recipe list should not be empty').toBeGreaterThan(0);

  const doseCountIds = ['magnesium', 'calcium', 'potassium', 'sodium'] as const;
  const saltMassBefore = await saltMass.innerText();
  const brewVolumeBefore = await page.getByTestId('lotus-brew-volume-value').innerText();

  for (const recipeId of recipeIds) {
    await recipeSelector.selectOption(recipeId);
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');
    const countsBefore = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));

    await bottle60.click();
    await expect(saltMass).not.toHaveText(saltMassBefore);
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText(brewVolumeBefore);
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');

    const countsAfter = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));
    expect(countsAfter, `${recipeId} Round-tip drop counts should not depend on finished stock mass`)
      .toEqual(countsBefore);

    await bottle100.click();
    await expect(saltMass).toHaveText(saltMassBefore);
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText(brewVolumeBefore);
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');
  }
});

test('scales every published Lotus recipe with a fixed Round-tip calibration', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await selectStyle(page, 'Round');

  const tipGroup = page.getByRole('group', { name: 'Lotus dropper tip style' });
  const roundStyle = tipGroup.getByRole('button', { name: 'Round', exact: true });
  const roundDrops = page.getByRole('textbox', { name: 'Round tip measured drops' });
  const roundWeight = page.getByRole('textbox', { name: 'Round tip water weight in grams' });
  await roundDrops.fill('60');
  await roundWeight.fill('5');
  await expect(page.getByTestId('lotus-selected-calibration-status')).toContainText('measured');

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  const recipeSelector = panel.getByRole('combobox', { name: 'Published Lotus recipe' });
  const recipeIds = await recipeSelector.locator('option').evaluateAll(options =>
    options.map(option => (option as HTMLOptionElement).value).filter(Boolean),
  );
  const expectedCounts: Record<string, { baseline: readonly string[]; doubled: readonly string[] }> = {
    'lotus-light-and-bright': {
      baseline: ['0 drops', '3 drops', '2 drops', '0 drops'],
      doubled: ['0 drops', '6 drops', '5 drops', '0 drops'],
    },
    'lotus-simple-and-sweet': {
      baseline: ['1 drops', '3 drops', '1 drops', '2 drops'],
      doubled: ['3 drops', '6 drops', '3 drops', '5 drops'],
    },
    'lotus-light-and-bright-espresso': {
      baseline: ['1 drops', '0 drops', '4 drops', '0 drops'],
      doubled: ['2 drops', '0 drops', '9 drops', '0 drops'],
    },
    'lotus-simple-and-sweet-espresso': {
      baseline: ['1 drops', '0 drops', '0 drops', '5 drops'],
      doubled: ['2 drops', '0 drops', '0 drops', '11 drops'],
    },
    'lotus-bright-and-juicy': {
      baseline: ['2 drops', '2 drops', '1 drops', '1 drops'],
      doubled: ['3 drops', '3 drops', '2 drops', '2 drops'],
    },
    'lotus-raos-recipe': {
      baseline: ['2 drops', '2 drops', '1 drops', '1 drops'],
      doubled: ['3 drops', '4 drops', '2 drops', '2 drops'],
    },
    'lotus-ultra-light': {
      baseline: ['1 drops', '1 drops', '1 drops', '0 drops'],
      doubled: ['1 drops', '2 drops', '2 drops', '0 drops'],
    },
  };
  expect(recipeIds, 'the test should cover every published Lotus recipe')
    .toEqual(Object.keys(expectedCounts));

  const volumeSlider = page.getByRole('slider', { name: 'Final brewing water volume' });
  const doseCountIds = ['magnesium', 'calcium', 'potassium', 'sodium'] as const;

  for (const recipeId of recipeIds) {
    await recipeSelector.selectOption(recipeId);
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText('450 mL');
    for (const id of doseCountIds) {
      await expect(page.getByTestId(`lotus-recipe-dose-basis-${id}`))
        .toHaveText('Water calibration');
    }
    const baseline = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));
    expect(baseline, `${recipeId} Round-tip counts at 450 mL`)
      .toEqual(expectedCounts[recipeId].baseline);

    await volumeSlider.evaluate((element: HTMLInputElement) => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setValue?.call(element, '900');
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText('900 mL');
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');
    for (const id of doseCountIds) {
      await expect(page.getByTestId(`lotus-recipe-dose-basis-${id}`))
        .toHaveText('Water calibration');
    }
    const doubled = await Promise.all(doseCountIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));
    expect(doubled, `${recipeId} Round-tip counts at 900 mL`)
      .toEqual(expectedCounts[recipeId].doubled);

    await page.getByRole('button', { name: 'Reset brew volume' }).click();
    await expect(page.getByTestId('lotus-brew-volume-value')).toHaveText('450 mL');
    await expect(roundStyle).toHaveAttribute('aria-pressed', 'true');
    await expect(roundDrops).toHaveValue('60');
    await expect(roundWeight).toHaveValue('5');
  }
});

test('uses and restores a separate finished-stock drop measurement for each stock', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await selectStyle(page, 'Straight');

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  await panel.getByRole('combobox', { name: 'Published Lotus recipe' })
    .selectOption('lotus-simple-and-sweet');
  await expect(page.getByTestId('lotus-recipe-dose-basis-magnesium'))
    .toHaveText('Lotus reference estimate');

  const magnesiumDrops = page.getByRole('textbox', { name: 'Magnesium stock measured drops' });
  const magnesiumWeight = page.getByRole('textbox', { name: 'Magnesium stock measured weight in grams' });
  await page.getByTestId('lotus-stock-drop-measurement').locator('summary').click();
  await magnesiumDrops.fill('10');
  await magnesiumWeight.fill('2');
  await expect(page.getByTestId('lotus-stock-measurement-status'))
    .toContainText('0.2000 g/drop');
  await expect(page.getByTestId('lotus-recipe-dose-basis-magnesium'))
    .toHaveText('Finished-stock measurement');
  await expect(page.getByTestId('lotus-recipe-dose-count-magnesium')).toHaveText('1 drops');

  await selectLotusDropper(page, 'calcium');
  await page.getByRole('textbox', { name: 'Calcium stock measured drops' }).fill('10');
  await page.getByRole('textbox', { name: 'Calcium stock measured weight in grams' }).fill('2');
  await expect(page.getByTestId('lotus-recipe-dose-basis-calcium'))
    .toHaveText('Finished-stock measurement');

  await selectLotusDropper(page, 'magnesium');
  await expect(magnesiumDrops).toHaveValue('10');
  await expect(magnesiumWeight).toHaveValue('2');
  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await page.getByTestId('lotus-stock-drop-measurement').locator('summary').click();
  await expect(page.getByRole('textbox', { name: 'Magnesium stock measured drops' })).toHaveValue('10');
  await expect(page.getByRole('textbox', { name: 'Magnesium stock measured weight in grams' })).toHaveValue('2');
  await page.getByTestId('lotus-recipe-dose-panel').locator('summary').click();
  await page.getByRole('combobox', { name: 'Published Lotus recipe' })
    .selectOption('lotus-simple-and-sweet');
  await expect(page.getByTestId('lotus-recipe-dose-basis-magnesium'))
    .toHaveText('Finished-stock measurement');
});

test('uses each measured stock drop mass across all published Lotus recipes', async ({ page }) => {
  await openLotusDropsWithoutSavedCalibration(page);
  await page.getByTestId('lotus-stock-drop-measurement').locator('summary').click();
  await selectStyle(page, 'Straight');

  const measurements = [
    { id: 'magnesium', drops: '100', weight: '1' },
    { id: 'calcium', drops: '100', weight: '2' },
    { id: 'potassium', drops: '100', weight: '3' },
    { id: 'sodium', drops: '100', weight: '4' },
  ] as const;
  for (const measurement of measurements) {
    await selectLotusDropper(page, measurement.id);
    await page.getByRole('textbox', { name: `${measurement.id[0].toUpperCase()}${measurement.id.slice(1)} stock measured drops` })
      .fill(measurement.drops);
    await page.getByRole('textbox', { name: `${measurement.id[0].toUpperCase()}${measurement.id.slice(1)} stock measured weight in grams` })
      .fill(measurement.weight);
  }

  const measurementsBeforeRecipeChanges = await page.evaluate(() =>
    localStorage.getItem('coffee-water-diy-concentrate-inputs'),
  );
  expect(measurementsBeforeRecipeChanges).not.toBeNull();

  const panel = page.getByTestId('lotus-recipe-dose-panel');
  await panel.locator('summary').click();
  const recipeSelector = panel.getByRole('combobox', { name: 'Published Lotus recipe' });
  const recipeIds = await recipeSelector.locator('option').evaluateAll(options =>
    options.map(option => (option as HTMLOptionElement).value).filter(Boolean),
  );
  const expectedCounts: Record<string, readonly [string, string, string, string]> = {
    'lotus-light-and-bright': ['0 drops', '12 drops', '7 drops', '0 drops'],
    'lotus-simple-and-sweet': ['12 drops', '12 drops', '4 drops', '5 drops'],
    'lotus-light-and-bright-espresso': ['8 drops', '0 drops', '12 drops', '0 drops'],
    'lotus-simple-and-sweet-espresso': ['8 drops', '0 drops', '0 drops', '11 drops'],
    'lotus-bright-and-juicy': ['14 drops', '7 drops', '2 drops', '2 drops'],
    'lotus-raos-recipe': ['13 drops', '8 drops', '2 drops', '2 drops'],
    'lotus-ultra-light': ['6 drops', '4 drops', '3 drops', '0 drops'],
  };
  expect(recipeIds, 'the fixture should cover every published Lotus recipe')
    .toEqual(Object.keys(expectedCounts));
  const stockIds = ['magnesium', 'calcium', 'potassium', 'sodium'] as const;
  for (const recipeId of recipeIds) {
    await recipeSelector.selectOption(recipeId);
    await expect.poll(() => page.evaluate(() =>
      localStorage.getItem('coffee-water-diy-concentrate-inputs'),
    )).toBe(measurementsBeforeRecipeChanges);
    for (const id of stockIds) {
      await expect(page.getByTestId(`lotus-recipe-dose-basis-${id}`))
        .toHaveText('Finished-stock measurement');
    }
    const counts = await Promise.all(stockIds.map(id =>
      page.getByTestId(`lotus-recipe-dose-count-${id}`).innerText(),
    ));
    expect(counts, `${recipeId} should use each stock's own measured drop mass`)
      .toEqual(expectedCounts[recipeId]);
  }
});
