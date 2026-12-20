import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyRow } from '../src/domain/verify.js';
import { notice, release, review } from './fixtures.js';

const earlier = { dateText: '12 March 2030', startText: '9:00 am' };
const unchanged = { paperCode: 'P02', dateText: '2030-03-13', startText: '14:00' };

function blocked(result, code, field) {
  assert.equal(result.outcome, 'INSUFFICIENT');
  assert.equal(result.effectiveRow, null);
  assert.deepEqual(result.priorMatches, []);
  assert.ok(result.reasons.some(reason => reason.code === code && (!field || reason.field === field)),
    JSON.stringify(result.reasons));
  assert.ok(result.reasons.every(reason => reason.message));
}

test('A1 compares confirmed values and preserves the printed evidence and release', () => {
  const input = review({ publisher: ' demo  institute ', programme: 'DEMO ARTS', startText: '11:00 (24h)' });
  const result = verifyRow(input, release());
  assert.equal(result.outcome, 'LATEST');
  assert.equal(result.reasons[0].code, 'MATCHES_LATEST_INDEXED');
  assert.equal(result.effectiveRow.dateText, '14 March 2030');
  assert.equal(result.reviewedFields.dateText, '2030-03-14');
  assert.equal(result.releaseId, 'demo-1');
  assert.equal(result.scope.mode, 'demo');
  assert.deepEqual(result.changedFields, []);
});

test('A2 identifies a superseded pair and cites both source pages and the amendment', () => {
  const result = verifyRow(review(earlier), release());
  assert.equal(result.outcome, 'EARLIER');
  assert.equal(result.reasons[0].code, 'MATCHES_SUPERSEDED');
  assert.deepEqual(result.changedFields, ['dateText', 'startText']);
  assert.deepEqual(result.priorMatches.map(row => row.noticeId), ['B']);
  assert.deepEqual(result.citations.map(c => [c.noticeId, c.page]), [['B', 1], ['M', 2]]);
  const amendment = result.citations[1];
  assert.equal(amendment.revision.parentId, 'B');
  assert.equal(amendment.revision.basis.page, 1);
  assert.equal(amendment.locator, 'Row 1');
  assert.equal(amendment.sha256.length, 64);
  assert.equal(amendment.snapshotUrl, '/api/v1/releases/demo-1/snapshots/M#page=2');
});

test('A2 retains the base source for an unaffected subject', () => {
  const result = verifyRow(review(unchanged), release());
  assert.equal(result.outcome, 'LATEST');
  assert.deepEqual(result.citations.map(c => c.noticeId), ['B']);
});

for (const field of Object.keys(review().fields)) {
  test('A3 requires visible confirmed evidence for ' + field, () => {
    const input = review();
    input.fields[field].review = 'pending';
    input.fields[field].confidence = 100;
    blocked(verifyRow(input, release()), 'UNCONFIRMED', field);
    input.fields[field].review = 'confirmed';
    input.fields[field].region = 'missing';
    blocked(verifyRow(input, release()), 'MISSING_FIELD', field);
    delete input.fields[field];
    blocked(verifyRow(input, release()), 'MISSING_FIELD', field);
  });
}

test('A3 isolates programme and semester even when paper codes repeat', () => {
  const data = release();
  const [base] = data.registry.notices;
  for (const scope of [{ semester: 'III' }, { programme: 'Demo Science' }]) {
    base.rows.push({ ...base.rows[0], ...scope });
    const result = verifyRow(review({ ...earlier, ...scope }), data);
    assert.equal(result.outcome, 'LATEST');
    assert.equal(result.effectiveRow.noticeId, 'B');
  }
  assert.equal(verifyRow(review(earlier), data).outcome, 'EARLIER');
  base.rows.push({ ...base.rows[0] });
  blocked(verifyRow(review(), data), 'AMBIGUOUS_ROW');
});

test('A4 uses corrected fields independently of OCR scores and requires row alignment', () => {
  const input = review(earlier);
  for (const score of [0, 100, null]) {
    for (const [field, proposal] of Object.entries({
      dateText: '14 March 2030', paperCode: 'P0I', startText: '02:00 PM',
    })) {
      Object.assign(input.fields[field], { proposal, confidence: score });
    }
    assert.equal(verifyRow(input, release()).outcome, 'EARLIER');
  }
  input.alignment = 'uncertain';
  blocked(verifyRow(input, release()), 'ALIGNMENT_UNCERTAIN');
  input.alignment = 'confirmed';
  input.fields.paperCode.region = 'header';
  blocked(verifyRow(input, release()), 'MISSING_FIELD', 'paperCode');
});

