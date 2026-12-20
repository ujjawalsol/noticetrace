# NoticeTrace delivery plan

**Current checkpoint — awaiting architecture review.** The four implementation days start after review and authorization to build. Current work is limited to documentation. No milestone has been executed.

Read the [product brief](docs/PROBLEM.md), [proposed architecture](docs/ARCHITECTURE.md) and [test plan](docs/TEST_PLAN.md) together.

## Review decisions

- Confirm the privacy boundary. Express publishes the registry and evidence. OCR, review and comparison stay in the browser.
- Confirm the single-series scope, one-row workflow, manual evidence requirements and four result labels.
- Review the revision and freshness rules, especially the 24-hour official check window, the limits of manual maintenance and the handling of ambiguous evidence.
- Confirm that the challenge demo uses labeled synthetic documents. Official data remains optional and requires traceable source material.

Record the review outcome and any changes here before starting application work.

## Four implementation days

| Day | Work in dependency order | Exit criteria |
| --- | --- | --- |
| 1 · Evidence | Prepare B and M, screenshots and independent expected results. Set up the ESM package, Vite, React, Tailwind and Express. Define registry validation, snapshot checks, read routes and scoped revision resolution. | Trace P01 and P02 to the correct pages. Exercise A6 and A7 at the domain and HTTP layers. Demonstrate that broken evidence blocks affected rows. |
| 2 · Image review | Build the mobile preview and row selection. Wire the local OCR worker, six editable fields, alignment review, missing-evidence path, manual fallback and reset. | Demonstrate A3 and A4 in the review flow, including high-confidence errors. Check worker failure, late callbacks and A9 privacy boundaries. |
| 3 · Comparison | Connect fresh registry reads, normalization, decision rules and reason codes. Add side-by-side values, scoped history, stable citations and source recovery. | Reach all four results from images. Exercise A1, A2, A5 and A8. Repeat A3, A4, A6 and A7 end to end. |
| 4 · Release decision | Run the complete test plan against a production build at phone and desktop widths. Fix false matches and evidence or privacy failures first. Rerun the suite and rehearse the demo. | Record actual results, skipped cases and limitations. Apply the release gate in the test plan. |

Keep the demo small if time runs short. Limit OCR tuning to the supported layout and retain manual correction. Defer official-source onboarding, crawling, additional institutions, bulk extraction and visual polish before reducing evidence checks or test coverage.

## Demo sequence

Show the original P01 row and follow the amendment to the revised date and time. Compare the revised row, then the unaffected P02 row with its original citation. Remove the cohort to demonstrate insufficient evidence. Finish with a novel start time and inspect the discrepancy. Keep “Demo data” visible throughout.
