import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DIY_CONCENTRATE_INPUTS_STORAGE_KEY,
  loadDiyConcentrateInputs,
  loadDiyConcentrateInputsRecord,
  loadDiyConcentrateStockState,
  saveDiyConcentrateInputs,
  setAccountSyncScope,
  withDiyLotusDefaultCalibrationAcknowledgement,
} from './accountSyncStorage';

describe('DIY concentrate input storage', () => {
  const values = new Map<string, string>();
  const defaultWorkspace = {
    concentrateWorkspaceMigrationVersion: 1,
    concentrateWorkspaceState: {
      selectedGoal: 'diy',
      diyMode: 'recipe',
    },
  };
  it('records default-rate acknowledgment separately from measured calibration', () => {
    const measured = {
      straight: { dropsInput: '100', weightInput: '4', style: 'straight' as const },
    };
    const acknowledged = withDiyLotusDefaultCalibrationAcknowledgement(
      { lotusCalibrationInputs: measured },
      'round',
    );

    expect(acknowledged.lotusDefaultCalibrationAcknowledgedStyles).toEqual(['round']);
    expect(acknowledged.lotusCalibrationInputs).toEqual(measured);
    expect(withDiyLotusDefaultCalibrationAcknowledgement(acknowledged, 'straight')
      .lotusDefaultCalibrationAcknowledgedStyles).toEqual(['round', 'straight']);
  });
  it('surfaces a malformed saved mass stock and preserves it during other DIY edits', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const malformed = { version: 2, basis: 'mass', strategy: 'individual', finalLiters: 1,
      groups: [{ id: 'x', totalStockMassG: 100, strength: 20, saltIds: ['unknown'], calibration: null }] };
    values.set(DIY_CONCENTRATE_INPUTS_STORAGE_KEY, JSON.stringify({ massStockPlan: malformed }));
    expect(loadDiyConcentrateStockState()?.kind).toBe('invalid');
    saveDiyConcentrateInputs({ calibrationDropsInput: '100' }, false);
    expect(JSON.parse(values.get(DIY_CONCENTRATE_INPUTS_STORAGE_KEY)!).massStockPlan).toEqual(malformed);
  });
  it.each(['[]', 'null', '"unreadable stock"'])('archives a rejected non-object record %s before another DIY edit', raw => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    values.set(DIY_CONCENTRATE_INPUTS_STORAGE_KEY, raw);
    values.delete(`${DIY_CONCENTRATE_INPUTS_STORAGE_KEY}:recovery`);
    saveDiyConcentrateInputs({ calibrationDropsInput: '100' }, false);
    expect(values.get(`${DIY_CONCENTRATE_INPUTS_STORAGE_KEY}:recovery`)).toBe(raw);
  });
  it('clears the legacy active plan during its one-time migration', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const massStockPlan = { version: 2 as const, basis: 'mass' as const, strategy: 'individual' as const, finalLiters: 1,
      groups: [{ id: 'mgso4', totalStockMassG: 100, strength: 20, saltIds: ['mgso4'], calibration: null }] };
    saveDiyConcentrateInputs({ stockVolumeInput: '59', massStockPlan }, false);
    const restored = loadDiyConcentrateInputs();
    expect(restored).toMatchObject(defaultWorkspace);
    expect(restored.massStockPlan).toBeUndefined();
    expect(restored.stockVolumeInput).toBeUndefined();
  });

  afterEach(() => {
    values.clear();
    setAccountSyncScope(null);
    vi.unstubAllGlobals();
  });

  it('restores per-dropper Lotus calibration inputs and preserves them with other DIY edits', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    values.set(DIY_CONCENTRATE_INPUTS_STORAGE_KEY, JSON.stringify({
      stockWeightInput: '100',
      lotusCalibrationInputs: {
        magnesium: { dropsInput: '100', weightInput: '5', style: 'round' },
        calcium: { dropsInput: '90', weightInput: '4.5', style: 'straight' },
        invalid: { dropsInput: 90, weightInput: '4.5' },
      },
      lotusDefaultCalibrationAcknowledgedStyles: ['round', 'invalid'],
    }));

    const restored = loadDiyConcentrateInputs();
    expect(restored).toMatchObject(defaultWorkspace);
    expect(restored.lotusCalibrationInputs).toEqual({
      magnesium: { dropsInput: '100', weightInput: '5', style: 'round' },
      calcium: { dropsInput: '90', weightInput: '4.5', style: 'straight' },
    });
    expect(restored.lotusDefaultCalibrationAcknowledgedStyles).toEqual(['round']);

    saveDiyConcentrateInputs({ ...restored, stockWeightInput: '125' }, false);
    expect(loadDiyConcentrateInputs()).toMatchObject({
      ...defaultWorkspace,
      stockWeightInput: '125',
      lotusCalibrationInputs: {
        magnesium: { dropsInput: '100', weightInput: '5', style: 'round' },
        calcium: { dropsInput: '90', weightInput: '4.5', style: 'straight' },
      },
      lotusDefaultCalibrationAcknowledgedStyles: ['round'],
    });
  });

  it('round-trips shared Round and Straight Lotus calibration inputs', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const inputs = {
      lotusCalibrationInputs: {
        round: { dropsInput: '60', weightInput: '5', style: 'round' as const },
        straight: { dropsInput: '100', weightInput: '4', style: 'straight' as const },
      },
    };

    saveDiyConcentrateInputs(inputs, false);

    expect(loadDiyConcentrateInputs()).toMatchObject({
      ...defaultWorkspace,
      ...inputs,
    });
  });

  it('restores and preserves measured drop weights for each Lotus stock', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const inputs = {
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: '20', weightInput: '1.8' },
        calcium: { dropsInput: '15', weightInput: '1.2' },
        invalid: { dropsInput: 15, weightInput: '1.2' },
      },
    };
    saveDiyConcentrateInputs(inputs, false);

    const restored = loadDiyConcentrateInputs();
    expect(restored).toMatchObject({
      ...defaultWorkspace,
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: '20', weightInput: '1.8' },
        calcium: { dropsInput: '15', weightInput: '1.2' },
      },
    });

    saveDiyConcentrateInputs({ ...restored, stockWeightInput: '125' }, false);
    expect(loadDiyConcentrateInputs()).toMatchObject({
      ...defaultWorkspace,
      stockWeightInput: '125',
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: '20', weightInput: '1.8' },
        calcium: { dropsInput: '15', weightInput: '1.2' },
      },
    });
  });

  it('migrates legacy working plans once while preserving calibration, recipes, and sessions', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const savedRecipes = JSON.stringify([{ id: 'saved-1', name: 'Keep me', salts: {} }]);
    const savedSessions = JSON.stringify([{ id: 'session-1', name: 'Keep session' }]);
    values.set('cwc-saved-recipes', savedRecipes);
    values.set('cwm.waterPlans', savedSessions);
    values.set(DIY_CONCENTRATE_INPUTS_STORAGE_KEY, JSON.stringify({
      massStockPlan: {
        version: 2,
        basis: 'mass',
        strategy: 'individual',
        finalLiters: 1,
        groups: [{
          id: 'legacy-magnesium',
          totalStockMassG: 100,
          strength: 20,
          saltIds: ['mgso4'],
          calibration: null,
        }],
      },
      stockWeightInput: '100',
      calibrationDropsInput: '50',
      calibrationWeightInput: '2.5',
      lotusCalibrationInputs: {
        round: { dropsInput: '100', weightInput: '5', style: 'round' },
      },
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: '20', weightInput: '1.8' },
      },
    }));

    const migrated = loadDiyConcentrateInputsRecord();

    expect(migrated).toMatchObject({
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: {
        selectedGoal: 'diy',
        diyMode: 'recipe',
        diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
        diyStockBuilder: null,
        lotusDrops: null,
        apaxLab: { recipeId: 'apax-lab-tonik', batchMassG: '60', bottleVolumeMl: 60, dropperStyle: 'straight' },
      },
      lotusCalibrationInputs: {
        round: { dropsInput: '100', weightInput: '5', style: 'round' },
      },
      lotusStockDropMeasurements: {
        magnesium: { dropsInput: '20', weightInput: '1.8' },
      },
      calibrationDropsInput: '50',
      calibrationWeightInput: '2.5',
    });
    expect(migrated?.massStockPlan).toBeUndefined();
    expect(migrated?.stockWeightInput).toBeUndefined();
    expect(JSON.parse(values.get(DIY_CONCENTRATE_INPUTS_STORAGE_KEY)!).concentrateWorkspaceMigrationVersion).toBe(1);
    expect(values.get('cwc-saved-recipes')).toBe(savedRecipes);
    expect(values.get('cwm.waterPlans')).toBe(savedSessions);
  });

  it('does not reset the saved workflow state after its migration version is set', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const state = {
      selectedGoal: 'apax',
      diyMode: 'recipe',
      diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
      diyStockBuilder: null,
      lotusDrops: null,
      lotusBottleVolumeMl: 100,
      lotusCustomBottleVolumeMl: 175,
      lotusScaleReadsTenth: false,
      apaxLab: {
        recipeId: 'apax-lab-konflux',
        batchMassG: '100',
        bottleVolumeMl: 100,
        customBottleVolumeMl: 225,
        dropperStyle: 'round',
        silicaMgPerDrop: '12.5',
      },
    };
    saveDiyConcentrateInputs({
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState: state,
      lotusCalibrationInputs: {
        straight: { dropsInput: '80', weightInput: '4', style: 'straight' },
      },
    } as never, false);

    const restored = loadDiyConcentrateInputsRecord();

    expect(restored?.concentrateWorkspaceState).toEqual(state);
    expect(restored?.concentrateWorkspaceMigrationVersion).toBe(1);
    expect(restored?.lotusCalibrationInputs).toEqual({
      straight: { dropsInput: '80', weightInput: '4', style: 'straight' },
    });
  });

});