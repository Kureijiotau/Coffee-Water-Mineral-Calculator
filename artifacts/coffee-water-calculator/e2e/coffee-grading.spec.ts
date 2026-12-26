import { expect, test, type Page } from '@playwright/test';

const GRADES_KEY = 'cwm.waterTastings.v1';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(gradesKey => {
    localStorage.setItem('watermancer.concentrates-tour.v1', 'seen');
    localStorage.setItem('watermancer.mixer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.v1', 'seen');
    localStorage.setItem('watermancer.brewer-tour.update', '1');
    localStorage.setItem('watermancer.alchemist-tour.v1', 'seen');
    localStorage.setItem('watermancer.alchemist-tour.update', '1');
    localStorage.setItem('watermancer.watermancer-tour.v1', 'seen');
    localStorage.setItem('watermancer.watermancer-tour.update', '1');
    const clearedFlag = '__coffee_grading_e2e_storage_cleared__';
    if (sessionStorage.getItem(clearedFlag) === 'yes') return;
    localStorage.removeItem(gradesKey);
    localStorage.removeItem('cwm.coffeeGrading.lastChoices.v1');
    sessionStorage.setItem(clearedFlag, 'yes');
  }, GRADES_KEY);
});

async function openCoffeeGrading(page: Page) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Coffee grading', exact: true }).click();
  await expect(page.getByTestId('coffee-grading-tab')).toBeVisible();
}

async function storedGrades(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{"records":[],"deletions":[]}'), GRADES_KEY);
}

const SECTIONS = ['fragrance', 'aroma', 'flavor', 'aftertaste', 'acidity', 'sweetness', 'mouthfeel', 'overall'] as const;

