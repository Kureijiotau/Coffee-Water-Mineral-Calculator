import { expect, test, type Locator, type Page } from '@playwright/test';

// Watermancer now opens with no target; these tests are about targets, so start from the safe profile.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'coffee-water-watermancer-target-source';
    if (!localStorage.getItem(key)) localStorage.setItem(key, 'safe-profile');
  });
});

const COMPACT_FOLLOW_KEY = 'coffee-water-watermancer-compact-follow';

async function openWatermancer(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const readings = page.getByRole('region', { name: 'Current ion readings' });
  await expect(readings).toBeVisible();
  return readings;
}

async function enableSaltAndSetDose(page: Page, saltName: string, doseMg: number) {
  const row = page.locator('.watermancer-salt-table__row').filter({ hasText: saltName });
  const dose = row.getByLabel(`${saltName} dose in milligrams`, { exact: true });
  const notUsedButton = row.getByRole('button', { name: 'Not used', exact: true });

  if (await notUsedButton.count()) {
    await notUsedButton.click();
  }

  await dose.fill(String(doseMg));
  return dose;
}

async function readPosition(element: Locator) {
  return element.evaluate(node => getComputedStyle(node).position);
}

async function readTop(element: Locator) {
  return element.evaluate(node => node.getBoundingClientRect().top);
}

async function expectClearOfPinnedDock(control: Locator, readings: Locator) {
  await control.scrollIntoViewIfNeeded();
  const controlBox = await control.boundingBox();
  const dockBox = await readings.boundingBox();
  expect(controlBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  expect(controlBox!.y + controlBox!.height).toBeLessThanOrEqual(dockBox!.y);
}

async function scrollStageControlIntoView(
  stage: Locator,
  anchor: Locator,
) {
  await stage.scrollIntoViewIfNeeded();
  await anchor.scrollIntoViewIfNeeded();
}

async function isFullyVisibleWithinRail(item: Locator, rail: Locator) {
  return item.evaluate(element => {
    const railElement = element.closest('[aria-label="Live ions and current mixture ratios"]');
    if (!railElement) return false;
    const itemRect = element.getBoundingClientRect();
    const railRect = railElement.getBoundingClientRect();
    return itemRect.left >= railRect.left && itemRect.right <= railRect.right;
  });
}

async function expectPinnedAndCompact(page: Page, readings: Locator) {
  await expect.poll(() => readPosition(readings)).toBe('fixed');
  const box = await readings.boundingBox();
  expect(box).not.toBeNull();
  // The chips wrap instead of scrolling sideways: up to three short rows on phones.
  expect(box!.height).toBeLessThan(180);

  const topBeforeScroll = await readTop(readings);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => readTop(readings)).toBeCloseTo(topBeforeScroll, 0);
}

async function createLiveSaltReadings(page: Page) {
  await enableSaltAndSetDose(page, 'Calcium Chloride', 100);
  const magnesiumDose = await enableSaltAndSetDose(page, 'Magnesium Sulfate', 100);

  const magnesiumReading = page.locator('[data-watermancer-ion="magnesium"]');
  const magnesiumCalciumRatio = page.locator('[data-watermancer-ratio="mg-ca"]');
  // Phones and short screens fold the ratios behind a chip.
  const ratiosToggle = page.getByTestId('watermancer-dock-ratios-toggle');
  if (await ratiosToggle.isVisible()) await ratiosToggle.click();
  await expect(magnesiumReading).toContainText(/\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?/);
  await expect(magnesiumReading).toHaveAttribute('aria-label', /Magnesium: .* target .* milligrams per liter/);
  await expect(magnesiumCalciumRatio).toBeVisible();
  await expect(magnesiumCalciumRatio).toContainText(/:1/);

  return { magnesiumDose, magnesiumReading, magnesiumCalciumRatio };
}

