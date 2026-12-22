# NoticeTrace delivery plan

**Workers deployment.** The user authorized the [live demo](https://noticetrace.ujjawalsol.workers.dev/) only on `deploy/cloudflare-workers`. Keep the Node.js build and historical tags intact. [Deployment evidence](docs/evidence/16-cloudflare.md) covers the Cloudflare origin, limits and validation. Merging into main requires separate approval.

**P15 · Product experience.** [Product evidence](docs/evidence/15-product.md) covers the sample comparison, browser-only review, discovery metadata, accessibility and cold-load measurements. Keep the standalone Express release. Deployment and Cloudflare changes remain outside this stage.

**P11 · Automate.** The [CI workflow](.github/workflows/ci.yml) runs the [local validation commands](README.md#local-checks-and-github-actions) and Chromium checks. The [automation record](docs/evidence/11-automate.md) distinguishes local checks, hosted runs and unavailable official records. Publication and deployment remain manual.

**P10 · Ship.** The [runnable demo](README.md) uses the locked npm installation and one production Express process. The [Ship record](docs/evidence/10-ship.md) covers independent builds, archive testing and release limits. The user chose a runnable release only. No live deployment was requested after that decision.

**P09 · Review and corrections.** The [review and follow-up](docs/evidence/09-review.md) record the reproduced failures and the regression checks. Require a screenshot when a PDF annotation could obscure the row. Check page references against retained snapshots, share refreshed registry data across views and clear a result when opening its checked snapshot fails. Keep the four verdicts and read-only API unchanged. Official source onboarding remains deferred.

**P08 · Debug.** The [debug record](docs/evidence/08-debug.md) documents misassigned OCR confidence, two failing regressions before the fix and the complete validation results afterward.

**P07 · Test.** The [test record](docs/evidence/07-test.md) maps the expanded Node and browser checks to A1–A9 and records measured coverage and remaining manual checks.

**P06 · UI integration.** [Interface evidence](docs/evidence/06-ui-integration.md) covers the upload landing page, samples, review and comparison.

**P05 · Document extraction.** The [extraction record](docs/evidence/05-document-extraction.md) covers local PNG, JPEG and PDF processing and reviewed row verification. P05 extends the approved input formats to unlocked PDFs. The server still publishes only public data and static assets.

**P04 · Verification engine.** The [engine audit](docs/evidence/04-verification-engine.md) covers direct comparisons, revision changes and the six new regression tests.

**P03 · Foundation.** The timetable browser, notice registry, read-only API and demo snapshots run together. The [P01 record](docs/evidence/01-understand.md) covers the problem and recovery checkpoint. The [P02 record](docs/evidence/02-plan-setup.md) covers the design. The [P03 record](docs/evidence/03-foundation.md) documents source review and application checks.

Read the [product brief](docs/PROBLEM.md), [architecture](docs/ARCHITECTURE.md) and [test plan](docs/TEST_PLAN.md) together.

## Run the current implementation

Use Node.js and npm from the repository root. The tested environment is Node.js v26.13.0 with npm 12.2.2.

1. Run `npm ci` to install the locked dependencies.
2. Run `npm run dev` and open [NoticeTrace](http://127.0.0.1:3000). Express hosts the API and Vite middleware on one port. Use `PORT` to override 3000.
3. Open Timetable, search for P01 and open English Literature to see both versions. Follow the source links to the PDF pages. Open Notice registry for publication dates and hashes.
4. Stop the server with Ctrl+C. Run `npm run lint`, `npm test` and `npm run build`. The HTTP tests use temporary loopback ports.
5. Run `npm start` to serve the production build and API on the same address.

On the **Verify a file** landing page, try **Original timetable** or drop [B.pdf](registry/demo/B.pdf). Compare the first row to its preview, tick the seven fields and confirm row alignment. Verify the row to see the superseded schedule and both citations. Use page 2 of [M.pdf](registry/demo/M.pdf) for the revised row. Reset or change views to discard your document.

For the browser suite, run `npx playwright install chromium` once, then `npm run build` and `npm run test:browser`. It launches a temporary production server. Use the Express server for both development and production so the local language data and registry are available.

The default [demo release](registry/demo/registry.json) contains only synthetic notices. Restart the server when publishing a new release. See the [registry requirements](docs/ARCHITECTURE.md#registry-and-provenance) for official mode.

To exercise the comparison engine directly, run this synthetic example from the repository root. Expect `EARLIER`, the two changed fields and source IDs B and M.

```sh
node --input-type=module -e '
import { verifyRow } from "./src/domain/verify.js";
import { release, review } from "./tests/fixtures.js";
const row = review({ dateText: "12 March 2030", startText: "09:00 AM" });
const result = verifyRow(row, release());
console.log(result.outcome, result.changedFields, result.citations.map(c => c.noticeId));
'
```

## Decisions for the build

- Use one JavaScript ESM package. Vite builds the React and Tailwind CSS interface. Node.js and Express publish a read-only JSON registry and checked PDF snapshots.
- Prepare one versioned release at a time. The maintainer checks extracted PDF rows and revision clauses before publication. Keep the student's OCR proposals, corrections and comparison in browser memory.
- Compare one row in a single exam series. Require all seven fields and explicit alignment review. Reuse the four engine outcomes. The official index check expires after 24 hours.
- Use labeled synthetic documents for the demo. Official records require a traceable publisher index, source documents and revision evidence.

## Four implementation days

| Day | Work in dependency order | Exit criteria |
| --- | --- | --- |
| 1 · Evidence | Create labeled PDFs for synthetic notices B and M, extract and check rows, capture screenshots and independently label cases. Extend the ESM package with Vite, React, Tailwind CSS and Express. Implement the registry loader, snapshot checks and read routes around the existing domain modules. | Trace paper codes P01 and P02 to their source pages. Exercise A6 and A7 through the API and engine. Block comparisons when source integrity fails. |
| 2 · Image review | Build the mobile preview and row selection. Wire the local OCR worker, seven editable fields, alignment review, missing-evidence path, manual fallback and reset. | Demonstrate A3 and A4 in the review flow, including high-confidence errors. Check worker failure, late callbacks and A9 privacy boundaries. |
| 3 · Comparison | Pass the confirmed row and fresh registry response to `verifyRow`. Show its reasons, side-by-side values, scoped history and citations. Handle failed refreshes and unavailable sources. | Reach all four results from images. Exercise A1, A2, A5 and A8. Repeat A3, A4, A6 and A7 end to end. |
| 4 · Release decision | Run the complete test plan against a production build at phone and desktop widths. Fix false matches and evidence or privacy failures first. Rerun the suite and rehearse the demo. | Record actual results, skipped cases and limitations. Apply the release gate in the test plan. |

Keep the demo small if time runs short. Limit OCR tuning to the supported layout and retain manual correction. Defer official-source onboarding, crawling, additional institutions, bulk extraction and visual polish before reducing evidence checks or test coverage.

## Demo sequence

Show the original P01 row and follow the amendment to the revised date and time. Compare the revised row, then the unaffected P02 row with its original citation. Remove the cohort to demonstrate insufficient evidence. Finish with a novel start time and inspect the discrepancy. Keep “Demo data” visible throughout.
