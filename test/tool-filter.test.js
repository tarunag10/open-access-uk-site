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
globalThis.CustomEvent = window.CustomEvent;

const app = await import('../src/app.js');

const input = document.querySelector('#tool-filter');
const status = document.querySelector('#tool-filter-status');
const cards = () => [...document.querySelectorAll('[data-tool]')];

test('tool filter announces the total on load', () => {
  assert.equal(cards().length, 7);
  assert.equal(status.textContent, 'Showing all 7 tools.');
  assert.equal(status.getAttribute('role'), 'status');
});

test('typing filters cards by name, summary and keywords', () => {
  input.value = 'foi';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const visible = cards().filter((card) => !card.hidden);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].dataset.tool, 'foi');
  assert.equal(status.textContent, 'Showing 1 of 7 tools.');

  input.value = 'foi deadline';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.ok(cards().filter((card) => !card.hidden).length >= 1);
});

test('no matches shows an actionable message and Escape clears the filter', () => {
  input.value = 'zzzz';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(cards().filter((card) => !card.hidden).length, 0);
  assert.match(status.textContent, /No tools match “zzzz”\./);

  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(input.value, '');
  assert.equal(cards().filter((card) => !card.hidden).length, 7);
  assert.equal(status.textContent, 'Showing all 7 tools.');
});

test('filterToolCards is pure and reports counts', () => {
  const fake = [
    { dataset: { tool: 'letters' }, textContent: 'Letter generator FOI requests' },
    { dataset: { tool: 'forms' }, textContent: 'Accessible forms labels' }
  ];
  assert.deepEqual(app.filterToolCards(fake, 'letter'), { shown: 1, total: 2 });
  assert.deepEqual(app.filterToolCards(fake, ''), { shown: 2, total: 2 });
  assert.deepEqual(app.filterToolCards(fake, 'nothing here'), { shown: 0, total: 2 });
});
