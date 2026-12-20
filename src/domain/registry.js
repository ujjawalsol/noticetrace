import { examDate, hasText, label, rowKey, timestamp } from './normalize.js';

const maxAge = 24 * 60 * 60 * 1000;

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
    const { review, snapshot, publishedOn, retrievedAt, documentUrl } = notice;
    const issue = message => ({ code: 'SOURCE_UNREVIEWED', noticeId: notice.id, message });
    if (review?.indexLinked !== true || review.rowsChecked !== true) {
      return issue('The publisher link or row review is incomplete.');
    }
    if (review.documentState !== 'reviewed') {
      return issue('The document needs review before its scope or rows can be used.');
    }
    if (!validId(snapshot?.id) || snapshots.has(snapshot.id) ||
        !hasText(snapshot.sha256) || !/^[a-f0-9]{64}$/.test(snapshot.sha256)) {
      return issue('The reviewed snapshot cannot be identified.');
    }
    snapshots.add(snapshot.id);
    if (!sourceUrl(documentUrl, registry.mode, snapshotPath(registry.releaseId, snapshot.id))) {
      return issue('The document reference is invalid for this registry.');
    }
    const retrievalTime = timestamp(retrievedAt);
    if (!hasText(notice.title) || !Number.isFinite(retrievalTime) ||
        (publishedOn !== null && examDate(publishedOn) !== publishedOn)) {
      return issue('The source title or dates are incomplete or invalid.');
    }
    if (retrievalTime > evaluationTime) {
      return issue('The recorded document retrieval is later than the evaluation time.');
    }
    if (publishedOn !== null && publishedOn > evaluationDay) {
      return issue('The printed publication date is later than the UTC evaluation day.');
    }
  }
  return null;
}
