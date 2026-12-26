// What the mouse does in chapter two: a ring with a dot in it, a soft light, dust that gets out of the way
// and a ripple under a click. Only for a real mouse and only when motion is welcome; otherwise nothing runs.
import { el, loop, still, clamp, lerp } from './util.js';

const fine = matchMedia('(hover: hover) and (pointer: fine)');
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ease = (dt, t) => 1 - Math.exp(-dt / t);
const TINTS = ['255,226,178', '214,186,255', '176,140,255'], REACH = 150; // warm, lilac, violet; how far the hand is felt, px

function spot(rgb, core) { // a round light, painted once
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(core, `rgba(${rgb},.42)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return c;
}

/** canvas: lies on the stage, under the words. words: the block that leans a little after the mouse. */
export function cursor(stage, canvas, words) {
  const x = canvas.getContext('2d'), ring = el('i', { className: 'cursor-ring' }), dot = el('i', { className: 'cursor-dot' });
  const node = el('div', { className: 'cursor is-away' }, ring, dot);
  node.setAttribute('aria-hidden', 'true');
  document.body.append(node);

  const at = { x: 0, y: 0, known: false }, hoop = { x: 0, y: 0 }, glow = { x: 0, y: 0, a: 0 }, lean = { x: 0, y: 0 }, was = { x: 0, y: 0 };
  let w = 0, h = 0, on = false, live = false, away = true, dust = [], rings = [], lights = null, halo = null;

  function size() {
    const k = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    x.setTransform(k, 0, 0, k, 0, 0);
  }
  function scatter() {
    lights ??= TINTS.map(t => spot(t, .16)); halo ??= spot('168,128,255', .34);
    dust = Array.from({ length: Math.round(clamp(w * h / 26000, 26, 72)) }, (_, i) => ({ x: rnd(0, w), y: rnd(0, h), vx: 0, vy: 0, r: i % 8 ? rnd(2.8, 6) : rnd(8, 13), a: i % 8 ? rnd(.5, .95) : rnd(.18, .32), l: i % 3, v: rnd(4, 11), t: rnd(0, 99) }));
  }

  function specks(t, dt, speed) {
    const push = 90 + Math.min(speed, 1600) * .75, slow = Math.exp(-dt * 1.7);
    for (const d of dust) {
      const dx = d.x - at.x, dy = d.y - at.y, far = Math.hypot(dx, dy) || 1;
      if (!away && far < REACH) { const f = (1 - far / REACH) ** 2 * push * dt * 5; d.vx += dx / far * f; d.vy += dy / far * f; }
      d.vx *= slow; d.vy *= slow;
      d.x += (d.vx + Math.sin(t * .34 + d.t) * d.v) * dt; d.y += (d.vy - d.v * .55 + Math.cos(t * .27 + d.t) * d.v * .5) * dt;
      if (d.x < -12) d.x = w + 10; else if (d.x > w + 12) d.x = -10;
      if (d.y < -12) d.y = h + 10; else if (d.y > h + 12) d.y = -10;
      x.globalAlpha = d.a * (.6 + .4 * Math.sin(t * .9 + d.t));
      x.drawImage(lights[d.l], d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
    }
  }
  function ripples(dt) {
    rings = rings.filter(r => (r.k += dt / .95) < 1);
    for (const r of rings) for (const lag of [0, .16]) {
      const k = clamp((r.k - lag) / (1 - lag));
      if (!k) continue;
      const out = 1 - (1 - k) ** 3, R = 8 + out * (lag ? 96 : 168), a = (1 - k) ** 1.6;
      x.beginPath(); x.arc(r.x, r.y, R, 0, TAU);
      x.globalAlpha = a * .05; x.fillStyle = '#d9c4ff'; x.fill();
      x.globalAlpha = a * (lag ? .26 : .5); x.strokeStyle = '#eadfff'; x.lineWidth = 1.6 - k; x.stroke();
    }
  }

  const run = loop((t, dt) => {
    const speed = Math.hypot(at.x - was.x, at.y - was.y) / Math.max(dt, .004), k = ease(dt, .085), g = ease(dt, .26), q = ease(dt, .3);
    was.x = at.x; was.y = at.y;
    hoop.x = lerp(hoop.x, at.x, k); hoop.y = lerp(hoop.y, at.y, k);
    glow.x = lerp(glow.x, at.x, g); glow.y = lerp(glow.y, at.y, g); glow.a = lerp(glow.a, away ? 0 : 1, g);
    lean.x = lerp(lean.x, away ? 0 : at.x / w * 2 - 1, q); lean.y = lerp(lean.y, away ? 0 : at.y / h * 2 - 1, q);
    dot.style.transform = `translate(${at.x}px,${at.y}px)`;
    ring.style.transform = `translate(${hoop.x.toFixed(2)}px,${hoop.y.toFixed(2)}px)`;
    words.style.translate = `${(lean.x * 9).toFixed(2)}px ${(lean.y * 6).toFixed(2)}px`;
    x.globalAlpha = 1; x.clearRect(0, 0, w, h);
    if (glow.a > .01) { x.globalAlpha = glow.a * .17; x.drawImage(halo, glow.x - 230, glow.y - 230, 460, 460); }
    specks(t, dt, speed); ripples(dt);
    x.globalAlpha = 1;
  });

  const show = () => document.documentElement.classList.toggle('has-cursor', live && at.known); // the system cursor goes only when ours has a place
  function update() {
    const want = on && fine.matches && !still.matches;
    if (want === live) return;
    live = want;
    if (live) { size(); scatter(); hoop.x = glow.x = was.x = at.x; hoop.y = glow.y = was.y = at.y; run.start(); }
    else { run.stop(); rings = []; words.style.translate = ''; x.clearRect(0, 0, w, h); node.classList.remove('is-over', 'is-down'); }
    show();
  }
  const leave = v => { away = v; node.classList.toggle('is-away', v); };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return leave(true);
    at.x = e.clientX; at.y = e.clientY;
    if (away) { hoop.x = glow.x = was.x = at.x; hoop.y = glow.y = was.y = at.y; leave(false); }
    if (!at.known) { at.known = true; show(); }
  }, { passive: true });
  document.addEventListener('pointerover', e => live && node.classList.toggle('is-over', !!e.target.closest?.('a, button')));
  document.documentElement.addEventListener('pointerleave', () => leave(true));
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') leave(true); else if (live) node.classList.add('is-down'); }); // a finger on a laptop screen gets no effects
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => node.classList.remove('is-down'));
  stage.addEventListener('click', e => { if (live && !away && !e.target.closest('a, button')) rings.push({ x: e.clientX, y: e.clientY, k: 0 }); });
  addEventListener('resize', () => { if (live && (canvas.clientWidth !== w || canvas.clientHeight !== h)) { size(); scatter(); } });
  for (const q of [fine, still]) q.addEventListener('change', update);

  return { start() { on = true; update(); }, stop() { on = false; update(); } };
}
