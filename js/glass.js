// What CSS cannot do for glass in every browser: bend the picture behind a pane at its rim.
// A transparent canvas lies on the picture and redraws only the rims, from the same picture.
// Frost, tint and hairlines are CSS (css/glass.css) and look complete without this file.
import { gl, loop } from './util.js';

const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr,uR,uN,uW;uniform vec4 uBox,uPic;uniform sampler2D tPic;
float sd(vec2 p){vec2 q=abs(p)-uBox.zw+uR,m=max(q,0.);return pow(pow(m.x,uN)+pow(m.y,uN)+1e-5,1./uN)+min(max(q.x,q.y),0.)-uR;}
vec3 pic(vec2 p){return texture2D(tPic,(p-uPic.xy)/uPic.zw).rgb;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr,q=p-uBox.xy,e=vec2(.6,0.);
  float d=sd(q),x=clamp(1.+d/uW,0.,1.);
  if(d>.6||x<=0.)discard;
  vec2 n=normalize(vec2(sd(q+e.xy)-sd(q-e.xy),sd(q+e.yx)-sd(q-e.yx))+1e-6);
  vec2 s=n*(1.-sqrt(1.-x*x))*uW*1.7;
  vec3 c=vec3(pic(p-s*.93).r,pic(p-s).g,pic(p-s*1.07).b);
  c+=x*x*x*.10*max(dot(n,vec2(-.5,-.86)),0.);
  gl_FragColor=vec4(c,1.)*smoothstep(.6,-.4,d)*smoothstep(0.,.25,x);
}`;

/** Where a picture lies when it covers a box, like object-fit: cover. fx, fy: 0..1 */
export function cover(W, H, w, h, fx = .5, fy = .5) {
  const k = Math.max(W / w, H / h);
  return [(W - w * k) * fx, (H - h * k) * fy, w * k, h * k];
}

/** canvas: lies exactly on the stage. picture(): { src, stamp, at: [x, y, w, h] } or nothing yet.
 *  panes(): the glass elements that lie on the picture now. */
export function refraction(canvas, picture, panes) {
  let g = null, set = null, seen = '', stamp, free = 0;
  const init = () => {
    try { g = gl(canvas, FRAG, { alpha: true }) || false; } catch { g = false; }
    if (!g) return canvas.remove();
    g.c.enable(g.c.SCISSOR_TEST); g.c.enable(g.c.BLEND); g.c.blendFunc(g.c.ONE, g.c.ONE_MINUS_SRC_ALPHA);
    document.documentElement.classList.add('is-bent');
    canvas.addEventListener('webglcontextlost', () => { g = false; run.stop(); canvas.remove(); document.documentElement.classList.remove('is-bent'); });
  };
  const shape = new WeakMap(); // corner and rim of a pane do not change between resizes
  addEventListener('resize', () => { seen = ''; panes().forEach(n => shape.delete(n)); });

  const run = loop(() => {
    const p = g && picture();
    if (!p) return;
    const list = [];
    for (const n of panes()) {
      const b = n.getBoundingClientRect();
      if (!b.width || b.bottom < 0 || b.top > canvas.clientHeight) continue;
      if (!shape.has(n)) { const s = getComputedStyle(n); shape.set(n, { r: parseFloat(s.borderTopLeftRadius), n: parseFloat(s.getPropertyValue('--corner')) || 2, w: n.offsetWidth }); }
      const s = shape.get(n), k = b.width / s.w, half = Math.min(b.width, b.height) / 2;
      list.push([b.left + b.width / 2, b.top + b.height / 2, b.width / 2, b.height / 2, Math.min(s.r * k, half), s.n, Math.min(26, half * .62)]);
    }
    const now = [canvas.clientWidth, canvas.clientHeight, ...p.at, ...list.flat()].map(v => v.toFixed(1)).join();
    const t = performance.now(), fresh = p.stamp !== stamp && t >= free;
    if (now === seen && !fresh) return;
    if (fresh) {
      stamp = p.stamp; set ? set(p.src) : set = g.texture('tPic', p.src);
      free = performance.now() + (performance.now() - t) * 4; // copying film frames takes a fifth of the time at most, on any phone
    }
    seen = now;
    const { c } = g, W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    g.size(Math.round(W * dpr), Math.round(H * dpr));
    g.u('uRes', canvas.width, canvas.height); g.u('uDpr', dpr); g.u('uPic', ...p.at);
    c.scissor(0, 0, canvas.width, canvas.height); c.clearColor(0, 0, 0, 0); c.clear(c.COLOR_BUFFER_BIT);
    for (const [x, y, w, h, r, n, rim] of list) {
      c.scissor(Math.floor((x - w - 1) * dpr), Math.floor(canvas.height - (y + h + 1) * dpr), Math.ceil((w + 1) * 2 * dpr), Math.ceil((h + 1) * 2 * dpr));
      g.u('uBox', x, y, w, h); g.u('uR', r); g.u('uN', n); g.u('uW', rim);
      g.draw();
    }
  });
  return {
    start() { if (g === null) init(); seen = ''; if (g) run.start(); },
    stop() { run.stop(); },
  };
}

/** Light follows the pointer inside a pane. */
export function lit(node) {
  node.addEventListener('pointermove', e => {
    const b = node.getBoundingClientRect();
    node.style.setProperty('--gx', `${e.clientX - b.left}px`); node.style.setProperty('--gy', `${e.clientY - b.top}px`);
  });
  return node;
}
