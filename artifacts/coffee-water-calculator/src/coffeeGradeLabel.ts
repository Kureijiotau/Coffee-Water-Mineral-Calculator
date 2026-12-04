import watermancerHeaderImage from '@assets/watermancer-header-256.webp';
import { LOWEST_SCORE, scoreColor, sectionColor } from './coffeeGradeColors';
import {
  CVA_DEFECTS,
  CVA_FLAVOR_TAGS,
  CVA_SECTIONS,
  cvaScore,
  type CoffeeGrade,
  type CvaSectionId,
} from './coffeeGrading';

/**
 * A graded cup drawn as a PNG. It is laid out like a cupping card or a bag label
 * (the coffee's name, the score, the eight parts, the tasting notes, then brew,
 * water and date) in Watermancer's own look: the night-blue backdrop and its
 * glows, the logo and wordmark, slate panels with cyan edges, the app's fonts,
 * and the grading tab's score ring and section colors.
 */

/** Layout units across; the image is drawn at twice this (1080 px). */
const WIDTH = 540;
const SCALE = 2;
const CARD_INSET = 20;
const PAD = 22;
const LEFT = CARD_INSET + PAD;
const CONTENT = WIDTH - LEFT * 2;
const HEADER_HEIGHT = 76;

// The app's own font stacks (Tailwind's defaults).
const SANS = 'ui-sans-serif, system-ui, sans-serif';
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";

const WHITE = '#ffffff';
const SLATE_100 = '#f1f5f9';
const SLATE_200 = '#e2e8f0';
const SLATE_300 = '#cbd5e1';
const SLATE_400 = '#94a3b8';
const TRACK = 'rgba(51, 65, 85, 0.8)';
const PANEL = 'rgba(15, 23, 42, 0.55)';
const PANEL_EDGE = 'rgba(71, 85, 105, 0.45)';
const CYAN_EDGE = 'rgba(103, 232, 249, 0.22)';
const CYAN_RULE = 'rgba(103, 232, 249, 0.15)';
const CYAN_TEXT = '#67e8f9';

/** The grading tab's boxes: each pairs two parts, in card order. */
const SECTION_PAIRS: [CvaSectionId, CvaSectionId][] = [
  ['fragrance', 'aroma'],
  ['flavor', 'aftertaste'],
  ['acidity', 'sweetness'],
  ['mouthfeel', 'overall'],
];

const SECTION_LABELS = new Map<CvaSectionId, string>(CVA_SECTIONS.map(section => [section.id, section.label]));

type Measure = (text: string) => number;

/** Tasting notes in form order. A picked flavor word stands in for its family name. */
export function labelTastingNotes(flavorTags: readonly string[]): string[] {
  const picked = new Set(flavorTags);
  return CVA_FLAVOR_TAGS.flatMap(tag => {
    const words = (tag.children ?? []).filter(child => picked.has(child.id)).map(child => child.label);
    if (words.length) return words;
    return picked.has(tag.id) ? [tag.label] : [];
  });
}

