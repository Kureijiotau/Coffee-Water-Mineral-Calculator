import { expect, it } from 'vitest';
import {
  buildDiyRecipeDilutionPlan,
  checkMassConcentrate,
  computeMinimumWaterAndBottleG,
  computeSingleSaltSafeCap,
  isSolidFormingPairWarning,
  planSingleSaltDropTarget,
  recommendMassConcentrateStrength,
} from './concentrateMassWarnings';
import { getMassStockDissolvingLimit, RECIPES, SALTS, splitIntoStockGroups } from './waterData';
import type { StockDropCalibration } from './concentrateMass';

const targetsForRecipe = (id: string) => {
  const recipe = RECIPES.find(item => item.id === id)!;
  const saltTargets = Object.fromEntries(Object.entries(recipe.salts).map(([saltId, row]) => [saltId, Number(row.target)]));
  const formIdxBySaltId = Object.fromEntries(Object.entries(recipe.salts).map(([saltId, row]) => [saltId, row.formIdx]));
  return { saltTargets, formIdxBySaltId };
};
const groupsForLayout = (saltTargets: Record<string, number>, layout: 'individual' | 'gh-kh' | 'all-in-one') => {
  const activeSaltIds = Object.keys(saltTargets).filter(id => saltTargets[id] > 0);
  const groupRows = layout === 'all-in-one'
    ? [{ id: 'all-in-one', saltIds: activeSaltIds }]
    : layout === 'gh-kh'
      ? splitIntoStockGroups(saltTargets).map(group => ({ id: group.id, saltIds: group.saltIds }))
      : activeSaltIds.map(id => ({ id, saltIds: [id] }));
  return groupRows.map(group => ({ ...group, totalStockMassG: 100 }));
};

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
  expect(plan.groups[0].totalStockMassG * 10).toBeCloseTo(Math.round(plan.groups[0].totalStockMassG * 10), 8);
  expect(plan.groups[0].doseGPerLiter * 10).toBeCloseTo(Math.round(plan.groups[0].doseGPerLiter * 10), 8);
  expect(plan.maxConcentrationDifferencePercent).toBeLessThanOrEqual(2);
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
  expect(caution.cautions.join(' ')).toMatch(/above 50% of its dissolving limit.*dissolve slowly/i);
  expect(caution.cautions.join(' ')).not.toMatch(/[×x]\d|\d+\.\d{3}/);
  expect(caution.maxSafeDilutionParts).toBeGreaterThan(420);
  expect(caution.limitingReason).not.toMatch(/dissolve slowly|require heat/i);
});

