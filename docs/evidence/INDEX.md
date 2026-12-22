# NoticeTrace · Codex Evidence Pack

GeeksforGeeks × OpenAI Build with Codex

**Can I still use this exam time?** In the fictional demo, paper P01 moves from **12 March at 09:00** to **14 March at 11:00** in 2030. After the student confirms the visible row, NoticeTrace shows the change and cites both notices. A row without enough context stays unresolved. A match applies only to the indexed row.

[Live demo](https://noticetrace.ujjawalsol.workers.dev/) · [Worker deployment evidence](16-cloudflare.md) · [P15 product audit and screenshots](15-product.md) · [Tagged release notes and audit](12-submission.md) · [Try the demo](../../README.md#try-the-demo) · [See the comparison](06-result-desktop.png) · [Inspect the evidence matrix](#judging-criteria-traceability) · [Reproduce the release](10-ship.md) · [Inspect CI](https://github.com/ujjawalsol/noticetrace/actions/runs/51035801449)

## Judging criteria traceability

The [organizer rubric](https://www.geeksforgeeks.org/build-with-codex-access-code#redeem) assigns 100 possible points. The weights below are maximums. Judges determine the score.

| Official category | Points | Evidence and verification |
| --- | ---: | --- |
| Lifecycle Coverage and Depth | 30 | Follow [Understand](#understand), [Plan and Setup](#plan-and-setup), [Build](#build), [Test](#test), [Debug](#debug), [Review](#review), [Ship](#ship) and [Automate](#automate). Compare the passing P07 suite with the later defects and regression checks. |
| Codex Capability Use and Fit | 25 | [PDF source inspection](03-foundation.md#source-review) excluded a conflicting pair. [Parser probes](08-debug.md#finding-and-reproduction) isolated a warning defect. [Browser checks](../../checks/review.mjs) exercise rendering and privacy risks beyond domain tests. [CI verification](11-automate.md#hosted-execution) ties results to a pushed revision. |
| Model and Reasoning-Effort Discipline | 20 | Compare the [user's rationale](01-understand.md#model-and-reasoning-effort) with the [stage settings and evidence limits](#how-to-read-the-record). Follow High effort on revision and release risks and Medium on UI iteration, tests and focused debugging. |
| Working Result and Engineering Craft | 15 | [Run the demo](../../README.md#run-from-source), compare [both schedules](../../README.md#try-the-demo), inspect [A1–A9 observations](10-ship.md#acceptance-checks) and check the [hosted run](https://github.com/ujjawalsol/noticetrace/actions/runs/51035801449). |
| Problem Worth Solving and Originality | 10 | Read the [student decision and alternatives](../PROBLEM.md). Compare the [cited revision](06-result-desktop.png) with the [context-free crop](07-test.md) that could not support a verdict. |

## How to read the record

The eight stages group eleven milestones. Each linked record contains the prompt and validation details. Quotes below are excerpts. Counts belong to the indicated revision. The user confirmed **GPT-6.3 Astra** for P01–P11 with the effort shown below. P01 records the user's selection rationale. Elsewhere, **task fit** explains the setting retrospectively. The original selection reasons are unknown unless attributed.

The eight [Build captures](#build) are historical Chromium views of synthetic data. No user-supplied session screenshots or separate human test reports were available for any stage. Human decisions below come from the prompts and recorded approvals. Automated confirmations in browser tests simulate student actions.

### Understand

> Define a focused MVP that can be completed within four days.

**High** · The user cited deep problem analysis, requirements validation, risk identification and reconciliation. They asked for measurable criteria without invented research. Codex compared the [brief](../PROBLEM.md) with Git history and checked seven requested topics. [P01](01-understand.md) distinguishes the original task from the later audit. No student interviews or measured OCR accuracy were available.

The initial [dca609c](https://github.com/ujjawalsol/noticetrace/commit/dca609c452276568e745513d395f5ff23308dec9) combined the brief and plans. At the user's request to preserve related work together, [adc2f12](https://github.com/ujjawalsol/noticetrace/commit/adc2f12f489a0d81499f702888416b9ba237f493) recovered the existing engine and tests. During reconciliation a future notice yielded a false LATEST. The clock check in [0e90842](https://github.com/ujjawalsol/noticetrace/commit/0e90842f356f5e0a6cd3a7d68fe2f4bc376cf44b) brought the suite from 30 to 31 passing tests. [97f23a7](https://github.com/ujjawalsol/noticetrace/commit/97f23a7587c648c21ea8a7694f4969ab43397779) records the reconciliation and [38fdf99](https://github.com/ujjawalsol/noticetrace/commit/38fdf990501155ad0a921868ab65f8587e585b4f) the model confirmation. The recovered engine's original prompt, model and effort are unknown.

### Plan and Setup

> Use a lightweight official notice registry, browser-side OCR and a deterministic verification engine.

**High** · Task fit involved tracing data across browser, API and registry boundaries. The user approved the engine as recorded in the [workflow](milestone-workflow.md) and [repository rules](../../AGENTS.md) at [acd8358](https://github.com/ujjawalsol/noticetrace/commit/acd83587e57a53b2c82d365e5853f72cda67b3b1). That separate workflow session's model variant and effort are unknown. Its 30 tests depended on then-uncommitted files.

Codex rendered the [architecture diagram](../ARCHITECTURE.md#how-a-comparison-works), mapped A1–A9 in the [test plan](../TEST_PLAN.md) and ran Node assertions against the [setup example](../../PLANS.md#run-the-current-implementation). They exposed a missing `reasons` key in the documentation. After correction all four outcomes agreed and 31 tests passed. [P02](02-plan-setup.md) · [0e8dced](https://github.com/ujjawalsol/noticetrace/commit/0e8dced54a24b5081dbc484c47f77c08aac2905d). UI and HTTP behavior still awaited implementation.

### Build

> Only register authentic official records as verified data. Do not infer revision relationships from unrelated timetables.

The user allowed labeled fixtures if a reliable pair was unavailable and required editable proposals before verification. **High** for P03–P05 suited provenance checks, revision logic and worker integration. **Medium** for P06 suited iterating on the interface against the existing contract.

| Task and prompt record | What Codex changed and checked | Revision |
| --- | --- | --- |
| [P03 · Foundation](03-foundation.md) | Compared rendered publisher PDFs and extracted text. Conflicting prior times and incomplete provenance excluded the candidate. Built the [demo registry](../../registry/demo/registry.json) and [API](../../src/server/app.js). 37 tests passed. | [63f6fe7](https://github.com/ujjawalsol/noticetrace/commit/63f6fe7da456f31e0344db29b7edcf7e3f191a4d) |
| [P04 · Engine](04-verification-engine.md) | Reproduced contradictory scope returning LATEST. Shared validation in [history resolution](../../src/domain/history.js) now blocks the comparison. Four focused failures became 37 engine passes and 43 total passes. | [8b77e2a](https://github.com/ujjawalsol/noticetrace/commit/8b77e2af285209992aabcfd3349a28d762a04fb9) |
| [P05 · Extraction](05-document-extraction.md) | Connected [PDF rendering and OCR](../../src/client/extraction/) to [local review](../../src/client/Verify.jsx). PNG, JPEG and scanned PDF needed corrections before EARLIER. 50 tests passed. | [f50842d](https://github.com/ujjawalsol/noticetrace/commit/f50842dfaf7f619eabc534452b0d0c846645fefc) |
| [P06 · Interface](06-ui-integration.md) | Integrated [sample selection](../../src/client/Landing.jsx) and [field confirmation](../../src/client/Review.jsx). Chromium keyboard checks at 360 px produced EARLIER for B and LATEST for M. 50 tests passed. | [f9b3018](https://github.com/ujjawalsol/noticetrace/commit/f9b3018aa046db52c92e05111309b0ed37faa266) |

| Browser captures | Desktop | Mobile |
| --- | --- | --- |
| First timetable browser | [Schedule](03-desktop.png) | [Schedule](03-mobile.png) |
| Extraction and review | [OCR proposals](05-desktop.png) | [Corrected result](05-mobile.png) |
| Integrated workflow | [Landing](06-landing-desktop.png) · [Comparison](06-result-desktop.png) | [Landing](06-landing-mobile.png) · [Comparison](06-result-mobile.png) |

The registry contains zero official records. A digest checks retained bytes. It cannot establish publisher authorship or completeness.

### Test

> Add meaningful unit, API integration and essential end-to-end tests.

**Medium** · Task fit was extending an established acceptance plan. The user prioritized meaningful cases over count. Codex generated crops, exercised [domain tests](../../tests/verify.test.js) and [HTTP tests](../../tests/foundation.test.js), and monitored [Chromium requests and storage](../../checks/extraction.mjs). A context-free row stayed INSUFFICIENT without citations. A header-preserving crop matched M page 2 after scripted corrections. [P07](07-test.md) · [Captured output](07-results.txt) · [13bed6b](https://github.com/ujjawalsol/noticetrace/commit/13bed6be2bde8b9b29938f22327428bd684bd83e).

61 tests passed. The 94.25% line coverage applies only to domain and server code. Chromium viewport checks leave physical devices and assistive technology unverified.

### Debug

> Do not manufacture a defect solely to create competition evidence.

**Medium** · Task fit was isolating one parser error under the user's requirement for a real reproduction. Codex supplied controlled word scores and found that the I in Institute could mask a low-confidence semester I. [Two regressions](../../tests/extract.test.js) failed with `96 !== 35`. Tracking [field positions](../../src/domain/extract.js) made both pass. All 63 tests passed and 14 demo proposal sets stayed unchanged. [P08](08-debug.md) · [2cda088](https://github.com/ujjawalsol/noticetrace/commit/2cda088841447fc0a4bf000c32cc43cc5d66d798). The fix restores the warning. OCR can still misread characters.

### Review

> Do not modify application code during the initial review.

**High** · Task fit involved checking interactions among PDF rendering, source freshness and privacy. Codex inspected the [pre-fix tree](https://github.com/ujjawalsol/noticetrace/tree/2cda088841447fc0a4bf000c32cc43cc5d66d798) and compared a rendered annotation with the app preview. A visible 01:00 PM correction disappeared and the underlying 11:00 AM yielded LATEST. The [initial report](09-review.md#findings) recorded 11 findings, including two high severity, in [01428d0](https://github.com/ujjawalsol/noticetrace/commit/01428d0e06f96d2b2a59f47f8c77679bb1978633). Original line numbers refer to that pre-fix tree.

The user then requested corrections preserving the API and scope. Codex added [browser regressions](../../checks/review.mjs), blocked uncertain annotated pages and synchronized registry refreshes. [Follow-up](09-review.md#follow-up-and-validation) · [dc7f89d](https://github.com/ujjawalsol/noticetrace/commit/dc7f89d6fcd89e6bb31f81663bfce3267401f2e7). 66 tests and browser checks passed. Harmless annotations can also trigger a screenshot request. Browser monitoring cannot exclude every form of OS retention.

### Ship

> Prepare a reproducible production release.

**High** · Task fit was checking the package independently of the development tree. The user chose “Ship the verified runnable release only”. Codex built the [archive](../../checks/package.mjs) twice with identical SHA-256, installed runtime dependencies in isolation and exercised [production smoke checks](../../checks/smoke.mjs) and Chromium. 67 tests passed. [P10](10-ship.md) records the digest, A1–A9 observations and limits · [1dece88](https://github.com/ujjawalsol/noticetrace/commit/1dece8873b24a47f3e7d2e1298b38de5e4350201).

Use that revision and its documented Linux toolchain for the historical digest. The archive includes README and package metadata, which changed later. No live deployment or public URL was verified.

### Automate

> Create a GitHub Actions CI workflow that runs on relevant pushes and pull requests.

**High** · Task fit was checking reproducibility and registry failure handling across local and hosted environments. The user ruled out automatic scraping and deployment. Codex added [read-only CI](../../.github/workflows/ci.yml) and [registry checks](../../checks/registry.mjs), tested altered snapshots and stale fixtures, then verified the push with GitHub CLI. [P11](11-automate.md) · workflow [2996f78](https://github.com/ujjawalsol/noticetrace/commit/2996f7871934c469893d54d042b70132c7e73419) · hosted evidence [8ab6963](https://github.com/ujjawalsol/noticetrace/commit/8ab6963e5ec16f268f1ed20e4e6642661d68503e).

[Run 51035801449](https://github.com/ujjawalsol/noticetrace/actions/runs/51035801449) passed with 69 tests, production smoke and Chromium. Two demo PDFs and six histories were checked. The official directory was absent. The pull request trigger was configured but unexercised in that run.

## Evidence audit

> Audit all existing evidence files and genuine git history.

Codex used Git history, file inspection, screenshot review, shell tests and GitHub CLI to assemble this index. The audit covered the 18 commits through `8ab6963`, 12 Markdown records, one captured test log and eight PNGs. The user confirmed **GPT-6.3 Astra · Medium** for this audit. The task involved cross-checking records against Git, the supplied rubric and runnable checks. The original selection reason is unknown. Git verifies file history. Model settings and prompt text rely on the recorded session evidence.

- `git log --reverse --name-only` traced the records to their commits. The linked revisions preserve the recovery checkpoint and separate review and correction work.
- In a temporary export of `2cda088`, substituting only `src/domain/extract.js` from `13bed6b` reproduced both score failures. Restoring the fixed parser yielded two passes with the [P08 command](08-debug.md#regression-evidence). An initial partial export omitted a required browser module, so the comparison used the complete tree.
- `npm run validate` passed lint, the demo registry check, 69 tests with zero skips, build and smoke tests. The registry check reported the absent official directory as skipped. `gh run view 51035801449` reconfirmed success at `2996f78`.
- A local Markdown check resolved relative file links and section headings, checked links to all 21 earlier artifacts and verified all 18 linked commits as ancestors. Historical review line references must be read against the revision identified in P09.
