# Accessibility Statement

This project aims to meet WCAG 2.2 AA. The current build uses semantic HTML, visible focus
styles, labelled controls, high contrast colours, and responsive layouts.

## What is covered

- Skip link to `#main`, one `h1`, ordered headings, and named landmarks (`header`, `nav`,
  `main`, `footer`).
- Search palette: `role="dialog"`, labelled heading, focus trap, `aria-expanded` combobox,
  `aria-activedescendant`/`aria-selected` options, live result counts, and focus return.
- Toolkit filter: labelled `type="search"` input, live "Showing N of M tools" status, no-match
  message, Escape clears.
- Workflow cards: buttons with `aria-pressed`, arrow-key navigation, and a polite live region
  for the detail panel.
- Theme toggle: `aria-pressed` with a constant label; colour tokens checked for 4.5:1 in both
  light and dark themes (`npm run evals`).
- Print stylesheet that hides interactive chrome and prints external link URLs.

## How it is checked

- `npm run test:a11y` runs axe-core (serious and critical) in Chromium on the default page,
  the open search palette, and the dark + filtered state.
- `npm run evals` runs deterministic HTML/ARIA/contrast invariants offline.
- `npm run lint` validates HTML with `html-validate`.

## Known gaps

- No service worker / offline cache; the page works offline only once loaded or saved.
- Reduced-motion is honoured through CSS; there are no JS-driven animations.
- Screen-reader testing is manual and not part of CI.

Known gaps should be filed as issues with the label `accessibility`. Feedback is welcome;
please include browser and assistive technology details.
