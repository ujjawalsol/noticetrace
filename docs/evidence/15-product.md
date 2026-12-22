# P15 · Product experience, discovery and performance

[Evidence Pack](INDEX.md) · [Run the demo](../../README.md#try-the-demo) · [Original prompt](#user-prompt)

**GPT-6.3 Astra · High reasoning effort**, confirmed by the user for P15. The task combined interface design, file review safeguards, browser measurements and production packaging. That is a retrospective explanation of the fit. The user chose main and explicitly deferred Cloudflare work. No deployment or new release tag was requested.

## What changed for students

The [baseline](https://github.com/ujjawalsol/noticetrace/tree/0921dce9719f0c95e2eb9a93f04fecd40f0c0ba8) had a working local verifier. The upload button followed a tall illustration on phones. Its sample buttons named documents without showing what moved. A first-time visitor had to start a comparison to learn what the outcomes meant. The browser loaded a 446,098-byte campus image after fetching the registry. Lighthouse detected a missing description and a favicon 404.

- [Landing](../../src/client/Landing.jsx) now leads with the student question, the file action and a fictional example. Each sample displays values from its own registered row and opens that PDF and page. Neither button preconfirms fields. The original and revised P01 dates make the change visible before upload.
- [Review](../../src/client/Review.jsx) and [preview](../../src/client/Verify.jsx) number the steps, show confirmation progress, connect correction hints to their fields and give an outcome-specific next action. Reset returns focus to file selection. The comparison engine, freshness checks, cancellation, in-memory document handling and citation checks remain in place.
- [Page content](../../index.html) explains local OCR, WhatsApp screenshots, missing context, amendment scope and all four outcomes in readable HTML. The page includes WebApplication JSON-LD, social metadata, icons and repository links. The [Express site](../../src/server/site.js) emits robots instructions and publishes a canonical URL, absolute share links and one-page sitemap only with a configured HTTPS origin. The [README](../../README.md#deploy-on-an-isolated-linux-host) describes setup.
- [Vite](../../vite.config.js) generates Brotli variants for scripts and CSS. Express negotiates compression and caches fingerprinted assets. Preloading the local Latin font and an appropriately sized campus image brought the artwork onto the initial request path. The PDF library and OCR worker still load only when needed. No application dependency was added.

## Visual evidence

Codex used Git to export the baseline, built both versions and ran Playwright against each production Express process. These are full-page Chromium captures with reduced motion, synthetic demo B and scripted confirmations. The review and comparison show the same input. View the bottom of the result captures for citations and the date and time comparison.

| Screen | Before 1440 | After 1440 | Before 390 | After 390 |
| --- | --- | --- | --- | --- |
| Homepage | [Before 1440](15/before/home-1440.png) | [After 1440](15/after/home-1440.png) | [Before 390](15/before/home-390.png) | [After 390](15/after/home-390.png) |
| Review | [Before 1440](15/before/review-1440.png) | [After 1440](15/after/review-1440.png) | [Before 390](15/before/review-390.png) | [After 390](15/after/review-390.png) |
| Comparison | [Before 1440](15/before/result-1440.png) | [After 1440](15/after/result-1440.png) | [Before 390](15/before/result-390.png) | [After 390](15/after/result-390.png) |
| Timetable | [Before 1440](15/before/schedule-1440.png) | [After 1440](15/after/schedule-1440.png) | [Before 390](15/before/schedule-390.png) | [After 390](15/after/schedule-390.png) |
| Notice registry | [Before 1440](15/before/registry-1440.png) | [After 1440](15/after/registry-1440.png) | [Before 390](15/before/registry-390.png) | [After 390](15/after/registry-390.png) |

## Lighthouse measurements

Three fresh CLI processes per profile per build, alternating mobile and desktop on the homepage. Linux x86-64, Node 26.13.0, npm 12.2.2, Lighthouse 13.9.1, headless Chromium 159.0.8154.6 and loopback Express. Default simulated throttling for each profile, storage reset enabled. All twelve measured reports had empty run warnings. The linked files are the complete CLI JSON outputs, gzip-compressed. Use `gzip -dc docs/evidence/15/after/mobile-1.json.gz > mobile-1.json` to inspect one.

Scores read **Performance / Accessibility / Best Practices / SEO**. Times are in milliseconds. FCP and LCP are rounded to the nearest millisecond. CLS is unitless.

| Report | Scores | FCP | LCP | TBT | CLS | Transfer bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Before mobile 1](15/before/mobile-1.json.gz) | 87 / 100 / 96 / 90 | 904 | 4055 | 0 | 0.0019 | 765841 |
| [Before mobile 2](15/before/mobile-2.json.gz) | 87 / 100 / 96 / 90 | 902 | 4054 | 0 | 0.0045 | 765841 |
| [Before mobile 3](15/before/mobile-3.json.gz) | 87 / 100 / 96 / 90 | 901 | 4052 | 0 | 0.0045 | 765841 |
| [After mobile 1](15/after/mobile-1.json.gz) | 100 / 100 / 100 / 100 | 769 | 1703 | 2.5 | 0.0027 | 196166 |
| [After mobile 2](15/after/mobile-2.json.gz) | 100 / 100 / 100 / 100 | 758 | 1685 | 14.5 | 0.0027 | 196166 |
| [After mobile 3](15/after/mobile-3.json.gz) | 100 / 100 / 100 / 100 | 753 | 1675 | 4 | 0.0027 | 196166 |
| [Before desktop 1](15/before/desktop-1.json.gz) | 100 / 100 / 96 / 90 | 241 | 762 | 0 | 0.0029 | 765841 |
| [Before desktop 2](15/before/desktop-2.json.gz) | 100 / 100 / 96 / 90 | 242 | 762 | 0 | 0.0029 | 765841 |
| [Before desktop 3](15/before/desktop-3.json.gz) | 100 / 100 / 96 / 90 | 242 | 782 | 0 | 0.0029 | 765841 |
| [After desktop 1](15/after/desktop-1.json.gz) | 100 / 100 / 100 / 100 | 210 | 450 | 0 | 0.0008 | 280742 |
| [After desktop 2](15/after/desktop-2.json.gz) | 100 / 100 / 100 / 100 | 206 | 446 | 0 | 0.0008 | 280742 |
| [After desktop 3](15/after/desktop-3.json.gz) | 100 / 100 / 100 / 100 | 204 | 444 | 0 | 0.0008 | 280742 |

Median LCP moved from 4,054 to 1,685 ms on mobile and 762 to 446 ms on desktop. Diagnostic runs between the two sets exposed late image discovery and a desktop shift when the scrollbar appeared. Responsive image preloads and a stable scrollbar gutter addressed these. The measurements apply to cold homepage loads on this machine. They do not represent real mobile networks, production hosting, OCR latency, field Core Web Vitals or a guarantee of future scores.

To repeat, install `lighthouse@13.9.1` outside the application, point `CHROME_PATH` to Chromium, run `npm run build` and `npm start`, then repeat the following with a new output filename for each run.

```sh
lighthouse http://127.0.0.1:3000/ --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=mobile-1.json --chrome-flags="--headless --disable-gpu --disable-dev-shm-usage"
lighthouse http://127.0.0.1:3000/ --preset=desktop --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=desktop-1.json --chrome-flags="--headless --disable-gpu --disable-dev-shm-usage"
```

The isolated audit browser also used `--no-sandbox` in this environment. The app and its production security headers were unchanged for measurements.

## Accessibility and workflow verification

Codex inspected rendered screenshots and used temporary Playwright probes alongside the [committed browser suite](../../checks/extraction.mjs). An initial browser pass caught an obsolete logo reference. A subsequent regression run found two footer regions. The [rotation check](../../checks/review.mjs) now selects the timetable footer and retains its exact URL assertion.

- At widths 320, 360, 390, 768, 820, 1024 and 1440 CSS pixels, the five views above had no document-level horizontal overflow. Inspected desktop and phone captures for hierarchy, field alignment and source visibility. Large document previews remain scrollable.
- axe-core 4.14.1 with WCAG A and AA tags through 2.2 reported zero violations on the five views at both 390 and 1440, and on the 360 px invalid PNG and help states. The baseline also had zero violations across the ten views scanned. This is automated coverage, not conformance certification.
- A separate 360 px keyboard run used Tab and Enter through the skip link and file chooser, Tab and Space for all eight confirmations, then Enter to compare. Focus reached the EARLIER result, Edit review returned to the first field, and Reset restored file selection. Checked reduced motion, the visible focus outline, help dismissal and recovery. No console errors, failed requests or HTTP errors were observed in that run.
- A reserved `.invalid` origin verified canonical, social image, robots and sitemap output in isolation. Both external GitHub footer links returned 200. No actual domain was configured. No search indexing, social preview delivery, answer-engine citation or ranking is claimed.

## Validation

| Command | Result |
| --- | --- |
| `npm run validate` | Lint, demo integrity, all 72 Node tests, production build and smoke passed. No test failed or skipped. Two PDFs and six row histories passed. The official registry was absent and explicitly skipped. |
| `npm run test:coverage` | 72 passed. Domain and server code measured 92.37% lines, 95.59% branches and 97.56% functions. The browser is outside this metric. |
| `npm run test:browser` | Passed. Added layout, keyboard sample, FAQ and focus coverage. The original production checks exercised all four verdicts, corrections, handling uncertain crops, cancellation, registry refresh, citation failure and monitored privacy. |
| `npm run release` and isolated `npm ci --omit=dev --no-fund --no-audit` | Extracted the archive and installed 87 packages. The optional Tesseract OpenCollective postinstall was blocked. `npm run test:smoke` and the source browser script against the extracted server passed, including OCR. |

The local archive SHA-256 was `ef997756a2bef9dab7bea1aabb24a63337f8d338ca940159b32ec18d82b710d2`. It is separate from the earlier [tagged release](12-submission.md).

The results cover synthetic examples in Chromium. OCR still needed corrections such as PO1 to P01 and ll to II. Physical devices, other browser engines, real screen-reader sessions and a timed five-second study with new students were not tested. Demo records provide no real university coverage. The complete hosted deployment remains outside this milestone.

## User prompt

> P15 — Premium Product Experience, UI/UX, SEO and Performance Enhancement
>
> NoticeTrace is functionally complete, but before deploying it for the GeeksforGeeks × OpenAI Build with Codex competition, transform the existing website into an exceptional, polished, production-quality product.
>
> Work on the main branch. Do not implement Cloudflare Workers compatibility during this milestone.
>
> ## 1. Product and user experience audit
>
> Inspect the existing website, source code, design, functionality and user journey.
>
> Identify weaknesses in visual hierarchy, usability, responsiveness, accessibility, performance, content clarity and discoverability.
>
> A first-time visitor must understand within five seconds:
>
> - What NoticeTrace is.
> - What problem it solves.
> - Who should use it.
> - How timetable verification works.
> - What action they should take.
>
> ## 2. Premium and creative UI/UX
>
> Design a distinctive, exceptionally polished interface that looks like a professionally designed modern SaaS product, not a generic AI-generated hackathon template.
>
> Requirements:
>
> - Strong visual identity and consistent design system.
> - Creative but practical visual composition.
> - Excellent typography, spacing, alignment and hierarchy.
> - Premium color palette with sufficient contrast.
> - Meaningful micro-interactions and subtle animations.
> - Clear primary and secondary actions.
> - Thoughtful empty, loading, success, warning and error states.
> - Mobile-first responsive design.
> - Consistent icons, buttons, forms and components.
> - No unnecessary gradients, excessive decorative elements, generic cards or visual clutter.
> - Avoid excessive animations and unnecessary dependencies.
>
> Every visual element must serve a clear purpose.
>
> ## 3. Homepage communication
>
> Make the homepage communicate the actual student problem immediately.
>
> Suggested hero headline:
>
> "Is your exam timetable still up to date?"
>
> Supporting message:
>
> "Check a forwarded timetable screenshot against reviewed examination schedules and discover what has changed."
>
> Refine this copy as appropriate without making unsupported claims.
>
> Include:
>
> - Clear primary verification CTA.
> - Accessible interactive demo using genuine available sample fixtures.
> - Visual explanation of outdated versus revised timetables.
> - A simple explanation of the verification workflow.
> - Clear explanation of verification statuses.
> - Prominent source provenance and demo-data limitations.
> - Relevant FAQ section.
> - Professional footer.
> - Convenient links to GitHub and the Codex Evidence Pack.
>
> Do not advertise fictional demo records as genuine university notices.
>
> ## 4. Complete verification experience
>
> Improve every existing screen involved in:
>
> - Image and PDF upload.
> - File preview.
> - OCR processing.
> - Extracted information review.
> - Verification.
> - Revision comparison.
> - Source document inspection.
> - Uncertain or conflicting results.
> - Recovery from errors.
>
> The complete process should feel natural and require minimal learning.
>
> Preserve all existing functionality, verification safeguards and privacy boundaries.
>
> ## 5. Technical SEO
>
> Implement comprehensive technical and on-page SEO appropriate for the actual application.
>
> Include:
>
> - Descriptive page titles and meta descriptions.
> - Semantic HTML.
> - Logical heading structure.
> - Accessible image descriptions.
> - Open Graph metadata.
> - Social sharing metadata.
> - Favicon and appropriate application icons.
> - robots.txt.
> - Sitemap where applicable.
> - Canonical URL configuration based on the actual deployment environment.
> - Valid structured data appropriate to the product.
> - Crawlable explanatory content.
> - Clear internal navigation.
> - No broken links.
>
> Do not hardcode an invented production URL, add fake ratings or reviews, or create misleading structured data.
>
> ## 6. AEO and GEO readiness
>
> Optimize the website for search engines, answer engines and generative discovery through genuinely useful content.
>
> Provide concise, accurate answers to relevant questions such as:
>
> - What is NoticeTrace?
> - How do I check whether an exam timetable is outdated?
> - Can NoticeTrace verify a WhatsApp timetable screenshot?
> - How does timetable revision comparison work?
> - What happens when verification evidence is insufficient?
>
> Use clear definitions, factual descriptions, structured content, transparent source attribution and explicit limitations.
>
> Avoid keyword stuffing, repetitive content, fabricated authority and unsupported claims about search rankings or AI citations.
>
> ## 7. Performance optimization
>
> Target Lighthouse scores of 100 across all applicable scored categories:
>
> - Performance.
> - Accessibility.
> - Best Practices.
> - SEO.
>
> Evaluate both mobile and desktop profiles using a production build.
>
> Optimize:
>
> - Largest Contentful Paint.
> - Cumulative Layout Shift.
> - Total Blocking Time.
> - Initial JavaScript execution.
> - Asset compression.
> - Font loading.
> - Image sizes.
> - Bundle size.
> - Rendering efficiency.
> - Lazy loading of expensive OCR and PDF dependencies.
> - Cache-friendly static assets.
>
> Do not compromise functionality or manipulate Lighthouse to inflate scores.
>
> Run multiple cold-load Lighthouse measurements and report actual results and remaining gaps. If 100 cannot be achieved consistently, explain the specific constraints and optimize further where justified.
>
> ## 8. Accessibility and responsiveness
>
> Target WCAG 2.2 AA accessibility.
>
> Verify:
>
> - Keyboard-only navigation.
> - Visible focus states.
> - Screen-reader labels.
> - Color contrast.
> - Meaningful error messages.
> - Accessible upload controls.
> - Live processing announcements.
> - Reduced-motion preferences.
> - Touch target sizes.
> - Responsive layouts at common mobile, tablet and desktop viewport widths.
>
> Perform automated accessibility checks and meaningful manual browser verification.
>
> ## 9. Engineering quality and security
>
> Preserve the existing application architecture unless a change is demonstrably necessary.
>
> Requirements:
>
> - No unnecessary dependencies.
> - No regression in existing verification behavior.
> - Safe file processing.
> - No exposure of private information.
> - No console errors.
> - No broken network requests.
> - No placeholder or nonfunctional actions.
> - No hardcoded secrets.
> - No removal or weakening of existing tests.
> - Preserve compatibility with the existing standalone Node.js release.
>
> ## 10. Final validation and competition evidence
>
> Run:
>
> - Full automated regression suite.
> - Lint.
> - Production build.
> - Production smoke tests.
> - Browser workflow tests.
> - Responsive layout checks.
> - Automated accessibility checks.
> - Lighthouse mobile and desktop audits.
>
> Capture genuine before-and-after UI screenshots and Lighthouse reports.
>
> Update the existing Codex Evidence Pack with:
>
> - Actual design and engineering decisions.
> - Model and reasoning-effort usage.
> - Codex capabilities used.
> - Before-and-after evidence.
> - Actual performance and accessibility results.
> - Test results and identified limitations.
>
> Review the complete changes, commit and push to main according to AGENTS.md.
>
> Verify hosted GitHub Actions.
>
> Return a final report containing:
>
> - Improvements delivered.
> - Screenshots of key screens.
> - Actual Lighthouse results.
> - Actual test results.
> - SEO, AEO and GEO readiness.
> - Accessibility findings.
> - Commit hash and push status.
> - Remaining limitations.
>
> Do not create the Cloudflare deployment branch yet. Wait for approval after this milestone.
