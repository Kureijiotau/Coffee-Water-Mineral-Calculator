import { expect, test, type Page } from '@playwright/test';

// Watermancer now opens with no target; these tests are about targets, so start from the safe profile.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const key = 'coffee-water-watermancer-target-source';
    if (!localStorage.getItem(key)) localStorage.setItem(key, 'safe-profile');
  });
});

const SAVED_PROFILE_SORT_KEY = 'coffee-water-profile-picker-sort-mode';
const SAVED_PROFILES_KEY = 'cwm.watermancerProfiles';
const SAVED_RECIPES_KEY = 'cwc-saved-recipes';
const TEST_SEED_MARKER = 'watermancer-profile-save-test-seeded';

const existingOptionsNewestFirst = [
  'Profile · Zebra water',
  'Recipe · Espresso recipe',
  'Profile · Beta water',
];

function makeProfile(id: string, name: string) {
  return {
    id,
    name,
    targets: {
      calcium: 20,
      magnesium: 5,
      sodium: 2,
      potassium: 1,
      bicarbonate: 30,
      sulfate: 10,
      chloride: 8,
      citrates: 0,
    },
  };
}

async function seedSavedItems(page: Page): Promise<void> {
  await page.addInitScript(({ profilesKey, recipesKey, sortKey, seedMarker, profiles, recipes }) => {
    if (localStorage.getItem(seedMarker) === 'true') return;
    localStorage.setItem(profilesKey, JSON.stringify(profiles));
    localStorage.setItem(recipesKey, JSON.stringify(recipes));
    localStorage.setItem(sortKey, 'newest-first');
    localStorage.setItem(seedMarker, 'true');
  }, {
    profilesKey: SAVED_PROFILES_KEY,
    recipesKey: SAVED_RECIPES_KEY,
    sortKey: SAVED_PROFILE_SORT_KEY,
    seedMarker: TEST_SEED_MARKER,
    profiles: [
      makeProfile('watermancer-1000000000000-beta', 'Beta water'),
      makeProfile('watermancer-1100000000000-zebra', 'Zebra water'),
    ],
    recipes: [{
      id: `saved-${(1_050_000_000_000).toString(36)}-abcde`,
      name: 'Espresso recipe',
      salts: { nacl: { target: '10', formIdx: 0 } },
    }],
  });
}

async function openSavedPicker(page: Page) {
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
  return page.getByRole('dialog', { name: 'Mineral recipes' });
}

async function expectSavedOrder(page: Page, expected: string[]): Promise<void> {
  const picker = await openSavedPicker(page);
  const savedGroup = picker.getByRole('group', { name: 'My saved profiles' });
  await expect(savedGroup).toBeVisible();
  const labels = await savedGroup.getByRole('option').allTextContents();
  expect(labels.map(label => label.trim())).toEqual(expected);
  await page.getByRole('button', { name: 'Select mineral recipe' }).click();
}

