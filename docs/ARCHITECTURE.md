# NoticeTrace architecture

The [product brief](PROBLEM.md) defines the scope and acceptance criteria. The approved design covers one publisher, series, session and printed English layout per registry, with one row per comparison.

**Implementation at P05.** React shows a local preview and editable proposals for one page at a time. The browser calls the independent verification engine with a fresh registry response. Express serves the registry, reviewed PDFs, English OCR data and application assets. Preparation of public source notices remains manual. See [PLANS.md](../PLANS.md) for setup.

## How a comparison works

```mermaid
flowchart TD
  subgraph Preparation["Maintainer · before publication"]
    PDF["Notice index and source PDFs"] --> Extract["Extract page text or transcribe"]
    Extract --> Review["Check rows, revision clauses and page references"]
    Review --> Release["Versioned JSON and PDF snapshots"]
  end
  subgraph Server["Node.js and Express"]
    Release --> Loader["Validate release and check PDF digests"]
    Loader --> API["Read-only API"]
  end
  subgraph Browser["Student browser · React and Tailwind CSS"]
    Image["PNG or JPEG"] --> Preview["Selected page preview"]
    StudentPDF["Student PDF"] --> PDFjs["PDF.js render and text"]
    PDFjs --> Preview
    PDFjs -->|Positioned text| Lines["Group words into rows"]
    Preview -->|Image, missing rows or OCR retry| OCR["Tesseract.js worker"]
    OCR --> Lines
    Preview --> Confirm["Review seven fields and row alignment"]
    Lines -->|Proposals| Confirm
    Confirm -->|Reviewed values| Engine["verifyRow · JavaScript ESM"]
    Engine --> Result["Outcome, differences and source links"]
  end
  API -->|Registry and evaluation time| Engine
  API -->|Cited PDF on request| Viewer["Source viewer"]
  Result -->|Open citation| Viewer
```

The arrows show data flow. The student requests the same public registry for every paper. Only opening a citation selects a particular public document. Vite builds the browser application and its local worker assets.

## Decision and trust boundary

Download the small public registry and compare in the browser. That keeps student data out of requests and makes a result reproducible from a reviewed transcription, a registry version and a check time. A result describes agreement with a reviewed row. It cannot establish who created the image or whether the publisher has issued a subsequent notice.

| Component | Responsibility |
| --- | --- |
| React with Tailwind CSS | Show the original image, row selection, context, editable fields, evidence gaps, comparison and cited history. Keep a single in-memory review state. |
| Vite | Build the React client. Run as development middleware after the Express API routes. |
| Browser OCR | Run Tesseract.js in a worker using locally served English data and runtime assets. Recognize positioned words on a single rendered page. Separate headers from row candidates. Only propose field values. |
| Shared JavaScript ESM | Validate the registry shape, resolve scoped revisions, normalize fields and evaluate ordered rules. Pure functions take explicit inputs. No network, storage, OCR dependency or implicit clock. |
| Node.js and Express | Load one reviewed JSON release and its public snapshots, check integrity, serve the read-only API and serve the built client in production. |

Use a single npm package with ESM throughout. Browser modules may import the shared domain modules. Node filesystem access stays in the server. A manually reviewed JSON release fits the four-day scope because the whole history is small enough to fetch at once. Large catalogs, automatic discovery and simultaneous registry editing would require a different distribution model.

## Repository layout

| Path | Contents |
| --- | --- |
| `AGENTS.md`, `PLANS.md`, `docs/` | Working agreement, delivery plan, problem, architecture and test plan |
| `package.json`, `index.html`, `vite.config.js` | Package scripts, Vite entry and Tailwind integration |
| `src/client/` | React entry, styles, review state, OCR adapter, registry client and result/history views |
| `src/client/extraction/` | Input checks, PDF.js adapter and local OCR workers. Vite bundles workers and core from the installed packages |
| `src/domain/` | Schema checks, normalization, revision resolution and comparison in plain JavaScript |
| `src/server/` | Express entry, registry loader, snapshot integrity checks and API routes |
| `registry/demo/` | Reviewed demo registry JSON, local index and immutable source snapshots outside the static web root |
| `tests/`, `checks/` | Synthetic inputs and independent expectations, domain tests, API tests and browser scenarios |

## From extracted text to reviewed inputs

