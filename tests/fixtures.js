// Synthetic demo data. Snapshot identifiers and digests stand in for server metadata.
export const evaluatedAt = '2030-03-10T12:00:00Z';
const key = { programme: 'Demo Arts', semester: 'II', paperCode: 'P01' };
const root = '/api/v1/releases/demo-1';

export function review(overrides = {}) {
  const values = {
    publisher: 'Demo Institute',
    session: 'March 2030',
    ...key,
    dateText: '2030-03-14',
    startText: '11:00 AM',
    ...overrides,
  };
  const fields = {};
  for (const [name, value] of Object.entries(values)) {
    fields[name] = {
      value,
      proposal: value,
      review: 'confirmed',
      region: ['paperCode', 'dateText', 'startText'].includes(name) ? 'row' : 'header',
      confidence: null,
    };
  }
  return { fields, alignment: 'confirmed' };
}

export function notice(id, parentId, rows) {
  return {
    id,
    title: 'Demo data ' + id,
    publishedOn: null,
    retrievedAt: '2030-03-08T10:00:00Z',
    documentUrl: root + '/snapshots/' + id,
    snapshot: { id, sha256: id.charCodeAt(0).toString(16).repeat(32) },
    review: { indexLinked: true, rowsChecked: true, documentState: 'reviewed' },
    revision: {
      kind: parentId ? 'amends' : 'base',
      parentId,
      scope: parentId ? 'listed' : 'all',
      basis: parentId ? { page: 1, clause: 'Amends ' + parentId + ' for listed subjects' } : null,
      affected: parentId ? rows.map(({ programme, semester, paperCode }) =>
        ({ programme, semester, paperCode })) : [],
    },
    rows,
  };
}

export function release(mode = 'demo') {
  const base = notice('B', null, [
    { ...key, dateText: '12 March 2030', startText: '09:00 AM', page: 1, locator: 'Row 1' },
    { ...key, paperCode: 'P02', dateText: '13 March 2030', startText: '02:00 PM', page: 1, locator: 'Row 2' },
  ]);
  const amendment = notice('M', 'B', [
    { ...key, dateText: '14 March 2030', startText: '11:00 AM', page: 2, locator: 'Row 1' },
  ]);
  const registry = {
    schemaVersion: 1,
    releaseId: 'demo-1',
    mode,
    publisher: 'Demo Institute',
    session: 'March 2030',
    series: 'Demo timetable',
    indexUrl: root + '/index',
    check: { status: 'ok', attemptedAt: evaluatedAt, lastSuccessAt: evaluatedAt },
    notices: [base, amendment],
  };
  if (mode === 'official') {
    registry.indexUrl = 'https://demo.invalid/index';
    for (const record of registry.notices) {
      record.documentUrl = 'https://demo.invalid/' + record.id;
    }
  }
  return { registry, evaluatedAt };
}
