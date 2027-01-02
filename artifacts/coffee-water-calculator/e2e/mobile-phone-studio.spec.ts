import { expect, test, type Locator, type Page } from '@playwright/test';

// The phone studio (src/phone): the same calculator as the full site's Alchemist mode, laid out for thumbs.
// The shared test setup opts phones into the full site, so these tests ask for the phone view by address.

async function openStudio(page: Page) {
  await page.goto('/?view=phone');
  await expect(page.getByTestId('phone-studio')).toBeVisible();
}

async function pickRecipe(page: Page, label: string) {
  await page.getByTestId('phone-recipe-button').tap();
  const library = page.getByTestId('phone-library');
  await expect(library).toBeVisible();
  await library.getByTestId('phone-library-search').fill(label);
  await library.getByTestId('phone-library-option').filter({ hasText: label }).first().tap();
  await expect(library).toBeHidden();
}

async function holdTouch(page: Page, target: Locator, durationMs: number) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  expect(box).not.toBeNull();
  const session = await page.context().newCDPSession(page);
  try {
    const point = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2, id: 1 };
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await page.waitForTimeout(durationMs);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await session.detach();
  }
}

const reading = (page: Page, id: 'gh' | 'kh' | 'tds') => page.getByTestId(`phone-${id}`);

/** A stepper's number as its label reads it ("…: 21 mg. Tap to type."), free of the rolling animation. */
async function stepperNumber(value: Locator): Promise<number> {
  const match = (await value.getAttribute('aria-label'))?.match(/: ([\d.]+) \w+\. Tap to type\.$/);
  return match ? Number(match[1]) : Number.NaN;
}

test('a recipe shows its salts, scale weights and live readings', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');

  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Kimoi Water');
  await expect(reading(page, 'gh')).toHaveText('25.0');
  await expect(reading(page, 'kh')).toHaveText('10.0');
  // Salts count in mg for the 1 L batch by default. 9.51 mg/L of anhydrous MgCl₂, weighed as the
  // hexahydrate: 9.51 × 203.301 / 95.205 = 20.3 mg.
  const mgcl2 = page.getByTestId('phone-salt-mgcl2-target-value');
  await expect(page.getByTestId('phone-salt-unit-mg')).toHaveAttribute('aria-pressed', 'true');
  await expect(mgcl2).toHaveAttribute('aria-label', /: 20\.3 mg\./);
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('20.3 mg');

  // A tap goes to the next whole mg, then 1 mg at a time.
  await page.getByTestId('phone-salt-mgcl2-target-plus').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 21 mg\./);
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('21.0 mg');
  await page.getByTestId('phone-salt-mgcl2-target-plus').tap();
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('22.0 mg');
  await page.getByTestId('phone-salt-mgcl2-target-minus').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 21 mg\./);
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('21.0 mg');
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Custom recipe');
  await expect(reading(page, 'gh')).not.toHaveText('25.0');

  // ppm counts mg/L of the dry salt instead, 1 per tap: 21 mg is 9.83 mg/L, then 10 and 11.
  await page.getByTestId('phone-salt-unit-ppm').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 9\.83 ppm\./);
  await page.getByTestId('phone-salt-mgcl2-target-plus').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 10 ppm\./);
  await page.getByTestId('phone-salt-mgcl2-target-plus').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 11 ppm\./);

  // Typing replaces the amount, in the unit showing.
  await mgcl2.tap();
  const input = page.getByTestId('phone-salt-mgcl2-target-input');
  await input.fill('20');
  await input.press('Enter');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('42.7 mg');
  await page.getByTestId('phone-salt-unit-mg').tap();
  await expect(mgcl2).toHaveAttribute('aria-label', /: 42\.7 mg\./);
  await mgcl2.tap();
  await input.fill('30');
  await input.press('Enter');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('30.0 mg');

  // A different form changes only the weight, never the water.
  const ghBefore = await reading(page, 'gh').textContent();
  await page.getByTestId('phone-salt-cacl2-form').tap();
  await page.getByTestId('phone-form-sheet').getByRole('button', { name: /Anhydrous/ }).tap();
  await expect(page.getByTestId('phone-salt-cacl2-weigh')).toHaveText('11.1 mg');
  await expect(reading(page, 'gh')).toHaveText(ghBefore ?? '');
});