for (const viewport of [
  { label: 'desktop', width: 1280, height: 900 },
  { label: 'narrow', width: 390, height: 844 },
]) {
  test(`saves a Watermancer profile and selects it in Mixer responsively at ${viewport.label} width`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await seedSavedItems(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

    await expect(page.getByRole('heading', { name: /^set your target water$/i })).toBeVisible();
    await expectSavedOrder(page, existingOptionsNewestFirst);

    const pickerBeforeSave = await openSavedPicker(page);
    await expect(
      pickerBeforeSave.getByRole('group', { name: 'Kimoi.coffee Recipes' }).getByRole('option').first(),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Select mineral recipe' }).click();

    const beginSave = await page.evaluate(() => performance.now());
    await page.getByTestId('watermancer-profile-edit').click();
    await page.getByTestId('watermancer-ion-target-calcium').fill('31.5');
    await page.getByTestId('watermancer-profile-save-as-new').click();
    const profileName = page.getByPlaceholder('Name your profile');
    await expect(profileName).toBeVisible();
    const editorOpenMs = await page.evaluate(start => performance.now() - start, beginSave);
    expect(editorOpenMs, 'opening the save editor should not pause the UI').toBeLessThan(2_500);

    await profileName.fill('Browser save profile');
    const beginCommit = await page.evaluate(() => performance.now());
    await page.getByTestId('watermancer-profile-save-as-new-confirm').click();

    const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
    await expect(targetPicker).toContainText('Profile · Browser save profile');
    const saveAndSelectMs = await page.evaluate(start => performance.now() - start, beginCommit);
    expect(saveAndSelectMs, 'saving and selecting the new profile should not pause the UI').toBeLessThan(2_500);

    await expect.poll(async () => page.evaluate(profileStorageKey => {
      const profiles = JSON.parse(localStorage.getItem(profileStorageKey) ?? '[]') as Array<{ name: string }>;
      return profiles.some(profile => profile.name === 'Browser save profile');
    }, SAVED_PROFILES_KEY)).toBe(true);
    const savedProfiles = await page.evaluate(profileStorageKey => JSON.parse(
      localStorage.getItem(profileStorageKey) ?? '[]',
    ) as Array<{ id: string; name: string; targets: Record<string, number> }>, SAVED_PROFILES_KEY);
    expect(savedProfiles.map(profile => profile.name)).toContain('Browser save profile');
    const savedProfile = savedProfiles.find(profile => profile.name === 'Browser save profile');
    expect(savedProfile).toBeDefined();
    expect(savedProfile!.targets.calcium).toBe(31.5);

    const pickerAfterSave = await openSavedPicker(page);
    const savedGroup = pickerAfterSave.getByRole('group', { name: 'My saved profiles' });
    const selectedProfile = savedGroup.getByRole('option', { name: 'Profile · Browser save profile' });
    await expect(selectedProfile).toHaveAttribute('aria-selected', 'true');
    await expect(
      pickerAfterSave.getByRole('group', { name: 'Kimoi.coffee Recipes' }).getByRole('option').first(),
    ).toBeVisible();
    const savedSort = pickerAfterSave.getByRole('button', { name: 'Sort saved' });
    await savedSort.click();
    const sortDialog = page.getByRole('dialog', { name: 'Sort saved profiles' });
    await expect(
      sortDialog.getByRole('radio', { name: 'Date added · Newest first' }),
    ).toHaveAttribute('aria-checked', 'true');
    await sortDialog.getByRole('button', { name: 'Done' }).click();
    const labelsAfterSave = await savedGroup.getByRole('option').allTextContents();
    expect(labelsAfterSave.map(label => label.trim())).toEqual([
      'Profile · Browser save profile',
      ...existingOptionsNewestFirst,
    ]);
    await page.getByRole('button', { name: 'Select mineral recipe' }).click();

    await page.getByRole('tab', { name: 'Mixer', exact: true }).click();
    await page.getByTestId('mixer-add-recipe').click();
    await page.getByTestId('mixer-picker-recipe')
      .getByRole('button', { name: 'Add Browser save profile', exact: true })
      .click();
    const row = page.getByTestId('mixer-part').filter({ hasText: 'Browser save profile' });
    await expect(row).toHaveAttribute('data-part-kind', 'recipe');
    await expect(row).toContainText('Watermancer saved profile');

    // Poured as the whole litre, the jug reads the profile's own values.
    const amount = row.getByTestId('mixer-part-amount');
    await amount.fill('1');
    await amount.press('Tab');
    await page.getByRole('button', { name: 'Show full ion breakdown' }).click();
    for (const [ionId, value] of Object.entries(savedProfile!.targets)) {
      if (!(value > 0)) continue;
      await expect(page.getByTestId(`mixer-breakdown-${ionId}`)).toContainText(String(Number(value.toFixed(2))));
    }
  });
}

test('creates and selects a named zero-target Watermancer profile immediately', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  await page.getByTestId('watermancer-profile-new').click();
  const nameInput = page.getByTestId('watermancer-new-profile-name');
  await expect(nameInput).toBeFocused();
  await expect(page.getByRole('button', { name: 'Create zero-target profile' })).toBeDisabled();
  await nameInput.fill('Zero target profile');
  await nameInput.press('Enter');

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(targetPicker).toContainText('Profile · Zero target profile');
  await expect.poll(async () => page.evaluate(profilesKey => {
    const profiles = JSON.parse(localStorage.getItem(profilesKey) ?? '[]') as Array<{
      id: string;
      name: string;
      targets: Record<string, number>;
    }>;
    return profiles.find(profile => profile.name === 'Zero target profile') ?? null;
  }, SAVED_PROFILES_KEY)).toMatchObject({
    name: 'Zero target profile',
    targets: {
      bicarbonate: 0,
      calcium: 0,
      chloride: 0,
      citrates: 0,
      magnesium: 0,
      potassium: 0,
      sodium: 0,
      sulfate: 0,
    },
  });

  await page.reload();
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  await expect(targetPicker).toContainText('Profile · Zero target profile');
});

