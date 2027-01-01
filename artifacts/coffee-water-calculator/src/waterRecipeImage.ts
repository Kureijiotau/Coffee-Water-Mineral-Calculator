import QRCode from 'qrcode';
import {
  ACTIVE_ION_IDS,
  ION_MAP,
  SUPPLEMENTAL_ION_MAP,
  type IonId,
} from './waterData';

const PNG_SIGNATURE = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const WATERMANCER_METADATA_KEY = 'Watermancer-Recipe';
export const WATERMANCER_QR_PREFIX = 'WMQR1:';
export type RecipeImageMimeType = 'image/png' | 'image/webp' | 'image/jpeg';

const RECIPE_ION_COLORS: Record<string, string> = {
  sodium: '#fb7185',
  potassium: '#c084fc',
  magnesium: '#fde047',
  calcium: '#fb923c',
  chloride: '#60a5fa',
  sulfate: '#818cf8',
  bicarbonate: '#5eead4',
  carbonate: '#a3e635',
  silica: '#c4b5fd',
};

function recipeIonColor(id: string): string {
  return RECIPE_ION_COLORS[id] ?? '#cbd5e1';
}

export function getRecipeImageMimeType(
  fileName: string,
  declaredType = '',
): RecipeImageMimeType | null {
  const normalizedType = declaredType.toLowerCase().split(';', 1)[0];
  if (normalizedType === 'image/png' || normalizedType === 'image/webp' || normalizedType === 'image/jpeg') {
    return normalizedType;
  }
  const normalizedName = fileName.toLowerCase();
  if (normalizedName.endsWith('.png')) return 'image/png';
  if (normalizedName.endsWith('.webp')) return 'image/webp';
  if (normalizedName.endsWith('.jpg') || normalizedName.endsWith('.jpeg')) return 'image/jpeg';
  return null;
}

function matchesBytes(bytes: Uint8Array, signature: ArrayLike<number>, offset = 0): boolean {
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[offset + index] !== signature[index]) return false;
  }
  return true;
}

function matchesPngSignature(bytes: Uint8Array): boolean {
  return matchesBytes(bytes, PNG_SIGNATURE);
}

export function isPngImageBytes(input: ArrayBuffer | Uint8Array): boolean {
  return matchesPngSignature(input instanceof Uint8Array ? input : new Uint8Array(input));
}

export function detectRecipeImageMimeType(
  input: ArrayBuffer | Uint8Array,
): RecipeImageMimeType | null {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (matchesPngSignature(bytes)) return 'image/png';
  if (
    matchesBytes(bytes, [0xff, 0xd8, 0xff])
  ) {
    return 'image/jpeg';
  }
  if (
    matchesBytes(bytes, [0x52, 0x49, 0x46, 0x46])
    && matchesBytes(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return 'image/webp';
  }
  return null;
}

export function resolveRecipeImageMimeType(
  fileName: string,
  declaredType: string,
  input: ArrayBuffer | Uint8Array,
): RecipeImageMimeType | null {
  return detectRecipeImageMimeType(input) ?? getRecipeImageMimeType(fileName, declaredType);
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) << 24)
    | ((bytes[offset + 1] ?? 0) << 16)
    | ((bytes[offset + 2] ?? 0) << 8)
    | (bytes[offset + 3] ?? 0)
  ) >>> 0;
}

function writeUint32(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 24) & 0xff;
  bytes[offset + 1] = (value >>> 16) & 0xff;
  bytes[offset + 2] = (value >>> 8) & 0xff;
  bytes[offset + 3] = value & 0xff;
}

function asciiBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function asciiString(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function chunkType(bytes: Uint8Array, offset: number): string {
  return asciiString(bytes.slice(offset + 4, offset + 8));
}

function findIendOffset(bytes: Uint8Array): number | null {
  if (!matchesPngSignature(bytes)) return null;
  let offset = PNG_SIGNATURE.length;
  while (offset + 12 <= bytes.length) {
    const dataLength = readUint32(bytes, offset);
    const chunkEnd = offset + 12 + dataLength;
    if (chunkEnd > bytes.length) return null;
    if (chunkType(bytes, offset) === 'IEND') return offset;
    offset = chunkEnd;
  }
  return null;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc & 1) === 1
        ? (crc >>> 1) ^ 0xedb88320
        : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = asciiBytes(type);
  const chunk = new Uint8Array(12 + data.length);
  writeUint32(chunk, 0, data.length);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  const checksumInput = new Uint8Array(typeBytes.length + data.length);
  checksumInput.set(typeBytes);
  checksumInput.set(data, typeBytes.length);
  writeUint32(chunk, 8 + data.length, crc32(checksumInput));
  return chunk;
}

function createMetadataChunk(json: string): Uint8Array {
  const keyword = asciiBytes(WATERMANCER_METADATA_KEY);
  const text = new TextEncoder().encode(json);
  // iTXt: keyword, compression flag/method, language tag, translated
  // keyword, then UTF-8 text. The payload is intentionally uncompressed.
  const data = new Uint8Array(keyword.length + 5 + text.length);
  let offset = 0;
  data.set(keyword, offset);
  offset += keyword.length;
  data[offset] = 0;
  offset += 1;
  data[offset] = 0;
  offset += 1;
  data[offset] = 0;
  offset += 1;
  data[offset] = 0;
  offset += 1;
  data[offset] = 0;
  offset += 1;
  data.set(text, offset);
  return createChunk('iTXt', data);
}