function localDate(value: string): string {
  const date = new Date(value);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** For example "ethiopia-guji-2026-12-04-90.25.png". */
export function coffeeGradeLabelFileName(record: CoffeeGrade): string {
  const slug = (record.coffee.name ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  const score = cvaScore(record.scores, record.defect).toFixed(2);
  return `${slug || 'coffee'}-${localDate(record.createdAt)}-${score}.png`;
}

function withEllipsis(text: string, maxWidth: number, measure: Measure): string {
  if (measure(text) <= maxWidth) return text;
  let cut = text;
  while (cut && measure(`${cut.trimEnd()}…`) > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/**
 * Breaks items into lines no wider than maxWidth, joined by the joiner. An item
 * too wide for a line of its own is broken by characters. Past maxLines, the last
 * line ends with an ellipsis.
 */
export function wrapItems(items: readonly string[], joiner: string, maxWidth: number, maxLines: number, measure: Measure): string[] {
  const lines: string[] = [];
  let current = '';
  for (const item of items) {
    const candidate = current ? `${current}${joiner}${item}` : item;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    current = '';
    for (const character of item) {
      if (current && measure(current + character) > maxWidth) {
        lines.push(current);
        current = character;
      } else {
        current += character;
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = withEllipsis(lines.slice(maxLines - 1).join(joiner), maxWidth, measure);
  return kept;
}

export function wrapText(text: string, maxWidth: number, maxLines: number, measure: Measure): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return wrapItems(words, ' ', maxWidth, maxLines, measure);
}

/** A small seeded random source, so a grade's starfield is the same every time. */
function seededRandom(seed: string): () => number {
  let state = 1779033703 ^ seed.length;
  for (let index = 0; index < seed.length; index += 1) {
    state = Math.imul(state ^ seed.charCodeAt(index), 3432918353);
    state = (state << 13) | (state >>> 19);
  }
  return () => {
    state = Math.imul(state ^ (state >>> 16), 2246822507);
    state = Math.imul(state ^ (state >>> 13), 3266489909);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;

function setFont(ctx: Ctx, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function roundedRect(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx: Ctx, cx: number, cy: number, radius: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
}

function spacedWidth(ctx: Ctx, text: string, spacing: number): number {
  const characters = [...text];
  return characters.reduce((sum, character) => sum + ctx.measureText(character).width, 0)
    + spacing * Math.max(0, characters.length - 1);
}

/** Letter-spaced caps, drawn a character at a time so every browser spaces them alike. */
function drawSpaced(ctx: Ctx, text: string, x: number, y: number, spacing: number, align: 'left' | 'center' | 'right'): number {
  const width = spacedWidth(ctx, text, spacing);
  let cursor = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const character of text) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + spacing;
  }
  return width;
}

function fillGlow(ctx: Ctx, height: number, x: number, y: number, radius: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, height);
}

/** The app's backdrop: night blue at 145°, sky, indigo and emerald glows, and faint stars like the logo's sky. */
function drawBackdrop(ctx: Ctx, height: number, seed: string) {
  const angle = (145 * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half = (Math.abs(WIDTH * dx) + Math.abs(height * dy)) / 2;
  const base = ctx.createLinearGradient(WIDTH / 2 - dx * half, height / 2 - dy * half, WIDTH / 2 + dx * half, height / 2 + dy * half);
  base.addColorStop(0, '#020617');
  base.addColorStop(0.48, '#0f172a');
  base.addColorStop(1, '#020617');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WIDTH, height);
  fillGlow(ctx, height, WIDTH * 0.08, -height * 0.05, 340, 'rgba(14, 165, 233, 0.24)');
  fillGlow(ctx, height, WIDTH * 0.92, 0, 320, 'rgba(99, 102, 241, 0.22)');
  fillGlow(ctx, height, WIDTH * 0.5, height * 1.08, 380, 'rgba(16, 185, 129, 0.14)');

  const random = seededRandom(seed);
  for (let index = 0; index < 110; index += 1) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.06 + random() * 0.22).toFixed(3)})`;
    circle(ctx, random() * WIDTH, random() * height, 0.3 + random() * 0.7);
    ctx.fill();
  }
}

/** A centered small-caps heading with faint cyan rules, like the tab's field labels. */
function drawHeading(ctx: Ctx, text: string, y: number) {
  setFont(ctx, 600, 8.5, SANS);
  ctx.fillStyle = SLATE_400;
  ctx.textBaseline = 'middle';
  const width = drawSpaced(ctx, text, WIDTH / 2, y, 1.8, 'center');
  ctx.strokeStyle = CYAN_RULE;
  ctx.lineWidth = 1;
  line(ctx, LEFT, y, WIDTH / 2 - width / 2 - 12, y);
  line(ctx, WIDTH / 2 + width / 2 + 12, y, WIDTH - LEFT, y);
}

function drawHeader(ctx: Ctx, logo: CanvasImageSource | null) {
  const top = CARD_INSET;
  ctx.save();
  roundedRect(ctx, CARD_INSET, CARD_INSET, WIDTH - CARD_INSET * 2, 400, 18);
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(CARD_INSET, top, WIDTH - CARD_INSET * 2, HEADER_HEIGHT);
  ctx.restore();
  ctx.strokeStyle = CYAN_RULE;
  ctx.lineWidth = 1;
  line(ctx, CARD_INSET, top + HEADER_HEIGHT, WIDTH - CARD_INSET, top + HEADER_HEIGHT);

  let textX = LEFT;
  if (logo) {
    const size = 48;
    const y = top + (HEADER_HEIGHT - size) / 2;
    ctx.save();
    roundedRect(ctx, LEFT, y, size, size, 12);
    ctx.clip();
    ctx.drawImage(logo, LEFT, y, size, size);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    roundedRect(ctx, LEFT, y, size, size, 12);
    ctx.stroke();
    textX = LEFT + size + 12;
  }
  ctx.fillStyle = WHITE;
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 600, 16, SANS);
  drawSpaced(ctx, 'WATERMANCER', textX, top + 37, 1.3, 'left');
  ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
  ctx.textAlign = 'left';
  setFont(ctx, 400, 10.5, SANS);
  ctx.fillText('Coffee grading', textX, top + 54);

  ctx.fillStyle = CYAN_TEXT;
  setFont(ctx, 700, 8.5, SANS);
  ctx.textBaseline = 'middle';
  drawSpaced(ctx, 'CUPPING CARD', WIDTH - LEFT, top + HEADER_HEIGHT / 2, 2, 'right');
}

/** The grading tab's score ring: the arc fills from the lowest score to 100, in the score's color. */
function drawScoreRing(ctx: Ctx, cx: number, cy: number, radius: number, score: number) {
  const color = scoreColor(score);
  const filled = Math.max(0, Math.min(1, (score - LOWEST_SCORE) / (100 - LOWEST_SCORE)));
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  circle(ctx, cx, cy, radius);
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = TRACK;
  circle(ctx, cx, cy, radius);
  ctx.stroke();
  if (filled > 0) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * filled);
    ctx.stroke();
    ctx.restore();
  }

  const whole = String(Math.trunc(score));
  const fraction = score.toFixed(2).slice(-3);
  setFont(ctx, 700, 30, MONO);
  const wholeWidth = ctx.measureText(whole).width;
  setFont(ctx, 700, 13, MONO);
  const fractionWidth = ctx.measureText(fraction).width;
  const left = cx - (wholeWidth + fractionWidth) / 2;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 700, 30, MONO);
  ctx.fillText(whole, left, cy + 10);
  setFont(ctx, 700, 13, MONO);
  ctx.fillText(fraction, left + wholeWidth, cy + 10);
}

/** A pill like the app's chips; returns its width. */
function pillWidth(ctx: Ctx, text: string): number {
  setFont(ctx, 600, 11.5, SANS);
  return ctx.measureText(text).width + 26;
}

function drawPill(ctx: Ctx, text: string, x: number, y: number, tone: 'cyan' | 'rose') {
  const width = pillWidth(ctx, text);
  roundedRect(ctx, x, y, width, 26, 13);
  ctx.fillStyle = tone === 'cyan' ? 'rgba(103, 232, 249, 0.15)' : 'rgba(251, 113, 133, 0.12)';
  ctx.fill();
  ctx.strokeStyle = tone === 'cyan' ? 'rgba(103, 232, 249, 0.7)' : 'rgba(253, 164, 175, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = tone === 'cyan' ? '#cffafe' : '#fecdd3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + width / 2, y + 13.5);
}

/** One part, as on the tab: name, a 1–9 gauge in its colors, and the value. */
function drawPart(ctx: Ctx, id: CvaSectionId, value: number, x: number, y: number, width: number) {
  ctx.fillStyle = SLATE_200;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 600, 11.5, SANS);
  ctx.fillText(SECTION_LABELS.get(id) ?? id, x, y + 11);
  ctx.fillStyle = sectionColor(id, value);
  ctx.textAlign = 'right';
  setFont(ctx, 700, 14, MONO);
  ctx.fillText(String(value), x + width, y + 12);
  const count = 9;
  const gap = 3;
  const segment = (width - gap * (count - 1)) / count;
  for (let index = 0; index < count; index += 1) {
    ctx.fillStyle = index < value ? sectionColor(id, index + 1) : TRACK;
    roundedRect(ctx, x + index * (segment + gap), y + 19, segment, 7, 2.5);
    ctx.fill();
  }
}

function panel(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number) {
  roundedRect(ctx, x, y, width, height, radius);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function formatLabelDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

/**
 * Draws the card at layout scale and returns its height. Pass height 0 to only
 * measure: the backdrop needs the final height, so callers draw twice.
 */
function drawCoffeeGradeLabel(ctx: Ctx, record: CoffeeGrade, height: number, logo: CanvasImageSource | null): number {
  const measure: Measure = text => ctx.measureText(text).width;
  const score = cvaScore(record.scores, record.defect);
  if (height) {
    drawBackdrop(ctx, height, record.id);
    roundedRect(ctx, CARD_INSET, CARD_INSET, WIDTH - CARD_INSET * 2, height - CARD_INSET * 2, 18);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.fill();
    ctx.strokeStyle = CYAN_EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
    drawHeader(ctx, logo);
  }

  // Coffee name: as large as fits on two lines.
  const name = record.coffee.name ?? 'Unnamed coffee';
  let size = 32;
  for (; size > 22; size -= 2) {
    setFont(ctx, 700, size, SANS);
    if (wrapText(name, CONTENT, Number.POSITIVE_INFINITY, measure).length <= 2) break;
  }
  setFont(ctx, 700, size, SANS);
  const lineHeight = Math.round(size * 1.18);
  let y = CARD_INSET + HEADER_HEIGHT + 24;
  ctx.fillStyle = record.coffee.name ? WHITE : SLATE_400;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const text of wrapText(name, CONTENT, 2, measure)) {
    ctx.fillText(text, WIDTH / 2, y);
    y += lineHeight;
  }

  // Score ring, with a defect pill beside it.
  const ringRadius = 56;
  const ringY = y + 16 + ringRadius;
  drawScoreRing(ctx, WIDTH / 2, ringY, ringRadius, score);
  const defect = CVA_DEFECTS.find(item => item.id === record.defect);
  if (defect) drawPill(ctx, `${defect.label} −4`, WIDTH / 2 + ringRadius + 22, ringY - 13, 'rose');
  ctx.fillStyle = SLATE_400;
  ctx.textBaseline = 'middle';
  setFont(ctx, 700, 8, SANS);
  drawSpaced(ctx, 'CVA SCORE', WIDTH / 2, ringY + ringRadius + 16, 2, 'center');
  y = ringY + ringRadius + 44;

  // The eight parts, in the tab's paired boxes.
  drawHeading(ctx, 'CUP PROFILE', y);
  y += 16;
  const boxGap = 10;
  const boxWidth = (CONTENT - boxGap) / 2;
  const boxHeight = 84;
  SECTION_PAIRS.forEach((pair, index) => {
    const x = LEFT + (index % 2) * (boxWidth + boxGap);
    const top = y + Math.floor(index / 2) * (boxHeight + boxGap);
    panel(ctx, x, top, boxWidth, boxHeight, 12);
    pair.forEach((id, row) => drawPart(ctx, id, record.scores[id], x + 13, top + 12 + row * 36, boxWidth - 26));
  });
  y += boxHeight * 2 + boxGap + 28;

  // Tasting notes as chips, like the picked flavors on the tab.
  const notes = labelTastingNotes(record.flavorTags);
  if (notes.length) {
    drawHeading(ctx, 'TASTING NOTES', y);
    y += 16;
    const rows: string[][] = [];
    let rowWidth = 0;
    for (const note of notes) {
      const width = pillWidth(ctx, note);
      if (rows.length && rowWidth + 8 + width <= CONTENT) {
        rows[rows.length - 1].push(note);
        rowWidth += 8 + width;
      } else {
        rows.push([note]);
        rowWidth = width;
      }
    }
    for (const row of rows) {
      const widths = row.map(note => pillWidth(ctx, note));
      let x = WIDTH / 2 - (widths.reduce((sum, width) => sum + width, 0) + 8 * (row.length - 1)) / 2;
      row.forEach((note, index) => {
        drawPill(ctx, note, x, y, 'cyan');
        x += widths[index] + 8;
      });
      y += 34;
    }
    y += 12;
  }

  // The taster's own words.
  if (record.notes) {
    setFont(ctx, 400, 12.5, SANS);
    const lines = wrapText(record.notes.replace(/\s+/g, ' ').trim(), CONTENT - 26, 4, measure);
    const boxHeight = 34 + lines.length * 18;
    panel(ctx, LEFT, y, CONTENT, boxHeight, 12);
    ctx.fillStyle = SLATE_400;
    ctx.textBaseline = 'middle';
    setFont(ctx, 600, 8.5, SANS);
    drawSpaced(ctx, 'NOTES', LEFT + 13, y + 16, 1.8, 'left');
    ctx.fillStyle = SLATE_300;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    setFont(ctx, 400, 12.5, SANS);
    lines.forEach((text, index) => ctx.fillText(text, LEFT + 13, y + 27 + index * 18));
    y += boxHeight + 12;
  }

  // Brew, water and date as three tiles.
  const tiles: [string, string][] = [
    ['BREW', record.coffee.brewMethod ?? '—'],
    ['WATER', record.water?.name ?? '—'],
    ['GRADED', formatLabelDate(record.createdAt)],
  ];
  const tileGap = 8;
  const tileWidth = (CONTENT - tileGap * 2) / 3;
  tiles.forEach(([label, value], index) => {
    const x = LEFT + index * (tileWidth + tileGap);
    panel(ctx, x, y, tileWidth, 50, 10);
    ctx.fillStyle = SLATE_400;
    ctx.textBaseline = 'middle';
    setFont(ctx, 700, 8, SANS);
    drawSpaced(ctx, label, x + tileWidth / 2, y + 17, 1.6, 'center');
    ctx.fillStyle = SLATE_100;
    ctx.textAlign = 'center';
    setFont(ctx, 600, 12.5, SANS);
    ctx.fillText(withEllipsis(value, tileWidth - 16, measure), x + tileWidth / 2, y + 34);
  });
  y += 50;
  return Math.ceil(y + PAD + CARD_INSET);
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** The grade's card as a PNG, 1080 px wide. */
export async function renderCoffeeGradeLabel(record: CoffeeGrade): Promise<Blob> {
  const [logo] = await Promise.all([loadImage(watermancerHeaderImage), document.fonts?.ready]);
  const canvas = document.createElement('canvas');
  const measuring = canvas.getContext('2d');
  if (!measuring) throw new Error('This browser cannot draw images.');
  const height = drawCoffeeGradeLabel(measuring, record, 0, logo);
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw images.');
  ctx.scale(SCALE, SCALE);
  drawCoffeeGradeLabel(ctx, record, height, logo);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The image could not be created.');
  return blob;
}

/**
 * Saves the card. Phones get the share sheet, where "Save image" puts it in the
 * photos; everywhere else it downloads as a PNG.
 */
export async function saveCoffeeGradeLabel(record: CoffeeGrade): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderCoffeeGradeLabel(record);
  const fileName = coffeeGradeLabelFileName(record);
  const file = new File([blob], fileName, { type: 'image/png' });
  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: record.coffee.name ?? 'Coffee grade' });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Sharing was refused (for example after the tap expired): download instead.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