**Student document → first argument to `verifyRow`.** The browser keeps the file and selected page in memory. PDF text or OCR supplies proposals. The client maps candidates to fields with pending review, preserves the original text and leaves missing values empty. The student checks these values against the image, corrects errors and confirms row alignment. Manual entry of visible text follows the same review path. The client supplies `{ fields, alignment }`. Recognition confidence only helps prioritize review.

**Source PDF → second argument to `verifyRow`.** A maintainer follows the notice index to the source, retains the original bytes and records retrieval time and SHA-256. For a text PDF, extract text with page and position information and group cells using the printed columns. For a scan or unreliable reading order, transcribe from the rendered page. Manual transcription is sufficient for the small demo. Keep the amendment clause's page separate from the timetable row's page.

Check each candidate against the rendered source, including headers, merged cells, paper codes and the scope of changes. Record the row locator and explicit predecessor. An unresolved relationship or unchecked row must remain visible as a blocker in the release. Only the maintainer can publish the registry. Express loads this release and supplies `{ registry, evaluatedAt }`. The engine compares the two structured inputs without parsing files.

For the synthetic example, notice M cites B on page 1 and changes P01 on page 2. Reviewing B's original P01 yields `EARLIER` with both source references. Reviewing B's P02 yields `LATEST` with B as its source. The [unit fixtures](../tests/fixtures.js) use placeholder digests. The [application release](../registry/demo/registry.json) uses the SHA-256 digests of its own PDFs.

### Local processing limits and row selection

- [File checks](../src/client/extraction/files.js) require a nonempty file up to 8 MiB, a supported signature and consistent declared MIME type when specific. Check PNG or JPEG dimensions before decoding and again after decoding. Limit images to 8192 pixels per side and 16 million pixels. Bound page canvases to 3200 pixels per side and four million pixels.
- [PDF.js](../src/client/extraction/pdf.js) accepts unlocked PDFs up to 10 pages. Page selection remains available after a page-specific error. Before rendering, reject reported display annotations except links without an appearance. Ask for a screenshot showing all corrections. Disable annotations in the renderer. Limit streamed text to 6000 items and 60,000 characters. Stop on either limit without starting OCR. The image limit for embedded PDF images is 16 million pixels. Some fonts, encodings, rotations or embedded images can fail or render incompletely. Use a screenshot if the preview differs from the original.
- [The OCR adapter](../src/client/extraction/read.js) uses Tesseract.js for images and for PDF pages with no detected rows. A user may explicitly retry a text page with OCR. The worker reads English data from the fixed same-origin GET route `/ocr/eng.traineddata.gz` with Tesseract caching disabled. An outer worker permits cancellation during initialization. The 45-second page deadline cancels pending work and keeps any available preview for manual entry. Browser decoding and synchronous rendering cannot always be interrupted immediately.
- [Row parsing](../src/domain/extract.js) groups by vertical centre and sorts horizontally. It limits processing to 6000 tokens, skips lines over 500 characters and allows 100 candidate rows. It targets horizontal English tables with a code containing digits, a calendar date and a start time with minutes. A printed time range supplies only the start. Competing candidates stay blank. Repeated recognized headers suppress context proposals. Dotted four-part headers and explicit field labels are supported. Wrapped lines, overlapping text and multiple sections may need manual review.
- The lowest OCR word score overlapping a field below 80 triggers a review hint. Leave competing AM/PM proposals blank. PDF text has no OCR score. Original proposals remain available alongside edits. A change clears confirmation for that field, alignment and the previous verdict. Selecting a new row, file or page discards the old review. Registry requests have a 12-second timeout. No file, local text or selection enters these requests.

## Security requirements and limitations

| Boundary | Required behavior |
| --- | --- |
| Student file → browser | Check format, decoded dimensions and file size against configured limits before OCR. Reject corrupt or oversized inputs. Bound worker runtime, support cancellation and discard stale completions. Keep the image and text out of requests, storage, analytics and logs. |
| Publisher → maintainer | Treat PDF text and links as untrusted. Check the publisher index, permitted HTTPS hosts and final document location. Ignore embedded actions. Verify table alignment and scope manually. Review flags record the maintainer's judgment. |
| Release → server | Only deploy reviewed public material. Load JSON and snapshots together, serve the verified bytes and resolve IDs from the active release manifest. Reject path components and arbitrary remote URLs. Keep filesystem details and stack traces out of errors. |
| Server → browser | Use same-origin HTTPS in production, serve the OCR runtime locally and display extracted strings as text. Validate links before navigation. A failed refresh clears any earlier verdict. A public PDF request can reveal the selected notice to the host. |

