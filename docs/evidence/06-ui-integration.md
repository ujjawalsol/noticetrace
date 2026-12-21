# P06 · UI integration

The user confirmed **GPT-6.3 Astra** with **Medium** reasoning effort. Work started on clean `main` at `f50842d`, matching GitHub.

## User prompt

> Build and polish the complete NoticeTrace user experience using the existing React and Tailwind application.
>
> Create a distinctive, premium, professional interface rather than a generic dashboard template.
>
> Required experiences:
>
> - Focused landing page explaining the problem.
> - Drag-and-drop timetable upload.
> - Document preview and processing progress.
> - Review and correction of extracted timetable information.
> - Clear verification result.
> - Side-by-side uploaded and official timetable comparison.
> - Highlighted date and timing changes.
> - Official source document links.
> - Revision history.
> - Clearly explained uncertainty and insufficient-evidence results.
> - Convenient demo samples labeled appropriately.
>
> Use responsive layouts, accessible typography, keyboard navigation, meaningful loading states and consistent visual styling.
>
> Integrate all frontend features with the actual backend. Do not present mocked functionality as working production functionality.
>
> Test the primary workflow on desktop and mobile viewport sizes.
>
> Create docs/evidence/06-ui-integration.md.
>
> Validate, commit and push according to AGENTS.md.

## Decisions

- The [landing page](../../src/client/Landing.jsx) reuses the campus illustration. Students can drop a file, use the keyboard-accessible picker or open a fictional sample. Sample buttons fetch the registry's retained PDFs from Express and open the first timetable row's page. They use the normal extractor and confirmation gates.
- The [review](../../src/client/Review.jsx) counts confirmations and focuses the result after comparison. Date and time differences have text labels and color. The timeline shows the printed changes and links to retained pages. Publisher links appear for official releases. Missing evidence yields guidance without a comparison.
- During desktop inspection, the sticky preview overlapped the result. I disabled sticky positioning while the result is visible and added an obstruction check to the [browser suite](../../checks/extraction.mjs). No dependencies or backend contracts changed.

## Validation and evidence

| Command | Observed result |
| --- | --- |
| `npm run lint -- --deny-warnings` | Passed. |
| `npm run build` | Vite production build passed. |
| `npm test` | 50 passed, zero failures or skips. |
| `npm run test:browser` | Production Chromium checks passed with Express on a temporary loopback port. |

The 1280 × 900 desktop run dispatched drag events with the synthetic base PDF. An unconfirmed submission showed insufficient evidence. Edit review moved focus to the institution field. Confirming P01 highlighted both changes and cited B and M. The unchanged P02 matched. A time edit highlighted only the time after reconfirmation. A failed registry request cleared the result.

At 360 × 800 the test activated both sample buttons with Enter. Original P01 yielded EARLIER and revised P01 yielded LATEST. The revised citation targeted page 2 and returned a PDF. Mobile width, OCR corrections, cancellation, manual fallback, storage and request checks passed.

A separate temporary Playwright script captured the production landing page and the confirmed original demo result at 1360 and 360 CSS pixels wide. The result captures show the comparison panel only.

| View | Desktop | Mobile |
| --- | --- | --- |
| Landing | [Desktop landing page](06-landing-desktop.png) | [Mobile landing page](06-landing-mobile.png) |
| Comparison | [Desktop result](06-result-desktop.png) | [Mobile result](06-result-mobile.png) |

## Limitations

The repository contains only synthetic notices. No live university release or real publisher links were exercised. OCR still misread the semester and P01 on the rasterized fixtures. The test corrected these before confirming. Chromium viewport checks cover selected keyboard interactions and workflows. Physical devices, other browsers, screen readers and the full release matrix remain unverified.
