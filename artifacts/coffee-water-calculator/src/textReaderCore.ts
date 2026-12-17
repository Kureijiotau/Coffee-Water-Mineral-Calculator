/**
 * Reads printed and neatly written text out of a picture, on the user's own
 * device. Two small PaddleOCR networks do the seeing: one marks where the text
 * lines are, the other turns each line into letters. This file holds the plain
 * pixel and geometry work around them, so it runs in a worker, on the page or
 * in a test alike.
 */

export interface Pixels {
  /** RGBA, row by row. */
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface Point { x: number; y: number }

/** One line of text found in a picture. */
export interface ReadLine {
  text: string;
  /** 0 to 1: how sure the reader is of the letters. */
  score: number;
  /** Corners clockwise from the top left, in the picture's own pixels. */
  quad: [Point, Point, Point, Point];
}

export interface Tensor { data: Float32Array; dims: readonly number[] }

export interface TextNetworks {
  /** Text-line finder: [1, 3, h, w] in, [1, 1, h, w] of 0..1 out. */
  detect: (input: Tensor) => Promise<Tensor>;
  /** Letter reader: [1, 3, 48, w] in, [1, steps, letters] of 0..1 out. */
  recognize: (input: Tensor) => Promise<Tensor>;
  /** The reader's letters, in network order, without the blank or the space. */
  letters: readonly string[];
}

const LINE_HEIGHT = 48;
const MIN_LINE_WIDTH = 160;
const MAX_LINE_WIDTH = 2400;
const DETECT_MAX_AREA = 2_200_000;
const PIXEL_THRESHOLD = 0.25;
const BOX_THRESHOLD = 0.45;
const GROW_RATIO = 1.5;
const MIN_LINE_SCORE = 0.4;
const MAX_LINES = 400;

function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value;
}

/** A smaller copy whose every pixel averages the ones it replaces. */
export function shrink(image: Pixels, width: number, height: number): Pixels {
  if (width >= image.width && height >= image.height) return image;
  const data = new Uint8ClampedArray(width * height * 4);
  const stepX = image.width / width;
  const stepY = image.height / height;
  for (let y = 0; y < height; y += 1) {
    const top = Math.floor(y * stepY);
    const bottom = Math.max(top + 1, Math.min(image.height, Math.floor((y + 1) * stepY)));
    for (let x = 0; x < width; x += 1) {
      const left = Math.floor(x * stepX);
      const right = Math.max(left + 1, Math.min(image.width, Math.floor((x + 1) * stepX)));
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = top; sy < bottom; sy += 1) {
        let offset = (sy * image.width + left) * 4;
        for (let sx = left; sx < right; sx += 1) {
          r += image.data[offset];
          g += image.data[offset + 1];
          b += image.data[offset + 2];
          offset += 4;
        }
      }
      const count = (bottom - top) * (right - left);
      const target = (y * width + x) * 4;
      data[target] = r / count;
      data[target + 1] = g / count;
      data[target + 2] = b / count;
      data[target + 3] = 255;
    }
  }
  return { data, width, height };
}

/** The size the line finder sees: sides in steps of 32, the area capped. */
export function detectSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, Math.sqrt(DETECT_MAX_AREA / (width * height)));
  const step = (side: number) => Math.max(32, Math.round((side * scale) / 32) * 32);
  return { width: step(width), height: step(height) };
}

function detectInput(image: Pixels, width: number, height: number): Tensor {
  const mean = [0.406, 0.456, 0.485];
  const spread = [0.225, 0.224, 0.229];
  const area = width * height;
  const data = new Float32Array(area * 3);
  const small = shrink(image, width, height);
  const scaleX = small.width / width;
  const scaleY = small.height / height;
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(small.height - 1, Math.floor((y + 0.5) * scaleY));
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(small.width - 1, Math.floor((x + 0.5) * scaleX));
      const source = (sy * small.width + sx) * 4;
      const target = y * width + x;
      // The networks were trained on blue, green, red.
      for (let channel = 0; channel < 3; channel += 1) {
        data[channel * area + target] = (small.data[source + 2 - channel] / 255 - mean[channel]) / spread[channel];
      }
    }
  }
  return { data, dims: [1, 3, height, width] };
}

function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const half = (list: Point[]) => {
    const hull: Point[] = [];
    for (const point of list) {
      while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= 0) hull.pop();
      hull.push(point);
    }
    hull.pop();
    return hull;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

