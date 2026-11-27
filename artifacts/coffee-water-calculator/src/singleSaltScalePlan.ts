export type SingleSaltTenthGramPlan = {
  saltMassG: number;
  totalStockMassG: number;
  doseGPerLiter: number;
  strength: number;
  batchScale: number;
  largestDifferencePercent: number;
};

const roundTenth = (value: number) => Math.round(value * 10) / 10;

export function planSingleSaltTenthGramBatch(input: {
  saltMassG: number;
  totalStockMassG: number;
  doseGPerLiter: number;
  enabled?: boolean;
}): SingleSaltTenthGramPlan | null {
  const { saltMassG, totalStockMassG, doseGPerLiter } = input;
  if (input.enabled === false
    || !Number.isFinite(saltMassG) || saltMassG <= 0
    || !Number.isFinite(totalStockMassG) || totalStockMassG <= saltMassG
    || !Number.isFinite(doseGPerLiter) || doseGPerLiter <= 0) return null;

  const targetSaltGPerLiter = doseGPerLiter * saltMassG / totalStockMassG;
  const weighableDoseGPerLiter = Math.max(0.1, roundTenth(doseGPerLiter));
  let scale = 1;
  while (true) {
    const unroundedSaltG = saltMassG * scale;
    const roundedSaltG = roundTenth(unroundedSaltG);
    const saltRoundingDifference = Math.abs(roundedSaltG / unroundedSaltG - 1) * 100;
    if (roundedSaltG >= 0.1 && saltRoundingDifference <= 2) {
      const idealStockMassG = weighableDoseGPerLiter * roundedSaltG / targetSaltGPerLiter;
      const floorTenth = Math.floor(idealStockMassG * 10);
      const candidates = [floorTenth - 1, floorTenth, floorTenth + 1, floorTenth + 2]
        .map(value => value / 10)
        .filter(value => value > roundedSaltG);
      let selectedStockMassG = 0;
      let deliveredDifference = Number.POSITIVE_INFINITY;
      for (const candidate of candidates) {
        const deliveredSaltGPerLiter = weighableDoseGPerLiter * roundedSaltG / candidate;
        const difference = Math.abs(deliveredSaltGPerLiter / targetSaltGPerLiter - 1) * 100;
        if (difference < deliveredDifference) {
          deliveredDifference = difference;
          selectedStockMassG = candidate;
        }
      }
      const largestDifferencePercent = Math.max(saltRoundingDifference, deliveredDifference);
      if (selectedStockMassG > roundedSaltG && largestDifferencePercent <= 2) {
        return {
          saltMassG: roundedSaltG,
          totalStockMassG: selectedStockMassG,
          doseGPerLiter: weighableDoseGPerLiter,
          strength: selectedStockMassG / weighableDoseGPerLiter,
          batchScale: roundedSaltG / saltMassG,
          largestDifferencePercent,
        };
      }
    }
    scale = Math.round((scale + 0.1) * 10) / 10;
  }
}
