import { searchSuite, suiteIndex } from '../../shared/search/index.mjs';
import { publicRepositories } from './repositories.js';
import { workflows } from './workflows.js';

const WORKFLOW_URL = 'https://openaccessuk.vercel.app/#workflows';

function keywordsFrom(...text) {
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);
}

// The shared index predates the foi-tracker and case-builder tools and only
// listed two workflows; fill the gaps from the local data so every card on the
// page is findable.
export function buildSearchIndex(baseIndex = suiteIndex, repositories = publicRepositories, workflowCopy = workflows) {
  const entries = baseIndex.map((entry) => ({ ...entry }));
  const knownIds = new Set(entries.map((entry) => entry.id));

  for (const repo of repositories) {
    if (knownIds.has(repo.id)) continue;
    entries.push({
      id: repo.id,
      kind: 'tool',
      title: repo.name,
      url: repo.demo,
      keywords: [repo.id, repo.category, repo.toolKey, ...keywordsFrom(repo.name, repo.summary)]
    });
  }

  for (const [key, workflow] of Object.entries(workflowCopy || {})) {
    const id = `workflow-${key}`;
    const title = `Workflow: ${workflow.title}`;
    const existing = entries.find((entry) => entry.id === id);
    if (existing) {
      // Keep index copy in step with the workflow cards on the page.
      existing.title = title;
      continue;
    }
    entries.push({
      id,
      kind: 'workflow',
      title,
      url: WORKFLOW_URL,
      keywords: [key, ...keywordsFrom(workflow.title, workflow.body)]
    });
  }

  return entries;
}

export function initCommandPalette({ root = document } = {}) {
  const dialog = root.querySelector('#command-palette');
  const input = root.querySelector('#command-input');
  const list = root.querySelector('#command-results');
  const openButton = root.querySelector('#command-open');
  const closeButton = root.querySelector('#command-close');
  const status = root.querySelector('#command-status');
  if (!dialog || !input || !list) return;

  const index = buildSearchIndex();
  let active = -1;
  let current = [];
  let lastFocused = null;

  function optionNodes() {
    return [...list.querySelectorAll('[role="option"]')];
  }

  function setActive(index_) {
    active = current.length ? Math.max(0, Math.min(index_, current.length - 1)) : -1;
    optionNodes().forEach((option, position) => {
      option.setAttribute('aria-selected', String(position === active));
    });
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', `command-option-${active}`);
      optionNodes()[active]?.scrollIntoView?.({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function render(query) {
    const trimmed = String(query || '').trim();
    current = trimmed ? searchSuite(trimmed, index) : index.map((entry) => ({ ...entry }));

    list.replaceChildren(
      ...current.map((entry, index_) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'presentation');
        const link = document.createElement('a');
        link.href = entry.url;
        link.textContent = entry.title;
        link.setAttribute('role', 'option');
        link.setAttribute('tabindex', '-1');
        link.id = `command-option-${index_}`;
        link.setAttribute('aria-selected', 'false');
        link.addEventListener('click', close);
        li.append(link);
        return li;
      })
    );

    setActive(current.length ? 0 : -1);
    if (status) {
      status.textContent = current.length
        ? `${current.length} result${current.length === 1 ? '' : 's'}`
        : `No tools or workflows match “${trimmed}”`;
    }
  }

  function open() {
    lastFocused = document.activeElement;
    dialog.hidden = false;
    openButton?.setAttribute('aria-expanded', 'true');
    input.value = '';
    input.setAttribute('aria-expanded', 'true');
    render('');
    input.focus();
  }

  function close() {
    if (dialog.hidden) return;
    dialog.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    openButton?.setAttribute('aria-expanded', 'false');
    const target = lastFocused && typeof lastFocused.focus === 'function' ? lastFocused : openButton;
    target?.focus?.();
  }

  function trapTab(event) {
    const focusables = [closeButton, input].filter(Boolean);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  openButton?.addEventListener('click', open);
  closeButton?.addEventListener('click', close);

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      dialog.hidden ? open() : close();
    } else if (!dialog.hidden && event.key === 'Escape') {
      close();
    } else if (!dialog.hidden && event.key === 'Tab') {
      trapTab(event);
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (dialog.hidden) return;
    if (dialog.contains(event.target) || openButton?.contains(event.target)) return;
    close();
  });

  input.addEventListener('input', () => render(input.value));

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive(active + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(active - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActive(current.length - 1);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      window.location.href = current[active].url;
    }
  });
}
