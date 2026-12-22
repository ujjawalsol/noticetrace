# NoticeTrace on Cloudflare Workers

[Live demo](https://noticetrace.ujjawalsol.workers.dev/) · [Health](https://noticetrace.ujjawalsol.workers.dev/healthz) · [Deployment guide](../../cloudflare/README.md) · [Branch CI](https://github.com/ujjawalsol/noticetrace/actions/workflows/ci.yml?query=branch%3Adeploy%2Fcloudflare-workers)

## Scope and human decision

On 22 December 2026 the user authorized publication on the free workers.dev subdomain and reserved any merge into main for separate approval. The user identified the session as GPT-6.3 Astra, High effort. This task required cross-checking runtime behavior, release isolation and measurements across local and public environments. The user's specific model selection rationale is unknown.

> Create a new deployment branch named deploy/cloudflare-workers from the latest validated and fully synchronized main branch.
>
> Preserve the main branch, existing Node.js release and historical release tags.
>
> Implement Cloudflare Workers compatibility and deploy the frontend using Workers Static Assets and the backend using the same Worker runtime.
>
> Use the free workers.dev HTTPS subdomain without purchasing a custom domain.
>
> Validate runtime compatibility, resource limits, complete browser workflows and production Lighthouse scores.
>
> Ensure SEO metadata, canonical URLs, robots.txt and sitemap reflect the actual live deployment URL.
>
> Document genuine deployment evidence, update relevant documentation, commit and push the deployment branch, and verify CI.
>
> Do not merge deployment-specific changes into main without my approval.

## Deployment record

- Local main and origin/main agreed at [2917fcc](https://github.com/ujjawalsol/noticetrace/commit/2917fcc5a81aa05123a3220fe30d6ebb4ffe2291) with [successful main CI](https://github.com/ujjawalsol/noticetrace/actions/runs/51119504160). Created `deploy/cloudflare-workers` there. The [historical release](https://github.com/ujjawalsol/noticetrace/tree/v1.0.0-demo.1) and the Node application, root manifest and lockfile remain unchanged.
- Codex inspected Git refs, Cloudflare routing and limits, checked that the target name was unused, edited the [Worker](../../cloudflare/worker.js), [build](../../cloudflare/build.mjs), [Wrangler configuration](../../cloudflare/wrangler.jsonc), [checks](../../cloudflare/smoke.mjs) and [CI](../../.github/workflows/ci.yml), then ran Wrangler, HTTP probes, Chromium and Lighthouse. Publication was manual with existing Wrangler access. No domain purchase or deployment credentials in CI.
- Initial `npm run deploy` in `cloudflare/` provisioned version `2d3a16c6-1f34-4868-8c7a-caf433893893`. The assigned HTTPS homepage and health endpoint returned 200. After confirming the hostname, the build used the shared site metadata function and published version **`d4108bca-57bb-4e0d-b4ac-89ccdd85a993`**. Live canonical and Open Graph URLs resolve to the homepage, the image points to its public share asset, [robots.txt](https://noticetrace.ujjawalsol.workers.dev/robots.txt) names the [sitemap](https://noticetrace.ujjawalsol.workers.dev/sitemap.xml) and its only location is the homepage.
- [Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/) serves the Vite build, OCR language data and discovery files. One Fetch handler provides the registry with current time, health, notice index and two PDFs. Node audits and packages the demo at build time. Files selected by users, OCR and review fields stay in the browser. The Worker has no upload endpoint, database or runtime publisher requests.

## Validation

Linux x86-64, Node 26.13.0, npm 12.2.2, Wrangler 4.177.0. Local validation included an isolated source copy without installed packages or generated build directories.

| Check | Observed result |
| --- | --- |
| `npm ci --include=dev`, `npm run validate`, `npm run release` | Clean install, lint, registry audit, 72 tests with zero failures or skips, Vite production build, Node smoke and separate Node archive passed. The archive includes the updated branch README. The existing local release archive was left intact. |
| `npm run test:coverage` | Domain and Node server coverage measured 92.37% lines, 95.59% branches and 97.56% functions. This excludes the edge adapter. |
| `npm --prefix cloudflare ci`, `node_modules/.bin/oxlint cloudflare/*.js cloudflare/*.mjs`, `npm --prefix cloudflare run check` | Locked install, lint and clean dry run passed. Two verified synthetic PDFs and six row histories. No official registry was supplied, so that optional audit was skipped. |
| `npm --prefix cloudflare run dev`, then `npm --prefix cloudflare run smoke` locally and with `-- https://noticetrace.ujjawalsol.workers.dev` | Both passed. Checked security headers, metadata, registry contents and clock, readiness, citation PDF digests, JavaScript types, asset and OCR byte equality, private paths, missing notices, read-only errors and all four outcomes. |
| `npm run test:browser` with no argument, then with `-- http://127.0.0.1:8787` and `-- https://noticetrace.ujjawalsol.workers.dev` | Chromium suite passed on Node, local workerd and the live site. Includes mobile width, keyboard and sample flows, text PDF, PNG, JPEG, scanned PDF, page limits, confirmation, citations, invalidation, failure recovery, cancellation and reset. |

[Acceptance matrix](../TEST_PLAN.md) coverage combines domain tests, API probes and synthetic browser flows. A1–A2 exercised confirmation, revised and unaffected rows. A3–A5 covered missing context, correction, ambiguity and conflicting values. A6–A7 covered broken histories and unavailable or stale evidence using fixtures. A8–A9 covered citations, responsive interaction and privacy markers. Simulated failures and official-mode fixtures used test interception. OCR needed human-equivalent corrections including P01 and semester II. These results establish no real exam accuracy guarantee.

No synthetic privacy markers were detected in monitored browser channels or local server output. The external browser harness cannot inspect provider logs. No provider retention audit or independent human browser review is claimed.

## Resource observations

Compare with [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/). The upload measured 89.15 KiB before compression and 78.89 KiB gzipped, below 64 MiB. Wrangler reported 1 ms startup against a 1 second limit. The build checked 17 public files, largest 3,896,484 bytes, against 20,000 files and 25 MiB per file.

A filtered Wrangler tail sample covered health, registry, index and both snapshot requests. All five returned 200 with outcome `ok` and 0–1 ms reported CPU per request, below 10 ms. This small sample does not measure peak isolate memory (128 MB limit), sustained throughput or daily capacity (100,000 dynamic requests per day on Free). No load test was performed.

## Production Lighthouse

[Measured report fields](16-lighthouse.json) retain timestamps, actual URLs, scores and timings from six cold Chromium processes alternating mobile and desktop. Lighthouse 13.9.1 used default simulated throttling per profile against the public HTTPS homepage. All six returned 200 without run warnings. The initial batch stalled before producing a report. A separate diagnostic desktop run scored 97 / 100 / 100 / 100 before the six bounded reruns below.

| Run | Performance | Accessibility | Best Practices | SEO | FCP ms | LCP ms | Speed Index ms | TBT ms | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile 1 | 100 | 100 | 100 | 100 | 928 | 1603 | 2036 | 0 | 0.003 |
| Desktop 1 | 99 | 100 | 100 | 100 | 279 | 459 | 1182 | 0 | 0.001 |
| Mobile 2 | 93 | 100 | 100 | 100 | 1643 | 2318 | 5385 | 0 | 0.003 |
| Desktop 2 | 100 | 100 | 100 | 100 | 340 | 520 | 859 | 0 | 0.001 |
| Mobile 3 | 100 | 100 | 100 | 100 | 930 | 1605 | 1958 | 0 | 0.000 |
| Desktop 3 | 100 | 100 | 100 | 100 | 286 | 466 | 749 | 0 | 0.001 |

Speed Index was the largest scoring loss on mobile run 2. These lab runs measure initial navigation. They cannot predict field performance or OCR latency. To repeat, install Lighthouse 13.9.1 separately, set CHROME_PATH to Chromium 159, and run the command below three times per profile with unique output files. Add `--preset=desktop` for desktop.

```sh
lighthouse https://noticetrace.ujjawalsol.workers.dev/ --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=mobile-1.json --chrome-flags="--headless --disable-gpu --disable-dev-shm-usage"
```
