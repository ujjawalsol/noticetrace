# NoticeTrace architecture

The [product brief](PROBLEM.md) defines the scope and acceptance criteria. The approved design covers one publisher, series, session and printed English layout per registry, with one row per comparison.

## Decision and trust boundary

Download the small public registry and compare in the browser. That keeps student data out of requests and makes a result reproducible from a reviewed transcription, a registry version and a check time. A result describes agreement with a reviewed row. It cannot establish who created the image or whether the publisher has issued a subsequent notice.

| Component | Responsibility |
| --- | --- |
| React with Tailwind CSS | Show the original image, row selection, context, editable fields, evidence gaps, comparison and cited history. Keep a single in-memory review state. |
| Vite | Build the React client and worker assets. Proxy the same-origin API to Express during development. |
| Browser OCR | Run Tesseract.js in a worker using locally served English data and runtime assets. Process the selected row and visible header separately. Only propose field values. |
| Shared JavaScript ESM | Validate the registry shape, resolve scoped revisions, normalize fields and evaluate ordered rules. Pure functions take explicit inputs. No network, storage, OCR dependency or implicit clock. |
| Express | Load one reviewed JSON release and its public snapshots, check integrity, serve the read-only API and serve the built client in production. |

Use a single npm package with ESM throughout. Browser modules may import the shared domain modules. Node filesystem access stays in the server. A manually reviewed JSON release fits the four-day scope because the whole history is small enough to fetch at once. Large catalogs, automatic discovery and simultaneous registry editing would require a different distribution model.

## Proposed repository layout

| Path | Contents |
| --- | --- |
| `AGENTS.md`, `PLANS.md`, `docs/` | Working agreement, delivery plan, problem, architecture and test plan |
| `package.json`, `index.html`, `vite.config.js` | Package scripts, Vite entry, Tailwind integration and development proxy |
| `src/client/` | React entry, styles, review state, OCR adapter, registry client and result/history views |
| `public/ocr/` | Locally served worker, runtime and language assets |
| `src/domain/` | Schema checks, normalization, revision resolution and comparison in plain JavaScript |
| `src/server/` | Express entry, registry loader, snapshot integrity checks and API routes |
| `registry/demo/` | Reviewed demo registry JSON, local index and immutable source snapshots outside the static web root |
| `tests/` | Synthetic inputs and independent expectations, domain tests, API tests and browser scenarios |

The verification engine and its synthetic domain tests are the first implementation milestone.

## Registry and provenance

The default release contains only synthetic data. Mark every demo screen, index and source page **Demo data**. Never mix real and fixture records. A maintainer may prepare an official release only after tracing documents from a university-controlled public index, reviewing their contents and documenting the revision relationship. No real publication is assumed available.

### Stored schema, version 1

All fields are required unless nullable below. IDs are stable, case-sensitive strings of ASCII letters, digits, underscores or hyphens. Use nonempty strings for labels, Gregorian dates in `YYYY-MM-DD` and RFC 3339 timestamps with an explicit offset. Preserve printed row strings separately from normalized values.

| Object | Fields and constraints |
| --- | --- |
| Registry | `schemaVersion` integer 1, `releaseId` unique per publication, `mode` demo or official, `publisher`, `series`, `session` strings, `indexUrl`, `check`, `notices` array. Scope applies to every notice. |
| Check | `status` ok, failed or pending, `attemptedAt` timestamp, `lastSuccessAt` timestamp or null. A failed attempt preserves the previous success. |
| Notice | `id` unique within the release, `title` or printed identifier as text, `publishedOn` date or null, `documentUrl`, `retrievedAt` timestamp, `snapshot`, `review`, `revision`, `rows` array. |
| Snapshot | `id` immutable file ID, `sha256` 64 lowercase hex digits over the retained PDF bytes. The server resolves the ID through the loaded release. |
| Review | `indexLinked` and `rowsChecked` booleans, `documentState` reviewed, changed or unavailable. These record maintainer checks. A digest alone establishes byte identity. |
| Revision | `kind` base, amends, replaces or unresolved, `parentId` notice ID or null, `basis` object with positive integer `page` and printed `clause` string or null, `scope` all, listed or unknown, `affected` array of row keys. Only a base needs no predecessor or basis. |
| Row key | `programme`, `semester` and `paperCode` strings within the registry scope. Programme and semester jointly identify the cohort. The paper code identifies the subject. |
| Row | Row key plus `dateText`, `startText` as printed, `page` positive integer and `locator` table or row label. Every row inherits its notice ID. |

