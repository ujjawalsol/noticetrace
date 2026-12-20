# Working on NoticeTrace

These instructions apply throughout the repository.

## Review checkpoint

The project is in design review. Until the user confirms architecture review and authorizes implementation, limit changes to the requested planning documents. Defer scaffolding, package installation, application code, fixture generation and executable tests. Record the decision in [PLANS.md](PLANS.md) when it arrives.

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

Use the scripts defined in the package manifest once it exists. Run the relevant domain, HTTP and browser checks for affected behavior. Before release, execute A1–A9 and report actual results, skipped checks and remaining limitations. Treat false latest matches, premature matches and leaked student data as release blockers. Keep fixture results distinct from real-world accuracy claims.
