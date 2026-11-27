import { expect, test } from '@playwright/test';

async function openAppWithoutFirstRunTours(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
  });
  await page.goto('/');
}

async function chooseApaxRecipe(page: import('@playwright/test').Page, recipeId: string) {
  const tile = page.getByTestId(`apax-recipe-choice-${recipeId.replace('apax-lab-', '')}`);
  await tile.click();
  return tile;
}

test('builds an Apax-inspired concentrate with recipe-specific bottle volume and strength', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();

  const apaxCard = page.getByTestId('concentrate-goal-apax');
  await expect(apaxCard).toBeVisible();
  await apaxCard.click();

  await expect(page.getByTestId('concentrate-shared-title-row')).toContainText('Apax Lab');
  await expect(page.getByTestId('apax-reconstruction-note')).toHaveCount(0);
  await expect(page.getByText('Inspired by popular commercial concentrates', { exact: false })).toHaveCount(0);
  await expect(page.getByTestId('apax-recipe-choice-tonik')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('apax-bottle')).toContainText('Tonik');
  await expect(page.getByTestId('apax-bottle')).toContainText('Magnesium Chloride');
  await expect(page.getByTestId('apax-bottle')).toContainText('Calcium Chloride');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).not.toContainText('anhydrous cross-check');
  await expect(page.getByTestId('apax-strength')).toContainText('Concentrate strength');
  await expect(page.getByTestId('apax-strength')).toContainText('GH · concentrate');
  await expect(page.getByTestId('apax-strength')).not.toContainText('10× the recipe concentration');
  await expect(page.getByTestId('apax-rule-picked-legend')).toHaveCount(0);
  const chalkWarning = page.getByTestId('apax-chalk-warning');
  await expect(chalkWarning).toContainText('Chalk can form in this bottle');
  await expect(chalkWarning).toContainText('These copies are expected to settle some chalk');
  await expect(chalkWarning).toContainText('only about');
  await expect(page.getByTestId('apax-bottle')).not.toContainText('A little chalk may settle');
  await expect(page.getByTestId('apax-strength-gh')).toContainText('GH');
  await expect(page.getByTestId('apax-strength-kh')).toContainText('KH');
  await expect(page.getByTestId('apax-strength-tds')).toContainText('TDS');

  const bottle60 = page.getByTestId('apax-bottle-volume-60');
  const bottle100 = page.getByTestId('apax-bottle-volume-100');
  await expect(bottle60).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toContainText('1,973.0 mg');
  await bottle100.click();
  await expect(bottle100).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toContainText('3,288.4 mg');
  await expect(page.getByTestId('apax-reference-dose')).toContainText('3 g/L reference dose');

  await chooseApaxRecipe(page, 'apax-lab-lylac');
  await expect(page.getByTestId('apax-bottle')).toContainText('Lylac');
  await expect(page.getByTestId('apax-ingredient-mgso4')).toBeVisible();

  await chooseApaxRecipe(page, 'apax-lab-konflux');
  const bottle = page.getByTestId('apax-bottle');
  await expect(bottle.getByTestId('apax-ingredient-silica')).toContainText('35 drops at 12.5 mg SiO₂/drop');
  await expect(bottle.getByTestId('apax-ingredient-silica')).toContainText('437.5 mg');
  await expect(page.getByTestId('apax-strength-tds')).toContainText('25,400');
  await expect(page.getByTestId('apax-strength-tds-including-silica')).toContainText('29,775');
  const ingredientOrder = await bottle.locator('[data-testid^="apax-ingredient-"]')
    .evaluateAll(elements => elements.map(element => element.getAttribute('data-testid')));
  expect(ingredientOrder).toEqual([
    'apax-ingredient-cacl2',
    'apax-ingredient-kcl',
    'apax-ingredient-nacl',
    'apax-ingredient-silica',
    'apax-ingredient-khco3',
    'apax-ingredient-nahco3',
  ]);
  await page.getByTestId('apax-bottle-volume-custom').click();
  await page.getByTestId('apax-custom-bottle-volume-input').fill('75');
  await expect(bottle.getByTestId('apax-ingredient-silica')).toContainText('328.1 mg');
  await expect(bottle.getByTestId('apax-ingredient-silica')).toContainText('26.25 drops');
});

test('shows the chalk warning on Apax Tonik, Jamm, and Konflux bottles', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  for (const recipe of ['tonik', 'jamm', 'konflux']) {
    await chooseApaxRecipe(page, `apax-lab-${recipe}`);
    const warning = page.getByTestId('apax-chalk-warning');
    await expect(warning).toContainText('Chalk can form in this bottle');
    await expect(warning).toContainText('These copies are expected to settle some chalk');
    await expect(warning).toContainText('Shake before each dose');
  }
});

