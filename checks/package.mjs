// GNU tar, run after a clean Vite build. Only the demo registry ships.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';

const archive = 'release/noticetrace-demo.tar.gz';
await mkdir('release', { recursive: true });
execFileSync('tar', [
  '--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner',
  '--mode=u+rwX,go+rX,go-w', '-czf', archive,
  'README.md', 'package.json', 'package-lock.json', 'checks/smoke.mjs',
  'dist/index.html', 'dist/assets',
  'src/server/app.js', 'src/server/site.js', 'src/server/release.js', 'src/server/start.js',
  'src/domain/history.js', 'src/domain/normalize.js', 'src/domain/registry.js', 'src/domain/verify.js',
  'registry/demo/registry.json', 'registry/demo/B.pdf', 'registry/demo/M.pdf',
], { stdio: 'inherit' });
console.log(createHash('sha256').update(await readFile(archive)).digest('hex'), archive);
