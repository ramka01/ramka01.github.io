import { seeded } from './util.js';

// Chalk lines drawn three times over and swapped, so they "boil" like hand-made animation.
const SHAPES = {
  line: (t, r) => [2 + 96 * t, 12 + Math.sin(t * 5) * 2.5 + (r() - .5) * 3],
  ring: (t, r) => { const a = -2 + t * 7; return [50 + Math.cos(a) * (45 + t * 2.5) + (r() - .5) * 2, 50 + Math.sin(a) * (44 - t * 3) + (r() - .5) * 2.5]; },
};

export function scribble(shape, seed = 5) {
  const flat = shape === 'line', n = flat ? 9 : 22;
  const paths = [0, 1, 2].map(k => {
    const r = seeded(seed * 97 + k * 31), p = Array.from({ length: n + 1 }, (_, i) => SHAPES[shape](i / n, r));
    let d = `M${p[0].map(v => v.toFixed(1))}`;
    for (let i = 1; i < n; i++) d += `Q${p[i].map(v => v.toFixed(1))} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)},${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`;
    return `<path d="${d}"/>`;
  }).join('');
  const box = document.createElement('span');
  box.className = `scribble scribble-${shape}`;
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 100 ${flat ? 22 : 100}" preserveAspectRatio="none">${paths}</svg>`;
  return box;
}
