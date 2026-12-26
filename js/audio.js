// Two <audio> decks that take turns. Both are unlocked by the first tap, so later chapter changes
// may start sound without another gesture. iOS ignores element.volume, so every fade runs through
// Web Audio gain nodes; a low-pass filter dulls the track that is leaving.
import { isStandIn } from './stand-ins.js';

const CROSS = 2.8;                 // seconds, every change of chapter
const OPEN = 20000, DULL = 900;    // Hz: filter out of the way, and where a leaving track ends up
const wait = sec => new Promise(r => setTimeout(r, sec * 1000));

const rise = (a, b) => k => a + (b - a) * Math.sin(k * Math.PI / 2);  // the two together keep
const fall = (a, b) => k => b + (a - b) * Math.cos(k * Math.PI / 2);  // the loudness even
const slide = (a, b) => k => a * (b / a) ** k;                        // frequencies move by ratio

/** An AudioParam that can be turned round halfway. Browsers disagree on what .value says in the
 *  middle of a ramp, so the current value is worked out from the plan instead. */
class Knob {
  #plan = null;
  constructor(ctx, param, value) { this.ctx = ctx; this.param = param; this.set(value); }
  get now() {
    const { t, sec, f } = this.#plan;
    return f(sec ? Math.min(1, Math.max(0, (this.ctx.currentTime - t) / sec)) : 1);
  }
  set(v) {
    const t = this.ctx.currentTime;
    this.param.cancelScheduledValues(t); this.param.setValueAtTime(v, t);
    this.#plan = { t, sec: 0, f: () => v };
  }
  glide(to, sec, curve) {
    const t = this.ctx.currentTime, from = this.now, f = curve(from, to), n = 24;
    this.param.cancelScheduledValues(t); this.param.setValueAtTime(from, t);
    for (let i = 1; i <= n; i++) this.param.linearRampToValueAtTime(f(i / n), t + sec * i / n);
    this.#plan = { t, sec, f };
  }
}

