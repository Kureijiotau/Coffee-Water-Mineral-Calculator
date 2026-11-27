import { expect, test } from '@playwright/test';

test('remembers separate liter and gallon batch inputs', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-brewer').click();

  const litersInput = page.getByRole('textbox', { name: 'Final batch volume in liters' });
  await litersInput.fill('1.5');
  await page.getByRole('button', { name: 'Switch volume units to gallons' }).click();

  const gallonsInput = page.getByRole('textbox', { name: 'Final batch volume in gallons' });
  await expect(gallonsInput).toHaveValue('1');
  await gallonsInput.fill('1.9');
  await page.getByRole('button', { name: 'Switch volume units to liters' }).click();
  await expect(litersInput).toHaveValue('1.5');
  await page.getByRole('button', { name: 'Switch volume units to gallons' }).click();
  await expect(gallonsInput).toHaveValue('1.9');
});

test('switching between units preserves each entered batch value', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-brewer').click();

  let volumeInput = page.getByRole('textbox', { name: 'Final batch volume in liters' });
  let toggle = page.getByRole('button', { name: 'Switch volume units to gallons' });
  await expect(volumeInput).toHaveValue('1');
  await toggle.click();

  volumeInput = page.getByRole('textbox', { name: 'Final batch volume in gallons' });
  await expect(volumeInput).toHaveValue('1');
  await volumeInput.fill('2');
  await page.getByRole('button', { name: 'Switch volume units to liters' }).click();

  const litersInput = page.getByRole('textbox', { name: 'Final batch volume in liters' });
  await expect(litersInput).toHaveValue('1');
});

test('the concentrate mixer switches brewing water units between mL, L, and Gal', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const doseSection = page.getByTestId('diy-single-dose-section');
  const slider = page.getByTestId('diy-single-brew-volume-slider');
  await expect(slider).toHaveValue('1000');
  await expect(doseSection).toContainText('1000 mL');
  await doseSection.getByRole('button', { name: 'L', exact: true }).click();
  await expect(doseSection).toContainText('1 L');
  await doseSection.getByRole('button', { name: 'Gal', exact: true }).click();
  await expect(doseSection).toContainText('0.264 Gal');
  await doseSection.getByRole('button', { name: 'mL', exact: true }).click();
  await expect(doseSection).toContainText('1000 mL');
});

test('calculator unit switches keep their separate default values', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('mode-brewer').click();

  await expect(page.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('1');
  await page.getByRole('button', { name: 'Switch volume units to gallons' }).click();
  await expect(page.getByRole('textbox', { name: 'Final batch volume in gallons' })).toHaveValue('1');

  await page.getByRole('button', { name: 'Switch volume units to liters' }).click();
  await expect(page.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('1');
  await page.getByRole('button', { name: 'Switch volume units to gallons' }).click();
  await expect(page.getByRole('textbox', { name: 'Final batch volume in gallons' })).toHaveValue('1');

  await page.getByRole('button', { name: 'Switch volume units to liters' }).click();
  await expect(page.getByRole('textbox', { name: 'Final batch volume in liters' })).toHaveValue('1');
});

test('concentrate mixer preserves the selected brewing water volume across unit switches', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  const doseSection = page.getByTestId('diy-single-dose-section');
  const slider = page.getByTestId('diy-single-brew-volume-slider');
  await slider.fill('500');
  await doseSection.getByRole('button', { name: 'L', exact: true }).click();
  await expect(doseSection).toContainText('0.5 L');
  await doseSection.getByRole('button', { name: 'mL', exact: true }).click();
  await expect(slider).toHaveValue('500');
});
