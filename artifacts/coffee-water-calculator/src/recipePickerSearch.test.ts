import { describe, expect, it } from 'vitest';
import { filterPickerGroups } from './recipePickerSearch';

const groups = [
  { label: 'My saved profiles', options: [{ value: 'recipe:a', label: 'Recipe · Calcite + Brita' }, { value: 'recipe:b', label: 'Recipe · Morning Café' }] },
  { label: 'Kimoi.coffee Recipes', options: [{ value: 'recipe:kimoi', label: '⭐ Kimoi' }, { value: 'recipe:terebat', label: 'Terebat Water' }] },
  { label: 'Watering Hole · Espresso', options: [{ value: 'external:x', label: 'Light Roast' }, { value: 'external:y', label: 'Dark Roast' }] },
];
const values = (result: typeof groups) => result.flatMap(group => group.options.map(option => option.value));

describe('filterPickerGroups', () => {
  it('keeps the whole list for an empty or blank search', () => {
    expect(filterPickerGroups(groups, '')).toBe(groups);
    expect(filterPickerGroups(groups, '   ')).toBe(groups);
  });

  it('matches part of a name, ignoring case and accents', () => {
    expect(values(filterPickerGroups(groups, 'TEREB'))).toEqual(['recipe:terebat']);
    expect(values(filterPickerGroups(groups, 'cafe'))).toEqual(['recipe:b']);
  });

  it('needs every word, in any order', () => {
    expect(values(filterPickerGroups(groups, 'brita calcite'))).toEqual(['recipe:a']);
    expect(values(filterPickerGroups(groups, 'calcite morning'))).toEqual([]);
  });

  it('matches group names too, and drops groups left empty', () => {
    const result = filterPickerGroups(groups, 'espresso');
    expect(result.map(group => group.label)).toEqual(['Watering Hole · Espresso']);
    expect(values(result)).toEqual(['external:x', 'external:y']);
    expect(values(filterPickerGroups(groups, 'espresso dark'))).toEqual(['external:y']);
  });
});
