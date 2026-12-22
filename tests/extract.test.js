import assert from 'node:assert/strict';
import test from 'node:test';
import { extractPage, proposedFields } from '../src/domain/extract.js';
import { verifyRow } from '../src/domain/verify.js';
import { DocumentError, inspectFile, pageScale } from '../src/client/extraction/files.js';
import { release } from './fixtures.js';

const token = (text, y, x = 0, confidence = null) => ({ text, x, y, height: 16, confidence });
const header = token('Demo Institute · March 2030 · Demo Arts · Semester II', 5);
const row = token('P01 English Literature 12 March 2030 09:00 AM', 60);

test('rebuilds PDF rows by coordinates across columns, preserving codes and explicit time ranges', () => {
  const page = extractPage([
    token('02:00 PM', 84, 420), token('09:00 AM – 12:00 PM', 61, 420),
    token('13 March 2030', 82, 250), token('12 March 2030', 60, 250),
    token('CS-001', 62), token('2412081102', 84), header,
    token('Published 1 December 2026', 28),
  ]);
  assert.deepEqual(page.rows.map(r => [r.paperCode, r.dateText, r.startText, r.ambiguous]), [
    ['CS-001', '12 March 2030', '09:00 AM', false],
    ['2412081102', '13 March 2030', '02:00 PM', false],
  ]);
  assert.equal(proposedFields(page, page.rows[0]).startText.confidence, null);
});

test('word confidence stays local and OCR proposals require correction and confirmation', () => {
  const page = extractPage([
    token('Demo Institute March 2030 Demo Arts Semester II', 10, 0, 98),
    token('PO1', 60, 0, 32), token('12 March 2030', 61, 100, 99),
    token('09:00', 59, 300, 97), token('AM', 60, 360, 72),
  ]);
  const fields = proposedFields(page, page.rows[0]);
  assert.deepEqual([fields.paperCode.confidence, fields.dateText.confidence, fields.startText.confidence], [32, 99, 72]);
  const compare = () => verifyRow({ fields, alignment: 'confirmed' }, release()).outcome;
  assert.equal(compare(), 'INSUFFICIENT');
  for (const field of Object.values(fields)) field.review = 'confirmed';
  assert.equal(compare(), 'INSUFFICIENT');
  fields.paperCode.value = 'P01';
  assert.equal(fields.paperCode.proposal, 'PO1');
  assert.equal(compare(), 'EARLIER');
});

test('a missing time stays empty even when a nearby line supplies a plausible one', () => {
  const page = extractPage([token('P01 12 March 2030', 50), token('09:00 AM', 66)]);
  const fields = proposedFields(page, page.rows[0]);
  assert.equal(fields.paperCode.value, 'P01');
  assert.equal(fields.startText.value, '');
  assert.equal(fields.session.value, '');
  assert.equal(page.rows[0].ambiguous, true);
});

test('multiple cells, competing headings and ambiguous formats require manual review', () => {
  const page = extractPage([header, row,
    token('Other College · March 2030 · Demo Arts · Semester II', 85),
    token('P02 03/04/2030 09:00', 110), token('P03 2030-03-14 10:00 AM 11:00 AM', 130),
    token('P04 P05 2030-03-14 10:00 AM', 155), token('P06 2030-03-15 2030-03-16 14:00', 185),
  ]);
  assert.deepEqual(page.header, {});
  assert.deepEqual(page.rows.map(r => r.ambiguous), [false, true, true, true, true]);
  for (const r of page.rows.slice(2)) assert.deepEqual([r.paperCode, r.dateText, r.startText], ['', '', '']);
  const fields = proposedFields(page, page.rows[1]);
  assert.equal(fields.dateText.proposal, '03/04/2030');
  assert.equal(fields.startText.proposal, '09:00');
});

test('no evidence is borrowed between pages, empty OCR or manual row selections', () => {
  const first = extractPage([header, row]);
  const next = extractPage([row]);
  assert.equal(first.header.semester.value, 'II');
  assert.deepEqual(next.header, {});
  assert.equal(proposedFields(first, null).dateText.value, '');
  assert.deepEqual(extractPage([]), { rows: [], header: {} });
});

test('file checks reject mismatches, empty, oversized, corrupt and excessive image dimensions', async () => {
  const file = (bytes, type) => new File([new Uint8Array(bytes)], 'demo', { type });
  const png = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82];
  for (const input of [
    file([], 'image/png'), file([37, 80, 68, 70, 45], 'image/jpeg'),
    file([255, 216, 255, 224, 255, 255], 'image/jpeg'),
    file([...png, 0, 0, 20, 0, 0, 0, 20, 0], 'image/png'),
    file([255, 216, 255, 192, 0, 8, 8, 40, 0, 0, 20, 1], 'image/jpeg'),
    { size: 8 * 1024 * 1024 + 1 },
  ]) await assert.rejects(inspectFile(input), DocumentError);
});

