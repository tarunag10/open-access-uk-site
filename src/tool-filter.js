export function filterToolCards(cards, query) {
  const tokens = String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  let shown = 0;
  for (const card of cards) {
    const haystack = `${card.dataset.tool || ''} ${card.textContent || ''}`.toLowerCase();
    const matches = tokens.every((token) => haystack.includes(token));
    card.hidden = !matches;
    if (matches) shown += 1;
  }
  return { shown, total: cards.length };
}

export function initToolFilter({ root = document } = {}) {
  const input = root.querySelector('#tool-filter');
  const status = root.querySelector('#tool-filter-status');
  const grid = root.querySelector('[data-tool-grid]');
  if (!input || !grid) return;

  function apply() {
    const cards = [...grid.querySelectorAll('[data-tool]')];
    const { shown, total } = filterToolCards(cards, input.value);
    if (!status) return;
    if (!String(input.value || '').trim()) {
      status.textContent = `Showing all ${total} tools.`;
    } else if (!shown) {
      status.textContent = `No tools match “${input.value.trim()}”.`;
    } else {
      status.textContent = `Showing ${shown} of ${total} tools.`;
    }
  }

  input.addEventListener('input', apply);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      apply();
    }
  });
  grid.addEventListener('open-access-uk:tools-rendered', apply);
  apply();
}
