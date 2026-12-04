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

it('keeps a coffee grade whole through the account API contract, beside the older tasting kinds', () => {
  const grade = {
    id: 'coffee-grade-1',
    scoringVersion: 3,
    coffee: { name: 'Ethiopia Guji', brewMethod: 'Pour-over' },
    scores: { fragrance: 7, aroma: 8, flavor: 7, aftertaste: 6, acidity: 8, sweetness: 7, mouthfeel: 6, overall: 8 },
    defect: 'potato',
    flavorTags: ['fruity', 'berry'],
    water: { sourceId: 'saved:abc', name: 'Bright Water' },
    notes: 'Jammy as it cooled.',
    createdAt: '2026-12-04T10:00:00.000Z',
    updatedAt: '2026-12-04T10:05:00.000Z',
  };
  const oldTasting = {
    id: 'water-tasting-old',
    profileSourceId: 'saved:water',
    profileNameSnapshot: 'Bright Water',
    coffee: {},
    descriptorIds: [],
    scoringVersion: 2,
    descriptive: {},
    affective: { overall: 7 },
    createdAt: '2026-10-01T09:00:00.000Z',
    updatedAt: '2026-10-01T09:00:00.000Z',
  };
  const result = SaveAccountSyncDataBody.parse({ expectedRevision: 0, alchemistProfiles: [], watermancerProfiles: [],
    diyConcentrateInputs: null, waterTastings: [oldTasting, grade], waterTastingDeletions: [] });
  expect(JSON.parse(JSON.stringify(result.waterTastings))).toEqual([oldTasting, grade]);
  expect(SaveAccountSyncDataBody.safeParse({ expectedRevision: 0, alchemistProfiles: [], watermancerProfiles: [],
    diyConcentrateInputs: null, waterTastings: [{ ...grade, scores: { ...grade.scores, overall: 10 } }], waterTastingDeletions: [] }).success)
    .toBe(false);
});
