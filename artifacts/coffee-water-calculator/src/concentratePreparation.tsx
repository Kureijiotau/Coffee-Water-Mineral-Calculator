import { colorizeChemText } from './ChemColor';
export const WATER_MASS_NOTE = 'For plain water at room temperature, 1 mL ≈ 1 g, so you can weigh your water. This approximation does not apply to finished concentrate.';
export const CONCENTRATE_WEIGHT_NOTE = 'A scale is more precise than bottle markings. 1 g of water is about 1 mL; concentrate is a little heavier, so follow the grams shown.';
type PreparationInput = { totalStockMassG: number; waterMassG: number; saltLabel: string; doseGPerLiter?: number; weightPrecision?: number; compact?: boolean };
const grams = (value: number, precision: number) => Number(value.toFixed(precision)).toString();
export function buildConcentratePreparationSteps({ totalStockMassG, waterMassG, saltLabel, doseGPerLiter, weightPrecision = 3, compact = false }: PreparationInput): string[] {
  if (![totalStockMassG, waterMassG].every(v => Number.isFinite(v) && v > 0) || waterMassG > totalStockMassG) return [];
  if (compact) return [
    'Tare the empty bottle.',
    `Add ${saltLabel}; rinse in any crystals left on the paper.`,
    `Add ${grams(waterMassG, weightPrecision)} g water (${grams(totalStockMassG, weightPrecision)} g total), leaving room to shake.`,
    'Cap and shake until dissolved.',
  ];
  return [
    ...(Number.isFinite(doseGPerLiter) && doseGPerLiter! > 0
      ? [`For 1 L of brewing water, add ${grams(doseGPerLiter!, weightPrecision)} g of this bottle.`]
      : []),
    'Place the bottle on the scale and tare it once.',
    `Add ${saltLabel} to the bottle.`,
    'If you weigh the salt on parchment, use a splash of your measured water to rinse any clinging crystals into the bottle.',
    `Add water until the total contents weigh ${grams(totalStockMassG, weightPrecision)} g (salt + water; bottle excluded).`,
    'Leave enough headspace for shaking.',
    'Cap the bottle and shake/mix until the salt dissolves.',
  ];
}
export function ConcentratePreparationSteps(input: PreparationInput) {
  const steps = buildConcentratePreparationSteps(input);
  if (!steps.length) return <p role="alert">Enter a valid stock weight and water amount before preparing this stock.</p>;
  return <div className="space-y-3 text-sm text-slate-300" data-testid="mass-stock-preparation">
    <ol className="list-decimal space-y-2 pl-5">{steps.map(step => <li key={step}>{colorizeChemText(step, { emphasizeAmounts: true })}</li>)}</ol>
    {!input.compact && <p className="text-xs text-slate-400">{CONCENTRATE_WEIGHT_NOTE}</p>}
  </div>;
}
