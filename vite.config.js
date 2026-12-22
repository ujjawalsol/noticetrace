import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Generate sidecars only for build artifacts. Never compress user files or OCR gzip data.
function compressAssets() {
  return {
    name: 'noticetrace-brotli',
    apply: 'build',
    async writeBundle({ dir }) {
      const assets = join(dir, 'assets');
      for (const name of await readdir(assets)) {
        if (!/\.(?:m?js|css)$/.test(name)) continue;
        const path = join(assets, name);
        const bytes = await readFile(path);
        const encoded = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
        await writeFile(path + '.br', encoded);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), compressAssets()],
  optimizeDeps: { include: ['pdfjs-dist', 'tesseract.js'] },
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/registry/**', '**/src/server/**'] },
  },
});
