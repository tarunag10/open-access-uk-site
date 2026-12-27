export function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

export function setPressed(buttons, activeKey) {
  buttons.forEach((button) => {
    const selected = button.dataset.workflow === activeKey;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

export function setStatus(node, message) {
  if (node) node.textContent = message;
}

// Dispatch a CustomEvent using the node's own window so jsdom tests and
// browsers both see an event instance from the right realm.
export function emit(node, type) {
  const view = node?.ownerDocument?.defaultView || node?.defaultView || globalThis.window;
  const EventCtor = view?.CustomEvent || view?.Event;
  if (!node || !EventCtor) return;
  node.dispatchEvent(new EventCtor(type));
}