test('shows density-based Apax weigh steps and saves the editable Konflux silica drop amount', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('apax-bottle-volume-100').click();
  await expect(page.getByTestId('apax-target-fill-weight')).toHaveText('Target fill weight · 101.9 g');

  await chooseApaxRecipe(page, 'apax-lab-konflux');
  const silicaDose = page.getByTestId('apax-silica-mg-per-drop');
  await expect(silicaDose).toHaveValue('12.5');
  await silicaDose.fill('25');
  await expect(page.getByTestId('apax-ingredient-silica')).toContainText('17.5 drops at 25 mg SiO₂/drop');

  const preparation = page.getByTestId('apax-preparation-card');
  const steps = preparation.getByRole('listitem');
  await expect(steps.nth(0)).toContainText('tare');
  await expect(steps.nth(1)).toContainText('80%');
  await expect(steps.nth(2)).toContainText('Calcium Chloride');
  await expect(steps.nth(3)).toContainText('Potassium Chloride');
  await expect(steps.nth(4)).toContainText('Sodium Chloride');
  await expect(steps.nth(5)).toContainText('Potassium Bicarbonate');
  await expect(steps.nth(6)).toContainText('Sodium Bicarbonate');
  await expect(steps.nth(7)).toContainText('17.5 drops of Eidon Ionic Minerals Silica');
  await expect(steps.nth(8)).toContainText('101.5 g');
  await expect(steps.nth(9)).toContainText('Pray it all dissolves');
  // The frog is a small inline emote at the end of the prayer step.
  await expect(steps.nth(9).getByRole('img', { name: 'Praying frog' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save Apax preparation as JPG' })).toBeVisible();

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await expect(page.getByTestId('apax-silica-mg-per-drop')).toHaveValue('25');
});

test('supports a validated custom Apax bottle size while preserving its fixed-strength mix', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('apax-mix-water-volume').fill('1000');

  await page.getByTestId('apax-details-section').locator(':scope > summary').click();
  const perDrop = page.getByTestId('apax-per-drop-results');
  const perDropValue = perDrop.locator('div.flex.flex-wrap.items-center.justify-between > strong');
  const perDropBefore = await perDropValue.textContent();
  const perDropDetails = page.getByTestId('apax-per-drop-ion-breakdown');
  await perDropDetails.locator('summary').click();
  const ionRows = page.getByTestId('apax-per-drop-ion-rows');
  const ionsBefore = await ionRows.evaluate(element => element.textContent);
  const mixer = page.getByTestId('apax-concentrate-mixer');
  const tonikDrops = mixer.getByTestId('apax-mix-drop-count-apax-lab-tonik');
  await tonikDrops.fill('1');
  const mixedStrength = mixer.getByTestId('apax-mixed-strength');
  const mixedBefore = await mixedStrength.evaluate(element => element.textContent);

  await page.getByTestId('apax-bottle-volume-custom').click();
  const customVolume = page.getByTestId('apax-custom-bottle-volume-input');
  await customVolume.fill('120');

  await expect(page.getByTestId('apax-bottle-volume-custom')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('apax-bottle')).toContainText('120 mL bottle');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toContainText('3,946.1 mg');
  expect(await perDropValue.textContent()).toBe(perDropBefore);
  expect(await ionRows.evaluate(element => element.textContent)).toBe(ionsBefore);
  expect(await mixedStrength.evaluate(element => element.textContent)).toBe(mixedBefore);

  await customVolume.fill('501');
  await expect(page.getByTestId('apax-custom-bottle-volume-error')).toContainText('Enter a whole number from 10 to 500 mL.');
  await expect(page.getByTestId('apax-bottle')).toContainText('120 mL bottle');
});

test('accepts a default Apax rate without saving it as a measured calibration', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  const warning = page.getByTestId('apax-calibration-warning');
  await expect(warning).toBeVisible();
  const calibrationCard = page.getByTestId('apax-dropper-calibration');
  await expect(calibrationCard).toHaveAttribute('open', '');
  await page.getByTestId('apax-use-default').click();

  await expect(calibrationCard).not.toHaveAttribute('open', '');
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('apax-selected-calibration-status'))
    .toContainText('Straight tip · 20.0 drops/mL · default');
  await expect(page.getByTestId('apax-bottle')).toContainText('Weigh each ingredient, then add water');
  await expect(page.getByTestId('apax-chalk-warning')).toContainText('Shake before each dose');
  await calibrationCard.locator('summary').click();
  await expect(calibrationCard).toHaveAttribute('open', '');
  await expect(page.getByRole('textbox', { name: 'Straight tip measured drops' })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Straight tip water weight in grams' })).toHaveValue('');

  await page.getByRole('group', { name: 'Apax dropper tip style' }).getByRole('button', { name: 'round' }).click();
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('apax-selected-calibration-status')).toContainText('Round tip');
  await expect(page.getByTestId('apax-selected-calibration-status')).toContainText('default');
  await page.getByTestId('apax-use-default').click();
  await expect(calibrationCard).not.toHaveAttribute('open', '');
  await expect(page.getByTestId('apax-selected-calibration-status')).toContainText('default');
});

