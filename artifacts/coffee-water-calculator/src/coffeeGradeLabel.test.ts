import { describe, expect, it } from 'vitest';
import { createCoffeeGrade, createStartingScores, tastingNotes, type CoffeeGradeDraft } from './coffeeGrading';
import { coffeeGradeLabelFileName, wrapItems, wrapText } from './coffeeGradeLabel';

// Every character is 10 units wide.
const measure = (text: string) => text.length * 10;

function grade(overrides: Partial<CoffeeGradeDraft> = {}) {
  return createCoffeeGrade(
    { coffee: {}, scores: createStartingScores(), flavorTags: [], ...overrides },
    new Date('2026-12-04T12:00:00.000Z'),
    'coffee-grade-1',
  );
}

describe('tasting notes', () => {
  it('uses the picked words in place of their family, in form order', () => {
    expect(tastingNotes(['fruity', 'berry', 'citrus-fruit', 'floral', 'roasted']))
      .toEqual(['Floral', 'Berry', 'Citrus fruit', 'Roasted']);
  });

  it('uses the picked notes in place of their word and family', () => {
    expect(tastingNotes(['sweet', 'brown-sugar', 'panela', 'caramel', 'fruity', 'berry', 'blackcurrant', 'citrus-fruit']))
      .toEqual(['Blackcurrant', 'Citrus fruit', 'Caramel', 'Panela']);
  });

  it('is empty when nothing is picked', () => {
    expect(tastingNotes([])).toEqual([]);
  });
});

describe('label file name', () => {
  it('names the file after the coffee, the day and the score', () => {
    expect(coffeeGradeLabelFileName(grade({ coffee: { name: 'Ethiopia Guji — Café Lot #3' } })))
      .toBe('ethiopia-guji-cafe-lot-3-2026-12-04-79.00.png');
  });

  it('falls back to "coffee" and counts a defect in the score', () => {
    expect(coffeeGradeLabelFileName(grade({ defect: 'potato' }))).toBe('coffee-2026-12-04-75.00.png');
  });
});

describe('label text wrapping', () => {
  it('breaks between words', () => {
    expect(wrapText('Finca La Esperanza Gesha', 100, 3, measure)).toEqual(['Finca La', 'Esperanza', 'Gesha']);
  });

  it('cuts off past the last line with an ellipsis', () => {
    // "three fo…" is exactly 90 wide, so it still fits.
    expect(wrapText('one two three four five six', 90, 2, measure)).toEqual(['one two', 'three fo…']);
  });

  it('breaks a word too long for a line by characters', () => {
    expect(wrapText('abcdefghijkl', 50, 3, measure)).toEqual(['abcde', 'fghij', 'kl']);
  });

  it('keeps a joiner between items, never at the end of a line', () => {
    expect(wrapItems(['Berry', 'Floral', 'Cocoa'], ' · ', 140, 2, measure)).toEqual(['Berry · Floral', 'Cocoa']);
  });
});
