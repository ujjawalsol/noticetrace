# NoticeTrace · Four-day MVP brief

## Problem and intended outcome

A student receives a timetable screenshot in a class chat the night before an exam. The date and start time are legible, but the header and circular number have been cropped away. A later notice may have changed just one paper. Acting on the outdated time could mean missing the exam. The student needs to know whether the row still applies to their paper and where to check it.

A clear image can contain obsolete information. A genuine screenshot can be incomplete. An altered image can contain a row that agrees with the source. NoticeTrace should compare one visible exam row with traceable timetable evidence and explain the limits of that comparison. A green check for the entire screenshot would invite a stronger conclusion than the evidence supports.

This brief uses the challenge premise. The workflows and risks below are design assumptions to test. No student interviews, incidence estimates, university records or measured OCR accuracy are claimed.

## Users and use cases

| User | Decision | What they need |
| --- | --- | --- |
| Student with a forwarded image | Which date and time should I plan around? | Compare one row, inspect differences, open the source page. |
| Class representative handling two conflicting forwards | Which change should I communicate? | See the previous and newer values, the notice that links them and its scope. |
| Demo maintainer | Is this source set adequate for a comparison? | Check publication and retrieval details, row transcription, revision links and gaps before enabling a result. |

A student can use the history view even when the image is unreadable. If the crop shows only a time or leaves the cohort ambiguous, the immediate next step is to get a wider crop or consult the notice. Guessing a cohort to unlock a match would defeat the purpose.

## Competing approaches

| Approach | Where it helps | Remaining problem |
| --- | --- | --- |
| Open the university notice board and read the PDFs | Direct access to the publisher and potentially newer notices | Student must find the right session, read amendments and reconcile the rows manually. Keep this route available from every result. |
| Ask the class representative or compare chat forwards | Quick access to context or an uncropped copy | Several forwards can originate from the same obsolete image. Agreement adds no independent source. |
| Reverse image search or exact file matching | Can identify a previously indexed image or identical file | Cropping and recompression change file identity. Finding the original still leaves revision status unresolved. |
| OCR plus keyword search | Can locate a candidate paper quickly | A repeated course title, misread digit or wrong table column can produce a plausible result. Use OCR for transcription assistance only. |

NoticeTrace would let a student review the text alongside the image, see which amendment applies to their paper and open the cited page. If an amendment moves one paper, a class representative can show why the other papers still follow the original timetable. These are proposed advantages to test against the alternatives above.

## Four-day scope

Build a single mobile-friendly flow for one notice series, one exam session, English printed timetables and one selected row per comparison. Support PNG and JPEG screenshots, a selected page from a supported PDF and a small, manually curated source register. Exclude automatic crawling, notifications, accounts, handwriting, multilingual parsing, venue verification and whole-document authentication. These would require more coverage, data handling or evaluation than the four-day build allows.

The core demo must run on clearly labeled synthetic fixtures, including the source documents themselves, with no real university names, seals or implied endorsement. Real-source mode is optional and requires a publicly accessible university-controlled notice index with linked documents and an explicit revision relationship. If that evidence is unavailable, ship the fixture demo. The deadline does not depend on obtaining official records.

## Limits of official records

The project has no reviewed university timetable or amendment set yet. A public index may omit older notices, a link may point to a replaced file, or a correction may leave its scope unclear. Without the relevant predecessor and a documented link, the student cannot tell which version applies. Return “Insufficient evidence” and direct them to the publisher or examination office. A missing match gives no basis for calling a screenshot forged.

Even a complete comparison covers only the records reviewed at the displayed check time. A newer notice may have appeared since then. A source that appears to have been retrieved or published in the future also needs review before it can support a match.

## Requirements and decision rules

1. **Source register.** For each notice record the publisher, series and session, title or printed identifier, publication date if stated, notice-index URL, linked document URL, retrieval time with timezone and row locator (page and table or row). Retain the reviewed source snapshot and its file digest so a result identifies the version the maintainer read. A digest identifies bytes only. The maintainer must trace each real document from the publisher's index and check each transcribed row against its snapshot. Unknown publication dates stay unknown. User uploads cannot enter the register.
2. **Revision history.** Record an explicit “amends” or “replaces” link, its documentary basis and the affected papers or scope. An amendment changes only the listed rows. Preserve prior values and carry unaffected rows forward with their original citation. A later upload time, filename or publication date alone cannot establish precedence. Competing amendments, missing predecessors or unclear scope block a definitive result for affected rows.
3. **Image review.** Show the selected row and any header evidence beside the OCR proposal. Require the institution, examination session, programme and semester to be visible in the same image or PDF page. Confirm that the paper code, exam date and start time belong to the same row. Allow the student to correct OCR against the image and confirm all seven fields. Mark the resulting comparison as based on a user-reviewed transcription. A typed guess or a cohort selected for browsing cannot supply missing image evidence. If OCR fails, allow transcription of visible fields or a new upload. Never auto-confirm a confident OCR reading.
4. **Comparison.** Find one row for the institution, session, programme, semester and paper code before comparing date and start time as a pair within each revision. Normalize only unambiguous formats and retain the original values for display. An ambiguous numeric date, missing AM/PM where it matters, repeated identity or questionable row alignment requires clarification from visible evidence. Never use a fuzzy title match, nearby row, or newest filename to settle a tie.
5. **Evidence and freshness.** Every result names the fields compared, identifies its scope and shows the register's last successful index check with timezone. Display source values beside image values, include source and page references for claims, and link to the publisher index for a fresh check. Fixture mode uses local fixture links and a persistent “Demo data” label. Call the newest supported state “latest reviewed.” New notices after the recorded check may exist. For real-source mode, block definitive results if the last successful check is over 24 hours old, a source check fails, or a reviewed document changes pending re-review. The 24-hour window is an MVP operating choice. It cannot guarantee currency.
6. **Privacy.** Keep image and OCR processing in the browser, avoid logging images or transcribed rows, and clear the working image and transcription on reset. A screenshot may include chat names or phone numbers outside the timetable.

