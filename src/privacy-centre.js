import { storageRegistry, clearKnownStorage } from '../../shared/privacy/local-storage.mjs';
import { LOCAL_DATA_CHANGED_EVENT } from './events.js';
import { emit } from './dom.js';

function readPresence(key) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? null : value.length;
  } catch {
    return null;
  }
}

export function initPrivacyCentre(mountSelector = '#privacy-centre') {
  const mount = document.querySelector(mountSelector);
  if (!mount) return;

  // Status lives outside render() so the confirmation survives the re-render.
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const heading = document.createElement('h3');
  heading.textContent = 'Local data in this browser';

  const list = document.createElement('ul');
  list.className = 'privacy-list';
  list.setAttribute('aria-label', 'Local data stored in this browser');

  const clearAll = document.createElement('button');
  clearAll.type = 'button';
  clearAll.className = 'secondary';
  clearAll.textContent = 'Clear all local data';
  clearAll.addEventListener('click', () => {
    const result = clearKnownStorage(window.localStorage);
    render();
    status.textContent = result.failed.length
      ? `Cleared ${result.cleared.length} of ${storageRegistry.length} known local data items.`
      : 'Cleared all known local data from this browser.';
    emit(document, LOCAL_DATA_CHANGED_EVENT);
    clearAll.focus();
  });

  function render() {
    const items = storageRegistry.map((item) => {
      const size = readPresence(item.key);
      const li = document.createElement('li');
      li.className = 'privacy-item';
      const title = document.createElement('strong');
      title.textContent = `${item.label} (${item.tool})`;
      const detail = document.createElement('p');
      detail.textContent =
        size === null
          ? `${item.contains} — nothing stored.`
          : `${item.contains} — ${size} characters stored.`;
      li.append(title, detail);
      return li;
    });
    list.replaceChildren(...items);
    if (!list.isConnected) mount.replaceChildren(heading, list, clearAll, status);
  }

  render();
}