Demo URLs resolve to the local index or snapshot endpoints. Official URLs must be HTTPS links checked against the publisher's reviewed index and document hosts. Serve retained files separately from live links. A snapshot citation includes release ID, notice ID, digest, page and locator. Keep unknown publication dates null.

### Publication and revision rules

1. A maintainer checks the index, captures the documents and records any changes, failures or gaps. Check every row against its snapshot and record the revision clause and affected keys. Publish a new release even for a failed check or a change awaiting review. The API reports the last recorded check, never the time a student fetched the registry.
2. Load the release as a unit. Reject malformed types, duplicate notice IDs, mixed modes, unsupported schemas and unsafe file mappings. Verify each snapshot against its digest before serving it. Bind registry and retained bytes to the same release. A missing or mismatched snapshot marks that notice unavailable. Preserve unresolved records so unsafe comparisons cannot silently fall back to earlier rows.
3. Start with one base covering all keys. Follow explicit parent links from base to successor. A listed amendment supplies exactly one full row for each affected key. Carry other rows forward with their prior citations. A replacement supplies the full stated scope. A missing replacement row within that scope blocks that key. Never infer cancellation. Retain earlier effective rows and the links that changed them.
4. For a given key require a single supported history. Missing links, cycles, multiple bases, competing successors affecting the same key, duplicate rows within one notice and unresolved notices block affected comparisons. Disjoint amendments can coexist when their affected sets are explicit. Unknown impact blocks the whole series. Never resolve conflicts by array order, filename, timestamps or similar titles.
5. In official mode require a successful check with age between zero and 24 hours inclusive. Block failed, pending, missing or future checks immediately. Use the server's evaluation time. Demo mode skips elapsed-age expiry for fixed fixtures. Exercise official policy with a controlled clock in tests. Manual checks leave a gap between publication and discovery even inside the window.

Treat a failed review, changed file or unavailable snapshot anywhere in the supporting history as a blocker. When the affected keys cannot be established from reviewed evidence, block the series. A broken document cannot establish its own limited scope.

Compare retrieval timestamps as instants against the server evaluation time. A later retrieval blocks comparison. A known publication date after the UTC evaluation day also requires review. This conservative date check can temporarily block a valid notice near midnight because the register lacks a publisher timezone. Unknown publication dates stay null. Exam dates can be in the future.

## Read-only HTTP contract

All routes use the same origin. No request body, student identifier, search query or upload is needed. The client fetches the full registry for browsing and refreshes it on every comparison. Use `Cache-Control: no-store` for the registry and errors. A response always describes one release.

| GET route | Success | Failure |
| --- | --- | --- |
| `/api/v1/registry` | 200 JSON with `registry` as above and `evaluatedAt` as a server UTC timestamp. Include review failures in the data so the client can explain them. | 503 `REGISTRY_UNAVAILABLE` for missing or structurally invalid releases. |
| `/api/v1/releases/{releaseId}/index` | 200 HTML for the labeled local demo index linking its snapshots. Official mode uses the external index URL. | 404 `INDEX_NOT_FOUND` for an unknown release or absent local index. |
| `/api/v1/releases/{releaseId}/snapshots/{snapshotId}` | 200 `application/pdf` with the exact checked bytes, opened at the cited page when supported. Always show the page number and locator in text. | 404 `SNAPSHOT_NOT_FOUND` for unknown IDs, 503 `SNAPSHOT_UNAVAILABLE` for failed integrity or missing bytes in a known record. |

API errors return JSON with an `error` object containing stable `code` and user-safe `message` strings. Reject unsupported methods with 405 `METHOD_NOT_ALLOWED`. Resolve IDs only through the manifest. Never substitute a file from a different release. Unknown API paths return 404 JSON before the client fallback. A healthy response can still describe stale or ambiguous evidence.

## Browser review and confidence