test('limits bound canvas size, extreme page shapes, token counts and candidate counts', () => {
  assert.equal(pageScale(4000, 4000, 3), 0.5);
  assert.equal(pageScale(4000, 200, 3), 0.8);
  assert.throws(() => pageScale(1, 100000, 3));
  assert.throws(() => extractPage(Array(6001).fill(row)));
  assert.throws(() => extractPage(Array.from({ length: 101 }, (_, i) => token(row.text, i * 25))));
});

test('A4 high-confidence errors that exactly reproduce the revision still need independent review', () => {
  const page = extractPage([header, token('P01 14 March 2030 11:00 AM', 60, 0, 100)]);
  const fields = proposedFields(page, page.rows[0]);
  const compare = () => verifyRow({ fields, alignment: 'confirmed' }, release());
  for (const field of Object.values(fields)) {
    if (field.region === 'header') field.review = 'confirmed';
  }
  assert.deepEqual(compare().reasons.map(r => r.field), ['paperCode', 'dateText', 'startText']);
  for (const [name, value] of [['paperCode', 'P01'], ['dateText', '12 March 2030'], ['startText', '09:00 AM']]) {
    assert.equal(compare().outcome, 'INSUFFICIENT');
    assert.equal(fields[name].confidence, 100);
    Object.assign(fields[name], { value, review: 'confirmed' });
  }
  assert.equal(compare().outcome, 'EARLIER');
  assert.equal(fields.dateText.proposal, '14 March 2030');
});

test('A5 manually confirmed ambiguous numeric dates never become date conflicts', () => {
  const page = extractPage([header, token('P01 03/04/2030 11:00 AM', 40)]);
  const fields = proposedFields(page, page.rows[0]);
  for (const field of Object.values(fields)) field.review = 'confirmed';
  const result = verifyRow({ fields, alignment: 'confirmed' }, release());
  assert.equal(result.outcome, 'INSUFFICIENT');
  assert.equal(result.reasons[0].code, 'AMBIGUOUS_VALUE');
  assert.equal(result.reasons[0].field, 'dateText');
});

test('A9 oversized files are rejected before reading any bytes', async () => {
  const file = { size: 8 * 1024 * 1024 + 1, arrayBuffer: () => assert.fail('unexpected read') };
  await assert.rejects(inspectFile(file), /8 MiB/);
});

test('OCR score location follows the semester, even when it repeats earlier header text', () => {
  for (const [prefix, semester] of [
    ['Demo Institute · March 2030 · Demo Arts · Semester', 'I'],
    ['Demo Institute March 2030 Demo Arts Semester', '3'],
    ['Demo Institute · March 2030 · Demo Arts II · Semester', 'II'],
  ]) {
    const page = extractPage([token(prefix, 10, 0, 96), token(semester, 10, 420, 35), row]);
    const fields = proposedFields(page, page.rows[0]);
    assert.equal(fields.semester.proposal, semester);
    assert.equal(fields.semester.confidence, 35);
    assert.equal(fields.programme.confidence, 96);
    assert.equal(fields.semester.review, 'pending');
  }
});

test('OCR score location separates a numeric paper code from the year before it', () => {
  for (const [dateScore, codeScore] of [[96, 35], [35, 96]]) {
    const page = extractPage([
      token('14 March 2030', 50, 0, dateScore), token('203', 50, 150, codeScore),
      token('English', 50, 300, 96), token('11:00 AM', 50, 450, 96),
    ]);
    const fields = proposedFields(page, page.rows[0]);
    assert.equal(fields.paperCode.proposal, '203');
    assert.equal(fields.paperCode.confidence, codeScore);
    assert.equal(fields.dateText.confidence, dateScore);
  }
});

test('A5 competing meridiem cues cannot become confirmed latest proposals', () => {
  for (const time of ['11:00 AM/PM', '11:00 AM or PM', '11:00pm / AM', '11:00 AM PM']) {
    const page = extractPage([header, token('P01 14 March 2030 ' + time, 50, 0, 100)]);
    const fields = proposedFields(page, page.rows[0]);
    assert.equal(page.rows[0].ambiguous, true);
    assert.equal(fields.startText.proposal, '');
    assert.equal(fields.startText.confidence, null);
    for (const field of Object.values(fields)) field.review = 'confirmed';
    const compare = () => verifyRow({ fields, alignment: 'confirmed' }, release());
    assert.equal(compare().outcome, 'INSUFFICIENT');
    assert.equal(compare().reasons[0].field, 'startText');
    fields.startText.value = '01:00 PM';
    assert.equal(compare().outcome, 'DIFFERENT');
  }
  const range = extractPage([token('P01 14 March 2030 11:00 AM – 01:00 PM', 50)]);
  assert.equal(range.rows[0].startText, '11:00 AM');
  assert.equal(range.rows[0].ambiguous, false);
});