The engine depends on honest confirmations, a trusted registry publisher and the supplied server clock. It cannot detect an unnoticed OCR correction error, certify a screenshot, or discover unindexed notices. A digest checks bytes against the manifest. It cannot establish who issued the notice.

## Registry and provenance

The default release contains only synthetic data. Mark every demo screen, index and source page **Demo data**. Never mix real and fixture records. A maintainer may prepare an official release only after tracing documents from a university-controlled public index, reviewing their contents and documenting the revision relationship. No real publication is assumed available.

The server defaults to `REGISTRY_MODE=demo`. Official mode requires a separate `registry/official/registry.json`, its own PDFs named `{snapshotId}.pdf`, `REGISTRY_MODE=official` and a comma-separated `PUBLISHER_HOSTS` list of exact HTTPS hosts for the index and documents. The repository ships no official release. A missing or invalid configuration returns 503 from the registry API. The server never switches to demo data on failure.

The maintainer records link checks and reviews each printed row and revision clause before deployment. The loader checks the configured hosts, validates the release and hashes the local bytes at startup. It uses PDF.js to open every referenced row and revision page in each checked snapshot. Unreadable documents or missing pages make that snapshot unavailable and block comparison across the release. The loader performs no live crawling. Deploy the JSON and PDFs together with a new release ID and restart the server. Requests for an inactive release return 404.

### Stored schema, version 1

All fields are required unless nullable below. IDs are stable, case-sensitive strings of ASCII letters, digits, underscores or hyphens. Use nonempty strings for labels, Gregorian dates in `YYYY-MM-DD` and RFC 3339 timestamps with an explicit offset. Preserve printed row strings separately from normalized values.

| Object | Fields and constraints |
| --- | --- |
| Registry | `schemaVersion` integer 1, `releaseId` unique per publication, `mode` demo or official, `publisher`, `series`, `session` strings, `indexUrl`, `check`, `notices` array. Scope applies to every notice. |
| Check | `status` ok, failed or pending, `attemptedAt` timestamp, `lastSuccessAt` timestamp or null. A failed attempt preserves the previous success. |
| Notice | `id` unique within the release, `title` or printed identifier as text, `publishedOn` date or null, `documentUrl`, `retrievedAt` timestamp, `snapshot`, `review`, `revision`, `rows` array. |
| Snapshot | `id` immutable file ID unique within the release, `sha256` 64 lowercase hex digits over the retained PDF bytes. The server resolves the ID through the loaded release. |
| Review | `indexLinked` and `rowsChecked` booleans, `documentState` reviewed, changed or unavailable. These record maintainer checks. A digest alone establishes byte identity. |
| Revision | `kind` base, amends, replaces or unresolved, `parentId` notice ID or null, `basis` object with positive integer `page` and printed `clause` string or null, `scope` all, listed or unknown, `affected` array of row keys. Only a base needs no predecessor or basis. |
| Row key | `programme`, `semester` and `paperCode` strings within the registry scope. Programme and semester jointly identify the cohort. The paper code identifies the subject. |
| Row | Row key plus `dateText`, `startText` as printed, `page` positive integer and `locator` table or row label. Every row inherits its notice ID. An optional `subject` string provides the display name. Matching uses the paper code. |

Demo URLs resolve to the local index or snapshot endpoints. Official URLs must be HTTPS links checked against the publisher's reviewed index and document hosts. Serve retained files separately from live links. A snapshot citation includes release ID, notice ID, digest, page and locator. Keep unknown publication dates null.

`schemaVersion` describes the JSON format. `releaseId` pins the contents reviewed together. Inside a release, `revision.parentId` points to another notice's `id`. A base has null parent and basis, scope `all` and an empty affected list. A `listed` change names unique affected keys. Each key contains the programme, semester and paper code. Treat a pending or ambiguous revision as `unresolved` and mark uncertain coverage `unknown`.

### Publication and revision rules

