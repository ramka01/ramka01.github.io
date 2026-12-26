// Everything drawn by hand on this site: chalk, marker and pencil lines. Each shape is drawn three
// times over with a slightly different hand; CSS swaps the three, so the lines "boil" like cel animation.
import { el, seeded } from './util.js';

const TAU = Math.PI * 2, n1 = v => v.toFixed(1);
const arc = (cx, cy, rx, ry, a, b, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const straight = pts => Object.assign(pts, { straight: true });
const dot = (x, y, r = 3) => Object.assign([[x, y]], { r });

// strokes in a 100 × 100 box; `box` changes its proportions
const SHAPES = {
  // corners and margins
  spiral: { s: [along(44, t => { const a = t * TAU * 2.7 - .6, r = 3 + 43 * t; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r * .93]; })] },
  star: { s: [straight([[50, 5], [77, 93], [6, 37], [94, 36], [24, 94], [52, 3]])] },
  spark: { s: [straight([[50, 6], [50, 94]]), straight([[7, 50], [93, 50]]), straight([[26, 27], [73, 74]]), straight([[74, 26], [27, 73]])] },
  tiny: { s: [straight([[50, 10], [50, 90]]), straight([[12, 50], [88, 50]])] },
  cross: { s: [straight([[16, 18], [84, 82]]), straight([[83, 16], [18, 85]])] },
  dots: { s: [dot(14, 62, 5), dot(40, 30, 3.4), dot(63, 68, 4.4), dot(86, 24, 3)] },
  arrow: { s: [[[4, 76], [18, 42], [48, 22], [92, 40]], straight([[70, 22], [93, 41], [68, 58]])] },
  loop: { box: [130, 80], s: [[[4, 62], [24, 24], [52, 14], [66, 34], [52, 56], [38, 40], [58, 16], [92, 22], [122, 52]], straight([[104, 50], [123, 54], [122, 32]])] },
  corner: { s: [straight([[6, 74], [6, 6], [74, 6]])] },
  mm35: { box: [150, 62], s: [[[5, 13], [15, 5], [25, 13], [18, 25], [11, 28], [23, 32], [27, 44], [16, 56], [4, 50]], straight([[62, 6], [42, 7], [40, 28]]), [[40, 28], [52, 24], [62, 34], [58, 50], [46, 57], [36, 51]], [[74, 56], [75, 30], [76, 38], [84, 28], [91, 36], [91, 56]], [[91, 38], [99, 28], [106, 36], [106, 56]], [[118, 56], [118, 30], [119, 38], [126, 28], [132, 36], [132, 56]], [[132, 38], [139, 28], [146, 36], [146, 57]]] },
  moon: { s: [[...arc(50, 50, 42, 42, -1.25, -5.05, 20), ...arc(70, 44, 36, 36, 1.72, 4.1, 14)]] },
  wave: { box: [200, 40], s: [along(26, t => [3 + 194 * t, 14 + Math.sin(t * TAU * 3) * 7]), along(18, t => [34 + 128 * t, 31 + Math.sin(t * TAU * 2 + 1) * 5])] },
  // chalk pictures on the cards
  peaks: { s: [straight([[4, 80], [29, 38], [40, 55], [61, 18], [96, 80]]), straight([[50, 38], [57, 46], [63, 37], [69, 47], [74, 40]]), arc(24, 20, 8, 8, 0, TAU + .4, 12)] },
  vinyl: { s: [arc(46, 54, 40, 40, -2, 4.7, 30), arc(46, 54, 14, 14, 0, 6.8, 16), arc(46, 54, 28, 28, 2.5, 4.1, 8), arc(46, 54, 28, 28, -.6, .8, 8), dot(46, 54, 3), [[93, 6], [90, 28], [74, 48], [65, 58]]] },
  code: { s: [straight([[30, 24], [6, 50], [31, 77]]), straight([[61, 14], [40, 87]]), straight([[70, 24], [95, 50], [69, 77]])] },
  hours: { s: [straight([[20, 8], [80, 9]]), straight([[20, 92], [80, 91]]), [[26, 10], [28, 30], [47, 50], [28, 70], [26, 91]], [[74, 10], [72, 30], [53, 50], [72, 70], [74, 91]], [[35, 28], [50, 32], [65, 28]], [[33, 86], [50, 70], [67, 86]], dot(50, 57, 1.8), dot(50, 64, 1.8)] },
  play: { s: [straight([[24, 12], [88, 49], [25, 89], [23, 9]])] },
  // marks around things; stretched to fit, so they have no box of their own
  line: { box: [100, 22], stretch: true, s: [along(9, t => [2 + 96 * t, 12 + Math.sin(t * 5) * 2.5])], wobble: 1.6 },
  ring: { stretch: true, s: [along(22, t => { const a = -2 + t * 7; return [50 + Math.cos(a) * (45 + t * 2.5), 50 + Math.sin(a) * (44 - t * 3)]; })], wobble: 1.1 },
};

function path(pts, r, w) {
  const p = pts.map(([x, y]) => [x + (r() - .5) * 2 * w, y + (r() - .5) * 2 * w]);
  if (pts.r) return `M${p[0].map(n1)}h.01`;
  if (pts.straight) { // nobody draws a perfectly straight line: every edge bows a little
    return `M${p[0].map(n1)}` + p.slice(1).map((b, i) => { const a = p[i]; return `Q${n1((a[0] + b[0]) / 2 + (r() - .5) * w * 2.4)} ${n1((a[1] + b[1]) / 2 + (r() - .5) * w * 2.4)} ${b.map(n1)}`; }).join('');
  }
  let d = `M${p[0].map(n1)}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].map(n1)} ${n1((p[i][0] + p[i + 1][0]) / 2)} ${n1((p[i][1] + p[i + 1][1]) / 2)}`;
  return d + `L${p.at(-1).map(n1)}`;
}

/** Returns <span class="doodle doodle-name extra">. Size, place and colour come from CSS. */
export function doodle(name, extra = '', seed = 5) {
  const { s, box = [100, 100], stretch, wobble = 1.3 } = SHAPES[name];
  const frames = [0, 1, 2].map(k => {
    const r = seeded(seed * 97 + k * 31 + 1);
    return '<g>' + s.map(pts => {
      const d = path(pts, r, wobble), size = pts.r ? ` style="stroke-width:${pts.r * 2}"` : '';
      return (stretch ? '' : `<path class="halo" pathLength="1" d="${d}"/>`) + `<path${size}${stretch ? '' : ' pathLength="1"'} d="${d}"/>`;
    }).join('') + '</g>';
  }).join('');
  const node = el('span', { className: `doodle doodle-${name} ${extra}`.trim(), innerHTML: `<svg viewBox="0 0 ${box[0]} ${box[1]}"${stretch ? ' preserveAspectRatio="none"' : ''}>${frames}</svg>` });
  node.setAttribute('aria-hidden', 'true');
  if (stretch) node.classList.add('is-mark');
  return node;
}

/** A layer of margin drawings: ['spiral', 'spiral', 'star'] get the classes d1, d2, d3. */
export function margins(names, seed = 3) {
  const layer = el('div', { className: 'margins' }, ...names.map((n, i) => { const d = doodle(n, `d${i + 1}`, seed + i * 5); d.style.setProperty('--i', i); return d; }));
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}
