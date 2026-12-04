import {
  CVA_DEFECTS,
  CVA_FLAVOR_TAGS,
  CVA_SECTIONS,
  cvaScore,
  type CoffeeGrade,
  type CvaSectionId,
} from './coffeeGrading';

/**
 * A graded cup drawn as a PNG that reads like a roaster's bag label: the coffee's
 * name, a score seal, the eight CVA parts as 1–9 gauges, the tasting notes, then
 * brew, water and date. It deliberately does not copy the app's dark look; it is
 * made to be kept and shared.
 */

/** Layout units across; the image is drawn at twice this (1080 px). */
const WIDTH = 540;
const SCALE = 2;
const SIDE = 50;
const CONTENT = WIDTH - SIDE * 2;

const SERIF = "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif";
const SANS = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";
/** Scores need lining figures; Georgia's old-style ones sink and make 0 look like o. */
const FIGURES = SANS;

const PAPER = '#f4ecdf';
const INK = '#2b211a';
const MUTED = '#7d6b5b';
const RULE = '#cdb9a0';
const EMPTY = '#e4d8c6';
const SEAL = '#a14e2b';
const SEAL_TEXT = '#f8efe2';
const DEFECT = '#9a2e28';

/** Earthy inks for each part's gauge, so the eight read apart at a glance. */
const SECTION_INK: Record<CvaSectionId, string> = {
  fragrance: '#7a5c8e',
  aroma: '#97587b',
  flavor: '#b0563a',
  aftertaste: '#ad7733',
  acidity: '#9c8628',
  sweetness: '#b0596a',
  mouthfeel: '#4f6d8f',
  overall: '#3f7a6a',
};

