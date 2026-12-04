import { expect, test } from '@playwright/test';

test('every tab, calculator mode and concentrate card opens without errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(`page error: ${error.message}`));
  page.on('console', message => {
    if (message.type() === 'error' && !/Failed to load resource|net::ERR|404|401|403|favicon/i.test(message.text())) {
      problems.push(`console: ${message.text()}`);
    }
  });
  await page.goto('/');

  for (const mode of ['brewer', 'alchemist', 'watermancer'] as const) {
    await page.getByTestId(`mode-${mode}`).click();
    await expect(page.getByTestId(`mode-${mode}`)).toHaveAttribute('aria-pressed', 'true');
  }
  for (const tab of ['Concentrates', 'Mixer', 'Coffee grading', 'R. Asami Guide', 'Watermancer Guide', 'Calculator']) {
    await page.getByRole('tab', { name: tab, exact: true }).click();
    await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(300);
  }
  await page.getByTestId('tab-concentrates').click();
  for (const goal of ['diy', 'lotus', 'apax'] as const) {
    await page.getByTestId(`concentrate-goal-${goal}`).click();
    await expect(page.getByTestId('concentrate-workspace-heading')).toBeVisible();
  }
  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await expect(page.getByTestId('mass-stock-preparation-card')).toBeVisible();
  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await expect(page.getByTestId('concentrate-recipe-picker')).toBeVisible();

  expect(problems).toEqual([]);
});
