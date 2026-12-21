# P08 · Debugging misplaced OCR confidence warnings

The user confirmed **GPT-6.3 Astra** with **Medium** reasoning effort. Work started on clean `main` at `13bed6b`, matching the GitHub origin.

## User prompt

> Complete the Debug lifecycle milestone using genuine defects discovered during testing or manual verification.
>
> Review existing failures and investigate the actual root causes.
>
> For each selected issue:
>
> 1. Reproduce the issue.
> 2. Capture the original failing behavior.
> 3. Add or confirm a regression test.
> 4. Explain the root cause.
> 5. Implement the smallest correct fix.
> 6. Re-run the regression test.
> 7. Execute the complete test suite.
> 8. Confirm that existing behavior remains correct.
>
> Do not manufacture a defect solely to create competition evidence.
>
> If no reproducible defect exists, perform targeted diagnostics and document the actual findings without inventing a failing test.
>
> Create docs/evidence/08-debug.md containing the real before-and-after evidence.
>
> Review the changes, commit and push according to AGENTS.md.

## Finding and reproduction

[P07](07-test.md) had 61 passing Node tests and a passing browser run. It recorded OCR confusion between letters, digits and Roman numerals. I checked whether the parser attached each review warning to the right printed word, as required by the [extraction rules](../ARCHITECTURE.md#local-processing-limits-and-row-selection).

Direct calls to `extractPage` and `proposedFields` exposed one defect in two places. The probes used controlled synthetic word positions and confidence scores. The values 96 and 35 were supplied to isolate attribution. They are not Tesseract measurements.

| Selected field | Earlier text scored 96 | Selected token scored 35 | Before | After |
| --- | --- | --- | --- | --- |
| Semester | Demo Institute · March 2030 · Demo Arts · Semester | I | 96 | 35 |
| Semester | Demo Institute March 2030 Demo Arts Semester | 3 | 96 | 35 |
| Subject code | 14 March 2030 | 203 | 96 | 35 |
| Control semester | Demo Institute · March 2030 · Demo Arts · Semester | II | 35 | 35 |

The [review screen](../../src/client/Review.jsx) warns below 80. The incorrect score suppressed a warning even though the selected word had a low score. The verifier still required confirmation. No false verdict was demonstrated.

## Root cause and fix

The [parser](../../src/domain/extract.js) searched the entire line for the first occurrence of a field's text. It found the I in Institute and the digits 203 in 2030. The score calculation then used words overlapping that earlier position.

Header parsing now follows the printed field order and locates the final semester and labeled values at the end of their lines. Row parsing retains match positions and masks dates and times with equal-length spaces while locating codes. Confidence uses those positions. The minimum overlapping word score, warning threshold, raw proposals and verification rules are unchanged.

## Regression evidence

I added [two tests](../../tests/extract.test.js) before changing the parser. To reproduce the original failures, run the new tests with the parser from `13bed6b` in a separate copy of the project. The focused command was identical before and after.

```sh
node --test --test-isolation=none --test-name-pattern="OCR score location" tests/extract.test.js
```

| Test | Original parser, exit 1 | Fixed parser, exit 0 |
| --- | --- | --- |
| OCR score location follows the semester, even when it repeats earlier header text | Failed with `96 !== 35` | Passed |
| OCR score location separates a numeric paper code from the year before it | Failed with `96 !== 35` | Passed |

The passing tests also cover a repeated Roman numeral in the programme, reversed high and low scores for the date and code, and pending confirmation. A separate Node comparison loaded the previous parser with `git show 13bed6b:src/domain/extract.js` and compared the seven [demo rows](../../registry/demo/registry.json) with and without synthetic word scores. The sandbox initially blocked the Git subprocess. The authorized retry printed `14 unchanged demo proposal sets`.

## Full validation

| Command | Observed result |
| --- | --- |
| `npm run lint -- --deny-warnings` | Passed. |
| `npm run build` | Vite production build passed. |
| `npm test` | 63 passed, 0 failed, 0 skipped, 0 cancelled. |
| `npm run test:coverage` | 63 passed. Domain and server totals were 94.29% lines, 95.43% branches and 98.57% functions. Browser code is outside these percentages. |
| `npm run test:browser` | Production Chromium checks passed, including all four verdicts, full and cropped images, PDF extraction, manual recovery, delayed responses, cancellation and privacy checks. |

The real browser OCR runs still needed corrections such as `PO1` to `P01` and `ll` to `II`. This fix addresses score attribution. It cannot improve recognition accuracy, certify human corrections or establish coverage of real university documents.
