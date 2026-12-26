import { still, seeded } from './util.js';

const px = n => n.toFixed(1);

/** Rough diagonal brush strokes that together cover the whole screen. */
function strokes(w, h, count, seed) {
  const r = seeded(seed), slope = -.34, rise = Math.abs(slope) * w, band = (h + rise) / count, out = [];
  for (let i = 0; i < count; i++) {
    const y0 = i * band - rise * .02, pts = [], n = 16, a = -w * .04 - r() * 20, b = w * 1.04;
    const edge = (base, dir) => {
      for (let k = 0; k <= n; k++) {
        const t = dir > 0 ? k / n : 1 - k / n, x = a + (b - a) * t;
        pts.push(`${px(x)} ${px(base + rise + slope * x + (r() - .5) * band * .22 + (r() > .86 ? (r() - .5) * band * .5 : 0))}`);
      }
    };
    edge(y0 - band * .16 - rise * .0, 1);
    edge(y0 + band * 1.16, -1);
    out.push('M' + pts.join('L') + 'Z');
  }
  return out;
}

const clip = (n, v) => { n.style.webkitClipPath = n.style.clipPath = v; };

const KINDS = {
  // white is torn off in four painted frames
  tear(from, to, at) {
    const w = innerWidth, h = Math.max(innerHeight, to.offsetHeight), s = strokes(w, h, 7, 11 + (at.to * 7));
    const order = [3, 1, 5, 0, 6, 2, 4], steps = [2, 4, 6];
    const smear = document.createElement('div');
    smear.className = 'smear' + (at.to < at.from ? ' is-back' : '');
    from.after(smear);
    const show = k => {
      clip(smear, `path("${order.slice(0, steps[k + 1] ?? 7).map(i => s[i]).join('')}")`);
      clip(to, k < 0 ? 'inset(50%)' : `path("${order.slice(0, steps[k]).map(i => s[i]).join('')}")`);
    };
    show(-1);
    const ids = [0, 1, 2].map(k => setTimeout(show, 42 * (k + 1), k));
    return { time: 168, stop() { ids.forEach(clearTimeout); smear.remove(); clip(to, ''); } };
  },

  // the picture stops, the sound sinks, one flat colour comes up
  flood(from, to, at) {
    const hold = at.hold * 1000;
    const a = to.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 300, delay: hold, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
    return { time: hold + 300, stop: () => a.cancel() };
  },

  dissolve: (from, to) => fade(to, 3000, 'cubic-bezier(.45,0,.4,1)'),
  soft: (from, to) => fade(to, 420, 'ease-out'),
};

function fade(to, duration, easing) {
  const a = to.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing, fill: 'both' });
  return { time: duration, stop: () => a.cancel() };
}

/** Runs a transition. The returned function finishes it at once. */
export function play(kind, from, to, at, done) {
  from.style.zIndex = 1; to.style.zIndex = 3;
  const t = still.matches ? fade(to, 200, 'linear') : KINDS[kind](from, to, at);
  let id = 0;
  const end = () => {
    clearTimeout(id);
    t.stop();
    from.style.zIndex = to.style.zIndex = '';
    done();
  };
  id = setTimeout(end, t.time);
  return end;
}