test('keeps compact readings pinned and preserves separate Classic Follow behavior', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const readings = await openWatermancer(page);

  await expectPinnedAndCompact(page, readings);
  const { magnesiumDose, magnesiumReading, magnesiumCalciumRatio } = await createLiveSaltReadings(page);

  const magnesiumBefore = await magnesiumReading.innerText();
  const ratioBefore = await magnesiumCalciumRatio.innerText();
  await magnesiumDose.fill('200');
  await expect.poll(() => magnesiumReading.innerText()).not.toBe(magnesiumBefore);
  await expect.poll(() => magnesiumCalciumRatio.innerText()).not.toBe(ratioBefore);
  await expect(magnesiumReading).toHaveAttribute('aria-label', /Updated\. Magnesium:/);

  await readings.getByRole('button', { name: 'Unpin compact ion readings from the screen' }).click();
  await expect.poll(() => page.evaluate(
    key => localStorage.getItem(key),
    COMPACT_FOLLOW_KEY,
  )).toBe('false');
  await page.reload();
  const watermancerButton = page.getByRole('button', { name: 'Watermancer', exact: true });
  await watermancerButton.click();
  const unpinnedReadings = page.getByRole('region', { name: 'Current ion readings' });
  await expect(unpinnedReadings.getByRole('button', { name: 'Keep compact ion readings visible while scrolling' })).toBeVisible();
  await expect.poll(() => readPosition(unpinnedReadings)).toBe('relative');

  await unpinnedReadings.getByRole('button', { name: 'Keep compact ion readings visible while scrolling' }).click();
  await expect.poll(() => page.evaluate(
    key => localStorage.getItem(key),
    COMPACT_FOLLOW_KEY,
  )).toBe('true');
  await page.reload();
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const repinnedReadings = page.getByRole('region', { name: 'Current ion readings' });
  await expectPinnedAndCompact(page, repinnedReadings);

  const display = page.getByRole('group', { name: 'Ion readings display' });
  await display.getByRole('button', { name: 'Classic', exact: true }).click();
  const classicFollow = page.getByRole('button', { name: 'Keep the ion readings card visible while scrolling' });
  await expect(classicFollow).toBeVisible();
  await classicFollow.click();
  const classicCard = page.getByRole('heading', { name: 'Current ion readings' })
    .locator('xpath=ancestor::div[contains(@class, "app-card")][1]');
  await expect.poll(() => readPosition(classicCard)).toBe('fixed');
  await expect(classicCard).toBeVisible();

  await page.getByRole('button', { name: 'Stop following the ion readings card while scrolling' }).click();
  await expect.poll(() => readPosition(classicCard)).toBe('relative');
  await display.getByRole('button', { name: 'Compact', exact: true }).click();
  await expect.poll(() => readPosition(page.getByRole('region', { name: 'Current ion readings' }))).toBe('fixed');
});

test('shows mobile live changes in wrapped chips with fill bars', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const readings = await openWatermancer(page);

  await expectPinnedAndCompact(page, readings);
  const { magnesiumDose, magnesiumReading, magnesiumCalciumRatio } = await createLiveSaltReadings(page);
  const rail = readings.locator('[aria-label="Live ions and current mixture ratios"]');
  const ratioBefore = await magnesiumCalciumRatio.innerText();
  const magnesiumBefore = await magnesiumReading.innerText();

  // Chips wrap onto more rows instead of scrolling sideways, so nothing hides past the edge.
  expect(await rail.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  const magnesiumFill = page.locator('[data-watermancer-ion-fill="magnesium"]');
  const fillBefore = await magnesiumFill.evaluate(element => parseFloat((element as HTMLElement).style.width));

  await magnesiumDose.fill('200');
  await expect.poll(() => magnesiumFill.evaluate(element => parseFloat((element as HTMLElement).style.width))).toBeGreaterThan(fillBefore);
  await expect.poll(() => magnesiumReading.innerText()).not.toBe(magnesiumBefore);
  await expect.poll(() => magnesiumCalciumRatio.innerText()).not.toBe(ratioBefore);
  await expect(magnesiumReading).toHaveAttribute('aria-label', /Updated\. Magnesium:/);
  await expect.poll(() => magnesiumReading.evaluate(item => {
    const railElement = item.closest('[aria-label="Live ions and current mixture ratios"]');
    if (!railElement) return false;
    const itemRect = item.getBoundingClientRect();
    const railRect = (railElement as HTMLElement).getBoundingClientRect();
    return itemRect.left >= railRect.left && itemRect.right <= railRect.right;
  })).toBe(true);
});

