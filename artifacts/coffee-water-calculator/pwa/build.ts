import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

// Only the hosted site gets a worker. Desktop builds use relative file URLs.
export function watermancerOffline(): Plugin {
  return {
    name: 'watermancer-offline',
    apply: 'build',
    enforce: 'post',
    writeBundle({ dir }, bundle) {
      if (!dir) throw new Error('Missing site output directory');
      const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry);
      if (!entry) throw new Error('Missing site entry point');

      const source = readFileSync(join(import.meta.dirname, 'worker.js'), 'utf8');
      const version = createHash('sha256').update(source);
      const shell: string[] = [];
      const reader: string[] = [];
      const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .map(file => file.replaceAll('\\', '/')).sort();
      for (const file of files) {
        if (!/^(index\.html|manifest\.webmanifest|watermancer-(192|512)\.png|watermancer-guide\/.+\.(jpg|png)|assets\/.+\.(js|css|wasm|onnx|png|jpg|gif|webp|svg|woff2?))$/.test(file)) continue;
        // The photo text reader stays on demand, including its worker and models.
        const optional = /\.(wasm|onnx)$|\/textReader\.worker-/.test(file);
        (optional ? reader : shell).push('/' + file);
        version.update(file);
        // Vite already fingerprints generated assets. Include changes to non-hashed public files too.
        if (!file.startsWith('assets/')) version.update(readFileSync(join(dir, file)));
      }
      const build = { version: version.digest('hex').slice(0, 20), entry: '/' + entry.fileName, shell, reader };
      writeFileSync(join(dir, 'sw.js'), `const BUILD = ${JSON.stringify(build)};\n${source}`);
    },
  };
}
