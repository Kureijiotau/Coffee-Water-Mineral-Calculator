import { expect, test } from '@playwright/test';
import { concentrateRecipeLabels, pickConcentrateRecipe } from './helpers/recipePicker';
import { recipeStockSaltMasses } from '../src/concentrateMass';
import { SALTS } from '../src/waterData';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.update', '1');
  });
});

function expectedStockSaltMassValue(saltId: string, targetPpm: number, doseMgPerLiter?: number) {
  const salt = SALTS.find(item => item.id === saltId)!;
  const target = doseMgPerLiter === undefined
    ? targetPpm
    : doseMgPerLiter * salt.anhydrousMass / (salt.hydrationForms[salt.defaultFormIdx ?? 0].molarMass);
  // A 100 g bottle covering 20 L of brewing water is 1 part to 200 parts water; the bottle
  // carries (200 + 1) / 200 of the salt because the dose's own water joins the cup.
  const parts = 20 * 1000 / 100;
  const amount = recipeStockSaltMasses({ [saltId]: target }, { [saltId]: salt.defaultFormIdx ?? 0 }, 20 * (parts + 1) / parts)
    .find(row => row.saltId === saltId)!.physicalMassMg / 1000;
  return Number(amount.toFixed(3)).toString();
}

async function expectRecipeHandoff(page: import('@playwright/test').Page, expectedSaltMassValue: string) {
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('diy-recipe-salt-weight-mgso4')).toContainText(`${expectedSaltMassValue} g salt`);
}

async function getMagnesiumStockSaltMass(page: import('@playwright/test').Page) {
  return (await page.getByTestId('diy-recipe-salt-weight-mgso4').innerText()).match(/[\d.]+/)?.[0] ?? '';
}

test('shows three goal cards and offers the recipe workflow first', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByTestId('mode-alchemist')).toBeVisible();
  await expect(page.getByTestId('mode-watermancer')).toBeVisible();
  const appTabs = page.getByRole('tablist', { name: 'App workspace' }).getByRole('tab');
  expect((await appTabs.allTextContents()).map(label => label.trim())).toEqual([
    'Calculator',
    'Concentrates',
    'Mixer',
    'Coffee grading',
    'R. Asami Guide',
    'Watermancer Guide',
  ]);

  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('tab-concentrates')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Calculator', exact: true })).toHaveAttribute('aria-selected', 'false');
  const goalCards = [
    page.getByTestId('concentrate-goal-diy'),
    page.getByTestId('concentrate-goal-lotus'),
    page.getByTestId('concentrate-goal-apax'),
  ];
  for (const goalCard of goalCards) await expect(goalCard).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-goal-lotus')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('concentrate-goal-apax')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('concentrate-workspace-recipe')).toHaveCount(0);
  await expect(page.getByTestId('concentrate-workspace-heading')).toHaveText('DIY');
  const diyModes = page.getByRole('tablist', { name: 'DIY workflow mode' }).getByRole('tab');
  // Each mode tab shows its name and a short hint underneath.
  const diyModeTexts = (await diyModes.allTextContents()).map(label => label.trim());
  expect(diyModeTexts[0]).toMatch(/^From a recipe/);
  expect(diyModeTexts[1]).toMatch(/^Single salt/);

  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('concentrate-empty-state')).toBeVisible();

  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await expect(page.getByTestId('mode-alchemist')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
});

test('uses the shared workspace header and names DIY modes by the task', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await expect(page.getByText('Prepare recipe-based or DIY mineral concentrates.')).toHaveCount(0);
  await expect(page.getByTestId('concentrate-shared-title-row')).toBeVisible();
  await expect(page.getByTestId('concentrate-workspace-heading')).toHaveText('DIY');
  const modes = page.getByRole('tablist', { name: 'DIY workflow mode' });
  await expect(modes.getByRole('tab', { name: 'From a recipe' })).toBeVisible();
  await expect(modes.getByRole('tab', { name: 'Single salt' })).toBeVisible();
  const modeTexts = (await modes.getByRole('tab').allTextContents()).map(label => label.trim());
  expect(modeTexts).toHaveLength(2);
  expect(modeTexts[0]).toMatch(/^From a recipe/);
  expect(modeTexts[1]).toMatch(/^Single salt/);
});

