// Thin line icons on one 24 × 24 grid. A link in content.js may use any name from this list.
const SHAPES = {
  tiktok: '<path d="M12.2 3h3.9c.35 2.5 2 4.2 4.5 4.5v3.9c-1.7 0-3.2-.5-4.5-1.4v5.2a6.1 6.1 0 1 1-7.1-6v4a2.2 2.2 0 1 0 3.2 2z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><path d="M17 7h.01"/>',
};

export function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[name] ?? ''}</svg>`;
  return t.content.firstChild;
}