it('rounds 0.1 g scale doses, salts and stock totals and keeps rounded water safe', () => {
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
  expect(plan.groups[0].salts.map(salt => salt.physicalMassMg)).toEqual([700, 100]);
  expect(plan.groups[0].totalStockMassG).toBe(105.3);
  expect(plan.groups[0].doseGPerLiter).toBe(47.6);
  expect(plan.maxConcentrationDifferencePercent).toBeLessThanOrEqual(2);
  expect(plan.drinkingWater.kh).toBeCloseTo(23, 0);
  expect(Math.abs(plan.drinkingWater.gh / 126.4 - 1)).toBeLessThanOrEqual(0.02);
  expect(Math.abs(plan.drinkingWater.tds / 198 - 1)).toBeLessThanOrEqual(0.02);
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

it('matches the recipe at 0.1 g scale resolution in Holy Water multi-bottle plans', () => {
  const saltTargets = { mgso4: 152, khco3: 46 };
  const formIdxBySaltId = { mgso4: 1, khco3: 0 };
  for (const [layout, parts, expectedDoses, expectedSalts, expectedStocks] of [
    ['individual', 100, [8.7, 1.3], [3.6, 3.6], [100.6, 101.7]],
    ['gh-kh', 100, [8.7, 1.3], [3.6, 3.6], [100.6, 101.7]],
    ['individual', 21, [41.5, 6.1], [0.8, 0.8], [106.7, 106.1]],
  ] as const) {
    const plan = buildDiyRecipeDilutionPlan({
      saltTargets, formIdxBySaltId, groups: groupsForLayout(saltTargets, layout), dilutionParts: parts,
      scaleSmallSaltBatch: true,
    })!;
    expect(plan.dilutionParts).toBe(parts);
    expect(plan.groups.map(group => group.doseGPerLiter)).toEqual(expectedDoses);
    expect(plan.groups.map(group => group.salts[0].physicalMassMg / 1000)).toEqual(expectedSalts);
    expect(plan.groups.map(group => group.totalStockMassG)).toEqual(expectedStocks);
    expect(Math.abs(plan.drinkingWater.gh / 126.4 - 1)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(plan.drinkingWater.kh / 23 - 1)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(plan.drinkingWater.tds / 198 - 1)).toBeLessThanOrEqual(0.02);
  }
});

it('balances 0.1 g salt weights and stock sizes for Holy Water all-in-one at 1:21', () => {
  const saltTargets = { mgso4: 152, khco3: 46 };
  const plan = buildDiyRecipeDilutionPlan({
    saltTargets, formIdxBySaltId: { mgso4: 1, khco3: 0 },
    groups: groupsForLayout(saltTargets, 'all-in-one'), dilutionParts: 21, scaleSmallSaltBatch: true,
  })!;
  expect(plan.dilutionParts).toBe(21);
  expect(plan.groups[0].doseGPerLiter).toBe(47.6);
  expect(plan.groups[0].salts.map(salt => salt.physicalMassMg / 1000)).toEqual([0.7, 0.1]);
  expect(plan.groups[0].totalStockMassG).toBe(105.3);
  expect(plan.maxConcentrationDifferencePercent).toBeLessThanOrEqual(2);
  expect(Math.abs(plan.drinkingWater.gh / 126.4 - 1)).toBeLessThanOrEqual(0.02);
  expect(Math.abs(plan.drinkingWater.kh / 23 - 1)).toBeLessThanOrEqual(0.02);
  expect(Math.abs(plan.drinkingWater.tds / 198 - 1)).toBeLessThanOrEqual(0.02);
});

it('keeps Kimoi GH/KH and ion TDS targets within 2% at 1:40 for every bottle layout', () => {
  const { saltTargets, formIdxBySaltId } = targetsForRecipe('kimoi');
  const withinTwoPercent = (actual: number, target: number) => expect(Math.abs(actual / target - 1)).toBeLessThanOrEqual(0.02);
  const ghKh = buildDiyRecipeDilutionPlan({
    saltTargets, formIdxBySaltId, groups: groupsForLayout(saltTargets, 'gh-kh'), dilutionParts: 40, scaleSmallSaltBatch: true,
  })!;
  expect(ghKh.groups.map(group => group.doseGPerLiter)).toEqual([19.3, 5.7]);
  expect(ghKh.groups.find(group => group.id === 'hardness')?.salts.map(salt => salt.physicalMassMg / 1000))
    .toEqual([0.5, 0.8, 0.6, 0.4]);
  expect(ghKh.groups.find(group => group.id === 'hardness')?.totalStockMassG).toBeCloseTo(774.3, 8);
  expect(ghKh.groups.find(group => group.id === 'alkalinity')?.salts[0].physicalMassMg).toBe(300);
  expect(ghKh.groups.find(group => group.id === 'alkalinity')?.totalStockMassG).toBeCloseTo(101.8, 1);

  for (const layout of ['gh-kh', 'all-in-one', 'individual'] as const) {
    const plan = buildDiyRecipeDilutionPlan({
      saltTargets, formIdxBySaltId, groups: groupsForLayout(saltTargets, layout), dilutionParts: 40, scaleSmallSaltBatch: true,
    })!;
    expect(plan.safe).toBe(true);
    expect(plan.dilutionParts).toBe(40);
    expect(plan.maxConcentrationDifferencePercent).toBeLessThanOrEqual(2);
    withinTwoPercent(plan.drinkingWater.gh, 25);
    withinTwoPercent(plan.drinkingWater.kh, 10);
    if (layout === 'all-in-one') {
      expect(plan.groups[0].totalStockMassG).toBeGreaterThan(2000);
      expect(plan.groups[0].totalStockMassG).toBeCloseTo(2230, -1);
      const saltWeights = Object.fromEntries(plan.groups[0].salts.map(salt => [salt.saltId, salt.physicalMassMg / 1000]));
      expect(saltWeights).toEqual({ mgso4: 1.1, mgcl2: 1.8, cacl2: 1.3, nacl: 0.9, nahco3: 1.5 });
    }
    if (layout === 'individual') {
      expect(Math.min(...plan.groups.map(group => group.totalStockMassG))).toBeGreaterThanOrEqual(100);
      expect(plan.groups.every(group => group.salts[0].physicalMassMg === 300)).toBe(true);
    }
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
    }).filter(warning => warning.severity === 'error')).toEqual([]);
  }
});
it('recommends a conservative concern-free mass stock without lowering for the dropper rule', () => {
  const input = { saltTargets: { nacl: 30 }, formIdxBySaltId: {}, totalStockMassG: 100, gramsPerDrop: 0.05 };
  const recommended = recommendMassConcentrateStrength(input);
  expect(recommended).not.toBeNull();
  expect(checkMassConcentrate({ ...input, strength: recommended! }).some(w => w.severity === 'error')).toBe(false);
  expect(recommended!).toBe(500);
});