test('keeps the three goal screens in the same width frame without phone overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const titleRow = page.getByTestId('concentrate-shared-title-row');
  const frameWidths: number[] = [];
  for (const [goal, heading] of [
    ['diy', 'DIY'],
    ['lotus', 'Lotus drops'],
    ['apax', 'Peak Kitchen'],
  ] as const) {
    await page.getByTestId(`concentrate-goal-${goal}`).click();
    await expect(titleRow).toBeVisible();
    await expect(page.getByTestId('concentrate-workspace-heading')).toHaveText(heading);
    frameWidths.push((await titleRow.boundingBox())?.width ?? 0);
  }
  expect(Math.max(...frameWidths) - Math.min(...frameWidths)).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 375, height: 812 });
  for (const goal of ['diy', 'lotus', 'apax'] as const) {
    await page.getByTestId(`concentrate-goal-${goal}`).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('offers keyboard-selectable DIY bottle layouts with bottle counts and safe strength', async ({ page }) => {
  const recipe = {
    id: 'layout-tile-recipe',
    name: 'Layout tile recipe',
    salts: {
      mgso4: { target: '30', formIdx: 1 },
      khco3: { target: '10', formIdx: 0 },
      nacl: { target: '5', formIdx: 0 },
    },
  };
  await page.addInitScript(value => localStorage.setItem('cwc-saved-recipes', JSON.stringify([value])), recipe);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await pickConcentrateRecipe(page, `Recipe · ${recipe.name}`);

  await expect(page.getByLabel('Stock arrangement')).toHaveCount(0);
  const separate = page.getByTestId('diy-layout-separate-salts');
  await expect(separate).toContainText('3 bottles');
  await expect(separate).toContainText(/Strongest 1:\d+/);
  await separate.focus();
  await page.keyboard.press('Enter');
  await expect(separate).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('diy-layout-gh-kh')).toContainText('2 bottles');
  await page.getByTestId('diy-layout-all-in-one').click();
  await expect(page.getByTestId('diy-layout-all-in-one')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('diy-layout-all-in-one')).toContainText('1 bottle');
});

test('shows accurate separate-bottle counts for one, four, and six-salt recipes', async ({ page }) => {
  const recipes = [
    { id: 'layout-one-salt', name: 'One salt', salts: { cacl2: { target: '10', formIdx: 1 } } },
    { id: 'layout-four-salts', name: 'Four salts', salts: {
      cacl2: { target: '10', formIdx: 1 }, mgso4: { target: '10', formIdx: 1 },
      nahco3: { target: '10', formIdx: 0 }, khco3: { target: '10', formIdx: 0 },
    } },
    { id: 'layout-six-salts', name: 'Six salts', salts: {
      cacl2: { target: '10', formIdx: 1 }, mgso4: { target: '10', formIdx: 1 },
      nahco3: { target: '10', formIdx: 0 }, khco3: { target: '10', formIdx: 0 },
      nacl: { target: '10', formIdx: 0 }, mgcl2: { target: '10', formIdx: 1 },
    } },
  ];
  await page.addInitScript(values => {
    localStorage.setItem('cwc-saved-recipes', JSON.stringify(values));
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
  }, recipes);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  const separate = page.getByTestId('diy-layout-separate-salts');

  for (const recipe of recipes) {
    await pickConcentrateRecipe(page, `Recipe · ${recipe.name}`);
    const count = Object.keys(recipe.salts).length;
    await expect(separate).toContainText(`${count} ${count === 1 ? 'bottle' : 'bottles'}`);
  }
  // Every bottle is drawn, labelled with its formula (no "+3" overflow count).
  for (const formula of ['CaCl₂', 'MgSO₄', 'NaHCO₃', 'KHCO₃', 'NaCl', 'MgCl₂']) {
    await expect(separate).toContainText(formula);
  }
  await expect(separate).not.toContainText('+3');
  await separate.click();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);
});

