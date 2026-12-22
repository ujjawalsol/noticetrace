// Run against a fresh production build. All files and transcriptions are synthetic.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { checkCitations, checkOfficialExpiry, checkPdfLimits, checkRegistryTimeout, checkReleaseChange } from './review.mjs';

// An explicit origin exercises the same synthetic flows against workerd or workers.dev.
const target = process.argv[2];
if (target && !/^https:\/\/noticetrace\.[a-z0-9-]+\.workers\.dev$/.test(target) &&
    target !== 'http://127.0.0.1:8787') throw new Error('Expected NoticeTrace Worker origin');
const browser = await chromium.launch();
const server = target ? null : spawn(process.execPath, ['src/server/start.js'], {
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1', REGISTRY_MODE: 'demo' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  const origin = target ?? String((await once(server.stdout, 'data'))[0]).match(/http:\S+/)[0];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const marker = 'PRIVATE-TEST-97531';
  const pixelMarker = 'ORCHIDRIVER';
  const containsMarker = text => text.includes(marker) || text.includes(pixelMarker);
  let serverOutput = '';
  for (const stream of server ? [server.stdout, server.stderr] : []) {
    stream.on('data', chunk => { serverOutput += chunk; });
  }
  const leaks = [];
  const errors = [];
  let denyOcr = false;
  let failRefresh = false;
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.method() !== 'GET' || request.postData() ||
        !/^\/(?:$|assets\/|api\/v1\/registry$|api\/v1\/releases\/demo-1\/snapshots\/[BM]$|ocr\/eng\.traineddata\.gz$)/.test(url.pathname) ||
        containsMarker(request.url()) || containsMarker(JSON.stringify(request.headers())) || url.search) {
      leaks.push('unexpected network request');
      return route.abort();
    }
    if (denyOcr && url.pathname.startsWith('/ocr/')) return route.abort();
    if (failRefresh && url.pathname.endsWith('/registry')) return route.abort();
    return route.continue();
  });
  page.on('pageerror', error => errors.push(error.message));
  context.on('console', message => { if (containsMarker(message.text())) leaks.push('console'); });
  // Catch transient writes, including storage.key = value followed by immediate removal.
  const devtools = await context.newCDPSession(page);
  await devtools.send('DOMStorage.enable');
  for (const event of ['domStorageItemAdded', 'domStorageItemUpdated']) {
    devtools.on('DOMStorage.' + event, () => leaks.push('web storage write'));
  }
  await page.addInitScript(() => {
    window.storageWrites = [];
    for (const [prototype, methods] of [
      [IDBObjectStore.prototype, ['add', 'put']], [Cache.prototype, ['add', 'addAll', 'put']],
    ]) {
      for (const method of methods) {
        const original = prototype[method];
        prototype[method] = function (...args) {
          window.storageWrites.push(method);
          return original.apply(this, args);
        };
      }
    }
  });
  page.setDefaultTimeout(15000);
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const picker = page.locator('input[type=file]');
  const value = id => page.locator('#' + id).inputValue();
  const confirm = async () => {
    for (const box of await page.getByRole('checkbox').all()) await box.check();
  };
  async function verify(outcome) {
    await click('Verify row');
    await page.locator('[data-outcome=' + outcome + ']').waitFor();
    const observed = await page.evaluate(() => window.observedVerdicts.splice(0));
    assert.deepEqual(observed, [outcome], 'Unexpected or transient verdict before ' + outcome);
    assert.match(await page.locator('.verdict').innerText(), /Demo data/);
  }
  async function reset() {
    await click('Reset');
    assert.equal(await page.locator('canvas, .review, .verdict').count(), 0);
    assert.equal(await picker.inputValue(), '');
  }
  async function checkWidth() {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  // Record insertions and replacements, including a result removed before the next assertion.
  await page.addInitScript(() => {
    window.observedVerdicts = [];
    new MutationObserver(records => {
      for (const record of records) {
        if (record.oldValue) window.observedVerdicts.push(record.oldValue);
        for (const node of record.addedNodes) {
          if (node.dataset?.outcome) window.observedVerdicts.push(node.dataset.outcome);
        }
      }
    }).observe(document, { subtree: true, childList: true, attributeFilter: ['data-outcome'], attributeOldValue: true });
  });
  const flow = { page, click, picker, reset, confirm, verify };
  await checkRegistryTimeout(page, origin);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await checkWidth();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  const faq = page.locator('.answers summary').filter({ hasText: 'WhatsApp' });
  await faq.press('Enter');
  assert.equal(await page.locator('.answers details[open]').count(), 2);
  await faq.press('Enter');
  await page.getByRole('button', { name: 'Try the demo' }).press('Enter');
  await page.locator('.review').waitFor();
  assert.equal(await value('paperCode'), 'P01');
  assert.equal(await page.locator('input:checked').count(), 0);
  assert.equal(await page.locator('.guide').isVisible(), false);
  await reset();
  await page.locator('.intro .action:focus').waitFor();
  console.log('Responsive landing, FAQ, keyboard demo and reset focus passed');
  await checkPdfLimits(flow);
  await checkReleaseChange(flow);
  await checkOfficialExpiry(flow);
  await click('Timetable');
  await page.getByRole('button', { name: /English Literature/ }).click();
  const history = page.getByRole('dialog');
  assert.match(await history.innerText(), /Demo data/);
  assert.match(await history.innerText(), /12 March 2030.*09:00 AM/);
  assert.match(await history.innerText(), /14 March 2030.*11:00 AM/);
  assert.equal(await history.getByRole('link').count(), 2);
  await page.keyboard.press('Escape');
  await history.waitFor({ state: 'detached' });
  assert.ok(await page.locator('.subject:focus').count());
  await page.locator('nav').getByText('Verify a file').click();
  await picker.setInputFiles({ name: 'oversize.png', mimeType: 'image/png', buffer: Buffer.alloc(8 * 1024 * 1024 + 1) });
  await page.getByText(/Choose a nonempty file up to 8 MiB/).waitFor();
  assert.equal(await page.locator('canvas, .review').count(), 0);
  await reset();
  await page.locator('.drop').waitFor();
  const base = await readFile('registry/demo/B.pdf');
  await page.locator('.drop').evaluate((element, bytes) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([new Uint8Array(bytes)], 'demo.pdf', { type: 'application/pdf' }));
    for (const type of ['dragover', 'drop']) {
      element.dispatchEvent(new DragEvent(type, { bubbles: true, dataTransfer }));
    }
  }, [...base]);
  await page.locator('.review').waitFor();
  assert.equal(await page.locator('.row-picker option').count(), 7);
  assert.equal(await value('paperCode'), 'P01');
  assert.equal(await value('dateText'), '12 March 2030');
  assert.equal(await value('startText'), '09:00 AM');
  await verify('INSUFFICIENT');
  assert.equal(await page.locator('.comparison').count(), 0);
  await click('Edit review');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'publisher');
  await confirm();
  await verify('EARLIER');
  assert.equal(await page.locator('.comparison .different').count(), 4);
  assert.equal(await page.locator('.trace').count(), 2);
  assert.ok(await page.locator('.decision').evaluate(el => {
    const { x, y } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(x + 20, y + 40));
  }));
  assert.equal(await page.locator('.verdict a[href*="snapshots"]').count(), 2);
  await page.locator('.row-picker').selectOption('1');
  assert.equal(await page.locator('.verdict, input:checked').count(), 0);
  assert.equal(await value('paperCode'), 'P02');
  assert.equal(await value('dateText'), '13 March 2030');
  await confirm();
  await verify('LATEST');
  await page.locator('#startText').fill('15:00');
  assert.equal(await page.locator('.verdict').count(), 0);
  assert.equal(await page.locator('input:checked').count(), 6);
  assert.match(await page.locator('.field small').innerText(), /Original PDF text.*02:00 PM/);
  await confirm();
  await verify('DIFFERENT');
  assert.equal(await page.locator('.comparison .different').count(), 2);
  failRefresh = true;
  await click('Verify row');
  await page.getByRole('alert').waitFor();
  assert.equal(await page.locator('.verdict').count(), 0);
  failRefresh = false;
  // Hold a real registry response until the field that triggered it has changed.
  const gate = Promise.withResolvers();
  const received = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  const deadline = new Promise((_, reject) => {
    AbortSignal.timeout(15000).addEventListener('abort', () => reject(new Error('Delayed response test timed out')));
  });
  await page.route('**/api/v1/registry', async route => {
    const response = await route.fetch();
    received.resolve();
    await gate.promise;
    await route.fulfill({ response });
    delivered.resolve();
  }, { times: 1 });
  await click('Verify row');
  await Promise.race([received.promise, deadline]);
  await page.locator('#publisher').fill(marker);
  gate.resolve();
  await Promise.race([delivered.promise, deadline]);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.locator('.verdict').count(), 0);
  await verify('INSUFFICIENT');
  console.log('Text PDF, four verdicts, confirmation invalidation and failed refresh passed');

  // Render the demo page as real PNG/JPEG inputs and an image-only PDF.
  const [png, jpg] = await page.locator('canvas').evaluate(c =>
    ['image/png', 'image/jpeg'].map(type => c.toDataURL(type, 0.88)));
  const scan = await browser.newPage();
  await scan.setContent('<style>@page{margin:0;size:A4}body{margin:0}img{width:100%}</style><img src="' + png + '">');
  const scanPdf = await scan.pdf({ preferCSSPageSize: true });
  await scan.setContent('<div style="break-before:page">Synthetic page</div>'.repeat(11));
  const oversizedPdf = await scan.pdf();
  await scan.close();
  await reset();
  await picker.setInputFiles({ name: 'long.pdf', mimeType: 'application/pdf', buffer: oversizedPdf });
  await page.getByText(/Choose a PDF with up to 10 pages/).waitFor();
  await reset();
  await picker.setInputFiles('registry/demo/M.pdf');
  await page.getByLabel('PDF page').selectOption('2');
  await page.locator('.review').waitFor();
  assert.equal(await value('dateText'), '14 March 2030');
  await confirm();
  await verify('LATEST');
  await checkCitations(flow);
  // Keep the header in the JPEG. The second crop contains only the exam line.
  const revised = await page.locator('canvas').evaluate(canvas => {
    const band = document.querySelector('.highlight');
    const y = parseFloat(band.style.top) / 100;
    const h = parseFloat(band.style.height) / 100;
    function crop(top, end) {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height * (end - top);
      out.getContext('2d').drawImage(canvas, 0, -canvas.height * top);
      return out.toDataURL('image/jpeg', 0.92);
    }
    return { full: canvas.toDataURL(), cropped: crop(0, y + h * 2), row: crop(y - h, y + h * 2) };
  });
  await reset();
  await page.setViewportSize({ width: 360, height: 800 });
  for (const [sample, outcome] of [['Original timetable', 'EARLIER'], ['Revised timetable', 'LATEST']]) {
    await checkWidth();
    const button = page.getByRole('button', { name: new RegExp(sample) });
    await button.focus();
    await page.keyboard.press('Enter');
    await page.locator('.review').waitFor();
    await confirm();
    await verify(outcome);
    await checkWidth();
    assert.equal(await page.locator('.comparison .different').count(), outcome === 'LATEST' ? 0 : 4);
    const href = await page.locator('.trace a').last().getAttribute('href');
    assert.match(href, /snapshots\/M#page=2$/);
    assert.equal(await page.evaluate(async url => (await fetch(url)).headers.get('content-type'), href), 'application/pdf');
    await reset();
  }
  console.log('Desktop drop, unobstructed comparison, keyboard samples, mobile history and PDF links passed');
  const imageFile = (data, mimeType) => ({
    name: marker + '.' + mimeType.split('/')[1], mimeType, buffer: Buffer.from(data.split(',')[1], 'base64'),
  });
  for (const [name, mime] of [['full', 'image/png'], ['cropped', 'image/jpeg'], ['row', 'image/jpeg']]) {
    await picker.setInputFiles(imageFile(revised[name], mime));
    await page.locator('.review').waitFor({ timeout: 50000 });
    await verify('INSUFFICIENT');
    assert.equal(await value('dateText'), '14 March 2030');
    assert.equal(await value('startText'), '11:00 AM');
    const changes = [];
    const expected = { paperCode: 'P01' };
    const header = { publisher: 'Demo Institute', session: 'March 2030', programme: 'Demo Arts', semester: 'II' };
    if (name === 'row') {
      for (const key of Object.keys(header)) assert.equal(await value(key), '');
    } else Object.assign(expected, header);
    for (const [key, text] of Object.entries(expected)) {
      const original = await value(key);
      if (original !== text) {
        changes.push([key, original, text]);
        await page.locator('#' + key).fill(text);
      }
    }
    for (const box of await page.locator('input[type=checkbox]:enabled').all()) await box.check();
    await verify(name === 'row' ? 'INSUFFICIENT' : 'LATEST');
    if (name === 'row') {
      assert.match(await page.locator('.verdict').innerText(), /institution/i);
      assert.equal(await page.locator('.trace').count(), 0);
    } else {
      assert.match(await page.locator('.verdict').innerText(), /Reviewed transcription/);
      assert.match(await page.locator('.trace').last().innerText(), /Notice M · Page 2, Row 1/);
    }
    await checkWidth();
    console.log('Revised P01', name, 'passed, synthetic corrections', changes);
    await reset();
  }
  // Use a marker present only in rendered pixels and the resulting OCR text.
  const marked = await page.evaluate(text => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'black';
    ctx.font = '48px Arial';
    ctx.fillText('P01 ' + text + ' 14 March 2030 11:00 AM', 60, 120);
    return canvas.toDataURL();
  }, pixelMarker);
  const markedImage = imageFile(marked, 'image/png');
  await picker.setInputFiles(markedImage);
  await page.locator('.raw').waitFor({ timeout: 50000 });
  assert.ok((await page.locator('.raw').innerText()).includes(pixelMarker));
  await verify('INSUFFICIENT');
  await reset();
  const image = imageFile(png, 'image/png');
  for (const file of [image, imageFile(jpg, 'image/jpeg'), { name: 'scan.pdf', mimeType: 'application/pdf', buffer: scanPdf }]) {
    await picker.setInputFiles(file);
    await page.locator('.review').waitFor({ timeout: 50000 });
    assert.match(await page.locator('.method').innerText(), /OCR/);
    assert.equal(await value('dateText'), '12 March 2030');
    assert.equal(await value('startText'), '09:00 AM');
    assert.equal(await page.locator('input:checked').count(), 0);
    const corrected = [];
    for (const [field, expected] of Object.entries({
      publisher: 'Demo Institute', session: 'March 2030', programme: 'Demo Arts', semester: 'II', paperCode: 'P01',
    })) {
      const original = await value(field);
      if (original === expected) continue;
      corrected.push([field, original, expected]);
      await page.locator('#' + field).fill(expected);
      if (original) assert.ok((await page.locator('#' + field + ' ~ small').innerText()).includes(original));
    }
    await confirm();
    await verify('EARLIER');
    await checkWidth();
    console.log(file.mimeType, 'OCR passed, synthetic corrections', corrected);
    await reset();
  }

  await picker.setInputFiles(markedImage);
  await page.getByText(/Loading English OCR|Reading text/).waitFor();
  await click('Cancel');
  await picker.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('bad') });
  await page.getByRole('alert').waitFor();
  await reset();
  denyOcr = true;
  await picker.setInputFiles(image);
  await page.getByRole('alert').waitFor({ timeout: 50000 });
  assert.equal(await page.locator('canvas').count(), 1);
  assert.equal(await value('paperCode'), '');
  for (const [field, expected] of Object.entries({
    publisher: 'Demo Institute', session: 'March 2030', programme: 'Demo Arts', semester: 'II',
    paperCode: 'P01', dateText: '12 March 2030', startText: '09:00 AM',
  })) await page.locator('#' + field).fill(expected);
  await confirm();
  await verify('EARLIER');
  await reset();
  assert.deepEqual(await page.evaluate(async () => [
    localStorage.length, sessionStorage.length, (await indexedDB.databases()).length, (await caches.keys()).length,
  ]), [0, 0, 0, 0]);
  assert.deepEqual(await page.evaluate(() => window.observedVerdicts), []);
  assert.deepEqual(await page.evaluate(() => window.storageWrites), []);
  assert.equal(containsMarker(serverOutput), false, 'Marker reached server output');
  assert.deepEqual(errors, []);
  assert.deepEqual(leaks, []);
  console.log('Page selection, mobile width, cancellation, invalid files, blocked OCR, reset and privacy checks passed');
} finally {
  server?.kill();
  await browser.close();
}
