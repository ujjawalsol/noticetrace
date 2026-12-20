# P02 · Plan and Setup

The user confirmed **GPT-6.3 Astra** with **High** reasoning effort for both the original architecture prompt and the P02 reconciliation. The prompts below come from the Codex conversation. Git provides the history of the files.

## Original planning prompt

> Design the architecture and implementation plan for NoticeTrace using React, Vite, Tailwind CSS, Express and JavaScript ESM.
>
> Use a lightweight official notice registry, browser-side OCR and a deterministic verification engine.
>
> Define repository structure, data schemas, API contracts, matching rules, confidence handling, error states, acceptance tests and four-day milestones.
>
> Create docs/ARCHITECTURE.md, docs/TEST_PLAN.md, PLANS.md and AGENTS.md.
>
> Do not implement the application until the architecture has been reviewed.

The initial [planning commit](https://github.com/ujjawalsol/noticetrace/commit/dca609c452276568e745513d395f5ff23308dec9) also contained the problem brief. The [recovery checkpoint](https://github.com/ujjawalsol/noticetrace/commit/adc2f12f489a0d81499f702888416b9ba237f493) and [source date correction](https://github.com/ujjawalsol/noticetrace/commit/0e90842f356f5e0a6cd3a7d68fe2f4bc376cf44b) established the engine and tests used to validate this plan.

## P02 prompt

> Complete and validate the NoticeTrace Plan and Setup milestone.
>
> Inspect the existing architecture and planning documents before making changes.
>
> Ensure the repository contains:
>
> - AGENTS.md with project-specific development and evidence rules.
> - PLANS.md with implementation milestones.
> - docs/ARCHITECTURE.md with an understandable architecture diagram.
> - docs/TEST_PLAN.md.
> - Documented API contracts.
> - Official notice registry schema and version relationships.
> - Verification statuses and matching rules.
> - Trust boundaries, security requirements and limitations.
> - Defined MVP acceptance criteria.
>
> Use React, Vite, Tailwind CSS, Node.js, Express and JavaScript ESM. Keep persistence lightweight for the MVP.
>
> Document how browser-side OCR and PDF extraction connect to the deterministic verification engine.
>
> Create docs/evidence/02-plan-setup.md.
>
> Validate the documentation against the current implementation, review the changes, commit and push according to AGENTS.md.

## Decisions and deliverables

- Reviewed [AGENTS.md](../../AGENTS.md) for the evidence, privacy and Git workflow. Updated [PLANS.md](../../PLANS.md) with a runnable domain example and milestones that reuse the engine.
- Added a [data flow diagram](../ARCHITECTURE.md#how-a-comparison-works). Browser OCR proposes fields for the student to confirm. The maintainer checks PDF rows and amendment clauses against retained pages before publishing versioned JSON. These paths supply the two arguments to [verifyRow](../../src/domain/verify.js).
- Kept the MVP to one reviewed release, a read-only API and local comparison. The browser needs no endpoint for uploading images or sending transcriptions. The [architecture](../ARCHITECTURE.md) records the schema, precedence rules, error responses and trust boundaries.
- Aligned the [test plan](../TEST_PLAN.md) with [A1–A9](../PROBLEM.md#measurable-acceptance-criteria). A document with unreliable provenance blocks the release. A revision conflict with known scope can affect a single paper.

## P02 validation

The starting revision was `38fdf99`. Checks ran on the current JavaScript ESM implementation with synthetic fixtures.

| Command or check | Observed result |
| --- | --- |
| `npm test` and `node --test --test-isolation=none` on Node.js v26.13.0 | 31 domain tests passed, zero failed or skipped. |
| [Setup example](../../PLANS.md#run-the-current-implementation) using `node --input-type=module -e` | Returned EARLIER with dateText and startText changed, citing B then M. |
| In-memory Node assertions with `review()`, `release()` and `verifyRow()` | The first check caught an omitted `reasons` key in the documentation. After correction, all four outcomes, seven input fields, result keys, example reason codes and citations agreed. Marking M unavailable also blocked P02, the unaffected paper. |
| Markdown and JSON checks | Acceptance IDs matched across the brief and test plan. The example error parsed as JSON with code SNAPSHOT_UNAVAILABLE. |
| Mermaid 11.12.3 and headless Chromium | Rendered the architecture block with 12 nodes in three groups using a cached renderer outside the project. |
| Git review | Inspected the working and staged diffs and checked for sensitive or unrelated content. `git diff --check` and `git diff --cached --check` passed. |

## Validation limits

The package currently provides the domain test script. Lint and build scripts are absent. The UI, OCR worker, PDF preparation and integrity checks, Express endpoints and browser acceptance runs remain planned. The diagram and example error describe the intended interfaces. The synthetic tests establish no real-world OCR accuracy or official university coverage.