test('offers five Lotus and four Apax recipe tiles', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByLabel('Lotus-style concentrate selection')).toHaveCount(0);
  const lotusChoices = page.locator('[data-testid^="lotus-choice-"]');
  await expect(lotusChoices).toHaveCount(5);
  await page.getByTestId('lotus-choice-sodium').click();
  await expect(page.getByTestId('lotus-choice-sodium')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lotus-choice-bonus-epsom')).toContainText('not Lotus');

  await page.getByTestId('concentrate-goal-apax').click();
  const apaxChoices = page.locator('[data-testid^="apax-recipe-choice-"]');
  await expect(apaxChoices).toHaveCount(4);
  await expect(page.getByTestId('apax-recipe-choice-tonik')).toContainText('GH 63');
  await expect(page.getByTestId('apax-recipe-choice-tonik')).toContainText('KH 7');
  await page.getByTestId('apax-recipe-choice-konflux').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('apax-recipe-choice-konflux')).toHaveAttribute('aria-pressed', 'true');
});

test('shows the DIY modes as a full-width choice under the title, with tools at the right edge', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const header = page.getByTestId('concentrate-shared-title-row');
  const actions = page.getByTestId('concentrate-header-actions');
  const modes = header.getByRole('tablist', { name: 'DIY workflow mode' });
  await expect(modes).toBeVisible();
  await expect(actions.getByRole('tablist', { name: 'DIY workflow mode' })).toHaveCount(0);
  const modesBox = await modes.boundingBox();
  const titleBox = await header.boundingBox();
  expect(modesBox!.width).toBeGreaterThan(titleBox!.width * 0.8);
  await expect(actions.getByTestId('dropper-tip-chip')).toBeVisible();
  await expect(actions.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);

  const headerBox = await header.boundingBox();
  const actionsBox = await actions.boundingBox();
  expect(headerBox).not.toBeNull();
  expect(actionsBox).not.toBeNull();
  expect(Math.abs(headerBox!.x + headerBox!.width - actionsBox!.x - actionsBox!.width)).toBeLessThan(36);
});

test('keeps Recipe and Stock Builder state independent while switching DIY modes', async ({ page }) => {
  const savedRecipe = {
    id: 'saved-concentrate-state-test',
    name: 'Saved concentrate state test',
    salts: { mgso4: { target: '24', formIdx: 1 } },
  };
  await page.addInitScript(recipe => {
    localStorage.setItem('cwc-saved-recipes', JSON.stringify([recipe]));
  }, savedRecipe);
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();

  const stockMass = page.getByRole('textbox', {
    name: 'DIY single-salt concentrate target stock weight in grams',
    exact: true,
  });
  await stockMass.fill('250');
  await page.getByTestId('concentrate-diy-mode-recipe').click();

  const recipePicker = page.getByTestId('concentrate-recipe-picker');
  const labels = await concentrateRecipeLabels(page);
  expect(labels.filter(label => label === 'Blank recipe')).toHaveLength(1);
  expect(labels.filter(label => label === 'Recipe · Saved concentrate state test')).toHaveLength(1);
  await pickConcentrateRecipe(page, 'Recipe · Saved concentrate state test');
  await page.getByTestId('diy-layout-all-in-one').click();

  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(stockMass).toHaveValue('250');
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(recipePicker).toContainText('Recipe · Saved concentrate state test');
  await expect(page.getByTestId('diy-layout-all-in-one')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('diy-recipe-bottle-all-in-one')).toBeVisible();

  expect(await page.evaluate(() => localStorage.getItem('cwc-saved-recipes')))
    .toBe(JSON.stringify([savedRecipe]));
});

test('restores Lotus and Apax state independently when changing goal cards', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await page.getByTestId('concentrate-goal-lotus').click();
  const calciumChoice = page.getByTestId('lotus-choice-calcium');
  await calciumChoice.click();
  await expect(calciumChoice).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('concentrate-goal-apax').click();
  const apaxBottle60 = page.getByTestId('apax-bottle-volume-60');
  const apaxBottle100 = page.getByTestId('apax-bottle-volume-100');
  const jammChoice = page.getByTestId('apax-recipe-choice-jamm');
  await jammChoice.click();
  await apaxBottle100.click();

  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(calciumChoice).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('concentrate-goal-apax').click();
  await expect(jammChoice).toHaveAttribute('aria-pressed', 'true');
  await expect(apaxBottle100).toHaveAttribute('aria-pressed', 'true');
});

