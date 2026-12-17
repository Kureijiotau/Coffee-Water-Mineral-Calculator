import { SALTS, type IonId } from './waterData';
import type { ReadLine } from './textReaderCore';

/**
 * Makes sense of a water recipe written any way people write one: another
 * calculator's card, a lab report, a forum post or a scribble. It only reports
 * what is written. Anything it cannot find stays empty, salts are never guessed
 * from ions, and whatever it had to assume is marked so a person can check it.
 */

/** Weights and strengths are of the crystals as weighed; `ppm` is mg/L of the anhydrous salt, as the app counts it. */
export type SaltUnit = 'g' | 'mg' | 'g/L' | 'mg/L' | 'ppm';

export interface ReadSalt {
  saltId: string;
  amount: number;
  /** Null when the amount was readable but its unit was not. */
  unit: SaltUnit | null;
  /** Null when the recipe never says which crystal form it means. */
  formIdx: number | null;
  /** Letters or digits the reader was not sure of. */
  unsure: boolean;
}

export interface ReadIon { value: number; unsure: boolean }

export interface RecipeReading {
  name: string | null;
  volumeLiters: number | null;
  salts: ReadSalt[];
  /** mg/L of the ion itself. */
  ions: Partial<Record<IonId, ReadIon>>;
  /** ppm as CaCO3. */
  gh: number | null;
  kh: number | null;
  tds: number | null;
  /** Ingredients the app has no salt for, as written. */
  unsupported: string[];
  /** The page talks about a stock bottle, so weights may not be for the cup. */
  mentionsConcentrate: boolean;
}

const LITERS_PER_GALLON = 3.785411784;
const PPM_PER_DEGREE = 17.848;
const PPM_PER_GRAIN = 17.118;
const UNSURE_BELOW = 0.8;

/** mg/L of the ion in 1 mg/L "as CaCO3". */
const ION_PER_CACO3: Partial<Record<IonId, number>> = {
  calcium: 40.078 / 100.087,
  magnesium: 24.305 / 100.087,
  bicarbonate: (2 * 61.017) / 100.087,
};

/** g/mol and charge, for readings in mmol/L or meq/L. */
const ION_MOLAR: Partial<Record<IonId, [mass: number, charge: number]>> = {
  calcium: [40.078, 2],
  magnesium: [24.305, 2],
  sodium: [22.99, 1],
  potassium: [39.098, 1],
  chloride: [35.45, 1],
  sulfate: [96.06, 2],
  bicarbonate: [61.017, 1],
  carbonate: [60.009, 2],
};

// ---------------------------------------------------------------------------
// Words

type Label =
  | { kind: 'salt'; id: string }
  | { kind: 'ion'; id: IonId; asCaco3?: boolean }
  | { kind: 'gh' | 'kh' | 'tds' }
  | { kind: 'unsupported'; name: string }
  /** Something else that owns the number beside it, such as pH or silica. */
  | { kind: 'other' };

const salt = (id: string): Label => ({ kind: 'salt', id });
const ion = (id: IonId): Label => ({ kind: 'ion', id });
const unsupported = (name: string): Label => ({ kind: 'unsupported', name });

