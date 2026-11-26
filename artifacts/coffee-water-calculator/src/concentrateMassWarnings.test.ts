import { expect, it } from 'vitest';
import { buildDiyRecipeDilutionPlan, checkMassConcentrate, recommendMassConcentrateStrength } from './concentrateMassWarnings';
import { SALTS } from './waterData';

it('hard-stops the shared dilution at the first modeled precipitation limit', () => {
  const input = {
    saltTargets: { cacl2: 120, mgso4: 120, nahco3: 80 },
    formIdxBySaltId: { cacl2: 1, mgso4: 1 },
    groups: [{ id: 'all-in-one', saltIds: ['cacl2', 'mgso4', 'nahco3'], totalStockMassG: 100 }],
    dilutionParts: 100_000,
  };
  const plan = buildDiyRecipeDilutionPlan(input);

  expect(plan).not.toBeNull();
  if (!plan) return;
  expect(plan.wasClamped).toBe(true);
  expect(plan.dilutionParts).toBe(plan.maxSafeDilutionParts);
  expect(plan.limitingReason).toMatch(/calcium|magnesium|bicarbonate|precip|solubility/i);
  expect(plan.groups[0].salts).toHaveLength(3);
});

it('scales a preparation batch until every salt reaches the scale minimum', () => {
  const plan = buildDiyRecipeDilutionPlan({
    saltTargets: { nacl: 1, mgso4: 2 },
    formIdxBySaltId: { mgso4: 1 },
    groups: [{ id: 'all-in-one', saltIds: ['nacl', 'mgso4'], totalStockMassG: 100 }],
    dilutionParts: 100,
    minimumSaltMassMg: 100,
    scaleSmallSaltBatch: true,
  });

  expect(plan).not.toBeNull();
  if (!plan) return;
  expect(plan.batchScale).toBeGreaterThan(1);
  expect(plan.groups[0].salts.every(salt => salt.physicalMassMg >= 100 - 1e-8)).toBe(true);
  expect(plan.groups[0].totalStockMassG).toBeCloseTo(100 * plan.batchScale, 8);
});

it('proportions each recipe bottle dose to its salt target for both multi-bottle layouts', () => {
  const saltTargets = { mgso4: 152, khco3: 46 };
  const formIdxBySaltId = { mgso4: 1, khco3: 0 };
  const layouts = [
    [
      { id: 'magnesium', saltIds: ['mgso4'], totalStockMassG: 100 },
      { id: 'potassium', saltIds: ['khco3'], totalStockMassG: 100 },
    ],
    [
      { id: 'hardness', saltIds: ['mgso4'], totalStockMassG: 100 },
      { id: 'alkalinity', saltIds: ['khco3'], totalStockMassG: 100 },
    ],
  ];

  for (const groups of layouts) {
    const plan = buildDiyRecipeDilutionPlan({
      saltTargets,
      formIdxBySaltId,
      groups,
      dilutionParts: 100,
    });
    expect(plan).not.toBeNull();
    if (!plan) continue;
    expect(plan.groups.find(group => group.id === groups[0].id)?.doseGPerLiter).toBeCloseTo(8.71, 2);
    expect(plan.groups.find(group => group.id === groups[1].id)?.doseGPerLiter).toBeCloseTo(1.29, 2);
    expect(plan.totalDoseGPerLiter).toBeCloseTo(10, 2);

    const safePlan = buildDiyRecipeDilutionPlan({
      saltTargets,
      formIdxBySaltId,
      groups,
      dilutionParts: plan.maxSafeDilutionParts,
    });
    expect(safePlan?.safe).toBe(true);
    const nextStrength = buildDiyRecipeDilutionPlan({
      saltTargets,
      formIdxBySaltId,
      groups,
      dilutionParts: plan.maxSafeDilutionParts + 1,
    });
    expect(nextStrength?.wasClamped).toBe(true);
    expect(nextStrength?.dilutionParts).toBe(plan.maxSafeDilutionParts);
  }
});
it('rejects waterless stocks and warns for solvent-relative solubility', () => {
  expect(checkMassConcentrate({ strength: 1000, saltTargets: { nacl: 100 }, formIdxBySaltId: {}, totalStockMassG: 100 })
    .some(w => w.severity === 'error')).toBe(true);
  expect(checkMassConcentrate({ strength: 1, saltTargets: { nacl: 30000 }, formIdxBySaltId: {}, totalStockMassG: 100 })
    .some(w => w.severity === 'error' && w.message.includes('water'))).toBe(true);
});

it('separates current slow-dissolving cautions from hard bottle safety limits', () => {
  const input = {
    saltTargets: { mgso4: 152, khco3: 46 },
    formIdxBySaltId: { mgso4: 1, khco3: 0 },
    groups: [
      { id: 'magnesium', saltIds: ['mgso4'], totalStockMassG: 100 },
      { id: 'potassium', saltIds: ['khco3'], totalStockMassG: 100 },
    ],
  };
  const low = buildDiyRecipeDilutionPlan({ ...input, dilutionParts: 100 })!;
  expect(low.cautions).toEqual([]);
  expect(low.limitingReason).not.toMatch(/[×x]\d|\d+\.\d{3}|dissolve slowly|require heat/i);
  const caution = buildDiyRecipeDilutionPlan({ ...input, dilutionParts: 420 })!;
  expect(caution.dilutionParts).toBe(420);
  expect(caution.cautions.join(' ')).toMatch(/Caution.*1 part to 420 parts water.*dissolve slowly/i);
  expect(caution.cautions.join(' ')).not.toMatch(/[×x]\d|\d+\.\d{3}/);
  expect(caution.maxSafeDilutionParts).toBeGreaterThan(420);
  expect(caution.limitingReason).not.toMatch(/dissolve slowly|require heat/i);
});