test('remembers custom bottle volumes independently for Lotus and Apax', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await page.getByTestId('concentrate-goal-lotus').click();
  await page.getByTestId('lotus-bottle-volume-custom').click();
  const lotusVolume = page.getByTestId('lotus-custom-bottle-volume-input');
  await lotusVolume.fill('145');
  await page.getByTestId('lotus-bottle-volume-60').click();
  await page.getByTestId('lotus-bottle-volume-custom').click();
  await expect(lotusVolume).toHaveValue('145');

  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('apax-bottle-volume-custom').click();
  const apaxVolume = page.getByTestId('apax-custom-bottle-volume-input');
  await apaxVolume.fill('185');
  await page.getByTestId('apax-bottle-volume-100').click();
  await page.getByTestId('apax-bottle-volume-custom').click();
  await expect(apaxVolume).toHaveValue('185');

  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('lotus-bottle-volume-custom')).toHaveAttribute('aria-pressed', 'true');
  await expect(lotusVolume).toHaveValue('145');

  await page.getByTestId('concentrate-goal-apax').click();
  await expect(page.getByTestId('apax-bottle-volume-custom')).toHaveAttribute('aria-pressed', 'true');
  await expect(apaxVolume).toHaveValue('185');
});

test('remembers each bottle mixer through goal switches, Calculator visits, and reload', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('apax-mix-water-volume').fill('300');
  await page.getByTestId('apax-mix-drop-count-apax-lab-tonik').fill('9');
  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('concentrate-goal-apax').click();
  await expect(page.getByTestId('apax-mix-water-volume')).toHaveValue('300');
  await expect(page.getByTestId('apax-mix-drop-count-apax-lab-tonik')).toHaveValue('9');

  await page.getByTestId('concentrate-goal-lotus').click();
  await page.getByTestId('lotus-brew-volume-slider').fill('650');
  await page.getByTestId('lotus-mixer-drops-magnesium').fill('7');
  await page.getByTestId('lotus-mixer-drops-sodium').fill('2');
  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('lotus-brew-volume-slider')).toHaveValue('650');
  await expect(page.getByTestId('lotus-mixer-drops-magnesium')).toHaveValue('7');

  for (const reload of [false, true]) {
    await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
    if (reload) await page.reload();
    await page.getByTestId('tab-concentrates').click();
    await page.getByTestId('concentrate-goal-apax').click();
    await expect(page.getByTestId('apax-mix-water-volume')).toHaveValue('300');
    await expect(page.getByTestId('apax-mix-drop-count-apax-lab-tonik')).toHaveValue('9');
    await page.getByTestId('concentrate-goal-lotus').click();
    await expect(page.getByTestId('lotus-brew-volume-slider')).toHaveValue('650');
    await expect(page.getByTestId('lotus-mixer-drops-magnesium')).toHaveValue('7');
    await expect(page.getByTestId('lotus-mixer-drops-sodium')).toHaveValue('2');
  }
});

test('stacks the three goal cards without horizontal overflow on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await expect(page.getByTestId('concentrate-goal-diy')).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-lotus')).toBeVisible();
  await expect(page.getByTestId('concentrate-goal-apax')).toBeVisible();
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);

  await page.getByTestId('concentrate-goal-lotus').click();
  await page.getByTestId('lotus-bottle-volume-custom').click();
  await page.getByTestId('lotus-custom-bottle-volume-input').fill('160');
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);

  await page.getByTestId('concentrate-goal-apax').click();
  await page.getByTestId('apax-bottle-volume-custom').click();
  await page.getByTestId('apax-custom-bottle-volume-input').fill('160');
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )).toBe(true);
});

