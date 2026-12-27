# Security Policy

## Scope

This repository is a static, no-backend site (HTML, CSS, one browser bundle) deployed to
Vercel at <https://openaccessuk.vercel.app/>. It stores no data server-side and sends no
personal data anywhere. In scope:

- HTML, CSS and JavaScript in this repository (`index.html`, `styles.css`, `src/`, `scripts/`).
- Deployment configuration: `vercel.json` (CSP and security headers), `site.webmanifest`,
  `robots.txt`, `sitemap.xml`.
- Supply chain: `package.json` / `package-lock.json` dev dependencies.

The tool sites linked from the page are separate repositories; report issues there unless the
problem is the link itself.

## Reporting a vulnerability

Open a private report with GitHub Security Advisories ("Report a vulnerability" on the
Security tab) or email the maintainer listed in `package.json`. Please include:

- the URL or file and the step to reproduce;
- what an attacker could achieve (for example script injection through stored local data);
- browser/OS if relevant.

Please do not open a public issue for an unfixed vulnerability. Expect an acknowledgement
within 7 days and a fix or plan within 30 days.

## What counts as interesting here

- Script injection (XSS) through values read from `localStorage` or the URL.
- A Content-Security-Policy or header regression in `vercel.json` (for example re-adding
  `unsafe-inline` or `unsafe-eval`).
- Clickjacking or framing issues, or a manifest/icon served from another origin.
- Dependency advisories in dev tooling that affect `npm test`, `npm run lint` or `npm run build`.

Not vulnerabilities: the site collecting no analytics, the absence of a service worker, and
content accuracy (send content corrections as issues with an official source).
