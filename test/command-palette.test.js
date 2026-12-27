import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('index.html', 'utf8');
const dom = new JSDOM(html, { url: 'https://openaccessuk.vercel.app/' });
const { window } = dom;

globalThis.window = window;
globalThis.document = window.document;
Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
globalThis.HTMLElement = window.HTMLElement;
globalThis.Event = window.Event;
globalThis.KeyboardEvent = window.KeyboardEvent;
globalThis.CustomEvent = window.CustomEvent;

const app = await import('../src/app.js');

const palette = document.querySelector('#command-palette');
const input = document.querySelector('#command-input');
const openButton = document.querySelector('#command-open');
const closeButton = document.querySelector('#command-close');

function key(target, keyName, init = {}) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: keyName, bubbles: true, cancelable: true, ...init }));
}

test('palette opens, focuses the input and exposes aria-expanded state', () => {
  assert.equal(palette.hidden, true);
  assert.equal(input.getAttribute('aria-expanded'), 'false');

  openButton.click();
  assert.equal(palette.hidden, false);
  assert.equal(input.getAttribute('aria-expanded'), 'true');
  assert.equal(openButton.getAttribute('aria-expanded'), 'true');
  assert.equal(document.activeElement, input);
  assert.ok(document.querySelectorAll('#command-results [role="option"]').length > 0);
});

test('search index covers every tool card and all workflows', () => {
  for (const query of ['foi tracker', 'case builder']) {
    input.value = query;
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    const titles = [...document.querySelectorAll('#command-results [role="option"]')].map((a) => a.textContent);
    assert.ok(titles.length > 0, `"${query}" returned nothing`);
  }

  input.value = 'workflow';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const workflowTitles = [...document.querySelectorAll('#command-results [role="option"]')].map((a) => a.textContent);
  for (const workflow of Object.values(app.workflows)) {
    assert.ok(
      workflowTitles.some((title) => title.includes(workflow.title)),
      `workflow "${workflow.title}" searchable (got ${workflowTitles.join(', ')})`
    );
  }
});

test('ArrowDown/ArrowUp move the active option instead of resetting to the first', () => {
  input.value = 'a';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const options = [...document.querySelectorAll('#command-results [role="option"]')];
  assert.ok(options.length > 1, `need multiple results, got ${options.length}`);
  assert.equal(input.getAttribute('aria-activedescendant'), 'command-option-0');

  key(input, 'ArrowDown');
  assert.equal(input.getAttribute('aria-activedescendant'), 'command-option-1');
  assert.equal(options[1].getAttribute('aria-selected'), 'true');
  assert.equal(options[0].getAttribute('aria-selected'), 'false');

  key(input, 'ArrowDown');
  assert.equal(input.getAttribute('aria-activedescendant'), 'command-option-2');

  key(input, 'ArrowUp');
  assert.equal(input.getAttribute('aria-activedescendant'), 'command-option-1');

  key(input, 'End');
  assert.equal(input.getAttribute('aria-activedescendant'), `command-option-${options.length - 1}`);
  key(input, 'Home');
  assert.equal(input.getAttribute('aria-activedescendant'), 'command-option-0');
});

test('palette reports result counts and no-match copy in a live region', () => {
  const status = document.querySelector('#command-status');
  input.value = 'letter';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.match(status.textContent, /^\d+ results?$/);

  input.value = 'zzzz no match';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.match(status.textContent, /No tools or workflows match/);
  assert.equal(document.querySelectorAll('#command-results [role="option"]').length, 0);
  assert.equal(input.hasAttribute('aria-activedescendant'), false);
});

test('Escape and the close button close the dialog and restore focus', () => {
  openButton.focus();
  openButton.click();
  assert.equal(palette.hidden, false);
  key(document, 'Escape');
  assert.equal(palette.hidden, true);
  assert.equal(input.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, openButton);

  openButton.click();
  closeButton.click();
  assert.equal(palette.hidden, true);
  assert.equal(document.activeElement, openButton);
});

test('Cmd/Ctrl+K toggles the palette', () => {
  openButton.focus();
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  assert.equal(palette.hidden, false);
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  assert.equal(palette.hidden, true);
});
