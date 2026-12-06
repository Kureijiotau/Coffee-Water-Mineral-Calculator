import { expect, test, type Page } from '@playwright/test';
import { calibrateTip } from './helpers/dropper';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const tour of ['concentrates', 'brewer', 'alchemist', 'watermancer', 'mixer']) {
      localStorage.setItem(`watermancer.${tour}-tour.v1`, 'seen');
      localStorage.setItem(`watermancer.${tour}-tour.update`, '1');
    }
  });
});

async function openSingleSalt(page: Page, saltId: string) {
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();
  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  await page.getByLabel('DIY concentrate salt').selectOption(saltId);
}

const bottleRow = (page: Page) => page.getByTestId('diy-single-mixer-bottle');

test('saves a bottle with its dropper calibration, updates it once weighed, and doses it in the Mixer', async ({ page }) => {
  await openSingleSalt(page, 'mgso4');
  await calibrateTip(page, 'straight', '20', '1');

  // The save button sits right under the bottle, with how its drop was found.
  const row = bottleRow(page);
  const save = row.getByRole('button', { name: /^Save .+ to My bottles$/ });
  await expect(save).toBeVisible();
  await expect(row.getByTestId(/^save-bottle-.+-calibration$/)).toContainText('Straight tip · drop size from water: 20 drops weighed 1 g');
  await save.click();
  await expect(row.getByTestId(/^save-bottle-.+-saved$/)).toContainText('In My bottles as');
  await expect(page.getByTestId('bottle-shelf-count')).toHaveText('1');

  // Weighing drops of the bottle itself changes its drop, so the saved bottle can be brought up to date.
  await page.getByTestId('mass-stock-advanced-strength').locator('summary').first().click();
  await page.getByTestId('mass-stock-calibration').locator('summary').click();
  await page.getByLabel(/counted stock drops$/).fill('25');
  await page.getByLabel(/measured stock weight$/).fill('1.5');
  await page.getByRole('button', { name: 'Use measured stock calibration' }).click();
  const outdated = row.getByTestId(/^save-bottle-.+-outdated$/);
  await expect(outdated).toContainText('has a different drop weight');
  await expect(outdated).toContainText('Saved: Straight tip · drop size from water');
  await expect(outdated).toContainText('Now: Straight tip · 25 drops of this bottle weighed 1.5 g');
  await outdated.getByTestId(/^save-bottle-.+-update$/).click();
  await expect(row.getByTestId(/^save-bottle-.+-saved$/)).toBeVisible();
  await expect(row.getByTestId(/^save-bottle-.+-calibration$/)).toContainText('25 drops of this bottle weighed 1.5 g');
  await expect(page.getByTestId('bottle-shelf-count')).toHaveText('1');
  // The note goes away after a few seconds; a saved bottle needs no button.
  await expect(row.getByTestId(/^save-bottle-.+-saved$/)).toBeHidden({ timeout: 8000 });
  await expect(save).toHaveCount(0);

  const panel = page.getByTestId('bottle-shelf-panel');
  await panel.locator('summary').click();
  await expect(panel.getByTestId('shelf-bottle-calibration')).toHaveText('Straight tip · 25 drops of this bottle weighed 1.5 g · 1 drop = 0.06 g');

  // The Mixer says which tip to dose it with.
  await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
  await page.getByTestId('mixer-add-bottle').click();
  const picker = page.getByTestId('mixer-picker-bottle');
  await expect(picker.getByTestId('mixer-option-bottle').first()).toContainText('straight tip, weighed drops');
  await picker.getByTestId('mixer-option-bottle').first().click();
  await expect(page.getByTestId('mixer-part-calibration')).toHaveText('Straight tip · 25 drops of this bottle weighed 1.5 g');
});

test('a bottle on the usual drop says so and points to grams', async ({ page }) => {
  await openSingleSalt(page, 'mgso4');
  const calibration = bottleRow(page).getByTestId(/^save-bottle-.+-calibration$/);
  await expect(calibration).toContainText('tip · usual drop size, not weighed');
  await expect(calibration).toContainText('Doses in grams don’t depend on the drop.');
});
