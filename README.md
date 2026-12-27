# Open Access UK

Umbrella site for open-source tools for fairer public services:
<https://openaccessuk.vercel.app/>.

## Demo

Open `index.html` in a browser, or run `npx http-server .` and visit
<http://127.0.0.1:8080/>. This repository is intentionally no-backend and keeps user data local
to the browser.

## What's on the page

- Seven tool cards (the suite), a workflow guide, design-system notes, roadmap, source/safety
  notes, and a privacy centre that lists and clears known local data.
- A search palette (button or `Ctrl`/`Cmd` + `K`) covering the tools and workflows, with
  keyboard navigation and live result counts.
- A visible "Filter tools by need" field on the toolkit grid.
- JSON-LD structured data, Open Graph/Twitter metadata, a web manifest with real icons, an
  `og:image` on the canonical host, and a same-host sitemap.

## Development

```sh
npm install
npm test          # unit tests (node:test + jsdom)
npm run lint      # html-validate + bundle sync check
npm run evals     # deterministic site invariants (links, a11y, metadata, CSP, contrast)
npm run build     # build verification + smoke check
npm run test:e2e  # Playwright end-to-end
npm run test:a11y # Playwright + axe-core
```

`src/app.js` is a committed browser bundle; edit the leaf module in `src/*.js` and run
`node scripts/sync-bundle.mjs` to regenerate its section. See `CONTRIBUTING.md`.

## Open-source basics

- Code: MIT licence
- Content/templates: use with attribution under CC BY 4.0 where marked
- Accessibility target: WCAG 2.2 AA (see `ACCESSIBILITY.md`)
- Security: see `SECURITY.md`; deployment headers live in `vercel.json`
- Contributions: start with issues labelled `good first issue`

## Safety note

This project provides information and drafting support, not legal advice. Users should check
deadlines, local rules, and professional advice where needed.
