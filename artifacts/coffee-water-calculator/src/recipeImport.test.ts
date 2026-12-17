import { describe, expect, it } from 'vitest';
import { isPictureFile, isWatermancerData, recipeTextFromCode } from './recipeImport';
import { WATERMANCER_QR_PREFIX } from './waterRecipeImage';

describe('recipe import', () => {
  it('knows pictures from files', () => {
    expect(isPictureFile({ name: 'IMG_1.HEIC', type: '' })).toBe(true);
    expect(isPictureFile({ name: 'shot', type: 'image/avif' })).toBe(true);
    expect(isPictureFile({ name: 'recipe.water', type: '' })).toBe(false);
  });

  it('never guesses at our own data files', () => {
    expect(isWatermancerData('{ "kind": "coffee-water-recipe", "version": 99 }')).toBe(true);
    expect(isWatermancerData('{ "calcium": 40 }')).toBe(false);
  });

  it('opens both QR codes on a Watermancer card and ignores others', () => {
    expect(recipeTextFromCode(`${WATERMANCER_QR_PREFIX}abc`)).toBe('abc');
    expect(recipeTextFromCode('https://example.com/?waterRecipe=abc')).toBe('abc');
    expect(recipeTextFromCode('https://example.com/menu')).toBeNull();
    expect(recipeTextFromCode('plain text')).toBeNull();
  });
});
