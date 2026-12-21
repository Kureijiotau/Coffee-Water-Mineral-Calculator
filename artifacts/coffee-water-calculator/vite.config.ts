import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { watermancerOffline } from './pwa/build';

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
  plugins: [react(), basePath === '/' && watermancerOffline()],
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
    // Only the text reader's worker uses these. Found late, they make the dev server reload the page.
    include: ['onnxruntime-web/wasm', 'jsqr'],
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
