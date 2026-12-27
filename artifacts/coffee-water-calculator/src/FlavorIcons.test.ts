import { describe, expect, it } from 'vitest';
import { CVA_DEFECTS, CVA_FLAVOR_TAGS } from './coffeeGrading';
import { DEFECT_ICON_IDS, FLAVOR_ICON_IDS } from './FlavorIcons';

describe('flavor and defect icons', () => {
  it('draws every flavor family and every word under it, and nothing else', () => {
    const ids = CVA_FLAVOR_TAGS.flatMap(family => [family.id, ...(family.children ?? []).map(word => word.id)]);
    expect([...FLAVOR_ICON_IDS].sort()).toEqual([...ids].sort());
  });
  it('draws every defect', () => {
    expect([...DEFECT_ICON_IDS].sort()).toEqual(CVA_DEFECTS.map(defect => defect.id).sort());
  });
});
