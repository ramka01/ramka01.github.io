import { $, el, still } from './util.js';

export function player(root, sound, chapters, go) {
  const toggle = $('.player-toggle', root), upper = $('.player-title', root), lower = $('.player-artist', root), glass = $('.player-glass', root);
  const ticks = chapters.map((c, i) => {
    const b = el('button', { type: 'button', title: c.name, onclick: () => go(i) }, el('span'));
    b.setAttribute('aria-label', c.name);
    return b;
  });
  $('.player-chapters', root).append(...ticks);
  toggle.addEventListener('click', () => sound.toggle());

  let shown = '';
  const draw = () => {
    const { state, track: { title, artist, href } } = sound, failed = state === 'error';
    root.dataset.state = state;
    if (state === 'locked') toggle.removeAttribute('aria-label');
    else toggle.setAttribute('aria-label', state === 'playing' ? 'Пауза' : 'Включить музыку');
    const name = failed ? 'Трек не загрузился' : title, key = `${state === 'locked'}${name}`;
    if (key === shown) return;
    shown = key;
    upper.replaceChildren(href && !failed ? el('a', { href, target: '_blank', rel: 'noopener', textContent: name, title: `Послушать целиком: ${artist}, ${name}` }) : name);
    lower.textContent = failed ? 'Нажми, чтобы повторить' : artist;
    // the next song slides in under the glass
    if (!still.matches) [upper, lower].forEach((n, i) => n.animate([{ opacity: 0, translate: '0 9px', filter: 'blur(5px)' }, { opacity: 1, translate: '0 0', filter: 'blur(0)' }], { duration: 460, delay: i * 50, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  };
  sound.addEventListener('change', draw);
  draw();

  return {
    chapter(i) {
      root.dataset.chapter = i + 1;
      ticks.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    },
    glass,
    rect: () => glass.getBoundingClientRect(),
    /** The hero lens lands here. */
    async catch() {
      glass.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07,1.12)', offset: .3 }, { transform: 'scale(.985)', offset: .65 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
    },
  };
}
