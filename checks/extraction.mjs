// Run against a fresh production build. All files and transcriptions are synthetic.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const server = spawn(process.execPath, ['src/server/start.js'], {
  env: { ...process.env, PORT: '0', HOST: '127.0.0.1', REGISTRY_MODE: 'demo' },
  stdio: ['ignore', 'pipe', 'inherit'],
});

try {
  const [output] = await once(server.stdout, 'data');
  const origin = String(output).match(/http:\S+/)[0];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const marker = 'PRIVATE-TEST-97531';
  const leaks = [];
  const errors = [];
  let denyOcr = false;
  let failRefresh = false;
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin || request.method() !== 'GET' || request.postData() ||
        !/^\/(?:$|assets\/|api\/v1\/registry$|api\/v1\/releases\/demo-1\/snapshots\/[BM]$|ocr\/eng\.traineddata\.gz$)/.test(url.pathname) ||
        request.url().includes(marker) || url.search) {
      leaks.push('unexpected network request');
      return route.abort();
    }
    if (denyOcr && url.pathname.startsWith('/ocr/')) return route.abort();
    if (failRefresh && url.pathname.endsWith('/registry')) return route.abort();
    return route.continue();
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.text().includes(marker)) leaks.push('console'); });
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
  }
  async function reset() {
    await click('Reset');
    assert.equal(await page.locator('canvas, .review, .verdict').count(), 0);
    assert.equal(await picker.inputValue(), '');
  }
  async function checkWidth() {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.goto(origin);
  await page.locator('nav').getByText('Verify a file').click();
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
  await page.locator('#publisher').fill(marker);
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

  await picker.setInputFiles(image);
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
  assert.deepEqual(errors, []);
  assert.deepEqual(leaks, []);
  console.log('Page selection, mobile width, cancellation, invalid files, blocked OCR, reset and privacy checks passed');
} finally {
  server.kill();
  await browser.close();
}
