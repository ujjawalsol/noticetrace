# P11 · Automate

2026-12-22 · GPT-6.3 Astra · High reasoning effort (user-confirmed session settings). Started on clean main at `1dece88`, tracking origin/main. Checked `git status -sb`, `git branch -vv`, `git remote -v`, history and `git ls-remote origin refs/heads/main`. Both URLs identified the expected repository and the hashes agreed.

## Decisions

[CI](../../.github/workflows/ci.yml) runs on pushes and pull requests except evidence-only changes. It uses read-only repository access, no persisted checkout credentials, Ubuntu 24.04 and Node 26.13.0. The checkout and setup-node v6 revisions were resolved with GitHub CLI. The workflow shares the local validation script and adds the Chromium run after building. No scraping, publishing or deployment occurs.

[Registry checks](../../checks/registry.mjs) reuse the application loader and source and history gates. The audit covers the union of recorded rows and declared affected keys. It checks retained bytes, digests and page references, reports review failures and enforces official freshness and approved publisher hosts. It never persists the loader's availability flags. A local snapshot check cannot establish live publisher availability or the truth of a transcribed clause.

## Local results

- `npm ci --include=dev --no-audit --no-fund` installed 123 packages in a fresh temporary tree with Node 26.13.0 and npm 12.2.2. npm blocked the optional Tesseract OpenCollective postinstall. Loopback and GitHub operations used sandbox permissions.
- `npm run validate` passed in the clean tree and workspace. Lint passed, demo-1 had two verified PDFs and six row histories, Node passed 69/69 with zero skips, and the production build and smoke tests passed.
- No official release was supplied. The default audit explicitly skipped that directory. `npm run check:registry -- --official` exited 1 with ENOENT as expected. Synthetic official fixtures covered approved and rejected hosts, valid snapshots and stale evidence. Temporary fixtures also covered missing and changed PDFs, unchanged manifest bytes, missing parents and an affected key without a row. No real university data was validated.
- `npm run test:browser` passed using installed Chromium in the clean tree, including real OCR, confirmation, citation failures, registry rotation, cancellation, mobile width and monitored privacy checks.

## Task prompt

> Complete the NoticeTrace Automate lifecycle milestone.
>
> Create a GitHub Actions CI workflow that runs on relevant pushes and pull requests.
>
> The workflow must perform:
>
> - Reproducible dependency installation.
> - Code linting.
> - Official notice registry and version relationship validation.
> - Automated tests.
> - Production build.
>
> Create reusable scripts for repeatable local validation and notice registry integrity checks.
>
> Where practical, verify registered document hashes and report stale or unavailable sources without silently altering verified records.
>
> Do not introduce unreliable automatic scraping or production deployment merely to add automation.
>
> Commit and push the workflow. Verify the actual hosted GitHub Actions execution using available GitHub access.
>
> If hosted CI fails, investigate and fix the real failure. If hosted status cannot be accessed, report that limitation.
>
> Create docs/evidence/11-automate.md documenting actual automation results.

## Hosted execution

[GitHub Actions run 51035801449](https://github.com/ujjawalsol/noticetrace/actions/runs/51035801449) completed successfully on the main push of `2996f7871934c469893d54d042b70132c7e73419`. The validate job took 1 minute 24 seconds. Verified the exact head SHA and push event with `gh run list --commit`, `gh run watch 51035801449 --exit-status` and `gh run view 51035801449 --json event,headSha,status,conclusion,url,jobs`.

Every hosted step succeeded. Selected lines from `gh run view 51035801449 --log` confirmed the official directory skip, two verified demo PDFs, six row histories, 69 passing tests, production smoke checks and Chromium privacy and recovery checks. No hosted failure required a retry. The pull request trigger is configured but no pull request was opened for this verification. This evidence-only follow-up is excluded from workflow triggers.