test('holding plus or minus keeps stepping by 1, speeding up to a steady top speed', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('phone-add-salt').tap();
  await page.getByTestId('phone-add-salt-mgso4').tap();
  await expect(page.getByTestId('phone-salt-mgso4')).toBeVisible();
  const mgso4 = page.getByTestId('phone-salt-mgso4-target-value');

  // About a second held: a few whole mg, starting slowly.
  await holdTouch(page, page.getByTestId('phone-salt-mgso4-target-plus'), 1100);
  const short = await stepperNumber(mgso4);
  expect(Number.isInteger(short)).toBe(true);
  expect(short).toBeGreaterThanOrEqual(2);
  expect(short).toBeLessThanOrEqual(8);

  // Four seconds held: faster, but never past 20 a second (at most 72 in the 3.6 s after the hold kicks in).
  await holdTouch(page, page.getByTestId('phone-salt-mgso4-target-plus'), 4000);
  const long = await stepperNumber(mgso4) - short;
  expect(Number.isInteger(long)).toBe(true);
  expect(long).toBeGreaterThanOrEqual(20);
  expect(long).toBeLessThanOrEqual(72);

  // Minus holds the same way, down to 0 and no further.
  await holdTouch(page, page.getByTestId('phone-salt-mgso4-target-minus'), 1100);
  const after = await stepperNumber(mgso4);
  expect(Number.isInteger(after)).toBe(true);
  expect(after).toBeLessThan(short + long);

  // Mineral water steps 1 mL a time, and holds too.
  await page.getByTestId('phone-add-water').tap();
  await page.getByTestId('phone-water-tab-reference').tap();
  await page.getByTestId('phone-reference-water').filter({ hasText: 'Glacial' }).tap();
  const water = page.getByTestId('phone-water');
  await expect(water).toHaveCount(1);
  const volume = water.locator('[data-testid$="-value"]');
  const before = await stepperNumber(volume);
  await water.locator('[data-testid$="-plus"]').tap();
  await expect.poll(() => stepperNumber(volume)).toBe(before + 1);
  await water.locator('[data-testid$="-minus"]').tap();
  await expect.poll(() => stepperNumber(volume)).toBe(before);
  await holdTouch(page, water.locator('[data-testid$="-plus"]'), 1100);
  const held = await stepperNumber(volume) - before;
  expect(Number.isInteger(held)).toBe(true);
  expect(held).toBeGreaterThanOrEqual(2);
  expect(held).toBeLessThanOrEqual(8);
  // The slider moves 1 mL at a time as well.
  await expect(water.getByRole('slider')).toHaveAttribute('step', '1');
});