test('keeps pinned readings and Watermancer controls usable on short landscape screens', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  const readings = await openWatermancer(page);

  await expectPinnedAndCompact(page, readings);
  const { magnesiumDose, magnesiumReading } = await createLiveSaltReadings(page);

  const magnesiumBefore = await magnesiumReading.innerText();
  await magnesiumDose.fill('200');
  await expect.poll(() => magnesiumReading.innerText()).not.toBe(magnesiumBefore);
  await expect(magnesiumReading).toHaveAttribute('aria-label', /Updated\. Magnesium:/);
  await expectClearOfPinnedDock(magnesiumDose, readings);

  const rail = readings.locator('[aria-label="Live ions and current mixture ratios"]');
  await expect.poll(() => isFullyVisibleWithinRail(magnesiumReading, rail)).toBe(true);

  const calciumTargetCard = page.getByRole('button', { name: 'Edit Calcium target' });
  await expect(calciumTargetCard).toHaveAttribute('aria-label', 'Edit Calcium target');
  await calciumTargetCard.click();

  const calciumTargetInput = calciumTargetCard.locator('input');
  await expect(calciumTargetInput).toBeVisible();
  await expectClearOfPinnedDock(calciumTargetInput, readings);
  const calciumTargetBefore = Number(await calciumTargetInput.inputValue());
  await calciumTargetInput.fill(String(calciumTargetBefore + 1));
  await expect(calciumTargetInput).toHaveValue(String(calciumTargetBefore + 1));

  const sulfateRatio = readings.locator('[data-watermancer-ratio="cl-so4"]');
  expect(await rail.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await expect.poll(() => isFullyVisibleWithinRail(sulfateRatio, rail)).toBe(true);
  await sulfateRatio.click();
  await expect(sulfateRatio).toHaveAttribute('aria-label', /SO₄²⁻:Cl⁻ ratio/);
  await expect.poll(() => readPosition(readings)).toBe('fixed');
});

test('Watermancer target, salt, and matching controls stay clear of the pinned dock', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  const readings = await openWatermancer(page);
  await expect.poll(() => readPosition(readings)).toBe('fixed');

  const targetStage = page.locator('[data-watermancer-stage="target"]');
  const sodiumTargetCard = targetStage.locator('[aria-label="Edit Sodium target"]');
  await scrollStageControlIntoView(targetStage, sodiumTargetCard);
  await sodiumTargetCard.click();
  const sodiumTargetInput = sodiumTargetCard.locator('input');
  await expectClearOfPinnedDock(sodiumTargetInput, readings);
  const sodiumTargetBefore = Number(await sodiumTargetInput.inputValue());
  await sodiumTargetInput.fill(String(sodiumTargetBefore + 1));
  await expect(sodiumTargetInput).toHaveValue(String(sodiumTargetBefore + 1));

  const saltStage = page.locator('[data-watermancer-stage="salts"]');
  const firstSaltRow = saltStage.locator('.watermancer-salt-table__row').first();
  await scrollStageControlIntoView(saltStage, firstSaltRow);
  const magnesiumDose = await enableSaltAndSetDose(page, 'Magnesium Chloride', 100);
  await expectClearOfPinnedDock(magnesiumDose, readings);
  await magnesiumDose.fill('125');
  await expect(magnesiumDose).toHaveValue('125');

  const matchingStage = page.locator('[data-watermancer-stage="match"]');
  await expect(matchingStage).toBeVisible();
  const matchToggle = matchingStage.locator('[aria-controls="watermancer-auto-match-body"]');
  await scrollStageControlIntoView(matchingStage, matchToggle);
  await matchToggle.click();
  const guideMatch = matchingStage.locator('details').filter({ hasText: 'Guide the match' });
  const guideMatchSummary = guideMatch.locator('summary');
  await scrollStageControlIntoView(matchingStage, guideMatchSummary);
  await expectClearOfPinnedDock(guideMatchSummary, readings);
  await guideMatchSummary.click();
  await expect(guideMatch).toHaveAttribute('open', '');
  await expect.poll(() => readPosition(readings)).toBe('fixed');
});

