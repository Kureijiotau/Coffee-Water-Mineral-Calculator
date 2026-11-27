import { ION_CHEMISTRY, SALTS, type IonId } from './waterData';

const DAVIES_A = 0.509;
const K1 = 10 ** -6.352;
const K2 = 10 ** -10.329;
const KW = 10 ** -14.0;
const KSP_CALCITE = 10 ** -8.48;

// Ion-pair association constants at 25 °C (PHREEQC database)
const K_CA_HCO3 = 10 ** 1.106;
const K_CA_CO3 = 10 ** 3.224;
const K_MG_HCO3 = 10 ** 1.07;
const K_MG_CO3 = 10 ** 2.98;
const K_CA_SO4 = 10 ** 2.25;
const K_MG_SO4 = 10 ** 2.37;
const K_NA_CO3 = 10 ** 1.27;
const K_NA_SO4 = 10 ** 0.70;

export type CalciteBottleSalt = {
  saltId: string;
  formIdx?: number;
  physicalMassMg: number;
};

export type CalciteSaturationResult = {
  applicable: boolean;
  pH: number;
  si: number;
  ionicStrength: number;
  solventWaterMassG: number;
  chalkCanForm: boolean;
  /** Total calcium molality (mol/kg solvent water) */
  caTotalMolKg: number;
  /** Total inorganic carbon molality (mol/kg solvent water) */
  cTotalMolKg: number;
};

function daviesGamma(z: number, ionicStrength: number): number {
  if (z === 0 || ionicStrength <= 0) return 1;
  const sqrtI = Math.sqrt(ionicStrength);
  const log10Gamma = -DAVIES_A * z * z * (sqrtI / (1 + sqrtI) - 0.3 * ionicStrength);
  return 10 ** log10Gamma;
}

type TotalMolalities = {
  ca: number;
  mg: number;
  na: number;
  k: number;
  cl: number;
  so4: number;
  cTotal: number;
  alkalinity: number;
};

type SpeciationState = {
  h: number;
  oh: number;
  ca: number;
  mg: number;
  na: number;
  k: number;
  cl: number;
  so4: number;
  h2co3: number;
  hco3: number;
  co3: number;
  caHco3: number;
  caCo3: number;
  mgHco3: number;
  mgCo3: number;
  caSo4: number;
  mgSo4: number;
  naCo3: number;
  naSo4: number;
  ionicStrength: number;
  chargeBalance: number;
};

