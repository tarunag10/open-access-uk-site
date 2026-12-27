// Deterministic site invariants (no network, no browser) used by the evals
// runner, CI, and the unit tests.
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const here = path.dirname(new URL(import.meta.url).pathname);
export const ROOT = path.resolve(here, '..');

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function pngSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function luminance(hex) {
  const clean = hex.trim().replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

export function themeTokens(css) {
  const blocks = {};
  for (const match of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = match[1];
    const body = match[2];
    if (!/--canvas\s*:/.test(body)) continue;
    const key = selector.includes("data-theme='dark'") ? 'dark' : 'light';
    const tokens = {};
    for (const decl of body.matchAll(/(--[a-z-]+)\s*:\s*([^;]+);/g)) {
      tokens[decl[1]] = decl[2].trim();
    }
    blocks[key] = tokens;
  }
  return blocks;
}

export function loadSite() {
  const html = read('index.html');
  const dom = new JSDOM(html, { url: 'https://openaccessuk.vercel.app/' });
  return { html, dom, document: dom.window.document };
}

export function runInvariants() {
  const golden = JSON.parse(read('evals/cases/site-invariants.json'));
  const { html, document: doc } = loadSite();
  const styles = read('styles.css');
  const app = read('src/app.js');
  const manifest = JSON.parse(read('site.webmanifest'));
  const sitemap = read('sitemap.xml');
  const robots = read('robots.txt');
  const vercel = JSON.parse(read('vercel.json'));

  const results = [];
  const check = (id, fn) => {
    try {
      const detail = fn();
      results.push({ id, ok: true, detail: detail || '' });
    } catch (error) {
      results.push({ id, ok: false, detail: error.message });
    }
  };
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  const ids = [...doc.querySelectorAll('[id]')].map((el) => el.id);

  check('landmarks', () => {
    for (const landmark of golden.landmarks) {
      assert(doc.querySelector(landmark), `missing landmark ${landmark}`);
    }
    return golden.landmarks.join(', ');
  });

  check('single-h1', () => {
    const h1s = doc.querySelectorAll('h1');
    assert(h1s.length === 1, `expected 1 h1, found ${h1s.length}`);
    assert(h1s[0].textContent.trim() === golden.h1, 'h1 copy changed unexpectedly');
    return h1s[0].textContent.trim();
  });

  check('heading-order', () => {
    let last = 0;
    for (const heading of doc.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
      const level = Number(heading.tagName[1]);
      assert(level - last <= 1, `heading level skips from h${last} to h${level}: ${heading.textContent.trim()}`);
      last = level;
    }
    return 'no skipped heading levels';
  });

  check('skip-link', () => {
    const first = doc.querySelector('body a');
    assert(first?.classList.contains('skip-link'), 'first link must be the skip link');
    const target = first.getAttribute('href').slice(1);
    assert(doc.getElementById(target), `skip link target #${target} missing`);
    return `#${target}`;
  });

  check('unique-ids', () => {
    const dupes = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert(!dupes.length, `duplicate ids: ${[...new Set(dupes)].join(', ')}`);
    return `${ids.length} ids`;
  });

  check('internal-anchors', () => {
    const missing = [...doc.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute('href').slice(1))
      .filter((id) => id && !doc.getElementById(id));
    assert(!missing.length, `unresolved in-page anchors: ${missing.join(', ')}`);
    return `${doc.querySelectorAll('a[href^="#"]').length} anchors resolved`;
  });

  check('images-alt', () => {
    const imgs = [...doc.querySelectorAll('img')];
    for (const img of imgs) {
      assert(img.getAttribute('alt') !== null, `img missing alt: ${img.getAttribute('src')}`);
    }
    return `${imgs.length} images labelled`;
  });

  check('form-labels', () => {
    for (const field of doc.querySelectorAll('input, select, textarea')) {
      if (field.type === 'hidden') continue;
      const labelled =
        (field.id && doc.querySelector(`label[for="${field.id}"]`)) ||
        field.getAttribute('aria-label') ||
        field.getAttribute('aria-labelledby') ||
        field.closest('label');
      assert(labelled, `control #${field.id || field.name || field.type} has no label`);
    }
    return 'every control labelled';
  });

  check('button-names', () => {
    for (const button of doc.querySelectorAll('button')) {
      const name = button.textContent.trim() || button.getAttribute('aria-label');
      assert(name, `button has no accessible name: ${button.outerHTML.slice(0, 60)}`);
    }
    return `${doc.querySelectorAll('button').length} buttons named`;
  });

  check('aria-label-owners', () => {
    // aria-label on a bare div/span is ignored by assistive tech (ARIA 1.2).
    const offenders = [...doc.querySelectorAll('[aria-label]')]
      .filter((el) => ['DIV', 'SPAN', 'P'].includes(el.tagName) && !el.getAttribute('role'))
      .map((el) => el.outerHTML.slice(0, 60));
    assert(!offenders.length, `aria-label without role: ${offenders.join(' | ')}`);
    return 'labels are exposed';
  });

  check('no-invalid-button-content', () => {
    assert(!doc.querySelector('button p'), '<p> is not allowed inside <button>');
    return 'button content model valid';
  });

  check('local-assets-exist', () => {
    const refs = new Set();
    for (const el of doc.querySelectorAll('[href],[src],[srcset]')) {
      const values = [el.getAttribute('href'), el.getAttribute('src'), el.getAttribute('srcset')];
      for (const value of values) {
        if (!value || /^(https?:|data:|mailto:|#)/.test(value.trim())) continue;
        for (const candidate of value.split(',').map((part) => part.trim().split(/\s+/)[0])) {
          refs.add(candidate.replace(/^\//, ''));
        }
      }
    }
    for (const ref of refs) {
      assert(fs.existsSync(path.join(ROOT, ref)), `local asset missing: ${ref}`);
    }
    return `${refs.size} local references exist`;
  });

  check('external-link-hosts', () => {
    const allowed = new Set(golden.externalHosts);
    const hosts = new Set(
      [...doc.querySelectorAll('a[href^="http"]')].map((a) => new URL(a.href).host)
    );
    const unknown = [...hosts].filter((host) => !allowed.has(host));
    assert(!unknown.length, `unexpected external hosts: ${unknown.join(', ')}`);
    return `${hosts.size} hosts allowed`;
  });

  check('no-dead-url-goldens', () => {
    for (const dead of golden.knownDeadUrls) {
      assert(!html.includes(dead), `dead URL still linked: ${dead}`);
    }
    return `${golden.knownDeadUrls.length} dead URLs removed`;
  });

  check('metadata', () => {
    const meta = (selector) => doc.querySelector(selector)?.getAttribute('content');
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    assert(canonical === golden.canonical, 'canonical mismatch');
    assert(meta('meta[property="og:url"]') === golden.canonical, 'og:url mismatch');
    assert(meta('meta[property="og:image"]')?.startsWith('https://'), 'og:image must be absolute');
    assert(meta('meta[name="twitter:image"]')?.startsWith('https://'), 'twitter:image must be absolute');
    assert(meta('meta[property="og:image:alt"]'), 'og:image:alt missing');
    assert(meta('meta[name="theme-color"]') === manifest.theme_color, 'theme-color must match manifest');
    return 'canonical, OG, Twitter and theme-color aligned';
  });

  check('structured-data', () => {
    const script = doc.querySelector('script[type="application/ld+json"]');
    assert(script, 'JSON-LD block missing');
    const data = JSON.parse(script.textContent);
    assert(data['@context'] === 'https://schema.org', 'JSON-LD context must be schema.org');
    const graph = data['@graph'] || [];
    const types = graph.map((node) => node['@type']);
    for (const required of golden.jsonLdTypes) {
      assert(types.includes(required), `JSON-LD missing @type ${required}`);
    }
    const list = graph.find((node) => node['@type'] === 'ItemList');
    assert(list.itemListElement.length === golden.toolCount, 'ItemList count mismatch');
    for (const item of list.itemListElement) {
      assert(/^https:\/\//.test(item.item.url), `item url not absolute: ${item.item.url}`);
      assert(item.item.name && item.item.offers?.price === '0', 'item missing name/free offer');
    }
    const named = list.itemListElement.map((item) => item.item.name);
    assert(named.includes('FOI Response Tracker'), 'FOI tracker missing from structured data');
    assert(named.includes('Case Builder'), 'case builder missing from structured data');
    return `${graph.length} graph nodes, ${list.itemListElement.length} tools`;
  });

  check('manifest', () => {
    assert(manifest.name && manifest.short_name, 'manifest names missing');
    assert(manifest.start_url === '/' && manifest.scope === '/' && manifest.id === '/', 'manifest scope/id');
    assert(manifest.lang === 'en-GB', 'manifest lang');
    assert(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest icons missing');
    for (const icon of manifest.icons) {
      const file = path.join(ROOT, icon.src);
      assert(fs.existsSync(file), `icon missing: ${icon.src}`);
      const size = pngSize(file);
      assert(size, `icon not a PNG: ${icon.src}`);
      assert(`${size.width}x${size.height}` === icon.sizes, `icon size mismatch: ${icon.src}`);
      assert(icon.purpose, `icon purpose missing: ${icon.src}`);
    }
    return `${manifest.icons.length} icons verified`;
  });

  check('sitemap-robots', () => {
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    assert(locs.length === golden.sitemapUrls.length, `sitemap should have ${golden.sitemapUrls.length} locs`);
    const origin = new URL(golden.canonical).origin;
    for (const loc of locs) {
      assert(new URL(loc).origin === origin, `sitemap URL on other host: ${loc}`);
    }
    assert(robots.includes(`Sitemap: ${golden.canonical}sitemap.xml`), 'robots.txt sitemap mismatch');
    return locs.join(', ');
  });

  check('security-headers', () => {
    const headers = Object.fromEntries(
      vercel.headers[0].headers.map((h) => [h.key.toLowerCase(), h.value])
    );
    for (const key of golden.securityHeaders) {
      assert(headers[key], `missing header ${key}`);
    }
    const csp = headers['content-security-policy'];
    for (const directive of golden.cspDirectives) {
      assert(csp.includes(directive), `CSP missing: ${directive}`);
    }
    assert(!/style-src[^;]*unsafe-inline/.test(csp), 'style-src should not need unsafe-inline');
    assert(!/unsafe-eval/.test(csp), 'CSP should not allow unsafe-eval');
    return `${Object.keys(headers).length} headers`;
  });

  check('no-unsafe-dom', () => {
    assert(!/\.innerHTML\b/.test(app), 'app.js should not use innerHTML');
    assert(!/\bdocument\.write\b/.test(app), 'app.js should not use document.write');
    assert(!/\beval\(/.test(app), 'app.js should not use eval');
    return 'textContent/DOM builders only';
  });

  check('no-inline-styles', () => {
    assert(!/style=\"/.test(html.replace(/<style[\s\S]*?<\/style>/g, '')), 'index.html has inline style attributes');
    assert(!/\.style\.(borderColor|transform)\s*=/.test(app), 'app.js writes inline styles');
    return 'CSP-safe styling';
  });

  check('contrast', () => {
    const tokens = themeTokens(styles);
    assert(tokens.light && tokens.dark, 'light/dark token blocks not found');
    const pairs = golden.contrastPairs;
    for (const theme of ['light', 'dark']) {
      for (const [fg, bg] of pairs) {
        const ratio = contrastRatio(tokens[theme][fg], tokens[theme][bg]);
        assert(ratio >= golden.minContrast, `${theme} ${fg} on ${bg} = ${ratio.toFixed(2)}`);
      }
    }
    return `${pairs.length} token pairs >= ${golden.minContrast}:1 in both themes`;
  });

  check('content-counts', () => {
    assert(doc.querySelectorAll('[data-tool]').length === golden.toolCount, 'tool card count');
    assert(doc.querySelectorAll('[data-workflow]').length === golden.workflowCount, 'workflow count');
    assert(doc.querySelectorAll('[data-product-panel]').length === golden.toolCount, 'panel count');
    for (const id of golden.requiredSections) {
      assert(doc.getElementById(id), `section missing: #${id}`);
    }
    return `${golden.toolCount} tools, ${golden.workflowCount} workflows, ${golden.requiredSections.length} sections`;
  });

  check('bundle-no-stale-source', () => {
    // The committed bundle must not keep the old machine-specific module names.
    assert(!/__m\d+__Users_/.test(app), 'bundle still contains developer absolute paths');
    return 'bundle identifiers portable';
  });

  return results;
}