test('grades a coffee on the CVA card, then edits and deletes it', async ({ page }) => {
  await openCoffeeGrading(page);
  const score = page.getByTestId('value-coffee-score');
  const caption = page.getByTestId('coffee-grade-caption');

  // Every part starts at 5, so a fresh card already reads 79.
  await expect(score).toHaveText('79.00');
  for (const id of SECTIONS) await expect(page.getByTestId(`value-cva-${id}`)).toHaveText('5');

  await page.getByTestId('input-coffee-name').fill('Ethiopia Guji');
  await page.getByTestId('button-brew-pour-over').click();
  const values = [7, 8, 7, 6, 8, 7, 6, 8];
  for (const [index, id] of SECTIONS.entries()) {
    await page.getByTestId(`input-cva-${id}`).fill(String(values[index]));
  }
  // 0.65625 × 57 + 52.75 = 90.156, rounded to the nearest quarter.
  await expect(score).toHaveText('90.25');
  await expect(caption).toHaveText('Overall 8 · Excellent · a standout cup, rare');
  await page.getByTestId('input-cva-mouthfeel').fill('9');
  await expect(caption).toHaveText('Mouthfeel 9 · Outstanding · plush, like syrup');
  await expect(page.getByTestId('readout-cva-mouthfeel')).toContainText('Rare: one of the best cups');
  await expect(page.getByTestId('input-cva-mouthfeel')).toHaveAttribute('aria-valuetext', '9, Outstanding, plush, like syrup');
  await page.getByTestId('input-cva-mouthfeel').fill('6');
  await expect(caption).toHaveText('Mouthfeel 6 · Good · smooth and round');
  await expect(score).toHaveText('90.25');

  await page.getByTestId('button-defect-potato').click();
  await expect(score).toHaveText('86.25');
  await expect(caption).toHaveText('Defect −4');
  await page.getByTestId('button-defect-none').click();
  await expect(score).toHaveText('90.25');

  // A flavor family opens its own words; closing it clears them.
  await expect(page.getByTestId('button-flavor-berry')).toHaveCount(0);
  await page.getByTestId('button-flavor-fruity').click();
  await page.getByTestId('button-flavor-berry').click();
  await page.getByTestId('button-flavor-fruity').click();
  await expect(page.getByTestId('button-flavor-berry')).toHaveCount(0);
  await page.getByTestId('button-flavor-fruity').click();
  await expect(page.getByTestId('button-flavor-berry')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('button-flavor-berry').click();
  await page.getByTestId('button-flavor-floral').click();

  // A word opens its own notes right after it, one level further; closing the family clears both.
  const flavors = page.getByRole('group', { name: 'Flavors' });
  await expect(page.getByTestId('button-flavor-brown-sugar')).toHaveCount(0);
  await page.getByTestId('button-flavor-sweet').click();
  await expect(page.getByTestId('button-flavor-panela')).toHaveCount(0);
  await page.getByTestId('button-flavor-brown-sugar').click();
  await expect(page.getByTestId('button-flavor-brown-sugar')).toHaveAttribute('aria-expanded', 'true');
  const chipIds = () => flavors.getByRole('button').evaluateAll(buttons => buttons.map(button => button.getAttribute('data-testid')));
  const ids = await chipIds();
  expect(ids.indexOf('button-flavor-caramel')).toBe(ids.indexOf('button-flavor-brown-sugar') + 1);
  await expect(page.getByTestId('button-flavor-panela')).toHaveAttribute('data-flavor-depth', '2');
  await expect(page.getByRole('group', { name: 'Brown sugar notes' })).toContainText('Panela');
  await page.getByTestId('button-flavor-panela').click();
  await expect(page.getByTestId('button-flavor-panela')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('button-flavor-sweet').click();
  await expect(page.getByTestId('button-flavor-brown-sugar')).toHaveCount(0);
  await expect(page.getByTestId('button-flavor-panela')).toHaveCount(0);
  await page.getByTestId('button-flavor-sweet').click();
  await expect(page.getByTestId('button-flavor-brown-sugar')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('button-flavor-sweet').click();

  // Pick a berry note too; the saved card lists the most specific notes.
  await page.getByTestId('button-flavor-berry').click();
  await page.getByTestId('button-flavor-berry').click();
  await page.getByTestId('button-flavor-blackcurrant').click();

  await page.getByTestId('select-coffee-water').selectOption('safe-profile');
  await page.getByTestId('toggle-coffee-notes').click();
  await page.getByTestId('input-coffee-notes').fill('Jammy as it cooled.');

  await page.getByTestId('button-save-grade').click();
  await expect(caption).toHaveText('Saved · 90.25');
  await expect(page.getByTestId('count-coffee-grades')).toHaveText('1');
  const card = page.locator('[data-testid^="card-coffee-grade-"]');
  await expect(card).toContainText('90.25');
  await expect(card).toContainText('Ethiopia Guji');
  await expect(card).toContainText('Pour-over');
  const savedNotes = card.locator('[data-testid^="tags-coffee-grade-"] span');
  await expect(savedNotes).toHaveText(['Floral', 'Blackcurrant']);
  await expect(card).toContainText('Jammy as it cooled.');

  // The card is ready for the next cup: scores back at 5, same brewer and water.
  await expect(score).toHaveText('79.00');
  await expect(page.getByTestId('input-coffee-name')).toHaveValue('');
  await expect(page.getByTestId('button-brew-pour-over')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('select-coffee-water')).toHaveValue('safe-profile');
  await expect(page.getByTestId('button-flavor-fruity')).toHaveAttribute('aria-pressed', 'false');

  const saved = await storedGrades(page);
  expect(saved.records).toHaveLength(1);
  const [record] = saved.records;
  expect(record).toMatchObject({
    scoringVersion: 3,
    coffee: { name: 'Ethiopia Guji', brewMethod: 'Pour-over' },
    scores: { fragrance: 7, aroma: 8, flavor: 7, aftertaste: 6, acidity: 8, sweetness: 7, mouthfeel: 6, overall: 8 },
    flavorTags: ['fruity', 'floral', 'berry', 'blackcurrant'],
    water: { sourceId: 'safe-profile' },
    notes: 'Jammy as it cooled.',
  });
  expect(record).not.toHaveProperty('defect');

  // It survives a reload and opens again for editing.
  await openCoffeeGrading(page);
  await page.getByTestId(`button-edit-coffee-grade-${record.id}`).click();
  await expect(page.getByTestId('input-coffee-name')).toHaveValue('Ethiopia Guji');
  await expect(page.getByTestId('value-cva-aroma')).toHaveText('8');
  await expect(score).toHaveText('90.25');
  await page.getByTestId('input-cva-overall').fill('9');
  await expect(score).toHaveText('90.75');
  await page.getByTestId('button-save-grade').click();
  await expect(caption).toHaveText('Updated · 90.75');
  await expect(page.getByTestId('count-coffee-grades')).toHaveText('1');
  await expect(page.getByTestId(`score-coffee-grade-${record.id}`)).toHaveText('90.75');

  await page.getByTestId(`button-delete-coffee-grade-${record.id}`).click();
  await page.getByTestId(`button-confirm-delete-coffee-grade-${record.id}`).click();
  await expect(page.getByTestId('empty-coffee-grades')).toBeVisible();
  const afterDelete = await storedGrades(page);
  expect(afterDelete.records).toEqual([]);
  expect(afterDelete.deletions.map((marker: { id: string }) => marker.id)).toEqual([record.id]);
});

test('hovering explains a slider almost at once, and a flavor only after a long pause', async ({ page }) => {
  await openCoffeeGrading(page);

  await page.getByTestId('row-cva-acidity').hover();
  await expect(page.getByTestId('tip-cva-acidity')).toContainText('Rate how pleasant it is, not how strong.', { timeout: 1500 });

  // The Aroma tip sits over the Fragrance slider, yet a click there still moves that slider.
  await page.getByTestId('row-cva-aroma').hover();
  const aromaTip = page.getByTestId('tip-cva-aroma');
  await expect(aromaTip).toBeVisible({ timeout: 1500 });
  const tip = await aromaTip.boundingBox();
  const slider = await page.getByTestId('input-cva-fragrance').boundingBox();
  if (!tip || !slider) throw new Error('The tip or the Fragrance slider is not on screen');
  const x = Math.max(tip.x, slider.x) + 4;
  const y = slider.y + slider.height / 2;
  expect(x).toBeLessThan(Math.min(tip.x + tip.width, slider.x + slider.width));
  expect(y).toBeGreaterThan(tip.y);
  expect(y).toBeLessThan(tip.y + tip.height);
  await page.mouse.click(x, y);
  await expect(page.getByTestId('value-cva-fragrance')).not.toHaveText('5');

  await page.getByTestId('button-flavor-floral').hover();
  await page.waitForTimeout(3000);
  await expect(page.getByTestId('tip-flavor-floral')).toHaveCount(0);
  await expect(page.getByTestId('tip-flavor-floral')).toContainText('jasmine', { timeout: 5000 });

  await page.getByTestId('button-defect-potato').hover();
  await page.waitForTimeout(3000);
  await expect(page.getByTestId('tip-defect-potato')).toHaveCount(0);
  await expect(page.getByTestId('tip-defect-potato')).toContainText('Takes 4 off the score.', { timeout: 5000 });
});

test('a graded cup saves as a label-style PNG', async ({ page }) => {
  await openCoffeeGrading(page);
  await page.getByTestId('input-coffee-name').fill('Ethiopia Guji');
  await page.getByTestId('input-cva-overall').fill('9');
  await page.getByTestId('button-flavor-floral').click();
  await page.getByTestId('button-save-grade').click();
  const [record] = (await storedGrades(page)).records;

  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId(`button-image-coffee-grade-${record.id}`).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^ethiopia-guji-\d{4}-\d{2}-\d{2}-81\.75\.png$/);
  await expect(page.getByTestId('coffee-grade-caption')).toHaveText('Image saved');

  const path = await download.path();
  const { readFile } = await import('node:fs/promises');
  const png = await readFile(path);
  expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
  // 1080 px wide, taller than wide, like a card.
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBeGreaterThan(1080);
});

test('old water tastings are deleted for good when the app opens', async ({ page }) => {
  await page.addInitScript(gradesKey => {
    const seededFlag = '__coffee_grading_e2e_old_tastings__';
    if (sessionStorage.getItem(seededFlag) === 'yes') return;
    localStorage.setItem(gradesKey, JSON.stringify({
      version: 2,
      records: [
        {
          id: 'water-tasting-legacy',
          profileSourceId: 'saved:water',
          profileNameSnapshot: 'Bright Water',
          coffee: { name: 'Old cup' },
          descriptorIds: [],
          ratings: { clarity: 6 },
          createdAt: '2026-09-01T09:00:00.000Z',
          updatedAt: '2026-09-01T09:00:00.000Z',
        },
        {
          id: 'water-tasting-cva',
          profileSourceId: 'saved:water',
          profileNameSnapshot: 'Bright Water',
          coffee: { name: 'Older cup' },
          descriptorIds: [],
          scoringVersion: 2,
          descriptive: {},
          affective: { overall: 7 },
          createdAt: '2026-10-01T09:00:00.000Z',
          updatedAt: '2026-10-01T09:00:00.000Z',
        },
      ],
      deletions: [],
    }));
    sessionStorage.setItem(seededFlag, 'yes');
  }, GRADES_KEY);

  await openCoffeeGrading(page);
  await expect(page.getByTestId('empty-coffee-grades')).toBeVisible();
  await expect(page.getByText('Old cup')).toHaveCount(0);
  const stored = await storedGrades(page);
  expect(stored.records).toEqual([]);
  expect(stored.deletions).toEqual([
    { id: 'water-tasting-legacy', deletedAt: '2026-12-04T00:00:00.000Z' },
    { id: 'water-tasting-cva', deletedAt: '2026-12-04T00:00:00.000Z' },
  ]);
});

test('the history sorts by coffee name when asked, newest first by default', async ({ page }) => {
  await openCoffeeGrading(page);
  for (const name of ['Zambia', 'Brazil']) {
    await page.getByTestId('input-coffee-name').fill(name);
    await page.getByTestId('button-save-grade').click();
    await expect(page.getByTestId('coffee-grade-caption')).toContainText('Saved');
  }
  const names = page.locator('[data-testid^="name-coffee-grade-"]');
  await expect(names).toHaveText(['Brazil', 'Zambia']);
  await page.getByTestId('button-grade-sort-name').click();
  await expect(names).toHaveText(['Brazil', 'Zambia']);
  await page.getByTestId('input-coffee-name').fill('Colombia');
  await page.getByTestId('button-save-grade').click();
  await expect(names).toHaveText(['Brazil', 'Colombia', 'Zambia']);
  await page.getByTestId('button-grade-sort-newest').click();
  await expect(names).toHaveText(['Colombia', 'Brazil', 'Zambia']);
});
