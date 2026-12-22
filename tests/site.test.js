import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync } from 'node:zlib';
import { createApp } from '../src/server/app.js';
import { siteMetadata, serveSite } from '../src/server/site.js';

const html = '<!doctype html><html><head></head><body></body></html>';

test('an unconfigured demo advertises no invented canonical, sitemap or sharing host', () => {
  assert.deepEqual(siteMetadata(html), { html, robots: 'User-agent: *\nAllow: /\n', sitemap: null });
});

test('invalid deployment origins cannot inject paths or markup into discovery metadata', () => {
  for (const bad of ['http://demo.invalid', 'https://user@demo.invalid', 'https://demo.invalid/sub',
    'https://demo.invalid?x', 'https://demo.invalid#top', 'https://demo.invalid"><script>']) {
    assert.throws(() => siteMetadata(html, bad), /PUBLIC_ORIGIN/);
  }
});

test('discovery routes use one configured HTTPS origin and only fingerprinted bundles are immutable', async t => {
  const root = await mkdtemp(join(tmpdir(), 'notice-site-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const assets = join(root, 'assets');
  await mkdir(assets);
  await writeFile(join(root, 'index.html'), html);
  const file = 'app-aBcd1234.js';
  const js = 'console.log("synthetic");';
  await writeFile(join(assets, file), js);
  await writeFile(join(assets, file + '.br'), brotliCompressSync(js));
  await writeFile(join(assets, 'mark.svg'), '<svg/>');
  const app = createApp(null);
  await serveSite(app, pathToFileURL(root + '/'), 'https://Demo.invalid/');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const get = (path, headers) => fetch('http://127.0.0.1:' + server.address().port + path, { headers });
  const home = await (await get('/', { 'X-Forwarded-Host': 'other.invalid' })).text();
  assert.match(home, /rel="canonical" href="https:\/\/demo\.invalid\/"/);
  assert.match(home, /og:image" content="https:\/\/demo\.invalid\/assets\/share\.jpg"/);
  assert.doesNotMatch(home, /other\.invalid/);
  assert.equal(await (await get('/index.html')).text(), home);
  assert.ok((await (await get('/robots.txt')).text()).includes('Sitemap: https://demo.invalid/sitemap.xml'));
  assert.ok((await (await get('/sitemap.xml')).text()).includes('<loc>https://demo.invalid/</loc>'));
  for (const encoding of ['br', 'br;q=0, identity']) {
    const response = await get('/assets/' + file, { 'Accept-Encoding': encoding });
    assert.equal(response.headers.get('content-encoding'), encoding === 'br' ? 'br' : null);
    assert.match(response.headers.get('vary'), /Accept-Encoding/);
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.match(response.headers.get('cache-control'), /immutable/);
    assert.equal(await response.text(), js);
  }
  assert.doesNotMatch((await get('/assets/mark.svg')).headers.get('cache-control'), /immutable/);
});
