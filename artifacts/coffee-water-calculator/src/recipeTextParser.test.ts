import { describe, expect, it } from 'vitest';
import { hasRecipe, readRecipePicture, readRecipeText, type RecipeReading } from './recipeTextParser';
import type { ReadLine } from './textReaderCore';

const salts = (reading: RecipeReading) => Object.fromEntries(
  reading.salts.map(salt => [salt.saltId, `${salt.amount} ${salt.unit}`]),
);
const ions = (reading: RecipeReading) => Object.fromEntries(
  Object.entries(reading.ions).map(([id, ion]) => [id, ion.value]),
);

describe('reading recipes from text', () => {
  it('reads weighed salts, their batch size and the crystals named', () => {
    const reading = readRecipeText('Morning water\nEpsom salt 0.12 g\nCaCl2 0.05 g\nbaking soda 0.06 g\nin 1 L distilled');
    expect(reading.name).toBe('Morning water');
    expect(reading.volumeLiters).toBe(1);
    expect(salts(reading)).toEqual({ mgso4: '0.12 g', cacl2: '0.05 g', nahco3: '0.06 g' });
    expect(reading.salts.find(salt => salt.saltId === 'mgso4')?.formIdx).toBe(1);
    // Which calcium chloride was weighed is not written, so it is not assumed here.
    expect(reading.salts.find(salt => salt.saltId === 'cacl2')?.formIdx).toBeNull();
  });

  it('reads amounts written before the salt, and gallons', () => {
    const reading = readRecipeText('450 mg epsom\n190 mg baking soda\n60 mg potassium bicarbonate\n1 gallon RO');
    expect(salts(reading)).toEqual({ mgso4: '450 mg', nahco3: '190 mg', khco3: '60 mg' });
    expect(reading.volumeLiters).toBeCloseTo(3.785411784, 9);
  });

  it('reads an ion profile without inventing salts', () => {
    const reading = readRecipeText('Light roast water\nMg 18 ppm\nCa 12\nHCO3 35\nNa 14\nCl 20\nSO4 40');
    expect(reading.salts).toEqual([]);
    expect(ions(reading)).toEqual({
      magnesium: 18, calcium: 12, bicarbonate: 35, sodium: 14, chloride: 20, sulfate: 40,
    });
  });

  it('leaves what is not written blank', () => {
    const reading = readRecipeText('Ca 40 mg/L\nMg 8 mg/L');
    expect(ions(reading)).toEqual({ calcium: 40, magnesium: 8 });
    expect(reading.volumeLiters).toBeNull();
    expect(reading.gh).toBeNull();
  });

  it('keeps GH and KH apart from the ions', () => {
    const reading = readRecipeText('My brew water\nGH 80\nKH 40\nTDS 120');
    expect(reading).toMatchObject({ gh: 80, kh: 40, tds: 120, salts: [], ions: {} });
  });

  it('takes mg/L as the bare salt unless a crystal is named', () => {
    expect(readRecipeText('MgSO4 60 mg/L').salts[0]).toMatchObject({ saltId: 'mgso4', amount: 60, unit: 'ppm' });
    expect(readRecipeText('Epsom salt 60 mg/L').salts[0]).toMatchObject({ unit: 'mg/L', formIdx: 1 });
  });

  it('does not see recipes in ordinary text', () => {
    for (const text of ['Meet me at 5 on 12 May', 'Invoice 2041, total 38.50', '', 'https://example.com/?id=42']) {
      expect(hasRecipe(readRecipeText(text)), text).toBe(false);
    }
  });
});

describe('reading recipes from a picture', () => {
  /** Lines as the reader gave them for a handwritten note, mistakes included. */
  const note: ReadLine[] = [
    ['Morning water', 0.96], ['EpSom sal+ 0.129', 0.84], ['CaC12 0.059', 0.88], ['baking soda 0.069', 0.93], ['in 1 L distilled', 0.95],
  ].map(([text, score], row) => {
    const top = 100 + row * 70;
    return {
      text: text as string,
      score: score as number,
      quad: [{ x: 60, y: top }, { x: 60 + String(text).length * 20, y: top }, { x: 60 + String(text).length * 20, y: top + 44 }, { x: 60, y: top + 44 }],
    };
  });

  it('sees through letters that look alike, and says which amounts to check', () => {
    const reading = readRecipePicture(note);
    expect(salts(reading)).toEqual({ mgso4: '0.12 g', cacl2: '0.05 g', nahco3: '0.06 g' });
    expect(reading.salts.every(salt => salt.unsure)).toBe(true);
    expect(reading.volumeLiters).toBe(1);
  });

  const at = (text: string, x: number, y: number): ReadLine => ({
    text,
    score: 0.95,
    quad: [{ x, y }, { x: x + text.length * 18, y }, { x: x + text.length * 18, y: y + 36 }, { x, y: y + 36 }],
  });

  it('does not take a misread charge for an amount', () => {
    for (const symbol of ['Mg²4', 'Mg24']) {
      const card = [at(symbol, 100, 100), at('Magnesium', 100, 145), at('HCO1', 100, 260), at('Bicarbonate', 100, 305)];
      expect(ions(readRecipePicture([...card, at('8.0', 700, 122), at('12.3', 700, 282)])), symbol)
        .toEqual({ magnesium: 8, bicarbonate: 12.3 });
      // With the number itself unread, the ion stays blank.
      expect(ions(readRecipePicture(card)), symbol).toEqual({});
    }
    // On its own, "Mg24" is how "Mg 24" comes back from a handwritten note.
    expect(ions(readRecipePicture([at('Mg24', 100, 100), at('Ca12', 100, 160)]))).toEqual({ magnesium: 24, calcium: 12 });
  });

  it('survives an unreadable picture', () => {
    expect(hasRecipe(readRecipePicture([]))).toBe(false);
    expect(hasRecipe(readRecipePicture([{ ...note[0], text: '~ |' }]))).toBe(false);
  });
});
