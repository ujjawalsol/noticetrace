import { examDate, hasText, label, rowKey, startMinute } from './normalize.js';
import { validRegistry, checkIssue, sourceIssue } from './registry.js';
import { resolveHistory } from './history.js';

const rowFields = ['paperCode', 'dateText', 'startText'];
const required = ['publisher', 'session', 'programme', 'semester', ...rowFields];

function reviewIssues(input, values) {
  const issues = [];
  for (const field of required) {
    const evidence = input?.fields?.[field];
    const visible = evidence?.region === 'row' ||
      (evidence?.region === 'header' && !rowFields.includes(field));
    if (!visible || evidence.review === 'missing' || !hasText(values[field])) {
      issues.push({ code: 'MISSING_FIELD', field, message: 'Find this field in the image or use a wider crop.' });
    } else if (evidence.review !== 'confirmed') {
      issues.push({ code: 'UNCONFIRMED', field, message: 'Confirm this value against the image.' });
    } else if ((field === 'dateText' && !examDate(values.dateText)) ||
               (field === 'startText' && startMinute(values.startText) === null)) {
      issues.push({ code: 'AMBIGUOUS_VALUE', field, message: 'Check the printed date or time format.' });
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

function classify(changedFields, priorMatches) {
  if (!changedFields.length) {
    return {
      outcome: 'LATEST',
      reasons: [{ code: 'MATCHES_LATEST_INDEXED', message: 'The reviewed values match the latest indexed row in this release.' }],
    };
  }
  if (priorMatches.length) {
    return {
      outcome: 'EARLIER',
      reasons: [{ code: 'MATCHES_SUPERSEDED', message: 'The reviewed values match an earlier row superseded in this release.' }],
    };
  }
  return {
    outcome: 'DIFFERENT',
    reasons: changedFields.map(field => ({
      code: 'CONFLICTING_INFORMATION', field, message: 'This field differs from the effective indexed row.',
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
    citations: [],
  };
  if (result.reasons.length) return result;
  if (!valid) {
    result.reasons.push({ code: 'INVALID_REGISTRY', message: 'A complete, supported registry release is required.' });
    return result;
  }
  for (const field of ['publisher', 'session']) {
    if (label(reviewedFields[field]) !== label(registry[field])) {
      result.reasons.push({ code: 'OUT_OF_SCOPE', field, message: 'This field is outside the indexed series.' });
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
    ...classify(changedFields, priorMatches),
    effectiveRow,
    changedFields,
    priorMatches,
    citations: history.citations,
  };
}
