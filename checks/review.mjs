import assert from 'node:assert/strict';
import { release } from '../tests/fixtures.js';

// Small ASCII-only two-page PDFs. Each page-one failure has a usable page two.
function syntheticPdf(problem) {
  const stream = (text, extra = '') =>
    `<< ${extra} /Length ${text.length} >>\nstream\n${text}\nendstream`;
  const page = (content, size, extra = '') =>
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size}] /Resources << /Font << /F1 4 0 R >> >> /Contents ${content} 0 R ${extra} >>`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>',
    page(problem === 'text' ? 7 : 5, problem === 'size' ? '1 4000' : '600 400',
      problem === 'correction' ? '/Annots [7 0 R]' : ''),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    stream('BT /F1 16 Tf 30 360 Td (Demo data) Tj 0 -40 Td (Demo Institute March 2030 Demo Arts Semester II) Tj ' +
      '0 -50 Td (P01 English Literature) Tj 235 0 Td (14 March 2030) Tj 160 0 Td (11:00 AM) Tj ET'),
    page(5, '600 400'),
  ];
  if (problem === 'correction') {
    objects.push(
      '<< /Type /Annot /Subtype /FreeText /Rect [420 260 530 290] /F 4 /Contents (01:00 PM) ' +
        '/DA (/F1 16 Tf 0 g) /AP << /N 8 0 R >> >>',
      stream('1 1 1 rg 0 0 110 30 re f 0 g BT /F1 16 Tf 5 10 Td (01:00 PM) Tj ET',
        '/Type /XObject /Subtype /Form /BBox [0 0 110 30] /Resources << /Font << /F1 4 0 R >> >>'),
    );
  }
  if (problem === 'text') {
    const line = '(' + 'Demo data '.repeat(46) + ') Tj T* ';
    objects.push(stream('BT /F1 1 Tf 10 380 Td 1 TL ' + line.repeat(220) + 'ET'));
  }
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10, '0') + ' 00000 n \n';
  });
  const size = objects.length + 1;
  const xref = pdf.length;
  pdf += `xref\n0 ${size}\n0000000000 65535 f \n${offsets.join('')}`;
  pdf += `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return { name: problem + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf) };
}

export async function checkPdfLimits({ page, picker, reset, confirm, verify }) {
  const ocr = [];
  const watch = request => { if (request.url().includes('/ocr')) ocr.push(request.url()); };
  page.on('request', watch);
  for (const [problem, message] of [
    ['correction', /annotations/], ['text', /Too much text/], ['size', /unsupported dimensions/],
  ]) {
    await picker.setInputFiles(syntheticPdf(problem));
    const alert = page.getByRole('alert');
    assert.match(await alert.innerText(), message);
    assert.equal(await page.locator('canvas, .review, .verdict').count(), 0);
    const pages = page.getByLabel('PDF page');
    await pages.selectOption('2');
    await page.locator('.review').waitFor();
    assert.equal(await page.locator('input:checked').count(), 0);
    await confirm();
    await verify('LATEST');
    await pages.selectOption('1');
    await alert.waitFor();
    assert.equal(await page.locator('.review, .verdict').count(), 0);
    await reset();
  }
  page.off('request', watch);
  assert.deepEqual(ocr, []);
  console.log('Annotated, over-limit and extreme PDF pages blocked without OCR. Page two remained usable.');
}