Apply the first applicable outcome below. Scope, provenance, freshness, missing evidence and ambiguity checks take precedence over value equality.

| Result shown | Condition | Student-facing evidence or next step |
| --- | --- | --- |
| Insufficient evidence | Any required check fails, including no unique source row | Name the blocking field or source issue. Request a wider image, a clearer row or an index check as appropriate. |
| Matches latest reviewed row | All required fields agree with the effective reviewed row | Show the compared row and citation. If it also matches an older version, the image's revision of origin remains unknown. |
| Matches earlier row | Values agree with a linked prior row and differ from the effective reviewed row | Highlight the changed field and cite both versions, including the amendment. |
| Differs from reviewed row | Identity is unique but the values agree with neither the effective nor a known prior row | Show each discrepancy. The cause could be transcription, missing history or an image error. |

## Feasibility and delivery

| Day | Deliverable | Exit check |
| --- | --- | --- |
| 1 | Define the register, create a fictional base timetable, a one-paper amendment and ambiguous examples. Hand-label expected results before building the matcher. | Trace one changed and one unchanged paper from the effective row back to a source page. |
| 2 | Build a local image preview, OCR proposal and field review for one row. | A student can correct a single digit, mark a field unreadable and reset. |
| 3 | Connect the reviewed fields to the comparison, scoped revision history and source view. | Each of the four outcomes is reachable from an image. |
| 4 | Run the acceptance matrix on a phone-sized viewport, fix unsafe results and rehearse the demo. | Record actual outcomes against the expected results and disclose any unmet criterion. |

Table layout and source curation are the main feasibility risks. A single supported layout and manual row selection keep adjacent-column errors inspectable. Even perfect matching cannot catch an unnoticed transcription mistake, a mistaken user confirmation or a notice the maintainer missed. Results support a decision to consult the cited source. They cannot certify image authenticity, unexamined rows, future schedules or coverage of other institutions.

## Measurable acceptance criteria

Use labeled synthetic records and screenshots. Create a separate case for each variation named below. These are release targets, not test results.

| ID | Input or action | Required observation |
| --- | --- | --- |
| A1 | Compare a complete current row, then the same row cropped with all required context still visible. | Both yield “Matches latest reviewed row” only after review. Each shows the same source locator and compared fields. |
| A2 | Compare an older changed row, then a row unaffected by the one-paper amendment. | First yields “Matches earlier row” with old and new values and both citations. Second matches latest reviewed, cites the original row and makes no claim about image age. |
| A3 | Submit a code-and-time-only crop. In separate cases omit the institution, session, programme or semester. Try a repeated paper code across cohorts, then duplicate a full identity within a notice. | Each incomplete or duplicate identity yields “Insufficient evidence” with the blocker named. Complete distinct cohorts resolve independently. Browsing filters cannot fill an evidence gap. |
| A4 | Supply an OCR proposal with a wrong date digit, a paper-code character substitution and a time borrowed from an adjacent row in separate runs. | No run yields a match before review. Correcting each field against the visible image compares the corrected values. Marking alignment uncertain blocks a match. |
| A5 | Use an ambiguous date, an ambiguous 12-hour time, an unreadable row and an unknown paper code. | Each yields “Insufficient evidence” unless the image and source resolve the blocker. A clear same-identity row with a novel time yields “Differs from reviewed row” and displays the time difference. |
| A6 | Supply a missing predecessor, two competing amendments and a newer-dated notice without a documented relationship. | Each affected comparison yields “Insufficient evidence.” No case silently supersedes the base row. |
| A7 | With a controlled clock, simulate an untraceable source, failed check, changed document bytes, a 25-hour-old check and a notice retrieved or published five days after evaluation. Test each condition separately. | Each blocks definitive results and names the source issue. A healthy register displays its successful check time and opens the cited snapshot at an identifiable page. |
| A8 | Inspect each fixture result and its linked history and source. | Every view says “Demo data.” Every result with a comparison shows the reviewed transcription, source values and row locator. Zero views call an entire screenshot verified. |
| A9 | Process and reset one image while inspecting network requests, application storage and logs. Repeat the main flow at 360 CSS pixels wide. | Zero image or OCR payloads transmitted or persisted. Reset removes the preview and fields. Review, result and source controls are reachable without horizontal page scrolling. |

Release gate: all expected outcomes in A1–A9 pass, with **zero false “Matches latest reviewed row” results** on the labeled suite. Count a false match whenever that verdict appears for any case labeled earlier, different or insufficient. Passing this bounded suite provides no population-level error estimate.