test('mineral water is part of the recipe, or covers it with the switch, and the recipe card matches', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  const saltsOnly = Number(await reading(page, 'tds').textContent());
  await page.getByTestId('phone-add-water').tap();
  await page.getByTestId('phone-water-tab-reference').tap();
  await page.getByTestId('phone-reference-water').filter({ hasText: 'Glacial' }).tap();
  const water = page.getByTestId('phone-water');
  await expect(water).toHaveCount(1);

  const volume = water.locator('[data-testid$="-value"]');
  await volume.tap();
  const volumeInput = water.locator('input[inputmode="decimal"]');
  await volumeInput.fill('520');
  await volumeInput.press('Enter');
  await expect(page.getByTestId('phone-rest-water')).toContainText('480 mL');

  // By default the water is part of the recipe: the salts stay as written and the water adds to them.
  const covers = page.getByTestId('phone-water-covers');
  await expect(covers).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('20.3 mg');
  await expect(page.locator('[data-testid$="-covered"]')).toHaveCount(0);
  await expect.poll(async () => Number(await reading(page, 'tds').textContent())).toBeGreaterThan(saltsOnly);
  // …and a bigger batch takes more of the water, so the water stays the same.
  const additive = await reading(page, 'tds').textContent();
  await page.getByTestId('phone-batch-volume-plus').tap();
  await expect(page.getByTestId('phone-rest-water')).toContainText('600 mL');
  await expect(reading(page, 'tds')).toHaveText(additive ?? '');
  await page.getByTestId('phone-batch-volume-minus').tap();
  await expect(page.getByTestId('phone-rest-water')).toContainText('480 mL');

  // With the switch on, the water covers part of the recipe and the salts are cut back.
  await covers.tap();
  await expect(covers).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('phone-salt-cacl2-covered')).toBeVisible();
  await expect(page.getByTestId('phone-salt-nahco3-covered')).toBeVisible();
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('12.2 mg');
  await expect(reading(page, 'tds')).toHaveText('58.2');

  await page.getByTestId('phone-recipe-card').tap();
  const card = page.getByRole('dialog');
  await expect(card).toContainText('520 mL');
  await expect(card).toContainText('480 mL');
  await expect(card).toContainText('12.2 mg');
  await expect(card).toContainText('7.38 mg');
  await expect(card).toContainText('17.2 mg');

  // Back closes the card and stays on the page.
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('phone-studio')).toBeVisible();

  await page.getByTestId('phone-readings').tap();
  await expect(page.getByTestId('phone-overshoots')).toBeVisible();
  await expect(page.getByTestId('phone-composition-calcium')).toContainText('Water 4.8');
});

test('Daily driver keeps the owner\'s weights on top of Evian, and a change makes it your own', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('phone-recipe-button').tap();
  const library = page.getByTestId('phone-library');
  const option = library.locator('[data-testid="phone-library-option"][data-value="recipe:daily-driver"]');
  await expect(option).toContainText('40 ppm · with Evian');
  await option.tap();
  await expect(library).toBeHidden();

  await expect(page.getByTestId('phone-recipe-button')).toContainText('Signature recipe');
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Daily driver');
  // Weighed as written, not cut back for what Evian brings.
  await expect(page.getByTestId('phone-salt-mgso4-weigh')).toHaveText('11.0 mg');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('24.0 mg');
  await expect(page.getByTestId('phone-salt-nacl-weigh')).toHaveText('5.00 mg');
  await expect(page.getByTestId('phone-salt-kcl-weigh')).toHaveText('2.00 mg');
  await expect(page.locator('[data-testid$="-as-made"]')).toHaveCount(4);
  await expect(reading(page, 'gh')).toHaveText('26.7');
  await expect(reading(page, 'kh')).toHaveText('10.0');
  await expect(reading(page, 'tds')).toHaveText('40.2');
  await expect(page.getByTestId('phone-water')).toContainText('Evian');
  await expect(page.getByTestId('phone-rest-water')).toContainText('966 mL');

  // A bigger batch brings more Evian with it, so the water stays the same.
  await page.getByTestId('phone-batch-volume-plus').tap();
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('30.0 mg');
  await expect(page.getByTestId('phone-rest-water')).toContainText('1208 mL');
  await expect(reading(page, 'tds')).toHaveText('40.2');
  await page.getByTestId('phone-batch-volume-minus').tap();
  await expect(page.getByTestId('phone-rest-water')).toContainText('966 mL');

  await page.getByTestId('phone-recipe-card').tap();
  const card = page.getByRole('dialog');
  await expect(card).toContainText('34 mL');
  await expect(card).toContainText('966 mL');
  await expect(card).toContainText('11 mg');
  await expect(card).toContainText('24 mg');
  await page.goBack();
  await expect(card).toBeHidden();

  // The About note opens the master concentrate, the owner's own bottle.
  const about = page.getByTestId('phone-signature-about');
  await about.locator('summary').tap();
  await expect(about).toContainText('250 g bottle · makes 250 L');
  await page.getByTestId('phone-signature-concentrate').tap();
  await expect(page.getByTestId('phone-concentrates')).toContainText('Daily driver · master concentrate');
  await page.getByTestId('phone-tab-recipe').tap();
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Daily driver');

  // A signature recipe offers no switch: it always sits on top of its water.
  await expect(page.getByTestId('phone-water-covers')).toHaveCount(0);

  // Changing a salt makes it your own recipe, still on top of Evian: only that salt changes.
  await page.getByTestId('phone-salt-mgso4-target-plus').tap();
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Custom recipe');
  await expect(page.locator('[data-testid$="-as-made"]')).toHaveCount(0);
  await expect(page.getByTestId('phone-signature-about')).toHaveCount(0);
  await expect(page.getByTestId('phone-salt-mgso4-weigh')).toHaveText('12.0 mg');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('24.0 mg');
  await expect(page.getByTestId('phone-water-covers')).toHaveAttribute('aria-checked', 'false');
  await expect.poll(async () => Number(await reading(page, 'tds').textContent())).toBeGreaterThan(40.2);
});

