import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { watermancerOffline } from './pwa/build';
import { bootIons } from './pwa/bootIons';

// Optional overrides: PORT (dev server, default 3000) and BASE_PATH (default '/').
const rawPort = process.env.PORT;
const port = rawPort ? Number(rawPort) : 3000;
const basePath = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base: basePath,
  css: {
    postcss: {
      plugins: [
        (await import('tailwindcss')).default,
        (await import('autoprefixer')).default,
      ],
    },
  },
  plugins: [react(), bootIons(), basePath === '/' && watermancerOffline()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@assets': path.resolve(import.meta.dirname, '..', '..', 'assets'),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    // Avoid reloading the first time the text reader or the tasting form opens.
    include: ['onnxruntime-web/wasm', 'jsqr', 'zod/v4'],
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('html2canvas')) return 'html2canvas';
          if (id.includes('react-icons')) return 'icons';
          if (id.includes('lucide-react')) return 'icons';
          if (id.includes('react-dom') || id.includes('/react/')) return 'react';
        },
      },
    },
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