test('A5 rejects ambiguous dates and times and impossible calendar values', () => {
  for (const dateText of ['03/04/2030', '2030-02-29', '31 April 2030', '2030-13-01']) {
    blocked(verifyRow(review({ dateText }), release()), 'AMBIGUOUS_VALUE', 'dateText');
  }
  for (const startText of ['09:00', '12:00', '11:60 AM', '13:00 PM', '24:00']) {
    blocked(verifyRow(review({ startText }), release()), 'AMBIGUOUS_VALUE', 'startText');
  }
});

test('A5 compares local clock minutes and dates without rollover', () => {
  const data = release();
  const row = data.registry.notices[1].rows[0];
  row.dateText = '29 February 2032';
  for (const [printed, startText] of [['12:00 AM', '00:00'], ['12:00 PM', '12:00 (24h)']]) {
    row.startText = printed;
    assert.equal(verifyRow(review({ dateText: '2032-02-29', startText }), data).outcome, 'LATEST');
  }
});

test('A5 no unsupported scope, near match or unknown subject is a conflict', () => {
  for (const field of ['publisher', 'session']) {
    blocked(verifyRow(review({ [field]: 'Other' }), release()), 'OUT_OF_SCOPE', field);
  }
  for (const override of [{ semester: 'IV' }, { programme: 'Other' },
    { paperCode: 'P99' }, { paperCode: 'P1' }, { paperCode: 'p01' }, { paperCode: 'P0I' }]) {
    blocked(verifyRow(review(override), release()), 'UNKNOWN_ROW');
  }
});

test('A5 novel and mixed-version pairs conflict only on the changed fields', () => {
  for (const field of ['dateText', 'startText']) {
    const result = verifyRow(review({ [field]: earlier[field] }), release());
    assert.equal(result.outcome, 'DIFFERENT');
    assert.equal(result.reasons[0].code, 'CONFLICTING_INFORMATION');
    assert.deepEqual(result.changedFields, [field]);
    assert.deepEqual(result.priorMatches, []);
  }
  assert.equal(verifyRow(review({ startText: '01:00 PM' }), release()).outcome, 'DIFFERENT');
});

test('A6 follows explicit links across reordered notices and recognizes reversions', () => {
  const data = release();
  const [base] = data.registry.notices;
  data.registry.notices.push(notice('R', 'M', [base.rows[0]]));
  const before = structuredClone(data);
  const result = verifyRow(review(earlier), data);
  assert.equal(result.outcome, 'LATEST');
  assert.equal(result.effectiveRow.noticeId, 'R');
  assert.deepEqual(data, before);
  data.registry.notices.reverse();
  assert.deepEqual(verifyRow(review(earlier), data), result);
  assert.equal(verifyRow(review(), data).outcome, 'EARLIER');
});

test('A6 branches are safe only for explicitly disjoint changes', () => {
  const data = release();
  const [base, amendment] = data.registry.notices;
  data.registry.notices.push(notice('S', 'B', [base.rows[1]]));
  assert.equal(verifyRow(review(), data).outcome, 'LATEST');
  assert.equal(verifyRow(review(unchanged), data).effectiveRow.noticeId, 'S');
  data.registry.notices.push(notice('T', 'S', amendment.rows));
  blocked(verifyRow(review(), data), 'HISTORY_GAP');
  assert.equal(verifyRow(review(unchanged), data).outcome, 'LATEST');
});

test('A6 missing replacement rows cannot inherit an older value', () => {
  const data = release();
  const amendment = data.registry.notices[1];
  Object.assign(amendment.revision, { kind: 'replaces', scope: 'all', affected: [] });
  blocked(verifyRow(review(unchanged), data), 'HISTORY_GAP');
  assert.equal(verifyRow(review(), data).outcome, 'LATEST');
});

test('A6 preserves intermediate revision links without treating other subjects as prior matches', () => {
  const data = release();
  const [base, amendment] = data.registry.notices;
  const bridge = notice('S', 'M', [base.rows[1]]);
  const latest = notice('T', 'S', [{ ...amendment.rows[0], startText: '03:00 PM' }]);
  data.registry.notices.push(latest, bridge);
  const result = verifyRow(review(), data);
  assert.equal(result.outcome, 'EARLIER');
  assert.deepEqual(result.citations.map(c => c.noticeId), ['B', 'M', 'S', 'T']);
  assert.deepEqual(result.priorMatches.map(row => row.noticeId), ['M']);
  assert.equal(result.effectiveRow.noticeId, 'T');
  bridge.revision.parentId = 'T';
  blocked(verifyRow(review(), data), 'HISTORY_GAP');
});