test('a saved recipe keeps its water and comes back after a reload', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  await page.getByTestId('phone-add-water').tap();
  await page.getByTestId('phone-water-tab-reference').tap();
  await page.getByTestId('phone-reference-water').filter({ hasText: 'Glacial' }).tap();
  const water = page.getByTestId('phone-water');
  await water.locator('[data-testid$="-value"]').tap();
  await water.locator('input[inputmode="decimal"]').fill('300');
  await water.locator('input[inputmode="decimal"]').press('Enter');
  const tds = await reading(page, 'tds').textContent();

  await page.getByTestId('phone-save-button').tap();
  await page.getByTestId('phone-save-name').fill('Phone test recipe');
  await expect(page.getByTestId('phone-save-with-water')).toBeChecked();
  await page.getByTestId('phone-save-new').tap();
  await expect(page.getByTestId('phone-toast')).toContainText('Saved “Phone test recipe”');
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Phone test recipe');

  await page.reload();
  await expect(page.getByTestId('phone-water')).toHaveCount(0);
  await pickRecipe(page, 'Phone test recipe');
  await expect(page.getByTestId('phone-water')).toHaveCount(1);
  await expect(page.getByTestId('phone-rest-water')).toContainText('700 mL');
  await expect(reading(page, 'tds')).toHaveText(tds ?? '');

  // Editing a saved recipe offers to update it.
  await page.getByTestId('phone-salt-nacl-target-plus').tap();
  await expect(page.getByText('Edited · Phone test recipe')).toBeVisible();
  await page.getByTestId('phone-save-button').tap();
  await page.getByTestId('phone-save-update').tap();
  await expect(page.getByTestId('phone-toast')).toContainText('Updated “Phone test recipe”');

  // Deleting asks first.
  await page.getByTestId('phone-recipe-button').tap();
  await page.getByRole('button', { name: 'Delete Phone test recipe' }).tap();
  await page.getByTestId('phone-delete-recipe-confirm').tap();
  await expect(page.getByTestId('phone-library-option').filter({ hasText: 'Phone test recipe' })).toHaveCount(0);
});

test('a recipe saved before the switch existed keeps its salts cut back for its water', async ({ page }) => {
  // Saved on the full site or an older phone: salts are the recipe, and the water covered part of it.
  await page.addInitScript(() => {
    if (localStorage.getItem('cwc-saved-recipes')) return;
    localStorage.setItem('cwc-saved-recipes', JSON.stringify([{
      id: 'older-glacial',
      name: 'Older Glacial recipe',
      salts: { mgcl2: { target: '9.51', formIdx: 1 }, cacl2: { target: '5', formIdx: 1 } },
      sourceWaters: {
        liters: '1',
        volumeUnit: 'liters',
        mineralWaters: [{ name: 'Glacial', ions: { calcium: '20', magnesium: '5', bicarbonate: '80' }, metadata: {}, volumeMl: '520' }],
        additionWaters: [],
      },
    }]));
  });
  await openStudio(page);
  await pickRecipe(page, 'Older Glacial recipe');
  await expect(page.getByTestId('phone-water-covers')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('phone-salt-cacl2-covered')).toBeVisible();
});