test('shows target and final GH, KH, and modeled TDS in both readings layouts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const readings = await openWatermancer(page);
  const compactSummary = readings.locator('[data-watermancer-metric-summary]');
  const metricIds = ['gh', 'kh', 'tds'];
  const readMetricValues = async (summary: Locator) => Promise.all(
    metricIds.map(id => summary.locator(`[data-watermancer-metric="${id}"] span`).nth(1).innerText()),
  );

  await expect(compactSummary).toHaveAttribute('data-source', 'targets');
  for (const id of metricIds) {
    await expect(compactSummary.locator(`[data-watermancer-metric="${id}"]`)).toBeVisible();
  }
  await expect(compactSummary.locator('[data-watermancer-metric="tds"]'))
    .toHaveAttribute('aria-label', /Modeled TDS: .* mg\/L/);
  const targetValues = await readMetricValues(compactSummary);

  const display = page.getByRole('group', { name: 'Ion readings display' });
  await display.getByRole('button', { name: 'Classic', exact: true }).click();
  const classicSummary = page.getByTestId('watermancer-classic-metric-summary');
  const classicRatios = page.getByTestId('watermancer-classic-ratios');
  await expect(classicSummary).toHaveAttribute('data-source', 'targets');
  await expect(classicSummary.getByTestId('text-watermancer-metric-context'))
    .toContainText(/targets · Preview/);
  await expect.poll(async () => {
    const ratiosBottom = await classicRatios.evaluate(element => element.getBoundingClientRect().bottom);
    const summaryTop = await classicSummary.evaluate(element => element.getBoundingClientRect().top);
    return summaryTop >= ratiosBottom;
  }).toBe(true);
  await expect.poll(() => readMetricValues(classicSummary)).toEqual(targetValues);

  await display.getByRole('button', { name: 'Compact', exact: true }).click();
  await createLiveSaltReadings(page);
  await expect(compactSummary).toHaveAttribute('data-source', 'final-mixture');
  const finalValues = await readMetricValues(compactSummary);
  expect(finalValues).not.toEqual(targetValues);

  await compactSummary.getByRole('button', { name: 'Show target metrics' }).click();
  await expect(compactSummary).toHaveAttribute('data-source', 'targets');
  await expect.poll(() => readMetricValues(compactSummary)).toEqual(targetValues);

  await display.getByRole('button', { name: 'Classic', exact: true }).click();
  await expect(classicSummary).toHaveAttribute('data-source', 'targets');
  await expect.poll(() => readMetricValues(classicSummary)).toEqual(targetValues);
  await expect(classicSummary.getByTestId('text-watermancer-metric-context'))
    .toHaveText('Mineral summary');

  await classicSummary.getByRole('button', { name: 'Final mixture', exact: true }).click();
  await expect(classicSummary).toHaveAttribute('data-source', 'final-mixture');
  await expect.poll(() => readMetricValues(classicSummary)).toEqual(finalValues);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => classicSummary.evaluate(summary => {
    const bounds = summary.getBoundingClientRect();
    const metricBounds = [...summary.querySelectorAll('[data-watermancer-metric]')]
      .map(metric => metric.getBoundingClientRect());
    return summary.scrollWidth <= summary.clientWidth + 1
      && metricBounds.every(metric => metric.left >= bounds.left - 1 && metric.right <= bounds.right + 1);
  })).toBe(true);
  await expect.poll(async () => {
    const ratiosBottom = await classicRatios.evaluate(element => element.getBoundingClientRect().bottom);
    const summaryTop = await classicSummary.evaluate(element => element.getBoundingClientRect().top);
    return summaryTop >= ratiosBottom;
  }).toBe(true);
});

test('toggles pairwise ion percentages and keeps the choice across readings layouts', async ({ page }) => {
  const readings = await openWatermancer(page);
  const readingsView = page.getByRole('group', { name: 'Ion readings display' });

  await readingsView.getByRole('button', { name: 'Classic', exact: true }).click();
  const relationship = page.getByTestId('watermancer-ion-relationship');
  const readTargetPpm = async (ion: string) => {
    const value = await page.locator(`[data-watermancer-ion-row="${ion}"] > span`).last().innerText();
    const match = value.match(/\/\s*([\d.]+)/);
    if (!match) throw new Error(`Could not read ${ion} target ppm from "${value}"`);
    return Number(match[1]);
  };

  const [potassium, magnesium, sodium, calcium] = await Promise.all([
    readTargetPpm('potassium'),
    readTargetPpm('magnesium'),
    readTargetPpm('sodium'),
    readTargetPpm('calcium'),
  ]);
  const expectedPercent = (numerator: number, denominator: number) => (
    denominator > 0 ? `${((numerator / denominator) * 100).toFixed(1)}%` : '—'
  );

  await expect(relationship).toHaveAttribute('data-view', 'combined');
  await expect(relationship).toHaveAttribute('aria-label', 'Switch to pairwise ion ratios');
  await relationship.click();
  await expect(relationship).toHaveAttribute('data-view', 'pairwise');
  await expect(relationship).toHaveAttribute('aria-label', 'Switch to combined ion ratios');
  await expect(relationship.getByTestId('watermancer-ratio-k-mg'))
    .toContainText(expectedPercent(potassium, magnesium));
  await expect(relationship.getByTestId('watermancer-ratio-na-ca'))
    .toContainText(expectedPercent(sodium, calcium));

  await readingsView.getByRole('button', { name: 'Compact', exact: true }).click();
  await expect(relationship).toHaveAttribute('data-view', 'pairwise');
  await relationship.click();
  await expect(relationship).toHaveAttribute('data-view', 'combined');
  await expect(relationship).toContainText('ppm');

  await readingsView.getByRole('button', { name: 'Classic', exact: true }).click();
  await expect(relationship).toHaveAttribute('data-view', 'combined');
  await relationship.click();
  await expect(relationship.getByTestId('watermancer-ratio-k-mg')).toContainText('K÷Mg');
  await expect(relationship.getByTestId('watermancer-ratio-na-ca')).toContainText('Na÷Ca');
});