1. A maintainer checks the index, captures the documents and records any changes, failures or gaps. Check every row against its snapshot and record the revision clause and affected keys. Publish a new release even for a failed check or a change awaiting review. The API reports the last recorded check, never the time a student fetched the registry.
2. Load the release as a unit. Reject malformed types, duplicate notice IDs, mixed modes, unsupported schemas and unsafe file mappings. Verify each snapshot against its digest before serving it. Bind registry and retained bytes to the same release. A missing or mismatched snapshot marks that notice unavailable. Preserve unresolved records so unsafe comparisons cannot silently fall back to earlier rows.
3. Start with one base covering all keys. Follow explicit parent links from base to successor. A listed amendment supplies exactly one full row for each affected key. Carry other rows forward with their prior citations. A replacement supplies the full stated scope. A missing replacement row within that scope blocks that key. Never infer cancellation. Retain earlier effective rows and the links that changed them.
4. For a given key require a single supported history. Missing links, cycles, multiple bases, competing successors affecting the same key, duplicate rows within one notice and unresolved notices block affected comparisons. Disjoint amendments can coexist when their affected sets are explicit. Unknown impact blocks the whole series. Never resolve conflicts by array order, filename, timestamps or similar titles.
5. In official mode require a successful check with age between zero and 24 hours inclusive. Block failed, pending, missing or future checks immediately. Use the server's evaluation time. Demo mode skips elapsed-age expiry for fixed fixtures. Exercise official policy with a controlled clock in tests. Manual checks leave a gap between publication and discovery even inside the window.

The engine checks every notice's source metadata before resolving a row. A failed review, changed file or unavailable snapshot blocks the whole release because the document's claimed scope is unreliable. With valid sources, a conflict confined to one explicitly identified paper can leave other papers comparable.

Compare retrieval timestamps as instants against the server evaluation time. A later retrieval blocks comparison. A known publication date after the UTC evaluation day also requires review. This conservative date check can temporarily block a valid notice near midnight because the register lacks a publisher timezone. Unknown publication dates stay null. Exam dates can be in the future.

## Cloudflare deployment adapter

On `deploy/cloudflare-workers`, [Wrangler](../cloudflare/wrangler.jsonc) serves static matches directly and forwards unmatched requests to the [Worker](../cloudflare/worker.js). The [build](../cloudflare/build.mjs) uses the Node release loader to validate and package the fixed demo snapshots and registry as private Worker modules. The server clock is evaluated for each registry request. The public index and snapshot paths stay the same. No user files are passed to the Worker.

