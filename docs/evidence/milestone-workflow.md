# Codex evidence · Milestone workflow

## Task and decisions

Merge the competition workflow into the repository instructions. Codex preserved the domain, privacy, evidence and acceptance requirements and updated the design checkpoint to reflect the user's prior approval of the verification engine. The new workflow covers the full cycle from inspecting existing work to verifying the push and waiting for the next prompt.

The model was Codex. The exact model selection and reasoning effort were requested from the user and remain unconfirmed.

## User prompt

> We are building NoticeTrace for the GeeksforGeeks × OpenAI Build with Codex competition.
>
> The following workflow rules apply to every remaining milestone. Merge these rules into the existing AGENTS.md without removing valid project-specific instructions.
>
> 1. Inspect the current repository, existing implementation and git status before starting any task.
> 2. Do not recreate features that are already implemented correctly.
> 3. Follow the approved JavaScript-only architecture. Avoid unnecessary dependencies and scope expansion.
> 4. Run all relevant tests, lint checks and build validations after implementation.
> 5. Review the actual git diff and check for credentials, secrets, private information or unrelated changes.
> 6. Maintain stage-wise Codex evidence under docs/evidence/.
> 7. Record the actual task, prompt, model and reasoning effort if available, implementation decisions, validation commands, real results and limitations. Ask me for model information if it cannot be determined reliably.
> 8. Never fabricate evidence, screenshots, test results, research findings or commit history.
> 9. After each successfully completed milestone, stage only the relevant files and create a meaningful Git commit.
> 10. Automatically push the commit to the verified GitHub origin and current branch. Configure tracking if needed. If the remote is missing, unexpected or not authorized, stop and inform me.
> 11. Never force-push, rewrite history, discard existing changes, or commit secrets.
> 12. If validation fails, investigate and fix the problem before marking the milestone complete. Report any unresolved failures honestly.
> 13. At the end of every milestone, provide the actual commit hash, push status, validation results, evidence file paths and remaining issues.
> 14. Wait for my next milestone prompt instead of implementing unrelated future stages.
>
> The repository must ultimately contain a genuine development history, AGENTS.md, complete Codex Evidence Pack and a working application with either a live deployment or runnable release.

## Validation and limitations

- `git status --short --branch` and `git diff --cached --stat` showed a clean index on `main` with prior work in the working tree. The existing engine, tests, package manifest and planning edits are outside this documentation commit.
- `git remote -v` and `git ls-remote --exit-code origin refs/heads/main` verified the GitHub destination and starting revision `dca609c452276568e745513d395f5ff23308dec9`. The first lookup failed DNS resolution in the sandbox. The authorized retry succeeded.
- `git diff -- AGENTS.md` and manual review against the 14 rules confirmed coverage. `git diff --check` passed.
- `npm test` passed in the existing working tree. `node --test --test-isolation=none` reported 30 passing domain tests, zero failures and zero skips. Reproducing these tests requires the pending engine files. The manifest defines no lint or build scripts.