test('a downloaded recipe file imports back', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  await page.getByTestId('phone-more-button').tap();
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('phone-more-download').tap();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.WATER(\.png)?$/);
  const filePath = await download.path();

  await page.getByTestId('phone-more-button').tap();
  await page.getByTestId('phone-more-reset').tap();
  await page.getByTestId('phone-reset-confirm').tap();
  await expect(page.getByTestId('phone-salt-mgcl2')).toHaveCount(0);

  await page.getByTestId('phone-more-button').tap();
  await page.getByTestId('phone-import-input').setInputFiles(filePath);
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('20.3 mg');
  await expect(reading(page, 'gh')).toHaveText('25.0');
});

test('a typed-in water can be saved to My waters', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('phone-add-water').tap();
  await page.getByTestId('phone-add-water-blank').tap();
  const editor = page.getByTestId('phone-edit-water');
  await expect(editor).toBeVisible();
  await editor.getByTestId('phone-water-name').fill('Phone spring');
  await editor.getByTestId('phone-water-ion-calcium').fill('20');
  await editor.getByTestId('phone-water-ion-bicarbonate').fill('61');
  await editor.getByTestId('phone-water-save-mine').tap();
  await expect(editor.getByTestId('phone-water-save-mine')).toContainText('In My waters');
  await page.goBack();
  await expect(editor).toBeHidden();

  await page.getByTestId('phone-add-water').tap();
  await page.getByTestId('phone-water-tab-mine').tap();
  await expect(page.getByTestId('phone-saved-water').filter({ hasText: 'Phone spring' })).toBeVisible();
});

test('the full site is one tap away and back', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  await page.getByTestId('phone-full-site').tap();
  await expect(page.getByTestId('phone-studio')).toHaveCount(0);
  await expect(page.getByText('mg/L of minerals')).toBeVisible();

  // The choice is kept on the device.
  await page.reload();
  await expect(page.getByTestId('phone-studio')).toHaveCount(0);
  await page.getByTestId('return-to-phone-view').tap();
  await expect(page.getByTestId('phone-studio')).toBeVisible();
});

test('the taste cup opens from the readings and can be hidden and brought back', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  await page.getByTestId('phone-taste-button').tap();
  const taste = page.getByTestId('phone-taste');
  await expect(taste.getByTestId('taste-cup-word')).toHaveText('Clear');
  await expect(taste).toContainText('53.4 mg/L of minerals');

  await taste.getByTestId('taste-cup-hide').tap();
  await page.goBack();
  await expect(page.getByTestId('phone-taste-button')).toHaveCount(0);
  await page.getByTestId('phone-readings').tap();
  await page.getByTestId('phone-composition').getByTestId('taste-cup-show').tap();
  await page.goBack();
  await expect(page.getByTestId('phone-taste-button')).toBeVisible();
});

test('Concentrates opens with the current recipe and switches workflows', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
  await page.getByTestId('phone-tab-concentrates').tap();
  const screen = page.getByTestId('phone-concentrates');
  await expect(screen).toBeVisible();
  await expect(page.getByTestId('phone-readings')).toHaveCount(0);
  await expect(screen).toContainText('Kimoi Water (current recipe)');

  await page.getByTestId('phone-concentrate-goal-lotus').tap();
  await expect(page.getByTestId('phone-concentrate-goal-lotus')).toHaveAttribute('aria-selected', 'true');
  await expect(screen.getByTestId('lotus-dropper-field')).toBeVisible();

  await page.getByTestId('phone-tab-recipe').tap();
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Kimoi Water');

  // The recipe's own menu hands it to Concentrates too.
  await page.getByTestId('phone-more-button').tap();
  await page.getByTestId('phone-more-concentrate').tap();
  await expect(page.getByTestId('phone-concentrate-goal-diy')).toHaveAttribute('aria-selected', 'true');
  await expect(screen).toContainText('Kimoi Water (current recipe)');
});

