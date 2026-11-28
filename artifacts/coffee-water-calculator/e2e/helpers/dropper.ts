import { expect, type Page } from '@playwright/test';

/** The shared dropper calibration window (DIY, Lotus drops and Peak Kitchen use the same one). */
export const dropperWindow = (page: Page) => page.getByTestId('dropper-calibration-dialog');

export async function openDropperWindow(page: Page) {
  if (!(await dropperWindow(page).isVisible())) {
    await page.getByTestId('dropper-calibration-open').first().click();
  }
  await expect(dropperWindow(page)).toBeVisible();
}

export async function closeDropperWindow(page: Page) {
  await page.getByTestId('dropper-calibration-done').click();
  await expect(dropperWindow(page)).toHaveCount(0);
}

/** Enter a measured water calibration for one tip, then close the window. */
export async function calibrateTip(page: Page, style: 'straight' | 'round', drops: string, grams: string) {
  await openDropperWindow(page);
  const label = style === 'straight' ? 'Straight' : 'Round';
  await page.getByRole('textbox', { name: `${label} tip measured drops` }).fill(drops);
  await page.getByRole('textbox', { name: `${label} tip water weight in grams` }).fill(grams);
  await closeDropperWindow(page);
}

/** Accept the default drops per mL for one tip, then close the window. */
export async function acceptDefaultTip(page: Page, style: 'straight' | 'round') {
  await openDropperWindow(page);
  await page.getByTestId(`dropper-use-default-${style}`).click();
  await closeDropperWindow(page);
}

/** Pick which tip the current card doses with (the small switch in the title row). */
export async function chooseTip(page: Page, style: 'straight' | 'round') {
  await page.getByTestId('dropper-tip-chip').getByRole('button', { name: style === 'straight' ? 'Straight' : 'Round', exact: true }).click();
}

export const dropperChipRate = (page: Page) => page.getByTestId('dropper-tip-chip-rate');
