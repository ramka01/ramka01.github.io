import { $, el, clamp, seeded } from '../util.js';
import { frames, tracks } from '../content.js';
import { scribble } from '../scribble.js';

export function ch3(section, { sound, seek }) {
  const stage = $('.stage', section), stack = $('.ch3-stack', section), sheet = $('.ch3-sheet', section);
  const N = frames.length, r = seeded(41);
  let i = -1, on = false, p = 0, timer = 0, asked = false;

  const prints = frames.map((f, k) => {
    const li = el('li', {}, el('img', { alt: f.alt, draggable: false, width: 1500, height: 1000 }));
    li.style.setProperty('--r', `${((r() - .5) * 7).toFixed(2)}deg`);
    li.style.setProperty('--x', `${((r() - .5) * 5).toFixed(2)}%`);
    li.style.setProperty('--y', `${((r() - .5) * 5).toFixed(2)}%`);
    li.style.zIndex = N - k;
    stack.append(li);
    return li;
  });
  const mark = scribble('ring', 9);
  const cells = frames.map((f, k) => {
    const b = el('button', { type: 'button', onclick: () => at(k) }, el('img', { alt: '', draggable: false }));
    b.setAttribute('aria-label', `Кадр ${k + 1}: ${f.alt}`);
    sheet.append(b);
    return b;
  });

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
  }
  const mood = () => { // halfway through, or when the track breaks, day becomes night
    const cut = tracks[2].switchAt;
    stage.classList.toggle('is-night', p >= .5 || (cut && sound.index === 2 && sound.time >= cut));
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

  const preload = () => {
    if (asked) return;
    asked = true;
    frames.forEach((f, k) => { $('img', prints[k]).src = f.src; $('img', cells[k]).src = f.src; });
  };
  show(0);

  return {
    section, stage, preload,
    enter() { on = true; preload(); timer = setInterval(mood, 120); stage.classList.remove('is-set'); setTimeout(() => stage.classList.add('is-set'), 900); },
    leave() { on = false; clearInterval(timer); },
    progress(v) { p = v; show(Math.min(N - 1, Math.floor(v * N))); mood(); },
  };
}
