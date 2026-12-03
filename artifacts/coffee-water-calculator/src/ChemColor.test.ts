import { describe, expect, it } from 'vitest';
import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { colorizeSaltNames, ionColor, saltColor } from './ChemColor';
import { ION_MAP, SALTS, getSaltColorTokens } from './waterData';

describe('salt and ion color coding', () => {
  it('colors every full salt name inside a step and leaves the text unchanged', () => {
    const step = 'Add 0.167 g Magnesium Sulfate + 0.1 g Sodium Bicarbonate to the bottle.';
    const html = renderToStaticMarkup(createElement(Fragment, null, colorizeSaltNames(step)));
    expect(html.replace(/<[^>]+>/g, '')).toBe(step);
    expect(html).toContain('data-salt-color="mgso4"');
    expect(html).toContain('data-salt-color="nahco3"');
    expect(html).toContain(getSaltColorTokens(SALTS.find(salt => salt.id === 'mgso4')!).primary);
  });

  it('matches the longest name first, so Magnesium Chloride is not read as part of another salt', () => {
    const html = renderToStaticMarkup(createElement(Fragment, null, colorizeSaltNames('Add Magnesium Chloride.')));
    expect(html).toContain('data-salt-color="mgcl2"');
  });

  it('uses the cation color for salts and the ion color for ions', () => {
    expect(saltColor('cacl2')).toBe(ION_MAP.calcium.color.foreground);
    expect(ionColor('bicarbonate')).toBe(ION_MAP.bicarbonate.color.foreground);
    expect(colorizeSaltNames('Cap and shake.')).toBe('Cap and shake.');
  });
});
