# NoticeTrace v1.0.0-demo.1 · Release notes and submission audit

[Evidence Pack](INDEX.md) · [Judging matrix](INDEX.md#judging-criteria-traceability) · [Demo walkthrough](../../README.md#try-the-demo)

## Release notes

This runnable competition demo compares one reviewed exam row with a fictional timetable and its amendment. Open the original P01 to see both changed fields, then try the revised row. A crop without the necessary context stays unresolved. OCR runs locally and the user must check seven fields and their alignment. The four outcomes describe the indexed row only.

Use Linux x86-64, Node.js 26.13.0, npm 12.2.2 and GNU tar 1.34 for the tested build. The first installation needs npm access or a populated cache.

```sh
git clone --branch v1.0.0-demo.1 --depth 1 https://github.com/ujjawalsol/noticetrace.git
cd noticetrace
npm ci --include=dev
npm run release
sha256sum release/noticetrace-demo.tar.gz
npm run test:smoke
npm start
```

Open [NoticeTrace on localhost](http://127.0.0.1:3000/). The [isolated runtime instructions](../../README.md#deploy-on-an-isolated-linux-host) cover unpacking and installing production dependencies separately. No hosted application or university verification service is offered.

Expected archive SHA-256 on the tested toolchain

```text
c05369aa18fae011b335c6e3bdd835d9f5e2a526efa403217379999f06d2fa0e
```

The archive contains the current README and package metadata. The older [Ship digest](10-ship.md) belongs to that stage's revision. This final audit changes only the evidence directory, which the [packager](../../checks/package.mjs) excludes.

## Independent checks

> Perform the final independent submission-readiness audit of NoticeTrace.
>
> Inspect the actual repository rather than relying on previous stage reports.
>
> Prepare a final release tag and release notes after all required checks pass.

Codex used the session setting last confirmed by the user, GPT-6.3 Astra with Medium effort. The audit combined Git and GitHub CLI inspection, source and test review, clean installations, isolated processes, browser checks and document verification. The user chose a runnable release and reserved competition submission for themselves.

| Required deliverable | Audit result |
| --- | --- |
| Public repository, history and instructions | **PASS** · GitHub reported PUBLIC. A fresh HTTPS clone, local main and remote main agreed at [e8d589d](https://github.com/ujjawalsol/noticetrace/commit/e8d589d8cbe7d5faea5a5b623178c4a60aaed42e) before the audit edits. `git log --reverse --shortstat` showed 19 commits including the recovery checkpoint, tests, separate review and fixes. [AGENTS.md](../../AGENTS.md) is tracked. |
| Evidence of stages and models | **PASS** · All eight stages link to prompts, model and effort records, artifacts and commits. Two earlier activities outside the numbered sessions lack confirmed settings. The [index](INDEX.md#how-to-read-the-record) distinguishes retrospective explanations and browser captures from user testimony. |
| Runnable application | **PASS** · Clean installations, identical archives, an isolated production installation and Chromium workflows succeeded. The scope is the synthetic demo. |

### Commands and observations

- `npm ci --include=dev --no-audit --no-fund` installed 123 packages in each clean checkout. npm blocked the optional Tesseract OpenCollective postinstall. The local OCR worker ran successfully.
- `npm run validate` passed lint, registry validation, 69 Node tests with zero failures or skips, the Vite production build and smoke checks. `npm run test:coverage` passed the same tests with 91.83% lines, 95.42% branches and 97.33% functions for domain and server code. Browser code is excluded. The entry point runs separately.
- The registry audit verified both demo PDFs and six histories. `npm run check:registry -- --official` exited 1 with ENOENT as expected for the missing optional official directory. Official-mode tests use synthetic records.
- `npm run release` in both checkouts produced the digest above. `cmp` confirmed identical archives. After extraction into a separate directory, `npm ci --omit=dev --no-audit --no-fund` installed 87 packages. `npm run test:smoke` passed there. The home page and health endpoint both returned HTTP 200 on the documented port.
- `npm run test:browser` passed in the second checkout. Running the source checkout's `checks/extraction.mjs` from the extracted runtime also passed. A temporary 360 px probe initially read the loading screen. Waiting for the registry before inspecting the page resolved the timing error.
- `gh run view` confirmed [the successful push run for e8d589d](https://github.com/ujjawalsol/noticetrace/actions/runs/51037641505), including Chromium, and [the original automation run](https://github.com/ujjawalsol/noticetrace/actions/runs/51035801449). [CI](../../.github/workflows/ci.yml) excludes branch changes confined to the evidence directory.

### Acceptance on demo-1

All nine [acceptance groups](../TEST_PLAN.md#acceptance-matrix) passed in the exercised cases. No false latest match, premature match or monitored privacy leak was observed.

| Group | Observed result |
| --- | --- |
| A1 | Full revised PNG and header-preserving JPEG required review. Both corrected rows matched M page 2. |
| A2 | P01 on B yielded EARLIER with both changes and citations. P02 remained LATEST on B. |
| A3 | A row-only crop stayed INSUFFICIENT. A temporary browser probe filtered for revised P01 before loading a headerless PNG. All four context fields stayed empty. Unit tests separated cohorts and blocked duplicate keys. |
| A4 | Individual synthetic confidence-100 errors in code, date and time blocked pending review and yielded EARLIER after correction. The tests also blocked uncertain alignment and high-confidence false proposals. |
| A5 | Ambiguous dates and times, missing evidence and unknown identities blocked comparison. Changing the revised start to 01:00 PM produced DIFFERENT. |
| A6 | Tests blocked missing parents, cycles, competing changes and unsupported scope. Browser history retained intervening citations. |
| A7 | Tests rejected stale, failed, future and unreviewed evidence, invalid snapshot pages and changed bytes. A failed citation cleared the verdict. |
| A8 | Chromium showed demo labels, history and cited results. Both registry links returned bytes matching the displayed digests. `pdftotext -layout` confirmed B's rows and M's P01-only amendment. |
| A9 | Mobile images, cancellation, reset during OCR, delayed responses and monitored request, storage and log checks passed. OCR still confused P01 with PO1 and II with lookalike letters. |

### Evidence limits

The public README and index returned HTTP 200. Relative links and headings were checked against the checkout. The [review](09-review.md) now pins 42 line references to the reviewed or corrected commit. Both excluded [historical candidate PDFs](03-foundation.md#source-review) returned HTTP 404 twice. Their original locators and digests remain recorded. No publisher data was added or substituted.

The evidence demonstrates a reproducible workflow on synthetic English examples. It cannot establish real-world OCR accuracy, completeness of university coverage, independent user demand, cross-browser support or physical-device accessibility. The earlier workflow setup and original recovered engine session have unknown settings. No separate user-supplied session screenshots were available. No competition score is inferred.