function solveSpeciationAtPh(
  totals: TotalMolalities,
  pH: number,
  g1: number,
  g2: number,
): SpeciationState {
  const aH = 10 ** -pH;
  const h = aH / g1;
  const oh = KW / (aH * g1);

  const fH2co3 = (aH * g1) / K1; // [H2CO3*] / [HCO3-]
  const fCo3 = (K2 * g1) / (aH * g2); // [CO3^2-] / [HCO3-]

  // Association ratios in molality terms:
  // [CaHCO3+] = K * (g2*mCa)*(g1*mHCO3) / g1 = K * g2 * mCa * mHCO3
  const rCaHco3 = K_CA_HCO3 * g2;
  const rCaCo3 = K_CA_CO3 * g2 * g2;
  const rMgHco3 = K_MG_HCO3 * g2;
  const rMgCo3 = K_MG_CO3 * g2 * g2;
  const rCaSo4 = K_CA_SO4 * g2 * g2;
  const rMgSo4 = K_MG_SO4 * g2 * g2;
  const rNaCo3 = K_NA_CO3 * g2;
  const rNaSo4 = K_NA_SO4 * g2;

  let mCa = totals.ca;
  let mMg = totals.mg;
  let mNa = totals.na;
  let mSo4 = totals.so4;
  let mHco3 = totals.cTotal / (1 + fH2co3 + fCo3);
  let mCo3 = mHco3 * fCo3;

  for (let iter = 0; iter < 40; iter += 1) {
    const nextCa = totals.ca / (1 + rCaHco3 * mHco3 + rCaCo3 * mCo3 + rCaSo4 * mSo4);
    const nextMg = totals.mg / (1 + rMgHco3 * mHco3 + rMgCo3 * mCo3 + rMgSo4 * mSo4);
    const nextNa = totals.na / (1 + rNaCo3 * mCo3 + rNaSo4 * mSo4);
    const nextSo4 = totals.so4 / (1 + rCaSo4 * nextCa + rMgSo4 * nextMg + rNaSo4 * nextNa);
    const cDenom = 1 + fH2co3 + fCo3
      + rCaHco3 * nextCa + rCaCo3 * nextCa * fCo3
      + rMgHco3 * nextMg + rMgCo3 * nextMg * fCo3
      + rNaCo3 * nextNa * fCo3;
    const nextHco3 = totals.cTotal / cDenom;
    const nextCo3 = nextHco3 * fCo3;

    const delta = Math.abs(nextCa - mCa) + Math.abs(nextMg - mMg)
      + Math.abs(nextNa - mNa) + Math.abs(nextSo4 - mSo4) + Math.abs(nextHco3 - mHco3);
    mCa = 0.5 * mCa + 0.5 * nextCa;
    mMg = 0.5 * mMg + 0.5 * nextMg;
    mNa = 0.5 * mNa + 0.5 * nextNa;
    mSo4 = 0.5 * mSo4 + 0.5 * nextSo4;
    mHco3 = 0.5 * mHco3 + 0.5 * nextHco3;
    mCo3 = mHco3 * fCo3;
    if (delta < 1e-13) break;
  }

  const h2co3 = mHco3 * fH2co3;
  const caHco3 = rCaHco3 * mCa * mHco3;
  const caCo3 = rCaCo3 * mCa * mCo3;
  const mgHco3 = rMgHco3 * mMg * mHco3;
  const mgCo3 = rMgCo3 * mMg * mCo3;
  const caSo4 = rCaSo4 * mCa * mSo4;
  const mgSo4 = rMgSo4 * mMg * mSo4;
  const naCo3 = rNaCo3 * mNa * mCo3;
  const naSo4 = rNaSo4 * mNa * mSo4;

  const ionicStrength = 0.5 * (
    h + oh
    + 4 * mCa + 4 * mMg + mNa + totals.k
    + totals.cl + 4 * mSo4
    + mHco3 + 4 * mCo3
    + caHco3 + mgHco3 + naCo3 + naSo4
  );

  // Alkalinity-based charge balance: strictly decreasing with pH
  const carbonateAlk = mHco3 + 2 * mCo3 + caHco3 + 2 * caCo3 + mgHco3 + 2 * mgCo3 + 2 * naCo3;
  const chargeBalance = totals.alkalinity + h - oh - carbonateAlk;

  return {
    h,
    oh,
    ca: mCa,
    mg: mMg,
    na: mNa,
    k: totals.k,
    cl: totals.cl,
    so4: mSo4,
    h2co3,
    hco3: mHco3,
    co3: mCo3,
    caHco3,
    caCo3,
    mgHco3,
    mgCo3,
    caSo4,
    mgSo4,
    naCo3,
    naSo4,
    ionicStrength,
    chargeBalance,
  };
}

/**
 * Compute closed-system calcite saturation index (SI) at 25 °C for a freshly
 * made bottle containing salts and added water.
 */
