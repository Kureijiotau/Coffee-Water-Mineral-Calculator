import { expect, test, type Page } from '@playwright/test';

// The Lotus drops calculator: whole drops of the four official Lotus bottles, matched to any recipe.

async function openLotus(page: Page, batchLiters?: string) {
  await page.goto('/');
  await page.getByTestId('mode-lotus').click();
  await expect(page.getByTestId('lotus-drops')).toBeVisible();
  if (batchLiters) {
    const batch = page.getByRole('textbox', { name: 'Lotus batch volume in liters' });
    await batch.fill(batchLiters);
    await batch.blur();
  }
}

async function pickRecipe(page: Page, label: string) {
  await page.getByTestId('lotus-recipe-picker').click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

const dropsOf = (page: Page, bottle: string) => page.getByTestId(`lotus-drops-${bottle}-value`);

test('Lotus recipes come out as their published drops, with the Lotus mark first in the list', async ({ page }) => {
  await openLotus(page, '0.45');

  await page.getByTestId('lotus-recipe-picker').click();
  const groups = page.getByRole('listbox', { name: 'Mineral recipes' }).getByRole('group');
  await expect(groups.first()).toHaveAccessibleName('Lotus Coffee');
  await expect(groups.first().locator('img')).toHaveCount(1);
  await page.keyboard.press('Escape');

  // Simple and Sweet is 30 / 60 / 15 / 25: 3, 6, 3 and 5 Straight drops in 450 mL.
  await expect(page.getByTestId('lotus-match-percent')).toHaveText('100%');
  await expect(dropsOf(page, 'magnesium')).toContainText('3');
  await expect(dropsOf(page, 'calcium')).toContainText('6');
  await expect(dropsOf(page, 'potassium')).toContainText('3');
  await expect(dropsOf(page, 'sodium')).toContainText('5');
  await expect(page.getByTestId('lotus-gh-value')).toHaveText('90.1');
  await expect(page.getByTestId('lotus-kh-value')).toHaveText('40.0');
  await expect(page.getByTestId('lotus-match-bottles')).toHaveText('with Magnesium, Calcium, Potassium and Sodium');

  // A Round drop is bigger, so the same water takes fewer of them.
  await page.getByTestId('lotus-tip-round').click();
  await expect(dropsOf(page, 'calcium')).toContainText('3');
});

test('a hand-added drop lowers the match, and Match with Lotus brings it back', async ({ page }) => {
  await openLotus(page, '0.45');
  await pickRecipe(page, 'Light and Bright');
  await expect(dropsOf(page, 'calcium')).toContainText('6');
  await expect(page.getByTestId('lotus-match-button')).toBeDisabled();

  await page.getByTestId('lotus-drops-magnesium-plus').click();
  await page.getByTestId('lotus-drops-magnesium-plus').click();
  await expect(dropsOf(page, 'magnesium')).toContainText('2');
  await expect(page.getByTestId('lotus-match-percent')).not.toHaveText('100%');
  const match = page.getByTestId('lotus-match-button');
  await expect(match).toBeEnabled();
  await expect(match).toContainText('Match with Lotus · 100%');

  await match.click();
  await expect(dropsOf(page, 'magnesium')).toContainText('0');
  await expect(page.getByTestId('lotus-match-percent')).toHaveText('100%');
  await expect(match).toContainText('Best match');
});

test('a bottle that is not used is left out, and another carries its part', async ({ page }) => {
  await openLotus(page, '0.45');
  await pickRecipe(page, 'Light and Bright');
  await page.getByTestId('lotus-use-potassium').click();
  await expect(page.getByTestId('lotus-bottle-potassium')).toHaveAttribute('data-enabled', 'false');
  await expect(dropsOf(page, 'potassium')).toContainText('0');
  // Sodium keeps the KH that potassium would have given.
  await expect(dropsOf(page, 'sodium')).toContainText('5');
  await expect(page.getByTestId('lotus-kh-value')).toHaveText('25.0');
  await expect(page.getByTestId('lotus-match-bottles')).toHaveText('with Calcium and Sodium');
});

test('a Lotus recipe saves as salts, and its card lists the drops', async ({ page }) => {
  await openLotus(page, '0.45');
  await pickRecipe(page, 'Bright and Juicy');
  await page.getByTestId('lotus-drops-sodium-plus').click();
  await page.getByTestId('lotus-save-recipe').click();
  await page.getByTestId('lotus-recipe-name').fill('My Lotus water');
  await page.getByTestId('lotus-recipe-name-save').click();

  await expect(page.getByTestId('lotus-recipe-picker')).toContainText('My Lotus water');
  await expect(page.getByTestId('lotus-match-percent')).toHaveText('100%');
  // Saved recipes are written to storage after a short pause.
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('cwc-saved-recipes') ?? '[]') as Array<{ name: string; salts: object }>;
    const recipe = saved.find(item => item.name === 'My Lotus water');
    return recipe ? Object.keys(recipe.salts).sort() : [];
  })).toEqual(['cacl2', 'khco3', 'mgcl2', 'nahco3']);

  await page.getByTestId('lotus-recipe-steps').click();
  const steps = page.getByTestId('lotus-steps');
  await expect(steps).toBeVisible();
  await expect(steps.getByTestId('lotus-step-sodium')).toContainText('3 drops');
  const download = page.waitForEvent('download');
  await steps.getByTestId('lotus-save-card').click();
  expect((await download).suggestedFilename()).toBe('my-lotus-water.WATER.png');
});

test('another calculator mode closes Lotus drops', async ({ page }) => {
  await openLotus(page);
  await page.getByTestId('mode-alchemist').click();
  await expect(page.getByTestId('lotus-drops')).toHaveCount(0);
  await expect(page.getByTestId('mode-alchemist')).toHaveAttribute('aria-pressed', 'true');
});

test('Lotus’s own recipes match 100% at any batch, rounded as Lotus rounds them', async ({ page }) => {
  await openLotus(page, '1');
  // Ultra Light in 1 L: 3.3 / 4.4 / 4.4 drops, which Lotus's calculator rounds to 3 / 4 / 4.
  await pickRecipe(page, 'Ultra Light');
  await expect(page.getByTestId('lotus-match-percent')).toHaveText('100%');
  await expect(dropsOf(page, 'magnesium')).toContainText('3');
  await expect(dropsOf(page, 'calcium')).toContainText('4');
  await expect(dropsOf(page, 'potassium')).toContainText('4');

  await pickRecipe(page, 'The God Shot Recipe');
  await expect(page.getByTestId('lotus-match-percent')).toHaveText('100%');
  await expect(page.getByTestId('lotus-shop-link')).toHaveAttribute('href', 'https://lotuscoffeeproducts.com/');
});

test('a recipe change rolls each drop count straight to its new number', async ({ page }) => {
  await openLotus(page, '1');
  await expect(dropsOf(page, 'potassium')).toHaveText(/^7\s*drops$/);
  // Record every number the potassium count shows while the recipe changes.
  await page.evaluate(() => {
    const seen = new Set<string>();
    (window as unknown as { seen: Set<string> }).seen = seen;
    const started = performance.now();
    const watch = () => {
      document.querySelectorAll('[data-testid="lotus-drops-potassium-value"] .number-roll > span')
        .forEach(span => seen.add(span.textContent ?? ''));
      if (performance.now() - started < 1500) requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await pickRecipe(page, 'Light and Bright');
  await expect(dropsOf(page, 'potassium')).toHaveText(/^11\s*drops$/);
  await page.waitForTimeout(400);
  const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen].sort());
  expect(seen).toEqual(['11', '7']);
});