test('canceling the zero-target profile name prompt leaves saved profiles and selection unchanged', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const selectedSourceBefore = await targetPicker.textContent();
  const profilesBefore = await page.evaluate(profilesKey => localStorage.getItem(profilesKey), SAVED_PROFILES_KEY);

  await page.getByTestId('watermancer-profile-new').click();
  await page.getByTestId('watermancer-new-profile-name').fill('Do not save');
  await page.getByRole('button', { name: 'Cancel new profile' }).click();

  await expect(page.getByTestId('watermancer-new-profile-form')).toHaveCount(0);
  await expect(targetPicker).toHaveText(selectedSourceBefore ?? '');
  expect(await page.evaluate(profilesKey => localStorage.getItem(profilesKey), SAVED_PROFILES_KEY))
    .toBe(profilesBefore);
});

test('overwrites only the selected profile targets and keeps that profile selected', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const picker = await openSavedPicker(page);
  await picker.getByRole('group', { name: 'My saved profiles' })
    .getByRole('option', { name: 'Profile · Beta water' }).click();
  await expect(targetPicker).toContainText('Profile · Beta water');

  await page.getByTestId('watermancer-profile-edit').click();
  const calciumTarget = page.getByTestId('watermancer-ion-target-calcium');
  await expect(calciumTarget).toBeVisible();
  await calciumTarget.fill('37.5');
  await page.getByTestId('watermancer-profile-overwrite').click();

  await expect(targetPicker).toContainText('Profile · Beta water');
  await expect.poll(async () => page.evaluate(profilesKey => {
    const profiles = JSON.parse(localStorage.getItem(profilesKey) ?? '[]') as Array<{
      id: string;
      name: string;
      targets: Record<string, number>;
    }>;
    return profiles.find(profile => profile.id === 'watermancer-1000000000000-beta') ?? null;
  }, SAVED_PROFILES_KEY)).toMatchObject({
    id: 'watermancer-1000000000000-beta',
    name: 'Beta water',
    targets: {
      calcium: 37.5,
      magnesium: 5,
      sodium: 2,
      potassium: 1,
      bicarbonate: 30,
      sulfate: 10,
      chloride: 8,
      citrates: 0,
    },
  });
});

