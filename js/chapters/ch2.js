import { $, $$, el, clamp, still, tall, seeded } from '../util.js';
import { hobbies, video } from '../content.js';
import { scribble } from '../scribble.js';

const FRAME = 1000 / 12; // everything here moves at 12 frames per second

/** Animate a pose through hard steps instead of smooth tweening. */
function stepTo(o, to, frames, ease = t => 1 - (1 - t) ** 3) {
  const from = { ...o.pose };
  Object.assign(o.pose, to);
  o.anim?.cancel();
  o.node.style.transform = css(o.pose);
  if (still.matches || !frames) return;
  const keys = [];
  for (let i = 1; i <= frames; i++) {
    const t = ease(i / frames), p = {};
    for (const k in from) p[k] = from[k] + (o.pose[k] - from[k]) * t;
    keys.push({ transform: css(p), easing: 'steps(1,end)' });
  }
  keys.push(keys.at(-1));
  o.anim = o.node.animate(keys, { duration: frames * FRAME });
}
const css = p => `translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.r.toFixed(2)}deg) scale(${p.s.toFixed(3)}) rotateY(${p.f.toFixed(1)}deg)`;

export function ch2(section) {
  const stage = $('.stage', section), table = $('.ch2-table', section), clipEl = $('video', section), screen = $('.ch2-screen', section), status = $('[role=status]', section), scrim = $('.ch2-scrim', section);
  let on = false, loaded = false, open = null, top = 1, openAt = 0;
  $('h2', section).append(scribble('line', 3));

  const rnd = seeded(77);
  const objs = hobbies.map((h, i) => {
    const node = el('button', { type: 'button', className: `obj obj-${h.kind}` },
      el('span', { className: 'obj-front' }, h.img ? el('img', { alt: '', draggable: false, loading: 'lazy', src: h.img }) : null, el('span', { className: 'obj-name', textContent: h.title })),
      el('span', { className: 'obj-back', textContent: h.story }));
    node.lastChild.setAttribute('aria-hidden', 'true');
    node.setAttribute('aria-expanded', 'false');
    node.style.setProperty('--torn', torn(rnd));
    const li = el('li', {}, node, scribble('ring', i + 2));
    table.append(li);
    const o = { h, i, node, li, pose: { x: 0, y: 0, r: 0, s: 1, f: 0 }, home: null, thrown: false, dx: 0, dy: 0 };
    hands(o);
    return o;
  });

  function torn(r) { // uneven painted edge
    const p = [], n = 7, j = () => r() * 1.7;
    for (let k = 0; k < n; k++) p.push([k / n * 100, j()]);
    for (let k = 0; k < n; k++) p.push([100 - j(), k / n * 100]);
    for (let k = 0; k < n; k++) p.push([100 - k / n * 100, 100 - j()]);
    for (let k = 0; k < n; k++) p.push([j(), 100 - k / n * 100]);
    return `polygon(${p.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`;
  }

  function place(o) {
    const [x, y, r] = o.h.at[tall.matches ? 'tall' : 'wide'], W = table.clientWidth, H = table.clientHeight;
    const w = o.node.offsetWidth / 2, h = o.node.offsetHeight / 2;
    return { x: clamp(x / 100 * W + o.dx, w * .7, W - w * .7), y: clamp(y / 100 * H + o.dy, h * .8, H - h * .7), r };
  }
  function settle(frames = 0) {
    for (const o of objs) {
      if (o === open) continue;
      const h = place(o);
      if (o.thrown) stepTo(o, { ...h, s: 1, f: 0 }, frames);
      else stepTo(o, { x: table.clientWidth * (h.x < table.clientWidth / 2 ? -.35 : 1.35), y: h.y + 160, r: h.r * 9, s: 1.25, f: 0 }, 0);
    }
  }

  function show(o) {
    if (open) hide(false);
    open = o; openAt = scrollY;
    const W = table.clientWidth, H = table.clientHeight, w = o.node.offsetWidth, h = o.node.offsetHeight;
    const s = Math.min(W * .84 / w, H * .62 / h, tall.matches ? 1.9 : 1.75);
    o.li.style.zIndex = 900;
    o.node.setAttribute('aria-expanded', 'true');
    stage.classList.add('is-open');
    stepTo(o, { x: W / 2, y: H * .45, r: -1.5, s, f: 180 }, 6);
    status.textContent = `${o.h.title}. ${o.h.story}`;
  }
  function hide(focus = true) {
    const o = open;
    if (!o) return;
    open = null;
    o.li.style.zIndex = ++top;
    o.node.setAttribute('aria-expanded', 'false');
    stage.classList.remove('is-open');
    status.textContent = '';
    stepTo(o, { ...place(o), s: 1, f: 0 }, 5);
    if (focus) o.node.focus({ preventScroll: true });
  }

  function hands(o) {
    let id = null, sx, sy, px, py, moved, vx = 0, vy = 0, last = 0;
    o.node.addEventListener('pointerdown', e => {
      if (open || e.button) return;
      id = e.pointerId; [sx, sy, px, py] = [e.clientX, e.clientY, o.pose.x, o.pose.y]; moved = false; vx = vy = 0; last = e.timeStamp;
    });
    o.node.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved) {
        if (Math.hypot(dx, dy) < 7) return;
        moved = true; o.node.setPointerCapture(id); o.li.style.zIndex = ++top; o.li.classList.add('is-held');
      }
      const nx = px + dx, ny = py + dy, dt = Math.max(8, e.timeStamp - last);
      vx = vx * .6 + (nx - o.pose.x) / dt * .4; vy = vy * .6 + (ny - o.pose.y) / dt * .4; last = e.timeStamp;
      stepTo(o, { x: nx, y: ny, r: clamp(vx * 7, -14, 14), s: 1.06 }, 0);
    });
    const drop = e => {
      if (e.pointerId !== id) return;
      id = null; o.li.classList.remove('is-held');
      if (!moved) return;
      if (e.timeStamp - last > 80) vx = vy = 0;
      const h = place({ ...o, dx: 0, dy: 0 }), [bx, by] = o.h.at[tall.matches ? 'tall' : 'wide'];
      o.dx = o.pose.x + vx * 190 - bx / 100 * table.clientWidth; o.dy = o.pose.y + vy * 190 - by / 100 * table.clientHeight;
      const t = place(o);
      o.dx = t.x - bx / 100 * table.clientWidth; o.dy = t.y - by / 100 * table.clientHeight;
      stepTo(o, { ...t, r: h.r + clamp(vx * 12, -16, 16), s: 1 }, 6);
    };
    o.node.addEventListener('pointerup', drop);
    o.node.addEventListener('pointercancel', drop);
    o.node.addEventListener('click', e => {
      if (moved && e.detail) { moved = false; return; }
      open === o ? hide() : show(o);
    });
    // a card reached by keyboard must be on the table
    o.node.addEventListener('focus', () => { if (!o.thrown) deal(o); });
  }

  function deal(o) { o.thrown = true; o.li.classList.add('is-dealt'); stepTo(o, { ...place(o), s: 1, f: 0 }, 5); }

  scrim.addEventListener('click', () => hide());
  addEventListener('keydown', e => { if (on && e.key === 'Escape') hide(); });
  new ResizeObserver(() => { if (table.clientWidth) { settle(); if (open) hide(false); } }).observe(table);

  function source() {
    const v = video[tall.matches ? 'tall' : 'wide'];
    screen.style.backgroundImage = `url("${v.poster}")`;
    if (navigator.connection?.saveData || still.matches) return;
    clipEl.src = v.src; clipEl.preload = 'auto'; clipEl.load();
    if (on) roll();
  }
  const roll = () => clipEl.src && clipEl.play().then(() => screen.classList.add('is-rolling'), () => {}); // iOS Low Power Mode refuses: the poster stays
  const preload = () => { if (!loaded) { loaded = true; source(); } };
  tall.addEventListener('change', () => loaded && source());

  return {
    section, stage, preload,
    enter() { on = true; preload(); settle(); roll(); },
    leave() { on = false; hide(false); clipEl.pause(); },
    freeze(kind) { if (kind === 'flood') clipEl.pause(); },
    progress(p) {
      const n = Math.floor(clamp((p - .06) / .62) * objs.length + .001);
      objs.forEach((o, i) => { if (i < n && !o.thrown) deal(o); });
      if (open && Math.abs(scrollY - openAt) > 90) hide(false);
    },
  };
}