function silence() { // a very short silent WAV
  const n = 400, b = new DataView(new ArrayBuffer(44 + n));
  const s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); s(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

export class Soundtrack extends EventTarget {
  state = 'locked'; // locked | playing | paused | error
  index = 0;
  #decks = []; #live = null; #ctx = null; #run = 0; #resume = false; #lent = false; #keys = false;

  constructor(tracks) {
    super();
    this.tracks = tracks;
    this.#decks = [0, 1].map(() => {
      const a = new Audio();
      a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', '');
      return { a, src: '', gain: null, low: null };
    });
    this.#live = this.#decks[0];
    document.addEventListener('visibilitychange', () => this.#visibility());
    // asked after the page has loaded, so it never competes with the first picture
    addEventListener('load', () => tracks.forEach(t => isStandIn(t.src).then(yes => { if (yes) { t.sketch = true; this.#tell(); } })));
  }

  get track() { return this.tracks[this.index]; }
  #other(d) { return this.#decks.find(x => x !== d); }
  #tell() { this.dispatchEvent(new Event('change')); }
  #set(state) { this.state = state; this.#tell(); this.#session(); }

  /** Must be called synchronously inside a tap, click or key press. */
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    try {
      const ctx = this.#ctx = new (window.AudioContext || window.webkitAudioContext)();
      for (const d of this.#decks) {
        const low = ctx.createBiquadFilter(), gain = ctx.createGain();
        low.type = 'lowpass';
        d.low = new Knob(ctx, low.frequency, OPEN); d.gain = new Knob(ctx, gain.gain, 0);
        ctx.createMediaElementSource(d.a).connect(low).connect(gain).connect(ctx.destination);
      }
      ctx.resume();
    } catch { // no Web Audio: tracks still change with the chapters, only without fades
      this.#ctx = null;
      for (const d of this.#decks) d.gain = d.low = null;
    }
    const spare = this.#other(this.#live);
    spare.a.src = silence();
    spare.a.play().then(() => { if (!spare.src) spare.a.pause(); }).catch(() => {});
    this.#load(this.#live, this.index);
    this.#start(this.#live, 1.2, ++this.#run);
  }

  toggle() {
    if (this.state === 'locked') return this.unlock();
    if (this.state === 'playing') return this.pause();
    this.#ctx?.resume();
    if (this.state === 'error') this.#live.src = '';
    this.#load(this.#live, this.index);
    this.#start(this.#live, .3, ++this.#run);
  }

  pause() {
    const run = ++this.#run;
    this.#set('paused');
    for (const d of this.#decks) d.gain?.glide(0, .18, fall);
    setTimeout(() => { if (run === this.#run) this.#decks.forEach(d => d.a.pause()); }, this.#ctx ? 200 : 0);
  }

  /** A video with sound asks for silence. The music comes back only if it was playing. */
  lend() { this.#lent = this.state === 'playing'; if (this.#lent) this.pause(); }
  takeBack() { if (this.#lent && this.state === 'paused') this.toggle(); this.#lent = false; }

  /** Cross over to the track of another chapter. A paused player stays paused. */
  async go(index) {
    if (index === this.index) return;
    this.index = index;
    const run = ++this.#run;
    if (this.state === 'locked' || this.state === 'paused') return this.#tell();
    const sounding = d => !!d.src && !d.a.paused, level = d => sounding(d) ? d.gain?.now ?? 1 : 0;
    // turned back in the middle of a change: that deck is still playing, so it simply comes up again.
    // Otherwise the new track takes the quieter deck
    const same = this.#decks.find(d => sounding(d) && d.src === this.track.src);
    const next = same ?? (level(this.#decks[0]) < level(this.#decks[1]) ? this.#decks[0] : this.#decks[1]);
    this.#live = next;
    this.#set('playing');
    if (!same) {
      if (level(next) > .02 && next.gain) {
        next.gain.glide(0, .08, fall);
        await wait(.09);
        if (run !== this.#run) return;
      }
      next.gain?.set(0); next.low?.set(OPEN);
      this.#load(next, index);
    }
    const old = this.#other(next);
    if (await this.#start(next, CROSS, run, old)) {
      await wait(this.#ctx ? CROSS + .1 : 0);
      if (this.#live !== old && this.state === 'playing' && !old.a.paused) { old.a.pause(); old.low?.set(OPEN); }
      if (run === this.#run) this.prepare(this.index + 1);
    }
  }

  /** Put the next chapter's track on the idle deck. */
  prepare(index) {
    const d = this.#other(this.#live);
    if (this.state === 'playing' && this.tracks[index] && (d.a.paused || !d.src)) this.#load(d, index);
  }

  #load(d, index) {
    const { src } = this.tracks[index];
    if (d.src !== src) { d.src = src; d.a.src = src; } else if (d !== this.#live || d.a.ended) d.a.currentTime = 0;
  }

  /** Bring a deck up. With `old` the other one leaves at the same pace, otherwise it just stops. */
  async #start(d, sec, run, old) {
    try {
      if (this.state !== 'playing') this.#set('playing');
      await d.a.play();
      if (run !== this.#run) { if (d !== this.#live || this.state !== 'playing') d.a.pause(); return false; }
      d.low?.glide(OPEN, .5, slide);
      d.gain ? d.gain.glide(1, sec, rise) : d.a.volume = 1;
      if (old) { old.gain?.glide(0, sec, fall); old.low?.glide(DULL, sec, slide); }
      else { this.#rest(d); setTimeout(() => run === this.#run && this.prepare(this.index + 1), 1500); }
      return true;
    } catch (e) {
      if (run !== this.#run || e.name === 'AbortError') return false;
      this.#rest(d);
      this.#set(e.name === 'NotAllowedError' ? 'paused' : 'error');
      return false;
    }
  }

  /** Silence and stop the other deck. */
  #rest(d) {
    const other = this.#other(d);
    if (!other.src) return; // still being unlocked
    other.gain?.set(0);
    other.a.pause();
  }

  #visibility() {
    if (document.hidden) {
      this.#resume = this.state === 'playing';
      if (this.#resume) this.pause();
    } else if (this.#resume) {
      this.#resume = false;
      this.toggle();
    }
  }

  #session() {
    if (!('mediaSession' in navigator)) return;
    const { title, artist, sketch } = this.track;
    navigator.mediaSession.metadata = new MediaMetadata(sketch ? { title: `Набросок в духе ${title || artist}`, artist: 'ramka01' } : { title: title || artist, artist });
    navigator.mediaSession.playbackState = this.state === 'playing' ? 'playing' : 'paused';
    if (this.#keys) return;
    this.#keys = true;
    navigator.mediaSession.setActionHandler('play', () => this.state !== 'playing' && this.toggle());
    navigator.mediaSession.setActionHandler('pause', () => this.state === 'playing' && this.pause());
  }
}
