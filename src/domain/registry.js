import { examDate, hasText, label, rowKey, startMinute, timestamp } from './normalize.js';

export const maxAge = 24 * 60 * 60 * 1000;

function validId(value) {
  return hasText(value) && /^[A-Za-z0-9_-]+$/.test(value);
}

export function snapshotPath(releaseId, snapshotId) {
  return '/api/v1/releases/' + releaseId + '/snapshots/' + snapshotId;
}

function sourceUrl(url, mode, demoPath) {
  if (mode === 'demo') return url === demoPath;
  if (!hasText(url) || !/^https:\/\//i.test(url)) return false;
  try {
    const parsed = new URL(url);
    return !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

// Scope normally comes from the release. Reject conflicting repeated metadata.
function consistentScope(record, registry) {
  if (record?.mode !== undefined && record.mode !== registry.mode) return false;
  return ['publisher', 'series', 'session'].every(field =>
    record?.[field] === undefined ||
    (hasText(record[field]) && label(record[field]) === label(registry[field])));
}

export function validRegistry(registry) {
  if (registry?.schemaVersion !== 1 || !validId(registry.releaseId)) return false;
  const { mode, releaseId, publisher, series, session, indexUrl, notices } = registry;
  if (!['demo', 'official'].includes(mode) || ![publisher, series, session].every(hasText)) return false;
  if (!sourceUrl(indexUrl, mode, '/api/v1/releases/' + releaseId + '/index')) return false;
  if (!Array.isArray(notices) || !notices.length) return false;

  const ids = new Set();
  const validKey = row => rowKey(row) !== null && consistentScope(row, registry);
  for (const notice of notices) {
    if (!validId(notice?.id) || ids.has(notice.id)) return false;
    ids.add(notice.id);
    if (!consistentScope(notice, registry)) return false;
    if (!Array.isArray(notice.rows) || !notice.rows.every(validKey)) return false;
    const revision = notice.revision;
    if (!Array.isArray(revision?.affected) || !revision.affected.every(validKey)) return false;
  }
  return true;
}

export function validRevision(revision) {
  const { kind, scope, affected, parentId, basis } = revision;
  if (!['base', 'amends', 'replaces', 'unresolved'].includes(kind)) return false;
  if (!['all', 'listed', 'unknown'].includes(scope)) return false;
  if (parentId !== null && !validId(parentId)) return false;
  if (basis !== null && !(Number.isSafeInteger(basis?.page) && basis.page > 0 && hasText(basis.clause))) {
    return false;
  }
  if (kind === 'base') {
    return scope === 'all' && affected.length === 0 && parentId === null && basis === null;
  }
  if (kind === 'unresolved') return true;
  return parentId !== null && basis !== null && scope !== 'unknown' &&
    (scope === 'listed' ? affected.length > 0 : affected.length === 0);
}

function sourceMetadataIssue(registry, notice, snapshots) {
  const { snapshot, publishedOn, retrievedAt, documentUrl } = notice;
  if (!validId(snapshot?.id) || snapshots.has(snapshot.id) ||
      !hasText(snapshot.sha256) || !/^[a-f0-9]{64}$/.test(snapshot.sha256)) {
    return 'The reviewed snapshot cannot be identified.';
  }
  snapshots.add(snapshot.id);
  if (!sourceUrl(documentUrl, registry.mode, snapshotPath(registry.releaseId, snapshot.id))) {
    return 'The document reference is invalid for this registry.';
  }
  if (!hasText(notice.title) || !Number.isFinite(timestamp(retrievedAt)) ||
      (publishedOn !== null && examDate(publishedOn) !== publishedOn)) {
    return 'The source title or dates are incomplete or invalid.';
  }
  return null;
}

export function validScheduleValues(row) {
  return Number.isSafeInteger(row.page) && row.page > 0 && hasText(row.locator) &&
    examDate(row.dateText) !== null && startMinute(row.startText) !== null;
}

// Transport validation is stricter than the engine's initial shape check. Preserve
// reported review failures and history gaps so the engine can explain them.
export function validRelease(registry) {
  if (!validRegistry(registry)) return false;
  const { check, notices } = registry;
  if (!['ok', 'failed', 'pending'].includes(check?.status) ||
      !Number.isFinite(timestamp(check.attemptedAt)) ||
      (check.lastSuccessAt !== null && !Number.isFinite(timestamp(check.lastSuccessAt)))) return false;

  const snapshots = new Set();
  for (const notice of notices) {
    const { review, rows } = notice;
    if (sourceMetadataIssue(registry, notice, snapshots)) return false;
    if (typeof review?.indexLinked !== 'boolean' || typeof review.rowsChecked !== 'boolean' ||
        !['reviewed', 'changed', 'unavailable'].includes(review.documentState)) return false;
    if (!validRevision(notice.revision)) return false;
    for (const row of rows) {
      if (!validScheduleValues(row) || (row.subject !== undefined && !hasText(row.subject))) return false;
    }
  }
  return notices.some(notice => notice.rows.length > 0);
}

export function checkIssue(registry, evaluatedAt) {
  const { check } = registry;
  const now = timestamp(evaluatedAt);
  const success = timestamp(check?.lastSuccessAt);
  const attempt = timestamp(check?.attemptedAt);
  if (check?.status !== 'ok' || ![now, success, attempt].every(Number.isFinite) || attempt < success) {
    return { code: 'CHECK_FAILED', message: 'A successful, dated index check is required.' };
  }
  if (attempt > now || (registry.mode === 'official' && now - success > maxAge)) {
    return { code: 'STALE_CHECK', message: 'The recorded index check is outside the allowed time window.' };
  }
  return null;
}

// The registry loader is responsible for checking the actual PDF bytes.
export function sourceIssue(registry, evaluatedAt) {
  const evaluationTime = timestamp(evaluatedAt);
  if (!Number.isFinite(evaluationTime)) {
    return { code: 'CHECK_FAILED', message: 'A valid evaluation time is required.' };
  }
  const evaluationDay = new Date(evaluationTime).toISOString().slice(0, 10);
  const snapshots = new Set();
  for (const notice of registry.notices) {
    const { review, publishedOn, retrievedAt } = notice;
    const issue = message => ({ code: 'SOURCE_UNREVIEWED', noticeId: notice.id, message });
    if (review?.indexLinked !== true || review.rowsChecked !== true) {
      return issue('The publisher link or row review is incomplete.');
    }
    if (review.documentState !== 'reviewed') {
      return issue('The document needs review before its scope or rows can be used.');
    }
    const metadataIssue = sourceMetadataIssue(registry, notice, snapshots);
    if (metadataIssue) return issue(metadataIssue);
    if (timestamp(retrievedAt) > evaluationTime) {
      return issue('The recorded document retrieval is later than the evaluation time.');
    }
    if (publishedOn !== null && publishedOn > evaluationDay) {
      return issue('The printed publication date is later than the UTC evaluation day.');
    }
  }
  return null;
}