test('renames the selected profile when overwriting its target edits', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const picker = await openSavedPicker(page);
  await picker.getByRole('group', { name: 'My saved profiles' })
    .getByRole('option', { name: 'Profile · Beta water' }).click();

  await page.getByTestId('watermancer-profile-edit').click();
  const profileName = page.getByTestId('watermancer-profile-rename-input');
  await expect(profileName).toHaveValue('Beta water');
  await profileName.fill('  Beta water renamed  ');
  await page.getByTestId('watermancer-ion-target-calcium').fill('37.5');
  await page.getByTestId('watermancer-profile-overwrite').click();

  await expect(targetPicker).toContainText('Profile · Beta water renamed');
  await expect.poll(async () => page.evaluate(profilesKey => {
    const profiles = JSON.parse(localStorage.getItem(profilesKey) ?? '[]') as Array<{
      id: string;
      name: string;
      targets: Record<string, number>;
    }>;
    return profiles.find(profile => profile.id === 'watermancer-1000000000000-beta') ?? null;
  }, SAVED_PROFILES_KEY)).toMatchObject({
    id: 'watermancer-1000000000000-beta',
    name: 'Beta water renamed',
    targets: {
      calcium: 37.5,
      magnesium: 5,
      sodium: 2,
      potassium: 1,
      bicarbonate: 30,
      sulfate: 10,
      chloride: 8,
      citrates: 0,
    },
  });
});

test('renames a saved recipe without changing its salt data or ion draft', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const picker = await openSavedPicker(page);
  await picker.getByRole('option', { name: 'Recipe · Espresso recipe' }).click();
  await expect(targetPicker).toContainText('Recipe · Espresso recipe');

  await page.getByTestId('watermancer-profile-edit').click();
  const recipeName = page.getByTestId('watermancer-profile-rename-input');
  await expect(recipeName).toHaveValue('Espresso recipe');
  const calciumTarget = page.getByTestId('watermancer-ion-target-calcium');
  await calciumTarget.fill('37.5');

  const renameButton = page.getByTestId('watermancer-recipe-rename');
  await recipeName.fill('   ');
  await expect(page.getByText('Recipe name cannot be empty.')).toBeVisible();
  await expect(renameButton).toBeDisabled();

  await recipeName.fill('  Espresso recipe renamed  ');
  await renameButton.click();
  await expect(targetPicker).toContainText('Recipe · Espresso recipe renamed');
  await expect(page.getByRole('status').getByText('Recipe renamed.')).toBeVisible();
  await expect(calciumTarget).toHaveValue('37.5');

  await page.getByRole('button', { name: 'Cancel target editing' }).click();
  const savedRecipeId = `saved-${(1_050_000_000_000).toString(36)}-abcde`;
  await expect.poll(() => page.evaluate(({ recipesKey, id }) => {
    const recipes = JSON.parse(localStorage.getItem(recipesKey) ?? '[]') as Array<{
      id: string;
      name: string;
      salts: Record<string, { target: string; formIdx: number }>;
    }>;
    return recipes.find(recipe => recipe.id === id) ?? null;
  }, { recipesKey: SAVED_RECIPES_KEY, id: savedRecipeId })).toMatchObject({
    id: savedRecipeId,
    name: 'Espresso recipe renamed',
    salts: { nacl: { target: '10', formIdx: 0 } },
  });
});

test('rejects a blank rename and cancels both profile edit drafts', async ({ page }) => {
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const picker = await openSavedPicker(page);
  await picker.getByRole('group', { name: 'My saved profiles' })
    .getByRole('option', { name: 'Profile · Beta water' }).click();
  const savedProfilesBefore = await page.evaluate(
    profilesKey => localStorage.getItem(profilesKey),
    SAVED_PROFILES_KEY,
  );

  await page.getByTestId('watermancer-profile-edit').click();
  const profileName = page.getByTestId('watermancer-profile-rename-input');
  await profileName.fill('   ');
  await page.getByTestId('watermancer-ion-target-calcium').fill('37.5');
  await expect(page.getByText('Profile name cannot be empty.')).toBeVisible();
  const overwriteButton = page.getByTestId('watermancer-profile-overwrite');
  await expect(overwriteButton).toBeDisabled();

  await page.getByRole('button', { name: 'Cancel target editing' }).click();
  await expect(profileName).toHaveCount(0);
  await expect(targetPicker).toContainText('Profile · Beta water');
  await expect.poll(() => page.evaluate(
    profilesKey => localStorage.getItem(profilesKey),
    SAVED_PROFILES_KEY,
  )).toBe(savedProfilesBefore);
});