test('updates the 3 g reference drop count from the selected measured calibration', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('50');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('2');
  await expect(page.getByTestId('apax-selected-calibration-status')).toContainText('25.0 drops/mL');
  await expect(page.getByTestId('apax-reference-dose')).toContainText('73.6 drops');
});

test('collapses Apax dropper setup while keeping its active rate visible', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  const setup = page.getByTestId('apax-dropper-setup');
  const summary = setup.locator(':scope > summary');
  const status = page.getByTestId('apax-selected-calibration-status');
  const tipStyle = page.getByRole('group', { name: 'Apax dropper tip style' });

  await expect(setup).toHaveAttribute('open', '');
  await expect(status).toContainText('Straight tip · 20.0 drops/mL · default');
  await expect(tipStyle).toBeVisible();
  await summary.click();
  await expect(setup).not.toHaveAttribute('open', '');
  await expect(status).toBeVisible();
  await expect(status).toContainText('Straight tip · 20.0 drops/mL · default');
  await expect(tipStyle).toBeHidden();
  await summary.click();
  await expect(setup).toHaveAttribute('open', '');
  await expect(tipStyle).toBeVisible();
});

test('keeps Konflux silica out of per-drop and blended-mix TDS', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('50');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('2');
  await chooseApaxRecipe(page, 'apax-lab-konflux');
  await page.getByTestId('apax-mix-water-volume').fill('1000');
  await page.getByTestId('apax-mix-drop-count-apax-lab-konflux').fill('74');
  await page.getByTestId('apax-details-section').locator(':scope > summary').click();
  await expect(page.getByTestId('apax-per-drop-results')).toContainText('1.016 mg/L added per drop');
  const results = page.getByTestId('apax-mixed-strength').locator(':scope > div');
  await expect(results.nth(0)).toContainText('21.1');
  await expect(results.nth(1)).toContainText('11.2');
  await expect(results.nth(2)).toContainText('75.2');
  await page.getByTestId('apax-per-drop-ion-breakdown').locator('summary').click();
  await expect(page.getByTestId('apax-per-drop-silica')).toContainText('0.175 mg/drop · not counted in TDS');
  await expect(page.getByTestId('concentrate-ion-breakdown')).toHaveAttribute('open', ''); // opens by itself once drops are added
  await expect(page.getByTestId('apax-mixed-silica')).toContainText('13.0 mg/L · not counted in TDS');
  await page.getByTestId('apax-mix-drop-count-apax-lab-tonik').fill('10');
  await expect(results.nth(2)).toContainText('86.5');
  await expect(page.getByTestId('apax-mixed-silica')).toContainText('13.0 mg/L');
});

test('adjusts each Apax mixer dose with bounded plus and minus controls', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  const mixer = page.getByTestId('apax-concentrate-mixer');
  const tonikDrops = mixer.getByTestId('apax-mix-drop-count-apax-lab-tonik');
  await expect(tonikDrops).toHaveValue('0');

  await mixer.getByRole('button', { name: 'Increase drops of Tonik' }).click();
  await expect(tonikDrops).toHaveValue('1');
  await mixer.getByRole('button', { name: 'Decrease drops of Tonik' }).click();
  await expect(tonikDrops).toHaveValue('0');
  await mixer.getByRole('button', { name: 'Decrease drops of Tonik' }).click();
  await expect(tonikDrops).toHaveValue('0');
});

