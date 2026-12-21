import { examDate, hasText, label, rowKey, startMinute } from './normalize.js';
import { validRegistry, checkIssue, sourceIssue } from './registry.js';
import { resolveHistory } from './history.js';

const rowFields = ['paperCode', 'dateText', 'startText'];
const required = ['publisher', 'session', 'programme', 'semester', ...rowFields];
const names = {
  publisher: 'institution', session: 'examination session', programme: 'programme',
  semester: 'semester', paperCode: 'subject code', dateText: 'exam date', startText: 'start time',
};

function reviewIssues(input, values) {
  const issues = [];
  for (const field of required) {
    const evidence = input?.fields?.[field];
    const visible = evidence?.region === 'row' ||
      (evidence?.region === 'header' && !rowFields.includes(field));
    if (!visible || evidence.review === 'missing' || !hasText(values[field])) {
      issues.push({ code: 'MISSING_FIELD', field, message: `Find the ${names[field]} in the image or use a wider crop.` });
    } else if (evidence.review !== 'confirmed') {
      issues.push({ code: 'UNCONFIRMED', field, message: `Confirm the ${names[field]} against the image.` });
    } else if ((field === 'dateText' && !examDate(values.dateText)) ||
               (field === 'startText' && startMinute(values.startText) === null)) {
      issues.push({ code: 'AMBIGUOUS_VALUE', field, message: `Check the printed ${names[field]} and its format.` });
    }
  }
  if (input?.alignment !== 'confirmed') {
    issues.push({ code: 'ALIGNMENT_UNCERTAIN', message: 'Confirm the subject, date and start time share a row.' });
  }
  return issues;
}

function differences(values, row) {
  const changed = [];
  if (examDate(values.dateText) !== examDate(row.dateText)) changed.push('dateText');
  if (startMinute(values.startText) !== startMinute(row.startText)) changed.push('startText');
  return changed;
}

// Compare consecutive rows for this key only. An intervening notice may amend another paper.
function revisionChanges(versions) {
  const changes = [];
  for (let i = 1; i < versions.length; i++) {
    const previous = versions[i - 1];
    const current = versions[i];
    for (const field of differences(previous, current)) {
      changes.push({
        fromNoticeId: previous.noticeId, toNoticeId: current.noticeId,
        field, before: previous[field], after: current[field],
      });
    }
  }
  return changes;
}

function classify(changedFields, priorMatches, effectiveRow) {
  const { noticeId } = effectiveRow;
  if (!changedFields.length) {
    return {
      outcome: 'LATEST',
      reasons: [{
        code: 'MATCHES_LATEST_INDEXED', noticeId,
        message: `The date and start time match the latest indexed row for this paper in notice ${noticeId}.`,
      }],
    };
  }
  if (priorMatches.length) {
    return {
      outcome: 'EARLIER',
      reasons: [{
        code: 'MATCHES_SUPERSEDED', noticeId,
        message: `The date and start time match an earlier row in notice ${priorMatches.at(-1).noticeId}. ` +
          `The latest indexed row in notice ${noticeId} has a different ${changedFields.map(field => names[field]).join(' and ')}.`,
      }],
    };
  }
  return {
    outcome: 'DIFFERENT',
    reasons: changedFields.map(field => ({
      code: 'CONFLICTING_INFORMATION', field, noticeId,
      message: `The reviewed ${names[field]} differs from the latest indexed value in notice ${noticeId} (${effectiveRow[field]}).`,
    })),
  };
}

/** Compare one reviewed image row with one registry response. All times are explicit. */
export function verifyRow(input, response) {
  const registry = response?.registry;
  const valid = validRegistry(registry);
  const reviewedFields = Object.fromEntries(required.map(field => [field, input?.fields?.[field]?.value ?? null]));
  const result = {
    outcome: 'INSUFFICIENT',
    reasons: reviewIssues(input, reviewedFields),
    reviewedFields,
    scope: valid ? {
      publisher: registry.publisher, series: registry.series, session: registry.session, mode: registry.mode,
    } : null,
    releaseId: valid ? registry.releaseId : null,
    indexUrl: valid ? registry.indexUrl : null,
    lastSuccessAt: valid ? registry.check?.lastSuccessAt ?? null : null,
    effectiveRow: null,
    priorMatches: [],
    changedFields: [],
    revisionChanges: [],
    citations: [],
  };
  if (result.reasons.length) return result;
  if (!valid) {
    result.reasons.push({ code: 'INVALID_REGISTRY', message: 'A complete, supported registry release is required.' });
    return result;
  }
  for (const field of ['publisher', 'session']) {
    if (label(reviewedFields[field]) !== label(registry[field])) {
      result.reasons.push({ code: 'OUT_OF_SCOPE', field, message: `The ${names[field]} is outside the indexed series.` });
    }
  }
  if (result.reasons.length) return result;
  const issue = checkIssue(registry, response.evaluatedAt) ?? sourceIssue(registry, response.evaluatedAt);
  if (issue) return { ...result, reasons: [issue] };

  const history = resolveHistory(registry, rowKey(reviewedFields));
  if (history.issue) return { ...result, reasons: [history.issue] };

  const effectiveRow = history.versions.at(-1);
  const changedFields = differences(reviewedFields, effectiveRow);
  const priorMatches = history.versions.slice(0, -1).filter(row => !differences(reviewedFields, row).length);
  return {
    ...result,
    ...classify(changedFields, priorMatches, effectiveRow),
    effectiveRow,
    changedFields,
    revisionChanges: revisionChanges(history.versions),
    priorMatches,
    citations: history.citations,
  };
}