test('Save offers Update for a saved profile only when the final readings differ, and the toolbar stays on one row', async ({ page }) => {
  await page.setViewportSize({ width: 1009, height: 900 });
  await seedSavedItems(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();

  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const picker = await openSavedPicker(page);
  await picker.getByRole('group', { name: 'My saved profiles' })
    .getByRole('option', { name: 'Profile · Beta water' }).click();
  await expect(targetPicker).toContainText('Profile · Beta water');
  // A profile with only ion targets gets matched salts on pick; clear them so this test is about Update alone.
  const doses = page.getByRole('textbox', { name: /dose in milligrams/ });
  await expect.poll(async () => (await doses.evaluateAll(inputs => inputs.filter(input => Number((input as HTMLInputElement).value) > 0).length)), { timeout: 60_000 })
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Reset salt doses' }).click();

  const finalOverwrite = page.getByTestId('watermancer-profile-overwrite-final');
  const save = page.getByTestId('watermancer-profile-save');
  await save.click();
  await expect(page.getByTestId('watermancer-save-current-form')).toBeVisible();
  await expect(finalOverwrite).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel saving' }).click();

  // Half a litre of a 30 mg/L sodium water in a 1 L batch: a final mix that differs from the saved targets.
  await page.getByRole('button', { name: 'Add water source' }).click();
  const water = page.getByTestId('mineral-water-entry').first();
  await water.getByTestId('mineral-water-volume').fill('500');
  await water.getByTestId('mineral-water-ion-sodium').fill('30');

  const toolbar = page.getByTestId('watermancer-profile-toolbar');
  const toolbarButtons = toolbar.locator('button:visible');
  await expect(toolbar.getByTestId('watermancer-profile-new')).toBeVisible();
  await expect(toolbar.getByTestId('watermancer-profile-edit')).toBeVisible();
  await expect(toolbar.getByRole('button', { name: 'Delete saved profile Beta water' })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: 'Download current profile' })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: 'Import water profile' })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: 'Reset Watermancer inputs' })).toBeVisible();
  await expect(toolbar.getByTestId('watermancer-strength-toggle')).toBeVisible();
  const buttonTops = await toolbarButtons.evaluateAll(buttons => (
    buttons.map(button => button.getBoundingClientRect().top)
  ));
  expect(Math.max(...buttonTops) - Math.min(...buttonTops)).toBeLessThanOrEqual(1);

  // Update sits in the Save form; the button itself is the confirmation, with no pop-up.
  const popups: string[] = [];
  page.on('dialog', dialog => { popups.push(dialog.message()); void dialog.dismiss(); });
  await save.click();
  await expect(finalOverwrite).toHaveText('Update “Beta water”');
  await expect(page.getByTestId('watermancer-save-current-confirm')).toHaveText('Save as new');
  await finalOverwrite.click();
  await expect(page.getByTestId('watermancer-save-current-form')).toHaveCount(0);
  await save.click();
  await expect(finalOverwrite).toHaveCount(0);
  expect(popups).toEqual([]);
  await expect.poll(async () => page.evaluate(profilesKey => {
    const profiles = JSON.parse(localStorage.getItem(profilesKey) ?? '[]') as Array<{
      id: string;
      targets: Record<string, number>;
      finishedIons?: Record<string, number>;
    }>;
    return profiles.find(profile => profile.id === 'watermancer-1000000000000-beta') ?? null;
  }, SAVED_PROFILES_KEY)).toMatchObject({
    id: 'watermancer-1000000000000-beta',
    targets: { calcium: 0, magnesium: 0, sodium: 15, bicarbonate: 0, chloride: 0, sulfate: 0 },
    finishedIons: { calcium: 0, magnesium: 0, sodium: 15, bicarbonate: 0, chloride: 0, sulfate: 0 },
  });
});

