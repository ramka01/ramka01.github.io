import { still, seeded, HORIZON } from './util.js';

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

  // one flat colour comes up
  flood(from, to) {
    const a = to.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 340, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
    return { time: 340, stop: () => a.cancel() };
  },

  // the orange day closes into a sun and goes down behind the water; on the way back it rises
  sunset(from, to, at) {
    const back = at.to < at.from, w = innerWidth, h = Math.max(innerHeight, to.offsetHeight), time = back ? 2400 : 3000;
    const x = w / 2, r = Math.min(w, h) * .105, sea = h * (1 - HORIZON), top = sea - r * 2.5, all = Math.hypot(x, Math.max(top, h - top)) + 4;
    const sky = document.createElement('div'), sun = document.createElement('div');
    sky.className = 'sunset'; sun.className = 'sunset-sun';
    sky.append(sun);
    (back ? to : from).after(sky);
    const o = { duration: time, fill: 'both', direction: back ? 'reverse' : 'normal' }, c = (rad, y) => `circle(${rad.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    const runs = [
      sky.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1 }], o),
      sky.animate([{ clipPath: 'inset(0)', easing: 'step-end' }, { clipPath: `inset(0 0 ${(h - sea).toFixed(1)}px)`, offset: .54 }, { clipPath: `inset(0 0 ${(h - sea).toFixed(1)}px)` }], o),
      sun.animate([{ clipPath: c(all, top) }, { clipPath: c(all, top), offset: .13, easing: 'cubic-bezier(.55,0,.15,1)' }, { clipPath: c(r, top), offset: .54, easing: 'cubic-bezier(.5,0,.75,.8)' }, { clipPath: c(r, sea + r + 2) }], o),
      sun.animate([{ backgroundColor: '#dd4f0a' }, { backgroundColor: '#e2580f', offset: .5 }, { backgroundColor: '#d9512c' }], o),
      // the evening waits behind the orange until it is opaque, and its words wait for the sun to clear the sky
      to.animate([{ opacity: 0, easing: 'step-end' }, { opacity: 1, offset: back ? .88 : .12 }, { opacity: 1 }], { duration: time, fill: 'both' }),
      (back ? from : to).querySelector('.safe').animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], o),
    ];
    return { time, stop() { runs.forEach(a => a.cancel()); sky.remove(); } };
  },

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