The asset root contains Vite output, OCR language data, public discovery files and Cloudflare header rules. The build emits canonical metadata for the verified workers.dev origin through the shared site metadata function. Static compression is handled by Cloudflare. No filesystem, Express listener, runtime PDF parsing or publisher access is required on the edge. The [standalone Node release](../README.md#build-and-verify-a-runnable-release) remains independently runnable.

## Production website

[The production site](../src/server/site.js) serves the HTML entry, static assets and `/robots.txt`. A configured HTTPS `PUBLIC_ORIGIN` adds canonical and social URLs to the HTML and enables a single-entry `/sitemap.xml`. Only the root is a public page for indexing. Tabs, selections, transcriptions and outcomes stay out of URLs and metadata. The footer, guide and frequently asked questions are included in the HTML response.

Only fingerprinted files under `dist/assets` use long-lived immutable caching. Vite creates Brotli sidecars for scripts and styles. Express negotiates them with `Accept-Encoding` and sends `Vary`. The trained language data remains a separate gzip file. The existing read-only routes and review rules are unchanged.

## Read-only HTTP contract

Production startup checks the build entry, asset directory and local language file before listening. Express serves the application from the origin root. The [deployment guide](../README.md) describes TLS termination and process configuration. Production responses restrict scripts and connections to the same origin, permit WebAssembly for OCR and disallow framing. The frontend uses inline styles for preview positioning.

`GET /healthz` and `HEAD /healthz` report readiness without caching. A loaded registry passing the current check and source gates returns 200 with `{"status":"ok"}` for GET. Missing releases, unhealthy evidence or expired official checks return 503 with `{"status":"unavailable"}`. HEAD omits the body. This probe neither evaluates individual revision histories nor contacts a publisher. Existing API routes keep their distinct error contract.

All routes use the same origin. No request body, student identifier, search query or upload is needed. The client fetches the full registry for browsing and refreshes it on every comparison. Use `Cache-Control: no-store` for the registry and errors. A response always describes one release.

| GET route | Success | Failure |
| --- | --- | --- |
| `/api/v1/registry` | 200 JSON with `registry` as above and `evaluatedAt` as a server UTC timestamp. Include review failures in the data so the client can explain them. | 503 `REGISTRY_UNAVAILABLE` for missing or structurally invalid releases. |
| `/api/v1/releases/{releaseId}/index` | 200 HTML for the labeled local demo index linking its snapshots. Official mode uses the external index URL. | 404 `INDEX_NOT_FOUND` for an unknown release or absent local index. |
| `/api/v1/releases/{releaseId}/snapshots/{snapshotId}` | 200 `application/pdf` with the exact checked bytes, opened at the cited page when supported. Always show the page number and locator in text. | 404 `SNAPSHOT_NOT_FOUND` for unknown IDs, 503 `SNAPSHOT_UNAVAILABLE` for failed integrity or missing bytes in a known record. |

API errors return JSON with an `error` object containing stable `code` and user-safe `message` strings. Reject unsupported methods with 405 `METHOD_NOT_ALLOWED`. Resolve IDs only through the manifest. Never substitute a file from a different release. Unknown API paths return 404 JSON before the client fallback. A healthy response can still describe stale or ambiguous evidence.

For example, a known snapshot whose digest check failed returns HTTP 503 with `Content-Type: application/json`.

```json
{
  "error": {
    "code": "SNAPSHOT_UNAVAILABLE",
    "message": "The reviewed document is unavailable. Check the notice index."
  }
}
```

The registry response for that notice reports `review.documentState` as `unavailable`. The client can then explain `SOURCE_UNREVIEWED` even before a student opens a citation. Both client and server use `validRelease` for the data contract. The server also checks the PDF bytes and publisher hosts.

A comparison shares its fresh public response with the application. Entering Timetable or Notice registry reloads the release before displaying records. An open official timetable requests reevaluation when the server-reported check age crosses 24 hours. History includes intervening documentary links even when they supply no row for this paper.

Activating a result's retained snapshot link fetches only that public PDF with a 15-second request deadline. Check the response type and SHA-256 against the pinned citation before opening the bytes with a page fragment. Failure removes the verdict and leaves the review available for retry. This requires a secure browser context and permission to open the document tab. Direct external publisher links remain independent.

## Browser review and confidence

1. Decode a PNG, JPEG or selected PDF page in memory. Show the preview while the student selects a row and checks its visible header on the same page. The history browser works independently of image selection.
2. Store seven fields named `publisher`, `session`, `programme`, `semester`, `paperCode`, `dateText` and `startText`. Each has a raw `proposal` and editable `value` (nullable strings), `region` (header, row or missing), `confidence` (OCR score 0–100 or null) and `review` (pending, confirmed, missing or uncertain). Record `alignment` separately as pending, confirmed or uncertain. Require row evidence for paper code, date and start time.
3. Highlight weaker OCR readings for inspection when scores are available. Scores guide review order only. No threshold, combined score or manual default grants a match. Require explicit confirmation of every visible field and row alignment, including after manual transcription. Missing evidence stays missing until the student identifies it in the image. Browsing filters never populate the review.
4. Editing a value clears its confirmation and verdict. Changing the selection or image invalidates all review state. Discard late OCR and registry responses from prior selections or comparison attempts. Reset cancels work, releases the preview and clears proposals, fields and results. Keep images and transcriptions out of URLs, telemetry, logs, browser storage and network traffic.

## Deterministic comparison contract

Import `verifyRow` from [src/domain/verify.js](../src/domain/verify.js) and call `verifyRow({ fields, alignment }, { registry, evaluatedAt })` for each selected row. The second argument is the registry response. The publisher identifies the institution and the session identifies the examination period. Both apply to every notice and row. Conflicting scope metadata invalidates the release. See [the synthetic fixtures](../tests/fixtures.js) for complete input shapes.

Read the status from `outcome`. Each entry in the `reasons` array includes a stable `code`, a `message` and, where applicable, a `field` or `noticeId`. The three completed comparisons use `MATCHES_LATEST_INDEXED`, `MATCHES_SUPERSEDED` and `CONFLICTING_INFORMATION`, respectively, for latest, earlier and different rows. Insufficient evidence returns the specific blockers, including `INVALID_REGISTRY` for malformed releases. The result includes `scope` and `indexUrl` when the registry is valid. Citations follow ancestry order and include the amendment clause for intermediate links. Only rows for the requested subject can appear in `priorMatches`.

The engine consumes the loader's review flags and snapshot metadata. The loader must validate the publisher links and retained bytes before distribution. An unreviewed document blocks the release because its claimed scope cannot be trusted. Use `24h` or `(24h)` after the time to preserve a visible 24-hour cue.

Inputs are the reviewed fields and alignment, validated registry and `evaluatedAt`. Preserve raw strings. Trim surrounding whitespace and collapse repeated spaces in labels. Compare English labels case-insensitively. Trim only outer whitespace from paper codes. Preserve case, internal spacing, punctuation and leading zeros. Never substitute visually similar characters. Accept valid ISO dates or an explicit day, English month name and four-digit year. Accept times with minutes and explicit AM/PM, or unambiguous 24-hour times including those with a visible 24-hour format label. Record any such label with the time text. Reject ambiguous numeric dates, impossible calendar values and bare times that could change by twelve hours. Normalize to a date and 24-hour minute in the timetable's local clock without timezone conversion.

The engine reports review issues first, then an invalid registry, publisher or session mismatch, check failure, source problem or revision ambiguity in that order. Require one effective row for the programme, semester and paper code in the single series. Compare the complete date and time pair against each version. Never combine fields from different versions. Apply the first applicable rule.

| Outcome | Condition | Display |
| --- | --- | --- |
| `INSUFFICIENT` | Any evidence, source, freshness, normalization, identity or history gate fails. | Insufficient evidence. Show the blocker and recovery action. |
| `LATEST` | The pair equals the effective reviewed row, even if earlier values also agree. | Matches latest reviewed row. Cite the row without assigning an image age. |
| `EARLIER` | The pair differs from the effective row and equals at least one linked prior row. | Matches earlier row. Cite matching prior evidence, intervening changes and the effective row. |
| `DIFFERENT` | Identity is resolved and the pair matches no reviewed version. | Differs from reviewed row. Highlight each differing field without attributing a cause. |

The result includes `releaseId`, `lastSuccessAt`, the seven raw values in `reviewedFields`, and `effectiveRow` with its `noticeId`. The arrays `priorMatches`, `changedFields` and `citations` hold matching earlier rows, differing field names relative to the effective row and source references. For `INSUFFICIENT`, these arrays are empty and `effectiveRow` is null. An invalid registry also yields null scope, index URL, release ID and check time.

`revisionChanges` records changes between successive reviewed rows for the selected paper in ancestry order. Each entry has `fromNoticeId` and `toNoticeId` linking to citations, `field` (`dateText` or `startText`) and the printed `before` and `after` values. Compare normalized values so equivalent formats produce no changes. Include reversions. Keep intervening notices for other papers in citations only. An `INSUFFICIENT` result always returns an empty change history.

For example, reviewing the revised P01 row yields `LATEST` with empty `changedFields`. Its `revisionChanges` still shows the move from 12 to 14 March and the start time change from 09:00 AM to 11:00 AM. Direct comparison and release loading share revision validation. A base with a revision clause or an all-paper change with a nonempty list of affected keys blocks comparison.

Show scope, check time with timezone or “No successful check”, index link when available and the user-reviewed basis. Keep source values beside image values when resolved. Show demo labeling throughout. Never certify the screenshot or infer that an unmatched row is forged.

## Failure and recovery

| State or reason | Behavior |
| --- | --- |
| Unsupported or corrupt image | Clear any previous verdict, explain accepted formats and offer reselection. |
| OCR unavailable or empty | Preserve preview, offer manual review of visible evidence or a clearer image. |
| `MISSING_FIELD`, `UNCONFIRMED`, `ALIGNMENT_UNCERTAIN`, `AMBIGUOUS_VALUE` | Identify the field or row and request review or a wider crop. |
| `OUT_OF_SCOPE`, `UNKNOWN_ROW`, `AMBIGUOUS_ROW` | Show the supported context and allow independent index browsing. |
| `HISTORY_GAP`, `SOURCE_UNREVIEWED`, `CHECK_FAILED`, `STALE_CHECK` | Explain the source limitation, link available evidence and require a corrected release or fresh successful check. |
| Network failure, invalid response or unavailable citation | Clear the affected verdict, show an availability error and allow retry. Never reuse an earlier successful comparison after a failed refresh. |

An incomplete review may remain in progress. An explicit attempt with missing or uncertain evidence yields `INSUFFICIENT`. Transport failures prevent evaluation altogether. The UI must distinguish these cases from a disagreement with the source.
