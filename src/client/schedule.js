import { resolveHistory } from '../domain/history.js';
import { examDate, rowKey } from '../domain/normalize.js';
import { checkIssue, sourceIssue, validRelease } from '../domain/registry.js';

export async function fetchRegistry(signal) {
  const response = await fetch('/api/v1/registry', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]), cache: 'no-store',
  });
  if (!response.ok) throw new Error('Registry unavailable');
  const { registry, evaluatedAt } = await response.json();
  if (!validRelease(registry)) throw new Error('Invalid registry');
  const issue = checkIssue(registry, evaluatedAt) ?? sourceIssue(registry, evaluatedAt);
  return { registry, evaluatedAt, issue };
}

export function schedule(registry) {
  const rows = registry.notices.flatMap(notice => notice.rows);
  const keys = new Set(rows.map(rowKey));
  const exams = [];
  const gaps = [];
  for (const key of keys) {
    const { versions, issue, citations } = resolveHistory(registry, key);
    if (issue) {
      gaps.push({ key, row: rows.find(row => rowKey(row) === key), message: issue.message });
      continue;
    }
    const row = versions.at(-1);
    exams.push({ key, row, versions, citations, date: examDate(row.dateText), revised: versions.length > 1 });
  }
  exams.sort((a, b) => a.date.localeCompare(b.date));
  return { exams, gaps };
}
