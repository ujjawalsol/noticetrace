// Run after a local build. Compare the deployed public files and API with the
// checked checkout. No credentials, student data or deployment mutations.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { loadRelease } from '../src/server/release.js';
import { verifyRow } from '../src/domain/verify.js';
import { review } from '../tests/fixtures.js';

const local = 'http://127.0.0.1:8787';
const origin = process.argv[2] ?? local;
if (origin !== local && !/^https:\/\/noticetrace\.[a-z0-9-]+\.workers\.dev$/.test(origin)) {
  throw new Error('Expected NoticeTrace Worker origin');
}
async function request(path, status = 200, method = 'GET') {
  const response = await fetch(origin + path, { method, redirect: 'manual', signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, status, path + ' ' + response.status);
  return response;
}
const home = await request('/');
assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
assert.equal(home.headers.get('referrer-policy'), 'no-referrer');
assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
const html = await home.text();
assert.ok(html.includes('NoticeTrace'));
const robots = await (await request('/robots.txt')).text();
assert.match(robots, /Allow: \//);
const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
const expected = 'https://noticetrace.ujjawalsol.workers.dev/';
assert.equal(canonical, expected);
if (origin !== local) assert.equal(origin + '/', expected);
assert.ok(html.includes(`property="og:url" content="${expected}"`));
assert.ok(html.includes(`property="og:image" content="${expected}assets/share.jpg"`));
assert.ok(robots.includes('Sitemap: ' + expected + 'sitemap.xml'));
assert.ok((await (await request('/sitemap.xml')).text()).includes('<loc>' + expected + '</loc>'));
const { registry } = await loadRelease();
const api = await request('/api/v1/registry');
assert.match(api.headers.get('cache-control'), /no-store/);
const data = await api.json();
assert.deepEqual(data.registry, registry);
assert.ok(Math.abs(Date.now() - Date.parse(data.evaluatedAt)) < 60000);
assert.deepEqual(await (await request('/healthz')).json(), { status: 'ok' });
const index = await (await request(registry.indexUrl)).text();
assert.match(index, /Demo data/);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
for (const { documentUrl, snapshot } of registry.notices) {
  assert.ok(index.includes(documentUrl));
  const pdf = await request(documentUrl);
  assert.match(pdf.headers.get('content-type'), /application\/pdf/);
  assert.equal(hash(new Uint8Array(await pdf.arrayBuffer())), snapshot.sha256);
  assert.equal((await (await request(documentUrl, 200, 'HEAD')).text()).length, 0);
}
for (const [fields, outcome] of [
  [{}, 'LATEST'], [{ dateText: '12 March 2030', startText: '09:00 AM' }, 'EARLIER'],
  [{ startText: '01:00 PM' }, 'DIFFERENT'], [{ semester: '' }, 'INSUFFICIENT'],
]) assert.equal(verifyRow(review(fields), data).outcome, outcome);

const base = new URL('./.build/public/', import.meta.url);
for (const path of ['ocr/eng.traineddata.gz', ...(await readdir(new URL('assets/', base))).map(name => 'assets/' + name)]) {
  const file = await request('/' + path);
  if (/\.m?js$/.test(path)) assert.match(file.headers.get('content-type'), /javascript/);
  assert.equal(hash(new Uint8Array(await file.arrayBuffer())), hash(await readFile(new URL(path, base))), path);
}
for (const path of ['/package.json', '/.env', '/registry/demo/B.pdf', '/src/server/start.js', '/_headers']) {
  await request(path, 404);
}
for (const [path, code] of [
  ['/api/missing', 'NOT_FOUND'], ['/api/v1/releases/old/index', 'INDEX_NOT_FOUND'],
  ['/api/v1/releases/old/snapshots/B', 'SNAPSHOT_NOT_FOUND'],
]) assert.equal((await (await request(path, 404)).json()).error.code, code);
const post = await request('/api/v1/registry', 405, 'POST');
assert.equal(post.headers.get('allow'), 'GET, HEAD');
assert.equal((await post.json()).error.code, 'METHOD_NOT_ALLOWED');
console.log('Worker smoke passed:', origin, 'metadata, health, registry, citations, four outcomes, asset digests, private paths and errors');
