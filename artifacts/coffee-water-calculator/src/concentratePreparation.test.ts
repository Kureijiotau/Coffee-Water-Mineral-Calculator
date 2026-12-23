import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { buildConcentratePreparationSteps, ConcentratePreparationSteps, CONCENTRATE_WEIGHT_NOTE } from './concentratePreparation';

it('shares the salt-first, one-tare preparation sequence and concise scale note', () => {
  const steps = buildConcentratePreparationSteps({ totalStockMassG: 100, waterMassG: 95, saltLabel: '5 g salt' });
  expect(steps).toHaveLength(6);
  expect(steps[0]).toContain('Place the bottle on the scale and tare it once');
  expect(steps[1]).toContain('Add 5 g salt to the bottle');
  expect(steps[2]).toContain('splash of your measured water');
  expect(steps[2]).toContain('rinse any clinging crystals');
  expect(steps[3]).toContain('total contents weigh 100 g');
  expect(steps[4]).toContain('headspace');
  expect(steps[5]).toContain('shake/mix until the salt dissolves');
  expect(steps.join(' ')).not.toMatch(/20–30%|remaining water|Do not tare again/i);

  const html = renderToStaticMarkup(createElement(ConcentratePreparationSteps, { totalStockMassG: 100, waterMassG: 95, saltLabel: '5 g salt' }));
  expect(html).toContain(CONCENTRATE_WEIGHT_NOTE);
  expect(html).toContain('100 g');
});

it('names the water amount in the compact Make steps', () => {
  const steps = buildConcentratePreparationSteps({ totalStockMassG: 100, waterMassG: 91.417, saltLabel: '8.583 g Potassium Chloride', weightPrecision: 2, compact: true });
  expect(steps[2]).toBe('Add 91.42 g water (100 g total), leaving room to shake.');
});

it('uses only 0.1 g precision for scale-readable doses, salts and stock totals', () => {
  const steps = buildConcentratePreparationSteps({
    totalStockMassG: 105.3,
    waterMassG: 104.5,
    saltLabel: '0.7 g Magnesium Sulfate + 0.1 g Potassium Bicarbonate',
    doseGPerLiter: 47.6,
    weightPrecision: 1,
  });
  expect(steps[0]).toContain('add 47.6 g');
  expect(steps[2]).toContain('0.7 g Magnesium Sulfate + 0.1 g Potassium Bicarbonate');
  expect(steps[4]).toContain('weigh 105.3 g');
  expect(steps.join(' ')).not.toMatch(/\d+\.\d{2,}\s*g/);
});
