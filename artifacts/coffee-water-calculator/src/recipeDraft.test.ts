import { describe, expect, it } from 'vitest';
import { checkDraft, draftFromReading, draftSaltTarget, needsBatchSize, saltRecipeFromReview } from './recipeDraft';
import { isValidRecipe } from './recipes';
import { readRecipeText } from './recipeTextParser';

const draftOf = (text: string) => draftFromReading(readRecipeText(text), 'Imported recipe');
const fallback = { liters: '2', volumeUnit: 'liters' as const };

describe('recipe drafts', () => {
  it('turns weighed crystals into mg/L of the anhydrous salt', () => {
    const check = checkDraft(draftOf('Epsom salt 2.4 g\nbaking soda 1.7 g\nmakes 20 L'));
    // 120 mg/L of MgSO4·7H2O (246.47 g/mol) holds 58.6 mg/L of MgSO4 (120.37 g/mol).
    expect(Number(check.recipe.salts.mgso4.target)).toBeCloseTo(58.6, 1);
    expect(Number(check.recipe.salts.nahco3.target)).toBeCloseTo(85, 1);
    // ...and 11.83 mg/L of magnesium (24.305 g/mol).
    expect(check.recipe.ions.magnesium).toBeCloseTo(11.83, 1);
    expect(check.recipe.ions.sodium).toBeCloseTo(23.26, 1);
  });

  it('does not convert amounts already given without crystal water', () => {
    const draft = draftOf('MgSO4 60 mg/L');
    expect(draftSaltTarget(draft.salts[0], null)).toBe(60);
    expect(draft.salts[0].check).toEqual([]);
  });

  it('asks for the batch size and crystal form instead of guessing silently', () => {
    const draft = draftOf('CaCl2 0.5 g\nbaking soda 0.6 g');
    expect(needsBatchSize(draft)).toBe(true);
    expect(checkDraft(draft).saltsReady).toBe(false);
    expect(draft.salts.find(salt => salt.saltId === 'cacl2')?.check).toContain('form');
    expect(needsBatchSize({ ...draft, volume: '5' })).toBe(false);
    expect(checkDraft({ ...draft, volume: '5' }).saltsReady).toBe(true);
  });

  it('fills bicarbonate from KH but never splits GH', () => {
    const draft = draftOf('GH 80\nKH 40');
    // 40 ppm as CaCO3 is 0.7993 meq/L, or 48.8 mg/L of HCO3.
    expect(Number(draft.ions.bicarbonate)).toBeCloseTo(48.8, 1);
    expect(draft.ions.calcium).toBeUndefined();
    expect(draft.ions.magnesium).toBeUndefined();
  });

  it('leaves unread ions blank when there are no salts', () => {
    expect(checkDraft(draftOf('Ca 40\nMg 8')).recipe.ions).toEqual({ calcium: 40, magnesium: 8 });
  });

  it('brings in what the salts do not explain as source water', () => {
    const check = checkDraft(draftOf('Epsom salt 120 mg/L\nCa 20 ppm'));
    expect(check.recipe.baseIons).toEqual({ calcium: 20 });
    const recipe = saltRecipeFromReview(check.recipe, fallback);
    expect(isValidRecipe(recipe)).toBe(true);
    expect(recipe.sourceWaters).toMatchObject({
      liters: '2',
      volumeUnit: 'liters',
      mineralWaters: [{ name: 'Imported source water', ions: { calcium: '20' }, volumeMl: '2000' }],
    });
  });

  it('says when the salts cannot match the ions on the card', () => {
    const check = checkDraft(draftOf('Epsom salt 240 mg/L\nMg 12 ppm'));
    expect(check.tooHigh).toEqual([expect.objectContaining({ id: 'magnesium', read: 12 })]);
  });

  it('keeps gallons as gallons on screen and litres underneath', () => {
    const draft = draftOf('Epsom salt 450 mg\n1 gallon RO');
    expect(draft).toMatchObject({ volume: '1', volumeUnit: 'gallons' });
    const recipe = saltRecipeFromReview(checkDraft(draft).recipe, fallback);
    expect(Number(recipe.sourceWaters?.liters)).toBeCloseTo(3.785412, 5);
    expect(recipe.sourceWaters?.volumeUnit).toBe('gallons');
  });
});
