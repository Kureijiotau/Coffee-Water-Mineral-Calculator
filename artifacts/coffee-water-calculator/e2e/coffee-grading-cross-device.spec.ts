import { expect, test, type Page } from '@playwright/test';

const deployedAppUrl = process.env.COFFEE_GRADING_SYNC_URL;
const storageStatePath = process.env.COFFEE_GRADING_SYNC_STORAGE_STATE;

async function openCoffeeGrading(page: Page) {
  await page.goto(deployedAppUrl!);
  await page.getByRole('tab', { name: 'Coffee grading', exact: true }).click();
  await expect(page.getByTestId('coffee-grading-tab')).toBeVisible();
}

test('saved grades converge across two signed-in sessions while an unsaved card stays local', async ({ browser }) => {
  test.skip(
    !deployedAppUrl || !storageStatePath,
    'Set COFFEE_GRADING_SYNC_URL and COFFEE_GRADING_SYNC_STORAGE_STATE to run against a deployed signed-in account.',
  );

  const deviceA = await browser.newContext({ storageState: storageStatePath });
  const deviceB = await browser.newContext({ storageState: storageStatePath });
  const pageA = await deviceA.newPage();
  const pageB = await deviceB.newPage();
  const uniqueName = `Cross-device coffee ${Date.now()}`;

  try {
    await openCoffeeGrading(pageA);
    await openCoffeeGrading(pageB);

    // An unsaved card is only screen state; it must not reach the other session.
    await pageB.getByTestId('input-coffee-name').fill(`${uniqueName} draft`);
    await expect(pageA.getByText(`${uniqueName} draft`, { exact: true })).toHaveCount(0);
    await openCoffeeGrading(pageB);

    // Save on device A, then load the other session from the same account.
    await pageA.getByTestId('input-coffee-name').fill(uniqueName);
    await pageA.getByTestId('input-cva-overall').fill('8');
    await pageA.getByTestId('button-save-grade').click();
    await expect(pageA.getByTestId('coffee-grade-caption')).toContainText('Saved');
    const card = pageA.locator('[data-testid^="card-coffee-grade-"]').filter({ hasText: uniqueName });
    await expect(card).toHaveCount(1);
    const gradeId = (await card.getAttribute('data-testid'))!.replace('card-coffee-grade-', '');

    await openCoffeeGrading(pageB);
    await expect(pageB.getByTestId(`name-coffee-grade-${gradeId}`)).toHaveText(uniqueName);
    await expect(pageB.getByTestId(`score-coffee-grade-${gradeId}`)).toHaveText('81.00');

    // Edit on device B; device A must load the newer version, not its stale copy.
    await pageB.getByTestId(`button-edit-coffee-grade-${gradeId}`).click();
    await pageB.getByTestId('input-coffee-name').fill(`${uniqueName} edited`);
    await pageB.getByTestId('button-save-grade').click();
    await expect(pageB.getByTestId('coffee-grade-caption')).toContainText('Updated');

    await openCoffeeGrading(pageA);
    await expect(pageA.getByTestId(`name-coffee-grade-${gradeId}`)).toHaveText(`${uniqueName} edited`);

    // Delete from A, then make sure B cannot bring back its older copy.
    await pageA.getByTestId(`button-delete-coffee-grade-${gradeId}`).click();
    await pageA.getByTestId(`button-confirm-delete-coffee-grade-${gradeId}`).click();
    await expect(pageA.getByTestId(`card-coffee-grade-${gradeId}`)).toHaveCount(0);

    await openCoffeeGrading(pageB);
    await expect(pageB.getByTestId(`card-coffee-grade-${gradeId}`)).toHaveCount(0);
    await expect(pageB.getByText(`${uniqueName} draft`, { exact: true })).toHaveCount(0);
  } finally {
    await deviceA.close();
    await deviceB.close();
  }
});