interface Box { center: Point; width: number; height: number; angle: number }

/** The tightest rectangle around the points, leaning as the text leans. */
function tightestBox(points: Point[]): Box | null {
  const hull = convexHull(points);
  if (hull.length < 3) return null;
  let best: (Box & { area: number }) | null = null;
  for (let index = 0; index < hull.length; index += 1) {
    const a = hull[index];
    const b = hull[(index + 1) % hull.length];
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const point of hull) {
      const u = point.x * cos + point.y * sin;
      const v = -point.x * sin + point.y * cos;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const width = maxU - minU;
    const height = maxV - minV;
    const area = width * height;
    if (best && area >= best.area) continue;
    const u = (minU + maxU) / 2;
    const v = (minV + maxV) / 2;
    best = { area, width, height, angle, center: { x: u * cos - v * sin, y: u * sin + v * cos } };
  }
  if (!best) return null;
  // Turn the box so that its width runs along the reading direction.
  let { width, height, angle } = best;
  while (angle > Math.PI / 4) { angle -= Math.PI / 2; [width, height] = [height, width]; }
  while (angle <= -Math.PI / 4) { angle += Math.PI / 2; [width, height] = [height, width]; }
  return { center: best.center, width, height, angle };
}

function corners(box: Box, scaleX: number, scaleY: number): ReadLine['quad'] {
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);
  const at = (u: number, v: number): Point => ({
    x: (box.center.x + u * cos - v * sin) * scaleX,
    y: (box.center.y + u * sin + v * cos) * scaleY,
  });
  const w = box.width / 2;
  const h = box.height / 2;
  return [at(-w, -h), at(w, -h), at(w, h), at(-w, h)];
}

/** Turns the finder's map of "this pixel is text" into one box per text line. */
export function findLines(map: Float32Array, width: number, height: number, scaleX: number, scaleY: number): ReadLine['quad'][] {
  const seen = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const quads: ReadLine['quad'][] = [];
  for (let start = 0; start < map.length; start += 1) {
    if (seen[start] || map[start] < PIXEL_THRESHOLD) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    let count = 0;
    let total = 0;
    const edge: Point[] = [];
    while (top > 0) {
      const at = stack[--top];
      const x = at % width;
      const y = (at - x) / width;
      count += 1;
      total += map[at];
      let outline = false;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) { outline = true; continue; }
          const next = ny * width + nx;
          if (map[next] < PIXEL_THRESHOLD) { outline = true; continue; }
          if (!seen[next]) { seen[next] = 1; stack[top++] = next; }
        }
      }
      if (outline) edge.push({ x: x + 0.5, y: y + 0.5 });
    }
    if (count < 12 || total / count < BOX_THRESHOLD) continue;
    const box = tightestBox(edge);
    if (!box || Math.min(box.width, box.height) < 2) continue;
    // The finder marks a thin core of each line; grow it back to full letters.
    const grow = (box.width * box.height * GROW_RATIO) / (2 * (box.width + box.height));
    quads.push(corners({ ...box, width: box.width + grow * 2, height: box.height + grow * 2 }, scaleX, scaleY));
  }
  return quads;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Cuts one line out of the picture, straightened and 48 pixels tall. */
