# P10 · Ship a runnable NoticeTrace demo

**2026-12-22 · GPT-6.3 Astra · High reasoning effort** (user-confirmed session settings). Started from clean main tracking origin/main at `dc7f89d`. Inspected the server, UI build, registry, package scripts, tests, branch and Git history. Both origin URLs pointed to the expected GitHub repository. The remote main hash matched the starting checkout.

## Delivery decision

The user selected **“Ship the verified runnable release only”** when asked for a deployment target and authorization. No host or production service was changed. There is no deployed URL. The [README](../../README.md) covers source setup, isolated hosting, a demo walkthrough, environment variables, health, provenance and rollback.

The deliverable is reproducible from this commit using `npm ci --include=dev` and `npm run release` on the tested Linux toolchain. The generated archive stays under ignored `release/`. Its sources, build script and smoke checks are tracked. The package includes a built frontend, production server and required domain modules, locked manifests, standalone smoke test, instructions and the fictional demo registry. It requires a Node runtime and dependency installation.

| Artifact | SHA-256 from both builds |
| --- | --- |
| `release/noticetrace-demo.tar.gz` | `2712de563e2b0dbe52b7d9851c4ce1f5613aedd63b314643d440eb0f570ffc4e` |

## Decisions and verification

- Used Linux x86-64, Node v26.13.0, npm 12.2.2 and GNU tar 1.34. Ran `git status -sb`, `git branch -vv`, `git remote -v`, `git log -2 --oneline` and `git ls-remote origin refs/heads/main`. GitHub and temporary loopback listeners required sandbox permissions.
- A fresh temporary build directory received the source, manifests and build configuration. `npm ci --include=dev --prefer-offline --no-audit --no-fund --fetch-retries=0` installed 123 packages. The production install with `--omit=dev` installed 87. npm blocked Tesseract's optional OpenCollective postinstall hook. Local OCR ran successfully without enabling it.
- `npm run build` succeeded. The initial CSS differed across directories with different documentation. Restricted Tailwind discovery to the client and HTML entry. Ran `npm run release` in the workspace and clean build directory. GNU tar normalized timestamps, ordering, ownership and permissions. `cmp` reported identical archives. Reviewed the contents with `tar -tzf`. No environment files, development server bundle, private records or installed dependencies were included.
- Used `tar -xzf` in a separate directory and installed the locked runtime dependencies. Verified the extracted tree outside the checkout and build dependency trees. `npm run test:smoke` passed there and in the workspace. The smoke script checked the HTML entry, assets, JavaScript MIME types, OCR language data, headers, private-path 404s, health, demo index, registry, PDF digests and four local comparisons.
- Started the extracted application with `npm start` on temporary loopback ports. Demo mode returned 200 for health and registry. Explicit official mode without a supplied release returned 503 on both. Unit checks cover HEAD, cache policy, failed checks, unavailable bytes and stale official data. No real publisher data was available. This release adds no automatic discovery or source claims.
- Release startup selects production Express behavior, validates binding configuration and checks for required files. The default interface is loopback. The production policy prevents framing, suppresses referrers and MIME sniffing, and allows same-origin scripts and WebAssembly. Keep TLS at the isolated hosting edge. The health signal checks registry evidence, while the smoke suite checks static assets and known comparisons.
- `npm run lint` passed. `npm test` passed 67/67 with zero skipped. `npm run test:coverage` passed with 91.83% line, 95.42% branch and 97.33% function coverage of the configured domain/server files. The Node metrics exclude browser code and do not exercise startup. Production smoke and browser checks exercise those paths separately.
- `npm run test:browser` passed in the clean build tree. The browser script also passed when launched from the extracted runtime directory using Playwright from the build tree. It launched the archive's own Express process and exercised its assets and OCR under production headers.

## Acceptance checks

All nine groups were exercised with synthetic data. The following results distinguish browser observations from controlled engine and API checks.

| Group | Observations |
| --- | --- |
| A1 | The full revised PNG and cropped JPEG blocked pending fields, then yielded LATEST after review with M page 2. |
| A2 | Original P01 yielded EARLIER with B and M. P02 yielded LATEST with B. |
| A3 | The cropped row lacked context and remained insufficient. Node cases blocked missing fields and duplicate identities and separated cohorts. |
| A4 | Separate inline Node checks injected a date error, P0I and the adjacent time at confidence 100. Each pending value blocked comparison and each corrected row returned EARLIER. Uncertain alignment and high-confidence false proposals were covered by the suite. |
| A5 | Ambiguous dates, bare times, competing AM/PM suffixes, unknown identities and an all-uncertain transcription blocked comparison. A novel time yielded DIFFERENT. |
| A6 | Missing, circular, competing or unsupported revision relationships blocked affected rows. Browser history retained the intervening citation. |
| A7 | Official-mode fixtures checked hosts, freshness, future dates and review failures. Missing pages or altered bytes blocked the release. Failed citation requests cleared the verdict. |
| A8 | Demo labels, source pages, reviewed comparisons and history were checked. Inspected both PDFs with pdftotext and confirmed the P01-only amendment and P02 source. |
| A9 | Chromium exercised 360 px flows, real local OCR, reset and cancellation. No unexpected request, monitored write, marker in logs or residual storage was reported. |

No false latest or premature result was observed in the executed scenarios. Real OCR required correction of synthetic paper codes and semester text. These checks provide no population accuracy estimate. Physical devices, other engines, exhaustive manual accessibility testing, live HTTPS, service supervision, real official sources and sustained load remain unverified. Byte equality was tested on the same platform and tool versions. Deploying the archive still requires access to the locked packages or a suitable cache.

## Actual request

> Complete the NoticeTrace Ship lifecycle milestone.
>
> Prepare a reproducible production release.
>
> Implement or verify:
>
> - Production frontend build.
> - Production backend configuration.
> - Environment variable documentation.
> - Health-check endpoint.
> - Secure production defaults.
> - Correct static asset serving or documented deployment architecture.
> - Clear installation and startup instructions.
> - Reproducible runnable release.
> - Production smoke tests.
>
> Update README.md with the problem, solution, architecture, setup instructions, demo usage, limitations and official data provenance.
>
> Prepare deployment instructions for an isolated Linux server or compatible hosting environment.
>
> Do not modify unrelated production services. Ask for the deployment target and authorization if deployment access is unavailable.
>
> Record the actual live URL only after successful deployment. If live deployment is unavailable, document and verify the runnable release instead.
>
> Create docs/evidence/10-ship.md.
>
> Validate, commit and push according to AGENTS.md.
