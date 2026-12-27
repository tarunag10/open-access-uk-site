# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- Broken links: `foi-tracker` and `case-builder` now point at the
  `tarunag10/open-access-uk` monorepo folders (`foi-tracker.vercel.app` returns
  `DEPLOYMENT_NOT_FOUND` and both standalone repos 404).
- Search palette: ArrowUp/ArrowDown/Home/End now move the active option instead of resetting to
  the first result, multi-word queries match all tokens, the input reports `aria-expanded`,
  Tab is trapped in the dialog, Escape and the new Close button restore focus, and result counts
  / "no results" copy are announced in a live region.
- Search index now covers all seven tools and all four workflows (previously missing
  FOI tracker, Case Builder and two workflow entries).
- "Clear all local data" keeps its confirmation message in the DOM and refreshes the
  "Continue where you left off" section (which now links FOI tracker and Case Builder).
- Invalid HTML: `<p>` inside workflow `<button>`s replaced with `<span>`s; `aria-label` on bare
  `<div>`s now paired with `role="group"`/`"region"`.
- Contrast: `--faint` darkened for AA on paper backgrounds; dark-theme button/icon text now uses
  `--on-accent` / `--on-warm` tokens.
- `og:image` (and `twitter:image`) are absolute URLs; added `og:type`, `og:site_name`,
  `og:locale`, `og:image:alt`/dimensions.
- Web manifest: real 192/512/maskable PNG icons, `id`, `scope`, `lang`, `dir`, and a theme colour
  that matches `<meta name="theme-color">`.
- `sitemap.xml` only lists URLs on the site's own host; `robots.txt` still references it.
- CSP tightened: `style-src 'self'` (no `unsafe-inline`), `img-src 'self' data:`, added
  `manifest-src`, HSTS and COOP; inline style writes in JS removed.

### Added

- JSON-LD structured data: `WebSite`, `Organization`, and an `ItemList` of the seven tools.
- Accessible toolkit filter: "Filter tools by need" with live result counts, Escape to clear
  and a no-match message.
- Offline-friendly icons/favicons and a colour-scheme meta tag.
- Print stylesheet refinements (`@page`, avoid breaking cards, show external URLs only).
- Deterministic evals: `npm run evals` (`evals/cases/site-invariants.json` +
  `scripts/site-invariants.mjs`) covering HTML a11y, anchors, links, metadata, JSON-LD,
  manifest icons, sitemap/robots, CSP headers and token contrast.
- `npm run lint` (html-validate + bundle sync check) and `scripts/sync-bundle.mjs` to keep
  `src/app.js` leaf sections in sync with `src/*.js`.
- Tests for the command palette, tool filter, privacy centre/continue, and site invariants.
- Repo hygiene: `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `.editorconfig`,
  dependabot config, PR template, and bug/feature issue templates.

### Changed

- Bundle identifiers no longer embed a developer's absolute paths
  (`__m1__Users_...` → `__bundle_shared_theme`), so builds are portable and reproducible.
- CI runs `npm run lint` and `npm run evals` in addition to tests, build, E2E and a11y.

## [0.1.0]

- Initial public landing page for the Open Access UK suite.
