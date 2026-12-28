import { expect, test } from '@playwright/test';
import { DAYS } from '../src/week1GuideRecipes';
import { computeIonTotals } from '../src/waterData';

const weekOneGroupName = 'Robert Asami · Week 1';
const publishedDayNames = DAYS.map(day => day.title);

async function openRecipeGroup(page: import('@playwright/test').Page, groupName: string) {
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  const dialog = page.getByRole('dialog', { name: 'Mineral recipes' });
  return dialog.getByRole('group', { name: groupName });
}

async function openGuideDay(page: import('@playwright/test').Page, day: number) {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('tab', { name: 'R. Asami Guide', exact: true }).click();
  await page.getByRole('tab', { name: new RegExp(`^Day ${day}\\b`) }).click();
}

async function applyGuideRecipe(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Use in Calculator', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Calculator', exact: true }))
    .toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'R. Asami Guide', exact: true }))
    .toHaveAttribute('aria-selected', 'false');
  await expect(page.getByTestId('mode-brewer')).toHaveAttribute('aria-pressed', 'true');
}

test('keeps mineral-preparation controls out of the Guide page', async ({ page }) => {
  await openGuideDay(page, 1);

  await expect(page.getByText('Choose how you’ll measure minerals', { exact: true }))
    .toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Use in Calculator', exact: true }))
    .toBeVisible();
});

test('lists all seven Week 1 recipes for Brewer and Alchemist without changing other recipes', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cwc-saved-recipes', JSON.stringify([{
      id: 'saved-catalog-regression',
      name: 'Catalog regression',
      salts: { nacl: { target: '10', formIdx: 0 } },
    }]));
  });
  await page.goto('/');

  await page.getByTestId('mode-brewer').click();
  let group = await openRecipeGroup(page, weekOneGroupName);
  await expect(group.getByRole('option')).toHaveCount(7);
  expect(await group.getByRole('option').allTextContents()).toEqual(publishedDayNames);
  await group.getByRole('option', { name: publishedDayNames[0], exact: true }).click();
  const recipePicker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(recipePicker).toContainText(publishedDayNames[0]);
  expect(Number(await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm' }).inputValue()))
    .toBeGreaterThan(0);

  group = await openRecipeGroup(page, 'Kimoi.coffee Recipes');
  await group.getByRole('option', { name: /Kimoi Water/ }).click();
  await expect(recipePicker).toContainText('Kimoi Water');
  group = await openRecipeGroup(page, 'My saved profiles');
  await group.getByRole('option', { name: 'Recipe · Catalog regression', exact: true }).click();
  await expect(recipePicker).toContainText('Recipe · Catalog regression');
  expect(Number(await page.getByRole('textbox', { name: 'Sodium Chloride target ppm' }).inputValue()))
    .toBeGreaterThan(0);

  await page.getByTestId('mode-alchemist').click();
  group = await openRecipeGroup(page, weekOneGroupName);
  await expect(group.getByRole('option')).toHaveCount(7);
  await group.getByRole('option', { name: publishedDayNames[5], exact: true }).click();
  await expect(recipePicker).toContainText(publishedDayNames[5]);
  expect(Number(await page.getByRole('textbox', { name: 'Magnesium Chloride target ppm' }).inputValue()))
    .toBeGreaterThan(0);
});

test('uses the calculated Week 1 ion profile as a Watermancer target source', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-watermancer').click();

  const group = await openRecipeGroup(page, weekOneGroupName);
  await expect(group.getByRole('option')).toHaveCount(7);
  expect(await group.getByRole('option').allTextContents()).toEqual(publishedDayNames);
  await group.getByRole('option', { name: publishedDayNames[5], exact: true }).click();

  await page.getByTestId('watermancer-profile-edit').click();
  const expectedIons = computeIonTotals(DAYS[5].targets, {}, 1);
  for (const ionId of [
    'sodium',
    'potassium',
    'magnesium',
    'calcium',
    'chloride',
    'sulfate',
    'bicarbonate',
  ] as const) {
    const field = page.getByTestId(`watermancer-ion-target-${ionId}`);
    await expect(field).toBeVisible();
    expect(Number(await field.inputValue())).toBeCloseTo(Number(expectedIons[ionId]), 5);
  }
});

test('hands a selected non-default guide day to Brewer from Alchemist', async ({ page }) => {
  await openGuideDay(page, 6);

  await applyGuideRecipe(page);
  await expect(page.getByTestId('brewer-salt-row-gh-mgcl2')).toBeVisible();
  const magnesiumChlorideTarget = page.getByRole('textbox', {
    name: 'Magnesium Chloride target ppm',
  });
  expect(Number(await magnesiumChlorideTarget.inputValue()))
    .toBeCloseTo(DAYS[5].targets.mgcl2, 3);
  expect(Number(await page.getByRole('textbox', {
    name: 'Magnesium Chloride direct dose in milligrams',
  }).inputValue())).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Advanced: hydration forms' }).click();
  await expect(page.getByRole('combobox', {
    name: 'Magnesium Chloride hydration form',
  })).toHaveValue(String(DAYS[5].formIdx.mgcl2));
});

