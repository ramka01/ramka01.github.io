import { $, el } from './util.js';

export function player(root, sound, chapters, go) {
  const toggle = $('.player-toggle', root), upper = $('.player-artist', root), lower = $('.player-title', root);
  const ticks = chapters.map((c, i) => {
    const b = el('button', { type: 'button', title: c.name, onclick: () => go(i) }, el('span'));
    b.setAttribute('aria-label', c.name);
    return b;
  });
  $('.player-chapters', root).append(...ticks);
  toggle.addEventListener('click', () => sound.toggle());

  const draw = () => {
    const { state, track: { title, artist, href, sketch } } = sound, name = title || artist;
    root.dataset.state = state;
    if (state === 'locked') toggle.removeAttribute('aria-label');
    else toggle.setAttribute('aria-label', state === 'playing' ? 'Пауза' : 'Включить музыку');
    const failed = state === 'error';
    upper.textContent = failed ? 'Трек не загрузился' : sketch ? 'Набросок в духе' : title ? artist : '';
    lower.replaceChildren(failed ? 'Нажми, чтобы повторить' : href
      ? el('a', { href, target: '_blank', rel: 'noopener', textContent: name, title: `Послушать целиком: ${name}` })
      : name);
  };
  sound.addEventListener('change', draw);
  draw();

  return {
    chapter(i) {
      root.dataset.chapter = i + 1;
      ticks.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    },
    rect: () => $('.player-glass', root).getBoundingClientRect(),
    /** The hero lens lands here. */
    async catch() {
      $('.player-glass', root).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07,1.12)', offset: .3 }, { transform: 'scale(.985)', offset: .65 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
    },
  };
}