export function embedWaterRecipeJsonInPng(
  pngBytes: ArrayBuffer | Uint8Array,
  json: string,
): Uint8Array<ArrayBuffer> {
  const bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
  const iendOffset = findIendOffset(bytes);
  if (iendOffset === null) {
    throw new Error('The Watermancer image is not a valid PNG.');
  }
  const metadata = createMetadataChunk(json);
  const output = new Uint8Array(new ArrayBuffer(bytes.length + metadata.length));
  output.set(bytes.slice(0, iendOffset), 0);
  output.set(metadata, iendOffset);
  output.set(bytes.slice(iendOffset), iendOffset + metadata.length);
  return output;
}

export function extractWaterRecipeJsonFromPng(
  pngBytes: ArrayBuffer | Uint8Array,
): string | null {
  const bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
  if (!matchesPngSignature(bytes)) return null;

  let offset = PNG_SIGNATURE.length;
  while (offset + 12 <= bytes.length) {
    const dataLength = readUint32(bytes, offset);
    const dataStart = offset + 8;
    const chunkEnd = offset + 12 + dataLength;
    if (chunkEnd > bytes.length) return null;
    if (chunkType(bytes, offset) === 'iTXt') {
      const data = bytes.slice(dataStart, dataStart + dataLength);
      const keywordEnd = data.indexOf(0);
      if (keywordEnd < 0 || asciiString(data.slice(0, keywordEnd)) !== WATERMANCER_METADATA_KEY) {
        offset = chunkEnd;
        continue;
      }
      let textOffset = keywordEnd + 1;
      if (textOffset + 2 > data.length) return null;
      const compressionFlag = data[textOffset];
      textOffset += 2;
      if (compressionFlag !== 0) return null;
      const languageEnd = data.indexOf(0, textOffset);
      if (languageEnd < 0) return null;
      const translatedKeywordEnd = data.indexOf(0, languageEnd + 1);
      if (translatedKeywordEnd < 0) return null;
      return new TextDecoder().decode(data.slice(translatedKeywordEnd + 1));
    }
    if (chunkType(bytes, offset) === 'IEND') return null;
    offset = chunkEnd;
  }
  return null;
}

export function extractWaterRecipeJsonFromQrText(text: string): string | null {
  return text.startsWith(WATERMANCER_QR_PREFIX)
    ? text.slice(WATERMANCER_QR_PREFIX.length)
    : null;
}

export async function createWaterRecipeQrDataUrl(
  json: string,
  width = 460,
): Promise<string> {
  return createAdaptiveQrDataUrl(`${WATERMANCER_QR_PREFIX}${json}`, width);
}

