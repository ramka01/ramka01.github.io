import { $, $$ } from './util.js';
import { tracks, chapters } from './content.js';
import { Soundtrack } from './audio.js';
import { Director } from './director.js';
import { player as makePlayer } from './player.js';
import { ch1 } from './chapters/ch1.js';
import { ch2 } from './chapters/ch2.js';
import { ch3 } from './chapters/ch3.js';
import { ch4 } from './chapters/ch4.js';

let director;
const go = i => director.go(i), seek = p => director.seek(p);

const sound = new Soundtrack(tracks);
const player = makePlayer($('.player'), sound, chapters, go);
const tools = { sound, player, go, seek };
const sections = $$('.chapter');
const acts = [ch1, ch2, ch3, ch4].map((make, i) => make(sections[i], tools));

let settle = 0;
function onChapter({ to, kind, hold, fast }) {
  player.chapter(to);
  $('meta[name=theme-color]').content = chapters[to].bar;
  document.documentElement.style.backgroundColor = chapters[to].bar;
  clearTimeout(settle);
  // rushing past chapters should not fire every track on the way
  if (fast) settle = setTimeout(() => sound.go(to, 'soft'), 350);
  else sound.go(to, kind === 'none' ? 'soft' : kind, hold);
}

director = new Director(acts, onChapter);