test('centres each Apax mixer dose value between its stepper buttons on desktop and mobile', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  const mixer = page.getByTestId('apax-concentrate-mixer');
  const tonikDose = mixer.getByRole('group', { name: 'Dose of Tonik' });
  const tonikDrops = tonikDose.getByTestId('apax-mix-drop-count-apax-lab-tonik');
  // The Concentrates tab loads on demand, so wait for the mixer before measuring it.
  await expect(tonikDrops).toBeVisible();

  for (const viewport of [{ width: 375, height: 812 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(viewport);
    const centers = await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>(
        '[data-testid="apax-mix-drop-count-apax-lab-tonik"]',
      );
      const minus = document.querySelector<HTMLButtonElement>(
        'button[aria-label="Decrease drops of Tonik"]',
      );
      const plus = document.querySelector<HTMLButtonElement>(
        'button[aria-label="Increase drops of Tonik"]',
      );
      if (!input || !minus || !plus) throw new Error('Apax dose stepper is missing a control');
      const centerY = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return rect.top + rect.height / 2;
      };
      return {
        input: centerY(input),
        minus: centerY(minus),
        plus: centerY(plus),
        textAlign: getComputedStyle(input).textAlign,
      };
    });

    expect(centers.textAlign).toBe('center');
    expect(Math.abs(centers.input - centers.minus)).toBeLessThanOrEqual(1);
    expect(Math.abs(centers.input - centers.plus)).toBeLessThanOrEqual(1);
  }
  await expect(tonikDrops).toBeVisible();
});

test('keeps the Apax bottle separate from a DIY recipe', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('25');
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');

  await page.getByTestId('concentrate-goal-apax').click();

  await expect(page.getByTestId('apax-recipe-choice-tonik')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('apax-bottle')).toContainText('Tonik');
  await expect(page.getByTestId('apax-ingredient-mgcl2')).toBeVisible();
  await expect(page.getByTestId('apax-ingredient-mgso4')).toHaveCount(0);
});

test('shows dropper calibration, per-drop ions, and a mixer for Apax bottles', async ({ page }) => {
  await openAppWithoutFirstRunTours(page);
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();

  const warning = page.getByTestId('apax-calibration-warning');
  await expect(warning).toContainText('Calibrate your dropper');
  await expect(warning).toContainText('Straight tip');
  await expect(warning).toContainText('20.0 drops/mL');
  await expect(warning).toContainText('default');

  const details = page.getByTestId('apax-dropper-calibration');
  if (!await details.evaluate(element => (element as HTMLDetailsElement).open)) {
    await details.locator('summary').click();
  }
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('6.25');
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('apax-selected-calibration-status'))
    .toContainText('Straight tip · 16.0 drops/mL · measured');

  await page.getByRole('group', { name: 'Apax dropper tip style' }).getByRole('button', { name: 'round' }).click();
  await expect(warning).toHaveCount(0);
  await expect(page.getByTestId('apax-selected-calibration-status')).toContainText('default');
  await page.getByRole('group', { name: 'Apax dropper tip style' }).getByRole('button', { name: 'straight' }).click();

  await page.getByTestId('apax-mix-water-volume').fill('1000');
  await page.getByTestId('apax-details-section').locator(':scope > summary').click();
  await expect(page.getByTestId('apax-per-drop-results')).toContainText('per drop');
  const perDropValueMatch = (await page.getByTestId('apax-per-drop-results').innerText())
    .match(/([\d,.]+) mg\/L added per drop/);
  expect(perDropValueMatch).not.toBeNull();
  const perDropDetails = page.getByTestId('apax-per-drop-ion-breakdown');
  await expect(perDropDetails).not.toHaveAttribute('open', '');
  await perDropDetails.locator('summary').click();
  await expect(page.getByTestId('apax-per-drop-ion-rows')).toContainText('Magnesium');
  await expect(page.getByTestId('apax-per-drop-ion-rows')).toContainText(/\d+(\.\d+)? mg\/drop/);
  await expect(page.getByTestId('apax-strength-gh')).toContainText('concentrate');
  await expect(page.getByTestId('apax-strength-kh')).toContainText('concentrate');
  await expect(page.getByTestId('apax-strength-tds')).toContainText('concentrate');

  const mixer = page.getByTestId('apax-concentrate-mixer');
  await expect(mixer).toContainText('Brewing water');
  const tonikDrops = mixer.getByTestId('apax-mix-drop-count-apax-lab-tonik');
  const jammDrops = mixer.getByTestId('apax-mix-drop-count-apax-lab-jamm');
  await expect(tonikDrops).toHaveValue('0');
  await tonikDrops.fill('1');
  await expect(mixer.getByTestId('apax-mixed-strength'))
    .toContainText(`${perDropValueMatch![1]} mg/L`);
  await jammDrops.fill('5');
  const mixedBreakdown = mixer.getByTestId('apax-mixed-ion-breakdown');
  await expect(page.getByTestId('concentrate-ion-breakdown')).toHaveAttribute('open', ''); // opens by itself once drops are added
  await expect(mixedBreakdown).toContainText('Magnesium');
  await expect(mixer.getByTestId('apax-mixed-strength')).toContainText('finished mix');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);
});
