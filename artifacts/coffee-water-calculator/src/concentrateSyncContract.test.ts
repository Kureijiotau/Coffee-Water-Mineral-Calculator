import { expect, it } from 'vitest';
import { SaveAccountSyncDataBody } from '../../../lib/api-zod/src/generated/api';
it('retains versioned mass stocks and water-calibration provenance through the account API contract', () => {
  const massStockPlan = { version: 2, basis: 'mass', strategy: 'individual', finalLiters: 1, workspaceMode: 'diy', toolMode: 'recipe',
    selectedSaltId: 'mgso4', dropperStyle: 'round', groups: [{ id: 'diy-mgso4', totalStockMassG: 100, strength: 20, scaleReadsTenth: true, saltIds: ['mgso4'], calibration: null }],
    recipe: { mgso4: { target: 30, formIdx: 1 } } };
  const lotusCalibrationInputs = { straight: { dropsInput: '100', weightInput: '5', style: 'straight' } };
  const lotusStockDropMeasurements = {
    magnesium: { dropsInput: '20', weightInput: '1.8' },
  };
  const concentrateWorkspaceState = {
    selectedGoal: 'lotus',
    diyMode: 'recipe',
    diyRecipe: { selectedRecipeId: null, handoff: null, plan: null },
    diyStockBuilder: null,
    lotusDrops: massStockPlan,
    lotusBottleVolumeMl: 145,
    lotusCustomBottleVolumeMl: 225,
    apaxMixer: { brewVolumeMl: 300, mixDropInputs: { 'apax-lab-tonik': '9' }, volumeUnit: 'mL' },
    lotusMixer: { brewVolumeMl: 650, mixDropInputs: { magnesium: '7' }, volumeUnit: 'mL' },
    apaxLab: {
      recipeId: 'apax-lab-tonik',
      batchMassG: '185',
      bottleVolumeMl: 185,
      customBottleVolumeMl: 240,
      dropperStyle: 'round',
    },
  };
  const result = SaveAccountSyncDataBody.parse({ expectedRevision: 0, alchemistProfiles: [], watermancerProfiles: [],
    diyConcentrateInputs: {
      massStockPlan,
      lotusCalibrationInputs,
      lotusStockDropMeasurements,
      lotusDefaultCalibrationAcknowledgedStyles: ['round'],
      stockVolumeInput: '59',
      concentrateWorkspaceMigrationVersion: 1,
      concentrateWorkspaceState,
    }, waterTastings: [], waterTastingDeletions: [] });
  expect(result.diyConcentrateInputs).toEqual({
    massStockPlan,
    lotusCalibrationInputs,
    lotusStockDropMeasurements,
    lotusDefaultCalibrationAcknowledgedStyles: ['round'],
    stockVolumeInput: '59',
    concentrateWorkspaceMigrationVersion: 1,
    concentrateWorkspaceState,
  });
});
