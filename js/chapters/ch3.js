import { $, clamp, el, glue, still, tall } from '../util.js';
import { frames, scene } from '../content.js';
import { refraction } from '../glass.js';
import { air } from '../air.js';

export function ch3(section, { seek, player }) {
  const stage = $('.stage', section), stack = $('.ch3-stack', section), film = $('.ch3-film', section), art = $('.ch3-scene img', section);
  const N = frames.length, phone = matchMedia('(max-aspect-ratio: 1/1)');
  const lead = () => phone.matches ? .075 : 0; // on a phone the painting is alone first, then the photos rise over it
  let i = -1, on = false, asked = false;

  const ratio = img => (img.naturalWidth / img.naturalHeight || .75).toFixed(4);
  const prints = frames.map((f, k) => {
    const img = el('img', { alt: f.alt, draggable: false });
    const li = el('li', { className: 'print glass is-pane' }, img, ' ', el('p', {}, el('span', { textContent: glue(f.caption) }), ' ', el('small', { textContent: `${k + 1}/${N}` })));
    // a print keeps the proportions of its photo
    img.addEventListener('load', () => { li.style.setProperty('--a', ratio(img)); if (k === i) stack.style.setProperty('--top', ratio(img)); });
    li.style.zIndex = N - k;
    stack.append(li);
    return li;
  });
  const cells = frames.map((f, k) => {
    const b = el('button', { type: 'button' }, el('img', { alt: '', draggable: false, width: 240, height: 320 }));
    b.setAttribute('aria-label', `Кадр ${k + 1}: ${f.caption}`);
    b.addEventListener('click', e => { if (!e.detail) at(k); }); // keyboard; fingers and mice are handled below
    film.append(b);
    return b;
  });

  // scroll is the only source of truth: hands and the film just move it
  const at = k => seek(lead() + (clamp(k, 0, N - 1) + .5) / N * (1 - lead()));

  function show(k) {
    if (k === i) return;
    i = k;
    prints.forEach((n, j) => {
      n.classList.toggle('is-gone', j < k);
      n.style.setProperty('--deep', clamp(j - k, 0, 3));
      n.setAttribute('aria-hidden', j !== k);
      n.style.removeProperty('--drag');
    });
    stack.style.setProperty('--top', ratio($('img', prints[k])));
    cells.forEach((c, j) => j === k ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'));
  }

  // the top print follows the hand and flies off, or springs back
  let id = null, x0 = 0, dx = 0, t0 = 0;
  stack.addEventListener('pointerdown', e => { if (!e.button) { id = e.pointerId; x0 = e.clientX; dx = 0; t0 = e.timeStamp; } });
  stack.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) { stack.setPointerCapture(id); prints[i].classList.add('is-held'); prints[i].style.setProperty('--drag', `${dx}px`); }
  });
  const drop = e => {
    if (e.pointerId !== id) return;
    id = null;
    const n = prints[i], far = Math.abs(dx) > Math.min(90, n.offsetWidth * .25) || Math.abs(dx) > 24 && Math.abs(dx) / (e.timeStamp - t0) > .5;
    n.classList.remove('is-held');
    n.style.removeProperty('--drag');
    if (e.type === 'pointercancel') return;
    if (far) { n.style.setProperty('--out', dx < 0 ? -1 : 1); at(i + 1); }
    else if (Math.abs(dx) < 6) at(i === N - 1 ? 0 : i + 1);
  };
  stack.addEventListener('pointerup', drop);
  stack.addEventListener('pointercancel', drop);

  // the film is scrubbed like the strip under a photo on an iPhone
  let scrub = null;
  const under = x => {
    const c = cells.map(c => c.getBoundingClientRect());
    return c.reduce((best, r, k) => Math.abs(r.left + r.width / 2 - x) < Math.abs(c[best].left + c[best].width / 2 - x) ? k : best, 0);
  };
  film.addEventListener('pointerdown', e => { if (!e.button) { scrub = e.pointerId; film.setPointerCapture(scrub); at(under(e.clientX)); } });
  film.addEventListener('pointermove', e => { if (e.pointerId === scrub) { const k = under(e.clientX); if (k !== i) at(k); } });
  for (const n of ['pointerup', 'pointercancel']) film.addEventListener(n, () => { scrub = null; });

  addEventListener('keydown', e => {
    if (!on || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight') at(i + 1);
    if (e.key === 'ArrowLeft') at(i - 1);
  });

  // the painting, the film strip and the first prints come early, the rest of the roll once the chapter opens
  const load = (from, to) => frames.slice(from, to).forEach((f, k) => { const img = $('img', prints[from + k]); if (!img.src) { img.style.backgroundImage = `url("${f.thumb}")`; img.src = f.src; } });
  const paint = () => { art.src = tall.matches ? scene.tall : scene.wide; };
  const preload = () => {
    if (asked) return;
    asked = true;
    paint();
    frames.forEach((f, k) => { $('img', cells[k]).src = f.thumb; });
    load(0, 3);
  };
  tall.addEventListener('change', () => asked && paint());
  show(0);

  const lens = refraction($('.lens', section), () => {
    if (!art.complete || !art.naturalWidth) return;
    const r = art.getBoundingClientRect();
    return { src: art, stamp: art.src, at: [r.left, r.top, r.width, r.height] };
  }, () => [prints[i], film, player.glass]);
  const sky = air($('.ch3-air', section), () => [$('.ch3-head', section), prints[i], film]);
  addEventListener('resize', () => on && sky.resize());

  let set = 0;
  return {
    section, stage, preload,
    enter() {
      on = true; preload(); load(0, N);
      lens.start(); sky.start();
      stage.classList.remove('is-set');
      set = setTimeout(() => stage.classList.add('is-set'), 380);
    },
    leave() { on = false; clearTimeout(set); lens.stop(); sky.stop(); },
    progress(v) {
      const p = clamp((v - lead()) / (1 - lead()));
      stage.classList.toggle('is-open', v >= lead());
      show(Math.min(N - 1, Math.floor(p * N)));
      stage.classList.toggle('is-late', i > 5); // by now the hint has done its work
      stage.style.setProperty('--dusk', clamp((p - .4) / .6).toFixed(3)); // the sun goes down as the roll runs out
    },
  };
}