function lineInput(image: Pixels, quad: ReadLine['quad']): Tensor | null {
  const lineWidth = distance(quad[0], quad[1]);
  const lineHeight = distance(quad[0], quad[3]);
  if (lineWidth < 4 || lineHeight < 4) return null;
  const textWidth = clamp(Math.round((lineWidth / lineHeight) * LINE_HEIGHT), 8, MAX_LINE_WIDTH);
  const width = Math.max(MIN_LINE_WIDTH, Math.ceil(textWidth / 8) * 8);
  const area = width * LINE_HEIGHT;
  const data = new Float32Array(area * 3);
  // Average a small patch per pixel, so shrinking big text does not shred it.
  const samples = clamp(Math.round(lineHeight / LINE_HEIGHT), 1, 4);
  const [tl, tr, , bl] = quad;
  const across = { x: (tr.x - tl.x) / textWidth, y: (tr.y - tl.y) / textWidth };
  const down = { x: (bl.x - tl.x) / LINE_HEIGHT, y: (bl.y - tl.y) / LINE_HEIGHT };
  for (let row = 0; row < LINE_HEIGHT; row += 1) {
    for (let column = 0; column < textWidth; column += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = 0; j < samples; j += 1) {
        for (let i = 0; i < samples; i += 1) {
          const u = column + (i + 0.5) / samples;
          const v = row + (j + 0.5) / samples;
          const x = clamp(tl.x + across.x * u + down.x * v - 0.5, 0, image.width - 1);
          const y = clamp(tl.y + across.y * u + down.y * v - 0.5, 0, image.height - 1);
          const x0 = Math.floor(x);
          const y0 = Math.floor(y);
          const x1 = Math.min(x0 + 1, image.width - 1);
          const y1 = Math.min(y0 + 1, image.height - 1);
          const fx = x - x0;
          const fy = y - y0;
          const a = (y0 * image.width + x0) * 4;
          const c = (y0 * image.width + x1) * 4;
          const d = (y1 * image.width + x0) * 4;
          const e = (y1 * image.width + x1) * 4;
          const wa = (1 - fx) * (1 - fy);
          const wc = fx * (1 - fy);
          const wd = (1 - fx) * fy;
          const we = fx * fy;
          r += image.data[a] * wa + image.data[c] * wc + image.data[d] * wd + image.data[e] * we;
          g += image.data[a + 1] * wa + image.data[c + 1] * wc + image.data[d + 1] * wd + image.data[e + 1] * we;
          b += image.data[a + 2] * wa + image.data[c + 2] * wc + image.data[d + 2] * wd + image.data[e + 2] * we;
        }
      }
      const scale = 1 / (samples * samples * 127.5);
      const target = row * width + column;
      data[target] = b * scale - 1;
      data[area + target] = g * scale - 1;
      data[area * 2 + target] = r * scale - 1;
    }
  }
  return { data, dims: [1, 3, LINE_HEIGHT, width] };
}

// The networks also know thousands of Chinese characters. Recipes here are in
// Latin letters, so only those, Greek and the usual signs may be answered.
const READABLE = /^[\u0020-\u024f\u0370-\u03ff\u2000-\u22ff]$/;
const readableCache = new WeakMap<readonly string[], Uint8Array>();

function readable(letters: readonly string[], classes: number): Uint8Array {
  let allowed = readableCache.get(letters);
  if (!allowed || allowed.length !== classes) {
    // Place 0 is the blank; the places after the last letter are the space.
    allowed = Uint8Array.from({ length: classes }, (_, index) => (
      index === 0 || index > letters.length || READABLE.test(letters[index - 1]) ? 1 : 0
    ));
    readableCache.set(letters, allowed);
  }
  return allowed;
}

/** The reader names one letter per step, with blanks between repeats. */
export function decodeLetters(output: Tensor, letters: readonly string[]): { text: string; score: number } {
  const [, steps, classes] = output.dims;
  const allowed = readable(letters, classes);
  let text = '';
  let total = 0;
  let count = 0;
  let previous = 0;
  for (let step = 0; step < steps; step += 1) {
    let best = 0;
    let bestValue = -Infinity;
    const offset = step * classes;
    for (let index = 0; index < classes; index += 1) {
      if (!allowed[index]) continue;
      const value = output.data[offset + index];
      if (value > bestValue) { bestValue = value; best = index; }
    }
    if (best !== 0 && best !== previous) {
      text += best - 1 < letters.length ? letters[best - 1] : ' ';
      total += bestValue;
      count += 1;
    }
    previous = best;
  }
  return { text: text.replace(/\s+/g, ' ').trim(), score: count ? total / count : 0 };
}

/** Reads every text line in the picture, top to bottom. */
export async function readPixels(
  image: Pixels,
  networks: TextNetworks,
  onProgress?: (done: number, total: number) => void,
): Promise<ReadLine[]> {
  const size = detectSize(image.width, image.height);
  const found = await networks.detect(detectInput(image, size.width, size.height));
  const quads = findLines(found.data, size.width, size.height, image.width / size.width, image.height / size.height)
    .sort((a, b) => a[0].y - b[0].y || a[0].x - b[0].x)
    .slice(0, MAX_LINES);
  const lines: ReadLine[] = [];
  for (let index = 0; index < quads.length; index += 1) {
    const input = lineInput(image, quads[index]);
    if (input) {
      const { text, score } = decodeLetters(await networks.recognize(input), networks.letters);
      if (text && score >= MIN_LINE_SCORE) lines.push({ text, score, quad: quads[index] });
    }
    onProgress?.(index + 1, quads.length);
  }
  return lines;
}
