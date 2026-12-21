import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { loadRelease } from './release.js';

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
if (process.argv.includes('--dev')) {
  const vite = await import('vite');
  const dev = await vite.createServer({ server: { middlewareMode: true, ws: { server } } });
  app.use(dev.middlewares);
} else {
  app.use(express.static(fileURLToPath(new URL('../../dist/', import.meta.url))));
}

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
server.listen(port, host, () => {
  console.log('NoticeTrace listening at http://' + host + ':' + server.address().port);
});