for (const swap of [
  {
    name: 'magnesium chloride',
    control: 'Swap Epsom salt for magnesium chloride',
    included: 'Magnesium Chloride',
    excluded: 'Magnesium Sulfate',
    includedForm: '1',
  },
  {
    name: 'sodium bicarbonate',
    control: 'Optional Watermancer swap: potassium bicarbonate for sodium bicarbonate',
    included: 'Sodium Bicarbonate',
    excluded: 'Potassium Bicarbonate',
    includedForm: '0',
  },
]) {
  test(`preserves the Day 5 ${swap.name} swap when opening Brewer`, async ({ page }) => {
    await openGuideDay(page, 5);
    await page.getByRole('button', { name: swap.control, exact: true }).click();

    await applyGuideRecipe(page);
    const includedTarget = page.getByRole('textbox', {
      name: `${swap.included} target ppm`,
    });
    const excludedTarget = page.getByRole('textbox', {
      name: `${swap.excluded} target ppm`,
    });
    expect(Number(await includedTarget.inputValue())).toBeGreaterThan(0);
    await expect(excludedTarget).toHaveValue('');

    await page.getByRole('button', { name: 'Advanced: hydration forms' }).click();
    await expect(page.getByRole('combobox', {
      name: `${swap.included} hydration form`,
    })).toHaveValue(swap.includedForm);
  });
}

test('switches days with tabs and arrow keys, scales the batch, and remembers the day', async ({ page }) => {
  await openGuideDay(page, 1);
  const panel = page.getByRole('tabpanel');
  await expect(panel).toContainText('Day 1 pourover recipe');
  await expect(panel).toContainText('(ehh, call it 0.15g)');
  await expect(panel.getByTestId('week1-source')).toHaveAttribute('href', 'https://www.robertasami.com/water');

  await page.getByRole('tab', { name: /^Day 1\b/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /^Day 2\b/ })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(page.getByTestId('week1-next-steps')).toContainText('Some things to try from here:');
  await page.getByRole('tab', { name: /^Day 7\b/ }).click();
  await expect(panel).toContainText('(good luck measuring these tiny doses)');

  await page.getByRole('group', { name: 'Batch size' }).getByRole('button', { name: '2 L' }).click();
  await expect(page.getByTestId('week1-batch-mgso4')).toHaveText('0.074 g');

  await page.reload();
  await page.getByRole('tab', { name: 'R. Asami Guide', exact: true }).click();
  await expect(page.getByRole('tab', { name: /^Day 7\b/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('week1-batch-mgso4')).toHaveText('0.074 g');
});

test('opens a guide day in Concentrates, ready to bottle', async ({ page }) => {
  await openGuideDay(page, 6);
  await page.getByRole('button', { name: 'Make a concentrate', exact: true }).click();
  await expect(page.getByTestId('concentrate-recipe-picker')).toContainText('Day 6 pourover recipe');
  await expect(page.getByTestId('diy-recipe-drinking-water')).toContainText('GH');
  await expect(page.getByTestId('diy-layout-separate-salts')).toContainText('6 bottles');
});

test('lets you pick the hydration form you own and opens the recipe card for it', async ({ page }) => {
  await openGuideDay(page, 2);
  await expect(page.getByRole('button', { name: /Save guide/i })).toHaveCount(0);
  const grams = page.getByTestId('week1-grams-cacl2');
  const form = page.getByRole('combobox', { name: 'Calcium Chloride form' });
  // Dihydrate by default: same calcium in the cup, so 0.044 g anhydrous is 0.058 g of dihydrate.
  await expect(form).toHaveValue('1');
  await expect(grams).toContainText('0.058 g');
  await expect(grams).toContainText('Robert: 0.044 g anhydrous');

  await form.selectOption({ label: 'Anhydrous' });
  await expect(grams).toHaveText(/^0\.044 g/);
  await form.selectOption({ label: 'Dihydrate' });

  await page.getByRole('button', { name: 'Recipe card', exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card).toContainText('Day 2 pourover recipe');
  await expect(card).toContainText('Dihydrate');
  await expect(card).toContainText('58.3 mg');
  await page.keyboard.press('Escape');

  // A form you pick is remembered across days and visits.
  await form.selectOption({ label: 'Anhydrous' });
  await page.reload();
  await page.getByRole('tab', { name: 'R. Asami Guide', exact: true }).click();
  await page.getByRole('tab', { name: /^Day 3\b/ }).click();
  await expect(page.getByRole('combobox', { name: 'Calcium Chloride form' })).toHaveValue('0');
});
