import { describe, expect, it } from 'vitest';
import * as app from './waterDuplicates';
import * as api from '../../api-server/src/lib/waterDuplicates';

const evian = { name: 'Evian', ions: { calcium: 80, magnesium: 26, sodium: 6.5, potassium: 1, bicarbonate: 360, sulfate: 14, chloride: 10 } };

describe('duplicate waters', () => {
  it('matches names regardless of case, accents, punctuation and a source tag', () => {
    expect(app.normalizeWaterName('  Kızılay   Erzincan (Ekşisu) — madensulari.com ')).toBe('kizilay erzincan eksisu');
    expect(app.findDuplicateWater({ name: 'EVIAN!', ions: {} }, [evian])).toEqual({ water: evian, reason: 'name' });
  });

  it('matches the same minerals under another name, within 1.5 ppm or 3%', () => {
    const relabelled = { name: 'Alpine Spring', ions: { calcium: '81', magnesium: '26.5', sodium: '6', potassium: '1.2', bicarbonate: '357', sulfate: '13.5', chloride: '10.4' } };
    expect(app.findDuplicateWater(relabelled, [evian])).toEqual({ water: evian, reason: 'composition' });
    // Hard water: a few ppm apart is still the same water.
    const hard = { name: 'Hard A', ions: { calcium: 500, magnesium: 120, bicarbonate: 1500, sulfate: 400 } };
    expect(app.sameComposition(hard.ions, { calcium: 508, magnesium: 118, bicarbonate: 1480, sulfate: 410 })).toBe(true);
  });

  it('keeps waters apart when one ion is clearly different or missing', () => {
    expect(app.sameComposition(evian.ions, { ...evian.ions, sodium: 12 })).toBe(false);
    const { chloride: _dropped, ...noChloride } = evian.ions;
    expect(app.sameComposition(evian.ions, noChloride)).toBe(false);
    // Too few ions listed to call two waters identical.
    expect(app.sameComposition({ calcium: 10, magnesium: 2 }, { calcium: 10, magnesium: 2 })).toBe(false);
    expect(app.findDuplicateWater({ name: 'Volvic', ions: { calcium: 12, magnesium: 8, sodium: 12, bicarbonate: 74 } }, [evian])).toBeNull();
  });

  it('lists every duplicate pair in a catalog', () => {
    const pairs = app.findDuplicatePairs([evian, { name: 'Volvic', ions: { calcium: 12, magnesium: 8, sodium: 12 } }, { name: 'evian', ions: {} }]);
    expect(pairs.map(([a, b, reason]) => `${a.name}/${b.name}/${reason}`)).toEqual(['Evian/evian/name']);
  });

  it('gives the same answers as the API copy', () => {
    const cases: Array<[app.WaterLike, app.WaterLike]> = [
      [evian, { name: 'x', ions: { ...evian.ions, calcium: 81 } }],
      [evian, { name: 'x', ions: { ...evian.ions, calcium: 90 } }],
      [{ name: 'Şırinçe — madensulari.com', ions: {} }, { name: 'sirince', ions: {} }],
    ];
    for (const [a, b] of cases) {
      expect(api.findDuplicateWater(a, [b])).toEqual(app.findDuplicateWater(a, [b]));
    }
    expect(api.DUPLICATE_ION_PPM).toBe(app.DUPLICATE_ION_PPM);
    expect(api.DUPLICATE_ION_SHARE).toBe(app.DUPLICATE_ION_SHARE);
  });
});
