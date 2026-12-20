# P01 · Understand

**Deliverable** — [NoticeTrace problem brief](../PROBLEM.md)

This retrospective uses the user's messages in the original Codex conversation, the repository history and checks run during reconciliation. The task was to define a four-day MVP for a student deciding whether a forwarded examination timetable still applies to their paper.

## Model and reasoning effort

After the [initial P01 evidence commit](https://github.com/ujjawalsol/noticetrace/commit/97f23a7587c648c21ea8a7694f4969ab43397779), the user confirmed that both the **original Understand stage** and the **P01 reconciliation** used **GPT-6.3 Astra** with **High** reasoning effort.

The user gave this reason for the selection.

> Deep problem analysis, requirements validation, risk identification and reconciliation of existing project work.

## Original user prompt

> Act as a senior product engineer. We are building NoticeTrace for the GeeksforGeeks Build with Codex challenge.
>
> The problem is that students receive outdated or cropped examination timetable screenshots through messaging platforms and cannot easily verify them against official university revisions.
>
> Do not implement any code yet.
>
> Analyze the problem, target users, use cases, competing approaches, failure scenarios, feasibility and limitations. Define a focused MVP that can be completed within four days.
>
> Pay special attention to false verification, OCR errors, cropped screenshots, revision history and source provenance.
>
> Create docs/PROBLEM.md with requirements and measurable acceptance criteria. Do not invent research findings or official university records.

The first commit [dca609c](https://github.com/ujjawalsol/noticetrace/commit/dca609c452276568e745513d395f5ff23308dec9) included the brief alongside planning documents. Git records them together. The original conversation shows a documentation-only task. No historical session screenshot, student interviews, measured OCR accuracy or reviewed university records were available for this account.

## Decisions and evidence

| Question | Decision in the brief |
| --- | --- |
| Who needs a decision? | A student needs an exam date and time. A class representative needs to explain which paper changed. A maintainer needs a traceable source for each row. |
| Why compare a single row? | An amendment may change just one exam. Compare the date and time together and cite the source for that paper. A match cannot establish the authenticity of the image. |
| What do existing approaches offer? | The [alternatives](../PROBLEM.md#competing-approaches) include reading PDFs, asking classmates, comparing files and searching OCR text. Combining field review with scoped revision history is a product hypothesis. |
| What fits in four days? | One series, session and English layout, one row at a time, manually reviewed records and synthetic demo sources. The [scope](../PROBLEM.md#four-day-scope) excludes crawling, accounts and whole-document authentication. |
| When must the product withhold a match? | Missing context, uncertain OCR or alignment, ambiguous identity, broken revision links and unreliable source dates require more evidence. Missing records cannot establish forgery. |
| How will success be measured? | [A1–A9](../PROBLEM.md#measurable-acceptance-criteria) require every labeled case to pass with zero false latest-row matches. The acceptance criteria are release targets. |

## Reconciliation prompt

> Complete the NoticeTrace Understand milestone and reconcile the existing work based on the repository audit.
>
> Preserve all valid implementation and documentation already created.
>
> Verify that docs/PROBLEM.md covers:
>
> - The actual student problem involving outdated examination timetable screenshots.
> - Target users and practical use cases.
> - Existing alternatives and differentiation.
> - MVP scope and non-goals.
> - Measurable acceptance criteria.
> - Risks involving OCR errors, incomplete screenshots and incorrect verification.
> - Limitations of available official university records.
>
> Do not invent research findings or claim that no competing solution exists without evidence.
>
> Create or update docs/evidence/01-understand.md using only genuine available evidence. Mark unavailable historical evidence honestly.
>
> Inspect previous uncommitted work. If it represents multiple completed tasks, separate it into commits only where the actual file changes allow a truthful separation. Otherwise create one clearly described recovery checkpoint commit.
>
> Apply the permanent Git and evidence workflow. Validate, commit and push the completed work. Report actual commit hashes and push status.

## Reconciliation record

- The starting GitHub and local `main` revision was `acd8358`. The [workflow record](milestone-workflow.md) had already identified pending implementation files. The ten pending files implemented and described the same verification contract. [Recovery checkpoint adc2f12](https://github.com/ujjawalsol/noticetrace/commit/adc2f12f489a0d81499f702888416b9ba237f493) preserved them together.
- The original brief used the broader term “cohort”. P01 clarified the later requirement for both programme and semester, expanded A3 and described the [limits of official records](../PROBLEM.md#limits-of-official-records). The project currently has synthetic fixture metadata only.
- The audit exposed a false match based on future source dates. [Correction 0e90842](https://github.com/ujjawalsol/noticetrace/commit/0e90842f356f5e0a6cd3a7d68fe2f4bc376cf44b) checks retrieval instants and known publication dates against the evaluation clock. A7 now includes the case. The date-only check uses UTC and may temporarily withhold a match near midnight in another timezone.

## Validation during reconciliation

| Check | Observed result |
| --- | --- |
| `git log -- docs/PROBLEM.md` and `git diff --exit-code dca609c HEAD -- docs/PROBLEM.md` at the recovery checkpoint | The initial commit contained the brief. The recovery checkpoint preserved that version. |
| Manual review of the brief against the seven requested topics | All seven covered. Assumptions, coverage limits and release criteria are explicit. |
| `npm test` and `node --test --test-isolation=none` on Node v26.13.0 | The recovered suite passed 30 tests. After the correction, 31 passed, zero failed and zero skipped. |
| `node --test --test-isolation=none --test-name-pattern='future source dates'` | Before the fix, a synthetic March 15 publication evaluated on March 10 returned LATEST. After the fix the test passed, including retrieval offsets and unknown publication dates. |
| `git diff --check` and `git diff --cached --check` | Passed during reconciliation. Staged changes were reviewed for sensitive and unrelated content. |

The package defines no lint or build scripts. Domain tests use synthetic inputs. Image handling, PDF integrity, HTTP, browser privacy and the complete A1–A9 release gate remain unverified.
