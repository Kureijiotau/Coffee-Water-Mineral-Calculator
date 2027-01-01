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

test('a recipe shows its salts, scale weights and live readings', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');

  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Kimoi Water');
  await expect(reading(page, 'gh')).toHaveText('25.0');
  await expect(reading(page, 'kh')).toHaveText('10.0');
  // 9.51 mg/L of anhydrous MgCl₂, weighed as the hexahydrate: 9.51 × 203.301 / 95.205.
  await expect(page.getByTestId('phone-salt-mgcl2-target-value')).toContainText('9.51');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('20.3 mg');

  await page.getByTestId('phone-salt-mgcl2-target-plus').tap();
  await expect(page.getByTestId('phone-salt-mgcl2-target-value')).toContainText('10');
  await expect(page.getByTestId('phone-recipe-name')).toHaveText('Custom recipe');
  await expect(reading(page, 'gh')).not.toHaveText('25.0');

  // Typing replaces the amount.
  await page.getByTestId('phone-salt-mgcl2-target-value').tap();
  const input = page.getByTestId('phone-salt-mgcl2-target-input');
  await input.fill('20');
  await input.press('Enter');
  await expect(page.getByTestId('phone-salt-mgcl2-weigh')).toHaveText('42.7 mg');

  // A different form changes only the weight, never the water.
  const ghBefore = await reading(page, 'gh').textContent();
  await page.getByTestId('phone-salt-cacl2-form').tap();
  await page.getByTestId('phone-form-sheet').getByRole('button', { name: /Anhydrous/ }).tap();
  await expect(page.getByTestId('phone-salt-cacl2-weigh')).toHaveText('11.1 mg');
  await expect(reading(page, 'gh')).toHaveText(ghBefore ?? '');
});

test('holding plus keeps stepping', async ({ page }) => {
  await openStudio(page);
  await page.getByTestId('phone-add-salt').tap();
  await page.getByTestId('phone-add-salt-mgso4').tap();
  await expect(page.getByTestId('phone-salt-mgso4')).toBeVisible();
  await holdTouch(page, page.getByTestId('phone-salt-mgso4-target-plus'), 1100);
  // The number counts up to its new value, so wait for it to settle.
  await expect.poll(async () => Number((await page.getByTestId('phone-salt-mgso4-target-value').innerText()).replace(/[^\d.]/g, '')))
    .toBeGreaterThanOrEqual(2);
});

test('mineral water cuts the salts back and the recipe card matches', async ({ page }) => {
  await openStudio(page);
  await pickRecipe(page, 'Kimoi Water');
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
  await expect(page.getByTestId('phone-readings')).toHaveCount(0);
  await expect(screen.getByTestId('lotus-match-percent')).toBeVisible();

  const magnesium = screen.getByTestId('lotus-drops-magnesium-value');
  const before = Number((await magnesium.innerText()).match(/\d+/)?.[0]);
  await screen.getByTestId('lotus-drops-magnesium-plus').tap();
  await expect(magnesium).toContainText(String(before + 1));
  await expect(screen.getByTestId('lotus-match-button')).toBeEnabled();

  await screen.getByTestId('lotus-recipe-steps').tap();
  await expect(page.getByTestId('lotus-steps')).toBeVisible();
  await expect(page.getByTestId('lotus-step-magnesium')).toContainText(`${before + 1} drops`);
  await page.getByRole('button', { name: 'Close recipe steps' }).tap();

  await page.getByTestId('phone-tab-recipe').tap();
  await expect(page.getByTestId('phone-recipe-button')).toBeVisible();
});
