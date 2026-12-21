# P07 · Test

The user confirmed **GPT-6.3 Astra** with **Medium** reasoning effort. The starting tree was clean on `main` at `f9b3018`, matching the verified GitHub origin.

## User prompt

> Complete the NoticeTrace Test lifecycle milestone.
>
> Inspect the actual test coverage and acceptance criteria.
>
> Add meaningful unit, API integration and essential end-to-end tests.
>
> Cover:
>
> - Latest indexed record matching.
> - Superseded timetable detection.
> - Changed exam dates and timings.
> - Incorrect subject identifiers.
> - Subjects shared between different semesters.
> - Partial and cropped timetable input.
> - OCR uncertainty and ambiguous dates.
> - Missing official records.
> - Invalid and oversized files.
> - Malformed API requests.
> - Security-sensitive input.
> - Verification engine false positives.
> - Main user verification workflow.
>
> Target at least 25 meaningful tests if appropriate. Do not create redundant tests merely to increase the count.
>
> Run the complete test suite and collect actual outputs, including failures and coverage where configured.
>
> Do not weaken expected results to make tests pass.
>
> Create docs/evidence/07-test.md with the actual results and untested scenarios.
>
> Commit and push validated test changes. If genuine application defects remain, report them clearly for the next Debug milestone rather than falsely marking the suite as passing.

## Baseline and decisions

I compared [A1–A9](../PROBLEM.md#measurable-acceptance-criteria) with the [test plan](../TEST_PLAN.md), test sources, registry loader, Express routes and browser workflow. The baseline build passed. `npm test && npm run test:browser` passed with 50 Node tests and a separate Chromium script. Existing checks already exercised all four verdicts, near-miss subject codes, ambiguous dates, repeated keys, invalid files, altered PDFs, malformed paths and source freshness.

I added 11 Node tests and extended the existing browser script. No production code, fixture records or expected outcomes changed. Node's built-in coverage reporter required no new dependency.

| Scope | Added checks |
| --- | --- |
| [Verification](../../tests/verify.test.js) · A2, A3, A6, A7 | The same code and printed pair across three semesters must yield EARLIER, LATEST and DIFFERENT respectively. A missing intermediate row, competing bases, empty official register or unsafe publisher URL blocks a match. |
| [Extraction](../../tests/extract.test.js) · A4, A5, A9 | A perfect OCR score proposing a superseding date and time cannot bypass independent review. A confirmed ambiguous date stays insufficient. Reject an oversized input before reading its bytes. |
| [HTTP and loader](../../tests/foundation.test.js) · A7, A9 | No demo fallback when the official directory is absent. A downloadable amendment cannot replace a missing predecessor. Malformed writes and query values leave public data unchanged. Check HEAD responses and prevent internal exception details from reaching clients. Official mode uses synthetic fixtures with reserved .invalid URLs in a temporary directory. |
| [Production browser](../../checks/extraction.mjs) · A1, A3, A8, A9 | Check history before upload, oversized file recovery, delayed registry response after editing, full and cropped revised rows, demo labels and transient verdicts. Observe verdict insertions and changes in the DOM during the workflow. |

## Observed results

Linux, Node.js v26.13.0, npm 12.2.2 and Playwright 1.65.1. The HTTP and browser suites used temporary loopback ports. See [captured test output](07-results.txt) for the individual checks, timing, coverage report and browser observations. Repeated test names in the second Node run are omitted.

| Command | Final result |
| --- | --- |
| `npm run lint -- --deny-warnings` | Passed. |
| `npm run build` | Production Vite build passed. |
| `npm test` | 61 passed, 0 failed, 0 skipped, 0 cancelled. |
| `npm run test:coverage` | Same 61 passed. Domain and server totals were 94.25% lines, 95.15% branches and 98.55% functions. |
| `npm run test:browser` | Passed in headless Chromium at 1280 × 900 and 360 × 800. No unexpected verdicts, page exceptions or monitored privacy violations. |

The full PNG and header-preserving JPEG from M page 2 produced INSUFFICIENT before review. OCR read `PO1` and `ll` in place of `P01` and `II`. The script corrected the fields against the known fixture, confirmed alignment and observed LATEST with notice M, page 2, row 1. A JPEG containing only the line had no institution, session, programme or semester. It remained INSUFFICIENT with no citations after confirming the visible fields. B's corrected P01 images and scanned PDF yielded EARLIER. A changed time alone yielded DIFFERENT. No false latest or premature matches were observed on these cases.

## Limits and Debug handoff

No failing automated checks or reproducible application defects remained in the exercised scenarios. The OCR substitutions above are repeatable limitations. Do not silently replace lookalike characters.

- Coverage includes all domain and server JavaScript, including 0% line coverage for the server entry point in the Node process. The browser run launches it separately. React, browser adapters and workers are outside the coverage percentages.
- No live university registry, private student documents, additional languages or unfamiliar timetable layouts were tested. The browser suite used generated crops and synthetic transcriptions. It cannot establish real-world OCR accuracy.
- Physical devices, non-Chromium browsers, assistive technologies, all PDF encodings, password protection, the full timeout window and all manual A1–A9 variations remain unverified. The privacy checks inspect expected browser requests, storage and console markers. They do not audit deployment logs or every browser cache. This is a test milestone, with full release acceptance still pending.
