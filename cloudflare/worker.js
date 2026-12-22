import registry from './.build/registry.json';
import snapshots from './.build/snapshots.js';
import { checkIssue, snapshotPath, sourceIssue } from '../src/domain/registry.js';
import { headers } from './headers.js';

const prefix = '/api/v1/releases/' + registry.releaseId;
const index = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Demo data · NoticeTrace</title><main><h1>Demo data · Notice index</h1>
<p>These fictional notices are for testing only.</p><ul>${registry.notices.map(({ id, snapshot }) =>
  `<li><a href="${snapshotPath(registry.releaseId, snapshot.id)}">Notice ${id} (PDF)</a></li>`
).join('')}</ul><a href="/">Return to NoticeTrace</a></main></html>`;

export default {
  fetch(request) {
    const path = new URL(request.url).pathname;
    const head = request.method === 'HEAD';
    function send(body, type, status = 200, extra = {}) {
      return new Response(head ? null : body, {
        status, headers: { ...headers, 'Cache-Control': 'no-store', 'Content-Type': type, ...extra },
      });
    }
    const json = (data, status, extra) => send(JSON.stringify(data), 'application/json; charset=utf-8', status, extra);
    const error = (status, code, message, extra) => json({ error: { code, message } }, status, extra);
    if (!head && request.method !== 'GET') {
      return error(405, 'METHOD_NOT_ALLOWED', 'This API is read-only.', { Allow: 'GET, HEAD' });
    }
    const evaluatedAt = new Date().toISOString();
    if (path === '/healthz') {
      const ready = !checkIssue(registry, evaluatedAt) && !sourceIssue(registry, evaluatedAt);
      return json({ status: ready ? 'ok' : 'unavailable' }, ready ? 200 : 503);
    }
    if (path === '/api/v1/registry') return json({ registry, evaluatedAt });
    if (path === registry.indexUrl) {
      return send(index, 'text/html; charset=utf-8', 200, {
        'Content-Security-Policy': "default-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      });
    }
    if (/^\/api\/v1\/releases\/[^/]+\/index$/.test(path)) {
      return error(404, 'INDEX_NOT_FOUND', 'Notice index not found.');
    }
    const match = /^\/api\/v1\/releases\/[^/]+\/snapshots\/([^/]+)$/.exec(path);
    if (match) {
      const id = match[1];
      if (!path.startsWith(prefix + '/') || !snapshots.has(id)) {
        return error(404, 'SNAPSHOT_NOT_FOUND', 'Unknown document.');
      }
      return send(snapshots.get(id).slice(0), 'application/pdf', 200, {
        'Content-Disposition': 'inline; filename="' + id + '.pdf"',
      });
    }
    return error(404, 'NOT_FOUND', 'Unknown API route.');
  },
};
