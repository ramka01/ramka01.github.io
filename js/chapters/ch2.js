import { $, el, clamp, still, tall, seeded } from '../util.js';
import { hobbies, video } from '../content.js';
import { doodle, margins } from '../doodle.js';
import { isStandIn } from '../stand-ins.js';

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

/** A video with sound, shown large. The chapter's music waits until it is closed. */
function theatre(sound, { opened, closed }) {
  const clip = el('video', { controls: true, playsInline: true, preload: 'none' });
  const shut = el('button', { type: 'button', className: 'theatre-close', textContent: 'Закрыть', onclick: () => box.close() });
  const box = el('dialog', { className: 'theatre' }, clip, shut);
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box) box.close(); }); // a tap beside the picture
  box.addEventListener('wheel', e => e.preventDefault(), { passive: false }); // the page must not travel to another chapter behind it
  box.addEventListener('close', () => { clip.pause(); clip.removeAttribute('src'); clip.load(); sound.takeBack(); closed(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clip.pause(); });
  return {
    show(h) {
      box.setAttribute('aria-label', h.title);
      clip.poster = poster(h.video); clip.src = h.video;
      sound.lend(); opened();
      box.showModal();
      clip.play().catch(() => {}); // the controls are there anyway
    },
    hide() { if (box.open) box.close(); },
  };
}
const poster = src => src.replace(/\.mp4$/, '.jpg');

/** One small tile of film grain, made here rather than downloaded. */
function grain(n = 150) {
  const c = el('canvas', { width: n, height: n }), x = c.getContext('2d'), d = x.createImageData(n, n), r = seeded(5);
  for (let i = 0; i < d.data.length; i += 4) { const v = r() - .5; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = v * v * 150; }
  x.putImageData(d, 0, 0);
  return c.toDataURL();
}

export function ch2(section, { sound }) {
  const stage = $('.stage', section), table = $('.ch2-table', section), clipEl = $('video', section), screen = $('.ch2-screen', section), status = $('[role=status]', section), scrim = $('.ch2-scrim', section);
  let on = false, loaded = false, open = null, top = 1, openAt = 0;
  $('h2', section).append(doodle('line', '', 3));
  $('.ch2-head p', section).append(doodle('arrow', '', 26));
  const edge = margins(['spiral', 'star', 'tiny', 'dots', 'spiral', 'loop', 'tiny', 'dots', 'tiny'], 11);
  screen.after(edge);
  const cinema = theatre(sound, { opened: () => clipEl.pause(), closed: () => { if (on) roll(); } });

  const rnd = seeded(77);
  const late = []; // pictures are asked for together with the chapter, not with the page
  const face = h => {
    if (h.kind === 'chalk') return doodle(h.draw, '', 21);
    if (h.kind === 'photo') { const img = el('img', { alt: '', draggable: false }); late.push(() => img.src = h.img); return img; }
    const clip = el('video', { muted: true, loop: true, playsInline: true, preload: 'none', disablePictureInPicture: true, tabIndex: -1 });
    late.push(() => clip.poster = poster(h.video));
    return el('span', { className: 'obj-clip' }, clip, doodle('play', '', 4));
  };
  const objs = hobbies.map((h, i) => {
    const node = el('button', { type: 'button', className: `obj obj-${h.kind}` },
      el('span', { className: 'obj-front' }, face(h), ' ', el('span', { className: 'obj-name', textContent: h.title })));
    if (h.kind === 'video') { node.setAttribute('aria-haspopup', 'dialog'); preview(node, h.video); }
    else {
      const back = el('span', { className: 'obj-back', textContent: h.story });
      back.setAttribute('aria-hidden', 'true');
      back.style.setProperty('--fs', Math.min(.125, Math.sqrt((h.kind === 'photo' ? .77 : .58) / h.story.length)).toFixed(3)); // short stories are written large
      node.append(' ', back);
      node.setAttribute('aria-expanded', 'false');
    }
    node.style.setProperty('--torn', torn(rnd));
    const li = el('li', {}, node);
    table.append(li);
    const o = { h, i, node, li, pose: { x: 0, y: 0, r: 0, s: 1, f: 0 }, home: null, thrown: false, dx: 0, dy: 0 };
    hands(o);
    return o;
  });

  function preview(node, src) { // silent, and only under a mouse: phones should not download a video for a card
    const v = $('video', node);
    node.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || still.matches || open) return;
      if (!v.src) v.src = src;
      v.play().then(() => node.classList.add('is-live'), () => {});
    });
    node.addEventListener('pointerleave', () => { v.pause(); node.classList.remove('is-live'); });
  }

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
      if (o.h.kind === 'video') return cinema.show(o.h);
      open === o ? hide() : show(o);
    });
    // a card reached by keyboard must be on the table
    o.node.addEventListener('focus', () => { if (!o.thrown) deal(o); });
  }

  function deal(o) { o.thrown = true; o.li.classList.add('is-dealt'); stepTo(o, { ...place(o), s: 1, f: 0 }, 5); }

  scrim.addEventListener('click', () => hide());
  addEventListener('keydown', e => { if (on && e.key === 'Escape') hide(); });
  new ResizeObserver(() => { if (table.clientWidth) { settle(); if (open) hide(false); } }).observe(table);

  async function source() {
    // a phone gets its own framing, unless only the wide video has been replaced by the real one
    const small = tall.matches && !(await isStandIn(video.tall) && !await isStandIn(video.wide)), src = small ? video.tall : video.wide;
    screen.style.backgroundImage = `url("${poster(src)}")`;
    if (navigator.connection?.saveData || still.matches || clipEl.getAttribute('src') === src) return;
    clipEl.src = src; clipEl.preload = 'auto'; clipEl.load();
    if (on) roll();
  }
  const roll = () => clipEl.src && clipEl.play().then(() => screen.classList.add('is-rolling'), () => {}); // iOS Low Power Mode refuses: the poster stays
  const preload = () => {
    if (loaded) return;
    loaded = true;
    source(); late.forEach(f => f());
    screen.style.setProperty('--grain', `url(${grain()})`);
  };
  tall.addEventListener('change', () => loaded && source());

  return {
    section, stage, preload,
    enter() { on = true; preload(); settle(); roll(); edge.classList.add('is-drawn'); },
    leave() { on = false; hide(false); cinema.hide(); clipEl.pause(); edge.classList.remove('is-drawn'); },
    progress(p) {
      const n = Math.floor(clamp((p - .06) / .62) * objs.length + .001);
      objs.forEach((o, i) => { if (i < n && !o.thrown) deal(o); });
      if (open && Math.abs(scrollY - openAt) > 90) hide(false);
    },
  };
}
