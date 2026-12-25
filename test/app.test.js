import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('index.html', 'utf8');
const dom = new JSDOM(html, { url: 'https://openaccessuk.vercel.app/' });

globalThis.window = dom.window;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', {
  value: dom.window.navigator,
  configurable: true
});
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;
globalThis.KeyboardEvent = dom.window.KeyboardEvent;

const app = await import('../src/app.js');

test('resolveInitialTheme honours stored overrides, falls back to prefersDark and is invalid-safe', () => {
  assert.equal(app.resolveInitialTheme({ stored: 'dark', prefersDark: false }), 'dark');
  assert.equal(app.resolveInitialTheme({ stored: 'light', prefersDark: true }), 'light');
  assert.equal(app.resolveInitialTheme({ stored: null, prefersDark: true }), 'dark');
  assert.equal(app.resolveInitialTheme({ stored: null, prefersDark: false }), 'light');
  assert.equal(app.resolveInitialTheme({ stored: 'blue', prefersDark: true }), 'dark');
  assert.equal(app.resolveInitialTheme({ stored: 'blue', prefersDark: false }), 'light');
  assert.equal(app.resolveInitialTheme(), 'light');
});

test('nextTheme toggles between light and dark', () => {
  assert.equal(app.nextTheme('light'), 'dark');
  assert.equal(app.nextTheme('dark'), 'light');
});

test('theme toggle applies data-theme and persists the choice', () => {
  const root = document.documentElement;
  const toggle = document.querySelector('#theme-toggle');
  assert.equal(root.getAttribute('data-theme'), 'light');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');

  toggle.click();
  assert.equal(root.getAttribute('data-theme'), 'dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(window.localStorage.getItem('open-access-uk:theme'), 'dark');

  toggle.click();
  assert.equal(root.getAttribute('data-theme'), 'light');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
});

test('searchSuite ranks title matches, is case-insensitive and handles no match', () => {
  const results = app.searchSuite('letter');
  assert.ok(results.length > 0);
  assert.equal(results[0].id, 'letter-generator');

  assert.ok(app.searchSuite('  ESCALATION ').some((r) => r.id === 'public-service-directory'));
  assert.deepEqual(app.searchSuite(''), []);
  assert.deepEqual(app.searchSuite('zzzz-no-match'), []);
});

test('describeStorageRegistry summarises every known key', () => {
  const lines = app.describeStorageRegistry();
  assert.equal(lines.length, 14);
  assert.ok(lines.some((line) => line.includes('Letter draft (letter-generator)')));
  assert.ok(lines.every((line) => typeof line === 'string' && line.includes(': ')));
});

test('clearKnownStorage clears only known keys and reports failures', () => {
  const removed = [];
  const storage = { removeItem: (key) => removed.push(key) };
  const registry = [{ key: 'a' }, { key: 'b' }];
  const result = app.clearKnownStorage(storage, registry);
  assert.deepEqual(result, { cleared: ['a', 'b'], failed: [] });
  assert.deepEqual(removed, ['a', 'b']);
  assert.ok(!removed.includes('unknown-key'));

  const failing = {
    removeItem: (key) => {
      if (key === 'b') throw new Error('denied');
    }
  };
  assert.deepEqual(app.clearKnownStorage(failing, registry), { cleared: ['a'], failed: ['b'] });
  assert.deepEqual(app.clearKnownStorage(null, registry), { cleared: [], failed: ['a', 'b'] });
});

test('renderWorkflow swaps workflow detail content and pressed state', () => {
  app.renderWorkflow('forms');
  const detail = document.querySelector('#workflow-detail');
  assert.equal(detail.querySelector('h3').textContent, 'Fix an inaccessible form');
  const pressed = [...document.querySelectorAll('[data-workflow]')].find(
    (card) => card.dataset.workflow === 'forms'
  );
  assert.equal(pressed.getAttribute('aria-pressed'), 'true');
});

test('selectAdjacentWorkflow wraps at both ends', () => {
  const cards = [...document.querySelectorAll('[data-workflow]')];
  assert.ok(cards.length > 1);

  app.selectAdjacentWorkflow(cards[0], -1);
  assert.equal(document.activeElement, cards[cards.length - 1]);
  assert.equal(
    document.querySelector('#workflow-detail h3').textContent,
    app.workflows[cards[cards.length - 1].dataset.workflow].title
  );

  app.selectAdjacentWorkflow(cards[cards.length - 1], 1);
  assert.equal(document.activeElement, cards[0]);
});

test('index.html script tags reference files that exist on disk', () => {
  const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  const local = scripts.filter((src) => !/^https?:/.test(src));
  assert.ok(local.length > 0);
  for (const src of local) {
    assert.ok(fs.existsSync(src), `missing script ${src}`);
  }
});
