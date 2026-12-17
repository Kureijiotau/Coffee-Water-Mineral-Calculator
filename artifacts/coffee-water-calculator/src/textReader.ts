import type { Pixels, ReadLine } from './textReaderCore';
import type { TextReaderRequest, TextReaderResponse } from './textReader.worker';

/**
 * Reads the text in a picture without sending it anywhere. The reader itself
 * is fetched the first time someone needs it and shut down soon after, so it
 * costs nothing while the calculator is in use.
 */

export interface PictureReading {
  lines: ReadLine[];
  /** QR codes found on a Watermancer card. */
  codes: string[];
}

const MAX_AREA = 7_000_000;
const SMALL_SIDE = 1100;
const IDLE_MS = 60_000;

let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
let nextId = 0;

function stopReader(): void {
  clearTimeout(idleTimer);
  worker?.terminate();
  worker = null;
}

async function pixelsOf(picture: Blob): Promise<Pixels> {
  const url = URL.createObjectURL(picture);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const { naturalWidth, naturalHeight } = image;
    if (!naturalWidth || !naturalHeight) throw new Error('The picture is empty.');
    // Huge photos gain nothing from their size; tiny screenshots read better enlarged.
    const scale = Math.max(naturalWidth, naturalHeight) < SMALL_SIDE
      ? 2
      : Math.min(1, Math.sqrt(MAX_AREA / (naturalWidth * naturalHeight)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(naturalHeight * scale));
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot open the picture.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
    return { data, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readPicture(
  picture: Blob,
  onProgress?: (done: number) => void,
  signal?: AbortSignal,
): Promise<PictureReading> {
  const image = await pixelsOf(picture);
  signal?.throwIfAborted();
  clearTimeout(idleTimer);
  worker ??= new Worker(new URL('./textReader.worker.ts', import.meta.url), { type: 'module' });
  const reader = worker;
  const id = ++nextId;
  try {
    return await new Promise<PictureReading>((resolve, reject) => {
      const onMessage = ({ data }: MessageEvent<TextReaderResponse>) => {
        if (data.id !== id) return;
        if (data.type === 'progress') { onProgress?.(data.done); return; }
        reader.removeEventListener('message', onMessage);
        if (data.type === 'result') resolve({ lines: data.lines, codes: data.codes });
        else reject(new Error(data.message));
      };
      reader.addEventListener('message', onMessage);
      reader.addEventListener('error', () => {
        if (worker === reader) stopReader();
        reject(new Error('The text reader could not start.'));
      }, { once: true });
      signal?.addEventListener('abort', () => {
        // A reading cannot be interrupted halfway, so let the whole reader go.
        if (worker === reader) stopReader();
        reject(signal.reason);
      }, { once: true });
      const request: TextReaderRequest = { id, image };
      reader.postMessage(request, [image.data.buffer]);
    });
  } finally {
    if (worker === reader) idleTimer = setTimeout(stopReader, IDLE_MS);
  }
}
