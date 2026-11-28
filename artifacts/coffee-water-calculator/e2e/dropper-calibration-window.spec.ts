import { expect, test } from '@playwright/test';

test('asks once to calibrate the dropper on the first Concentrates visit, then stays out of the way', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('dropper-window-test-started')) return;
    sessionStorage.setItem('dropper-window-test-started', '1');
    localStorage.removeItem('watermancer.dropper-calibration-prompt.v1');
  });
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const dialog = page.getByTestId('dropper-calibration-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('Calibrate your dropper');
  // The tour waits until the dropper window is closed.
  await expect(page.getByRole('dialog', { name: /tour/i })).toHaveCount(0);

  await dialog.getByTestId('dropper-use-default-straight').click();
  await expect(dialog.getByTestId('dropper-calibration-straight-rate')).toContainText('default (accepted)');
  await dialog.getByTestId('dropper-calibration-done').click();
  await expect(dialog).toHaveCount(0);

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await expect(page.getByTestId('dropper-calibration-dialog')).toHaveCount(0);

  // Each card's title row reopens it and shows the selected tip's rate.
  for (const goal of ['diy', 'lotus', 'apax'] as const) {
    await page.getByTestId(`concentrate-goal-${goal}`).click();
    const chip = page.getByTestId('dropper-tip-chip');
    await expect(chip).toContainText('/mL');
    await chip.getByTestId('dropper-calibration-open').click();
    await expect(page.getByTestId('dropper-calibration-dialog')).toBeVisible();
    await page.getByTestId('dropper-calibration-done').click();
  }

  // A measured calibration is shared by every card.
  await page.getByTestId('dropper-calibration-open').click();
  await page.getByRole('textbox', { name: 'Straight tip measured drops' }).fill('100');
  await page.getByRole('textbox', { name: 'Straight tip water weight in grams' }).fill('4');
  await page.getByTestId('dropper-calibration-done').click();
  await page.getByTestId('concentrate-goal-diy').click();
  await page.getByTestId('dropper-tip-chip').getByRole('button', { name: 'Straight', exact: true }).click();
  await expect(page.getByTestId('dropper-tip-chip-rate')).toContainText('25.0/mL · measured');
});