export async function checkCitations({ page, verify }) {
  const source = page.locator('.trace a').last();
  // Headless Chromium downloads PDFs. Other builds may navigate to the viewer.
  const popup = page.context().waitForEvent('page').then(async tab => {
    const opened = await Promise.race([
      tab.waitForEvent('download', { timeout: 15000 }),
      tab.waitForEvent('framenavigated', { predicate: frame => frame.url().startsWith('blob:'), timeout: 15000 }),
    ]);
    assert.match(opened.url(), /^blob:.*#page=2$/);
    if ('failure' in opened) assert.equal(await opened.failure(), null);
    await tab.close();
  });
  await source.click();
  await popup;
  assert.equal(await page.locator('[data-outcome=LATEST]').count(), 1);

  for (const failure of [404, 503, 'offline', 'wrong bytes', 'wrong type']) {
    await page.route('**/snapshots/M', route => {
      if (failure === 'offline') return route.abort();
      if (typeof failure === 'number') return route.fulfill({ status: failure });
      return route.fulfill({ contentType: failure === 'wrong type' ? 'text/html' : 'application/pdf', body: 'changed' });
    }, { times: 1 });
    await source.click();
    await page.getByRole('alert').filter({ hasText: 'cited document' }).waitFor();
    assert.equal(await page.locator('.verdict').count(), 0);
    assert.equal(await page.locator('input:checked').count(), 8);
    await verify('LATEST');
  }
  console.log('Checked citation opened at page 2. Failed citations cleared the result and allowed retry.');
}

function revisedRegistry(registry) {
  registry.releaseId = 'demo-2';
  const root = '/api/v1/releases/demo-2';
  registry.indexUrl = root + '/index';
  const [base, amendment] = registry.notices;
  function add(id, parentId, row) {
    const notice = structuredClone(amendment);
    notice.id = notice.snapshot.id = id;
    notice.revision.parentId = parentId;
    notice.revision.basis.clause = 'Demo amendment ' + id + ' to ' + parentId + ' for ' + row.paperCode;
    notice.revision.affected = [{ programme: row.programme, semester: row.semester, paperCode: row.paperCode }];
    notice.rows = [row];
    registry.notices.push(notice);
  }
  add('S', 'M', { ...base.rows[1], startText: '15:00' });
  add('T', 'S', { ...amendment.rows[0], startText: '01:00 PM' });
  for (const notice of registry.notices) notice.documentUrl = root + '/snapshots/' + notice.id;
}

export async function checkReleaseChange({ page, click, confirm, verify, reset }) {
  await page.getByRole('button', { name: /Revised timetable/ }).click();
  await page.locator('.review').waitFor();
  await confirm();
  let failed = false;
  const path = '**/api/v1/registry';
  const rotate = async route => {
    const data = await (await route.fetch()).json();
    revisedRegistry(data.registry);
    if (failed) data.registry.check.status = 'failed';
    await route.fulfill({ json: data });
  };
  await page.route(path, rotate);
  await verify('EARLIER');
  assert.match(await page.locator('.comparison').innerText(), /01:00 PM/);
  assert.match(await page.locator('.verdict').innerText(), /demo-2/);
  await reset();
  assert.equal(await page.locator('.sample').count(), 4);
  await click('Timetable');
  const subject = page.getByRole('button', { name: /English Literature/ });
  assert.match(await page.locator('tbody tr').filter({ hasText: 'English Literature' }).innerText(), /01:00 PM/);
  assert.equal(await page.locator('main footer a').getAttribute('href'), '/api/v1/releases/demo-2/index');
  await subject.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  const links = await dialog.getByRole('link').allTextContents();
  assert.deepEqual(links.map(link => link.split(',')[0]), ['Notice B', 'Notice M', 'Notice S', 'Notice T']);
  assert.doesNotMatch(await dialog.innerText(), /15:00/);
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await subject.evaluate(el => document.activeElement === el));
  await page.locator('nav button').first().click();
  failed = true;
  await click('Timetable');
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('tbody').count(), 0);
  await page.unroute(path, rotate);
  await click('Retry');
  await subject.waitFor();
  await page.locator('nav button').first().click();
  const help = page.getByRole('button', { name: 'How it works' });
  await help.press('Enter');
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await help.evaluate(el => document.activeElement === el));
  console.log('Release rotation, intervening citations, focus restoration and failed index check passed.');
}

export async function checkRegistryTimeout(page, origin) {
  const gate = Promise.withResolvers();
  await page.route('**/api/v1/registry', async route => {
    const response = await route.fetch();
    await gate.promise;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.goto(origin);
  await page.getByText('Loading notice registry…').waitFor();
  await page.getByRole('button', { name: 'Try again' }).click({ timeout: 18000 });
  await page.locator('.drop').waitFor();
  gate.resolve();
  console.log('Stalled first registry request timed out and retry loaded the landing page.');
}

export async function checkOfficialExpiry({ page, click }) {
  // Use only the synthetic .invalid fixture. Never contact a publisher.
  const path = '**/api/v1/registry';
  let requests = 0;
  const controlledClock = route => {
    const data = release('official');
    data.evaluatedAt = ++requests === 1 ? '2030-03-11T11:59:59Z' : '2030-03-11T12:00:01Z';
    return route.fulfill({ json: data });
  };
  await page.route(path, controlledClock);
  await click('Timetable');
  await page.locator('tbody').waitFor();
  await page.getByRole('alert').filter({ hasText: 'outside the allowed time window' }).waitFor();
  assert.equal(await page.locator('tbody').count(), 0);
  assert.equal(requests, 2);
  await page.unroute(path, controlledClock);
  await click('Retry');
  await page.locator('tbody').waitFor();
  await page.locator('nav button').first().click();
  console.log('Open synthetic official timetable rechecked at expiry and blocked stale rows.');
}
