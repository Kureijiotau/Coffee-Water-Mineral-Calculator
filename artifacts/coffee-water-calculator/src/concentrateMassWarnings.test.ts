import { expect, it } from 'vitest';
import {
  buildDiyRecipeDilutionPlan,
  checkMassConcentrate,
  computeMinimumWaterAndBottleG,
  computeSingleSaltSafeCap,
  defaultSaltMgPerStockG,
  isSolidFormingPairWarning,
  maxSaltMgPerStockG,
  planSingleSaltDropTarget,
  recommendMassConcentrateStrength,
  strengthForSaltMgPerStockG,
} from './concentrateMassWarnings';
import { recipeStockSaltMasses } from './concentrateMass';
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

it('recommends a conservative concern-free mass stock without lowering for the dropper rule', () => {
  const input = { saltTargets: { nacl: 30 }, formIdxBySaltId: {}, totalStockMassG: 100, gramsPerDrop: 0.05 };
  const recommended = recommendMassConcentrateStrength(input);
  expect(recommended).not.toBeNull();
  expect(checkMassConcentrate({ ...input, strength: recommended! }).some(w => w.severity === 'error')).toBe(false);
  expect(recommended!).toBe(500);
});

it('matches Part F target: MgSO4.7H2O 5 mg/L as CaCO3 per drop is allowed without slow-dissolve note and safe cap is ~9.95 (crystal water counted)', () => {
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
  // Counting Epsom's crystal water raises its limit to 113.2 g per 100 g water; holding the solution
  // to 85% of saturation (crystal water counted) allows 88.5 g per 100 g water.
  expect(over.maxSafeTarget!).toBeGreaterThanOrEqual(9.45);
  expect(over.maxSafeTarget!).toBeLessThanOrEqual(9.6);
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
  expect(getMassStockDissolvingLimit('calact', 1)?.limitGPer100MlWater).toBeCloseTo(6.62, 1);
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
  expect(pinnedError?.message).toMatch(/\(150\.0 vs 88\.5 g per 100 g water\)/);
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

it('makes the finished cup (brewing water plus dose) match the recipe at any strength', () => {
  const kimoi = RECIPES.find(recipe => recipe.id === 'kimoi')!;
  const saltTargets = Object.fromEntries(Object.entries(kimoi.salts).map(([id, entry]) => [id, Number(entry.target)]));
  const formIdxBySaltId = Object.fromEntries(Object.entries(kimoi.salts).map(([id, entry]) => [id, entry.formIdx]));
  for (const parts of [5, 40, 300]) {
    const plan = buildDiyRecipeDilutionPlan({ saltTargets, formIdxBySaltId, groups: groupsForLayout(saltTargets, 'all-in-one'), dilutionParts: parts })!;
    const group = plan.groups[0];
    expect(group.doseGPerLiter).toBeCloseTo(1000 / parts, 6);
    for (const salt of group.salts) {
      const definition = SALTS.find(item => item.id === salt.saltId)!;
      const anhydrousInDose = salt.physicalMassMg / group.totalStockMassG * group.doseGPerLiter
        * definition.anhydrousMass / definition.hydrationForms[formIdxBySaltId[salt.saltId]].molarMass;
      // Salt in the dose spread over 1 L of brewing water plus the dose itself.
      expect(anhydrousInDose / (1 + group.doseGPerLiter / 1000)).toBeCloseTo(saltTargets[salt.saltId], 6);
    }
  }
});


it('a per-gram bottle holds a round mg of anhydrous salt per gram; hydrated crystals only weigh more', () => {
  // 100 g bottle at 10 mg MgCl2 per g: 1,000 mg MgCl2, weighed as 2.135 g of hexahydrate flakes.
  const strength = strengthForSaltMgPerStockG({ targetMgPerL: 30, saltMgPerStockG: 10, totalStockMassG: 100 });
  const [hexahydrate] = recipeStockSaltMasses({ mgcl2: 30 }, { mgcl2: 1 }, strength);
  expect(hexahydrate.physicalMassMg / 1000).toBeCloseTo(2.135, 3);
  const [anhydrous] = recipeStockSaltMasses({ mgcl2: 30 }, { mgcl2: 0 }, strength);
  expect(anhydrous.physicalMassMg).toBeCloseTo(1000, 6);
  // The amount per gram does not depend on the bottle size or the recipe target used to carry it.
  const bigger = strengthForSaltMgPerStockG({ targetMgPerL: 7, saltMgPerStockG: 10, totalStockMassG: 250 });
  expect(recipeStockSaltMasses({ mgcl2: 7 }, { mgcl2: 0 }, bigger)[0].physicalMassMg / 250).toBeCloseTo(10, 9);
  expect(strengthForSaltMgPerStockG({ targetMgPerL: 30, saltMgPerStockG: 10, totalStockMassG: Number.NaN })).toBeNaN();
});

it('per-gram presets stop at 85% of the dissolving limit', () => {
  // Gypsum dissolves to about 0.17 g per 100 g water, so even 10 mg per g is far too strong.
  const gypsumMax = maxSaltMgPerStockG('caso4', 1)!;
  expect(gypsumMax).toBeGreaterThan(1);
  expect(gypsumMax).toBeLessThan(2);
  expect(defaultSaltMgPerStockG(gypsumMax)).toBe(1);
  // The common salts all reach the 50 mg per g preset.
  for (const [saltId, formIdx] of [['mgcl2', 1], ['nahco3', 0], ['nacl', 0], ['khco3', 0]] as const) {
    expect(maxSaltMgPerStockG(saltId, formIdx)!).toBeGreaterThan(50);
  }
  // At the limit the existing hard check agrees; just above it, it fails.
  const atMax = (mgPerG: number) => checkMassConcentrate({
    strength: mgPerG * 100, saltTargets: { caso4: 1 }, formIdxBySaltId: { caso4: 1 }, totalStockMassG: 100, fixedConcentration: true,
  }).some(warning => warning.severity === 'error');
  expect(atMax(gypsumMax * 0.999)).toBe(false);
  expect(atMax(gypsumMax * 1.01)).toBe(true);
});

it('the per-gram default is 10 when it fits, otherwise a round amount under the limit', () => {
  expect(defaultSaltMgPerStockG(75)).toBe(10);
  expect(defaultSaltMgPerStockG(7.9)).toBe(7);
  expect(defaultSaltMgPerStockG(0.37)).toBe(0.3);
  expect(defaultSaltMgPerStockG(null)).toBeNull();
});

it('counts crystal water when a hydrate dissolves (owner\'s pick, sweep 2)', () => {
  // x·f / (100 + x·(1 − f)) = S / 100: Epsom S 35, MgCl2·6H2O S 54, CaCl2·2H2O S 74.5 (g anhydrous per 100 g water).
  expect(getMassStockDissolvingLimit('mgso4', 1)?.limitGPer100MlWater).toBeCloseTo(113.2, 1);
  expect(getMassStockDissolvingLimit('mgcl2', 1)?.limitGPer100MlWater).toBeCloseTo(298.0, 0);
  expect(getMassStockDissolvingLimit('cacl2', 1)?.limitGPer100MlWater).toBeCloseTo(130.2, 1);
  expect(getMassStockDissolvingLimit('mgso4', 0)?.limitGPer100MlWater).toBe(35);
  expect(getMassStockDissolvingLimit('mgso4', 1)?.safetyFactor).toBe(0.85);
});

it('blocks a 1:1 salt pushed past its limit by an ion another salt in the bottle shares', () => {
  // 6 g baking soda in 100 g water is 63% of its own limit, and 20 g table salt is 56% of its
  // own. Together the sodium from the salt pushes the soda out: Solvay chemistry.
  const mixed = checkMassConcentrate({
    strength: 100,
    saltTargets: { nahco3: 60, nacl: 200 },
    formIdxBySaltId: {},
    totalStockMassG: 126,
  });
  const error = mixed.find(warning => warning.severity === 'error');
  expect(error?.message).toMatch(/^Sodium Bicarbonate exceeds 85% of its dissolving limit next to Sodium Chloride, which shares its sodium — needs at least \d+(\.\d)? g of water\.$/);

  const alone = checkMassConcentrate({
    strength: 100,
    saltTargets: { nahco3: 60 },
    formIdxBySaltId: {},
    totalStockMassG: 106,
  });
  expect(alone.some(warning => warning.severity === 'error')).toBe(false);

  // The water it asks for clears the error.
  const neededWaterG = Number(error!.message.match(/at least ([\d.]+) g/)![1]);
  const diluted = checkMassConcentrate({
    strength: 100,
    saltTargets: { nahco3: 60, nacl: 200 },
    formIdxBySaltId: {},
    totalStockMassG: 26 + neededWaterG,
  });
  expect(diluted.some(warning => warning.severity === 'error')).toBe(false);
});

it('leaves an ordinary two-bicarbonate KH bottle alone', () => {
  // A 1:100 KH bottle: 20 mg/L of each bicarbonate is about 2 g per 100 g water, far from either limit.
  const warnings = checkMassConcentrate({
    strength: 101,
    saltTargets: { nahco3: 20, khco3: 20 },
    formIdxBySaltId: {},
    totalStockMassG: 100,
  });
  expect(warnings.some(warning => warning.severity === 'error')).toBe(false);
});