test('uses consistent visible concentration units across all three goal cards', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const visibleCopy = async () => (await page.locator('body').innerText()).toLowerCase();
  await expect.poll(visibleCopy).not.toMatch(/\bppm\b/);

  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect.poll(visibleCopy).not.toMatch(/\bppm\b/);

  await page.getByTestId('concentrate-goal-lotus').click();
  await expect(page.getByTestId('lotus-concentrate-strength')).toContainText('mg/L as CaCO₃');
  await expect.poll(visibleCopy).not.toMatch(/\bppm\b/);

  await page.getByTestId('concentrate-goal-apax').click();
  await expect(page.getByTestId('apax-strength')).toContainText('mg/L as CaCO₃');
  await expect.poll(visibleCopy).not.toMatch(/\bppm\b/);
});

test('shows the full each-drop box for every salt and form', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const saltPicker = page.getByRole('combobox', { name: 'DIY concentrate salt' });
  const formPicker = page.getByRole('combobox', { name: 'DIY concentrate hydration form' });
  const doseEditor = page.getByTestId('mass-stock-dose');
  await expect(doseEditor).toBeVisible();
  await saltPicker.selectOption('__show-all-salts__');
  const saltIds = await saltPicker.locator('option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  expect(saltIds.length).toBeGreaterThan(10);
  for (const saltId of saltIds) {
    await saltPicker.selectOption(saltId);
    const formCount = await formPicker.locator('option').count();
    for (let formIdx = 0; formIdx < formCount; formIdx += 1) {
      await formPicker.selectOption(String(formIdx));
      await expect(doseEditor, `${saltId} form ${formIdx}`).toBeVisible();
      await expect(doseEditor.getByRole('button', { name: 'ppm per drop', exact: true })).toBeVisible();
      await expect(doseEditor.getByRole('button', { name: 'mg of salt per drop', exact: true })).toBeVisible();
      await expect(page.getByTestId('single-salt-target-panel-caco3')).toBeVisible();
      await expect(page.getByTestId('single-salt-target-panel-salt-mg')).toBeVisible();
    }
  }
});

test('paints water in its own color and shows the Make amounts bold', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByRole('combobox', { name: 'DIY concentrate salt' }).selectOption('kcl');
  const make = page.getByTestId('mass-stock-preparation-card');
  await expect(make).toContainText(/Add [\d.]+ g water \(100 g total\)/);
  await expect(make.locator('[data-water-word]').first()).toHaveText('water');
  await expect(make.locator('[data-amount]')).toHaveCount(3);
  // Every other "water" on the page is painted by the page-wide highlight.
  await expect.poll(() => page.evaluate(() => (CSS as unknown as { highlights?: Map<string, { size: number }> }).highlights?.get('water')?.size ?? 0)).toBeGreaterThan(2);
});

test('keeps one per-drop number per basis, whatever the salt', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  const saltPicker = page.getByRole('combobox', { name: 'DIY concentrate salt' });
  const ppmButton = page.getByRole('button', { name: 'ppm per drop', exact: true });
  const mgButton = page.getByRole('button', { name: 'mg of salt per drop', exact: true });
  const ppmInput = page.getByLabel('DIY ppm per drop');
  const mgInput = page.getByLabel('DIY mg of salt per drop');

  await saltPicker.selectOption('mgso4');
  await ppmButton.click();
  await ppmInput.fill('3');
  await mgButton.click();
  await mgInput.fill('1');

  await saltPicker.selectOption('cacl2');
  await expect(mgButton).toHaveAttribute('aria-pressed', 'true');
  await expect(mgInput).toHaveValue('1');
  // 1 mg per drop of the new salt is what Make and the panels now describe.
  await expect(page.getByTestId('single-salt-target-panel-salt-mg')).toContainText('1.0 mg');
  await ppmButton.click();
  await expect(ppmInput).toHaveValue('3');
  await expect(page.getByTestId('single-salt-target-panel-caco3')).toContainText('3.0 ppm');

  await saltPicker.selectOption('kcl');
  await expect(ppmInput).toHaveValue('3');
  await mgButton.click();
  await expect(mgInput).toHaveValue('1');

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(mgInput).toHaveValue('1');
  await ppmButton.click();
  await expect(ppmInput).toHaveValue('3');
});

