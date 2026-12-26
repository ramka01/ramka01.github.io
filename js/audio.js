// Two <audio> decks that take turns. Both are unlocked by the first tap, so later
// chapter changes may start sound without another gesture.
// iOS ignores element.volume, so fades run through Web Audio gain nodes.

const FADE = { tear: [.05, .02], flood: [.03, .05], dissolve: [3, 3], soft: [.6, .6] };
const wait = ms => new Promise(r => setTimeout(r, ms));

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
  #decks = []; #live = 0; #ctx = null; #run = 0; #resume = false; #keys = false;

  constructor(tracks) {
    super();
    this.tracks = tracks;
    this.#decks = [0, 1].map(() => {
      const a = new Audio();
      a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', '');
      return { a, src: '', gain: null, low: null };
    });
    document.addEventListener('visibilitychange', () => this.#visibility());
  }

  get track() { return this.tracks[this.index]; }
  get time() { return this.state === 'playing' ? this.#decks[this.#live].a.currentTime : 0; }

  #set(state) { this.state = state; this.dispatchEvent(new Event('change')); this.#session(); }

  /** Must be called synchronously inside a tap, click or key press. */
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.#ctx = new C();
      for (const d of this.#decks) {
        d.low = this.#ctx.createBiquadFilter(); d.low.type = 'lowpass'; d.low.frequency.value = 20000;
        d.gain = this.#ctx.createGain(); d.gain.gain.value = 0;
        this.#ctx.createMediaElementSource(d.a).connect(d.low).connect(d.gain).connect(this.#ctx.destination);
      }
      this.#ctx.resume();
    } catch { // no Web Audio: tracks still switch, only without fades
      for (const d of this.#decks) d.gain = d.low = null;
    }
    const spare = this.#decks[1 - this.#live];
    spare.a.src = silence(); spare.src = '';
    spare.a.play().then(() => { if (!spare.src) spare.a.pause(); }).catch(() => {});
    const d = this.#decks[this.#live];
    this.#load(d, this.index);
    this.#start(d, 1.2);
  }

  toggle() {
    if (this.state === 'locked') return this.unlock();
    if (this.state === 'playing') return this.pause();
    this.#ctx?.resume();
    const d = this.#decks[this.#live];
    if (this.state === 'error') d.src = '';
    this.#load(d, this.index);
    this.#start(d, .25);
  }

  pause() {
    const run = ++this.#run;
    this.#set('paused');
    for (const d of this.#decks) this.#ramp(d, 0, .18);
    setTimeout(() => { if (run === this.#run) this.#decks.forEach(d => d.a.pause()); }, this.#ctx ? 200 : 0);
  }

  /** Change to the track of another chapter. A paused player stays paused. */
  async go(index, kind = 'soft', hold = 0) {
    if (index === this.index) return;
    this.index = index;
    const run = ++this.#run;
    if (this.state !== 'playing') {
      this.dispatchEvent(new Event('change'));
      return;
    }
    const [out, inn] = FADE[kind];
    const old = this.#decks[this.#live], next = this.#decks[this.#live = 1 - this.#live];
    this.#ramp(next, 0, 0);
    this.#load(next, index);
    if (next.a.currentTime > .1) next.a.currentTime = 0;
    this.#set('playing');
    if (hold) { // muffle, then silence, then the new track
      this.#muffle(old, hold * .8);
      await wait(hold * 1000);
      if (run !== this.#run) return;
    }
    if (await this.#start(next, inn, run, () => this.#ramp(old, 0, out))) {
      await wait(out * 1000 + 60);
      if (this.#decks[this.#live] !== old) { old.a.pause(); this.#clear(old); if (run === this.#run) this.prepare(this.index + 1); }
    }
  }

  /** Put the next chapter's track on the idle deck. */
  prepare(index) {
    if (this.state !== 'playing' || !this.tracks[index]) return;
    const d = this.#decks[1 - this.#live];
    if (d.a.paused || !d.src) this.#load(d, index);
  }

  #load(d, index) {
    const { src } = this.tracks[index];
    if (d.src !== src) { d.src = src; d.a.src = src; } else if (d !== this.#decks[this.#live] || d.a.ended) d.a.currentTime = 0;
  }

  async #start(d, fade, run = ++this.#run, onSound) {
    this.#clear(d);
    try {
      if (this.state !== 'playing') this.#set('playing');
      await d.a.play();
      if (run !== this.#run) { if (d !== this.#decks[this.#live] || this.state !== 'playing') d.a.pause(); return false; }
      onSound?.();
      this.#ramp(d, 1, fade);
      if (!onSound) this.#rest(d);
      if (d === this.#decks[this.#live] && !onSound) setTimeout(() => run === this.#run && this.prepare(this.index + 1), 1500);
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
    const other = this.#decks.find(x => x !== d);
    if (!other.src) return; // still being unlocked
    this.#ramp(other, 0, 0);
    other.a.pause();
  }

  #ramp(d, to, sec) {
    if (!d.gain) { d.a.volume = to; return; }
    const g = d.gain.gain, t = this.#ctx.currentTime, v = g.value;
    g.cancelScheduledValues(t);
    if (!sec) return void g.setValueAtTime(to, t);
    g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + sec);
  }

  #muffle(d, sec) {
    if (!d.low) return;
    const f = d.low.frequency, t = this.#ctx.currentTime;
    f.cancelScheduledValues(t); f.setValueAtTime(9000, t); f.exponentialRampToValueAtTime(180, t + sec);
  }

  #clear(d) {
    if (!d.low) return;
    const f = d.low.frequency, t = this.#ctx.currentTime;
    f.cancelScheduledValues(t); f.setValueAtTime(20000, t);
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
    const t = this.track;
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${t.title} ${t.href ? t.note : ''}`.trim(), artist: 'Рамазан' });
    navigator.mediaSession.playbackState = this.state === 'playing' ? 'playing' : 'paused';
    if (this.#keys) return;
    this.#keys = true;
    navigator.mediaSession.setActionHandler('play', () => this.state !== 'playing' && this.toggle());
    navigator.mediaSession.setActionHandler('pause', () => this.state === 'playing' && this.pause());
  }
}