it('matches Part F target: MgSO4.7H2O 5 mg/L as CaCO3 per drop is allowed without slow-dissolve note and safe cap is ~7.7', () => {
  const calibration: StockDropCalibration = {
    basis: 'water-estimate', drops: 20, massG: 1, compositionKey: '', tipKey: 'straight',
  };
  const plan5 = planSingleSaltDropTarget({
    saltTargets: { mgso4: 152 },
    formIdxBySaltId: { mgso4: 1 },
    targetValue: 5,
    targetBasis: 'caco3',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(plan5.valid).toBe(true);
  if (plan5.valid) {
    expect(plan5.targetValue).toBe(5);
    const warnings = checkMassConcentrate({
      strength: plan5.strength,
      saltTargets: { mgso4: 152 },
      formIdxBySaltId: { mgso4: 1 },
      totalStockMassG: 100,
    });
    expect(warnings.some(w => w.severity === 'error')).toBe(false);
    expect(warnings.some(w => w.severity === 'warning')).toBe(false);
  }
  const over = planSingleSaltDropTarget({
    saltTargets: { mgso4: 152 },
    formIdxBySaltId: { mgso4: 1 },
    targetValue: 10,
    targetBasis: 'caco3',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(over.valid).toBe(false);
  expect(over.maxSafeTarget).not.toBeNull();
  expect(over.maxSafeTarget!).toBeGreaterThanOrEqual(7.6);
  expect(over.maxSafeTarget!).toBeLessThanOrEqual(7.8);
});

it('matches Part F target: Holy Water Separate salts hard stop is limited by KHCO3 (~1:613)', () => {
  const plan = buildDiyRecipeDilutionPlan({
    saltTargets: { mgso4: 152, khco3: 46 },
    formIdxBySaltId: { mgso4: 1, khco3: 0 },
    groups: [
      { id: 'mgso4', saltIds: ['mgso4'], totalStockMassG: 100 },
      { id: 'khco3', saltIds: ['khco3'], totalStockMassG: 100 },
    ],
    dilutionParts: 1000,
  })!;
  expect(plan.maxSafeDilutionParts).toBeGreaterThanOrEqual(605);
  expect(plan.maxSafeDilutionParts).toBeLessThanOrEqual(620);
  expect(plan.safeCapDilutionParts).toBe(plan.maxSafeDilutionParts);
  expect(plan.safeCapLimitingReason).toMatch(/limited by potassium bicarbonate/i);
  expect(plan.limitingReason).toMatch(/Potassium Bicarbonate/i);
});

it('matches Part D & E target: Kimoi Water All-in-one safe cap is limited by chalk (~1:5-1:6) while chalk never blocks', () => {
  const plan = buildDiyRecipeDilutionPlan({
    saltTargets: { mgcl2: 9.5, mgso4: 6, cacl2: 11.1, nacl: 10, nahco3: 16.8 },
    formIdxBySaltId: { mgcl2: 1, mgso4: 1, cacl2: 1, nacl: 0, nahco3: 0 },
    groups: [{ id: 'all-in-one', saltIds: ['mgcl2', 'mgso4', 'cacl2', 'nacl', 'nahco3'], totalStockMassG: 100 }],
    dilutionParts: 20,
  })!;
  expect(plan.safe).toBe(true);
  expect(plan.dilutionParts).toBe(20);
  expect(plan.maxSafeDilutionParts).toBeGreaterThan(20);
  expect(plan.safeCapDilutionParts).toBeGreaterThanOrEqual(5);
  expect(plan.safeCapDilutionParts).toBeLessThanOrEqual(6);
  expect(plan.safeCapLimitingReason).toBe('limited by chalk');
});

it('plans the first-open Epsom per-drop target with the existing hard checks only', () => {
  const calibration: StockDropCalibration = {
    basis: 'water-estimate', drops: 20, massG: 1, compositionKey: '', tipKey: 'straight',
  };
  const plan = planSingleSaltDropTarget({
    saltTargets: { mgso4: 152 },
    formIdxBySaltId: { mgso4: 1 },
    targetValue: 5,
    targetBasis: 'caco3',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });

  expect(plan.valid).toBe(true);
  if (plan.valid) {
    expect(plan.targetValue).toBe(5);
    expect(plan.strength).toBeGreaterThan(0);
  }
});

it('retains reactive pair checks with disclosed volume approximation', () => {
  const warnings = checkMassConcentrate({ strength: 500, saltTargets: { cacl2: 40, mgso4: 40 }, formIdxBySaltId: {}, totalStockMassG: 100 });
  expect(warnings.some(w => /calcium|gypsum/i.test(w.message))).toBe(true);
  expect(warnings.some(w => /estimate/i.test(w.message))).toBe(true);
});

it('reports every solid-forming pair as a non-blocking warning without a max-safe label', () => {
  const cases = [
    {
      saltTargets: { cacl2: 40, mgso4: 40 },
      pair: /gypsum/i,
    },
    {
      saltTargets: { cacl2: 20, mgcit: 20 },
      pair: /calcium citrate/i,
    },
    {
      saltTargets: { mgcl2: 20, nahco3: 20 },
      pair: /magnesium and bicarbonate|magnesium hydroxide/i,
    },
  ];

  for (const { saltTargets, pair } of cases) {
    const warnings = checkMassConcentrate({
      strength: 500,
      saltTargets,
      formIdxBySaltId: { cacl2: 1, mgso4: 1 },
      totalStockMassG: 100,
    });
    const pairWarnings = warnings.filter(w => pair.test(w.message));
    expect(pairWarnings.length, JSON.stringify(saltTargets)).toBeGreaterThan(0);
    expect(pairWarnings.every(w => w.severity === 'warning')).toBe(true);
    const pairMessages = pairWarnings.map(w => w.message).join(' ');
    expect(pairMessages).not.toMatch(/max safe/i);
    expect(pairMessages).toMatch(/shake before each dose/i);
    expect(pairMessages).toMatch(/redissolve/i);
  }
  for (const message of [
    'Calcium and carbonate may form CaCO₃ (calcite).',
    'Magnesium and carbonate may form MgCO₃.',
    // The rewritten, user-facing copy must still count as a pair warning (safe cap, warning cards).
    'Calcium carbonate can form over time, taking calcium and alkalinity out of solution.',
    'Magnesium carbonate can form over time, taking magnesium and alkalinity out of solution.',
  ]) {
    expect(isSolidFormingPairWarning({ severity: 'error', saltNames: [], message })).toBe(true);
  }
});

it('provides form-specific limits for calcium sulfate and calcium lactate', () => {
  expect(getMassStockDissolvingLimit('caso4', 0)?.limitGPer100MlWater).toBeCloseTo(0.17, 6);
  expect(getMassStockDissolvingLimit('caso4', 1)?.limitGPer100MlWater).toBeCloseTo(0.215, 2);
  expect(getMassStockDissolvingLimit('calact', 0)?.limitGPer100MlWater).toBeCloseTo(4.6, 6);
  expect(getMassStockDissolvingLimit('calact', 1)?.limitGPer100MlWater).toBeCloseTo(6.5, 1);
});

it('uses conservative unsupported-solubility ceilings and excludes these salts from safe-cap plans', () => {
  for (const [saltId, ceiling] of [
    ['mggly', 10],
    ['mgmalate', 1],
  ] as const) {
    const safeMassMg = ceiling * 0.9 * 100 / (100 + ceiling * 0.9) * 1000;
    const forms = { [saltId]: 0 };
    const justBelow = checkMassConcentrate({
      strength: 1.000001,
      saltTargets: { [saltId]: safeMassMg / 1.000001 },
      formIdxBySaltId: forms,
      totalStockMassG: 100,
    });
    expect(justBelow.some(w => /No reliable dissolving limit/i.test(w.message))).toBe(true);
    expect(justBelow.some(w => w.severity === 'error')).toBe(false);
    const above = checkMassConcentrate({
      strength: 1.000001,
      saltTargets: { [saltId]: ceiling * 1.1 * 1000 / 1.000001 },
      formIdxBySaltId: forms,
      totalStockMassG: 100,
    });
    expect(above.some(w => w.severity === 'error' && /above the unsupported ceiling/i.test(w.message))).toBe(true);
    expect(computeSingleSaltSafeCap({
      saltTargets: { [saltId]: 1 },
      formIdxBySaltId: forms,
      targetBasis: 'salt-mg',
      totalStockMassG: 100,
      finalWaterMassKg: 1,
      calibration: { basis: 'water-estimate', drops: 20, massG: 1, compositionKey: '', tipKey: 'straight' },
      compositionKey: '',
      tipKey: 'straight',
    })).toBeNull();
    expect(computeMinimumWaterAndBottleG({ salts: [{ saltId, physicalMassMg: 1000 }], formIdxBySaltId: forms })
      .minWaterMassG).toBeGreaterThan(0);
  }
});

it('offers only a valid larger bottle when salt mass is fixed, never for a pinned concentration', () => {
  const saltTargets = { mgso4: 152 };
  const formIdxBySaltId = { mgso4: 1 };
  const strength = 192.7;
  const fixedMassWarnings = checkMassConcentrate({
    strength,
    saltTargets,
    formIdxBySaltId,
    totalStockMassG: 100,
  });
  const hardStop = fixedMassWarnings.find(w => w.severity === 'error' && /needs at least .*smallest bottle/i.test(w.message));
  expect(hardStop).toBeDefined();
  const suggestedBottleG = Number(hardStop!.message.match(/smallest bottle: (\d+) g/)?.[1]);
  expect(Number.isFinite(suggestedBottleG)).toBe(true);
  expect(checkMassConcentrate({
    strength,
    saltTargets,
    formIdxBySaltId,
    totalStockMassG: suggestedBottleG,
  }).some(w => w.severity === 'error')).toBe(false);

  const pinnedTarget = planSingleSaltDropTarget({
    saltTargets,
    formIdxBySaltId,
    targetValue: 15,
    targetBasis: 'salt-mg',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration: { basis: 'water-estimate', drops: 160, massG: 4, compositionKey: '', tipKey: 'straight' },
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(pinnedTarget.valid).toBe(false);
  expect(pinnedTarget.requestedStrength).not.toBeNull();
  const pinnedWarnings = checkMassConcentrate({
    strength: pinnedTarget.requestedStrength!,
    saltTargets,
    formIdxBySaltId,
    totalStockMassG: 100,
    fixedConcentration: true,
  });
  const pinnedError = pinnedWarnings.find(w => w.severity === 'error');
  expect(pinnedError?.message).toMatch(/\(150\.0 vs 60\.9 g per 100 g water\)/);
  expect(pinnedError?.message).not.toMatch(/needs at least|smallest bottle/i);
});

it('keeps the Single salt cap at the dissolving boundary, not the x500 model cap', () => {
  expect(checkMassConcentrate({
    strength: 501,
    saltTargets: { nacl: 20 },
    formIdxBySaltId: { nacl: 0 },
    totalStockMassG: 100,
    enforceModelCap: true,
  }).some(w => w.severity === 'error' && /model cap/i.test(w.message))).toBe(true);
  expect(checkMassConcentrate({
    strength: 501,
    saltTargets: { nacl: 20 },
    formIdxBySaltId: { nacl: 0 },
    totalStockMassG: 100,
  }).some(w => w.severity === 'error' && /model cap/i.test(w.message))).toBe(false);
  const calibration: StockDropCalibration = {
    basis: 'water-estimate', drops: 20, massG: 1, compositionKey: '', tipKey: 'straight',
  };
  const safeCap = computeSingleSaltSafeCap({
    saltTargets: { nacl: 20 },
    formIdxBySaltId: { nacl: 0 },
    targetBasis: 'salt-mg',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(safeCap).not.toBeNull();
  expect(safeCap?.limitingReason).not.toMatch(/×500|model cap/i);
  expect(safeCap?.safeCapStrength).toBeGreaterThan(500);
  const atCap = planSingleSaltDropTarget({
    saltTargets: { nacl: 20 },
    formIdxBySaltId: { nacl: 0 },
    targetValue: safeCap!.safeCapTarget,
    targetBasis: 'salt-mg',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(atCap.valid).toBe(true);
  const aboveCap = planSingleSaltDropTarget({
    saltTargets: { nacl: 20 },
    formIdxBySaltId: { nacl: 0 },
    targetValue: safeCap!.safeCapTarget + 0.1,
    targetBasis: 'salt-mg',
    totalStockMassG: 100,
    finalWaterMassKg: 1,
    calibration,
    compositionKey: '',
    tipKey: 'straight',
  });
  expect(aboveCap.valid).toBe(false);
});
