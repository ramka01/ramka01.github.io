import { $, el, gl, loop, still, lerp, clamp, HORIZON } from '../util.js';
import { links, outro } from '../content.js';
import { margins } from '../doodle.js';

const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uT,uH,uSun;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 sky(float y){
  vec3 a=vec3(.86,.835,.80),b=vec3(.70,.755,.785),c=vec3(.565,.645,.695);
  return mix(mix(a,b,smoothstep(0.,.42,y)),c,smoothstep(.35,1.,y));
}
void main(){
  vec2 u=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y,gx=abs(u.x-.5)*asp;
  vec3 c;
  if(u.y>uH){
    float y=(u.y-uH)/(1.-uH);c=sky(y);
    float r=.045*n(vec2(u.x*asp*2.1,3.))+.02*n(vec2(u.x*asp*7.,9.));
    c=mix(c,vec3(.97,.60,.40),uSun*.55*exp(-y*4.5)*exp(-gx*gx*2.2));
    c=mix(c,vec3(.60,.655,.69),smoothstep(.004,-.004,y-r*1.5)*.75);
  }else{
    float d=(uH-u.y)/uH,z=1./(d+.035);
    vec2 w=vec2((u.x-.5)*asp*z*1.3,z*2.1);
    float a=n(w*vec2(.7,1.6)+vec2(uT*.05,uT*.16)),b=n(w*vec2(1.5,3.7)-vec2(uT*.07,-uT*.11));
    float s=(a*.65+b*.35)-.5;
    float y=clamp(d*.9+s*(.12+.55*d),0.,1.);
    c=sky(y)*mix(.93,.60,smoothstep(0.,1.,d));
    c=mix(c,vec3(.20,.275,.335),smoothstep(.05,1.15,d)*.78);
    c+=smoothstep(.16,.42,s)*vec3(.24,.235,.22)*(1.-d*.55);
    float path=exp(-pow(gx/(.07+.26*d),2.))*smoothstep(-.10,.22,s+.10*(1.-d)); // the sun's track on the water
    c=mix(c,vec3(.98,.47,.20),uSun*path*(1.-.55*d));
  }
  c+=(h(gl_FragCoord.xy+fract(uT))-.5)*.014;
  gl_FragColor=vec4(c,1.);
}`;

/** The photos beside the last words. wave: the drawing that keeps them company on the water. */
function gallery(room, wave) {
  const list = el('ul', {}), veil = el('button', { type: 'button', className: 'outro-shut' }), box = el('dialog', { className: 'outro-big' }, veil);
  veil.setAttribute('aria-label', 'Закрыть фото');
  let from = null, asked = false;
  const spring = () => ({ duration: 520, easing: getComputedStyle(room).getPropertyValue('--soft') });
  const path = img => { // from the place on the wall to the middle of the screen
    const a = from.getBoundingClientRect(), b = img.getBoundingClientRect();
    return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${from.offsetWidth / b.width})`;
  };
  function open(card, src, alt) {
    const img = el('img', { src, alt });
    from = card;
    veil.replaceChildren(img);
    box.showModal();
    if (!still.matches) img.decode().then(() => box.open && img.animate([{ transform: path(img) }, { transform: 'none' }], spring()), () => {});
  }
  box.addEventListener('click', () => box.close());

  outro.slice(0, 5).forEach((o, i) => {
    const img = el('img', { alt: o.alt, draggable: false }), card = el('button', { type: 'button' }, img), li = el('li', { className: `o${i + 1}` }, card);
    img.addEventListener('error', () => { li.remove(); if (!list.children.length) room.remove(); }); // a missing file leaves no empty frame
    card.addEventListener('click', () => open(card, o.src, o.alt));
    list.append(li);
  });
  if (!outro.length) { room.remove(); return { load() {}, close() {} }; }
  if (wave) list.append(el('li', { className: 'outro-wave', ariaHidden: 'true' }, wave));
  room.append(list, box);
  return {
    load() { if (!asked) { asked = true; list.querySelectorAll('img').forEach((img, i) => { img.src = outro[i].src; }); } },
    close() { if (box.open) box.close(); },
  };
}

export function ch4(section, { glide }) {
  const stage = $('.stage', section), canvas = $('.ch4-water', section);
  let g = null, light = 0, lightTo = 0, sun = null;

  canvas.after(margins(['moon', 'star', 'tiny', 'tiny', 'tiny', 'wave'], 31));

  $('.ch4-links', section).append(...links.map(l => {
    const li = el('li', { className: l.link ? '' : 'is-plain' }, l.before);
    if (l.link) {
      const a = el('a', { href: l.href ?? '#gory', textContent: l.link });
      if (l.href) { a.target = '_blank'; a.rel = 'me noopener'; } else a.addEventListener('click', e => { e.preventDefault(); glide(l.chapter); });
      li.append(a, l.after ?? '');
    }
    return li;
  }));

  const shelf = gallery($('.outro', section), $('.doodle.d6', section));

  const size = () => { const k = Math.min(1, 1100 / Math.max(stage.offsetWidth, stage.offsetHeight)); g.size(Math.round(stage.offsetWidth * k), Math.round(stage.offsetHeight * k)); g.u('uRes', canvas.width, canvas.height); g.u('uH', HORIZON); };
  // while the orange sun of the last chapter sets (or rises), the water answers it
  const glow = () => {
    if (!sun) return 0;
    const t = (performance.now() - sun.t0) / 1000, up = clamp((t - (sun.back ? .1 : .9)) / .9), down = clamp((t - (sun.back ? 1.1 : 2.2)) / (sun.back ? .5 : 3.4));
    if (down === 1) sun = null;
    return up * up * (3 - 2 * up) * (1 - down) ** 1.6;
  };
  const draw = t => { g.u('uT', t % 1000); g.u('uSun', glow()); g.draw(); };
  const run = loop((t, dt) => {
    light = lerp(light, lightTo, 1 - Math.exp(-dt * 4));
    stage.style.setProperty('--light', light.toFixed(3));
    draw(t);
  }, 30);

  function preload() {
    shelf.load();
    if (g !== null) return;
    try { g = gl(canvas, FRAG) || false; } catch { g = false; }
    if (!g) return canvas.remove();
    canvas.addEventListener('webglcontextlost', () => { run.stop(); canvas.hidden = true; });
    size(); draw(3);
    new ResizeObserver(() => { size(); draw(3); }).observe(stage);
  }

  return {
    section, stage, preload,
    enter(kind) { preload(); sun = kind === 'sunset' && !still.matches ? { t0: performance.now() } : null; if (g && !still.matches) run.start(); },
    part(kind) { if (kind === 'sunset') sun = { t0: performance.now(), back: true }; },
    leave() { run.stop(); sun = null; shelf.close(); },
    progress(p) { lightTo = Math.max(0, (p - .35) / .65); if (!g || still.matches) stage.style.setProperty('--light', lightTo.toFixed(3)); },
  };
}
