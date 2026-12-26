import { $, clamp } from '../util.js';
import { portrait } from '../portrait.js';

export function ch1(section, { sound, player }) {
  const stage = $('.stage', section), tilt = $('.ch1-tilt', section);
  let scene = null, on = false, base = null;

  portrait($('.portrait', section)).then(s => { scene = s; if (s && on) s.start(); if (sound.state !== 'locked') s?.land(player.rect); });

  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { scene?.pointer(e.clientX, e.clientY); stage.classList.toggle('is-lens', !!scene && sound.state === 'locked'); }
  });
  stage.addEventListener('pointerleave', () => scene?.leave());
  for (const n of ['touchstart', 'touchmove']) stage.addEventListener(n, e => scene?.touch(e.touches[0].clientX, e.touches[0].clientY), { passive: true });

  // tapping the glass is the same as pressing the player; a mouse always carries it along
  stage.addEventListener('click', e => { if (sound.state === 'locked' && !e.target.closest('button') && scene && (e.pointerType === 'mouse' || scene.hits(e.clientX, e.clientY))) sound.unlock(); });
  sound.addEventListener('change', function once() {
    if (sound.state === 'locked') return;
    sound.removeEventListener('change', once);
    stage.classList.remove('is-lens');
    scene?.land(player.rect).then(() => on && player.catch());
  });

  const orient = e => {
    if (e.gamma == null || !on) return;
    base ??= { g: e.gamma, b: e.beta };
    base.g += (e.gamma - base.g) * .008; base.b += (e.beta - base.b) * .008; // whatever angle the phone rests at becomes the middle
    scene?.tilt(clamp((e.gamma - base.g) / 18, -1, 1), clamp((e.beta - base.b) / 18, -1, 1));
  };
  const D = window.DeviceOrientationEvent, coarse = matchMedia('(hover: none)').matches;
  if (D && coarse) {
    if (D.requestPermission) {
      tilt.hidden = false;
      tilt.addEventListener('click', async () => {
        try { if (await D.requestPermission() === 'granted') addEventListener('deviceorientation', orient); } catch {}
        tilt.hidden = true;
      });
    } else addEventListener('deviceorientation', orient);
  }

  return {
    section, stage,
    enter() { on = true; scene?.start(); },
    leave() { on = false; scene?.stop(); },
    progress(p) { scene?.dolly(p); section.style.setProperty('--p', p.toFixed(3)); },
  };
}
