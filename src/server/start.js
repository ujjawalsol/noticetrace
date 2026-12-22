import express from 'express';
import { createServer } from 'node:http';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadRelease } from './release.js';

const devMode = process.argv.includes('--dev');
process.env.NODE_ENV = devMode ? 'development' : 'production';
const port = process.env.PORT ?? '3000';
const host = process.env.HOST ?? '127.0.0.1';
if (!/^\d+$/.test(port) || Number(port) > 65535 || !host.trim()) {
  throw new Error('Set a nonempty HOST and an integer PORT between 0 and 65535.');
}

const release = await loadRelease({
  mode: process.env.REGISTRY_MODE,
  hosts: (process.env.PUBLISHER_HOSTS ?? '').split(',').map(host => host.trim()),
}).catch(() => {
  console.error('Registry unavailable. Check the release, mode and publisher configuration.');
  return null;
});

const app = createApp(release);
const english = import.meta.resolve('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz');
app.get('/ocr/eng.traineddata.gz', (_req, res) => res.sendFile(fileURLToPath(english)));
const server = createServer(app);
if (devMode) {
  const vite = await import('vite');
  const dev = await vite.createServer({ server: { middlewareMode: true, ws: { server } } });
  app.use(dev.middlewares);
} else {
  const dist = new URL('../../dist/', import.meta.url);
  await Promise.all([new URL('index.html', dist), new URL('assets/', dist), new URL(english)]
    .map(path => access(path))).catch(() => {
    throw new Error('Production files missing. Install dependencies and run npm run build before starting.');
  });
  app.use(express.static(fileURLToPath(dist), { dotfiles: 'ignore', redirect: false }));
}

server.listen(Number(port), host, () => {
  console.log('NoticeTrace listening at http://' + host + ':' + server.address().port);
});
