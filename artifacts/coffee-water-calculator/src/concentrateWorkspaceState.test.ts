import { describe, expect, it } from 'vitest';
import {
  createDefaultConcentrateWorkspaceState,
  migrateConcentrateWorkspaceStateOnce,
  readConcentrateWorkspaceState,
} from './concentrateWorkspaceState';

describe('concentrate workspace Stage 2 state', () => {
  it('opens DIY on the recipe workflow by default', () => {
    expect(createDefaultConcentrateWorkspaceState().diyMode).toBe('recipe');
  });

  it('preserves independent mixer water, drops, and units without resetting old workspace data', () => {
    const state = readConcentrateWorkspaceState({
      ...createDefaultConcentrateWorkspaceState(),
      apaxMixer: { brewVolumeMl: 300, mixDropInputs: { 'apax-lab-tonik': '9' }, volumeUnit: 'mL' },
      lotusMixer: { brewVolumeMl: 650, mixDropInputs: { magnesium: '7', sodium: '2' }, volumeUnit: 'mL' },
    });
    expect(state?.apaxMixer?.brewVolumeMl).toBe(300);
    expect(state?.apaxMixer?.mixDropInputs['apax-lab-tonik']).toBe('9');
    expect(state?.lotusMixer?.brewVolumeMl).toBe(650);
    expect(state?.lotusMixer?.mixDropInputs.magnesium).toBe('7');
    expect(state?.lotusMixer?.mixDropInputs.sodium).toBe('2');
  });

  it('keeps the DIY per-drop number for each basis and drops anything unusable', () => {
    const state = readConcentrateWorkspaceState({
      ...createDefaultConcentrateWorkspaceState(),
      diySingleSaltDropTargets: { basis: 'salt-mg', caco3: 3, saltMg: 1 },
    });
    expect(state?.diySingleSaltDropTargets).toEqual({ basis: 'salt-mg', caco3: 3, saltMg: 1 });
    const bad = readConcentrateWorkspaceState({
      ...createDefaultConcentrateWorkspaceState(),
      diySingleSaltDropTargets: { basis: 'caco3', caco3: -2, saltMg: 'x' },
    });
    expect(bad?.diySingleSaltDropTargets).toEqual({ basis: 'caco3' });
    const none = readConcentrateWorkspaceState({ ...createDefaultConcentrateWorkspaceState(), diySingleSaltDropTargets: { basis: 'ppm' } });
    expect(none?.diySingleSaltDropTargets).toBeUndefined();
  });

  it('adds default bottle settings when reading the existing account-synced state', () => {
    const previous = {
      ...createDefaultConcentrateWorkspaceState(),
      selectedGoal: 'lotus',
      diyRecipe: {
        selectedRecipeId: 'saved-recipe-7',
        handoff: null,
        plan: null,
      },
      apaxLab: {
        recipeId: 'apax-lab-jamm',
        batchMassG: '180',
      },
    };

    const state = readConcentrateWorkspaceState(previous);

    expect(state?.selectedGoal).toBe('lotus');
    expect(state?.diyRecipe.selectedRecipeId).toBe('saved-recipe-7');
    expect(state?.apaxLab).toEqual({
      recipeId: 'apax-lab-jamm',
      batchMassG: '60',
      bottleVolumeMl: 60,
      customBottleVolumeMl: 150,
      dropperStyle: 'straight',
      silicaMgPerDrop: '12.5',
    });
  });

  it('preserves selected bottle sizes and Apax tip style in the saved workspace state', () => {
    const previous = createDefaultConcentrateWorkspaceState();
    const state = readConcentrateWorkspaceState({
      ...previous,
      lotusBottleVolumeMl: 100,
      apaxLab: {
        recipeId: 'apax-lab-konflux',
        bottleVolumeMl: 100,
        dropperStyle: 'round',
      },
    });

    expect(state?.lotusBottleVolumeMl).toBe(100);
    expect(state?.apaxLab).toEqual({
      recipeId: 'apax-lab-konflux',
      batchMassG: '100',
      bottleVolumeMl: 100,
      customBottleVolumeMl: 150,
      dropperStyle: 'round',
      silicaMgPerDrop: '12.5',
    });
  });

  it('keeps custom bottle volumes separate for Lotus and Apax', () => {
    const previous = createDefaultConcentrateWorkspaceState();
    const state = readConcentrateWorkspaceState({
      ...previous,
      lotusBottleVolumeMl: 145,
      lotusCustomBottleVolumeMl: 225,
      apaxLab: {
        recipeId: 'apax-lab-konflux',
        batchMassG: '185',
        bottleVolumeMl: 185,
        customBottleVolumeMl: 240,
        dropperStyle: 'round',
      },
    });

    expect(state?.lotusBottleVolumeMl).toBe(145);
    expect(state?.lotusCustomBottleVolumeMl).toBe(225);
    expect(state?.apaxLab.bottleVolumeMl).toBe(185);
    expect(state?.apaxLab.customBottleVolumeMl).toBe(240);
  });

  it('does not reset DIY selections or saved dropper calibrations when normalizing the current version', () => {
    const previous = createDefaultConcentrateWorkspaceState();
    const stored = {
      concentrateWorkspaceMigrationVersion: 1 as const,
      concentrateWorkspaceState: {
        ...previous,
        diyRecipe: {
          selectedRecipeId: 'saved-recipe-3',
          handoff: null,
          plan: null,
        },
        apaxLab: {
          recipeId: 'apax-lab-tonik',
          batchMassG: '100',
          bottleVolumeMl: 100,
          customBottleVolumeMl: 150,
          dropperStyle: 'straight',
        },
      },
      lotusCalibrationInputs: {
        straight: { dropsInput: '100', weightInput: '4', style: 'straight' as const },
      },
    };

    const migrated = migrateConcentrateWorkspaceStateOnce(stored);

    expect(migrated.concentrateWorkspaceState?.diyRecipe.selectedRecipeId).toBe('saved-recipe-3');
    expect(migrated.concentrateWorkspaceState?.apaxLab.bottleVolumeMl).toBe(100);
    expect(migrated.lotusCalibrationInputs).toEqual(stored.lotusCalibrationInputs);
  });
});
