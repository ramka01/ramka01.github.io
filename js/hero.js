// The living picture of the first chapter. The clouds that spell the name, the sky, the wind in the grass and the
// glass are drawn by one shader, so they run on the graphics chip in every browser, Safari included.
// Three pictures make a scene: the meadow without the name, the name alone, and a map of what may move
// (red: the sky, green: what the wind reaches, blue: the one who rests). The plain <img>s are the fallback.
import { gl, loop, lerp, clamp, seeded, still } from './util.js';

const FRAG = `precision highp float;
uniform vec2 uRes,uPar,uLight;uniform float uDpr,uDolly,uTime,uOn,uR,uSheen;
uniform vec4 uBg,uNa,uLens;
uniform sampler2D tBg,tMo,tNa,tFog;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 uv(vec2 p,vec4 r){return (p-r.xy)/r.zw;}
float inside(vec2 u){vec2 s=step(0.,u)*step(u,vec2(1.));return s.x*s.y;}
vec2 cam(vec2 p,float k){vec2 c=uRes*vec2(.5,.8);return (p-c)/(1.+uDolly*k*.13)+c-uPar*k;}
vec3 scene(vec2 p){
  float t=uTime,W=uBg.z;
  vec3 m=texture2D(tMo,uv(cam(p,.7),uBg)).rgb;
  vec2 q=cam(p,mix(mix(.55,1.,max(m.g,m.b)),.3,m.r)),e=(q-uBg.xy)/W;
  // the sky drifts to and fro once in 56 seconds, and its edges billow
  vec4 a=texture2D(tFog,e*.9+vec2(-t*.0032,t*.0011)),b=texture2D(tFog,e*2.6+vec2(-t*.0058,.37-t*.0021));
  q-=m.r*W*(vec2(sin(t*.1122)*.013,0.)+(a.rg-.5)*vec2(.016,.012)+(b.ba-.5)*.0055);
  // wind: gusts travel over the meadow, the blades lean with them; it never touches the one who rests
  float gust=texture2D(tFog,e*vec2(.55,1.5)+vec2(-t*.021,t*.004)).b,fine=texture2D(tFog,e*vec2(3.4,6.)+vec2(-t*.034,0.)).r;
  float sway=sin(t*1.22-e.x*17.+e.y*9.+fine*2.6)*(.35+gust*.9)+(gust-.5)*1.5;
  q-=m.g*W*vec2(sway*.0021,sway*.0004+(fine-.5)*.0010);
  vec3 c=texture2D(tBg,uv(q,uBg)).rgb;
  c*=1.+m.g*(gust-.5)*.20;
  // the name is the nearest cloud: it drifts on its own, puffs up and settles
  vec2 u=uv(cam(p,.42),uNa);float N=uNa.z;
  if(u.x>-.05&&u.x<1.05&&u.y>-.1&&u.y<1.1){
    vec2 n=u*uNa.zw/N;
    vec4 g=texture2D(tFog,n*1.1+vec2(-t*.0045,t*.0016)),f=texture2D(tFog,n*4.2+vec2(-t*.0105,.61+t*.003));
    vec2 d=vec2(sin(t*.1122+.7)*uRes.x*.014,sin(t*.171)*N*.0022)+N*((g.rg-.5)*vec2(.017,.015)+(f.gb-.5)*.0072);
    u-=d/uNa.zw;
    vec4 l=texture2D(tNa,u)*inside(u);
    c=c*(1.-l.a)+l.rgb*(1.+(g.a-.5)*.14);
  }
  return c;
}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 q=p-uLens.xy;float R=min(uR,min(uLens.z,uLens.w));
  float d=box(q,uLens.zw,R);
  vec3 c;
  if(d<0.&&uOn>.001){
    vec2 e=vec2(.75,0.);
    vec2 n=normalize(vec2(box(q+e.xy,uLens.zw,R)-box(q-e.xy,uLens.zw,R),box(q+e.yx,uLens.zw,R)-box(q-e.yx,uLens.zw,R))+1e-5);
    float w=min(uLens.w*.62,40.),x=clamp(1.+d/w,0.,1.);
    float bend=(1.-sqrt(max(0.,1.-x*x)))*w*1.55*uOn;
    vec2 s=uLens.xy+q*mix(1.,.90,uOn);
    c.r=scene(s-n*bend*.86).r;c.g=scene(s-n*bend).g;c.b=scene(s-n*bend*1.14).b;
    float rim=smoothstep(-3.2,-.6,d),a=dot(n,uLight);
    c+=(rim*(pow(max(a,0.),2.)*.95+pow(max(-a,0.),3.)*.55)+x*x*x*.16*max(a,0.)+.035)*uOn;
    c-=smoothstep(-13.,-2.,d)*max(-a,0.)*.13*uOn;
    c+=exp(-pow((dot(q,vec2(.86,.5))/uLens.z-uSheen*1.6)*3.2,2.))*.16*uOn;
  }else{
    c=scene(p);
    float g=dot(p/uRes,vec2(.80,.46))-.32-uSheen*.55;
    c+=(exp(-g*g*60.)*.15+exp(-g*g*420.)*.06)*vec3(1.,.97,.92)*.34;
    float sd=box(q-vec2(0.,9.),uLens.zw,R);
    c*=1.-.17*uOn*exp(-max(sd,0.)*.075)*smoothstep(0.,1.5,d);
  }
  gl_FragColor=vec4(c+(h21(gl_FragCoord.xy)-.5)*.016,1.);
}`;

