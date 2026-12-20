# NoticeTrace delivery plan

**P02 · Plan and Setup.** The approved verification engine and domain tests are in the repository. The [P01 record](docs/evidence/01-understand.md) covers the problem and recovery checkpoint. The [P02 record](docs/evidence/02-plan-setup.md) covers the design and checks against the implementation.

Read the [product brief](docs/PROBLEM.md), [architecture](docs/ARCHITECTURE.md) and [test plan](docs/TEST_PLAN.md) together.

## Run the current implementation

Use Node.js and npm from the repository root. The ESM package has no external dependencies. Run `npm test` for the domain suite. On Node.js v26.13.0, `node --test --test-isolation=none` lists individual cases. The manifest currently defines only the test script.

To exercise the same entry point that the React client will call, run this synthetic example from the repository root. Expect `EARLIER`, the two changed fields and source IDs B and M.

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