async function createAdaptiveQrDataUrl(data: string, width: number): Promise<string> {
  // Prefer strong correction for small recipes, then step down only when the
  // complete recovery payload approaches the QR capacity limit. This keeps
  // large two-water recipes exportable without dropping their data.
  let lastError: unknown;
  for (const errorCorrectionLevel of ['H', 'Q', 'M', 'L'] as const) {
    try {
      return await QRCode.toDataURL(data, {
        errorCorrectionLevel,
        margin: 4,
        width,
        color: {
          dark: '#071a2a',
          light: '#ffffff',
        },
      });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Could not fit the recipe recovery payload into a QR code.');
}

export async function createWaterRecipeShareQrDataUrl(
  url: string,
  width = 460,
): Promise<string> {
  return createAdaptiveQrDataUrl(url, width);
}

export const RECIPE_SHARE_CARD_WIDTH = 1200;
const RECIPE_SHARE_CARD_PADDING = 56;

export type RecipeShareCardWaterStep = {
  label: string;
  name: string;
  amount: string;
};

export type RecipeShareCardSaltStep = {
  name: string;
  formula: string;
  form: string;
  amount: string;
  contributionPpm: number;
  contributionLabel?: string;
  note?: string;
};

export type RecipeShareCardIon = {
  id: string;
  name: string;
  formula: string;
  value: number;
  category: 'Cations' | 'Anions' | 'Other modeled ions' | 'Supplemental ions';
};

export const RECIPE_CARD_CATION_ION_IDS = [
  'calcium', 'magnesium', 'sodium', 'potassium',
] as const satisfies readonly IonId[];

export const RECIPE_CARD_ANION_ION_IDS = [
  'bicarbonate', 'chloride', 'sulfate',
] as const satisfies readonly IonId[];

export type RecipeCardAdditionalIonRow = Omit<RecipeShareCardIon, 'id' | 'category'> & {
  id: IonId | 'lactate';
  category: 'Other modeled ions' | 'Supplemental ions';
};

const RECIPE_CARD_FIXED_ION_IDS = new Set<IonId>([
  ...RECIPE_CARD_CATION_ION_IDS,
  ...RECIPE_CARD_ANION_ION_IDS,
]);

export function buildRecipeCardAdditionalIonRows(
  ionReadings: Record<IonId, number>,
  lactatePpm: number,
): RecipeCardAdditionalIonRow[] {
  const otherModeledRows = ACTIVE_ION_IDS
    .filter(id => !RECIPE_CARD_FIXED_ION_IDS.has(id))
    .flatMap(id => {
      const value = ionReadings[id] ?? 0;
      if (!Number.isFinite(value) || value <= 0.05) return [];

      const ion = ION_MAP[id];
      return [{
        id,
        name: ion.name,
        formula: ion.formula,
        value,
        category: 'Other modeled ions' as const,
      }];
    });

  const supplementalRows: RecipeCardAdditionalIonRow[] = (
    Number.isFinite(lactatePpm) && lactatePpm > 0.05
      ? [{
        id: 'lactate',
        name: SUPPLEMENTAL_ION_MAP.lactate.name,
        formula: SUPPLEMENTAL_ION_MAP.lactate.formula,
        value: lactatePpm,
        category: 'Supplemental ions',
      }]
      : []
  );

  return [...otherModeledRows, ...supplementalRows];
}

export type RecipeShareCardProfileTarget = {
  id: string;
  name: string;
  formula: string;
  value: number;
};

export type RecipeShareCardProfile = {
  id?: string;
  name: string;
  source: string;
  details?: string;
  targets: RecipeShareCardProfileTarget[];
};

export type RecipeShareCardModel = {
  recipeName: string;
  colorIonReferences?: boolean;
  batchLabel: string;
  waterSteps: RecipeShareCardWaterStep[];
  saltTitle: string;
  saltIntro: string;
  saltSteps: RecipeShareCardSaltStep[];
  /** Shown in the salt section when it has no steps. */
  emptySaltText?: string;
  mixingNote?: string;
  /** A saved My bottles concentrate that can replace the salts, shown at the end of the salt section. */
  concentrateAlternative?: { name: string; amount: string };
  finalStep: string;
  tdsTarget: number;
  analysis: {
    source?: 'target-preview' | 'final-mixture';
    ions: RecipeShareCardIon[];
    tds: number;
    gh: number;
    kh: number;
  };
  profile?: RecipeShareCardProfile;
  qrDataUrl?: string;
  shareQrDataUrl?: string;
  largeRecoveryQr?: boolean;
};

export type RecipeShareCardInput = RecipeShareCardModel;

function finiteNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Wraps text without ellipsizing it. Long individual words are split so labels
 * cannot escape the fixed SVG card bounds.
 */
export function wrapRecipeShareCardText(text: string, maxCharacters: number): string[] {
  const limit = Math.max(1, Math.floor(maxCharacters));
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > limit) {
      if (current) {
        lines.push(current);
        current = '';
      }
      for (let index = 0; index < word.length; index += limit) {
        lines.push(word.slice(index, index + limit));
      }
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (current && candidate.length > limit) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export function createRecipeShareCardModel(input: RecipeShareCardInput): RecipeShareCardModel {
  return {
    ...input,
    recipeName: input.recipeName.trim() || 'Mineral recipe',
    batchLabel: input.batchLabel.trim() || 'Finished water',
    saltTitle: input.saltTitle.trim() || 'Add the minerals in order',
    saltIntro: input.saltIntro.trim(),
    waterSteps: input.waterSteps.map(step => ({
      label: step.label.trim() || 'Water',
      name: step.name.trim() || 'Unnamed water',
      amount: step.amount.trim() || '0 mL',
    })),
    saltSteps: input.saltSteps.map(step => ({
      ...step,
      name: step.name.trim() || 'Unnamed mineral',
      formula: step.formula.trim(),
      form: step.form.trim(),
      amount: step.amount.trim() || 'None needed',
      contributionPpm: finiteNumber(step.contributionPpm),
      note: step.note?.trim() || undefined,
    })),
    mixingNote: input.mixingNote?.trim() || undefined,
    finalStep: input.finalStep.trim() || 'Verify the water is clear and all minerals are dissolved before brewing.',
    tdsTarget: finiteNumber(input.tdsTarget),
    analysis: {
      ...input.analysis,
      source: input.analysis.source ?? 'final-mixture',
      ions: input.analysis.ions.map(ion => ({
        ...ion,
        name: ion.name.trim() || ion.id,
        formula: ion.formula.trim(),
        value: finiteNumber(ion.value),
      })),
      tds: finiteNumber(input.analysis.tds),
      gh: finiteNumber(input.analysis.gh),
      kh: finiteNumber(input.analysis.kh),
    },
    profile: input.profile
      ? {
        ...(input.profile.id ? { id: input.profile.id.trim() } : {}),
        name: input.profile.name.trim() || 'Custom target profile',
        source: input.profile.source.trim() || 'Watermancer',
        ...(input.profile.details?.trim() ? { details: input.profile.details.trim() } : {}),
        targets: input.profile.targets.map(target => ({
          id: target.id.trim(),
          name: target.name.trim() || target.id.trim(),
          formula: target.formula.trim(),
          value: finiteNumber(target.value),
        })),
      }
      : undefined,
    qrDataUrl: input.qrDataUrl,
    shareQrDataUrl: input.shareQrDataUrl,
    largeRecoveryQr: input.largeRecoveryQr,
  };
}

function svgText(
  x: number,
  y: number,
  text: string,
  options: {
    fill?: string;
    size?: number;
    weight?: number;
    family?: string;
    anchor?: 'start' | 'middle' | 'end';
    letterSpacing?: number;
    stroke?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
    filter?: string;
  } = {},
): string {
  const {
    fill = '#d8e9ef',
    size = 18,
    weight = 400,
    family = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
    anchor = 'start',
    letterSpacing,
    stroke,
    strokeWidth,
    strokeOpacity,
    filter,
  } = options;
  const spacing = letterSpacing === undefined ? '' : ` letter-spacing="${letterSpacing}"`;
  const strokeAttributes = stroke
    ? ` stroke="${stroke}" stroke-width="${strokeWidth ?? 1}" stroke-opacity="${strokeOpacity ?? 0.8}" paint-order="stroke fill"`
    : '';
  const filterAttribute = filter ? ` filter="${filter}"` : '';
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}"${spacing}${strokeAttributes}${filterAttribute}>${escapeXml(text)}</text>`;
}

function svgWrappedText(
  x: number,
  y: number,
  text: string,
  maxCharacters: number,
  options: Parameters<typeof svgText>[3] & { lineHeight?: number } = {},
): { svg: string; lines: string[] } {
  const { lineHeight = 22, ...textOptions } = options;
  const lines = wrapRecipeShareCardText(text, maxCharacters);
  return {
    lines,
    svg: lines.map((line, index) => svgText(x, y + index * lineHeight, line, textOptions)).join(''),
  };
}

function roundedRect(x: number, y: number, width: number, height: number, fill: string, stroke?: string): string {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="18" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="1"` : ''}/>`;
}

function sectionLabel(x: number, y: number, label: string, color = '#7c8ba1'): string {
  return svgText(x, y, label.toUpperCase(), {
    fill: color,
    size: 13,
    weight: 700,
    letterSpacing: 2.1,
  });
}

function renderWaterSection(model: RecipeShareCardModel, x: number, y: number, width: number): { svg: string; height: number } {
  const innerX = x + 26;
  const innerWidth = width - 52;
  let cursor = y + 58;
  let svg = '';
  for (const [index, step] of model.waterSteps.entries()) {
    const nameLines = wrapRecipeShareCardText(step.name, 36);
    const rowHeight = Math.max(58, nameLines.length * 20 + 28);
    svg += roundedRect(innerX, cursor, innerWidth, rowHeight, index % 2 === 0 ? '#0d1624' : '#0d1624', '#253246');
    svg += svgText(innerX + 16, cursor + 22, step.label.toUpperCase(), {
      fill: '#7c8ba1',
      size: 10,
      weight: 700,
      letterSpacing: 1.4,
    });
    svg += nameLines.map((line, lineIndex) => svgText(
      innerX + 16,
      cursor + 43 + lineIndex * 20,
      line,
      { fill: '#f1f5f9', size: 17, weight: 700 },
    )).join('');
    svg += svgText(innerX + innerWidth - 16, cursor + rowHeight / 2 + 6, step.amount, {
      fill: '#ffffff',
      size: 21,
      weight: 800,
      anchor: 'end',
    });
    cursor += rowHeight + 10;
  }
  const height = Math.max(100, cursor - y + 18);
  return {
    svg: roundedRect(x, y, width, height, '#111c2b', '#2c3d52')
      + sectionLabel(innerX, y + 31, '01 · Prepare the water')
      + svg,
    height,
  };
}

function renderSaltSection(model: RecipeShareCardModel, x: number, y: number, width: number): { svg: string; height: number } {
  const innerX = x + 26;
  const innerWidth = width - 52;
  let cursor = y + 58;
  let svg = '';
  const intro = svgWrappedText(innerX, cursor, model.saltIntro, 73, {
    fill: '#94a3b8',
    size: 14,
    lineHeight: 20,
  });
  svg += intro.svg;
  cursor += intro.lines.length * 20 + 15;
  for (const [index, step] of model.saltSteps.entries()) {
    // Step names come numbered ("1. Magnesium Sulfate").
    const nameLines = wrapRecipeShareCardText(step.name, 41);
    const meta = [step.form, step.formula].filter(Boolean).join(' · ');
    const metaLines = meta ? wrapRecipeShareCardText(meta, 50) : [];
    const noteLines = step.note ? wrapRecipeShareCardText(step.note, 57) : [];
    const rowHeight = Math.max(74, 20 + nameLines.length * 21 + metaLines.length * 17 + noteLines.length * 17);
    const isLast = Boolean(step.note);
    const isSilica = step.formula === 'SiO₂';
    const silicaAccent = recipeIonColor('silica');
    const rowFill = isLast ? '#513245' : isSilica ? '#251e38' : '#0d1624';
    const rowStroke = isLast ? '#df8797' : isSilica ? '#7c6da8' : '#253246';
    svg += roundedRect(innerX, cursor, innerWidth, rowHeight, rowFill, rowStroke);
    svg += nameLines.map((line, lineIndex) => svgText(
      innerX + 16,
      cursor + 26 + lineIndex * 21,
      line,
      { fill: isLast ? '#fff0f2' : isSilica ? '#ede8ff' : '#f1f5f9', size: 17, weight: 700 },
    )).join('');
    const metaY = cursor + 26 + nameLines.length * 21;
    svg += metaLines.map((line, lineIndex) => svgText(
      innerX + 16,
      metaY + lineIndex * 17,
      line,
      { fill: isSilica ? silicaAccent : '#7c8ba1', size: 12, weight: 600 },
    )).join('');
    if (noteLines.length > 0) {
      const noteY = metaY + metaLines.length * 17 + 16;
      svg += noteLines.map((line, lineIndex) => svgText(
        innerX + 16,
        noteY + lineIndex * 17,
        line,
        { fill: '#ffc8cf', size: 11, weight: 700, letterSpacing: 0.7 },
      )).join('');
    }
    svg += svgText(innerX + innerWidth - 16, cursor + 31, step.amount, {
      fill: isLast ? '#fff2b5' : isSilica ? silicaAccent : '#ffffff',
      size: 20,
      weight: 800,
      anchor: 'end',
    });
    if (step.contributionPpm > 0) {
      svg += svgText(innerX + innerWidth - 16, cursor + rowHeight - 15, `${step.contributionPpm.toFixed(1)} ${step.contributionLabel ?? 'ppm total'}`, {
        fill: isSilica ? silicaAccent : '#7c8ba1',
        size: 11,
        weight: 600,
          anchor: 'end',
      });
    }
    cursor += rowHeight + 10;
  }
  if (model.saltSteps.length === 0) {
    svg += svgText(innerX, cursor + 16, model.emptySaltText?.trim() || 'No mineral salts are needed for this recipe.', { fill: '#94a3b8', size: 14 });
    cursor += 36;
  }
  if (model.concentrateAlternative) {
    const alternative = model.concentrateAlternative;
    const nameLines = wrapRecipeShareCardText(alternative.name, 30);
    const rowHeight = Math.max(72, 46 + nameLines.length * 21);
    svg += roundedRect(innerX, cursor, innerWidth, rowHeight, '#2e2a1d', '#c9a94e');
    svg += svgText(innerX + 16, cursor + 22, 'OR, INSTEAD OF THE SALTS', { fill: '#f3d98b', size: 10, weight: 700, letterSpacing: 1.4 });
    svg += nameLines.map((line, lineIndex) => svgText(
      innerX + 16,
      cursor + 45 + lineIndex * 21,
      line,
      { fill: '#fff6d8', size: 17, weight: 700 },
    )).join('');
    svg += svgText(innerX + innerWidth - 16, cursor + 45, alternative.amount, {
      fill: '#ffe9a8',
      size: 20,
      weight: 700,
      anchor: 'end',
    });
    cursor += rowHeight + 10;
  }
  if (model.mixingNote) {
    const noteLines = wrapRecipeShareCardText(model.mixingNote, 72);
    const noteHeight = noteLines.length * 19 + 34;
    svg += roundedRect(innerX, cursor, innerWidth, noteHeight, '#0d1624', '#253246');
    svg += svgText(innerX + 16, cursor + 22, 'MIXING VESSEL', {
      fill: '#7c8ba1',
      size: 10,
      weight: 700,
      letterSpacing: 1.4,
    });
    svg += noteLines.map((line, index) => svgText(
      innerX + 16,
      cursor + 42 + index * 19,
      line,
      { fill: '#e2e8f0', size: 13, weight: 600 },
    )).join('');
    cursor += noteHeight + 10;
  }
  const height = Math.max(124, cursor - y + 18);
  svg = roundedRect(x, y, width, height, '#111c2b', '#2c3d52')
    + sectionLabel(innerX, y + 31, model.saltTitle)
    + svg;
  return { svg, height };
}

const SVG_SANS = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';

/**
 * The water profile, drawn like the recipe card's Mineral analysis panel:
 * one bar per ion against the largest reading, then GH | GH:KH | KH.
 */
function renderAnalysisSection(model: RecipeShareCardModel, x: number, y: number, width: number): { svg: string; height: number } {
  const innerX = x + 26;
  const innerWidth = width - 52;
  const right = innerX + innerWidth;
  const isTargetPreview = model.analysis.source === 'target-preview';
  const muted = '#7c8ba1';
  let svg = '';
  let defs = '';

  svg += svgText(innerX, y + 34, isTargetPreview ? 'TARGET PREVIEW' : 'MINERAL ANALYSIS', {
    fill: muted, size: 12, weight: 700, letterSpacing: 2,
  });
  svg += svgText(right, y + 34, isTargetPreview ? 'TARGET TDS' : 'TDS', {
    fill: muted, size: 12, weight: 700, letterSpacing: 2, anchor: 'end',
  });
  svg += svgText(right, y + 68, model.analysis.tds.toFixed(1), { fill: '#ffffff', size: 32, weight: 800, anchor: 'end' });
  svg += svgText(right, y + 86, 'mg/L', { fill: muted, size: 11, weight: 600, anchor: 'end' });
  const nameLines = wrapRecipeShareCardText(model.recipeName, 16);
  svg += nameLines.map((line, index) => svgText(innerX, y + 64 + index * 26, line, {
    fill: '#ffffff', size: 22, weight: 700,
  })).join('');
  const subtitleY = y + 60 + nameLines.length * 26;
  svg += svgText(innerX, subtitleY, isTargetPreview ? 'selected profile targets' : 'per litre of finished water', {
    fill: muted, size: 11, weight: 600,
  });
  let cursor = Math.max(y + 100, subtitleY + 14) + 20;

  const maximum = Math.max(0, ...model.analysis.ions.map(ion => ion.value));
  const categories: Array<RecipeShareCardIon['category']> = [
    'Cations',
    'Anions',
    'Other modeled ions',
    'Supplemental ions',
  ];
  categories.forEach((category, categoryIndex) => {
    const ions = model.analysis.ions.filter(ion => ion.category === category);
    if (ions.length === 0) return;
    svg += svgText(innerX, cursor, category.toUpperCase(), { fill: muted, size: 11, weight: 700, letterSpacing: 1.7 });
    cursor += 6;
    ions.forEach((ion, index) => {
      const color = recipeIonColor(ion.id);
      const nameFill = model.colorIonReferences ? color : '#e2e8f0';
      svg += `<text x="${innerX}" y="${cursor + 24}" fill="${nameFill}" font-family="${SVG_SANS}" font-size="15" font-weight="600">${escapeXml(ion.name)}<tspan dx="8" fill="${color}" font-size="12" font-weight="700">${escapeXml(ion.formula)}</tspan></text>`;
      svg += `<text x="${right}" y="${cursor + 24}" fill="#ffffff" font-family="${SVG_SANS}" font-size="17" font-weight="800" text-anchor="end">${ion.value.toFixed(1)}<tspan dx="4" fill="${muted}" font-size="10" font-weight="600">mg/L</tspan></text>`;
      const barY = cursor + 33;
      svg += `<rect x="${innerX}" y="${barY}" width="${innerWidth}" height="7" rx="3.5" fill="#0a111d"/>`;
      const barWidth = maximum > 0 ? innerWidth * Math.min(1, Math.max(0, ion.value / maximum)) : 0;
      if (barWidth > 0) {
        const gradientId = `recipe-ion-bar-${categoryIndex}-${index}`;
        defs += `<linearGradient id="${gradientId}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${color}" stop-opacity="0.55"/><stop offset="1" stop-color="${color}"/></linearGradient>`;
        svg += `<rect x="${innerX}" y="${barY}" width="${barWidth.toFixed(1)}" height="7" rx="${Math.min(3.5, barWidth / 2).toFixed(2)}" fill="url(#${gradientId})"/>`;
      }
      if (index < ions.length - 1) {
        svg += `<line x1="${innerX}" y1="${cursor + 50}" x2="${right}" y2="${cursor + 50}" stroke="#334155" stroke-opacity="0.45"/>`;
      }
      cursor += 50;
    });
    cursor += 24;
  });

  // GH takes the colors of the ions it counts, KH the color of bicarbonate.
  const ghFrom = recipeIonColor('calcium');
  const ghTo = recipeIonColor('magnesium');
  const khColor = recipeIonColor('bicarbonate');
  const stripTop = cursor - 6;
  const stripHeight = 92;
  const middleWidth = 86;
  const sideWidth = (innerWidth - middleWidth) / 2;
  const middleX = innerX + sideWidth;
  const ratio = model.analysis.kh > 0
    ? `${(model.analysis.gh / model.analysis.kh).toFixed(1)} : 1`
    : model.analysis.gh > 0 ? '∞ : 1' : '—';
  defs += `<clipPath id="recipe-hardness-clip"><rect x="${innerX}" y="${stripTop}" width="${innerWidth}" height="${stripHeight}" rx="16"/></clipPath>`;
  defs += `<linearGradient id="recipe-gh-fill" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="${ghFrom}" stop-opacity="0.32"/><stop offset="1" stop-color="${ghTo}" stop-opacity="0.1"/></linearGradient>`;
  defs += `<linearGradient id="recipe-kh-fill" x1="1" y1="0" x2="0" y2="0.6"><stop offset="0" stop-color="${khColor}" stop-opacity="0.3"/><stop offset="1" stop-color="${khColor}" stop-opacity="0.06"/></linearGradient>`;
  svg += `<g clip-path="url(#recipe-hardness-clip)">`
    + `<rect x="${innerX}" y="${stripTop}" width="${sideWidth}" height="${stripHeight}" fill="#0d1624"/>`
    + `<rect x="${innerX}" y="${stripTop}" width="${sideWidth}" height="${stripHeight}" fill="url(#recipe-gh-fill)"/>`
    + `<rect x="${middleX}" y="${stripTop}" width="${middleWidth}" height="${stripHeight}" fill="#0b1222"/>`
    + `<rect x="${middleX + middleWidth}" y="${stripTop}" width="${sideWidth}" height="${stripHeight}" fill="#0d1624"/>`
    + `<rect x="${middleX + middleWidth}" y="${stripTop}" width="${sideWidth}" height="${stripHeight}" fill="url(#recipe-kh-fill)"/>`
    + `</g>`;
  svg += `<rect x="${innerX}" y="${stripTop}" width="${innerWidth}" height="${stripHeight}" rx="16" fill="none" stroke="#334155"/>`;
  svg += svgText(innerX + 16, stripTop + 24, 'GH', { fill: ghFrom, size: 11, weight: 800, letterSpacing: 1.8 });
  svg += svgText(innerX + 16, stripTop + 58, model.analysis.gh.toFixed(1), { fill: '#ffffff', size: 30, weight: 800 });
  svg += svgText(innerX + 16, stripTop + 78, 'hardness', { fill: '#94a3b8', size: 11, weight: 600 });
  svg += svgText(middleX + middleWidth / 2, stripTop + 40, 'GH : KH', { fill: muted, size: 9, weight: 700, letterSpacing: 1.2, anchor: 'middle' });
  svg += svgText(middleX + middleWidth / 2, stripTop + 62, ratio, { fill: '#ffffff', size: 17, weight: 800, anchor: 'middle' });
  svg += svgText(right - 16, stripTop + 24, 'KH', { fill: khColor, size: 11, weight: 800, letterSpacing: 1.8, anchor: 'end' });
  svg += svgText(right - 16, stripTop + 58, model.analysis.kh.toFixed(1), { fill: '#ffffff', size: 30, weight: 800, anchor: 'end' });
  svg += svgText(right - 16, stripTop + 78, 'buffer', { fill: '#94a3b8', size: 11, weight: 600, anchor: 'end' });
  cursor = stripTop + stripHeight + 24;
  svg += svgText(right, cursor, 'GH and KH in mg/L as CaCO₃', { fill: muted, size: 10, weight: 600, anchor: 'end' });
  const height = cursor - y + 22;
  return {
    svg: roundedRect(x, y, width, height, '#111c2b', '#2c3d52') + `<defs>${defs}</defs>` + svg,
    height,
  };
}

function renderQrSection(model: RecipeShareCardModel, x: number, y: number, width: number): { svg: string; height: number } {
  if (!model.qrDataUrl && !model.shareQrDataUrl) return { svg: '', height: 0 };
  const innerX = x + 22;
  const gap = 18;
  if (model.largeRecoveryQr && model.qrDataUrl) {
    const recoverySize = Math.min(760, width - 66 - gap - 220);
    const shareSize = 220;
    const height = 820;
    let svg = roundedRect(x, y, width, height, '#111a24', '#233346');
    const recoveryY = y + 24;
    svg += `<rect x="${innerX}" y="${recoveryY}" width="${recoverySize}" height="${recoverySize}" rx="4" fill="#ffffff"/>`;
    svg += `<image href="${escapeXml(model.qrDataUrl)}" x="${innerX}" y="${recoveryY}" width="${recoverySize}" height="${recoverySize}" preserveAspectRatio="xMidYMid meet"/>`;
    if (model.shareQrDataUrl) {
      const shareX = innerX + recoverySize + gap;
      const shareY = y + 220;
      svg += `<rect x="${shareX}" y="${shareY}" width="${shareSize}" height="${shareSize}" rx="4" fill="#ffffff"/>`;
      svg += `<image href="${escapeXml(model.shareQrDataUrl)}" x="${shareX}" y="${shareY}" width="${shareSize}" height="${shareSize}" preserveAspectRatio="xMidYMid meet"/>`;
      svg += svgText(shareX + shareSize / 2, shareY + shareSize + 22, 'SHARE LINK', {
        fill: '#47737a',
        size: 10,
        weight: 700,
        letterSpacing: 1.3,
        anchor: 'middle',
      });
    }
    return { svg, height };
  }
  const qrSize = Math.min(150, Math.max(126, Math.floor((width - 66 - gap) / 2)));
  const hasTwoQrs = Boolean(model.qrDataUrl && model.shareQrDataUrl);
  const height = qrSize + (hasTwoQrs ? 92 : 54);
  let svg = roundedRect(x, y, width, height, '#111a24', '#233346');
  const qrItems = [
    model.qrDataUrl
      ? { dataUrl: model.qrDataUrl, kind: 'app' as const }
      : null,
    model.shareQrDataUrl
      ? { dataUrl: model.shareQrDataUrl, kind: 'share' as const }
      : null,
  ].filter((item): item is { dataUrl: string; kind: 'app' | 'share' } => item !== null);
  qrItems.forEach((item, index) => {
    const cardWidth = qrSize + 24;
    const itemX = hasTwoQrs
      ? innerX + index * (cardWidth + gap)
      : x + (width - cardWidth) / 2;
    const cardY = y + 12;
    const qrX = itemX + 12;
    const qrY = cardY + 30;
    const cardHeight = qrSize + (hasTwoQrs ? 54 : 42);
    svg += roundedRect(itemX, cardY, cardWidth, cardHeight, '#182432', '#233346');
    if (item.kind === 'share') {
      svg += roundedRect(itemX + 12, cardY + 9, cardWidth - 24, 16, '#173c43', '#21585b');
      svg += svgText(itemX + cardWidth / 2, cardY + 21, 'SHARE LINK', {
        fill: '#47737a',
        size: 8,
        weight: 700,
        letterSpacing: 0.9,
        anchor: 'middle',
      });
    }
    svg += `<rect x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" rx="4" fill="#ffffff"/>`;
    svg += `<image href="${escapeXml(item.dataUrl)}" x="${qrX}" y="${qrY}" width="${qrSize}" height="${qrSize}" preserveAspectRatio="xMidYMid meet"/>`;
    if (item.kind === 'share') {
      svg += svgText(itemX + cardWidth / 2, cardY + cardHeight - 10, 'OPEN IN BROWSER', {
        fill: '#8a9ba8',
        size: 8,
        weight: 600,
        anchor: 'middle',
      });
    }
  });
  return { svg, height };
}

/**
 * Creates a content-only SVG. Its height is calculated from wrapped content,
 * so the same recipe has the same pixels regardless of browser viewport.
 */
export function buildRecipeShareCardSvg(input: RecipeShareCardInput): { svg: string; width: number; height: number } {
  const model = createRecipeShareCardModel(input);
  const contentWidth = RECIPE_SHARE_CARD_WIDTH - RECIPE_SHARE_CARD_PADDING * 2;
  const leftWidth = 690;
  const rightWidth = contentWidth - leftWidth - 28;
  const titleLines = wrapRecipeShareCardText(model.recipeName, 36);
  const headerHeight = Math.max(154, 90 + titleLines.length * 34);
  const top = RECIPE_SHARE_CARD_PADDING + headerHeight + 28;
  const water = renderWaterSection(model, RECIPE_SHARE_CARD_PADDING, top, leftWidth);
  const analysis = renderAnalysisSection(model, RECIPE_SHARE_CARD_PADDING + leftWidth + 28, top, rightWidth);
  const saltTop = top + water.height + 20;
  const salt = renderSaltSection(model, RECIPE_SHARE_CARD_PADDING, saltTop, leftWidth);
  const qrTop = top + analysis.height + 20;
  const qr = renderQrSection(
    model,
    model.largeRecoveryQr ? RECIPE_SHARE_CARD_PADDING : RECIPE_SHARE_CARD_PADDING + leftWidth + 28,
    qrTop,
    model.largeRecoveryQr ? contentWidth : rightWidth,
  );
  const finalTop = saltTop + salt.height + 20;
  const finalLines = wrapRecipeShareCardText(model.finalStep, 76);
  const finalHeight = Math.max(92, finalLines.length * 21 + 50);
  const contentBottom = Math.max(finalTop + finalHeight, qrTop + qr.height);
  const height = contentBottom + RECIPE_SHARE_CARD_PADDING;
  const headerX = RECIPE_SHARE_CARD_PADDING;
  let body = `<rect width="${RECIPE_SHARE_CARD_WIDTH}" height="${height}" fill="#070d19"/>`;
  body += `<rect x="0" y="0" width="${RECIPE_SHARE_CARD_WIDTH}" height="${RECIPE_SHARE_CARD_PADDING + headerHeight}" fill="#0b1322"/>`;
  body += `<circle cx="${RECIPE_SHARE_CARD_WIDTH - 95}" cy="82" r="66" fill="#1a6670" fill-opacity="0.2"/>`;
  body += `<circle cx="${RECIPE_SHARE_CARD_WIDTH - 140}" cy="30" r="35" fill="#55c9c5" fill-opacity="0.1"/>`;
  body += svgText(headerX, 62, 'WATERMANCER · COFFEE WATER RECIPE', {
    fill: '#77d8d7',
    size: 14,
    weight: 700,
    letterSpacing: 2.8,
  });
  body += titleLines.map((line, index) => svgText(
    headerX,
    102 + index * 34,
    line,
    { fill: '#f2fbfa', size: 31, weight: 700, family: 'Georgia, serif' },
  )).join('');
  body += svgText(headerX, 102 + titleLines.length * 34 + 6, model.batchLabel, { fill: '#a4c5cc', size: 14, weight: 600 });
  body += roundedRect(RECIPE_SHARE_CARD_WIDTH - RECIPE_SHARE_CARD_PADDING - 260, 44, 260, 72, '#111c2b', '#2c3d52');
  body += svgText(RECIPE_SHARE_CARD_WIDTH - RECIPE_SHARE_CARD_PADDING - 240, 69, 'ESTIMATED FINAL TDS', {
    fill: '#7c8ba1',
    size: 11,
    weight: 700,
    letterSpacing: 1.5,
  });
  body += svgText(RECIPE_SHARE_CARD_WIDTH - RECIPE_SHARE_CARD_PADDING - 240, 99, `${model.analysis.tds.toFixed(1)} ppm`, {
    fill: '#ffffff',
    size: 26,
    weight: 800,
  });
  body += water.svg + salt.svg + analysis.svg + qr.svg;
  body += roundedRect(RECIPE_SHARE_CARD_PADDING, finalTop, leftWidth, finalHeight, '#111c2b', '#2c3d52');
  body += sectionLabel(RECIPE_SHARE_CARD_PADDING + 26, finalTop + 31, 'Final · Verify and brew', '#7c8ba1');
  body += finalLines.map((line, index) => svgText(
    RECIPE_SHARE_CARD_PADDING + 26,
    finalTop + 58 + index * 21,
    line,
    { fill: '#e2e8f0', size: 14, weight: 600 },
  )).join('');
  if (model.tdsTarget > 0) {
    body += svgText(RECIPE_SHARE_CARD_PADDING + leftWidth - 26, finalTop + 31, `${model.tdsTarget.toFixed(1)} ppm target`, {
      fill: '#ffffff',
      size: 13,
      weight: 800,
      anchor: 'end',
    });
  }
  body += svgText(RECIPE_SHARE_CARD_WIDTH / 2, height - 20, 'mg/L = ppm · Mix carefully and adjust extraction to taste', {
    fill: '#6c929d',
    size: 11,
    weight: 600,
    anchor: 'middle',
    letterSpacing: 0.5,
  });
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${RECIPE_SHARE_CARD_WIDTH}" height="${height}" viewBox="0 0 ${RECIPE_SHARE_CARD_WIDTH} ${height}" text-rendering="geometricPrecision" shape-rendering="geometricPrecision">${body}</svg>`,
    width: RECIPE_SHARE_CARD_WIDTH,
    height,
  };
}

export async function rasterizeRecipeShareCard(
  svg: string,
  width: number,
  height: number,
  format: 'png' | 'jpeg' = 'png',
  pixelRatio = 2,
): Promise<Blob> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Recipe card images can only be created in a browser.');
  }
  const safeRatio = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 2;
  const embeddedImageUrls = [...svg.matchAll(/<image href="([^"]+)"/g)].map(match => match[1]);
  await Promise.all(embeddedImageUrls.map(src => new Promise<void>((resolve, reject) => {
    const embedded = new Image();
    embedded.onload = () => resolve();
    embedded.onerror = () => reject(new Error('Could not decode an embedded recipe-card image.'));
    embedded.src = src;
  })));
  const sourceBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const sourceUrl = URL.createObjectURL(sourceBlob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not decode the recipe share card.'));
      element.src = sourceUrl;
    });
    // Chromium can fire the outer SVG load event before nested data-URI QR
    // images have painted. Give those embedded images a frame to settle before
    // rasterizing the card.
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * safeRatio);
    canvas.height = Math.ceil(height * safeRatio);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create the recipe share card canvas.');
    context.scale(safeRatio, safeRatio);
    context.fillStyle = '#070d19';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the recipe share card.'));
      }, `image/${format}`, format === 'jpeg' ? 0.95 : undefined);
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}