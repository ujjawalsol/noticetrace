# Working on NoticeTrace

These instructions apply throughout the repository.

## Review checkpoint

The user approved the verification engine as recorded in [PLANS.md](PLANS.md). Follow the approved architecture and the current milestone prompt. Record further review decisions in the plan.

## Milestone workflow

1. Before each task, inspect the repository, existing implementation, Git status, current branch and tracking configuration. Identify existing changes and reuse working features. Preserve all unrelated work, including staged changes.
2. Implement only the requested milestone. Follow the JavaScript-only architecture and avoid unnecessary dependencies.
3. Run all relevant tests, lint checks and build validations after implementation. Investigate failures, fix them and rerun affected checks before declaring success. Report unresolved failures and unavailable checks explicitly.
4. Maintain the Codex Evidence Pack under `docs/evidence/` with a separate, clearly named Markdown record for each stage. Include the actual task and prompt, model and reasoning effort when available, implementation decisions, commands, observed results and limitations. Ask the user for model information when it cannot be determined reliably. Mark unavailable details as unknown. Never fabricate evidence, screenshots, test results, research findings or commit history.
5. Review the actual Git diff and new files for credentials, secrets, private information and unrelated changes. Redact sensitive prompt content and command output before recording evidence. Stage only the milestone files or relevant hunks, including evidence. Review the staged diff and run `git diff --cached --check`. Never commit secrets or include unrelated staged work.
6. Verify the fetch and push destinations for `origin` point to the expected GitHub repository `ujjawalsol/noticetrace`. Confirm the current branch and remote state. If the remote is missing, unexpected or unauthorized, stop and inform the user.
7. After successful validation, create a meaningful Git commit for the milestone. Automatically push that commit to the same branch on the verified GitHub origin, setting upstream tracking if needed. Confirm the remote branch contains the commit. Never force-push, rewrite history or discard existing changes.
8. Report the actual commit hash, push status, validation results, evidence paths and remaining issues. If blocked, state which steps remain incomplete. Wait for the next milestone prompt.

The final competition repository must include genuine development history, this file, the complete Codex Evidence Pack and a working application with a live deployment or runnable release.

## Project references

- [Problem and acceptance criteria](docs/PROBLEM.md) define scope and A1–A9.
- [Architecture](docs/ARCHITECTURE.md) defines the trust boundary, schemas, API, decision order and error states.
- [Test plan](docs/TEST_PLAN.md) defines fixtures, expected observations and release gates.
- [Delivery plan](PLANS.md) tracks the review checkpoint and four-day milestones.

## Implementation conventions after review

- Use JavaScript ESM, React, Vite, Tailwind CSS and Express. Keep browser and server dependencies out of the pure domain functions. Pass time and registry data explicitly.
- Keep screenshots, OCR proposals and reviewed fields in browser memory. Exclude them from network requests, URLs, logs and persistent storage. Invalidate stale work on editing, reselection and reset.
- Use only clearly labeled synthetic demo evidence unless traceable official records are supplied and reviewed. Preserve source snapshots, locators, check times and explicit revision links. Never invent publisher records or research findings.
- Require visible context, confirmed fields and alignment. OCR scores only guide review. Resolve uncertainty before comparing values. A row match never authenticates the whole image.
- Keep changes scoped to the active milestone. When a contract changes, update the corresponding architecture and acceptance expectations together.

## Verification and reporting

Use the scripts defined in the package manifest. Run the relevant domain, HTTP and browser checks for affected behavior. Before release, execute A1–A9 and report actual results, skipped checks and remaining limitations. Treat false latest matches, premature matches and leaked student data as release blockers. Keep fixture results distinct from real-world accuracy claims.