test('shows silica readings and recipe steps only after adding drops', async ({ page }) => {
  const readings = await openWatermancer(page);
  await page.getByRole('group', { name: 'Ion readings display' })
    .getByRole('button', { name: 'Classic', exact: true }).click();
  const silicaRow = page.getByTestId('watermancer-silica-row');
  const silicaDecrease = page.getByTestId('watermancer-silica-decrease');
  const silicaIncrease = page.getByTestId('watermancer-silica-increase');
  const silicaTargetToggle = page.getByTestId('watermancer-silica-target-toggle');
  const silicaTargetCard = page.getByTestId('watermancer-silica-ion-card');

  await expect(silicaRow).toHaveClass(/watermancer-salt-table__row/);
  await expect(silicaRow).toContainText('0 drops · 0.0 mg');
  await expect(silicaRow).toContainText('0.00 mg/L');
  await expect(silicaTargetCard).toBeHidden();
  await expect(silicaTargetToggle).toHaveText('Not used');
  await expect(silicaRow.getByTestId('watermancer-silica-target-toggle')).toBeVisible();
  await expect(silicaDecrease).toBeDisabled();
  await expect(readings.getByText('Silica (SiO₂)', { exact: true })).toHaveCount(0);

  await silicaIncrease.click();
  await expect(silicaRow).toContainText('1 drop · 12.5 mg');
  await expect(silicaRow).toContainText('12.50 mg/L');
  await expect(page.getByText('Silica (SiO₂)', { exact: true }).first()).toBeVisible();

  await silicaTargetToggle.click();
  await expect(silicaTargetCard).toBeVisible();
  await expect(silicaTargetCard.getByTestId('watermancer-silica-target-toggle')).toHaveCount(0);
  const silicaTargetInput = page.getByTestId('watermancer-silica-target-input');
  await expect(silicaTargetInput).toHaveCount(0);
  const silicaTargetValue = page.getByTestId('watermancer-silica-target-value');
  await expect(silicaTargetValue).toHaveText('12.5ppm');
  await page.getByTestId('watermancer-silica-target-edit').click();
  await expect(silicaTargetInput).toHaveValue('12.5');
  await silicaTargetInput.fill('25');
  await page.getByTestId('watermancer-silica-target-done').click();
  await expect(silicaTargetInput).toHaveCount(0);
  await expect(silicaRow).toContainText('2 drops · 25.0 mg');
  await expect(silicaTargetValue).toHaveText('25.0ppm');

  await silicaIncrease.click();
  await expect(silicaRow).toContainText('3 drops · 37.5 mg');
  await expect(silicaTargetValue).toHaveText('37.5ppm');

  await page.getByRole('button', { name: 'Open recipe steps' }).click();
  const silicaStep = page.getByTestId('recipe-silica-step');
  await expect(silicaStep).toContainText('3 drops · 37.5 mg');
  await expect(silicaStep).toContainText('37.50 mg/L');
});

test('on phones the pinned dock carries Recipe steps instead of the floating button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const readings = await openWatermancer(page);

  await expect(page.getByTestId('watermancer-recipe-steps')).toBeHidden();
  const dockSteps = readings.getByTestId('watermancer-dock-recipe-steps');
  await expect(dockSteps).toBeVisible();

  await dockSteps.click();
  await expect(page.getByRole('dialog').filter({ hasText: /step-by-step/i })).toBeVisible();
  const dockBox = await readings.boundingBox();
  expect(dockBox).not.toBeNull();
  const dockOnTop = await page.evaluate(
    ({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('section[aria-label="Current ion readings"]')),
    { x: dockBox!.x + 12, y: dockBox!.y + 12 },
  );
  expect(dockOnTop).toBe(false);
});

test('on wide screens Recipe steps stays a floating button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const readings = await openWatermancer(page);

  await expect(page.getByTestId('watermancer-recipe-steps')).toBeVisible();
  await expect(readings.getByTestId('watermancer-dock-recipe-steps')).toBeHidden();
});