for (const [name, mutate] of Object.entries({
  'missing parent': revision => { revision.parentId = 'missing'; },
  'missing basis': revision => { revision.basis = null; },
  'cycle': revision => { revision.parentId = 'M'; },
  'unresolved notice': revision => { revision.kind = 'unresolved'; },
  'unknown scope': revision => { revision.scope = 'unknown'; },
  'contradictory coverage': revision => { revision.affected[0].semester = 'III'; },
})) {
  test('A6 blocks ' + name, () => {
    const data = release();
    mutate(data.registry.notices[1].revision);
    blocked(verifyRow(review(), data), 'HISTORY_GAP');
    if (name === 'unknown scope') blocked(verifyRow(review(unchanged), data), 'HISTORY_GAP');
  });
}

test('A7 verifies the explicit clock, check status and inclusive 24-hour boundary', () => {
  const data = release('official');
  const { check } = data.registry;
  for (const time of [data.evaluatedAt, '2030-03-09T17:30:00+05:30']) {
    check.lastSuccessAt = check.attemptedAt = time;
    const result = verifyRow(review(), data);
    assert.equal(result.outcome, 'LATEST');
    assert.equal(result.lastSuccessAt, time);
  }
  for (const time of ['2030-03-09T11:59:59Z', '2030-03-09T11:00:00Z', '2030-03-10T12:00:01Z']) {
    check.lastSuccessAt = check.attemptedAt = time;
    blocked(verifyRow(review(), data), 'STALE_CHECK');
  }
  check.lastSuccessAt = check.attemptedAt = data.evaluatedAt;
  for (const status of ['pending', 'failed']) {
    check.status = status;
    blocked(verifyRow(review(), data), 'CHECK_FAILED');
  }
  check.status = 'ok';
  check.lastSuccessAt = null;
  blocked(verifyRow(review(), data), 'CHECK_FAILED');
  const demo = release();
  demo.evaluatedAt = '2031-01-01T00:00:00Z';
  assert.equal(verifyRow(review(), demo).outcome, 'LATEST');
});

test('A7 blocks future source dates while allowing unknown publication dates and future exams', () => {
  const data = release('official');
  const amendment = data.registry.notices[1];
  assert.equal(verifyRow(review(), data).outcome, 'LATEST');

  amendment.publishedOn = '2030-03-15';
  blocked(verifyRow(review(), data), 'SOURCE_UNREVIEWED');
  amendment.publishedOn = '2030-03-10';
  amendment.retrievedAt = '2030-03-15T12:00:00Z';
  blocked(verifyRow(review(), data), 'SOURCE_UNREVIEWED');

  amendment.retrievedAt = '2030-03-10T17:30:00+05:30';
  assert.equal(verifyRow(review(), data).outcome, 'LATEST');
  amendment.retrievedAt = '2030-03-10T17:30:01+05:30';
  blocked(verifyRow(review(), data), 'SOURCE_UNREVIEWED');
});

test('A7 blocks unreliable sources including a compromised predecessor', () => {
  for (const change of [{ indexLinked: false }, { rowsChecked: false },
    { documentState: 'changed' }, { documentState: 'unavailable' }]) {
    const data = release();
    Object.assign(data.registry.notices[0].review, change);
    blocked(verifyRow(review(), data), 'SOURCE_UNREVIEWED');
  }
});

test('invalid registry and incomplete provenance fail closed', () => {
  for (const mutate of [
    registry => { registry.schemaVersion = 2; },
    registry => { registry.notices.push(registry.notices[0]); },
    registry => { registry.notices[0].snapshot = null; },
    registry => { registry.notices[0].rows[0].page = 0; },
    registry => { registry.notices[1].rows[0].dateText = '03/04/2030'; },
    registry => { registry.notices[1].documentUrl = 'javascript:void(0)'; },
    registry => { registry.notices[1].rows = [null]; },
    registry => { registry.notices[1].revision.affected = [null]; },
    registry => { registry.indexUrl = 'https://demo.invalid/'; },
  ]) {
    const data = release();
    mutate(data.registry);
    assert.equal(verifyRow(review(), data).outcome, 'INSUFFICIENT');
  }
  assert.equal(verifyRow(review(), null).outcome, 'INSUFFICIENT');
  assert.equal(verifyRow(null, release()).outcome, 'INSUFFICIENT');
});

test('conflicting scope metadata cannot override the indexed identity', () => {
  for (const field of ['publisher', 'session', 'series', 'mode']) {
    const data = release();
    const amendment = data.registry.notices[1];
    for (const record of [amendment, amendment.rows[0], amendment.revision.affected[0]]) {
      record[field] = 'other';
      blocked(verifyRow(review(), data), 'INVALID_REGISTRY');
      delete record[field];
    }
  }
});