// Read in order: the first pattern to claim some letters keeps them. Formulas
// allow the swaps a reader makes: O and 0, S and 5, l, I and 1.
const LABELS: readonly (readonly [RegExp, Label])[] = [
  [/magnesium sul(?:f|ph)ate|epsom(?: salts?)?|\bm[gqs9] ?[s5][o0] ?4/gi, salt('mgso4')],
  [/magnesium chloride|(?:magnesium|mag) flakes|\bm[gq9] ?c[l1i|] ?[2z]/gi, salt('mgcl2')],
  [/magnesium citrate|\bmg3\(c6\S*|\bm[gq9] ?cit(?:rate)?\b/gi, salt('mgcit')],
  [/magnesium (?:bis)?glycinate/gi, salt('mggly')],
  [/magnesium malate|\bmgc4\S*/gi, salt('mgmalate')],
  [/calcium chloride|\bca ?c[l1i|] ?[2z]/gi, salt('cacl2')],
  [/calcium sul(?:f|ph)ate|gypsum|\bca ?[s5][o0] ?4/gi, salt('caso4')],
  [/calcium lactate|\bca\(c3\S*/gi, salt('calact')],
  [/calcium citrate|\bca3\(c6\S*|\bca ?cit(?:rate)?\b/gi, salt('cacit')],
  [/sodium (?:bicarb(?:onate)?\b|hydrogen carbonate)|bicarb(?:onate)? (?:of )?soda|baking soda|\bna ?hc[o0] ?[3s]?/gi, salt('nahco3')],
  [/potassium (?:bicarb(?:onate)?\b|hydrogen carbonate)|\bk ?hc[o0] ?[3s]?/gi, salt('khco3')],
  [/potassium chloride|\bk ?c[l1i|](?![a-z0-9])/gi, salt('kcl')],
  [/sodium chloride|(?:table|pickling|kosher|non-iodi[sz]ed) salt|\bna ?c[l1i|](?![a-z0-9])/gi, salt('nacl')],
  [/calcium bicarbonate|\bca\(hc[o0]3\) ?2/gi, unsupported('Calcium bicarbonate')],
  [/magnesium bicarbonate|\bmg\(hc[o0]3\) ?2/gi, unsupported('Magnesium bicarbonate')],
  [/calcium carbonate|\bchalk\b|\bcac[o0] ?3/gi, unsupported('Calcium carbonate')],
  [/magnesium carbonate|\bmgc[o0] ?3/gi, unsupported('Magnesium carbonate')],
  [/magnesium hydroxide|milk of magnesia|\bmg\([o0]h\) ?2/gi, unsupported('Magnesium hydroxide')],
  [/(?:sodium|soda) carbonate|washing soda|soda ash|\bna2c[o0] ?3/gi, unsupported('Sodium carbonate')],
  [/potassium carbonate|\bk2c[o0] ?3/gi, unsupported('Potassium carbonate')],
  [/(?:mono|di|tri)?(?:potassium|sodium) (?:(?:mono|di|tri|hydrogen|dihydrogen)\S* ?)?phosphate|\bk[h2]{1,3}p[o0] ?4/gi, unsupported('Phosphate salt')],
  [/potassium (?:sul(?:f|ph)ate|citrate)|sodium (?:sul(?:f|ph)ate|citrate)|\bk2s[o0] ?4|\bna2s[o0] ?4/gi, unsupported('Sulfate or citrate salt')],
  [/sodium silicate|potassium silicate/gi, unsupported('Silicate salt')],
  [/total dissolved solids|\btds\b/gi, { kind: 'tds' }],
  [/(?:total |general |permanent )?hardness(?=[^a-z]*(?:calcium|ca\b))|calcium hardness/gi, { kind: 'ion', id: 'calcium', asCaco3: true }],
  [/magnesium hardness/gi, { kind: 'ion', id: 'magnesium', asCaco3: true }],
  [/(?:carbonate|temporary) hardness|(?:total )?alkalinity|\b[kK]H\b|\bbuffer\b/g, { kind: 'kh' }],
  [/(?:carbonate|temporary) hardness|(?:total )?alkalinity|\bbuffer\b/gi, { kind: 'kh' }],
  [/(?:total |general )?hardness|\bGH\b/g, { kind: 'gh' }],
  [/(?:total |general )?hardness/gi, { kind: 'gh' }],
  [/\bsilica\b|\bsi[o0]2\b|\bp[hH]\b|\bPH\b|chlorine|chloramines?|turbidity|\biron\b|copper|\blead\b|manganese|selenium|barium|arsenic|\bzinc\b|nitrates?|nitrites?|fluoride|lithium|strontium|alumini?um|langelier|\blsi\b|conductivity|temperature|\btemp\b|\bratio\b|\bgrind\b|\bosmolality\b/g, { kind: 'other' }],
  [/\bsilica\b|chlorine|chloramines?|turbidity|manganese|selenium|arsenic|nitrates?|nitrites?|fluoride|langelier|conductivity|temperature/gi, { kind: 'other' }],
  [/bicarb(?:onates?)?\b|hydrogen carbonate/gi, ion('bicarbonate')],
  [/magnesium/gi, ion('magnesium')],
  [/calcium/gi, ion('calcium')],
  [/sodium/gi, ion('sodium')],
  [/potassium/gi, ion('potassium')],
  [/chlorides?/gi, ion('chloride')],
  [/sul(?:f|ph)ates?/gi, ion('sulfate')],
  [/\bcitrates?/gi, ion('citrates')],
  [/\bcarbonates?/gi, ion('carbonate')],
  [/\bH[Cc][Oo0](?:1(?![\d.,])| ?[3sS])?[-+*"'~}]?(?![a-z])/g, ion('bicarbonate')],
  [/\bC[Oo0]3(?:\^?2)?[-"'~}]{0,2}(?![A-Za-z])/g, ion('carbonate')],
  [/\b[Ss][Oo0]4(?:\^?2(?![\d.]))?[-"'~}]{0,2}(?![A-Za-z])/g, ion('sulfate')],
  [/\bM[gG](?:\^?2(?![\d.]))?[+*'"~]{0,2}(?![A-Za-z])/g, ion('magnesium')],
  [/\bC[aA](?:\^?2(?![\d.]))?[+*'"~]{0,2}(?![A-Za-z])/g, ion('calcium')],
  [/\bNa[+*'"]?(?![A-Za-z])|\bNA(?= ?[:=]? ?\d)/g, ion('sodium')],
  [/\bK[+*'"]?(?![A-Za-z])/g, ion('potassium')],
  [/\b(?:C[lLI1]|cl)[-"'~]?(?![A-Za-z])/g, ion('chloride')],
];

/** Crystal forms by the words people use, as indexes into each salt's forms. */
const FORM_WORDS: readonly (readonly [RegExp, string])[] = [
  [/epsom/i, 'mgso4:Heptahydrate'],
  [/gypsum/i, 'caso4:Dihydrate'],
  [/flakes/i, 'mgcl2:Hexahydrate'],
  [/hepta ?hydrate|7 ?h2[o0]/i, 'Heptahydrate'],
  [/hexa ?hydrate|6 ?h2[o0]/i, 'Hexahydrate'],
  [/penta ?hydrate|5 ?h2[o0]/i, 'Pentahydrate'],
  [/tetra ?hydrate|4 ?h2[o0]/i, 'Tetrahydrate'],
  [/nona ?hydrate|9 ?h2[o0]/i, 'Nonahydrate'],
  [/\bdi ?hydrate|2 ?h2[o0]/i, 'Dihydrate'],
  [/anhydrous|anhyd\b|pellets/i, 'Anhydrous'],
];

// ---------------------------------------------------------------------------
// Tokens: the labels and amounts inside each line, with where they sit

type Unit =
  | SaltUnit
  | 'kg' | 'ug/L' | 'mmol/L' | 'meq/L' | 'degree' | 'grain'
  | 'liters' | 'other';

interface Span { start: number; end: number }
interface LabelToken extends Span { type: 'label'; label: Label; line: Line; order: number }
interface ValueToken extends Span {
  type: 'value';
  value: number;
  unit: Unit | null;
  written: string;
  asCaco3: boolean;
  /** "<0.5": the lab could not measure it. */
  below: boolean;
  /** The unit came from a heading or a neighbor, not from beside the number. */
  borrowedUnit: boolean;
  line: Line;
  claimed: boolean;
}
type Token = LabelToken | ValueToken;

interface Line {
  text: string;
  score: number;
  x0: number;
  x1: number;
  y: number;
  height: number;
  tokens: Token[];
  /** A unit written on its own, such as a column heading. */
  loneUnit: Unit | null;
}

const SAME_CHARACTER: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '₊': '+', '⁻': '-', '₋': '-', '−': '-', '–': '-', '—': '-', '‑': '-', '⁃': '-',
  '，': ',', '：': ':', '（': '(', '）': ')', '。': '.', '．': '.', ' ': ' ', ' ': ' ', ' ': ' ',
  'µ': 'u', 'μ': 'u', '×': 'x', '∕': '/', '⁄': '/', '’': "'", '‘': "'", '“': '"', '”': '"', '•': '·', '⋅': '·', '∙': '·',
};

/** One plain character for each written one, so positions still line up. */
function plain(text: string): string {
  // Beside a raised 2, a "4" is the plus of a charge.
  return fixZeros(Array.from(text.replace(/²4(?![\d.])/g, '²+'), character => SAME_CHARACTER[character] ?? (character.length === 1 ? character : ' ')).join(''));
}

/** "2oL" and "6o" hold a zero; the one in "H2O" is an O. */
function fixZeros(text: string): string {
  return text.replace(/(?<=(?<![Hh])\d)[oO](?![a-z])/g, '0');
}

const UNITS: readonly (readonly [RegExp, Unit, number])[] = [
  [/^u ?g ?\/ ?m[lL]\b/, 'mg/L', 1],
  [/^mg ?\/ ?m[lL]\b|^mg per m[lL]\b/, 'g/L', 1],
  [/^(?:ppb|u ?g ?(?:\/|per) ?(?:l|L|lit(?:er|re)))\b/i, 'ug/L', 1],
  [/^(?:ppm|m[gq] ?(?:[/|I\\]|per) ?(?:lit(?:er|re)s?|kg|[lLI1|])|m[gq]lL|m[gq] ?·? ?[lL]-1|mgL)(?![a-z0-9])/i, 'mg/L', 1],
  [/^(?:mg|milligrams?) ?(?:\/|per) ?(?:us )?gal(?:lon)?s?\b/i, 'mg/L', 1 / LITERS_PER_GALLON],
  [/^(?:g|grams?) ?(?:\/|per) ?(?:us )?gal(?:lon)?s?\b/i, 'g/L', 1 / LITERS_PER_GALLON],
  [/^(?:g|grams?) ?(?:\/|per) ?(?:lit(?:er|re)s?|[lLI1|])(?![a-z0-9])/i, 'g/L', 1],
  [/^(?:mmol(?: ?\/ ?[lL])?|mM)\b/, 'mmol/L', 1],
  [/^meq(?: ?\/ ?l)?\b/i, 'meq/L', 1],
  [/^(?:° ?d?[kg]?h?\b|o?d[kg]?h\b|degrees? (?:of )?(?:german )?hardness)(?! ?[cf]\b)/i, 'degree', 1],
  [/^(?:gpg|grains?(?: per gallon)?)\b/i, 'grain', 1],
  [/^(?:mg|milligrams?)\b/i, 'mg', 1],
  [/^kg\b/i, 'kg', 1],
  [/^(?:g|gr|gm|grams?)(?![a-z0-9:/])/i, 'g', 1],
  [/^(?:ml|millilit(?:er|re)s?|cc)\b/i, 'liters', 0.001],
  [/^(?:us )?gal(?:lon)?s?\b/i, 'liters', LITERS_PER_GALLON],
  [/^(?:l|lit(?:er|re)s?)\b/i, 'liters', 1],
  // A charge ("2+"), a range or a fraction.
  [/^(?:[+*]|-(?!\d)|%|° ?[cf]\b|[cf]\b|:|x\b|tsp|tbsp|teaspoons?|tablespoons?|pinch|drops?\b|scoops?|min|sec|s\b|hours?|hrs?\b|days?|cups?\b|fl\b|oz\b|bars?\b|clicks?\b|-\d|\/\d)/i, 'other', 1],
];

// A handwritten "g" often comes back as one of these, stuck to the digits.
const LOOKS_LIKE_GRAMS = /^(?:[qsy]| 9)(?![a-z0-9.,])/;

const NUMBER = /(?<![\w.,])[<~≈=]{0,2} ?((?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|[0Oo] ?[.,] ?\d+|[lI][.,]\d+|\d+[.,]\d+|[.,]\d+|\d+))/g;

function numberFrom(written: string): number {
  let text = written.replace(/ /g, '').replace(/^[Oo]/, '0').replace(/^[lI]/, '1');
  if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
  return Number(text.replace(',', '.'));
}

function unitAt(text: string): { unit: Unit; factor: number; length: number } | null {
  const gap = /^[ ~]*/.exec(text)![0].length;
  const rest = text.slice(gap);
  for (const [pattern, unit, factor] of UNITS) {
    const match = pattern.exec(rest);
    if (match) return { unit, factor, length: gap + match[0].length };
  }
  return null;
}

const AS_CACO3 = /\(?(?:as|eq\.?|equiv\.?(?:alent)?)? ?\(?cac[o0] ?3\)?/i;

// Lab sheets name elements by isotope: "43 Ca", "24Mg". Trace metals give them away.
const ISOTOPE_SHEET = /\b(?:9 ?Be|27 ?Al|51 ?V|5[2-7] ?(?:Cr|Mn|Fe)|6[0-8] ?(?:Ni|Cu|Zn))\b/;
const ISOTOPE = /\b\d{1,3} ?(?=[A-Z][a-z]?\b)/g;

// A count of something ("4 droppers") is no amount, but "40 and Mg 10" is.
const COUNTED = /^ [a-z]{3,}/i;
const JOINING = /^ (?:and|each|total|with|plus|for|then|per|from|target|approx|eq|equiv)/i;
const WATER = /^ ?(?:of )?(?:[a-z/]+ ){0,2}water\b/i;

function tokensIn(line: Line, isotopes: boolean): void {
  const text = isotopes ? plain(line.text).replace(ISOTOPE, part => ' '.repeat(part.length)) : plain(line.text);
  // "GH:KH 2.1:1" and "2.4 ppm per drop" are not readings.
  if (/\bGH ?[:/] ?KH\b/i.test(text) || /(?:\/|per) ?drop/i.test(text)) return;
  const taken = new Uint8Array(text.length);
  const take = (start: number, end: number) => taken.fill(1, start, end);
  const free = (start: number, end: number) => !taken.subarray(start, end).some(Boolean);

  // Step numbers: "1.", "2)" or the "1. 1." some cards print.
  const steps = /^\s*(?:\d{1,2} ?[.)\]] *)+(?=[a-z(])/i.exec(text);
  if (steps) take(0, steps[0].length);

  const tokens: Token[] = [];
  // "80 ppm as CaCO3" names a scale, not an ingredient.
  let caco3At = -1;
  const scale = /(?:\bas |ppm |mg ?\/ ?l |\()cac[o0] ?3\)?/gi;
  for (const match of text.matchAll(scale)) {
    const from = match.index + match[0].toLowerCase().indexOf('cac');
    caco3At = from;
    take(from, match.index + match[0].length);
  }
  for (const [pattern, label] of LABELS) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (!match[0] || !free(start, end)) continue;
      // "20 mg" is a weight; "Mg 20" is magnesium.
      if (/^mg$/i.test(match[0]) && /\d ?$/.test(text.slice(0, start)) && match[0] !== 'Mg') continue;
      take(start, end);
      tokens.push({ type: 'label', label, start, end, line, order: 0 });
    }
  }
  // A crystal's water ("·7H2O") holds digits that are not amounts.
  for (const match of text.matchAll(/[·.*x(]? ?\d ?h2[o0]\)?|\bh2[o0]\b/gi)) {
    if (free(match.index, match.index + match[0].length)) take(match.index, match.index + match[0].length);
  }
  // Labels are blanked out first, so "Cl20" still gives up its 20.
  const unlabeled = Array.from(text, (character, index) => (taken[index] ? ' ' : character)).join('');
  for (const match of unlabeled.matchAll(NUMBER)) {
    const digitsAt = match.index + match[0].length - match[1].length;
    const end = digitsAt + match[1].length;
    if (!free(digitsAt, end)) continue;
    const value = numberFrom(match[1]);
    if (!Number.isFinite(value)) continue;
    const after = text.slice(end);
    let unit: Unit | null = null;
    let factor = 1;
    let length = 0;
    const found = unitAt(after);
    if (found && free(end, end + found.length)) ({ unit, factor, length } = found);
    else if (LOOKS_LIKE_GRAMS.test(after) && /[.,]/.test(match[1])) { unit = 'g'; length = after[0] === ' ' ? 2 : 1; }
    else if (/^[a-z]/i.test(after) || (COUNTED.test(after) && !JOINING.test(after) && free(end + 1, end + 3) && !AS_CACO3.test(after.slice(0, 12)))) unit = 'other';
    // "59 g water" measures the batch, not a salt.
    if ((unit === 'g' || unit === 'kg') && WATER.test(after.slice(length))) {
      factor *= unit === 'g' ? 0.001 : 1;
      unit = 'liters';
    }
    take(digitsAt, end + length);
    const tail = text.slice(end + length);
    tokens.push({
      type: 'value',
      value: value * factor,
      unit,
      written: match[1],
      asCaco3: caco3At >= end || AS_CACO3.test(tail.slice(0, 14)),
      below: match[0].includes('<'),
      borrowedUnit: false,
      start: digitsAt,
      end: end + length,
      line,
      claimed: false,
    });
  }
  if (!tokens.some(token => token.type === 'value')) {
    const lone = /(?:^|[( ])(ppm|ppb|[mu]?g ?\/ ?(?:l|gal|ml)\b|m?mol\/l|grams?|mg|g)(?=$|[) ,])/i.exec(text);
    const unit = lone ? unitAt(lone[1]) : null;
    if (unit && unit.factor === 1) line.loneUnit = unit.unit;
  }
  line.tokens = tokens.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------
// Layout

function middle(angles: number[]): number {
  return angles.length ? [...angles].sort((a, b) => a - b)[Math.floor(angles.length / 2)] : 0;
}

/** Lines from a picture, turned level so that rows and columns line up. */
export function linesFromPicture(read: readonly ReadLine[]): Line[] {
  const tilt = middle(read
    .filter(({ quad }) => Math.hypot(quad[1].x - quad[0].x, quad[1].y - quad[0].y) > 3 * Math.hypot(quad[3].x - quad[0].x, quad[3].y - quad[0].y))
    .map(({ quad }) => Math.atan2(quad[1].y - quad[0].y, quad[1].x - quad[0].x)));
  const cos = Math.cos(-tilt);
  const sin = Math.sin(-tilt);
  return read.map(({ text, score, quad }) => {
    const [tl, tr, br, bl] = quad;
    const left = { x: (tl.x + bl.x) / 2, y: (tl.y + bl.y) / 2 };
    const right = { x: (tr.x + br.x) / 2, y: (tr.y + br.y) / 2 };
    return {
      text,
      score,
      x0: left.x * cos - left.y * sin,
      x1: right.x * cos - right.y * sin,
      y: ((left.x + right.x) * sin + (left.y + right.y) * cos) / 2,
      height: Math.max(1, Math.hypot(bl.x - tl.x, bl.y - tl.y)),
      tokens: [],
      loneUnit: null,
    };
  });
}

/** Typed or pasted text, laid out on a grid: one row per line. */
export function linesFromText(text: string): Line[] {
  const lines: Line[] = [];
  text.split(/\r?\n/).forEach((row, index) => {
    const cells = row.split(/\t|\|/);
    let column = 0;
    cells.forEach((cell, cellIndex) => {
      const lead = cell.length - cell.trimStart().length;
      const x0 = (cells.length > 1 ? cellIndex * 24 : 0) + lead * 0.5;
      column += cell.length;
      if (cell.trim()) {
        lines.push({
          text: cell.trim(), score: 1, x0, x1: x0 + cell.trim().length * 0.5, y: index * 1.4, height: 1, tokens: [], loneUnit: null,
        });
      }
    });
  });
  return lines;
}

function sameRow(a: Line, b: Line): boolean {
  const overlap = Math.min(a.y + a.height / 2, b.y + b.height / 2) - Math.max(a.y - a.height / 2, b.y - b.height / 2);
  return overlap >= Math.min(a.height, b.height) * 0.35;
}

function tokenX(token: Token): number {
  const { line } = token;
  return line.x0 + ((token.start + token.end) / 2 / Math.max(1, line.text.length)) * (line.x1 - line.x0);
}

function sameThing(a: Label, b: Label): boolean {
  return a.kind === b.kind && (!('id' in a) || !('id' in b) || a.id === b.id)
    && (!('name' in a) || !('name' in b) || a.name === b.name);
}

function fits(label: Label, value: ValueToken): boolean {
  if (value.unit === 'other' || value.unit === 'liters') return false;
  const weight = value.unit === 'g' || value.unit === 'mg' || value.unit === 'kg';
  switch (label.kind) {
    case 'salt':
    case 'unsupported':
      return value.unit !== 'degree' && value.unit !== 'grain' && value.unit !== 'meq/L' && value.unit !== 'ug/L' && !value.asCaco3;
    case 'ion':
      return !weight && value.unit !== 'degree' && value.unit !== 'grain' && value.unit !== 'g/L';
    case 'gh':
    case 'kh':
      return !weight && value.unit !== 'g/L';
    default:
      return !weight;
  }
}

interface Claim { label: LabelToken; values: ValueToken[]; stage: number }

/**
 * Gives every amount to the label it belongs to: beside it in the same line,
 * then across the row, then under it, then over it.
 */
function claimAmounts(lines: Line[]): Claim[] {
  const claims = new Map<LabelToken, Claim>();
  const labels = lines.flatMap(line => line.tokens.filter((token): token is LabelToken => token.type === 'label'));
  const give = (label: LabelToken, value: ValueToken, stage: number) => {
    value.claimed = true;
    const claim = claims.get(label);
    if (claim) claim.values.push(value);
    else claims.set(label, { label, values: [value], stage });
  };

  // A table may say which column holds the reading.
  const amountHeads = lines.filter(line => !line.tokens.length || line.loneUnit)
    .filter(line => /^(?:observed value|results?|values?|conc(?:entration)?\.?|amount|measured|readings?|final)(?: ?\(.*\))?$/i.test(plain(line.text).trim()));
  const inAmountColumn = (value: ValueToken) => amountHeads.some(head => head.y < value.line.y
    && Math.abs((head.x0 + head.x1) / 2 - tokenX(value)) < Math.max((head.x1 - head.x0) * 0.75, head.height * 2));

  /** Hands out the amounts inside one line. */
  const share = (run: Token[]) => {
    const useful = run.filter(token => token.type === 'label'
      || (!token.claimed && token.unit !== 'other' && token.unit !== 'liters'));
    const firstLabel = useful.findIndex(token => token.type === 'label');
    if (firstLabel < 0 || !useful.some(token => token.type === 'value')) return;
    // "20 Mg, 40 Ca" or "Mg 20, Ca 40": the ends of the run say which.
    const amountFirst = useful[0].type === 'value' && useful[useful.length - 1].type === 'label';
    const ordered = amountFirst ? [...useful].reverse() : useful;
    let owner: LabelToken | null = null;
    for (const token of ordered) {
      if (token.type === 'label') {
        if (!owner || !sameThing(owner.label, token.label)) owner = token;
        continue;
      }
      if (!owner || !fits(owner.label, token)) continue;
      const has = claims.get(owner)?.values ?? [];
      // A salt may carry a weight and a strength; everything else has one amount.
      const many = owner.label.kind === 'salt' && token.unit !== null
        && !has.some(value => value.unit === null || isWeight(value.unit) === isWeight(token.unit));
      if (!has.length || many) give(owner, token, 0);
    }
  };

  for (const line of lines) share(line.tokens);

  // Across the rows: the nearest label and amount pair up first.
  const across: { label: LabelToken; value: ValueToken; gap: number }[] = [];
  for (const line of lines) {
    const own = line.tokens.filter((token): token is LabelToken => token.type === 'label');
    if (!own.length) continue;
    const label = own[own.length - 1];
    if (claims.has(label)) continue;
    const row = lines.filter(other => other !== line && other.tokens.length && sameRow(line, other)).sort((a, b) => a.x0 - b.x0);
    const right: ValueToken[] = [];
    for (const token of row.filter(other => other.x0 > line.x0).flatMap(other => other.tokens)) {
      if (token.type === 'label') {
        if (sameThing(token.label, label.label)) continue;
        break;
      }
      if (!fits(label.label, token)) continue;
      // Of two amounts in one column, the better aligned one is in this row.
      const rival = right.findIndex(other => other.line.x0 < token.line.x1 && other.line.x1 > token.line.x0);
      if (rival < 0) right.push(token);
      else if (Math.abs(token.line.y - line.y) < Math.abs(right[rival].line.y - line.y)) right[rival] = token;
    }
    const column = right.some(inAmountColumn) ? right.filter(inAmountColumn) : right;
    const chosen = column.filter((value, index) => index === 0 || (label.label.kind === 'salt' && value.unit !== null && !value.borrowedUnit
      && !column.slice(0, index).some(other => other.unit === null || isWeight(other.unit) === isWeight(value.unit))));
    for (const value of chosen) across.push({ label, value, gap: value.line.x0 - line.x1 + Math.abs(value.line.y - line.y) * 4 });
    // "20 mg/L | Mg": an amount on the left must stand close, and nothing on the right.
    const left = row.filter(other => other.x1 <= line.x0 + line.height).pop();
    const last = left?.tokens[left.tokens.length - 1];
    if (!right.length && left && last?.type === 'value' && left.tokens.length === 1 && fits(own[0].label, last)) {
      const gap = line.x0 - left.x1;
      if (gap < line.height * 4) across.push({ label: own[0], value: last, gap: gap + line.height * 4 });
    }
  }
  across.sort((a, b) => a.gap - b.gap);
  for (const { label, value } of across) {
    if (!value.claimed && (label.label.kind === 'salt' || !claims.has(label))) give(label, value, 1);
  }

  // Our own cards, and others like them, print "2.7 ppm total" under the weight.
  for (const line of [...lines].sort((a, b) => a.y - b.y)) {
    const value = line.tokens[0];
    if (value?.type !== 'value' || value.unit !== 'mg/L' || value.claimed || !/ppm total/i.test(plain(line.text))) continue;
    const owner = labels
      .filter(label => label.label.kind === 'salt' && label.line.y < line.y && line.y - label.line.y < label.line.height * 3.2)
      .sort((a, b) => b.line.y - a.line.y)[0];
    if (owner) give(owner, value, 1);
  }

  const columns = (above: boolean) => {
    const pairs: { label: LabelToken; value: ValueToken; distance: number }[] = [];
    for (const label of labels) {
      if (claims.has(label) || (claims.size && [...claims.values()].some(claim => sameThing(claim.label.label, label.label)))) continue;
      const x = tokenX(label);
      for (const line of lines) {
        const gap = (above ? label.line.y - line.y : line.y - label.line.y) / Math.max(label.line.height, line.height);
        if (gap < 0.6 || gap > (above ? 2.2 : 3.5)) continue;
        for (const value of line.tokens) {
          if (value.type !== 'value' || value.claimed || !fits(label.label, value)) continue;
          const aside = Math.abs(tokenX(value) - x);
          const reach = Math.max(label.line.height * 2.5, (label.line.x1 - label.line.x0) / 2, (line.x1 - line.x0) / 2);
          if (aside <= reach) pairs.push({ label, value, distance: gap + aside / reach });
        }
      }
    }
    pairs.sort((a, b) => a.distance - b.distance);
    for (const { label, value } of pairs) {
      if (!value.claimed && !claims.has(label)) give(label, value, above ? 3 : 2);
    }
  };
  columns(false);
  columns(true);
  return [...claims.values()].sort((a, b) => a.stage - b.stage || a.label.line.y - b.label.line.y || a.label.start - b.label.start);
}

/**
 * A "Mg²⁺" printed over the word Magnesium may come back as "Mg24". Its digits
 * are the charge, never the amount.
 */
function dropCharges(lines: Line[]): void {
  for (const line of lines) {
    if (!/^\s*(?:mg|ca) ?2?[24]\s*$/i.test(plain(line.text))) continue;
    const symbol = line.tokens.find((token): token is LabelToken => token.type === 'label');
    const named = symbol && lines.some(other => other !== line
      && Math.abs(other.y - line.y) < line.height * 3 && Math.abs(other.x0 - line.x0) < line.height * 3
      && other.tokens.some(token => token.type === 'label' && sameThing(token.label, symbol.label)));
    if (named) line.tokens = [symbol];
  }
}

function isWeight(unit: Unit | null): boolean {
  return unit === 'g' || unit === 'mg' || unit === 'kg';
}

/** A bare number takes the unit written beside it, or at the head of its column. */
function findMissingUnits(lines: Line[]): void {
  const lone = lines.filter(line => line.loneUnit);
  const page = lines.map(line => /units? ?(?:are|in|:|=) ?(\S+(?: ?\/ ?\S+)?)/i.exec(plain(line.text))?.[1]).find(Boolean);
  const pageUnit = page ? unitAt(page)?.unit ?? null : null;
  for (const line of lines) {
    for (const token of line.tokens) {
      if (token.type !== 'value' || token.unit) continue;
      const x = tokenX(token);
      const beside = lone
        .filter(other => sameRow(line, other) && other.x0 >= x && other.x0 - x < line.height * 8)
        .sort((a, b) => a.x0 - b.x0)[0];
      const between = beside && lines.some(other => other !== line && sameRow(line, other)
        && other.x0 > x && other.x0 < beside.x0 && other.tokens.length);
      const nearby = beside && !between ? beside : lone
        .filter(other => Math.abs((other.x0 + other.x1) / 2 - x) < Math.max(other.height * 3, (other.x1 - other.x0) / 2)
          && other.y < line.y)
        .sort((a, b) => b.y - a.y)[0];
      token.unit = nearby?.loneUnit ?? pageUnit;
      token.borrowedUnit = token.unit !== null;
    }
  }
}

// ---------------------------------------------------------------------------
// The reading

function writtenForm(claimLines: Line[], saltId: string): number | null {
  const forms = SALTS.find(item => item.id === saltId)?.hydrationForms ?? [];
  if (forms.length === 1) return 0;
  for (const line of claimLines) {
    const text = plain(line.text);
    for (const [pattern, name] of FORM_WORDS) {
      if (!pattern.test(text)) continue;
      const [owner, form] = name.includes(':') ? name.split(':') : [saltId, name];
      if (owner !== saltId) continue;
      const index = forms.findIndex(item => item.label.startsWith(form));
      if (index >= 0) return index;
    }
  }
  return null;
}

/**
 * A handwritten "0.12 g" can come back as "0.129". One such number proves
 * nothing, but when every amount without a unit ends in 9 and some company
 * backs it up, the nines are grams. They stay marked as unsure.
 */
function readNinesAsGrams(salts: { values: ValueToken[]; unsure: boolean }[]): void {
  const bare = salts.filter(({ values }) => values[0].unit === null);
  const weighed = salts.some(({ values }) => values[0].unit === 'g');
  if (!bare.length || (bare.length < 2 && !weighed)) return;
  if (!bare.every(({ values }) => /[.,]\d+9$/.test(values[0].written))) return;
  for (const item of bare) {
    const value = item.values[0];
    value.value = numberFrom(value.written.slice(0, -1));
    value.unit = 'g';
    item.unsure = true;
  }
}

function ionReading(id: IonId, value: ValueToken): number | null {
  const molar = ION_MOLAR[id];
  if (value.asCaco3) return ION_PER_CACO3[id] ? value.value * ION_PER_CACO3[id]! : null;
  if (value.unit === 'ug/L') return value.value / 1000;
  if (value.unit === 'mmol/L') return molar ? value.value * molar[0] : null;
  if (value.unit === 'meq/L') return molar ? (value.value * molar[0]) / molar[1] : null;
  return value.value;
}

function hardnessReading(value: ValueToken): number {
  if (value.unit === 'degree') return value.value * PPM_PER_DEGREE;
  if (value.unit === 'grain') return value.value * PPM_PER_GRAIN;
  // Equivalents: 1 meq/L is 50.04 mg/L as CaCO3.
  if (value.unit === 'meq/L') return value.value * 50.0435;
  if (value.unit === 'mmol/L') return value.value * 100.087;
  return value.value;
}

const VOLUME_HINT = /batch|makes?|yields?|total|volume|water|distilled|\bro\b|\bdi\b|\bper\b|\bin\b|\bto\b|\bfor\b|size/i;
const NOT_THE_BATCH = /reserve|concentrate|stock|bottle|shot|dose|\bcup\b|drop|vessel|dropper|serving/i;

function batchVolume(lines: Line[]): number | null {
  let best: { liters: number; rank: number } | null = null;
  const offer = (liters: number, rank: number) => {
    if (liters > 0 && (!best || rank > best.rank)) best = { liters, rank };
  };
  for (const line of lines) {
    const text = plain(line.text);
    const penalty = NOT_THE_BATCH.test(text) ? -6 : 0;
    for (const token of line.tokens) {
      if (token.type !== 'value' || token.unit !== 'liters') continue;
      offer(token.value, (/batch|total|makes|yields?|final/i.test(text) ? 5 : VOLUME_HINT.test(text) ? 3 : 1) + penalty);
    }
    if (/(?<!\b[mu]?g )\bper (?:1 )?(?:lit(?:er|re)|l)\b/i.test(text)) offer(1, 2 + penalty);
    if (/(?<!\b[mu]?g )\bper (?:1 )?(?:us )?gal(?:lon)?\b/i.test(text)) offer(LITERS_PER_GALLON, 2 + penalty);
  }
  const found = best as { liters: number; rank: number } | null;
  return found && found.rank > 0 ? found.liters : null;
}

const NOT_A_NAME = /^(?:watermancer|coffee water recipe|recipe|water recipe|ingredients?|salts?|minerals?|final mix|mineral analysis|estimated|salt|amount|page|report|test page|target|per|add|step|dissolve|mix|ppm|mg|tds|gh|kh|in|for|to|makes?|yields?|batch|serves)\b/i;

function recipeName(lines: Line[], fromPicture: boolean): string | null {
  for (const line of lines) {
    const named = /^\s*(?:recipe(?: name)?|name|profile|title)\s*[:=-]\s*(\S.{1,80})$/i.exec(line.text);
    if (named) return named[1].trim();
  }
  const ordered = [...lines].sort((a, b) => a.y - b.y || a.x0 - b.x0);
  if (!ordered.length) return null;
  const usable = (line: Line) => /[a-z]{2}/i.test(line.text) && line.text.length <= 80
    && !NOT_A_NAME.test(line.text.trim()) && !/watermancer|=/i.test(line.text)
    && /[a-z]{2}/i.test(line.tokens.reduceRight((text, { start, end }) => text.slice(0, start) + text.slice(end), line.text));
  // Notes are titled by their first line, minus any batch size on it.
  const firstLine = () => {
    const [first] = ordered;
    if (!usable(first) || first.tokens.some(token => token.type === 'label')) return null;
    const words = first.tokens.reduceRight((text, { start, end }) => text.slice(0, start) + text.slice(end), first.text)
      .replace(/\(\s*\)/g, '').replace(/[\s:,-]+$/, '').trim();
    return words.length > 2 ? fixZeros(words) : null;
  };
  if (!fromPicture) return firstLine();
  const top = ordered[0].y;
  const bottom = ordered[ordered.length - 1].y;
  const typical = middle(lines.map(line => line.height));
  const heading = ordered
    .filter(line => line.y <= top + (bottom - top) * 0.35 && usable(line) && line.score >= 0.7 && line.height > typical * 1.3)
    .sort((a, b) => b.height - a.height)[0];
  if (!heading) return lines.length <= 25 ? firstLine() : null;
  // A long title may wrap onto a second line of the same size.
  const parts = ordered.filter(line => line === heading || (usable(line)
    && Math.abs(line.height - heading.height) < heading.height * 0.25
    && (sameRow(line, heading)
      ? Math.max(line.x0, heading.x0) - Math.min(line.x1, heading.x1) < heading.height * 2
      : Math.abs(line.x0 - heading.x0) < heading.height && Math.abs(line.y - heading.y) < heading.height * 1.8)));
  return parts
    .sort((a, b) => (sameRow(a, b) ? a.x0 - b.x0 : a.y - b.y))
    .map(line => fixZeros(line.text.trim())).join(' ');
}

/** Reads a recipe out of lines of text. Returns only what is written there. */
export function readRecipeLines(lines: Line[], fromPicture = true): RecipeReading {
  const wholeText = lines.map(line => plain(line.text)).join('\n');
  const isotopes = ISOTOPE_SHEET.test(wholeText);
  lines.forEach(line => tokensIn(line, isotopes));
  dropCharges(lines);
  findMissingUnits(lines);
  const watermancerCard = /watermancer/i.test(wholeText);
  const reading: RecipeReading = {
    name: recipeName(lines, fromPicture),
    volumeLiters: batchVolume(lines),
    salts: [],
    ions: {},
    gh: null,
    kh: null,
    tds: null,
    unsupported: [],
    mentionsConcentrate: /concentrate|stock solution|dropper|per drop/i.test(wholeText) && !watermancerCard,
  };

  const saltValues = new Map<string, { values: ValueToken[]; lines: Line[]; unsure: boolean }>();
  for (const { label, values } of claimAmounts(lines)) {
    const value = values[0];
    if (value.below) continue;
    const unsure = Math.min(label.line.score, ...values.map(item => item.line.score)) < UNSURE_BELOW;
    switch (label.label.kind) {
      case 'salt': {
        const known = saltValues.get(label.label.id);
        if (!known) {
          saltValues.set(label.label.id, { values: [...values], lines: [label.line, ...values.map(item => item.line)], unsure });
        } else {
          for (const item of values) {
            if (!known.values.some(other => isWeight(other.unit) === isWeight(item.unit))) known.values.push(item);
          }
        }
        break;
      }
      case 'ion': {
        if (reading.ions[label.label.id]) break;
        const amount = ionReading(label.label.id, label.label.asCaco3 ? { ...value, asCaco3: true } : value);
        if (amount !== null) reading.ions[label.label.id] = { value: amount, unsure: unsure || amount > 1000 };
        break;
      }
      case 'gh': reading.gh ??= hardnessReading(value); break;
      case 'kh': reading.kh ??= hardnessReading(value); break;
      case 'tds': reading.tds ??= value.value; break;
      case 'unsupported':
        if (!reading.unsupported.includes(label.label.name)) reading.unsupported.push(label.label.name);
        break;
      default:
    }
  }

  readNinesAsGrams([...saltValues.values()]);
  const everySaltLabel = lines.flatMap(line => line.tokens
    .filter((token): token is LabelToken => token.type === 'label' && token.label.kind === 'salt'));
  for (const item of SALTS) {
    const found = saltValues.get(item.id);
    if (!found) continue;
    // The crystal form may sit on its own line right under the salt's name.
    const mentions = everySaltLabel.filter(token => token.label.kind === 'salt' && token.label.id === item.id).map(token => token.line);
    const under = lines.filter(line => mentions.some(mention => line !== mention
      && line.y > mention.y && line.y - mention.y < Math.max(line.height, mention.height) * 2
      && line.x0 < mention.x1 && line.x1 > mention.x0
      && !line.tokens.some(token => token.type === 'label' && token.label.kind === 'salt' && token.label.id !== item.id)));
    const weighed = found.values.find(value => isWeight(value.unit));
    const strength = found.values.find(value => value.unit !== null && !isWeight(value.unit));
    // Our own cards print the finished "ppm total", which is the anhydrous salt.
    // It leaves out lactate, glycinate and malate, so those salts go by weight.
    const ours = watermancerCard && strength !== undefined && !item.supplementalIons;
    const value = ours ? strength : weighed ?? strength ?? found.values[0];
    let { value: amount, unit } = value;
    if (unit === 'kg') { amount *= 1000; unit = 'g'; }
    if (unit === 'mmol/L') { amount *= item.anhydrousMass; unit = 'mg/L'; }
    const formIdx = writtenForm([...mentions, ...found.lines, ...under], item.id);
    // "MgSO4 60 mg/L" with no crystal named means the bare salt.
    const bare = unit === 'mg/L' && (ours || formIdx === null);
    reading.salts.push({
      saltId: item.id,
      amount,
      unit: bare ? 'ppm' : unit === 'g' || unit === 'mg' || unit === 'g/L' || unit === 'mg/L' ? unit : null,
      formIdx,
      unsure: found.unsure,
    });
  }
  return reading;
}

export function readRecipePicture(read: readonly ReadLine[]): RecipeReading {
  return readRecipeLines(linesFromPicture(read), true);
}

export function readRecipeText(text: string): RecipeReading {
  return readRecipeLines(linesFromText(text), false);
}

/** True when there is at least one salt or ion worth showing. */
export function hasRecipe(reading: RecipeReading): boolean {
  return reading.salts.length > 0 || Object.keys(reading.ions).length > 0 || reading.kh !== null || reading.gh !== null;
}
