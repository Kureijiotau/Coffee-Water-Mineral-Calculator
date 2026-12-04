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