test('keeps the selected Watermancer target when sync replaces its duplicate ID', async ({ page }) => {
  const previousProfile = makeProfile('local-water-target', 'Saved target');
  const survivingProfile = { ...previousProfile, id: 'cloud-water-target' };
  await page.addInitScript(({ profilesKey, targetKey, profile }) => {
    localStorage.setItem(profilesKey, JSON.stringify([profile]));
    localStorage.setItem(targetKey, `saved:${profile.id}`);
  }, {
    profilesKey: SAVED_PROFILES_KEY,
    targetKey: 'coffee-water-watermancer-target-source',
    profile: previousProfile,
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(targetPicker).toContainText('Profile · Saved target');

  await page.evaluate(({ profilesKey, profile }) => {
    localStorage.setItem(profilesKey, JSON.stringify([profile]));
    window.dispatchEvent(new Event('cwm:account-sync-remote-change'));
  }, { profilesKey: SAVED_PROFILES_KEY, profile: survivingProfile });

  await expect(targetPicker).toContainText('Profile · Saved target');
  await expect.poll(() => page.evaluate(targetKey => localStorage.getItem(targetKey), 'coffee-water-watermancer-target-source'))
    .toBe('saved:cloud-water-target');

  const pickerDialog = async () => {
    await targetPicker.click();
    return page.getByRole('dialog', { name: 'Mineral recipes' });
  };
  let dialog = await pickerDialog();
  await expect(dialog.getByRole('option', { name: 'Profile · Saved target' })).toHaveAttribute('aria-selected', 'true');
  await targetPicker.click();
  await page.reload();
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  dialog = await pickerDialog();
  await expect(dialog.getByRole('option', { name: 'Profile · Saved target' })).toHaveAttribute('aria-selected', 'true');
});
test('saves the water as it is now, and notes when the same values are already saved', async ({ page }) => {
  const asked: string[] = [];
  let answer = true;
  page.on('dialog', dialog => {
    asked.push(dialog.message());
    void (answer ? dialog.accept() : dialog.dismiss());
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const targetPicker = page.getByRole('button', { name: 'Select mineral recipe' });
  const save = page.getByTestId('watermancer-profile-save');
  const savedProfiles = () => page.evaluate(key => (
    JSON.parse(localStorage.getItem(key) ?? '[]') as Array<{ name: string; targets: Record<string, number>; finishedIons?: unknown }>
  ), SAVED_PROFILES_KEY);

  // With nothing mixed yet, Save keeps the targets in use, which are already a profile: noted in the form, no pop-up.
  const sameNote = page.locator('#watermancer-save-same-note');
  await save.click();
  await expect(sameNote).toHaveText("Same ions as “Aiki's (Light Roast Pourover)”.");
  const name = page.getByTestId('watermancer-save-current-name');
  await expect(name).toHaveValue('Saved profile 1');
  await name.press('Enter');
  await expect(targetPicker).toContainText('Profile · Saved profile 1');

  answer = false;
  await save.click();
  await expect(sameNote).toHaveText('Same ions as “Saved profile 1”.');
  await page.getByRole('button', { name: 'Cancel saving' }).click();
  await expect(page.getByTestId('watermancer-save-current-form')).toHaveCount(0);
  // The app writes saved profiles to storage just after the screen updates, so wait for it.
  await expect.poll(async () => (await savedProfiles()).map(profile => profile.name)).toEqual(['Saved profile 1']);

  // Once there is a mix, Save keeps the final mix.
  await page.getByRole('button', { name: 'Add water source' }).first().click();
  const water = page.getByTestId('mineral-water-entry').first();
  await water.getByTestId('mineral-water-volume').fill('500');
  await water.getByTestId('mineral-water-ion-sodium').fill('30');
  await expect(save).toHaveAttribute('title', 'Save the final mix as a new profile, with its waters and salts');
  await save.click();
  await expect(name).toHaveValue('Saved profile 2');
  await name.fill('Spring mix');
  await page.getByTestId('watermancer-save-current-confirm').click();
  await expect(targetPicker).toContainText('Profile · Spring mix');
  expect(asked).toEqual([]);
  await expect.poll(async () => (await savedProfiles()).find(profile => profile.name === 'Spring mix')?.targets)
    .toMatchObject({ sodium: 15, calcium: 0, magnesium: 0 });
  const spring = (await savedProfiles()).find(profile => profile.name === 'Spring mix');
  expect(spring?.finishedIons).toEqual(spring?.targets);
});

test('a profile saved from a mix brings its waters and salts back when picked', async ({ page }) => {
  page.on('dialog', dialog => void dialog.accept());
  await page.goto('/');
  await page.getByRole('button', { name: 'Watermancer', exact: true }).click();
  const batch = page.getByRole('textbox', { name: 'Final batch volume in liters' }).first();
  const dose = (salt: string) => page.getByRole('textbox', { name: `${salt} dose in milligrams` });
  const waters = page.getByTestId('mineral-water-entry');

  await page.getByRole('button', { name: 'Add water source' }).first().click();
  const water = waters.first();
  await water.getByTestId('mineral-water-name').fill('Evian');
  await water.getByTestId('mineral-water-volume').fill('200');
  await water.getByRole('textbox', { name: 'Calcium in this water, mg/L' }).fill('80');
  await water.getByRole('textbox', { name: 'Bicarbonate in this water, mg/L' }).fill('360');
  await page.getByRole('button', { name: 'Use all salts' }).click();
  for (const [salt, mg] of [['Magnesium Sulfate', '45'], ['Sodium Bicarbonate', '18']]) {
    await dose(salt).fill(mg);
    await dose(salt).press('Tab');
  }

  await page.getByTestId('watermancer-profile-save').click();
  await page.getByTestId('watermancer-save-current-name').fill('Evian mix');
  await page.getByTestId('watermancer-save-current-confirm').click();
  const picker = page.getByRole('button', { name: 'Select mineral recipe' });
  await expect(picker).toContainText('Profile · Evian mix');

  // Change everything: another profile, no water, no salts, a bigger batch.
  await picker.click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option').filter({ hasText: 'Terebat Water' }).first().click();
  await expect(waters).toHaveCount(1);
  await waters.first().getByRole('button', { name: /remove|delete/i }).first().click();
  await expect(waters).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset salt doses' }).click();
  await batch.fill('2');
  await batch.press('Tab');

  await picker.click();
  await page.getByRole('dialog', { name: 'Mineral recipes' }).getByRole('option', { name: 'Profile · Evian mix' }).click();
  await expect(waters).toHaveCount(1);
  await expect(waters.first().getByTestId('mineral-water-name')).toHaveValue('Evian');
  await expect(waters.first().getByTestId('mineral-water-volume')).toHaveValue('200');
  await expect(waters.first().getByRole('textbox', { name: 'Calcium in this water, mg/L' })).toHaveValue('80');
  await expect(batch).toHaveValue('1');
  await expect(dose('Magnesium Sulfate')).toHaveValue('45');
  await expect(dose('Sodium Bicarbonate')).toHaveValue('18');
  // Unused salts fold away; opening the fold shows them switched off.
  await expect(dose('Calcium Chloride')).toHaveCount(0);
  await page.getByTestId('watermancer-salts-fold-toggle').click();
  await expect(dose('Calcium Chloride')).toHaveValue('0');
  await expect(page.getByTestId('watermancer-salts').locator('.watermancer-salt-table__row', { hasText: 'Calcium Chloride' })
    .getByRole('button', { name: 'Not used', exact: true })).toBeVisible();
});
