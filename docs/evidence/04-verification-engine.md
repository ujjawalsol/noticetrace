# P04 · Verification engine audit

The user confirmed **GPT-6.3 Astra** with **High** reasoning effort for P04. The original engine session's model and effort are unknown. The audit began on clean `main` at `63f6fe7`, matching the verified GitHub origin.

## P04 prompt

> Audit and complete the existing NoticeTrace verification engine. Do not rewrite working components unnecessarily.
>
> The engine must compare extracted timetable information against official versioned records.
>
> Implement and validate:
>
> - Subject code normalization.
> - Date and time normalization.
> - Examination session, programme and semester matching.
> - Latest indexed version matching.
> - Confirmed superseded version detection.
> - Date and time conflict detection.
> - Partial and cropped timetable matching.
> - Ambiguous results and insufficient evidence handling.
> - Detection of changed examination dates between verified revisions.
> - Human-readable reasons for every verdict.
> - Official source references in verification results.
>
> Never treat a missing match as evidence of forgery. Never claim worldwide or university-wide freshness beyond the indexed records.
>
> Keep the engine deterministic and independently testable.
>
> Add focused automated tests for each verification status and dangerous false-positive scenario.
>
> Create docs/evidence/04-verification-engine.md.
>
> Run the relevant tests, inspect the changes, commit and push using the permanent workflow.

## Audit and decisions

- The existing 31 [engine tests](../../tests/verify.test.js) passed. I retained the [normalizers](../../src/domain/normalize.js), seven-field review gate, explicit clock, complete date/time pair comparison, source checks and four verdicts. Paper codes retain case, punctuation and leading zeros. A crop can contain just one row if all required evidence remains visible and confirmed.
- I reproduced a false `LATEST` by giving the base an affected list, then separately by changing M's scope to all while retaining its list. The loader rejected both releases. Direct calls to `verifyRow` accepted them. The [history resolver](../../src/domain/history.js) now uses the [loader's revision validator](../../src/domain/registry.js). Both cases and a base with an amendment clause return `INSUFFICIENT` with `HISTORY_GAP`.
- The [engine](../../src/domain/verify.js) names missing fields and identifies the notice behind each completed comparison. It reports indexed date and time moves in `revisionChanges` separately from differences between a reviewed row and the effective row. Each move preserves printed values and links to both source IDs. [Contract and examples](../ARCHITECTURE.md#deterministic-comparison-contract).
- Six new tests cover complete and incomplete crops, code variants, duplicate normalized keys, publisher references, conflicts, format equivalence, reversions across intervening amendments and contradictory scope. The unit tests use synthetic data including reserved `demo.invalid` links for official-mode policy checks.

## Validation

Node.js v26.13.0 and npm 12.2.2 on Linux. The sandbox denied local HTTP ports and Chromium launch. Authorized runs succeeded.

| Command or exercise | Observed result |
| --- | --- |
| `node --test --test-isolation=none tests/verify.test.js` | 31 passed at baseline. With the new cases before implementation, 33 passed and 4 failed. Final run passed all 37. |
| `npm test` | 43 passed, zero failures or skips, including six foundation tests. |
| `npm run lint -- --deny-warnings` and `npm run build` | Both passed. Vite produced the production assets. |
| Temporary Playwright check in headless Chromium | Started `node src/server/start.js` with and without `--dev` on temporary ports. Both showed six rows, one revised paper, both P01 dates and the B page 1 and M page 2 references. No page exceptions observed. |
| Browser module check via the development server | Called `verifyRow` with synthetic reviewed fields and the fetched demo registry. The results below matched expectations. |

| P01 input with demo context | Outcome | Indexed field changes |
| --- | --- | --- |
| 14 March 2030 at 11:00 AM | LATEST | 2 |
| 12 March 2030 at 09:00 AM | EARLIER | 2 |
| 12 March 2030 at 11:00 AM | DIFFERENT | 2 |
| Programme missing | INSUFFICIENT | 0 |

## Limits

The browser script ran outside the repository. The committed Node tests are reproducible without Playwright. The registry still contains only [synthetic demo notices](../../registry/demo/registry.json). A match compares one reviewed row with the indexed release. It cannot authenticate an image, detect an incorrect human confirmation or rule out newer unindexed notices. These checks used structured fields. Image selection, OCR and the complete A1–A9 browser acceptance matrix remain pending.
