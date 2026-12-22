import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { auditRelease } from '../checks/registry.mjs';
import { schedule } from '../src/client/schedule.js';
import { validRelease } from '../src/domain/registry.js';
import { verifyRow } from '../src/domain/verify.js';
import { createApp } from '../src/server/app.js';
import { loadRelease } from '../src/server/release.js';
import { evaluatedAt, release, review } from './fixtures.js';

const registryPath = '/api/v1/registry';
const demoPath = '/api/v1/releases/demo-1';

async function serve(t, data, now = () => evaluatedAt) {
  const server = createApp(data, now).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return (path, options) => fetch('http://127.0.0.1:' + server.address().port + path, options);
}

async function temporaryRegistry(t, registry, folder = 'demo') {
  const root = await mkdtemp(join(tmpdir(), 'noticetrace-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, folder));
  await writeFile(join(root, folder, 'registry.json'), JSON.stringify(registry));
  return pathToFileURL(root + '/');
}

async function expectError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(response.headers.get('content-type'), /application\/json/);
  const { error } = await response.json();
  assert.equal(error.code, code);
  assert.deepEqual(Object.keys(error).sort(), ['code', 'message']);
}

test('demo release connects the schedule and existing verifier through the registry API', async t => {
  const get = await serve(t, await loadRelease());
  const response = await get(registryPath);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const payload = await response.json();
  const { registry } = payload;
  assert.equal(payload.evaluatedAt, evaluatedAt);
  assert.equal(registry.mode, 'demo');
  assert.ok(validRelease(registry));
  const { exams, gaps } = schedule(registry);
  assert.deepEqual(gaps, []);
  assert.equal(exams.length, 6);
  assert.deepEqual(exams.filter(item => item.revised).map(item => item.row.paperCode), ['P01']);
  assert.equal(exams.find(item => item.row.paperCode === 'P02').row.noticeId, 'B');
  assert.equal(verifyRow(review(), payload).outcome, 'LATEST');
  const previous = verifyRow(review({ dateText: '12 March 2030', startText: '09:00 AM' }), payload);
  assert.equal(previous.outcome, 'EARLIER');
  assert.deepEqual(previous.citations.map(c => [c.noticeId, c.page]), [['B', 1], ['M', 2]]);
  assert.equal(previous.citations[1].revision.parentId, 'B');
  assert.equal(previous.citations[1].revision.basis.page, 1);

  const index = await get(registry.indexUrl);
  assert.match(index.headers.get('content-type'), /text\/html/);
  const html = await index.text();
  assert.match(html, /Demo data/);
  for (const notice of registry.notices) {
    assert.ok(html.includes(notice.documentUrl));
    const pdf = await get(notice.documentUrl);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    const bytes = Buffer.from(await pdf.arrayBuffer());
    assert.equal(createHash('sha256').update(bytes).digest('hex'), notice.snapshot.sha256);
  }
});

test('missing or altered snapshot blocks the entire release and cannot be downloaded', async t => {
  const { registry } = await loadRelease();
  const root = await temporaryRegistry(t, registry);
  const bytes = await readFile(new URL('../registry/demo/B.pdf', import.meta.url));
  bytes[100] ^= 1;
  await writeFile(new URL('demo/B.pdf', root), bytes);
  const get = await serve(t, await loadRelease({ root }));
  const payload = await (await get(registryPath)).json();
  for (const notice of payload.registry.notices) {
    assert.equal(notice.review.documentState, 'unavailable');
    await expectError(await get(notice.documentUrl), 503, 'SNAPSHOT_UNAVAILABLE');
  }
  assert.equal(verifyRow(review(), payload).outcome, 'INSUFFICIENT');
});

test('unlinked amendments remain unresolved and never silently update a paper', async () => {
  const { registry } = await loadRelease();
  const { revision } = registry.notices[1];
  Object.assign(revision, { kind: 'unresolved', parentId: null, basis: null });
  assert.ok(validRelease(registry));
  const { exams, gaps } = schedule(registry);
  assert.equal(gaps[0].row.paperCode, 'P01');
  assert.equal(exams.length, 5);
  assert.equal(verifyRow(review(), { registry, evaluatedAt }).outcome, 'INSUFFICIENT');
});

test('API rejects unknown IDs, unsupported writes and malformed paths with safe JSON', async t => {
  const get = await serve(t, await loadRelease());
  await expectError(await get('/api/v1/missing'), 404, 'NOT_FOUND');
  await expectError(await get('/api/v1/releases/old/index'), 404, 'INDEX_NOT_FOUND');
  await expectError(await get('/api/v1/releases/old/snapshots/B'), 404, 'SNAPSHOT_NOT_FOUND');
  await expectError(await get(demoPath + '/snapshots/..%2Fregistry.json'), 404, 'SNAPSHOT_NOT_FOUND');
  await expectError(await get(demoPath + '/snapshots/%ZZ'), 400, 'INVALID_PATH');
  await expectError(await get(registryPath, { method: 'POST' }), 405, 'METHOD_NOT_ALLOWED');
});

test('shared release validation blocks unsafe IDs, invalid provenance and malformed rows', async t => {
  const { registry } = await loadRelease();
  for (const mutate of [
    data => { data.notices[0].snapshot.id = '../B'; },
    data => { data.notices[0].snapshot.sha256 = 'invalid'; },
    data => { data.notices[0].rows[0].semester = ''; },
    data => { data.notices[1].revision.basis = null; },
    data => { data.notices[1].revision.kind = 'newer'; },
    data => { data.notices[1].rows[0].startText = '09:00'; },
    data => { data.notices[1].documentUrl = 'https://demo.invalid/'; },
    data => { data.check.attemptedAt = 'unknown'; },
  ]) {
    const invalid = structuredClone(registry);
    mutate(invalid);
    assert.equal(validRelease(invalid), false);
  }
  registry.notices[0].snapshot.id = '../private';
  const root = await temporaryRegistry(t, registry);
  await assert.rejects(loadRelease({ root }), /Invalid registry/);
  const get = await serve(t, null);
  await expectError(await get(registryPath), 503, 'REGISTRY_UNAVAILABLE');
});

test('official mode has a separate directory and requires approved publisher hosts', async t => {
  const { registry } = release('official');
  const root = await temporaryRegistry(t, registry, 'official');
  await assert.rejects(loadRelease({ mode: 'official', root }), /Unapproved publisher/);
  await assert.rejects(loadRelease({ mode: '../demo', root }), /Invalid registry mode/);
  const data = await loadRelease({ mode: 'official', root, hosts: ['demo.invalid'] });
  assert.equal(data.snapshots.size, 0);
  const get = await serve(t, data);
  await expectError(await get(demoPath + '/index'), 404, 'INDEX_NOT_FOUND');
  const demoInOfficial = await temporaryRegistry(t, (await loadRelease()).registry, 'official');
  await assert.rejects(loadRelease({ mode: 'official', root: demoInOfficial }), /Invalid registry/);
});

test('A7 a missing official directory cannot silently select the available demo release', async t => {
  const root = await temporaryRegistry(t, release().registry);
  await assert.rejects(loadRelease({ mode: 'official', root, hosts: ['demo.invalid'] }), { code: 'ENOENT' });
  const get = await serve(t, null);
  for (const path of [registryPath, demoPath + '/index', demoPath + '/snapshots/B']) {
    await expectError(await get(path), 503, 'REGISTRY_UNAVAILABLE');
  }
});

test('A7 one unavailable official-mode predecessor blocks an otherwise usable revised PDF', async t => {
  // Controlled .invalid hosts and synthetic PDF bytes only.
  const { registry } = release('official');
  const bytes = await readFile(new URL('../registry/demo/M.pdf', import.meta.url));
  registry.notices[1].snapshot.sha256 = createHash('sha256').update(bytes).digest('hex');
  const root = await temporaryRegistry(t, registry, 'official');
  await writeFile(new URL('official/M.pdf', root), bytes);
  const get = await serve(t, await loadRelease({ mode: 'official', hosts: ['demo.invalid'], root }));
  const payload = await (await get(registryPath)).json();
  assert.equal(payload.registry.mode, 'official');
  assert.equal((await get(demoPath + '/snapshots/M')).status, 200);
  await expectError(await get(demoPath + '/snapshots/B'), 503, 'SNAPSHOT_UNAVAILABLE');
  const result = verifyRow(review(), payload);
  assert.equal(result.outcome, 'INSUFFICIENT');
  assert.equal(result.reasons[0].code, 'SOURCE_UNREVIEWED');
  assert.equal(result.reasons[0].noticeId, 'B');
  assert.deepEqual(result.citations, []);
});

test('read-only API ignores query values and rejects malformed writes without echoing input', async t => {
  const get = await serve(t, await loadRelease());
  const marker = '<b>synthetic-input</b>';
  const before = await (await get(registryPath)).json();
  const denied = await get(registryPath, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: '{' + marker,
  });
  assert.equal(denied.headers.get('allow'), 'GET, HEAD');
  assert.ok(!(await denied.clone().text()).includes(marker));
  await expectError(denied, 405, 'METHOD_NOT_ALLOWED');
  const response = await get(registryPath + '?mode=official&subject=' + encodeURIComponent(marker));
  assert.deepEqual(await response.json(), before);
  const head = await get(demoPath + '/snapshots/M', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(head.headers.get('content-type'), 'application/pdf');
  assert.equal(await head.text(), '');
});

test('unexpected registry failures return only the public error contract', async t => {
  const data = await loadRelease();
  const get = await serve(t, data, () => { throw new Error('SYNTHETIC_INTERNAL_DETAIL'); });
  const response = await get(registryPath);
  const body = await response.clone().json();
  assert.deepEqual(body, { error: { code: 'INTERNAL_ERROR', message: 'Unable to process this request.' } });
  await expectError(response, 500, 'INTERNAL_ERROR');
});

test('A7 matching digests cannot validate missing row or basis pages or unreadable PDFs', async t => {
  for (const problem of ['row', 'basis', 'unreadable']) {
    const { registry, snapshots } = await loadRelease();
    const amendment = registry.notices[1];
    if (problem === 'row') amendment.rows[0].page = 99;
    if (problem === 'basis') amendment.revision.basis.page = 98;
    if (problem === 'unreadable') {
      snapshots.set('M', Buffer.from('%PDF-1.4\ntruncated'));
      amendment.snapshot.sha256 = createHash('sha256').update(snapshots.get('M')).digest('hex');
    }
    const root = await temporaryRegistry(t, registry);
    for (const [id, bytes] of snapshots) await writeFile(new URL('demo/' + id + '.pdf', root), bytes);
    const data = await loadRelease({ root });
    assert.deepEqual([...data.snapshots.keys()], ['B']);
    const get = await serve(t, data);
    const result = verifyRow(review(), await (await get(registryPath)).json());
    assert.equal(result.outcome, 'INSUFFICIENT');
    assert.equal(result.reasons[0].code, 'SOURCE_UNREVIEWED');
    await expectError(await get(amendment.documentUrl), 503, 'SNAPSHOT_UNAVAILABLE');
  }
});

test('A7 synthetic official mode validates both snapshots, ancestry, host list and freshness', async t => {
  const { registry, snapshots } = await loadRelease();
  const synthetic = release('official');
  registry.mode = 'official';
  registry.indexUrl = synthetic.registry.indexUrl;
  registry.check = synthetic.registry.check;
  for (const notice of registry.notices) notice.documentUrl = 'https://demo.invalid/' + notice.id;
  const root = await temporaryRegistry(t, registry, 'official');
  for (const [id, bytes] of snapshots) await writeFile(new URL('official/' + id + '.pdf', root), bytes);
  await assert.rejects(loadRelease({ mode: 'official', hosts: ['other.invalid'], root }), /Unapproved/);
  const data = await loadRelease({ mode: 'official', hosts: ['demo.invalid'], root });
  assert.equal(data.snapshots.size, 2);
  const audit = await auditRelease({ mode: 'official', hosts: ['demo.invalid'], root }, evaluatedAt);
  assert.deepEqual(audit.errors, []);
  assert.equal(audit.checked, 2);
  const get = await serve(t, data);
  const payload = await (await get(registryPath)).json();
  const result = verifyRow(review(), payload);
  assert.equal(result.outcome, 'LATEST');
  assert.deepEqual(result.citations.map(c => [c.noticeId, c.page]), [['B', 1], ['M', 2]]);
  assert.equal(result.citations[1].revision.parentId, 'B');
  for (const citation of result.citations) {
    const pdf = await get(citation.snapshotUrl);
    assert.equal(pdf.status, 200);
    assert.equal(createHash('sha256').update(new Uint8Array(await pdf.arrayBuffer())).digest('hex'), citation.sha256);
  }
  payload.evaluatedAt = '2030-03-11T12:00:01Z';
  assert.equal(verifyRow(review(), payload).reasons[0].code, 'STALE_CHECK');
});

test('healthz reports readiness without exposing registry data or caching failures', async t => {
  const data = await loadRelease();
  const get = await serve(t, data);
  const healthy = await get('/healthz');
  assert.equal(healthy.status, 200);
  assert.deepEqual(await healthy.json(), { status: 'ok' });
  assert.equal(healthy.headers.get('cache-control'), 'no-store');
  const head = await get('/healthz', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  async function unavailable(request) {
    const response = await request('/healthz');
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { status: 'unavailable' });
  }
  await unavailable(await serve(t, null));
  data.registry.check.status = 'failed';
  await unavailable(get);
  data.registry.check.status = 'ok';
  data.registry.notices[0].review.documentState = 'unavailable';
  await unavailable(get);
  await unavailable(await serve(t, release('official'), () => '2030-03-11T12:00:01Z'));
});

test('registry audit checks declared keys, missing parents and every snapshot without writing records', async t => {
  const { registry, snapshots } = await loadRelease();
  const root = await temporaryRegistry(t, registry);
  const manifest = new URL('demo/registry.json', root);
  const before = await readFile(manifest);
  await writeFile(new URL('demo/B.pdf', root), Buffer.from('%PDF-changed'));
  const broken = await auditRelease({ root }, evaluatedAt);
  assert.equal(broken.checked, 0);
  for (const id of ['B', 'M']) assert.ok(broken.errors.some(e => e.includes('Unavailable snapshot ' + id)));
  assert.deepEqual(await readFile(manifest), before);
  for (const [id, bytes] of snapshots) await writeFile(new URL('demo/' + id + '.pdf', root), bytes);
  const healthy = await auditRelease({ root }, evaluatedAt);
  assert.equal(healthy.checked, 2);
  assert.equal(healthy.identities, 6);
  assert.deepEqual(healthy.errors, []);
  const revision = registry.notices[1].revision;
  revision.affected.push({ ...revision.affected[0], paperCode: 'P99' });
  await writeFile(manifest, JSON.stringify(registry));
  assert.match((await auditRelease({ root }, evaluatedAt)).errors.join(), /HISTORY_GAP.*P99/);
  revision.affected.pop();
  revision.parentId = 'unknown';
  await writeFile(manifest, JSON.stringify(registry));
  assert.match((await auditRelease({ root }, evaluatedAt)).errors.join(), /HISTORY_GAP.*P01/);
});

test('official audit enforces publisher hosts and reports expired checks on synthetic evidence', async t => {
  const { registry } = release('official');
  const root = await temporaryRegistry(t, registry, 'official');
  const options = { mode: 'official', root, hosts: ['demo.invalid'] };
  await assert.rejects(auditRelease({ ...options, hosts: [] }, evaluatedAt), /Unapproved/);
  const result = await auditRelease(options, '2030-03-11T12:00:01Z');
  assert.ok(result.errors.some(e => e.startsWith('STALE_CHECK')));
  assert.ok(result.errors.some(e => e.startsWith('SOURCE_UNREVIEWED')));
});
