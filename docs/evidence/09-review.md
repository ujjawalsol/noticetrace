# P09 · Independent repository review

**[Follow-up and validation](#follow-up-and-validation)** records the subsequent fixes. The original findings and release recommendation below describe the pre-fix implementation.

**2026-12-22 · GPT-6.3 Astra · High reasoning effort** (model and effort confirmed by the user). Reviewed the full tree at `2cda088841447fc0a4bf000c32cc43cc5d66d798` on `main`. Original finding line numbers refer to that commit.

**Release recommendation — hold.** A visible PDF correction disappeared from both the preview and the proposed time. Confirming the displayed row produced a false latest match. A separate release-switch test gave two different indexed times for the same paper in the same tab. Both need regression tests before release. No application, configuration, fixture or test changes are included in this review.

## Findings

### 1. High · A PDF correction can disappear from the evidence being confirmed

[src/client/extraction/pdf.js:51](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/extraction/pdf.js#L51) disables all annotations. The text reader also sees the underlying page. I used a synthetic P01 page with the demo header, 14 March 2030 and 11:00 AM, with a visible FreeText correction displaying 01:00 PM over the time. Poppler rendered 01:00 PM. The NoticeTrace canvas and start field both showed 11:00 AM. Confirming the seven displayed values and alignment returned `LATEST`. The visible 01:00 PM should yield `DIFFERENT` if readable, or require clarification. No confirmation was bypassed.

Detect relevant annotations before review. If their appearance cannot be reproduced reliably, block comparison on that page and request a flattened screenshot. Otherwise render the visible appearance without executing actions and derive proposals from that rendering. Test both the preview and verdict. The documented rendering limitation in [Architecture, line 79](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/docs/ARCHITECTURE.md?plain=1#L79) is invisible to the student. [AGENTS.md:34](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L34)

### 2. High · A fresh verification can contradict the timetable in the same tab

[src/client/Review.jsx:105–108](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/Review.jsx#L105) consumes a fresh response locally. [src/client/main.jsx:194–202](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/main.jsx#L194) keeps the initial response until a separate refresh. I loaded demo-1, then served a synthetic demo-2 on verification with P01 moved to 01:00 PM. The result showed 01:00 PM. Opening Timetable immediately showed 11:00 AM and the demo-1 index URL with no new request. The same cache can outlive an official check's 24-hour window.

Share the latest validated release and its issue state across views. Invalidate stale browse data on failed refresh and recheck on entering a view that presents the effective timetable. Keep the student's transcription local. Test a release change and a fresh failed check while the tab stays open. [AGENTS.md:33](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L33)

### 3. Medium · Failed citations leave a successful verdict in place

[src/client/Review.jsx:64–66](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/Review.jsx#L64) opens an unchecked snapshot in a new tab. After a latest result, I returned 404 `SNAPSHOT_NOT_FOUND` for M, as can happen after a release rotates. The new tab showed JSON while the original retained `LATEST` with no recovery message. The test at [checks/extraction.mjs:201–203](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/checks/extraction.mjs#L201) only fetches a working PDF.

On a user-initiated citation request, fetch the pinned snapshot, check status and content type, and open the returned bytes at the cited page. Clear the affected verdict and offer retry on failure. Keep the request specific to the public citation. Test 404, 503 and offline cases against [the recovery contract](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/docs/ARCHITECTURE.md?plain=1#L202).

### 4. Medium · Ambiguous AM/PM text becomes an unambiguous proposal

[src/domain/extract.js:37](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/domain/extract.js#L37) and [lines 84–94](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/domain/extract.js#L84) accept a valid prefix even when the remaining text contradicts it. With the demo header and `P01 14 March 2030 11:00 AM/PM`, `extractPage` proposed `11:00 AM` and set `ambiguous` to false. The same happened with `11:00 AM or PM`. Using `proposedFields` and the test release, pending fields gave `INSUFFICIENT`, but confirming the unchanged proposals and alignment gave `LATEST`.

Reject competing meridiem cues in the time cell, leave the start blank and require a correction from visible evidence. Preserve the working explicit range case, such as `11:00 AM – 01:00 PM`. Test both alternatives through extraction and comparison. [AGENTS.md:34](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L34)

### 5. Medium · The PDF text limit can start OCR and produce uncaught stream errors

[src/client/extraction/pdf.js:17–19](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/extraction/pdf.js#L17) awaits `reader.cancel()` without a reason. With an active stream over 60,000 characters (220 lines of 460 synthetic characters), the installed PDF.js 6.5.438 rejected cancellation with `cancel must have a valid reason`. [Lines 55–58](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/extraction/pdf.js#L55) swallowed that error as empty text. Chromium reported errors enqueuing and closing the stream, requested the OCR worker and language data, and displayed “PDF scan OCR”. This spends more resources after a deliberate limit is reached.

Create the limit error first, pass it to cancellation and preserve it even if cleanup rejects. Keep deliberate limit failures separate from ordinary missing text. Test a multi-chunk stream and assert a bounded error, no OCR request and no page errors.

### 6. Medium · Valid digests can accompany impossible source pages

[src/server/release.js:23–29](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/server/release.js#L23) checks the signature and digest. [src/domain/registry.js:57](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/domain/registry.js#L57) and [line 86](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/domain/registry.js#L86) only require positive page numbers. In a temporary copy I changed M's basis page to 98 and row page to 99, leaving its two-page PDF and digest unchanged. `loadRelease` retained both snapshots and `verifyRow(review(), ...)` returned `LATEST` with `#page=99`. This requires a manifest error. The committed demo locators are correct.

Add a publication check against the actual page count of each checked snapshot for both row and revision references. Block publication on unreadable documents or out-of-range pages. Retain human review of the text and scope. [AGENTS.md:33](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L33)

### 7. Medium · The timetable history omits intervening amendment evidence

[src/client/main.jsx:176–183](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/main.jsx#L176) iterates row versions. A notice can connect two revisions without supplying a new row for this paper. I served a synthetic B → M → S → T registry in Chromium. S amended P02 and T amended P01 through S. P01's result linked B, M, S and T. Its timetable dialog linked only B, M and T, although T explicitly named S.

Render the ordered citations and join row values by notice ID. Show intervening notices as links with their basis page and clause, without assigning another paper's values to P01. Extend the existing domain case to the dialog. [AGENTS.md:33](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L33)

### 8. Medium · An unreadable first page prevents selecting a valid second page

[src/client/Verify.jsx:81–89](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/Verify.jsx#L81) places the page picker inside the successful preview branch. [src/client/extraction/pdf.js:42–47](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/extraction/pdf.js#L42) already knows the page count before validating the selected page. A two-page synthetic PDF with a 1 × 4000 point first page and a regular timetable on page 2 showed an unsupported-dimensions error and zero page selectors. Retry opens the same page.

Expose the validated page count separately from preview success. Keep page selection available after a page-specific failure and discard any previous review when switching. Retain the file-wide size and page-count limits.

### 9. Medium · A stalled initial registry request blocks every view

[src/client/main.jsx:194–202](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/main.jsx#L194) aborts on effect cleanup only. Holding the first registry request open for 13 seconds left “Loading notice registry…” with no retry control. The request has no application deadline. The comparison path already times out after 12 seconds.

Use a shared bounded registry request for initial load, refresh and verification. Distinguish timeout from a superseded request so the existing retry UI appears. Test a stalled request followed by a successful retry and a late first response.

### 10. Low · The dialog Close button loses keyboard position

[src/client/main.jsx:166](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/main.jsx#L166) unmounts the dialog directly. Opening English Literature with the keyboard and pressing Escape restored focus to the subject. Activating Close with Enter instead left focus on the document body, and the next Tab did not reach the adjacent source link.

Call the native dialog's `close()` from the button and let `onClose` update React state, or restore the opener explicitly. Assert focus after both dismissal paths for history and help.

### 11. Medium · The privacy test misses transient storage and OCR-only log output

[checks/extraction.mjs:285–290](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/checks/extraction.mjs#L285) checks storage once after reset. A write during review followed by removal on reset would pass. The [console check](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/checks/extraction.mjs#L38) looks for a marker used as a filename and edited field, absent from the actual image text. The server's output is not checked for that marker. This is a test gap. I observed no student data leak.

Use a unique synthetic string inside the input image and assert it was recognized. Observe storage writes throughout the flow and inspect browser and server output for the marker, including cancellation. Keep the final empty-storage assertion. [AGENTS.md:32](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L32)

## Independent checks and limitations

| Review activity | Observed result |
| --- | --- |
| `git status -sb`, `git branch -vv`, `git remote -v`, `git ls-remote origin refs/heads/main`, `git ls-files`, `git log --oneline --decorate`, path history and selected patches | Clean starting tree. Local and remote main agreed. Both origin URLs identified the expected GitHub repository. Inspected 13 commits including the engine recovery checkpoint, future-date change, UI, test expansion and OCR offsets. Earlier completion reports supplied no test results for this review. |
| Source, tests, architecture, acceptance matrix, package scripts, lockfile, Vite and Express configuration | Pure ESM comparison takes registry and time explicitly. The engine checks review, scope, freshness, provenance and ancestry before comparing date/time pairs. The repository ships synthetic data only. Historical activity before the recovery checkpoint cannot be reconstructed from this history. |
| `sha256sum registry/demo/*.pdf`, `pdftotext -layout` on both PDFs, `pdfinfo registry/demo/M.pdf` | Both hashes matched. B's six rows agreed with the JSON. M page 1 limits the amendment to P01, page 2 gives 14 March at 11:00 AM. P02 keeps B. No official publisher records were supplied or validated. |
| `node -v`, `npm -v`, `npm ls --depth=0`, `npm audit --omit=dev --audit-level=high` | Node v26.13.0, npm 12.2.2. Direct dependencies resolved. npm reported zero known vulnerabilities for the production tree queried. Development packages were excluded from the advisory check. The local worker's [core import](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/src/client/extraction/ocr.worker.js#L4) resolved to the locked transitive `tesseract.js-core` 7.0.0 in this npm layout. |
| `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` | Lint and Vite build passed. Node and coverage runs each passed 63/63, zero skipped. Domain and server coverage was 94.29% lines and 95.43% branches. The metric excludes client code and reports zero lines exercised for the server entry point. |
| `npm run test:browser` | Passed against the production build in Chromium, including four outcomes, failed refresh, cancellation, reset, 360 px checks and local OCR. Actual synthetic OCR needed corrections including PO1 to P01 and ll to II. These runs do not measure real-world accuracy. |
| Temporary probes outside the repository, run with `python3 fixtures.py`, `pdftoppm`, `node --input-type=module`, `node review.cjs`, `node more.cjs` and `node chain.cjs` | Used synthetic PDF pages, a copied registry, the real engine, and Playwright on a temporary loopback server with controlled responses. Reproductions appear above. Timetable widths of 320, 360, 768, 800, 940, 1024 and 1280 CSS pixels showed no horizontal page overflow. A markup-like notice title and edited field remained literal with no corresponding HTML elements. |

Sandbox restrictions initially blocked DNS, nine HTTP tests and Chromium startup. The affected checks succeeded with the required network or loopback access. The separate review probes exposed the failures above even though the committed suites passed.

**Privacy and security scope.** Reviewed the React text and link rendering, IDs, publisher host checks, read-only routes, safe JSON errors, snapshot mapping, file signatures, dimensions, worker cancellation and storage paths. The browser suite detected no unexpected requests, console marker or residual storage in its scenarios, subject to finding 11. No student files or real publisher data were used.

**Readiness and instructions.** The local production build ran. No live deployment, production HTTPS configuration, real-device or screen-reader session, other browser engines, sustained memory test or exhaustive A1–A9 release rehearsal was verified. The scenarios above include a false latest result, so the [release gate](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/docs/TEST_PLAN.md?plain=1#L61) remains unmet. The [repository rules](https://github.com/ujjawalsol/noticetrace/blob/2cda088841447fc0a4bf000c32cc43cc5d66d798/AGENTS.md?plain=1#L31-L39) require visible evidence, explicit links and separate fixture reporting. This stage records review findings only. The user's document-only instruction leaves the plan, application and tests unchanged.

## Review request

> Perform an independent senior-level code review of the complete NoticeTrace repository.
>
> Do not rely on previous completion reports. Inspect the actual source code, configuration, tests and git history.
>
> Review:
>
> - Verification correctness and false-positive risks.
> - OCR uncertainty handling.
> - Official data provenance and revision relationships.
> - File processing and resource-exhaustion risks.
> - Input validation, XSS and security.
> - Privacy and accidental data retention.
> - API design and error handling.
> - Dependency usage.
> - Code maintainability.
> - Accessibility and responsive behavior.
> - Test quality and missing scenarios.
> - Deployment readiness.
> - Compliance with AGENTS.md.
>
> For each finding, provide severity, affected file and line, explanation, reproduction where possible and a recommended correction.
>
> Do not modify application code during the initial review.
>
> Create docs/evidence/09-review\.md containing genuine review findings. Commit and push only this review document after checking it contains no secrets or private information.

## Follow-up and validation

**2026-12-22 · P09 corrections · GPT-6.3 Astra · High reasoning effort** (user-confirmed session settings). Work began on clean `main` at the published review commit `01428d0`. The original review remains above. The corrections preserve the four outcomes, mandatory confirmations, server clock, registry schema, read-only HTTP routes and local student-file processing. No new packages or publisher records were added.

**Decision.** The false latest result from finding 1 did not recur. The annotated page was blocked before review. The changed release in finding 2 supplied the same effective time in both views. Each row below describes the scope actually exercised. Real official records and live deployment remain unverified.

| Finding | Correction and observed regression result |
| --- | --- |
| 1 · Hidden PDF correction | [PDF handling](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/extraction/pdf.js#L54) checks reported display annotations before rendering. The FreeText overlay over 11:00 AM now prompts for a screenshot. There was no canvas, transcription, OCR request or verdict on that page. Plain links without an appearance remain supported. |
| 2 · Inconsistent releases | [Review](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/Review.jsx#L142) shares the successful public response with [the application](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/main.jsx#L212). Browsing reloads the registry before exposing rows. A synthetic demo-2 retained the former 11:00 AM as a prior row and moved P01 to 01:00 PM. The confirmed former row returned `EARLIER`. Reset showed all four demo-2 samples and Timetable showed 01:00 PM with the demo-2 index. A failed check suppressed the table. A separate synthetic official response crossed 24 hours while open and the timetable rechecked and hid stale rows. |
| 3 · Failed citations | [Result citation handling](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/Review.jsx#L16) checks the response type and SHA-256 before opening the returned bytes. Chromium handed off the checked PDF with `#page=2`. Each of 404, 503, offline, changed bytes and wrong content type removed the verdict, preserved eight checked boxes and permitted a successful retry. |
| 4 · AM/PM uncertainty | [Row parsing](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/domain/extract.js#L93) left four competing suffix variants blank even at confidence 100. Confirmation without a start yielded `INSUFFICIENT`. A visible correction to 01:00 PM yielded `DIFFERENT`. An explicit two-time range retained its first time. |
| 5 · Text resource limit | [Text streaming](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/extraction/pdf.js#L17) counts items and characters before filtering. Cancellation receives an error and the task is destroyed without waiting for a worker acknowledgment. The long stream produced the size message with no OCR request or uncaught page error. |
| 6 · Impossible locators | [Release loading](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/server/release.js#L6) opens the referenced pages of a copy of each digest-checked PDF. Row page 99, basis page 98 and unreadable bytes with a matching digest were tested separately. Each marked M unavailable, returned HTTP 503 for M and blocked comparison with `SOURCE_UNREVIEWED`. The original checked buffer is retained for valid files. |
| 7 · Intervening evidence | [History](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/main.jsx#L176) renders the ordered citations. P01 linked B → M → S → T without displaying S's P02 time of 15:00. |
| 8 · Page selection | [Page controls](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/Verify.jsx#L83) use the page count independently of the preview. For an annotated, oversized-text or extreme-dimension first page, page 2 opened without confirmations and yielded `LATEST` after review. Returning to page 1 discarded the verdict. |
| 9 · Stalled requests | [Registry fetch](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/schedule.js#L5) combines cancellation with a 12-second deadline for loading, refreshing and comparing. A held first response exposed Try again and retry loaded the landing page. The existing late comparison test continued to reject edited-away results. |
| 10 · Dialog focus | [Native dismissal](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/src/client/main.jsx#L166) restored keyboard focus to the triggering subject and help buttons after Enter on Close. Escape restored focus to the subject. |
| 11 · Privacy coverage | [Browser instrumentation](https://github.com/ujjawalsol/noticetrace/blob/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7/checks/extraction.mjs#L21) watched Web Storage changes, page-level IndexedDB and Cache writes, browser console, request metadata and server output. A separate synthetic string drawn into image pixels appeared in the OCR line. The marked image was also used for cancellation. No monitored write, unexpected request or marker in logs was observed. Final local and session storage, database and cache counts were zero. |

### Commands and checks

- `git status -sb`, `git branch -vv`, `git remote -v`, `git log -2 --oneline`, `git ls-remote origin refs/heads/main` and inspection of the implementation confirmed the starting branch, history and expected GitHub destination. Node v26.13.0 and npm 12.2.2 were used. Loopback checks and GitHub operations used the required sandbox permissions.
- `npm test` passed 66/66 with no skips. `npm run test:coverage` also passed with 94.47% lines, 95.57% branches and 98.63% functions in the configured domain/server scope. The entry point runs separately in browser and production smoke checks.
- `npm run lint` and `npm run build` passed. `npm run test:browser` passed against the production build, including [the new scenarios](../../checks/review.mjs), all four outcomes, manual recovery after blocked OCR, page and row switching, editing, reset, 360 px checks and desktop drop. The real worker still required synthetic paper-code and semester corrections on PNG, JPEG and scanned PDF inputs. No premature or false latest match was observed in the executed cases.
- `node --input-type=module` invoked `loadRelease({ mode: 'official', ... })` against the checkout. **Unavailable** with `ENOENT` because `registry/official/registry.json` is absent. A loopback probe spawned `node src/server/start.js` separately with `REGISTRY_MODE=official` and `REGISTRY_MODE=demo`. Missing official configuration returned 503 for the registry and demo snapshot path. The demo registry, home page, index and both PDF paths returned 200. The [synthetic official tests](../../tests/foundation.test.js) used temporary copies, controlled timestamps and reserved .invalid hosts. Both snapshots, digests and ancestry passed with the approved host. The unapproved host and stale check were rejected.
- I reviewed the actual source and test diffs and repeated the original PDF cases with temporary `node limits.cjs` and `node popup.cjs` probes outside the repository. They confirmed the three page errors and the successful citation download with the page fragment. No private input or generated test files were added to the repository.

### Follow-up review and limits

The first cancellation fix awaited PDF.js and could stall when the worker had already finished. The revised path reports the limit immediately and cleans up the task. Two early browser assertions also needed correction. A new notice preserving the prior pair makes that pair superseded, and headless Chromium downloads the PDF instead of navigating a viewer. The final tests check those observed behaviors.

- The verified annotation case is blocked conservatively. Some harmless annotations will also require a screenshot. PDF.js cannot guarantee exact reproduction of every viewer, font or layer. Manual comparison against the complete visible document remains necessary.
- Page validation confirms that a referenced page opens. A maintainer must still verify printed rows, clauses, scope, publisher control and retrieval information. No university source authenticity or real-world recognition rate is claimed.
- Checked result links need a secure browser context and a permitted tab. Direct publisher navigation and browser-managed downloads are outside the app's error handling. An open timetable requests reevaluation at expiry, subject to browser timer scheduling. No live notice monitoring was introduced.
- Tests used synthetic data and Chromium. They do not exhaust worker-internal storage, OS retention, other engines, physical devices, assistive technology, sustained load or every manual A1–A9 variation. The findings have targeted regression coverage. This is not a production release certification.

### Correction request

> Resolve the verified findings from the independent NoticeTrace code review.
>
> Prioritize critical and high-severity correctness, security and privacy defects.
>
> Implement proportionate fixes for medium-severity findings.
>
> Preserve approved application behavior, API contracts and MVP scope.
>
> Add or update regression tests wherever necessary.
>
> Run:
>
> - Complete test suite.
> - Linting.
> - Production build.
> - Official notice registry validation.
> - Primary user workflow smoke tests.
>
> Perform a follow-up review of the corrected implementation.
>
> Update docs/evidence/09-review\.md with actual resolutions and remaining accepted limitations.
>
> Do not claim that all findings are resolved unless the actual implementation verifies this.
>
> Commit and push validated changes according to AGENTS.md.