test('counts the sodium or potassium a chloride drop adds, since neither adds GH or KH', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  const saltPicker = page.getByRole('combobox', { name: 'DIY concentrate salt' });
  const ppmPanel = page.getByTestId('single-salt-target-panel-caco3');
  const mgPanel = page.getByTestId('single-salt-target-panel-salt-mg');

  await saltPicker.selectOption('nacl');
  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  await page.getByLabel('DIY ppm per drop').fill('5');
  // 5 mg/L Na in 450 mL is 2.25 mg Na, so 2.25 x 58.44 / 22.99 = 5.7 mg NaCl per drop.
  await expect(ppmPanel).toContainText('Na added to 450 mL');
  await expect(ppmPanel).toContainText('5.7 mg');
  await expect(ppmPanel).toContainText('5.0 ppm');
  // 5 mg NaCl carries 1.97 mg Na, 4.4 mg/L in 450 mL.
  await expect(mgPanel).toContainText('4.4 ppm');

  await saltPicker.selectOption('kcl');
  await page.getByRole('button', { name: 'ppm per drop', exact: true }).click();
  await page.getByLabel('DIY ppm per drop').fill('5');
  // 2.25 mg K x 74.551 / 39.098 = 4.3 mg KCl per drop; 5 mg KCl is 2.62 mg K, 5.8 mg/L.
  await expect(ppmPanel).toContainText('K added to 450 mL');
  await expect(ppmPanel).toContainText('4.3 mg');
  await expect(mgPanel).toContainText('5.8 ppm');
});

test('matches the first-open Single salt preparation to its displayed per-drop target', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const target = page.getByRole('textbox', { name: 'DIY ppm per drop' });
  await expect(target).toHaveValue('5');
  await page.getByTestId('mass-stock-advanced-strength').locator(':scope > summary').click();
  const perDrop = page.getByTestId('mass-diy-per-drop-equivalent');
  await expect(perDrop).toBeVisible();
  await expect(perDrop).toContainText('+5 ppm');
});

test('selects each goal card with Enter and Space', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const lotus = page.getByTestId('concentrate-goal-lotus');
  await lotus.focus();
  await page.keyboard.press('Enter');
  await expect(lotus).toHaveAttribute('aria-pressed', 'true');

  const apax = page.getByTestId('concentrate-goal-apax');
  await apax.focus();
  await page.keyboard.press('Space');
  await expect(apax).toHaveAttribute('aria-pressed', 'true');

  const diy = page.getByTestId('concentrate-goal-diy');
  await diy.focus();
  await page.keyboard.press('Enter');
  await expect(diy).toHaveAttribute('aria-pressed', 'true');
});

test('opens Recipe Concentrate with the active Alchemist salt target', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('25');

  await page.getByTestId('tab-concentrates').click();
  await expectRecipeHandoff(page, expectedStockSaltMassValue('mgso4', 25));
});

test('opens Recipe Concentrate with Brewer targets instead of Alchemist rows', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('');
  await page.getByTestId('mode-brewer').click();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');
  const defaultBrewerMass = await getMagnesiumStockSaltMass(page);
  expect(Number.parseFloat(defaultBrewerMass)).toBeGreaterThan(0);

  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await page.getByTestId('mode-alchemist').click();
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('100');
  await page.getByTestId('mode-brewer').click();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');
  expect(await getMagnesiumStockSaltMass(page)).toBe(defaultBrewerMass);
});

test('opens Recipe Concentrate with Watermancer dose overrides', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-watermancer').click();
  const magnesium = page.locator('.watermancer-salt-table__row').filter({ hasText: 'Magnesium Sulfate' });
  const notUsed = magnesium.getByRole('button', { name: 'Not used', exact: true });
  if (await notUsed.count()) await notUsed.click();
  await magnesium.getByLabel('Magnesium Sulfate dose in milligrams', { exact: true }).fill('30');

  await page.getByTestId('tab-concentrates').click();
  await expectRecipeHandoff(page, expectedStockSaltMassValue('mgso4', 0, 30));
});

