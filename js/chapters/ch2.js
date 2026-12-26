import { $, el, glue, still, tall } from '../util.js';
import { hobbies, video } from '../content.js';
import { icon } from '../icons.js';
import { cover, lit, refraction } from '../glass.js';
import { sheet } from '../sheet.js';

const poster = src => src.replace(/\.mp4$/, '.jpg');

export function ch2(section, { sound, player }) {
  const stage = $('.stage', section), screen = $('.ch2-screen', section), film = $('video', screen), grid = $('.ch2-grid', section);
  const late = []; // pictures are asked for together with the chapter, not with the page
  let on = false, loaded = false;

  const picture = src => { const img = el('img', { alt: '', draggable: false }); late.push(() => img.src = src); return img; };
  const words = (h, text = h.note) => el('span', { className: 'card-words' }, el('b', { textContent: h.title }), ' ', el('small', { textContent: glue(text) }));
  const start = () => el('span', { className: 'play glass' }, icon('play'));

  const big = sheet();
  const cards = hobbies.map(h => {
    const node = lit(el('button', { type: 'button', className: `card card-${h.kind} glass is-pane press` }));
    node.setAttribute('aria-haspopup', 'dialog');
    if (h.kind === 'tile') node.append(icon(h.icon), words(h));
    if (h.kind === 'photo') node.append(el('span', { className: 'card-pic' }, picture(h.img)), words(h));
    if (h.kind === 'video') { node.append(el('span', { className: 'card-pic' }, picture(poster(h.video)), start()), words(h)); preview(node, h.video); }
    pull(node, () => h.kind === 'video' ? watch(h, node) : read(h, node));
    grid.append(el('li', { className: `is-${h.kind}` }, node));
    return node;
  });

  function read(h, from) {
    const pic = h.img && el('img', { src: h.img, alt: '', draggable: false });
    big.show({ from, kind: h.kind, label: h.title, content: [pic ? el('span', { className: 'card-pic' }, pic) : icon(h.icon), words(h, h.story)] });
  }
  function watch(h, from) {
    const clip = el('video', { controls: true, playsInline: true, src: h.video, poster: poster(h.video) });
    clip.addEventListener('loadedmetadata', () => clip.style.aspectRatio = `${clip.videoWidth} / ${clip.videoHeight}`);
    sound.lend(); film.pause();
    big.show({ from, kind: 'video', label: h.title, content: [el('b', { textContent: h.title }), clip], onclose() { clip.pause(); sound.takeBack(); if (on) roll(); } });
    clip.play().catch(() => {}); // the controls are there anyway
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) $('.sheet video')?.pause(); });

  function preview(node, src) { // silent, and only under a mouse: phones should not download a video for a card
    let clip = null;
    node.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || still.matches || big.open) return;
      if (!clip) { clip = el('video', { muted: true, loop: true, playsInline: true, src, disablePictureInPicture: true, tabIndex: -1 }); $('img', node).after(clip); }
      clip.play().then(() => node.classList.add('is-live'), () => {});
    });
    node.addEventListener('pointerleave', () => { clip?.pause(); node.classList.remove('is-live'); });
  }

  /** A card can be pulled out of its place like on a rubber band; it always goes back. */
  function pull(node, press) {
    let id = null, sx, sy, moved = false;
    const soft = d => Math.sign(d) * 210 * (1 - Math.exp(-Math.abs(d) / 210));
    node.addEventListener('pointerdown', e => { if (!e.button) { id = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; } });
    node.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved) {
        if (Math.hypot(dx, dy) < 8) return;
        moved = true; node.setPointerCapture(id); node.parentNode.classList.add('is-held');
      }
      node.style.translate = `${soft(dx).toFixed(1)}px ${soft(dy).toFixed(1)}px`;
    });
    const drop = e => {
      if (e.pointerId !== id) return;
      id = null;
      if (!moved) return;
      const from = node.style.translate;
      node.style.translate = '';
      if (still.matches) return node.parentNode.classList.remove('is-held');
      node.animate([{ translate: from }, { translate: '0 0' }], { duration: 720, easing: getComputedStyle(node).getPropertyValue('--spring') }).finished.then(() => node.parentNode.classList.remove('is-held'), () => {});
    };
    node.addEventListener('pointerup', drop);
    node.addEventListener('pointercancel', drop);
    node.addEventListener('click', e => { if (moved && e.detail) { moved = false; return; } press(); });
  }

  // the rims of the cards and of the player bend the film
  let frames = 0, counting = false;
  const first = el('img', { alt: '' }); // the poster, until the film runs
  const count = () => { frames++; counting = on; if (on) film.requestVideoFrameCallback(count); };
  const lens = refraction($('.lens', section), () => {
    const src = film.readyState > 1 && screen.classList.contains('is-rolling') ? film : first.naturalWidth ? first : null;
    if (!src) return;
    const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight;
    return { src, stamp: src === film ? film.requestVideoFrameCallback ? `f${frames}` : film.currentTime : src.src, at: cover(screen.clientWidth, screen.clientHeight, w, h) };
  }, () => [...cards.filter(c => c.style.visibility !== 'hidden'), player.glass]);

  function source() {
    const src = tall.matches ? video.tall : video.wide; // a phone gets its own framing
    first.src = poster(src);
    screen.style.backgroundImage = `url("${poster(src)}")`;
    if (navigator.connection?.saveData || still.matches || film.getAttribute('src') === src) return;
    screen.classList.remove('is-rolling');
    film.src = src; film.preload = 'auto'; film.load();
    if (on) roll();
  }
  const roll = () => film.src && film.play().then(() => {
    screen.classList.add('is-rolling');
    if (!counting && film.requestVideoFrameCallback) { counting = true; film.requestVideoFrameCallback(count); }
  }, () => {}); // iOS Low Power Mode refuses: the poster stays
  const preload = () => {
    if (loaded) return;
    loaded = true;
    source(); late.forEach(f => f());
  };
  tall.addEventListener('change', () => loaded && source());

  return {
    section, stage, preload,
    enter() {
      on = true; preload(); roll(); lens.start();
      if (still.matches) return;
      const ease = getComputedStyle(grid).getPropertyValue('--spring');
      cards.forEach((c, i) => c.animate([{ translate: `0 ${innerHeight * .75}px` }, { translate: '0 0' }], { duration: 820, delay: 90 + i * 55, easing: ease, fill: 'backwards' }));
    },
    leave() { on = false; big.drop(); film.pause(); lens.stop(); },
    progress(p) { grid.style.setProperty('--p', p.toFixed(3)); },
  };
}
