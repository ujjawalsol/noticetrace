import express from 'express';
import { checkIssue, snapshotPath, sourceIssue } from '../domain/registry.js';

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function demoIndex(registry) {
  const links = registry.notices.map(({ id, snapshot, review }) => {
    if (review.documentState !== 'reviewed') return '<li>Notice ' + id + ' unavailable</li>';
    const path = snapshotPath(registry.releaseId, snapshot.id);
    return '<li><a href="' + path + '">Notice ' + id + ' (PDF)</a></li>';
  });
  return `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Demo data · NoticeTrace</title>
    <body><main><h1>Demo data · Notice index</h1>
    <p>These fictional notices are for testing only.</p><ul>${links.join('')}</ul>
    <a href="/">Return to NoticeTrace</a></main></body></html>`;
}

export function createApp(release, now = () => new Date().toISOString()) {
  const app = express();
  app.disable('x-powered-by');
  if (app.get('env') === 'production') {
    app.use((_req, res, next) => {
      res.set({
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:",
      });
      next();
    });
  }
  app.get('/healthz', (_req, res) => {
    const time = now();
    const ready = release && !checkIssue(release.registry, time) && !sourceIssue(release.registry, time);
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503)
      .json({ status: ready ? 'ok' : 'unavailable' });
  });
  const api = express.Router();

  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.set('Allow', 'GET, HEAD');
      throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'This API is read-only.');
    }
    if (!release) throw new ApiError(503, 'REGISTRY_UNAVAILABLE', 'The notice registry is unavailable.');
    next();
  });

  api.get('/registry', (_req, res) => {
    res.json({ registry: release.registry, evaluatedAt: now() });
  });

  api.get('/releases/:releaseId/index', (req, res) => {
    const { registry } = release;
    if (registry.mode !== 'demo' || req.params.releaseId !== registry.releaseId) {
      throw new ApiError(404, 'INDEX_NOT_FOUND', 'Notice index not found.');
    }
    res.set('Content-Security-Policy', "default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    res.type('html').send(demoIndex(registry));
  });

  api.get('/releases/:releaseId/snapshots/:snapshotId', (req, res) => {
    const { registry, snapshots } = release;
    const { releaseId, snapshotId } = req.params;
    if (releaseId !== registry.releaseId || !registry.notices.some(n => n.snapshot.id === snapshotId)) {
      throw new ApiError(404, 'SNAPSHOT_NOT_FOUND', 'Unknown document.');
    }
    const bytes = snapshots.get(snapshotId);
    if (!bytes) {
      throw new ApiError(503, 'SNAPSHOT_UNAVAILABLE', 'The reviewed document is unavailable. Check the notice index.');
    }
    res.set('Content-Disposition', 'inline; filename="' + snapshotId + '.pdf"');
    res.type('pdf').send(bytes);
  });

  app.use('/api/v1', api);
  app.use('/api', () => {
    throw new ApiError(404, 'NOT_FOUND', 'Unknown API route.');
  });
  app.use('/api', (error, _req, res, _next) => {
    let failure = error;
    if (error instanceof URIError) {
      failure = new ApiError(400, 'INVALID_PATH', 'Invalid request path.');
    } else if (!(error instanceof ApiError)) {
      failure = new ApiError(500, 'INTERNAL_ERROR', 'Unable to process this request.');
    }
    res.set('Cache-Control', 'no-store');
    res.status(failure.status).json({ error: { code: failure.code, message: failure.message } });
  });
  return app;
}