export function computeCalciteSaturation(input: {
  salts: CalciteBottleSalt[];
  addedWaterMassG: number;
}): CalciteSaturationResult {
  const empty: CalciteSaturationResult = {
    applicable: false,
    pH: 7,
    si: Number.NEGATIVE_INFINITY,
    ionicStrength: 0,
    solventWaterMassG: Math.max(0, input.addedWaterMassG),
    chalkCanForm: false,
    caTotalMolKg: 0,
    cTotalMolKg: 0,
  };

  if (!Number.isFinite(input.addedWaterMassG) || input.addedWaterMassG <= 0) {
    return empty;
  }

  let crystalWaterMassG = 0;
  const ionMoles: Partial<Record<IonId, number>> = {};
  let hasCalciumSalt = false;
  let hasBicarbonateSalt = false;

  for (const entry of input.salts) {
    if (!Number.isFinite(entry.physicalMassMg) || entry.physicalMassMg <= 0) continue;
    const salt = SALTS.find(item => item.id === entry.saltId);
    if (!salt) continue;
    const form = salt.hydrationForms[entry.formIdx ?? salt.defaultFormIdx ?? 0]
      ?? salt.hydrationForms[salt.defaultFormIdx ?? 0];
    if (!form || form.molarMass <= 0) continue;

    const physicalMassG = entry.physicalMassMg / 1000;
    const anhydrousFraction = Math.min(1, salt.anhydrousMass / form.molarMass);
    crystalWaterMassG += physicalMassG * (1 - anhydrousFraction);

    const anhydrousMassMg = entry.physicalMassMg * anhydrousFraction;
    for (const ion of salt.ions) {
      const molarMass = ION_CHEMISTRY[ion.ionId]?.molarMass;
      if (!molarMass || molarMass <= 0) continue;
      const moles = (anhydrousMassMg * ion.fraction) / (molarMass * 1000);
      ionMoles[ion.ionId] = (ionMoles[ion.ionId] ?? 0) + moles;
      if (ion.ionId === 'calcium' && moles > 0) hasCalciumSalt = true;
      if (ion.ionId === 'bicarbonate' && moles > 0) hasBicarbonateSalt = true;
    }
  }

  const solventWaterMassG = input.addedWaterMassG + crystalWaterMassG;
  if (!hasCalciumSalt || !hasBicarbonateSalt || solventWaterMassG <= 0) {
    return { ...empty, solventWaterMassG };
  }

  const solventWaterKg = solventWaterMassG / 1000;
  const ca = (ionMoles.calcium ?? 0) / solventWaterKg;
  const mg = (ionMoles.magnesium ?? 0) / solventWaterKg;
  const na = (ionMoles.sodium ?? 0) / solventWaterKg;
  const k = (ionMoles.potassium ?? 0) / solventWaterKg;
  const cl = (ionMoles.chloride ?? 0) / solventWaterKg;
  const so4 = (ionMoles.sulfate ?? 0) / solventWaterKg;
  const hco3Salt = (ionMoles.bicarbonate ?? 0) / solventWaterKg;
  const co3Salt = (ionMoles.carbonate ?? 0) / solventWaterKg;

  const totals: TotalMolalities = {
    ca,
    mg,
    na,
    k,
    cl,
    so4,
    cTotal: hco3Salt + co3Salt,
    alkalinity: hco3Salt + 2 * co3Salt,
  };

  let ionicStrength = 0.5 * (4 * ca + 4 * mg + na + k + cl + 4 * so4 + hco3Salt + 4 * co3Salt);
  let pH = 7.5;
  let state: SpeciationState | null = null;

  for (let outer = 0; outer < 25; outer += 1) {
    const g1 = daviesGamma(1, ionicStrength);
    const g2 = daviesGamma(2, ionicStrength);

    let low = 2.0;
    let high = 13.0;
    for (let step = 0; step < 52; step += 1) {
      const mid = 0.5 * (low + high);
      const midState = solveSpeciationAtPh(totals, mid, g1, g2);
      if (midState.chargeBalance > 0) low = mid;
      else high = mid;
    }
    pH = 0.5 * (low + high);
    state = solveSpeciationAtPh(totals, pH, g1, g2);
    const nextI = Math.max(0, state.ionicStrength);
    if (Math.abs(nextI - ionicStrength) < 1e-10) {
      ionicStrength = nextI;
      break;
    }
    ionicStrength = 0.5 * ionicStrength + 0.5 * nextI;
  }

  const finalG2 = daviesGamma(2, ionicStrength);
  const finalState = state ?? solveSpeciationAtPh(totals, pH, daviesGamma(1, ionicStrength), finalG2);
  const iap = (finalG2 * finalState.ca) * (finalG2 * finalState.co3);
  const si = iap > 0 ? Math.log10(iap / KSP_CALCITE) : Number.NEGATIVE_INFINITY;

  return {
    applicable: true,
    pH,
    si,
    ionicStrength,
    solventWaterMassG,
    chalkCanForm: Number.isFinite(si) && si > 0,
    caTotalMolKg: ca,
    cTotalMolKg: totals.cTotal,
  };
}

/**
 * Given a bottle's non-calcium salts (including bicarbonate) and added water,
 * find the maximum physical mass (mg) of the primary calcium salt that stays
 * chalk-free (SI <= 0).
 */