1. Decode a PNG or JPEG in memory. Keep the full preview visible while the student selects a row and identifies any visible header from the same image. The history browser works independently of image selection.
2. Store seven fields named `publisher`, `session`, `programme`, `semester`, `paperCode`, `dateText` and `startText`. Each has a raw `proposal` and editable `value` (nullable strings), `region` (header, row or missing), `confidence` (OCR score 0–100 or null) and `review` (pending, confirmed, missing or uncertain). Record `alignment` separately as pending, confirmed or uncertain. Require row evidence for paper code, date and start time.
3. Highlight weaker OCR readings for inspection when scores are available. Scores guide review order only. No threshold, combined score or manual default grants a match. Require explicit confirmation of every visible field and row alignment, including after manual transcription. Missing evidence stays missing until the student identifies it in the image. Browsing filters never populate the review.
4. Editing a value clears its confirmation and verdict. Changing the selection or image invalidates all review state. Discard late OCR and registry responses from prior selections or comparison attempts. Reset cancels work, releases the preview and clears proposals, fields and results. Keep images and transcriptions out of URLs, telemetry, logs, browser storage and network traffic.

## Deterministic comparison contract

Import `verifyRow` from [src/domain/verify.js](../src/domain/verify.js) and call `verifyRow({ fields, alignment }, { registry, evaluatedAt })` for each selected row. The second argument is the registry response. The publisher identifies the institution and the session identifies the examination period. Both apply to every notice and row. Conflicting scope metadata invalidates the release. See [the synthetic fixtures](../tests/fixtures.js) for complete input shapes.

Read the status from `outcome`. Each reason includes a stable `code`, a `message` and, where applicable, a `field` or `noticeId`. Successful comparison codes are `MATCHES_LATEST_INDEXED`, `MATCHES_SUPERSEDED` and `CONFLICTING_INFORMATION`. Insufficient evidence returns the specific blockers, including `INVALID_REGISTRY` for malformed releases. The result includes `scope` and `indexUrl` when the registry is valid. Citations follow ancestry order and include the amendment clause for intermediate links. Only rows for the requested subject can appear in `priorMatches`.

The engine consumes the loader's review flags and snapshot metadata. The loader must validate the publisher links and retained bytes before distribution. An unreviewed document blocks the release because its claimed scope cannot be trusted. Use `24h` or `(24h)` after the time to preserve a visible 24-hour cue.

Inputs are the reviewed fields and alignment, validated registry and `evaluatedAt`. Preserve raw strings. Trim surrounding whitespace and collapse repeated spaces in labels. Compare English labels case-insensitively. Keep codes case-sensitive, preserving punctuation and leading zeros. Never substitute visually similar characters. Accept valid ISO dates or an explicit day, English month name and four-digit year. Accept times with minutes and explicit AM/PM, or unambiguous 24-hour times including those with a visible 24-hour format label. Record any such label with the time text. Reject ambiguous numeric dates, impossible calendar values and bare times that could change by twelve hours. Normalize to a date and 24-hour minute in the timetable's local clock without timezone conversion.

Evaluate gates in order. First require visible, confirmed and unambiguous fields and alignment. Then check publisher and session, register health, scoped history and supporting sources. Require one effective row for the cohort and paper code in the single series. Stop at the first failed gate and identify the affected fields or source. Compare the complete date and time pair against each version. Never combine fields from different versions. Apply the first applicable rule.

| Outcome | Condition | Display |
| --- | --- | --- |
| `INSUFFICIENT` | Any evidence, source, freshness, normalization, identity or history gate fails. | Insufficient evidence. Show the blocker and recovery action. |
| `LATEST` | The pair equals the effective reviewed row, even if earlier values also agree. | Matches latest reviewed row. Cite the row without assigning an image age. |
| `EARLIER` | The pair differs from the effective row and equals at least one linked prior row. | Matches earlier row. Cite matching prior evidence, intervening changes and the effective row. |
| `DIFFERENT` | Identity is resolved and the pair matches no reviewed version. | Differs from reviewed row. Highlight each differing field without attributing a cause. |

The local result contains `outcome`, `reasons` (array of code and optional field), `releaseId`, `lastSuccessAt`, `reviewedFields`, `effectiveRow` or null, `priorMatches`, `changedFields` relative to the effective row and `citations` arrays. Use empty arrays where a comparison cannot be made. Show scope, check time with timezone or “No successful check”, index link and the user-reviewed basis. Keep source values beside image values when resolved. Show demo labeling throughout. Never certify the screenshot or infer that an unmatched row is forged.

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
