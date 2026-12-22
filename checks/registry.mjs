import { lstat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolveHistory } from '../src/domain/history.js';
import { rowKey } from '../src/domain/normalize.js';
import { checkIssue, sourceIssue } from '../src/domain/registry.js';
import { loadRelease } from '../src/server/release.js';

// Check the same retained bytes and evidence as the application. Never refresh
// timestamps, retrieve publisher URLs or serialize the loader's in-memory flags.
export async function auditRelease(options, evaluatedAt) {
  const { registry, snapshots } = await loadRelease(options);
  const errors = [];
  const check = checkIssue(registry, evaluatedAt);
  if (check) errors.push(check.code + ': ' + check.message);
  const keys = new Map();
  for (const notice of registry.notices) {
    const issue = sourceIssue({ ...registry, notices: [notice] }, evaluatedAt);
    if (issue) errors.push(issue.code + ' ' + notice.id + ': ' + issue.message);
    if (!snapshots.has(notice.snapshot.id)) {
      errors.push('Unavailable snapshot ' + notice.snapshot.id + '. Check review state, file, SHA-256 and cited pages.');
    }
    // An affected key can be absent from every row. It still needs a predecessor.
    for (const row of [...notice.rows, ...notice.revision.affected]) keys.set(rowKey(row), row);
  }
  for (const [key, row] of keys) {
    const { issue } = resolveHistory(registry, key);
    if (issue) errors.push(issue.code + ' ' + JSON.stringify(row.paperCode) + ': ' + issue.message);
  }
  return { releaseId: registry.releaseId, checked: snapshots.size, identities: keys.size, errors };
}

async function main() {
  const hosts = (process.env.PUBLISHER_HOSTS ?? '').split(',').map(host => host.trim()).filter(Boolean);
  const modes = ['demo'];
  const official = await lstat(new URL('../registry/official/', import.meta.url)).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (official || hosts.length || process.env.REGISTRY_MODE === 'official' || process.argv.includes('--official')) {
    modes.push('official');
  } else {
    console.log('official: SKIPPED. No official release supplied. Use --official to require one.');
  }
  const evaluatedAt = new Date().toISOString();
  for (const mode of modes) {
    try {
      const result = await auditRelease({ mode, hosts }, evaluatedAt);
      console.log(mode + '/' + result.releaseId + ': ' + result.checked + ' verified PDFs, ' +
        result.identities + ' row histories checked at ' + evaluatedAt);
      for (const error of result.errors) console.error(mode + ': ' + error);
      if (result.errors.length) process.exitCode = 1;
    } catch (error) {
      console.error(mode + ': ' + (error.code ?? (error instanceof SyntaxError ? 'Malformed JSON' : error.message)) + '. Check registry.json, mode and publisher hosts.');
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