/** Card order, read down the left column, then the right. */
const PROFILE_COLUMNS: CvaSectionId[][] = [
  ['fragrance', 'aroma', 'flavor', 'aftertaste'],
  ['acidity', 'sweetness', 'mouthfeel', 'overall'],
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

/** A small seeded random source, so the paper grain is the same every time for a grade. */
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

function setFont(ctx: Ctx, style: string, size: number, family: string) {
  ctx.font = `${style} ${size}px ${family}`;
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

/** Letter-spaced small caps, drawn a character at a time so every browser spaces them alike. */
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

function drawArcText(ctx: Ctx, text: string, cx: number, cy: number, radius: number, side: 'top' | 'bottom', spacing: number) {
  const characters = [...text];
  const widths = characters.map(character => ctx.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (characters.length - 1);
  const direction = side === 'top' ? 1 : -1;
  let angle = (side === 'top' ? -Math.PI / 2 : Math.PI / 2) - direction * (total / radius) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  characters.forEach((character, index) => {
    const at = angle + direction * (widths[index] / 2 / radius);
    ctx.save();
    ctx.translate(cx + radius * Math.cos(at), cy + radius * Math.sin(at));
    ctx.rotate(at + direction * Math.PI / 2);
    ctx.fillText(character, 0, 0);
    ctx.restore();
    angle += direction * ((widths[index] + spacing) / radius);
  });
}

function drawPaper(ctx: Ctx, height: number, seed: string) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, height);
  const glow = ctx.createRadialGradient(WIDTH / 2, height * 0.38, 40, WIDTH / 2, height / 2, Math.max(WIDTH, height) * 0.75);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
  glow.addColorStop(1, 'rgba(120, 88, 56, 0.12)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, height);
  const random = seededRandom(seed);
  for (let index = 0; index < 700; index += 1) {
    ctx.fillStyle = `rgba(92, 66, 42, ${(0.03 + random() * 0.07).toFixed(3)})`;
    circle(ctx, random() * WIDTH, random() * height, 0.25 + random() * 0.7);
    ctx.fill();
  }
}

function drawFrame(ctx: Ctx, height: number) {
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 1.4;
  roundedRect(ctx, 14, 14, WIDTH - 28, height - 28, 12);
  ctx.stroke();
  ctx.lineWidth = 0.6;
  roundedRect(ctx, 19.5, 19.5, WIDTH - 39, height - 39, 8);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** A small-caps heading with a rule running out to each side. */
function drawHeading(ctx: Ctx, text: string, y: number) {
  setFont(ctx, '600', 8.5, SANS);
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'middle';
  const width = drawSpaced(ctx, text, WIDTH / 2, y, 2.6, 'center');
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 0.75;
  line(ctx, SIDE, y, WIDTH / 2 - width / 2 - 12, y);
  line(ctx, WIDTH / 2 + width / 2 + 12, y, WIDTH - SIDE, y);
}

function drawSeal(ctx: Ctx, cx: number, cy: number, radius: number, score: number) {
  ctx.fillStyle = SEAL;
  circle(ctx, cx, cy, radius);
  ctx.fill();
  ctx.strokeStyle = SEAL_TEXT;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1;
  circle(ctx, cx, cy, radius - 5);
  ctx.stroke();
  ctx.lineWidth = 0.7;
  circle(ctx, cx, cy, radius - 21);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = SEAL_TEXT;
  setFont(ctx, '700', 7, SANS);
  drawArcText(ctx, 'COFFEE VALUE ASSESSMENT', cx, cy, radius - 13, 'top', 1.35);
  drawArcText(ctx, 'POINTS', cx, cy, radius - 13, 'bottom', 2.4);
  for (const angle of [Math.PI * 0.18, Math.PI * 0.82]) {
    circle(ctx, cx + (radius - 13) * Math.cos(angle), cy + (radius - 13) * Math.sin(angle), 1.3);
    ctx.fill();
  }

  const whole = String(Math.trunc(score));
  const fraction = score.toFixed(2).slice(-3);
  setFont(ctx, '700', 36, FIGURES);
  const wholeWidth = ctx.measureText(whole).width;
  setFont(ctx, '700', 16, FIGURES);
  const fractionWidth = ctx.measureText(fraction).width;
  const left = cx - (wholeWidth + fractionWidth) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, '700', 36, FIGURES);
  ctx.fillText(whole, left, cy + 12);
  setFont(ctx, '700', 16, FIGURES);
  ctx.fillText(fraction, left + wholeWidth, cy + 12);
}

function drawDefectStamp(ctx: Ctx, x: number, y: number, label: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.14);
  const top = 'DEFECT';
  const bottom = `${label.toUpperCase()} −4`;
  setFont(ctx, '700', 8, SANS);
  const topWidth = spacedWidth(ctx, top, 2);
  setFont(ctx, '700', 11, SANS);
  const bottomWidth = spacedWidth(ctx, bottom, 1.2);
  const width = Math.max(topWidth, bottomWidth) + 22;
  ctx.strokeStyle = DEFECT;
  ctx.fillStyle = DEFECT;
  ctx.lineWidth = 1.5;
  roundedRect(ctx, -width / 2, -19, width, 38, 4);
  ctx.stroke();
  ctx.lineWidth = 0.6;
  roundedRect(ctx, -width / 2 + 3, -16, width - 6, 32, 2.5);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  setFont(ctx, '700', 8, SANS);
  drawSpaced(ctx, top, 0, -6, 2, 'center');
  setFont(ctx, '700', 11, SANS);
  drawSpaced(ctx, bottom, 0, 7, 1.2, 'center');
  ctx.restore();
}

function drawGauge(ctx: Ctx, x: number, y: number, width: number, value: number, color: string) {
  const count = 9;
  const gap = 3;
  const segment = (width - gap * (count - 1)) / count;
  for (let index = 0; index < count; index += 1) {
    ctx.fillStyle = index < value ? color : EMPTY;
    roundedRect(ctx, x + index * (segment + gap), y, segment, 8, 2);
    ctx.fill();
  }
}

function formatLabelDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

/**
 * Draws the label at layout scale and returns its height. Pass height 0 to only
 * measure: the paper and frame need the final height, so callers draw twice.
 */
function drawCoffeeGradeLabel(ctx: Ctx, record: CoffeeGrade, height: number): number {
  const measure: Measure = text => ctx.measureText(text).width;
  const score = cvaScore(record.scores, record.defect);
  if (height) {
    drawPaper(ctx, height, record.id);
    drawFrame(ctx, height);
  }

  // Header
  let y = 48;
  setFont(ctx, '600', 8.5, SANS);
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'middle';
  const headerWidth = drawSpaced(ctx, 'CUPPING CARD', WIDTH / 2, y, 3, 'center');
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 0.75;
  line(ctx, WIDTH / 2 - headerWidth / 2 - 40, y, WIDTH / 2 - headerWidth / 2 - 12, y);
  line(ctx, WIDTH / 2 + headerWidth / 2 + 12, y, WIDTH / 2 + headerWidth / 2 + 40, y);

  // Coffee name: as large as fits on two lines.
  const name = record.coffee.name ?? 'Unnamed coffee';
  let size = 38;
  for (; size > 24; size -= 2) {
    setFont(ctx, '700', size, SERIF);
    if (wrapText(name, CONTENT, Number.POSITIVE_INFINITY, measure).length <= 2) break;
  }
  setFont(ctx, '700', size, SERIF);
  const nameLines = wrapText(name, CONTENT, 2, measure);
  const nameLineHeight = Math.round(size * 1.14);
  y = 68;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const text of nameLines) {
    ctx.fillText(text, WIDTH / 2, y);
    y += nameLineHeight;
  }

  // Score seal, with a stamp beside it for a defective cup.
  const sealRadius = 68;
  const sealY = y + 22 + sealRadius;
  drawSeal(ctx, WIDTH / 2, sealY, sealRadius, score);
  const defect = CVA_DEFECTS.find(item => item.id === record.defect);
  if (defect) drawDefectStamp(ctx, WIDTH / 2 + sealRadius + 64, sealY + 18, defect.label);
  y = sealY + sealRadius + 30;

  // The eight parts as 1–9 gauges, in two columns.
  drawHeading(ctx, 'CUP PROFILE', y);
  y += 22;
  const columnGap = 40;
  const columnWidth = (CONTENT - columnGap) / 2;
  PROFILE_COLUMNS.forEach((column, columnIndex) => {
    const x = SIDE + columnIndex * (columnWidth + columnGap);
    column.forEach((id, rowIndex) => {
      const rowY = y + rowIndex * 40;
      const value = record.scores[id];
      ctx.fillStyle = MUTED;
      ctx.textBaseline = 'alphabetic';
      setFont(ctx, '600', 8.5, SANS);
      drawSpaced(ctx, (SECTION_LABELS.get(id) ?? id).toUpperCase(), x, rowY + 11, 1.6, 'left');
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      setFont(ctx, '700', 14, FIGURES);
      ctx.fillText(String(value), x + columnWidth, rowY + 12);
      drawGauge(ctx, x, rowY + 18, columnWidth, value, SECTION_INK[id]);
    });
  });
  y += 3 * 40 + 26 + 28;

  // Tasting notes, the way a bag lists them.
  const notes = labelTastingNotes(record.flavorTags);
  if (notes.length) {
    drawHeading(ctx, 'TASTING NOTES', y);
    y += 18;
    setFont(ctx, 'italic 400', 21, SERIF);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const text of wrapItems(notes, '  ·  ', CONTENT, 2, measure)) {
      ctx.fillText(text, WIDTH / 2, y);
      y += 27;
    }
    y += 16;
  }

  // The taster's own words.
  if (record.notes) {
    setFont(ctx, 'italic 400', 12.5, SERIF);
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const quoted = `“${record.notes.replace(/\s+/g, ' ').trim()}”`;
    for (const text of wrapText(quoted, CONTENT - 30, 4, measure)) {
      ctx.fillText(text, WIDTH / 2, y);
      y += 18;
    }
    y += 16;
  }

  // Brew, water and date, in a strip like a bag's origin and process line.
  const cells: [string, string][] = [
    ['BREW', record.coffee.brewMethod ?? '—'],
    ['WATER', record.water?.name ?? '—'],
    ['GRADED', formatLabelDate(record.createdAt)],
  ];
  const cellWidth = CONTENT / 3;
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 0.75;
  line(ctx, SIDE, y, WIDTH - SIDE, y);
  line(ctx, SIDE, y + 54, WIDTH - SIDE, y + 54);
  cells.forEach(([label, value], index) => {
    const center = SIDE + cellWidth * (index + 0.5);
    if (index > 0) line(ctx, SIDE + cellWidth * index, y + 12, SIDE + cellWidth * index, y + 42);
    ctx.fillStyle = MUTED;
    ctx.textBaseline = 'alphabetic';
    setFont(ctx, '600', 7.5, SANS);
    drawSpaced(ctx, label, center, y + 21, 2, 'center');
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    setFont(ctx, '400', 13.5, SERIF);
    ctx.fillText(withEllipsis(value, cellWidth - 14, measure), center, y + 40);
  });
  y += 54 + 26;

  ctx.fillStyle = MUTED;
  ctx.globalAlpha = 0.85;
  ctx.textBaseline = 'middle';
  setFont(ctx, '600', 7.5, SANS);
  drawSpaced(ctx, 'GRADED WITH WATERMANCER', WIDTH / 2, y, 2.4, 'center');
  ctx.globalAlpha = 1;
  return Math.ceil(y + 38);
}

/** The grade's label as a PNG, 1080 px wide. */
export async function renderCoffeeGradeLabel(record: CoffeeGrade): Promise<Blob> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  const measuring = canvas.getContext('2d');
  if (!measuring) throw new Error('This browser cannot draw images.');
  const height = drawCoffeeGradeLabel(measuring, record, 0);
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw images.');
  ctx.scale(SCALE, SCALE);
  drawCoffeeGradeLabel(ctx, record, height);
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The image could not be created.');
  return blob;
}

/**
 * Saves the label. Phones get the share sheet, where "Save image" puts it in the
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
