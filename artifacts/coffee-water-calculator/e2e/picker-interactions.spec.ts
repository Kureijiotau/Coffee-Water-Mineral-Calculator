import { expect, test } from '@playwright/test';

test('recipe picker selects by pointer and keyboard, then dismisses correctly', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();

  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
  await picker.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('option', { name: 'Terebat Water', exact: true }).click();
  await expect(picker).toContainText('Terebat Water');
  await expect(dialog).toBeHidden();
  await expect(picker).toBeFocused();

  await picker.click();
  const finalOption = dialog.getByRole('option').last();
  const finalOptionLabel = (await finalOption.innerText()).trim();
  await picker.press('End');
  await picker.press('Enter');
  await expect(picker).toContainText(finalOptionLabel);
  await expect(dialog).toBeHidden();
  await expect(picker).toBeFocused();

  await picker.click();
  await picker.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(picker).toBeFocused();

  await picker.click();
  await page.getByTestId('mode-brewer').click();
  await expect(dialog).toBeHidden();
});

test('recipe picker search narrows the list and picks by keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();

  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
  const search = dialog.getByRole('combobox', { name: 'Search recipes' });
  await picker.click();
  await expect(search).toBeFocused();
  const everything = await dialog.getByRole('option').count();

  await search.fill('TEREB');
  await expect(dialog.getByRole('option')).toHaveText(['Terebat Water', 'Terebat']);
  await search.fill('kimoi tereb');
  await expect(dialog.getByRole('option')).toHaveText(['Terebat Water']);
  await search.press('Enter');
  await expect(picker).toContainText('Terebat Water');
  await expect(dialog).toBeHidden();
  await expect(picker).toBeFocused();

  // Typing on the closed picker opens it with that search; the box is empty again next time.
  await picker.press('e');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('e');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(dialog.getByRole('option')).toHaveCount(everything);
  await search.press('Escape');
  await expect(dialog).toBeHidden();

  // Group names count, so one word can list a whole group; every word has to match.
  await picker.click();
  await search.fill('espresso');
  await expect(dialog.getByRole('group')).toHaveCount(1);
  await expect(dialog.getByRole('group')).toHaveAccessibleName(/Espresso/);
  await search.fill('espresso zzz');
  await expect(dialog.getByTestId('recipe-picker-empty')).toHaveText('Nothing matches this search.');
  await expect(dialog.getByRole('option')).toHaveCount(0);

  await search.fill('kimoi');
  const matches = await dialog.getByRole('option').allInnerTexts();
  expect(matches.length).toBeGreaterThan(1);
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(picker).toContainText(matches[1].trim());
});

test('first-visit concentrate tour highlights the goal cards', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('watermancer.concentrates-tour.v1'));
  await page.reload();
  await page.getByTestId('tab-concentrates').click();

  const tour = page.getByRole('dialog', { name: 'Concentrates tour' });
  await expect(tour).toBeVisible();
  await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
    .toHaveAttribute('data-target-testid', 'mass-diy-controls');
  await expect(page.getByTestId('concentrate-goal-diy')).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-lotus')).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-apax')).toBeVisible();
});

test('Watermancer picker and strength panel support selection and dismissal', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-watermancer').click();

  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  const recipeDialog = page.getByRole('dialog', { name: 'Mineral recipes' });
  await picker.click();
  await expect(recipeDialog).toBeVisible();
  await recipeDialog.getByRole('option', { name: 'Terebat Water', exact: true }).click();
  await expect(picker).toContainText('Terebat Water');
  await expect(recipeDialog).toBeHidden();

  const strengthToggle = page.getByTestId('watermancer-strength-toggle');
  await strengthToggle.click();
  const strengthDialog = page.getByRole('dialog', { name: 'Target strength' });
  await expect(strengthDialog).toBeVisible();
  const slider = page.getByTestId('watermancer-strength-slider');
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('105');
  await page.keyboard.press('Escape');
  await expect(strengthDialog).toBeHidden();

  await strengthToggle.click();
  await page.getByRole('button', { name: 'Close target strength' }).click();
  await expect(strengthDialog).toBeHidden();
});

test.describe('mobile touch picker interactions', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test('recipe menu opens, selects, and closes after an outside tap', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('mode-alchemist').tap();

    const picker = page.getByRole('button', { name: 'Select mineral recipe' });
    const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
    await picker.tap();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('option', { name: 'Terebat Water', exact: true }).tap();
    await expect(picker).toContainText('Terebat Water');
    await expect(dialog).toBeHidden();

    await picker.tap();
    await expect(dialog).toBeVisible();
    await page.getByTestId('mode-watermancer').tap();
    await expect(dialog).toBeHidden();
  });

  test('recipe search waits for a tap, so the keyboard does not cover the list', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('mode-alchemist').tap();

    const picker = page.getByRole('button', { name: 'Select mineral recipe' });
    const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
    const search = dialog.getByRole('combobox', { name: 'Search recipes' });
    await picker.tap();
    await expect(search).toBeVisible();
    await expect(search).not.toBeFocused();

    await search.tap();
    await search.fill('terebat');
    await dialog.getByRole('option', { name: 'Terebat Water', exact: true }).tap();
    await expect(picker).toContainText('Terebat Water');
    await expect(dialog).toBeHidden();
  });

  test('first-visit tour highlights the goal cards on a mobile screen', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.removeItem('watermancer.concentrates-tour.v1'));
    await page.reload();
    await page.getByTestId('tab-concentrates').tap();

    const tour = page.getByRole('dialog', { name: 'Concentrates tour' });
    await expect(tour).toBeVisible();
    await expect(page.getByTestId('concentrate-guided-tour-spotlight'))
      .toHaveAttribute('data-target-testid', 'mass-diy-controls');
    await expect(page.getByTestId('concentrate-goal-diy')).toBeVisible();
    await expect(page.getByTestId('concentrate-goal-lotus')).toBeVisible();
    await expect(page.getByTestId('concentrate-goal-apax')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
