// The air over the sunflowers: a few bees and a little golden dust, on one canvas behind the glass.
// A bee picks a place in the sky, steers towards it in a curve, hovers there and thinks of another one.
import { loop, still, clamp, lerp } from './util.js';

const SHEET = 'assets/img/bee.webp', W = 200, H = 207, POSES = 6; // one painted bee looking left, six positions of the wings
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);

/** keepClear(): elements the bees should fly around, never across. */
export function air(canvas, keepClear) {
  const x = canvas.getContext('2d'), sheet = new Image();
  let bees = [], dust = [], mote = null, w = 0, h = 0, walls = [], look = 0;

  function size() {
    const k = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    x.setTransform(k, 0, 0, k, 0, 0);
  }
  function people() {
    const small = Math.min(w, h) < 560, sizes = small ? [22, 28, 38, 60] : [24, 30, 42, 58, 94];
    bees = sizes.map((s, i) => {
      const left = i % 2 === 0;
      return { s, x: left ? -s - rnd(0, 120) : w + s + rnd(0, 120), y: h * rnd(.12, .5), vx: 0, vy: 0, to: null, rest: 0, turn: left ? -1 : 1, lean: 0, beat: rnd(0, POSES), t: rnd(0, 99), pace: rnd(.85, 1.15) };
    });
    dust = Array.from({ length: small ? 22 : 40 }, (_, i) => ({ x: rnd(0, w), y: rnd(.2, 1) * h, r: i % 9 ? rnd(1, 2.6) : rnd(9, 18), a: i % 9 ? rnd(.35, .95) : rnd(.08, .15), v: rnd(4, 13), t: rnd(0, 99) }));
    if (mote) return;
    mote = document.createElement('canvas'); mote.width = mote.height = 48;
    const m = mote.getContext('2d'), g = m.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,244,196,1)'); g.addColorStop(.28, 'rgba(255,222,120,.75)'); g.addColorStop(1, 'rgba(255,196,60,0)');
    m.fillStyle = g; m.fillRect(0, 0, 48, 48);
  }
  const inside = (px, py, pad) => walls.find(b => px > b.left - pad && px < b.right + pad && py > b.top - pad && py < b.bottom + pad);

  const open = (b, tx, ty) => ![.25, .5, .75, 1].some(k => inside(lerp(b.x, tx, k), lerp(b.y, ty, k), b.s * .7));
  function think(b) { // somewhere else in the open sky, not across the whole picture and with nothing in the way
    for (let n = 0; n < 24; n++) {
      const tx = rnd(.03, .97) * w, ty = rnd(.05, .62) * h, far = Math.hypot(tx - b.x, ty - b.y);
      if (far > w * .12 && far < w * .6 + 160 && open(b, tx, ty)) return { x: tx, y: ty };
    }
    return { x: clamp(b.x, b.s, w - b.s), y: rnd(.05, .11) * h }; // boxed in: up, the sky is always there
  }
  function fly(b, dt) {
    b.t += dt;
    if (!b.to) { b.rest -= dt; if (b.rest <= 0) b.to = think(b); }
    const top = (16 + b.s * .62) * b.pace; // the near ones look faster
    let ax = 0, ay = 0;
    if (b.to) {
      const dx = b.to.x - b.x, dy = b.to.y - b.y, far = Math.hypot(dx, dy);
      if (far < 26) { b.to = null; b.rest = rnd(.8, 3.4); }
      else {
        const v = top * clamp(far / 90, .25, 1), bend = Math.sin(b.t * .55 + b.s) * .55; // never straight at it
        const c = Math.cos(bend), s = Math.sin(bend);
        ax = (dx * c - dy * s) / far * v - b.vx; ay = (dx * s + dy * c) / far * v - b.vy;
      }
    } else { ax = -b.vx; ay = -b.vy; }
    const wall = inside(b.x, b.y, b.s * .7);
    if (wall) { // round the glass and the words, by the nearest way that stays in the picture
      const [, qx, qy] = [[b.x - wall.left, -1, 0, wall.left > b.s * 1.5], [wall.right - b.x, 1, 0, wall.right < w - b.s * 1.5], [b.y - wall.top, 0, -1, true], [wall.bottom - b.y, 0, 1, wall.bottom < h * .55]].filter(v => v[3]).sort((p, q) => p[0] - q[0])[0];
      ax += qx * top * 2.4; ay += qy * top * 2.4;
    }
    b.vx += ax * dt * 1.5; b.vy += ay * dt * 1.5;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (Math.abs(b.vx) > 5) b.face = -Math.sign(b.vx);
    b.turn = lerp(b.turn, b.face ?? b.turn, 1 - Math.exp(-dt * 7));
    b.lean = lerp(b.lean, clamp(b.vy / 160, -.3, .3) * -Math.sign(b.turn), 1 - Math.exp(-dt * 4));
    b.beat = (b.beat + dt * 44) % POSES;
  }
  function draw(b) {
    const k = b.s / W, y = b.y + Math.sin(b.t * 2.3) * b.s * .055 + Math.sin(b.t * 5.1 + 1) * b.s * .02;
    x.save();
    x.translate(b.x, y); x.scale(Math.abs(b.turn) < .12 ? .12 * (Math.sign(b.turn) || 1) : b.turn, 1); x.rotate(b.lean);
    x.drawImage(sheet, Math.floor(b.beat) * W, 0, W, H, -W * k / 2, -H * k * .56, W * k, H * k);
    x.restore();
  }
  function motes(t, dt) {
    for (const d of dust) {
      d.x += (d.v * .8 + Math.sin(t * .5 + d.t) * 5) * dt; d.y -= (d.v * .55 + Math.sin(t * .8 + d.t) * 3) * dt;
      if (d.x > w + 20) d.x = -20;
      if (d.y < h * .16) { d.y = h * rnd(.8, 1.05); d.x = rnd(0, w); }
      x.globalAlpha = d.a * (.55 + .45 * Math.sin(t * 1.1 + d.t)) * clamp((d.y / h - .16) / .2);
      const s = d.r * 4;
      x.drawImage(mote, d.x - s / 2, d.y - s / 2, s, s);
    }
    x.globalAlpha = 1;
  }
  const run = loop((t, dt) => {
    if (t - look > .4) { look = t; walls = keepClear().map(n => n.getBoundingClientRect()).filter(b => b.width); }
    x.clearRect(0, 0, w, h);
    motes(t, dt);
    for (const b of bees) { fly(b, dt); if (sheet.naturalWidth) draw(b); }
  });

  return {
    start() {
      if (!sheet.src) sheet.src = SHEET;
      size(); people();
      if (!still.matches) return run.start();
      // nothing moves: three of them just hang in the free sky, on phones to the right of the heading
      const places = w < h || h < 560 ? [[.64, .07], [.9, .32], [.8, .12]] : [[.36, .13], [.46, .3], [.62, .09]];
      const pose = () => { x.clearRect(0, 0, w, h); bees.slice(-3).forEach((b, i) => { Object.assign(b, { x: w * places[i][0], y: h * places[i][1], turn: 1, beat: i }); draw(b); }); };
      sheet.decode().then(pose, () => {});
    },
    stop() { run.stop(); },
    resize() { if (canvas.clientWidth !== w || canvas.clientHeight !== h) { size(); if (still.matches) this.start(); } },
  };
}
