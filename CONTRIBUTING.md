# Contributing

Thanks for helping make public-service tools easier to use.

This repository is the umbrella site for Open Access UK (<https://openaccessuk.vercel.app/>).
It is intentionally static and no-backend.

## Dev setup

Requirements: Node 22 or later.

```sh
npm install
npm test        # node:test unit tests (jsdom)
npm run lint    # html-validate + bundle sync check
npm run evals   # deterministic site invariants (no network)
npm run build   # verifies the committed bundle + smoke check
npm run test:e2e
npm run test:a11y
```

`npm test` and `npm run evals` are offline and deterministic. `npm run test:e2e` and
`npm run test:a11y` start a local `http-server` on port 4173 and need Playwright Chromium
(`npx playwright install chromium`).

## How the JS is laid out

- `src/*.js` are the readable leaf modules (`theme.js`, `command-palette.js`, `tool-filter.js`,
  `continue.js`, `privacy-centre.js`, `dom.js`, `events.js`, `repositories.js`, `workflows.js`).
- `src/app.js` is the single committed browser bundle: one section per module plus inlined
  copies of the suite `shared/` modules. Leaf sections are generated from `src/*.js` — edit the
  leaf module and run `node scripts/sync-bundle.mjs` (or `npm run lint` to check for drift).
- `src/repositories.js` mirrors `data/repositories.yml` in `tarunag10/open-access-uk`; the
  FOI tracker and Case Builder live in that monorepo's folders, not as standalone repos.
- Markup is rendered with `textContent` / DOM builders only (no `innerHTML`).

## Good contributions

- Improve plain-English copy.
- Add tested templates or directory entries with official sources.
- Fix accessibility issues with keyboard, screen reader, colour contrast, or layout.
- Keep tools no-backend unless a separate privacy review is opened.

## Pull request checklist

- Run `npm test`, `npm run lint`, `npm run evals`, `npm run build`.
- Check keyboard-only navigation (skip link, workflow cards, search palette, tool filter).
- Avoid collecting personal data.
- Keep CSP-safe: no inline styles, no inline scripts, no `innerHTML`.
