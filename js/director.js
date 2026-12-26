// Scroll decides which chapter is on. Crossing a boundary triggers a timed transition,
// it is never scrubbed by the scroll position.
import { clamp } from './util.js';
import { play } from './transitions.js';

const KINDS = ['tear', 'flood', 'dissolve'];

export class Director {
  index = -1;
  #stop = null; #y = 0; #t = 0; #raf = 0; #calm = 0;

  /** acts: [{ section, stage, enter, leave, preload, progress, freeze }] */
  constructor(acts, onChapter) {
    this.acts = acts;
    this.onChapter = onChapter;
    const ask = () => { this.#raf ||= requestAnimationFrame(() => { this.#raf = 0; this.#read(); }); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    this.#y = scrollY; this.#t = performance.now();
    this.#read();
  }

  #read() {
    const vh = innerHeight, y = scrollY, now = performance.now();
    const speed = Math.abs(y - this.#y) / vh / Math.max(16, now - this.#t) * 1000; // screens per second
    this.#y = y; this.#t = now;

    const top = i => this.acts[i].section.offsetTop;
    let i = 0;
    // a small dead zone keeps the chapter from flickering when scroll rests on a boundary
    this.acts.forEach((_, k) => { if (k && y + vh / 2 + (k <= this.index ? 24 : -24) >= top(k)) i = k; });
    if (i !== this.index) this.#change(i, speed);

    const s = this.acts[i].section;
    this.acts[i].progress?.(clamp((y - s.offsetTop) / Math.max(1, s.offsetHeight - vh)));
  }

  #change(to, speed) {
    const from = this.index;
    this.index = to;
    const a = this.acts[from], b = this.acts[to];
    this.#stop?.();
    this.#stop = null;
    this.acts.forEach((act, k) => { if (k !== from && k !== to && act.on) this.#off(act); });
    if (!b.on) { b.on = true; b.stage.classList.add('is-on'); b.enter?.(); }

    const fast = speed > 9 || Math.abs(to - from) > 1;
    const kind = !a ? 'none' : fast ? 'soft' : KINDS[Math.min(from, to)];
    const detail = { from, to, kind, hold: kind === 'flood' && to > from ? .42 : 0, fast };
    this.onChapter(detail);
    if (a) {
      if (to > from) a.freeze?.(kind);
      this.#stop = play(kind, a.stage, b.stage, detail, () => { this.#stop = null; this.#off(a); });
    }
    clearTimeout(this.#calm);
    this.#calm = setTimeout(() => { this.acts[to].preload?.(); this.acts[to + 1]?.preload?.(); }, a ? 700 : 3500);
  }

  #off(act) { act.on = false; act.stage.classList.remove('is-on'); act.leave?.(); }

  go(i) { scrollTo({ top: i ? this.acts[i].section.offsetTop + 2 : 0, behavior: 'instant' }); }

  /** Scroll to a point inside the current chapter, 0..1. */
  seek(p) {
    const s = this.acts[this.index].section;
    scrollTo({ top: s.offsetTop + p * (s.offsetHeight - innerHeight), behavior: 'instant' });
  }
}
