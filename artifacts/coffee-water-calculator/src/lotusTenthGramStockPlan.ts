export type LotusTenthGramStockPlan = {
  saltMassG: number;
  waterMassG: number;
  totalStockMassG: number;
  batchScale: number;
  largestDifferencePercent: number;
  needsLargerBottle: boolean;
};

const roundTenth = (value: number) => Math.round(value * 10) / 10;

export function planLotusTenthGramStock(input: {
  saltMassG: number;
  totalStockMassG: number;
  bottleVolumeMl: number;
}): LotusTenthGramStockPlan | null {
  const { saltMassG, totalStockMassG, bottleVolumeMl } = input;
  if (![saltMassG, totalStockMassG, bottleVolumeMl].every(Number.isFinite)
    || saltMassG <= 0 || totalStockMassG <= saltMassG || bottleVolumeMl <= 0) return null;

  const targetSaltFraction = saltMassG / totalStockMassG;
  let scale = 1;
  while (true) {
    const unroundedSaltMassG = saltMassG * scale;
    const roundedSaltMassG = roundTenth(unroundedSaltMassG);
    const saltDifferencePercent = Math.abs(roundedSaltMassG / unroundedSaltMassG - 1) * 100;
    if (roundedSaltMassG >= 0.1 && saltDifferencePercent <= 2) {
      const idealTotalStockMassG = roundedSaltMassG / targetSaltFraction;
      const baseTenth = Math.floor(idealTotalStockMassG * 10);
      const candidates = [baseTenth - 1, baseTenth, baseTenth + 1, baseTenth + 2]
        .map(value => value / 10)
        .filter(value => value > roundedSaltMassG);
      let selectedTotalStockMassG = 0;
      let strengthDifferencePercent = Number.POSITIVE_INFINITY;
      for (const candidate of candidates) {
        const actualSaltFraction = roundedSaltMassG / candidate;
        const difference = Math.abs(actualSaltFraction / targetSaltFraction - 1) * 100;
        if (difference < strengthDifferencePercent) {
          selectedTotalStockMassG = candidate;
          strengthDifferencePercent = difference;
        }
      }
      const largestDifferencePercent = Math.max(saltDifferencePercent, strengthDifferencePercent);
      if (selectedTotalStockMassG > roundedSaltMassG && largestDifferencePercent <= 2) {
        return {
          saltMassG: roundedSaltMassG,
          waterMassG: selectedTotalStockMassG - roundedSaltMassG,
          totalStockMassG: selectedTotalStockMassG,
          batchScale: roundedSaltMassG / saltMassG,
          largestDifferencePercent,
          needsLargerBottle: selectedTotalStockMassG > bottleVolumeMl,
        };
      }
    }
    scale = Math.round((scale + 0.1) * 10) / 10;
  }
}
