import { describe, expect, it } from 'vitest';
import { brewMethodTone, defectTone, flavorFamilyTone } from './coffeeGradeColors';
import { BREW_METHODS, CVA_DEFECTS, CVA_FLAVOR_TAGS, flavorFamilyOf, tastingNoteTags } from './coffeeGrading';

describe('flavor and defect colors', () => {
  it('gives every flavor family and every defect its own color', () => {
    const families = CVA_FLAVOR_TAGS.map(tag => flavorFamilyTone(tag.id)?.selectedBorder);
    expect(families.every(Boolean)).toBe(true);
    expect(new Set(families).size).toBe(CVA_FLAVOR_TAGS.length);
    const defects = CVA_DEFECTS.map(defect => defectTone(defect.id)?.selectedBorder);
    expect(defects.every(Boolean)).toBe(true);
    expect(new Set(defects).size).toBe(CVA_DEFECTS.length);
    const methods = BREW_METHODS.map(method => brewMethodTone(method)?.selectedBorder);
    expect(methods.every(Boolean)).toBe(true);
    expect(new Set(methods).size).toBe(BREW_METHODS.length);
  });

  it('paints green / vegetative green, and its notes the same', () => {
    expect(flavorFamilyOf('green-vegetative')).toBe('green-vegetative');
    expect(flavorFamilyOf('fresh-green')).toBe('green-vegetative');
    expect(flavorFamilyOf('bell-pepper')).toBe('green-vegetative');
    expect(flavorFamilyTone('green-vegetative')?.selectedBorder).toMatch(/^hsl\(135 /);
  });

  it('keeps each picked note with its family', () => {
    expect(tastingNoteTags(['green-vegetative', 'fresh-green', 'bell-pepper', 'floral']))
      .toEqual([
        { id: 'floral', label: 'Floral', family: 'floral' },
        { id: 'bell-pepper', label: 'Green bell pepper', family: 'green-vegetative' },
      ]);
    expect(flavorFamilyOf('not-a-tag')).toBeUndefined();
    expect(flavorFamilyTone(undefined)).toBeUndefined();
  });
});