test('Conflate handoff replaces the previous recipe bottles', async ({ page }) => {
  const staleRecipe = {
    id: 'conflate-saved-recipe',
    name: 'Conflate',
    salts: { mgso4: { target: '25', formIdx: 1 } },
  };
  await page.addInitScript(recipes => {
    localStorage.setItem('cwc-saved-recipes', JSON.stringify(recipes));
  }, [staleRecipe]);
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  const recipePicker = page.getByRole('button', { name: 'Select mineral recipe' });
  await recipePicker.click();
  const recipeGroup = page.getByRole('dialog', { name: 'Mineral recipes' })
    .getByRole('group', { name: 'My saved profiles' });
  const conflateOptions = recipeGroup.getByRole('option', { name: 'Recipe · Conflate', exact: true });
  await conflateOptions.nth(0).click();
  await page.getByRole('button', { name: 'Make Concentrate' }).click();
  await expect(page.getByTestId('diy-recipe-bottle-mgso4')).toBeVisible();

  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await page.getByRole('textbox', { name: 'Calcium Chloride target ppm', exact: true }).fill('12');
  await page.getByRole('textbox', { name: 'Potassium Chloride target ppm', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Sodium Chloride target ppm', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Potassium Bicarbonate target ppm', exact: true }).fill('10');
  await page.getByRole('textbox', { name: 'Sodium Bicarbonate target ppm', exact: true }).fill('8');
  await page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true }).fill('');
  await page.getByTestId('recipe-save-button').click();
  await page.getByTestId('recipe-save-update').click();
  await expect(recipePicker).toContainText('Conflate');
  await page.getByRole('button', { name: 'Make Concentrate' }).click();

  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('concentrate-diy-mode-recipe')).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByTestId('diy-recipe-salt-row-mgso4')).toHaveCount(0);
  await expect(page.getByTestId('diy-recipe-salt-row-kcl')).toBeVisible();
  await expect(page.getByTestId('diy-recipe-salt-row-khco3')).toBeVisible();
});

test('an empty active recipe opens DIY without deleting the previous recipe handoff', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-alchemist').click();
  const target = page.getByRole('textbox', { name: 'Magnesium Sulfate target ppm', exact: true });
  await target.fill('12');
  await page.getByTestId('tab-concentrates').click();
  await expectRecipeHandoff(page, expectedStockSaltMassValue('mgso4', 12));

  await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
  await target.fill('');
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('concentrate-goal-diy')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expectRecipeHandoff(page, expectedStockSaltMassValue('mgso4', 12));
});
test('lists the same salt recipe groups as the calculator picker, saved recipes included', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cwc-saved-recipes', JSON.stringify([{
    id: 'grouped-picker-saved', name: 'My house water', salts: { mgso4: { target: '20', formIdx: 1 } },
  }])));
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-recipe').click();

  await page.getByTestId('concentrate-recipe-picker').click();
  const menu = page.getByRole('dialog', { name: 'Mineral recipes' });
  const groups = await menu.getByRole('group').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
  expect(groups).toEqual([
    'Start',
    'My saved profiles',
    'Kimoi.coffee Recipes',
    'Robert Asami · Week 1',
    'Watering Hole · Filter',
    'Watering Hole · Tap-water proxy',
    'Watering Hole · Espresso',
  ]);
  await expect(menu.getByRole('option', { name: 'Recipe · My house water', exact: true })).toBeVisible();
  // HustinJam's waters need a bottled base water, so their salts alone cannot be bottled.
  await expect(menu.getByRole('option', { name: /HustinJam/ })).toHaveCount(0);
  await menu.getByRole('option', { name: 'Aviary — Filter', exact: true }).click();

  await expect(page.getByTestId('concentrate-recipe-picker')).toContainText('Aviary — Filter');
  // Aviary uses Epsom, calcium chloride and baking soda: one bottle each.
  await expect(page.getByTestId('diy-layout-separate-salts')).toContainText('3 bottles');
});
