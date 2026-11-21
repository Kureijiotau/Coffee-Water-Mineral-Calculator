import { describe, expect, it } from 'vitest';
import {
  getOptionalSaltRecipeGroup,
  getOptionalSaltRecipes,
} from './optionalSaltRecipes';

describe('optional built-in salt recipes', () => {
  it('keeps the recipe set available for restoration while leaving it out of active pickers', () => {
    const names = ['Club Soda', 'Jelly', 'Lily', 'Conflate'];

    expect(getOptionalSaltRecipes()).toEqual([]);
    expect(getOptionalSaltRecipes(true).map(recipe => recipe.name)).toEqual(names);
    expect(getOptionalSaltRecipeGroup()).toBeNull();
    expect(getOptionalSaltRecipeGroup(true)?.options.map(option => option.label)).toEqual(names);
  });
});
