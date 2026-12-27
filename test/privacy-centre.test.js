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

// Seed local data so the "continue" section renders before the app boots.
window.localStorage.setItem('open-access-uk:letter-generator:draft', JSON.stringify({ to: 'Council' }));
window.localStorage.setItem('open-access-uk:foi-tracker:requests', JSON.stringify([{ id: 1 }]));

await import('../src/app.js');

test('continue section lists saved work and includes monorepo-hosted FOI tracker', () => {
  const mount = document.querySelector('#continue');
  assert.equal(mount.hidden, false);
  const headings = [...mount.querySelectorAll('h2, h3')].map((h) => h.textContent);
  assert.ok(headings.includes('Continue where you left off'));
  assert.ok(headings.includes('Letter draft'));
  assert.ok(headings.includes('FOI request tracker'));
  const links = [...mount.querySelectorAll('a')].map((a) => a.getAttribute('href'));
  assert.ok(links.some((href) => href.startsWith('https://letter-generator-psi.vercel.app')));
  assert.ok(links.some((href) => href.includes('open-access-uk/tree/main/foi-tracker')));
});

test('privacy centre renders a labelled list with a heading and clear button', () => {
  const mount = document.querySelector('#privacy-centre');
  assert.ok(mount.querySelector('h3'));
  const list = mount.querySelector('ul.privacy-list');
  assert.ok(list);
  assert.equal(list.getAttribute('aria-label'), 'Local data stored in this browser');
  assert.equal(list.querySelectorAll('li').length, 14);
  assert.equal(mount.querySelector('button').textContent, 'Clear all local data');
});

test('clear all removes known keys, announces the result and refreshes continue', () => {
  const mount = document.querySelector('#privacy-centre');
  const status = mount.querySelector('[role="status"]');
  mount.querySelector('button').click();

  assert.equal(window.localStorage.getItem('open-access-uk:letter-generator:draft'), null);
  assert.equal(window.localStorage.getItem('open-access-uk:foi-tracker:requests'), null);
  assert.match(status.textContent, /Cleared all known local data from this browser\./);
  assert.ok(status.isConnected, 'status message must stay in the DOM after render');
  assert.equal(document.querySelector('#continue').hidden, true);
  assert.equal(document.querySelector('#continue').children.length, 0);
});

test('an unrelated localStorage key is left alone', () => {
  window.localStorage.setItem('someone-else:key', 'keep');
  document.querySelector('#privacy-centre button').click();
  assert.equal(window.localStorage.getItem('someone-else:key'), 'keep');
});
