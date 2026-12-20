import { examDate, hasText, rowKey, startMinute } from './normalize.js';
import { snapshotPath } from './registry.js';

function gap(message, noticeId) {
  return { issue: { code: 'HISTORY_GAP', message, noticeId } };
}

function validPage(page) {
  return Number.isSafeInteger(page) && page > 0;
}

function linkedRevision(revision) {
  return ['amends', 'replaces'].includes(revision.kind) &&
    validPage(revision.basis?.page) && hasText(revision.basis.clause);
}

function citation(releaseId, notice, row) {
  const { id, title, documentUrl, publishedOn, retrievedAt, snapshot, revision } = notice;
  return {
    releaseId,
    noticeId: id,
    title,
    documentUrl,
    publishedOn,
    retrievedAt,
    snapshotUrl: snapshotPath(releaseId, snapshot.id) + '#page=' + row.page,
    sha256: snapshot.sha256,
    page: row.page,
    locator: row.locator,
    revision,
  };
}

// Only revisions on one explicit ancestry path can establish precedence for a key.
// Walk through unrelated amendments as well, since a later change can name one as its parent.
function ancestry(leaf, base, byId) {
  const path = [];
  const seen = new Set();
  let current = leaf;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.push(current);
    if (current === base) return path.reverse();
    if (!linkedRevision(current.revision)) return null;
    current = byId.get(current.revision.parentId);
  }
  return null;
}

export function resolveHistory(registry, key) {
  const { notices, releaseId } = registry;
  const bases = notices.filter(notice => notice.revision.kind === 'base');
  if (bases.length !== 1) return gap('The series needs one identifiable base timetable.');
  const [base] = bases;
  if (base.revision.scope !== 'all' || base.revision.parentId !== null) {
    return gap('The base timetable has inconsistent scope or ancestry.', base.id);
  }

  const byId = new Map(notices.map(notice => [notice.id, notice]));
  const relevant = new Set();
  for (const notice of notices) {
    const { revision, rows } = notice;
    if (revision.scope === 'all') {
      relevant.add(notice);
      continue;
    }
    if (revision.scope !== 'listed' || !revision.affected.length) {
      return gap('The affected subjects are unknown.', notice.id);
    }
    const affected = new Set(revision.affected.map(rowKey));
    if (affected.size !== revision.affected.length || rows.some(row => !affected.has(rowKey(row)))) {
      return gap('The listed scope is inconsistent with the notice rows.', notice.id);
    }
    if (affected.has(key)) relevant.add(notice);
  }

  let chain = [];
  for (const notice of relevant) {
    const path = ancestry(notice, base, byId);
    if (!path) return gap('A revision link is missing, circular or unsupported.', notice.id);
    if (path.length > chain.length) chain = path;
  }
  if (chain.filter(notice => relevant.has(notice)).length !== relevant.size) {
    return gap('Competing changes affect this subject without a single precedence order.');
  }

  const versions = [];
  const citations = [];
  for (const notice of chain) {
    if (!relevant.has(notice)) {
      const { page, clause } = notice.revision.basis;
      citations.push(citation(releaseId, notice, { page, locator: clause }));
      continue;
    }
    const rows = notice.rows.filter(row => rowKey(row) === key);
    if (!rows.length) {
      if (notice === base && relevant.size === 1) {
        return { issue: { code: 'UNKNOWN_ROW', message: 'No indexed row covers this programme, semester and subject.' } };
      }
      return gap('A covered row is missing from the revision history.', notice.id);
    }
    if (rows.length > 1) {
      return { issue: { code: 'AMBIGUOUS_ROW', noticeId: notice.id, message: 'Multiple rows share this identity.' } };
    }
    const [row] = rows;
    if (!validPage(row.page) || !hasText(row.locator) ||
        !examDate(row.dateText) || startMinute(row.startText) === null) {
      return { issue: {
        code: 'SOURCE_UNREVIEWED', noticeId: notice.id,
        message: 'The indexed schedule or its page reference needs review.',
      } };
    }
    versions.push({ ...row, noticeId: notice.id });
    citations.push(citation(releaseId, notice, row));
  }
  return { versions, citations };
}
