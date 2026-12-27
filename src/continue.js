import { storageRegistry } from '../../shared/privacy/local-storage.mjs';
import { publicRepositories } from './repositories.js';
import { LOCAL_DATA_CHANGED_EVENT } from './events.js';

// Keep continue links in step with the tools listed on the page.
const TOOL_URLS = Object.fromEntries(
  publicRepositories.map((repo) => [repo.id, repo.demo.replace(/\/$/, '')])
);

function readKeys(registry) {
  return registry.filter((item) => {
    if (!TOOL_URLS[item.tool]) return false;
    try {
      return window.localStorage.getItem(item.key) !== null;
    } catch {
      return false;
    }
  });
}

export function initContinue(mountSelector = '#continue') {
  const mount = document.querySelector(mountSelector);
  if (!mount) return;

  function render() {
    const resumable = readKeys(storageRegistry);
    if (!resumable.length) {
      mount.hidden = true;
      mount.replaceChildren();
      return;
    }
    mount.hidden = false;
    const heading = document.createElement('h2');
    heading.className = 'section-kicker';
    heading.textContent = 'Continue where you left off';
    const cards = resumable.map((item) => {
      const card = document.createElement('article');
      card.className = 'card';
      const h3 = document.createElement('h3');
      h3.textContent = item.label;
      const p = document.createElement('p');
      p.textContent = item.contains;
      const a = document.createElement('a');
      a.href = TOOL_URLS[item.tool];
      a.textContent = 'Continue →';
      card.append(h3, p, a);
      return card;
    });
    const wrap = document.createElement('div');
    wrap.className = 'cards';
    wrap.append(...cards);
    mount.replaceChildren(heading, wrap);
  }

  render();
  document.addEventListener(LOCAL_DATA_CHANGED_EVENT, render);
}