it('rounds 0.1 g scale preparation weights without changing the selected dilution or requiring 1 g salts', () => {
  const input = {
    saltTargets: { mgso4: 152, khco3: 46 },
    formIdxBySaltId: { mgso4: 1, khco3: 0 },
    groups: [{ id: 'all-in-one', saltIds: ['mgso4', 'khco3'], totalStockMassG: 100 }],
    dilutionParts: 21,
    scaleSmallSaltBatch: true,
    minimumSaltMassMg: 100,
  };
  const plan = buildDiyRecipeDilutionPlan(input)!;
  expect(plan.safe).toBe(true);
  expect(plan.dilutionParts).toBe(21);
  expect(plan.groups[0].totalStockMassG).toBe(103.5);
  expect(plan.groups[0].salts.map(salt => salt.physicalMassMg)).toEqual([700, 100]);
  expect(plan.maxRoundingDifferenceG).toBeCloseTo(0.023, 3);
  expect(plan.groups[0].doseGPerLiter).toBeCloseTo(1000 / 21, 8);
  expect(plan.drinkingWater.kh).toBeCloseTo(23, 1);
  expect(plan.drinkingWater.gh).toBeGreaterThan(126);
  for (const group of plan.groups) {
    const roundedTargets = Object.fromEntries(group.salts.map(salt => {
      const definition = SALTS.find(item => item.id === salt.saltId)!;
      return [salt.saltId, salt.physicalMassMg * definition.anhydrousMass
        / definition.hydrationForms[input.formIdxBySaltId[salt.saltId as keyof typeof input.formIdxBySaltId]].molarMass];
    }));
    expect(checkMassConcentrate({
      strength: 1.000001,
      saltTargets: Object.fromEntries(Object.entries(roundedTargets).map(([id, mass]) => [id, mass / 1.000001])),
      formIdxBySaltId: input.formIdxBySaltId,
      totalStockMassG: group.totalStockMassG,
    }).some(warning => warning.severity === 'error'
      || (warning.severity === 'warning' && !warning.message.startsWith('Total dissolved solids')))).toBe(false);
  }
});

it('grows only to 0.1 g and rechecks rounded salt loads at the safety boundary', () => {
  const input = {
    saltTargets: { cacl2: 120, mgso4: 120, nahco3: 80 },
    formIdxBySaltId: { cacl2: 1, mgso4: 1, nahco3: 0 },
    groups: [{ id: 'all-in-one', saltIds: ['cacl2', 'mgso4', 'nahco3'], totalStockMassG: 100 }],
    dilutionParts: 100000,
    scaleSmallSaltBatch: true,
  };
  const plan = buildDiyRecipeDilutionPlan(input)!;
  expect(plan.safe).toBe(true);
  expect(plan.wasClamped).toBe(true);
  expect(plan.groups[0].salts.every(salt => salt.physicalMassMg >= 100)).toBe(true);
  for (const group of plan.groups) {
    expect(group.totalStockMassG * 10).toBeCloseTo(Math.round(group.totalStockMassG * 10), 8);
    for (const salt of group.salts) {
      expect(salt.physicalMassMg % 100).toBe(0);
    }
    const strength = group.effectiveStrength;
    const targets = Object.fromEntries(group.salts.map(salt => {
      const definition = SALTS.find(item => item.id === salt.saltId)!;
      const formIdx = input.formIdxBySaltId[salt.saltId as keyof typeof input.formIdxBySaltId];
      return [salt.saltId, salt.physicalMassMg / strength * definition.anhydrousMass / definition.hydrationForms[formIdx].molarMass];
    }));
    expect(checkMassConcentrate({
      strength, saltTargets: targets, formIdxBySaltId: input.formIdxBySaltId, totalStockMassG: group.totalStockMassG,
    }).filter(warning => warning.severity === 'error'
      || (warning.severity === 'warning' && !warning.message.startsWith('Total dissolved solids')))).toEqual([]);
  }
});
it('recommends a conservative concern-free mass stock, not a volume-based limit', () => {
  const input = { saltTargets: { nacl: 30 }, formIdxBySaltId: {}, totalStockMassG: 100, gramsPerDrop: 0.05 };
  const recommended = recommendMassConcentrateStrength(input);
  expect(recommended).not.toBeNull();
  expect(checkMassConcentrate({ ...input, strength: recommended! }).some(w => w.severity !== 'info')).toBe(false);
  expect(recommended!).toBeLessThanOrEqual(200);
});
it('retains reactive pair checks with disclosed volume approximation', () => {
  const warnings = checkMassConcentrate({ strength: 500, saltTargets: { cacl2: 40, mgso4: 40 }, formIdxBySaltId: {}, totalStockMassG: 100 });
  expect(warnings.some(w => /calcium|gypsum/i.test(w.message))).toBe(true);
  expect(warnings.some(w => /estimate/i.test(w.message))).toBe(true);
});