export function findMaxChalkFreeCalciumSaltMg(input: {
  salts: CalciteBottleSalt[];
  addedWaterMassG: number;
}): {
  calciumSaltId: string;
  calciumSaltName: string;
  bicarbonateSaltName: string;
  bicarbonateMassG: number;
  maxCalciumSaltMg: number;
} | null {
  const calciumEntry = input.salts.find(entry => {
    const salt = SALTS.find(item => item.id === entry.saltId);
    return entry.physicalMassMg > 0 && salt?.ions.some(ion => ion.ionId === 'calcium');
  });
  const bicarbEntries = input.salts.filter(entry => {
    const salt = SALTS.find(item => item.id === entry.saltId);
    return entry.physicalMassMg > 0 && salt?.ions.some(ion => ion.ionId === 'bicarbonate');
  });
  if (!calciumEntry || bicarbEntries.length === 0 || input.addedWaterMassG <= 0) return null;

  const calciumSalt = SALTS.find(item => item.id === calciumEntry.saltId);
  if (!calciumSalt) return null;

  const nonCalciumSalts = input.salts.filter(entry => {
    const salt = SALTS.find(item => item.id === entry.saltId);
    return !salt?.ions.some(ion => ion.ionId === 'calcium');
  });

  const testMass = (mg: number) => computeCalciteSaturation({
    salts: [...nonCalciumSalts, { ...calciumEntry, physicalMassMg: mg }],
    addedWaterMassG: input.addedWaterMassG,
  }).si;

  let low = 0;
  let high = Math.max(calciumEntry.physicalMassMg, 1);
  while (high < 1e7 && testMass(high) <= 0) {
    low = high;
    high *= 2;
  }
  for (let i = 0; i < 48; i += 1) {
    const mid = 0.5 * (low + high);
    if (mid > 0 && testMass(mid) <= 0) low = mid;
    else high = mid;
  }

  const bicarbonateMassG = bicarbEntries.reduce((sum, entry) => sum + entry.physicalMassMg / 1000, 0);
  const bicarbonateSaltName = bicarbEntries.length === 1
    ? (SALTS.find(item => item.id === bicarbEntries[0].saltId)?.name ?? bicarbEntries[0].saltId)
    : 'bicarbonate salts';

  return {
    calciumSaltId: calciumEntry.saltId,
    calciumSaltName: calciumSalt.name,
    bicarbonateSaltName,
    bicarbonateMassG,
    maxCalciumSaltMg: low,
  };
}

export const CALCITE_CHALK_WARNING_BODY =
  'Chalk can form in this bottle. It holds more calcium and bicarbonate than can stay dissolved, so over hours or days some may settle as calcium carbonate (white chalk), taking calcium and alkalinity with it. Shake before each dose; settled chalk may not fully redissolve in your brew water.';

function formatShortNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 100) return String(Math.round(value));
  if (value >= 10) return String(Number(value.toFixed(1)));
  if (value >= 1) return String(Number(value.toFixed(2)));
  return String(Number(value.toFixed(3)));
}

export function buildCalciteWarning(input: {
  salts: CalciteBottleSalt[];
  addedWaterMassG: number;
  mode: 'diy' | 'apax';
  chalkFreeUpToParts?: number | null;
}): {
  si: number;
  pH: number;
  headline: string;
  body: string;
  detail: string;
} | null {
  const saturation = computeCalciteSaturation({
    salts: input.salts,
    addedWaterMassG: input.addedWaterMassG,
  });
  if (!saturation.applicable || !saturation.chalkCanForm) return null;

  const limit = findMaxChalkFreeCalciumSaltMg({
    salts: input.salts,
    addedWaterMassG: input.addedWaterMassG,
  });

  const parts: string[] = [];
  if (input.mode === 'diy' && input.chalkFreeUpToParts != null && input.chalkFreeUpToParts > 0) {
    parts.push(`Chalk-free up to about 1 part to ${formatShortNumber(input.chalkFreeUpToParts)}.`);
  } else if (input.mode === 'apax') {
    parts.push('These copies are expected to settle some chalk.');
  }
  if (limit) {
    parts.push(
      `With ${formatShortNumber(limit.bicarbonateMassG)} g of ${limit.bicarbonateSaltName} in ${formatShortNumber(input.addedWaterMassG)} g of water, only about ${formatShortNumber(limit.maxCalciumSaltMg)} mg of ${limit.calciumSaltName} stays dissolved.`,
    );
  }
  if (input.mode === 'diy') {
    parts.push('Use separate calcium and bicarbonate bottles to avoid chalk.');
  }

  return {
    si: saturation.si,
    pH: saturation.pH,
    headline: 'Chalk can form in this bottle',
    body: CALCITE_CHALK_WARNING_BODY,
    detail: parts.join(' '),
  };
}
