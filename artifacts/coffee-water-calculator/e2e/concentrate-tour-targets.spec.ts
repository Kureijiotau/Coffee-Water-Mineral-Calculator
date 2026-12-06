import { expect, test, type Page } from '@playwright/test';
import { pickConcentrateRecipe } from './helpers/recipePicker';

const tourDialog = (page: Page) => page.getByRole('dialog', { name: 'Concentrates tour' });

/** Walk a tour to its end and check that every step spotlights something visible on screen. */
async function walkTour(page: Page) {
  await page.getByTestId('concentrate-tour-trigger').click();
  await expect(tourDialog(page)).toBeVisible();
  const progress = page.getByTestId('concentrate-guided-tour-progress');
  const total = Number((await progress.innerText()).split(' of ')[1]);
  const titles: string[] = [];
  for (let step = 1; step <= total; step += 1) {
    await expect(progress).toHaveText(`${step} of ${total}`);
    const target = await page.getByTestId('concentrate-guided-tour-spotlight').getAttribute('data-target-testid');
    expect(target, `step ${step} has a target`).toBeTruthy();
    await expect(page.getByTestId(target!).first(), `step ${step} target ${target}`).toBeVisible();
    titles.push((await tourDialog(page).getByRole('heading').first().innerText()).trim());
    await page.getByRole('button', { name: step === total ? 'Finish' : 'Next', exact: true }).click();
  }
  await expect(tourDialog(page)).toBeHidden();
  return titles;
}

test('every Concentrates tour step points at something on screen, including the dropper switch', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cwc-saved-recipes', JSON.stringify([{
    id: 'tour-check', name: 'Tour check', salts: { mgso4: { target: '20', formIdx: 1 }, khco3: { target: '40', formIdx: 0 } },
  }])));
  await page.goto('/');
  await page.getByTestId('tab-concentrates').click();

  await page.getByTestId('concentrate-diy-mode-recipe').click();
  await pickConcentrateRecipe(page, 'Recipe · Tour check');
  expect(await walkTour(page)).toEqual(['Choose your recipe and layout', 'Make your concentrate', 'Your dropper', 'Dose your brewing water', 'Save bottles for the Mixer']);

  await page.getByTestId('concentrate-diy-mode-stock-builder').click();
  expect(await walkTour(page)).toEqual(['Choose a salt and bottle', 'Set what each drop adds', 'Make your bottle', 'Your dropper', 'Dose your brewing water', 'Save bottles for the Mixer']);

  await page.getByTestId('concentrate-goal-lotus').click();
  expect(await walkTour(page)).toEqual(['Choose a Lotus stock', 'Make your bottle', 'Your dropper', 'Dose your brewing water', 'Save bottles for the Mixer']);

  await page.getByTestId('concentrate-goal-apax').click();
  expect(await walkTour(page)).toEqual(['Choose a Peak Kitchen bottle', 'Make your bottle', 'Your dropper', 'Dose your brewing water', 'Save bottles for the Mixer']);
});
