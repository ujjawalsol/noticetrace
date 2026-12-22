// Run from the built repository or extracted demo archive with production dependencies.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { readdir } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { verifyRow } from '../src/domain/verify.js';

const server = spawn(process.execPath, ['src/server/start.js'], {
  env: { ...process.env, REGISTRY_MODE: 'demo', PUBLIC_ORIGIN: '', HOST: '127.0.0.1', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const lines = createInterface({ input: server.stdout });
try {
  const [line] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
  const origin = line.match(/http:\/\/127\.0\.0\.1:\d+$/)?.[0];
  assert.ok(origin, 'Expected loopback listener');
  async function get(path, status = 200) {
    const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-powered-by'), null);
    return response;
  }
  const health = await get('/healthz');
  assert.deepEqual(await health.json(), { status: 'ok' });
  assert.equal(health.headers.get('cache-control'), 'no-store');
  const home = await get('/');
  assert.equal(home.headers.get('referrer-policy'), 'no-referrer');
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  const html = await home.text();
  assert.match(html, /src="\/assets\/[^"]+\.js"/);
  assert.match(html, /href="\/assets\/[^"]+\.css"/);
  assert.match(html, /<meta name="description"/);
  assert.doesNotMatch(html, /rel="canonical"/);
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(schema['@type'], 'WebApplication');
  assert.match(html, /What is NoticeTrace/);
  assert.match(await (await get('/robots.txt')).text(), /Allow: \//);
  await get('/sitemap.xml', 404);
  await get('/assets/share.jpg');
  for (const [, path] of html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)) await get(path);
  for (const asset of await readdir('dist/assets')) {
    const response = await get('/assets/' + asset);
    assert.ok(Number(response.headers.get('content-length')) > 0);
    if (/\.m?js$/.test(asset)) assert.match(response.headers.get('content-type'), /javascript/);
    await response.body.cancel();
  }
  const english = await get('/ocr/eng.traineddata.gz');
  assert.ok(Number(english.headers.get('content-length')) > 0);
  await english.body.cancel();
  for (const path of ['/package.json', '/src/server/start.js', '/registry/demo/B.pdf', '/.env', '/api/unknown']) {
    await get(path, 404);
  }
  const payload = await (await get('/api/v1/registry')).json();
  const { registry } = payload;
  assert.equal(registry.mode, 'demo');
  assert.match(await (await get(registry.indexUrl)).text(), /Demo data/);
  for (const notice of registry.notices) {
    const pdf = await get(notice.documentUrl);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.equal(createHash('sha256').update(new Uint8Array(await pdf.arrayBuffer())).digest('hex'), notice.snapshot.sha256);
  }
  // Independent synthetic transcriptions, never sent to the server.
  const values = { publisher: 'Demo Institute', session: 'March 2030', programme: 'Demo Arts',
    semester: 'II', paperCode: 'P01', dateText: '14 March 2030', startText: '11:00 AM' };
  const fields = Object.fromEntries(Object.entries(values).map(([name, value]) =>
    [name, { value, region: 'row', review: 'confirmed' }]));
  const compare = () => verifyRow({ fields, alignment: 'confirmed' }, payload);
  assert.equal(compare().outcome, 'LATEST');
  fields.startText.value = '01:00 PM';
  assert.equal(compare().outcome, 'DIFFERENT');
  fields.dateText.value = '12 March 2030';
  fields.startText.value = '09:00 AM';
  assert.equal(compare().outcome, 'EARLIER');
  fields.publisher.review = 'pending';
  assert.equal(compare().outcome, 'INSUFFICIENT');
  console.log('Demo readiness, static files, OCR data, private paths, checked PDFs and four outcomes passed.');
} finally {
  lines.close();
  server.kill();
}
