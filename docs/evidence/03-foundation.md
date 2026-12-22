# P03 · Application foundation and notice registry

The user confirmed **GPT-6.3 Astra** with **High** reasoning effort. Work began from `0e8dced` on `main`.

## User prompt

> Complete the NoticeTrace application foundation and official timetable registry.
>
> Inspect and reuse existing code.
>
> Implement or complete:
>
> - React and Vite frontend.
> - Modular Express backend using JavaScript ESM.
> - Shared validation and centralized error handling.
> - Lightweight versioned official notice registry.
> - University, examination session, programme, semester and subject identifiers.
> - Official source URLs, publication dates, retrieval timestamps and document hashes where available.
> - Explicit relationships between independently verified original and revised notices.
> - Data validation and initial automated tests.
>
> Only register authentic official records as verified data. Do not infer revision relationships from unrelated timetables.
>
> If an authentic original-and-revised pair is unavailable, create clearly labeled synthetic demo fixtures and keep them separate from verified official records.
>
> Add reproducible development commands and verify that the application starts correctly.
>
> Document this work in docs/evidence/03-foundation.md.
>
> Run validation, review the diff, commit and push according to AGENTS.md.

## Source review

The candidate University of Delhi notices concern B.Com. (Honours), December 2023 / January 2024, semester I, paper 2412081102. The December notification explicitly references the November timetable. The timetable gives a morning start, while the amendment's previous-time column prints 9:30 pm. The revised column prints 9:30 am. The current [examination portal](https://exam.du.ac.in/exam/) did not establish a complete index trail for this historical pair during review.

**Submission audit update.** Both historical PDF URLs below returned HTTP 404 on two direct checks. The examination portal responded, but the original file digests could not be rechecked. These references preserve the P03 retrieval record. Neither file is required to run the demo.

| Candidate on publisher host | Printed date | Retrieved UTC | SHA-256 of downloaded PDF |
| --- | --- | --- | --- |
| Base timetable · `https://exam.du.ac.in/userfiles/downloads/datesheet/nd23/final/updated/2023-11-13-CBCS-NEP-BCOM%20H-23-Sem.III-I.pdf` | 13 Nov 2023 | 2026-12-20 17:52:05 | `cf656796a7a53dafc58ea12e13b06fcd4c75b525cc7c7cc91566b9cf2738cad0` |
| Rescheduling notice 15 · `https://exam.du.ac.in/userfiles/downloads/notifications/2023/2023-12-20-B.%20COM%20%28HONS%29%20REGULAR%2015.pdf` | 20 Dec 2023 | 2026-12-20 17:52:05 | `0b8225d295cd7ebad2bc15c1891c4d772eef17a597140c2edb258ddc98436917` |

I checked extracted text and rendered page 1 of both PDFs. Their conflicting prior times and incomplete provenance prevented a verified registration. These references document an excluded candidate. The active registry contains **zero official records**.

## Implementation decisions

- The [demo registry](../../registry/demo/registry.json) includes six fictional exams. Its publication dates are simulated. [Notice B](../../registry/demo/B.pdf) gives the original rows. Page 1 of [notice M](../../registry/demo/M.pdf) limits its amendment to P01 and page 2 gives the revised row. Both PDFs were generated locally in Chromium, labeled on every page and checked with `pdftotext -layout`, `pdfinfo` and `sha256sum`.
- The [server](../../src/server/release.js) loads one release on startup, verifies the retained PDF bytes and serves them through [read-only routes](../../src/server/app.js). Official mode requires a separate source directory and an explicit host list. Publisher and row review remain human tasks.
- The [client](../../src/client/schedule.js) and server share release validation. The timetable reuses the existing revision resolver. IDs combine the publisher and session with programme, semester and paper code. Titles support search. The decorative campus artwork was generated for the demo and depicts a fictional institution.
- See [startup instructions](../../PLANS.md#run-the-current-implementation) and [registry requirements](../ARCHITECTURE.md#registry-and-provenance).

## Validation

Node.js v26.13.0 and npm 12.2.2 were used on Linux. The sandbox blocked network access and listening on loopback. Authorized retries allowed installation, public source review and local HTTP checks.

| Command or check | Actual result |
| --- | --- |
| `npm ci --prefer-offline --fetch-retries=0 --no-audit --no-fund` | Clean installation from the lockfile succeeded. |
| `npm run lint -- --deny-warnings` and `npm run build` | Lint passed and Vite produced the production assets. |
| `npm test` | 37 passed, zero failed or skipped. Six [foundation tests](../../tests/foundation.test.js) cover the API, revision scope, validation, mode separation, and unavailable or modified PDFs alongside 31 existing domain tests. |
| `npm run dev` and `npm start` | Both served the application at `http://127.0.0.1:3000`. The initial Vite WebSocket configuration warning was corrected before the clean startup checks. |
| Temporary Playwright checks in headless Chromium | At 1360 and 360 CSS pixels, both servers passed search, original/revised filters, history, source PDF response, registry details, help, refresh and recovery after a simulated unavailable source. No horizontal page overflow or page exceptions were observed. |

Production browser captures show the [desktop timetable](03-desktop.png) and [mobile timetable](03-mobile.png). The browser check was run separately from the committed Node tests.

## Limitations

This foundation supports browsing the indexed schedule and inspecting the documents behind each row. Screenshot intake, browser OCR, image confirmation and complete A1–A9 acceptance testing remain pending. The file hashes verify snapshot integrity against the registry. They cannot establish university authorship or the completeness of the revision history.
