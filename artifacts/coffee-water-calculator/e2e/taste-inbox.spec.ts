import { expect, test } from '@playwright/test';

const recipe = {
  batchMl: 1000, pureWaterMl: 966, silicaDrops: 0,
  waters: [{ name: 'Evian', volumeMl: 34, ions: { Ca: 80 } }],
  salts: [{ id: 'mgcl2', formIdx: 0, mg: 24 }],
  finalIons: { Mg: 4.8, Cl: 12.4 },
};
const submissions = [
  {
    id: '6f1c1c1e-0000-4000-8000-000000000001', submittedAt: '2026-12-27T03:31:54.000Z', name: 'Morning cup',
    method: 'Pour-over', grinder: 'C40', roast: 'Light', recipe, notes: 'Bright and clean',
    intensities: { sweetness: 0, juiciness: 2, acidity: 3, body: 3, dryness: 1, bitterness: 2, clarity: 5 },
    prediction: { sweetness: 0.5, juiciness: 0.62, acidity: 0.4, body: 0.3, dryness: 0.1, clarity: 0.8 },
  },
  {
    id: '6f1c1c1e-0000-4000-8000-000000000002', submittedAt: '2026-12-26T20:00:00.000Z', name: 'Old entry',
    method: 'Espresso', grinder: 'K6', roast: 'Medium', recipe, notes: null,
    intensities: { sweetness: 1, juiciness: 1, acidity: 1, body: 1, dryness: 1, aroma: 4 },
    prediction: { sweetness: 0.5 },
  },
];

test('the hidden inbox asks for the key once, lists submissions and locks again', async ({ page }) => {
  const keys: string[] = [];
  await page.route('**/api/taste-feedback', route => {
    const key = route.request().headers().authorization ?? '';
    keys.push(key);
    if (key !== 'Bearer correct horse battery staple') {
      return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Wrong key.' }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ submissions }) });
  });
  await page.goto('/inbox');
  await expect(page.getByRole('heading', { name: /Tasting inbox/ })).toBeVisible();
  const key = page.getByLabel('Inbox key');
  await key.fill('nope');
  await page.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong key.');
  await expect(key).toBeVisible();

  await key.fill('correct horse battery staple');
  await page.getByRole('button', { name: 'Open' }).click();
  const cards = page.getByTestId('inbox-submission');
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText('Morning cup');
  await expect(cards.first()).toContainText('Pour-over · C40 · Light');
  await expect(cards.first()).toContainText('Bright and clean');
  await expect(cards.first().getByRole('row', { name: /Clarity/ })).toContainText('Strong');
  await expect(cards.first().getByRole('row', { name: /Clarity/ })).toContainText('80%');
  await expect(cards.first().getByRole('row', { name: /Bitterness/ })).toContainText('–');
  await expect(cards.nth(1).getByRole('row', { name: /Aroma/ })).toContainText('Pronounced');

  // The key is remembered on this device until Lock.
  await page.reload();
  await expect(cards).toHaveCount(2);
  await page.getByRole('button', { name: 'Lock' }).click();
  await expect(page.getByLabel('Inbox key')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Inbox key')).toBeVisible();
  expect(keys).not.toContain('Bearer ');
});
