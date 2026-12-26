import { $, el, clamp, seeded, still } from '../util.js';
import { frames } from '../content.js';
import { doodle, margins } from '../doodle.js';

export function ch3(section, { seek }) {
  const stage = $('.stage', section), stack = $('.ch3-stack', section), sheet = $('.ch3-sheet', section), reel = el('div', { className: 'ch3-reel' });
  const N = frames.length, r = seeded(41);
  let i = -1, on = false, asked = false;

  // viewfinder corners, "35mm", a cross, stars and an arrow towards the prints
  const marks = margins(['corner', 'corner', 'corner', 'corner', 'mm35', 'arrow', 'cross', 'star', 'tiny', 'tiny'], 23);
  stage.prepend(marks);

  const prints = frames.map((f, k) => {
    const img = el('img', { alt: f.alt, draggable: false });
    const li = el('li', {}, img, ' ', el('p', {}, el('span', { textContent: f.caption }), ' ', el('small', { textContent: `${k + 1}/${N}` })));
    // a print keeps the proportions of its photo
    img.addEventListener('load', () => li.style.setProperty('--a', (img.naturalWidth / img.naturalHeight).toFixed(4)));
    li.style.setProperty('--r', `${((r() - .5) * 6).toFixed(2)}deg`);
    li.style.setProperty('--x', `${((r() - .5) * 5).toFixed(2)}%`);
    li.style.setProperty('--y', `${((r() - .5) * 3).toFixed(2)}%`);
    li.style.zIndex = N - k;
    stack.append(li);
    return li;
  });
  const mark = doodle('ring', '', 9);
  const cells = frames.map((f, k) => {
    const b = el('button', { type: 'button', onclick: () => at(k) }, el('img', { alt: '', draggable: false, width: 240, height: 320 }));
    b.setAttribute('aria-label', `Кадр ${k + 1}: ${f.caption}`);
    reel.append(b);
    return b;
  });
  sheet.append(reel);

  // scroll is the only source of truth: hands and the contact sheet just move it
  const at = k => seek((clamp(k, 0, N - 1) + .5) / N);

  function show(k) {
    if (k === i) return;
    i = k;
    prints.forEach((n, j) => {
      n.classList.toggle('is-gone', j < k);
      n.classList.toggle('is-top', j === k);
      n.classList.toggle('is-deep', j > k + 2);
      n.setAttribute('aria-hidden', j !== k);
      n.style.removeProperty('--drag');
    });
    cells.forEach((c, j) => j === k ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'));
    cells[k].append(mark);
    follow();
  }
  // on a phone the strip is one long row and keeps the current frame in the middle
  const follow = (behavior = on && !still.matches ? 'smooth' : 'instant') => {
    const c = cells[i];
    if (sheet.scrollWidth > sheet.clientWidth) sheet.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - sheet.clientWidth / 2, behavior });
  };

  let id = null, x0 = 0, dx = 0;
  stack.addEventListener('pointerdown', e => { if (!e.button) { id = e.pointerId; x0 = e.clientX; dx = 0; } });
  stack.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) { stack.setPointerCapture(id); prints[i].classList.add('is-held'); prints[i].style.setProperty('--drag', `${dx}px`); }
  });
  const drop = e => {
    if (e.pointerId !== id) return;
    id = null;
    const n = prints[i], far = Math.abs(dx) > Math.min(90, n.offsetWidth * .2);
    n.classList.remove('is-held');
    n.style.removeProperty('--drag');
    if (e.type === 'pointercancel') return;
    if (far) { n.style.setProperty('--out', dx < 0 ? -1 : 1); at(i + 1); }
    else if (Math.abs(dx) < 6) at(i === N - 1 ? 0 : i + 1);
  };
  stack.addEventListener('pointerup', drop);
  stack.addEventListener('pointercancel', drop);
  addEventListener('keydown', e => {
    if (!on || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight') at(i + 1);
    if (e.key === 'ArrowLeft') at(i - 1);
  });

  // the film strip and the first prints come early, the rest of the roll once the chapter opens
  const load = (from, to) => frames.slice(from, to).forEach((f, k) => { const img = $('img', prints[from + k]); if (!img.src) { img.style.backgroundImage = `url("${f.thumb}")`; img.src = f.src; } });
  const preload = () => {
    if (asked) return;
    asked = true;
    frames.forEach((f, k) => { $('img', cells[k]).src = f.thumb; });
    load(0, 3);
  };
  show(0);

  let set = 0;
  return {
    section, stage, preload,
    enter() {
      on = true; preload(); load(0, N);
      stage.classList.remove('is-set');
      set = setTimeout(() => { stage.classList.add('is-set'); marks.classList.add('is-drawn'); follow('instant'); }, 480);
    },
    leave() { on = false; clearTimeout(set); marks.classList.remove('is-drawn'); },
    progress(v) {
      show(Math.min(N - 1, Math.floor(v * N)));
      stage.style.setProperty('--dusk', clamp((v - .45) / .55).toFixed(3)); // the orange burns down towards the evening
    },
  };
}
