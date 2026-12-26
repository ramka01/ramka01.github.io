import { $, el, still, tall } from '../util.js';
import { about, social, video } from '../content.js';
import { icon } from '../icons.js';
import { cover, refraction } from '../glass.js';
import { cursor } from '../cursor.js';

const poster = src => src.replace(/\.mp4$/, '.jpg');

export function ch2(section, { player }) {
  const stage = $('.stage', section), screen = $('.ch2-screen', section), film = $('video', screen), words = $('.about', section);
  let on = false, loaded = false;

  const lines = about.map(textContent => el('p', { textContent }));
  const links = social.map(s => {
    const a = el('a', { className: 'glass', href: s.href, target: '_blank', rel: 'noopener noreferrer' }, icon(s.icon));
    a.setAttribute('aria-label', s.name);
    return a;
  });
  words.append(...lines, el('div', { className: 'social' }, ...links));
  const mouse = cursor(stage, $('.ch2-air', section), words);

  // the rim of the player bends the film
  let frames = 0, counting = false;
  const first = el('img', { alt: '' }); // the poster, until the film runs
  const count = () => { frames++; counting = on; if (on) film.requestVideoFrameCallback(count); };
  const lens = refraction($('.lens', section), () => {
    const src = film.readyState > 1 && screen.classList.contains('is-rolling') ? film : first.naturalWidth ? first : null;
    if (!src) return;
    const w = src.videoWidth || src.naturalWidth, h = src.videoHeight || src.naturalHeight;
    return { src, stamp: src === film ? film.requestVideoFrameCallback ? `f${frames}` : film.currentTime : src.src, at: cover(screen.clientWidth, screen.clientHeight, w, h) };
  }, () => [player.glass]);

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
    source();
  };
  tall.addEventListener('change', () => loaded && source());

  return {
    section, stage, preload,
    enter() {
      on = true; preload(); roll(); lens.start(); mouse.start();
      if (still.matches) return;
      const root = getComputedStyle(document.documentElement), soft = root.getPropertyValue('--soft'), spring = root.getPropertyValue('--spring');
      lines.forEach((n, i) => n.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 900, delay: 220 + i * 90, easing: soft, fill: 'backwards' }));
      links.forEach((n, i) => n.animate([{ scale: 0 }, { scale: 1 }], { duration: 700, delay: 620 + i * 80, easing: spring, fill: 'backwards' })); // no opacity here: it would switch the frost off
    },
    leave() { on = false; film.pause(); lens.stop(); mouse.stop(); },
  };
}