// Tileable noise, painted once: four different clouds in the four channels.
function fog(n = 256) {
  const r = seeded(4711), out = new ImageData(n, n), d = out.data, smooth = t => t * t * (3 - 2 * t);
  for (let ch = 0; ch < 4; ch++) {
    const sum = new Float32Array(n * n);
    for (let cells = 4, amp = .5; cells <= 64; cells *= 2, amp *= .52) {
      const g = Float32Array.from({ length: cells * cells }, r), s = n / cells;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const cx = x / s | 0, cy = y / s | 0, fx = smooth(x / s - cx), fy = smooth(y / s - cy), nx = (cx + 1) % cells, ny = (cy + 1) % cells;
        sum[y * n + x] += amp * lerp(lerp(g[cy * cells + cx], g[cy * cells + nx], fx), lerp(g[ny * cells + cx], g[ny * cells + nx], fx), fy);
      }
    }
    let lo = 9, hi = -9;
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    sum.forEach((v, i) => { d[i * 4 + ch] = (v - lo) / (hi - lo) * 255; });
  }
  return out;
}

const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function hero(root) {
  const canvas = root.querySelector('.hero-gl'), back = root.querySelector('.hero-scene'), title = root.querySelector('.hero-name');
  let g, W = 0, H = 0, dpr = 1, dolly = 0, dollyTo = 0, flight = null, touch = 0, shown = '';
  const put = {}; // name of a texture → the function that swaps its picture
  const par = { x: 0, y: 0, tx: 0, ty: 0 }, lens = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, w: 0, h: 0, on: 0, live: true }, input = { pointer: false, tilt: false };
  const box = (n, r) => { const b = n.getBoundingClientRect(); return [b.left - r.left, b.top - r.top, b.width, b.height]; };

  function measure() {
    const r = root.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H)));
    g.size(Math.round(W * dpr), Math.round(H * dpr));
    dpr = canvas.width / W;
    g.u('uRes', W, canvas.height / dpr); g.u('uDpr', dpr);
    g.u('uBg', ...box(back, r));
    g.u('uNa', ...box(title, r));
    const [, , , gap] = air();
    lens.w = clamp(W * .1, 58, 136); lens.h = clamp(Math.min(W * .05, H * .1, gap * .4), 25, 64);
    if (!lens.x) { [lens.x, lens.y] = home(0); }
  }

  // the free air between the name and the backpack: x, top, bottom, height
  const air = () => {
    const r = root.getBoundingClientRect(), n = box(title, r), b = box(back, r), low = b[1] + b[2] * (b[3] > b[2] ? 1.33 : .345), top = n[1] + n[3] * .92;
    return [b[0] + b[2] * (b[3] > b[2] ? .74 : .76), top, low, Math.max(0, low - top)];
  };
  const home = t => { // where the lens drifts when nobody is touching it
    const [x, top, , gap] = air();
    return [clamp(x + W * .05 * Math.sin(t * .37), lens.w + 14, W - lens.w - 14), top + gap * (.5 + .05 * Math.sin(t * .53 + 1))];
  };

  function frame(now, dt) {
    const e = 1 - Math.exp(-dt * 5);
    if (!input.pointer && !input.tilt) par.tx = par.ty = 0; // nobody moves the camera: only the clouds and the grass are alive
    par.x = lerp(par.x, par.tx, e); par.y = lerp(par.y, par.ty, e); dolly = lerp(dolly, dollyTo, e);
    const amp = clamp(W * .009, 5, 13);
    g.u('uPar', -par.x * amp, -par.y * amp * .55); g.u('uDolly', dolly); g.u('uTime', now);
    g.u('uSheen', clamp(par.x * .75 + Math.sin(now * .5) * .35, -1.3, 1.3));
    const l = Math.hypot(-.55 + par.x * .8, -.85 + par.y * .3); g.u('uLight', (-.55 + par.x * .8) / l, (-.85 + par.y * .3) / l);

    if (flight) {
      const t = clamp((performance.now() - flight.t0) / flight.ms), k = 1 - Math.pow(1 - t, 3.2), to = flight.to(), f = flight.from;
      g.u('uLens', lerp(f.x, to.left + to.width / 2, k), lerp(f.y, to.top + to.height / 2, k) - Math.sin(k * Math.PI) * 40, lerp(f.w, to.width / 2, k), lerp(f.h, to.height / 2, k));
      g.u('uR', 60); g.u('uOn', t < .86 ? 1 : 1 - (t - .86) / .14);
      if (t >= .86 && !flight.hit) { flight.hit = true; flight.done(); }
      if (t >= 1) { flight = null; lens.live = false; lens.on = 0; }
    } else {
      lens.on = lerp(lens.on, lens.live ? 1 : 0, e * .5);
      if (!(input.pointer || now < touch)) [lens.tx, lens.ty] = home(now);
      const s = 70, c = 13, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        lens.vx += ((lens.tx - lens.x) * s - lens.vx * c) * h; lens.vy += ((lens.ty - lens.y) * s - lens.vy * c) * h;
        lens.x += lens.vx * h; lens.y += lens.vy * h;
      }
      const v = clamp(Math.hypot(lens.vx, lens.vy) / 5200, 0, .14); // glass stretches a little when it moves
      g.u('uLens', lens.x, lens.y, lens.w * (1 + v), lens.h * (1 - v)); g.u('uR', 60); g.u('uOn', lens.on);
    }
    g.draw();
  }

  const run = loop(frame);
  const once = () => { lens.on = lens.live ? 1 : 0; frame(1.2, 1); };
  const start = () => { if (still.matches) once(); else run.start(); };

  async function dress() { // the wide set of pictures or the tall one
    await Promise.all([back.decode(), title.decode()]);
    const src = back.currentSrc;
    if (src === shown) return;
    const map = await load(src.replace('hero-clouds', 'hero-clouds-motion'));
    if (src !== back.currentSrc) return dress();
    for (const [name, img] of [['tBg', back], ['tMo', map], ['tNa', title]]) put[name] ? put[name](img) : put[name] = g.texture(name, img);
    shown = src;
  }

  try {
    g = gl(canvas, FRAG);
    if (!g) throw new Error('WebGL недоступен');
    g.texture('tFog', fog());
    for (const axis of [g.c.TEXTURE_WRAP_S, g.c.TEXTURE_WRAP_T]) g.c.texParameteri(g.c.TEXTURE_2D, axis, g.c.REPEAT);
    await dress();
    measure();
    frame(performance.now() / 1000, .016);
    root.classList.add('is-gl');
  } catch (e) {
    console.info('Первая сцена показана без WebGL:', e.message);
    root.classList.remove('is-gl'); root.classList.add('is-still');
    return null;
  }
  canvas.addEventListener('webglcontextlost', () => { run.stop(); root.classList.replace('is-gl', 'is-still'); });
  let on = false;
  const refit = () => { lens.x = 0; measure(); if (!on || still.matches) once(); };
  new ResizeObserver(() => { if (canvas.isConnected && root.offsetWidth && (root.offsetWidth !== W || root.offsetHeight !== H)) refit(); }).observe(root);
  // turning a phone swaps the pictures; until the new ones are ready the plain images stand in
  back.addEventListener('load', () => { if (back.currentSrc !== shown) { root.classList.remove('is-gl'); dress().then(() => { refit(); root.classList.add('is-gl'); }, () => {}); } });

  return {
    start() { on = true; start(); }, stop() { on = false; run.stop(); },
    dolly(p) { dollyTo = p; if (still.matches) dollyTo = 0; },
    pointer(x, y) { input.pointer = true; par.tx = x / W * 2 - 1; par.ty = y / H * 2 - 1; lens.tx = x; lens.ty = y; },
    touch(x, y) { touch = performance.now() / 1000 + 1.6; lens.tx = x; lens.ty = y - 70; if (!input.tilt) { input.pointer = false; } },
    tilt(x, y) { input.tilt = true; par.tx = x; par.ty = y; },
    leave() { input.pointer = false; },
    hits: (x, y) => lens.live && !flight && Math.abs(x - lens.x) < lens.w && Math.abs(y - lens.y) < lens.h,
    /** The lens shrinks into the player. Resolves when it touches it. */
    land: rect => new Promise(done => {
      if (!lens.live || !on || still.matches) { lens.live = false; if (on && still.matches) once(); return done(); }
      flight = { t0: performance.now(), ms: 820, from: { x: lens.x, y: lens.y, w: lens.w, h: lens.h }, to: rect, done };
    }),
  };
}
