import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import jsQR from 'jsqr';
import detectUrl from './textReaderModels/detect.onnx?url';
import letters from './textReaderModels/letters.json';
import recognizeUrl from './textReaderModels/recognize.onnx?url';
import { readPixels, type Pixels, type ReadLine, type Tensor, type TextNetworks } from './textReaderCore';

export interface TextReaderRequest { id: number; image: Pixels }

export type TextReaderResponse =
  | { id: number; type: 'progress'; done: number }
  | { id: number; type: 'result'; lines: ReadLine[]; codes: string[] }
  | { id: number; type: 'error'; message: string };

const post = (message: TextReaderResponse) => self.postMessage(message);

let networks: Promise<TextNetworks> | null = null;

async function load(url: string): Promise<(input: Tensor) => Promise<Tensor>> {
  const response = await fetch(url);
  if (!response.ok) throw new Error('The text reader could not be loaded.');
  const session = await ort.InferenceSession.create(new Uint8Array(await response.arrayBuffer()), {
    executionProviders: ['wasm'],
    logSeverityLevel: 3,
  });
  return async input => {
    const output = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input.data, input.dims) });
    const first = output[session.outputNames[0]];
    return { data: first.data as Float32Array, dims: first.dims };
  };
}

function loadNetworks(): Promise<TextNetworks> {
  networks ??= (async () => {
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href };
    const detect = await load(detectUrl);
    const recognize = await load(recognizeUrl);
    return { detect, recognize, letters };
  })().catch(error => {
    networks = null;
    throw error;
  });
  return networks;
}

/**
 * Older Watermancer cards carry the whole recipe in a QR code. A small one on a
 * large card only shows up from close by, which is slow, so that is kept for
 * cards whose text says there is a code.
 */
function readCodes({ data, width, height }: Pixels, labelled: boolean): string[] {
  const found = new Set<string>();
  const scan = (x: number, y: number, w: number, h: number) => {
    const part = new Uint8ClampedArray(w * h * 4);
    for (let row = 0; row < h; row += 1) {
      part.set(data.subarray(((y + row) * width + x) * 4, ((y + row) * width + x + w) * 4), row * w * 4);
    }
    const code = jsQR(part, w, h, { inversionAttempts: 'attemptBoth' });
    if (code?.data) found.add(code.data);
  };
  scan(0, 0, width, height);
  if (found.size || !labelled) return [...found];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const x = Math.max(0, Math.floor(((column - 0.1) * width) / 3));
      const y = Math.max(0, Math.floor(((row - 0.1) * height) / 3));
      scan(x, y, Math.min(width - x, Math.ceil(width * 0.4)), Math.min(height - y, Math.ceil(height * 0.4)));
    }
  }
  return [...found];
}

self.onmessage = async ({ data: { id, image } }: MessageEvent<TextReaderRequest>) => {
  try {
    const lines = await readPixels(image, await loadNetworks(), (done, total) => {
      if (done % 4 === 0 || done === total) post({ id, type: 'progress', done: done / total });
    });
    const says = (words: RegExp) => lines.some(line => words.test(line.text));
    const codes = says(/watermancer/i) ? readCodes(image, says(/share link|open in browser|\bscan\b/i)) : [];
    post({ id, type: 'result', lines, codes });
  } catch (error) {
    post({ id, type: 'error', message: error instanceof Error ? error.message : 'The picture could not be read.' });
  }
};
