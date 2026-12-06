import { expect, test } from '@playwright/test';
import { chooseTip, closeDropperWindow, dropperChipRate, openDropperWindow } from './helpers/dropper';

test('edits the shared tip calibration once and reuses it in DIY, Lotus Drops and the Guide', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.update', '1');
    const key = 'coffee-water-diy-concentrate-inputs';
    if (localStorage.getItem(key) !== null) return;
    localStorage.setItem(key, JSON.stringify({
      lotusCalibrationInputs: {
        straight: { dropsInput: '100', weightInput: '3', style: 'straight' },
        round: { dropsInput: '80', weightInput: '4', style: 'round' },
      },
    }));
  });

  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await openDropperWindow(page);

  const dropsInput = page.getByRole('textbox', { name: 'Straight tip measured drops' });
  const weightInput = page.getByRole('textbox', { name: 'Straight tip water weight in grams' });
  await expect(dropsInput).toHaveValue('100');
  await expect(weightInput).toHaveValue('3');
  await expect(page.getByRole('textbox', { name: 'Round tip measured drops' })).toHaveValue('80');
  await expect(page.getByRole('textbox', { name: 'Round tip water weight in grams' })).toHaveValue('4');
  await dropsInput.fill('120');
  await weightInput.fill('4');
  await expect(page.getByTestId('dropper-calibration-straight-rate')).toContainText('30.0 drops/mL measured');
  await closeDropperWindow(page);

  await chooseTip(page, 'straight');
  await expect(dropperChipRate(page)).toHaveText('30.0/mL · measured');
  await chooseTip(page, 'round');
  await expect(dropperChipRate(page)).toHaveText('20.0/mL · measured');

  await page.getByTestId('concentrate-goal-lotus').click();
  await openDropperWindow(page);
  await expect(page.getByRole('textbox', { name: 'Straight tip measured drops' })).toHaveValue('120');
  await expect(page.getByRole('textbox', { name: 'Straight tip water weight in grams' })).toHaveValue('4');
  await closeDropperWindow(page);

  await page.getByTestId('tab-watermancer-guide').click();
  await page.getByTestId('button-step-calibrate').click();
  await expect(page.getByLabel('Straight measured drops')).toHaveValue('120');
  await expect(page.getByLabel('Straight water weight in grams')).toHaveValue('4');
  await expect(page.getByLabel('Round measured drops')).toHaveValue('80');
  await expect(page.getByLabel('Round water weight in grams')).toHaveValue('4');

  await page.reload();
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-goal-lotus').click();
  await openDropperWindow(page);
  await expect(page.getByRole('textbox', { name: 'Straight tip measured drops' })).toHaveValue('120');
  await expect(page.getByRole('textbox', { name: 'Round tip measured drops' })).toHaveValue('80');
});
