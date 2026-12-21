# P05 · Document extraction and reviewed comparison

The user confirmed **GPT-6.3 Astra** with **High** reasoning effort for P05. Work started on clean `main` at `8b77e2a`, matching GitHub.

## User prompt

> Implement and integrate reliable document extraction for NoticeTrace.
>
> Support:
>
> - PNG, JPEG and supported PDF uploads.
> - Browser-side image OCR using Tesseract.js.
> - PDF text extraction using PDF.js.
> - A suitable OCR fallback for scanned PDFs within reasonable resource limits.
> - Extraction of subject identifiers, examination dates and timings.
> - Association of extracted values with the correct timetable rows.
> - Extraction progress, cancellation where practical and recoverable error states.
> - File size, file type and processing limits.
> - Low-confidence and ambiguous extraction handling.
>
> Allow users to inspect and correct extracted information before verification. Clearly distinguish user-corrected information from original OCR output.
>
> Avoid uploading or storing raw personal documents unnecessarily.
>
> Integrate the extraction pipeline with the existing verification engine and add realistic extraction tests.
>
> Create docs/evidence/05-document-extraction.md.
>
> Validate the functionality, commit and push according to AGENTS.md.

## Decisions

- [The document view](../../src/client/Verify.jsx) keeps the selected file in memory. A single page preview, zoom and highlighted line allow direct inspection. Selection changes discard review state. Reset and cancellation clear it and stop active workers.
- [PDF.js](../../src/client/extraction/pdf.js) renders the selected page and supplies positioned text. [Tesseract.js](../../src/client/extraction/ocr.worker.js) reads images and pages with no detected rows. The initial attempt to pass language bytes directly failed during initialization. The worker now loads English data from a fixed Express path. Prebundling the libraries in Vite also prevented a first-use development reload.
- [The parser](../../src/domain/extract.js) groups words by position and keeps competing cells blank. Low-confidence warnings use the words overlapping the proposed field. [Review](../../src/client/Review.jsx) retains original proposals, labels manual values and edits, and clears the verdict after changes. Verification reuses the existing engine and fetches the public registry without sending the document or transcription.
- [Resource limits](../ARCHITECTURE.md#local-processing-limits-and-row-selection) include 8 MiB per file, 10 PDF pages, 16 megapixels per source image, a four-megapixel preview and a 45-second processing deadline.

## Validation

Linux, Node.js v26.13.0, npm 12.2.2 and headless Chromium through Playwright 1.65.1. Browser checks and HTTP tests used authorized local loopback access.

| Command | Result |
| --- | --- |
| `npm ci --prefer-offline --fetch-retries=0 --no-audit --no-fund` | Clean installation succeeded. npm skipped Tesseract's optional OpenCollective postinstall script. |
| `node --test --test-isolation=none tests/extract.test.js` | Seven [extraction tests](../../tests/extract.test.js) passed. |
| `npm test` | All 50 tests passed, zero failures or skips. |
| `npm run lint -- --deny-warnings` | Passed. |
| `npm run build` | Passed. Vite emitted the application, PDF worker, OCR worker and local core. |
| `npm run test:browser` | [Production browser checks](../../checks/extraction.mjs) passed. |

The text PDF test used [B](../../registry/demo/B.pdf) and found six rows. Comparing without confirmation yielded INSUFFICIENT. Confirming P01 yielded EARLIER with two citations. P02 yielded LATEST. Editing its start time to 15:00 cleared alignment, field confirmation and verdict. Reconfirming yielded DIFFERENT. A failed refresh cleared that result. Page 2 of [M](../../registry/demo/M.pdf) yielded LATEST for P01.

The browser test generated both images from the rendered B page and printed its PNG into an image-only PDF. The test supplied the following corrections from the known synthetic fixture before confirmation. Production code never applies these substitutions automatically.

| Input | Proposed semester → reviewed | Proposed code → reviewed | Extracted date and time | Reviewed outcome |
| --- | --- | --- | --- | --- |
| PNG | `ll` → `II` | `PO1` → `P01` | 12 March 2030, 09:00 AM | EARLIER |
| JPEG | `lI` → `II` | `PO1` → `P01` | 12 March 2030, 09:00 AM | EARLIER |
| Scanned PDF | `Il` → `II` | `PO1` → `P01` | 12 March 2030, 09:00 AM | EARLIER |

An 11-page PDF and invalid PNG produced recoverable errors. Cancelling during OCR allowed another selection. Blocking English data left the preview available and manual entry yielded EARLIER. At 360 CSS pixels, the OCR result pages fit the viewport. Request interception observed only expected same-origin GETs without payloads or query strings. The synthetic marker did not appear in monitored URLs or console output. Local storage, session storage, IndexedDB database names and Cache Storage keys were empty after reset.

A temporary copy of the browser check captured the [desktop OCR proposals](05-desktop.png) and the [mobile corrected result](05-mobile.png) using the PNG generated from B. Both images show synthetic data.

## Limits

These are synthetic examples from one English layout. OCR can confuse letters, digits and Roman numerals. Multi-column sections, skewed scans, clipped headers and incomplete or hidden PDF text require visual review. The browser checks did not exhaust every PDF encoding, password protection, timeout, device, privacy condition or A1–A9 release variation. There is no official release in the repository. No population accuracy or screenshot authenticity claim follows from these results.
