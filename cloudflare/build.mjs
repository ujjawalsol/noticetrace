import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { auditRelease } from '../checks/registry.mjs';
import { loadRelease } from '../src/server/release.js';
import { siteMetadata } from '../src/server/site.js';
import { headers } from './headers.js';

// Keep the filesystem and PDF.js in the build. Only the two reviewed demo
// documents and their registry enter the Worker bundle.
const root = new URL('./.build/', import.meta.url);
const output = new URL('public/', root);
const dist = new URL('../dist/', import.meta.url);
const options = { mode: 'demo' };
const audit = await auditRelease(options, new Date().toISOString());
if (audit.errors.length) throw new Error(audit.errors.join('\n'));
const { registry, snapshots } = await loadRelease(options);
if (snapshots.size !== registry.notices.length) throw new Error('Missing verified snapshot');
await rm(root, { recursive: true, force: true });
await mkdir(new URL('assets/', output), { recursive: true });
await mkdir(new URL('ocr/', output));
await writeFile(new URL('registry.json', root), JSON.stringify(registry));
const imports = [];
const entries = [];
for (const [id, bytes] of snapshots) {
  const key = 'pdf' + imports.length;
  await writeFile(new URL(key + '.pdf', root), bytes);
  imports.push(`import ${key} from './${key}.pdf';`);
  entries.push(`[${JSON.stringify(id)}, ${key}]`);
}
await writeFile(new URL('snapshots.js', root),
  imports.join('\n') + '\nexport default new Map([' + entries.join(', ') + ']);\n');

// Only files under public/ are visible as static assets. Cloudflare negotiates compression.
const rules = ['/*', ...Object.entries(headers).map(([key, value]) => '  ' + key + ': ' + value)];
for (const name of await readdir(new URL('assets/', dist))) {
  if (name.endsWith('.br')) continue;
  await copyFile(new URL('assets/' + name, dist), new URL('assets/' + name, output));
  if (/-[\w-]{8}\.[a-z0-9]+$/.test(name)) {
    rules.push('/assets/' + name, '  Cache-Control: public, max-age=31536000, immutable');
  }
}
await copyFile(new URL(import.meta.resolve('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')),
  new URL('ocr/eng.traineddata.gz', output));
// The assigned workers.dev origin, verified after initial provisioning.
const origin = 'https://noticetrace.ujjawalsol.workers.dev';
const site = siteMetadata(await readFile(new URL('index.html', dist), 'utf8'), origin);
await writeFile(new URL('index.html', output), site.html);
await writeFile(new URL('robots.txt', output), site.robots);
await writeFile(new URL('sitemap.xml', output), site.sitemap);
await writeFile(new URL('_headers', output), rules.join('\n') + '\n');

const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== '_headers');
const sizes = await Promise.all(files.map(file => stat(file.parentPath + '/' + file.name).then(info => info.size)));
const largest = Math.max(...sizes);
if (files.length > 20000 || largest > 25 * 1024 ** 2) throw new Error('Workers Free asset limit exceeded');
console.log(`${audit.checked} checked PDFs, ${audit.identities} histories, ${files.length} static files, largest ${largest} bytes`);
