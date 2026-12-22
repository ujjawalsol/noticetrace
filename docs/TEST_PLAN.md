# NoticeTrace acceptance and test plan

Run `npm test` for the deterministic domain suite covering comparison rules in A1–A7 and the [foundation tests](../tests/foundation.test.js) for the loader, HTTP responses, PDF integrity and timetable resolution. The [extraction tests](../tests/extract.test.js) check word geometry, competing rows, confidence, ambiguous values, file signatures and limits. Run the browser checks separately. The full plan tests [A1–A9](PROBLEM.md#measurable-acceptance-criteria) against the [architecture](ARCHITECTURE.md).

Run `npm run test:coverage` on the tested Node.js v26.13.0 environment to repeat the Node suite with built-in coverage for domain and server JavaScript, including unloaded files. The separate browser run exercises the production client and server entry point outside these metrics. See [P07 results](evidence/07-test.md).

## Document extraction checks

Install Chromium with `npx playwright install chromium`. Run `npm run build` followed by `npm run test:browser`. The [Playwright script](../checks/extraction.mjs) starts Express on a temporary loopback port. It uses the committed demo PDFs and creates PNG, JPEG and image-only PDF inputs from the rendered base page in memory.

Require six candidates from B, P02 on the second row and the revised P01 on M page 2. A switch of row or page must clear confirmations and results. Require the correct P01 date and start for each OCR format. Record actual corrections to identifiers and context before expecting EARLIER. Test incomplete confirmation, edits, fresh comparisons, failed refresh, a PDF over ten pages, corrupt input, cancellation and manual entry after worker failure. Inspect same-origin requests, storage, console markers, mobile overflow and reset. These scenarios cover part of the acceptance matrix. Run the remaining manual and release checks independently.

On desktop, drop B into the landing page, submit before confirmation and check that no comparison appears. Return to editing with keyboard focus, confirm the row and check both changed fields and the two citations. Check the preview does not cover the result. On mobile, open both demo samples with Enter. Confirm the original and revised rows separately, check highlights and verify the revised PDF response and page link.

## Independent test evidence

The [unit fixtures](../tests/fixtures.js) model the following **synthetic demo data** with placeholder digests. The browser and HTTP checks use the [demo registry](../registry/demo/registry.json) and labeled PDFs with computed hashes. The base PDF also includes P03–P06. Independently read the pages and label the expected outcome, reason or changed fields and citations before running extraction or comparison.

| Fixture | Printed values and scope | Expected effective state |
| --- | --- | --- |
| Base B, page 1 | Row 1 has P01 on 12 March 2030 at 09:00 AM. Row 2 has P02 on 13 March 2030 at 02:00 PM. | Both rows cite B. |
| Amendment M, page 2 | Explicitly amends B for P01 alone to 14 March 2030 at 11:00 AM. | P01 cites M. P02 still cites B. |
| Alternative releases | Vary one condition at a time, including a replacement, a competing amendment and a change reverting P01 to its base values. | Use only the named variation in each case. Keep the baseline B plus M intact. |

Use screenshots of the demo pages and independently cropped or degraded versions. Keep the original image visible during review. Inject controlled OCR proposals for repeatable error cases and exercise the actual local worker separately. Use an injected server time and synthetic check metadata to test official freshness policy without publishing a real-source demo.

## Acceptance matrix

Run each variation separately and record its own result. Outcome names refer to the four local results in the architecture. A pending review or transport error must never display a previous match.

| ID | Exercise | Required outcome |
| --- | --- | --- |
| A1 | Review M's P01 as a full PNG and as a JPEG crop retaining all seven fields and row alignment. Attempt comparison before and after confirmation. | No match before confirmation. Both confirmed runs yield LATEST with M page 2, the same values and the reviewed-transcription label. |
| A2 | Review B's P01, then B's P02 against B plus M. | P01 yields EARLIER with both date and time highlighted, B page 1, M page 2 and amendment basis. P02 yields LATEST with B page 1. No image-age claim. |
| A3 | Keep only code and time. Separately omit programme, semester, publisher or session. Try filling the gap through history filters. Repeat a paper code across programmes and semesters, then duplicate a full key within one source notice. | Every missing-context case yields INSUFFICIENT with the missing field named. Browsing cannot supply it. Distinct cohorts resolve independently. Duplicate identity yields INSUFFICIENT with AMBIGUOUS_ROW. |
| A4 | Inject a wrong date digit, P0I for P01 and an adjacent row's time, one at a time. Include a high-confidence proposal that would falsely match M when the image shows B. | Each requires field review. Correcting to the visible value produces the image's expected outcome. An uncertain alignment yields INSUFFICIENT even with matching values. |
| A5 | Try 03/04/2030, bare 09:00 without a format cue, an unreadable row, unknown P99 and a different session. Then use P01 on 14 March 2030 at 01:00 PM. | First five yield INSUFFICIENT with the specific blocker. The novel time yields DIFFERENT with only the start time highlighted. |
| A6 | Remove the predecessor, create competing P01 revisions, omit a newer notice's revision basis, introduce a cycle or make the affected scope unknown. | Each affected row yields INSUFFICIENT with HISTORY_GAP. Unknown scope blocks both papers. No implicit precedence by date or array order. |
| A7 | Simulate an unlinked document, unchecked rows, failed check despite a recent success, pending review, modified PDF bytes and a 25-hour-old success. Separately set publication and retrieval five days after evaluation. Repeat with a healthy register. | Each unsafe case blocks a definitive outcome and identifies the source problem. The healthy case shows the last successful check with offset, separate from retrieval time, and opens the cited page or displays its locator. |
| A8 | Inspect each outcome, history without an upload, index and linked PDFs. Follow citations and compare displayed values with the printed source. | All demo views and documents say “Demo data”. Each completed comparison shows scope, reviewed fields, source values, check time and supporting page references. Zero claims of whole-image verification. |
| A9 | Run both formats at 360 CSS pixels wide. Inspect requests, logs and storage during OCR, comparison and reset. Reset again during processing. | No horizontal page scrolling. All controls reachable. Zero image or transcription payloads sent, logged or persisted. Preview and review state disappear on reset and stay cleared after delayed callbacks. |

## Focused regression checks

The production browser suite includes [P09 regressions](../checks/review.mjs). Block a visible PDF time correction, excessive text and unsupported page dimensions without OCR or a verdict. Reach and verify page 2 independently. Hold the initial request until retry, rotate releases between loading and comparison, follow a four-notice chain, dismiss history and help with the keyboard, and expire an open synthetic official timetable. Require a successful checked snapshot handoff and clear the verdict on HTTP failure, offline access, changed bytes or wrong content type. Inspect temporary storage writes and synthetic markers in recognized pixels, console and server output.

The Node tests require blank start proposals for competing AM/PM suffixes, including high-confidence text. A matching digest with an unreadable PDF, missing row page or missing amendment page must block comparison and return 503 for the document. Exercise both snapshots in synthetic official mode using approved placeholder hosts and a controlled clock.

| Layer | Checks and expected behavior |
| --- | --- |
| Pure domain, Node test runner | Identical inputs give identical results. Reordering notices preserves outcomes and citations. A reverted value yields LATEST. P01 on 12 March 2030 at 11:00 AM combines B's date and M's time and yields DIFFERENT. A full replacement missing a covered row blocks that key. Disjoint documented amendments resolve independently. |
| Revision changes in [engine tests](../tests/verify.test.js) | For P01, require the same two B → M changes for latest, earlier and conflicting reviews. Check both publisher links in synthetic official mode. P02 and blocked reviews return no changes. Trace date reversions and time-only moves across unrelated notices. Ignore equivalent formats. Contradictory base or all-paper scope must yield INSUFFICIENT with HISTORY_GAP on direct comparison. |
| Parsing and confidence | Reject impossible dates, invalid minutes and code substitutions. Preserve leading zeros. Check noon, midnight, explicit 24-hour cues and equivalent English and ISO dates. Vary OCR scores between 0, 100 and null with the same confirmed values. Outcomes must agree. No score bypasses review. |
| Time and source gates | With official policy, age zero and exactly 24 hours pass. One second beyond, future success, null success and a newer failure block. An old, healthy demo remains usable. An unavailable snapshot in any notice blocks comparisons across the release. |
| PDF preparation and integrity | Compare extracted rows to printed columns. Test an image-only page, misaligned cells and an amendment clause on a separate page. Require manual review. A changed byte must make the snapshot unavailable and block a match. |
| Express via local HTTP | Verify registry 200, JSON shape, server timestamp and no-store. Verify demo index 200 HTML and snapshot 200 PDF with matching digest. Test unknown release, snapshot and path (404), unsupported write (405), malformed registry (503) and unavailable known snapshot (503). Check error codes and safe messages. |
| Input and trust boundaries | Reject files exceeding configured size or pixel limits before OCR. Verify that failed or cancelled workers release their resources. Reject unapproved document hosts and paths outside the release manifest. Render markup-like titles and OCR text literally. |
| Browser flow | Exercise all four outcomes through image selection. Run real OCR once per format and record proposed fields and corrections. Block worker loading and complete manual transcription from visible evidence. Reject corrupt and unsupported files. Changing an accepted value forces review again. |
| Recovery and privacy | Fail a refresh after a successful comparison, fail a citation, and deliver a previous image's response late. No stale verdict survives. Retry against a newer release and verify its citations. Inspect request paths, bodies, browser storage, console and server logs using a unique synthetic input marker. |

## Release decision

Run `npm run release` on Linux, unpack the resulting archive in a separate directory and install with `npm ci --omit=dev`. Run `npm run test:smoke` there. Require demo readiness, production headers, built assets and OCR data, denied private paths, checked snapshot digests and all four synthetic outcomes. Check readiness returns 503 for missing or unhealthy evidence and a stale official check. Compare the archive digest from a second clean build on the same toolchain. Run the production browser suite with the source checkout's test dependencies.

Record case ID and variation, fixture release, environment, expected and actual result, reason, citations, pass or fail and defect reference. Report counts for executed, failed and skipped cases. Count a false latest match whenever LATEST appears for an EARLIER, DIFFERENT or INSUFFICIENT case, even transiently. Record any match before confirmation as a separate blocking failure.

Require all A1–A9 variations to pass, all four outcomes to be demonstrated, zero false latest matches, zero premature matches and zero privacy leaks. A skipped required case remains unverified. Rerun affected cases and the full acceptance matrix after fixes. Report OCR observations separately from comparison outcomes. The suite measures behavior on its labeled fixtures only.