test('Lotus drops has its own tab, with the bottles and a recipe card', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('phone-tab-lotus').tap();
  const screen = page.getByTestId('phone-lotus');
  await expect(screen).toBeVisible();
  await expect(page.getByTestId('phone-tab-lotus')).toHaveAttribute('aria-current', 'page');
  await expect(screen.getByTestId('lotus-match-percent')).toBeVisible();

  // The same readings bar as the Recipe screen, with the Lotus water's numbers and no taste cup.
  await expect(page.getByTestId('phone-readings')).toBeVisible();
  await expect(page.getByTestId('phone-taste-button')).toHaveCount(0);
  await expect(page.getByTestId('phone-ion-magnesium')).toBeVisible();
  const ghBefore = Number(await reading(page, 'gh').textContent());
  expect(ghBefore).toBeGreaterThan(0);

  const magnesium = screen.getByTestId('lotus-drops-magnesium-value');
  const before = Number((await magnesium.innerText()).match(/\d+/)?.[0]);
  await screen.getByTestId('lotus-drops-magnesium-plus').tap();
  await expect(magnesium).toContainText(String(before + 1));
  await expect.poll(async () => Number(await reading(page, 'gh').textContent())).toBeGreaterThan(ghBefore);
  await expect(screen.getByTestId('lotus-match-button')).toBeEnabled();

  await screen.getByTestId('lotus-recipe-steps').tap();
  await expect(page.getByTestId('lotus-steps')).toBeVisible();
  await expect(page.getByTestId('lotus-step-magnesium')).toContainText(`${before + 1} drops`);
  // The card shows the water's full mineral analysis, like the other recipe cards.
  const analysis = page.getByTestId('lotus-steps-analysis');
  await expect(analysis).toContainText('Mineral analysis');
  for (const ion of ['Calcium', 'Magnesium', 'Sodium', 'Potassium', 'Chloride']) await expect(analysis).toContainText(ion);
  await page.getByRole('button', { name: 'Close recipe steps' }).tap();

  await page.getByTestId('phone-tab-recipe').tap();
  await expect(page.getByTestId('phone-recipe-button')).toBeVisible();
});

test('the Recipe and Lotus screens each show their tour once, and the ? replays it', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('phone-tour-test')) return;
    sessionStorage.setItem('phone-tour-test', '1');
    localStorage.removeItem('watermancer.phone-recipe-tour.v1');
    localStorage.removeItem('watermancer.phone-lotus-tour.v1');
  });
  await openStudio(page);
  const tour = page.getByTestId('phone-guided-tour-dialog');
  const progress = page.getByTestId('phone-guided-tour-progress');
  const spotlight = page.getByTestId('phone-guided-tour-spotlight');
  const viewportHeight = page.viewportSize()!.height;
  await expect(page.getByRole('dialog', { name: 'Recipe tour' })).toBeVisible({ timeout: 10_000 });
  await expect(progress).toHaveText('1 of 8');
  await expect(spotlight).toHaveAttribute('data-target-testid', 'phone-recipe-button');
  for (let step = 2; step <= 8; step += 1) {
    await tour.getByRole('button', { name: 'Next', exact: true }).tap();
    await expect(progress).toHaveText(`${step} of 8`);
    const card = await tour.boundingBox();
    expect(card!.y).toBeGreaterThanOrEqual(0);
    expect(card!.y + card!.height).toBeLessThanOrEqual(viewportHeight);
    if (step === 3) {
      // The Salts section is scrolled clear of the sticky header, not under it.
      await expect(spotlight).toHaveAttribute('data-target-testid', 'phone-salts-section');
      const header = await page.locator('[data-testid="phone-studio"] header').boundingBox();
      const spot = await spotlight.boundingBox();
      expect(spot!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 6);
    }
  }
  await tour.getByRole('button', { name: 'Finish', exact: true }).tap();
  await expect(tour).toBeHidden();

  await page.reload();
  await expect(page.getByTestId('phone-studio')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(tour).toBeHidden();

  await page.getByTestId('phone-tab-lotus').tap();
  await expect(page.getByRole('dialog', { name: 'Lotus tour' })).toBeVisible();
  await expect(progress).toHaveText('1 of 4');
  await tour.getByRole('button', { name: 'Skip', exact: true }).tap();
  await expect(tour).toBeHidden();
  await page.getByTestId('phone-tour-button').tap();
  await expect(page.getByRole('dialog', { name: 'Lotus tour' })).toBeVisible();
});
