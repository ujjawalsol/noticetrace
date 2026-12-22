import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { validRelease } from '../domain/registry.js';

async function validPages(bytes, rows, basis) {
  // Pass a copy to PDF.js so the original verified buffer stays available to Express.
  const task = getDocument({ data: new Uint8Array(bytes), stopAtErrors: true, verbosity: 0 });
  try {
    const pdf = await task.promise;
    const pages = new Set(rows.map(row => row.page));
    if (basis) pages.add(basis.page);
    for (const number of pages) {
      if (number > pdf.numPages) return false;
      await pdf.getPage(number);
    }
    return true;
  } finally {
    await task.destroy();
  }
}

export async function loadRelease({ mode = 'demo', hosts = [], root = new URL('../../registry/', import.meta.url) } = {}) {
  if (!['official', 'demo'].includes(mode)) throw new Error('Invalid registry mode');
  const directory = new URL(mode + '/', root);
  const registry = JSON.parse(await readFile(new URL('registry.json', directory), 'utf8'));
  if (registry.mode !== mode || !validRelease(registry)) throw new Error('Invalid registry data');

  if (mode === 'official') {
    const links = [registry.indexUrl, ...registry.notices.map(notice => notice.documentUrl)];
    if (links.some(link => !hosts.includes(new URL(link).host))) {
      throw new Error('Unapproved publisher host');
    }
  }

  // Serve the exact bytes checked here for the lifetime of this release.
  const snapshots = new Map();
  for (const { snapshot, review, rows, revision } of registry.notices) {
    if (review.documentState !== 'reviewed') continue;
    const path = new URL(snapshot.id + '.pdf', directory);
    const bytes = await readFile(path).catch(() => null);
    if (!bytes || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
        createHash('sha256').update(bytes).digest('hex') !== snapshot.sha256 ||
        !await validPages(bytes, rows, revision.basis).catch(() => false)) {
      review.documentState = 'unavailable';
      continue;
    }
    snapshots.set(snapshot.id, bytes);
  }
  return { registry, snapshots };
}
