import type { CvaSectionId } from './coffeeGrading';

/** Each CVA part's hue, shared by the grading sliders and the saved label image. */
const SECTION_HUES: Record<CvaSectionId, number> = {
  fragrance: 278,
  aroma: 300,
  flavor: 16,
  aftertaste: 32,
  acidity: 48,
  sweetness: 334,
  mouthfeel: 212,
  overall: 172,
};

/** A part's color at a 1–9 value: pale at 1, richer towards 9. */
export function sectionColor(id: CvaSectionId, value: number): string {
  const position = Math.max(0, Math.min(1, (value - 1) / 8));
  return `hsl(${SECTION_HUES[id]} ${Math.round(22 + position * 68)}% ${Math.round(72 - position * 13)}%)`;
}

/** A slider's example words in its own hue, lighter so small text stays easy to read; duller at low scores. */
export function descriptorColor(id: CvaSectionId, value: number): string {
  const position = Math.max(0, Math.min(1, (value - 1) / 8));
  return `hsl(${SECTION_HUES[id]} ${Math.round(35 + position * 60)}% 74%)`;
}

/**
 * Each flavor family's color, after the SCA flavor wheel: floral pink, fruity red,
 * sour / fermented yellow, green / vegetative green, roasted smoky brown, and so on.
 * Every word and note under a family wears the family's color.
 */
const FLAVOR_FAMILY_HSL: Record<string, [number, number, number]> = {
  floral: [328, 85, 76],
  fruity: [352, 90, 69],
  'sour-fermented': [50, 92, 60],
  'green-vegetative': [135, 62, 58],
  other: [228, 85, 77],
  roasted: [24, 20, 64],
  'nutty-cocoa': [28, 45, 60],
  spice: [12, 72, 62],
  sweet: [32, 95, 61],
};

/** Each defect's own color: mildew olive, medicinal lavender, raw-potato khaki. */
const DEFECT_HSL: Record<string, [number, number, number]> = {
  moldy: [78, 28, 58],
  phenolic: [268, 70, 76],
  potato: [44, 42, 60],
};

/** Each brew method's color: pour-over sky, espresso crema, AeroPress teal, immersion violet, cupping sage. */
const BREW_METHOD_HSL: Record<string, [number, number, number]> = {
  'Pour-over': [200, 85, 68],
  Espresso: [30, 72, 60],
  AeroPress: [172, 62, 56],
  Immersion: [262, 75, 76],
  Cupping: [92, 50, 60],
};

export type ChipTone = { text: string; border: string; fill: string; glow: string; selectedText: string; selectedBorder: string; selectedFill: string };

function tone([h, s, l]: [number, number, number]): ChipTone {
  return {
    text: `hsl(${h} ${s}% ${Math.min(l + 10, 86)}%)`,
    border: `hsl(${h} ${s}% ${l}% / 0.5)`,
    fill: `hsl(${h} ${s}% ${l}% / 0.07)`,
    glow: `hsl(${h} ${s}% ${l}% / 0.3)`,
    selectedText: `hsl(${h} ${Math.min(s, 90)}% 93%)`,
    selectedBorder: `hsl(${h} ${s}% ${l}% / 0.95)`,
    selectedFill: `hsl(${h} ${s}% ${l}% / 0.24)`,
  };
}

/** A flavor family's chip colors; undefined for an unknown family. */
export function flavorFamilyTone(familyId: string | undefined): ChipTone | undefined {
  const hsl = familyId ? FLAVOR_FAMILY_HSL[familyId] : undefined;
  return hsl ? tone(hsl) : undefined;
}

/** The flavor families in their order round the SCA wheel, each with its plain color. */
export const FLAVOR_WHEEL_COLORS: readonly string[] = Object.values(FLAVOR_FAMILY_HSL).map(([h, s, l]) => `hsl(${h} ${s}% ${l}%)`);

/** A brew method's chip colors; undefined for an unknown method. */
export function brewMethodTone(method: string | undefined): ChipTone | undefined {
  const hsl = method ? BREW_METHOD_HSL[method] : undefined;
  return hsl ? tone(hsl) : undefined;
}

/** A defect's chip colors; undefined for none or an unknown defect. */
export function defectTone(defectId: string | undefined): ChipTone | undefined {
  const hsl = defectId ? DEFECT_HSL[defectId] : undefined;
  return hsl ? tone(hsl) : undefined;
}

/**
 * A slider level's color: the score ring's color for a cup scored that level all round,
 * so 5 is amber, 6 green, 7 cyan, and 8 and 9 turn blue and violet as they get rare.
 */
export function levelColor(value: number): string {
  // The ring's hue, lighter, so the words stay easy to read on the dark card.
  const hue = /hsl\((\d+)/.exec(scoreColor(0.65625 * 8 * value + 52.75))?.[1] ?? '42';
  return `hsl(${hue} 92% 76%)`;
}

/** The score ring starts here: all 1s (58) less a defect (4). */
export const LOWEST_SCORE = 54;

// Red at the floor, amber at a neutral 79, then green, cyan and violet towards 100.
const SCORE_HUE_STOPS: [number, number][] = [[54, 0], [79, 42], [85, 150], [90, 190], [100, 280]];

export function scoreColor(score: number): string {
  const upper = SCORE_HUE_STOPS.findIndex(([at]) => score <= at);
  if (upper <= 0) return `hsl(${SCORE_HUE_STOPS[Math.max(upper, 0)][1]} 85% 64%)`;
  const [fromScore, fromHue] = SCORE_HUE_STOPS[upper - 1];
  const [toScore, toHue] = SCORE_HUE_STOPS[upper];
  const hue = fromHue + ((score - fromScore) / (toScore - fromScore)) * (toHue - fromHue);
  return `hsl(${Math.round(hue)} 85% 64%)`;
}
