// The quiet pencil drawings on the evening sky of the last chapter: a moon, a few stars and a wave.
import { el, seeded } from './util.js';

const TAU = Math.PI * 2, n1 = v => v.toFixed(1);
const arc = (cx, cy, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const straight = pts => Object.assign(pts, { straight: true });

// strokes in a 100 × 100 box; `box` changes its proportions
const SHAPES = {
  star: { s: [straight([[50, 5], [77, 93], [6, 37], [94, 36], [24, 94], [52, 3]])] },
  tiny: { s: [straight([[50, 10], [50, 90]]), straight([[12, 50], [88, 50]])] },
  moon: { s: [[...arc(50, 50, 42, 42, -1.25, -5.05, 20), ...arc(70, 44, 36, 36, 1.72, 4.1, 14)]] },
  wave: { box: [200, 40], s: [along(26, t => [3 + 194 * t, 14 + Math.sin(t * TAU * 3) * 7]), along(18, t => [34 + 128 * t, 31 + Math.sin(t * TAU * 2 + 1) * 5])] },
};

function path(pts, r, w) { // nobody draws a perfectly straight line: every edge bows a little
  const p = pts.map(([x, y]) => [x + (r() - .5) * 2 * w, y + (r() - .5) * 2 * w]);
  if (pts.straight) return `M${p[0].map(n1)}` + p.slice(1).map((b, i) => { const a = p[i]; return `Q${n1((a[0] + b[0]) / 2 + (r() - .5) * w * 2.4)} ${n1((a[1] + b[1]) / 2 + (r() - .5) * w * 2.4)} ${b.map(n1)}`; }).join('');
  let d = `M${p[0].map(n1)}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].map(n1)} ${n1((p[i][0] + p[i + 1][0]) / 2)} ${n1((p[i][1] + p[i + 1][1]) / 2)}`;
  return d + `L${p.at(-1).map(n1)}`;
}

/** A layer of drawings: ['moon', 'star'] get the classes d1, d2. Size, place and colour come from CSS. */
export function margins(names, seed) {
  const layer = el('div', { className: 'margins' }, ...names.map((name, i) => {
    const { s, box = [100, 100] } = SHAPES[name], r = seeded((seed + i * 5) * 97 + 1);
    const lines = s.map(pts => { const d = path(pts, r, 1.3); return `<path class="halo" d="${d}"/><path d="${d}"/>`; }).join('');
    const node = el('span', { className: `doodle d${i + 1}`, innerHTML: `<svg viewBox="0 0 ${box[0]} ${box[1]}">${lines}</svg>` });
    node.style.setProperty('--i', i);
    return node;
  }));
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}
