// The 2.5D scene: mountains, the name, the person. Each layer moves by its own amount and
// is bent a little more by its depth map. Glass, refraction and shimmer happen in the shader,
// so they look the same in Safari. The plain <img> stack underneath is the fallback.
import { gl, loop, lerp, clamp, still } from './util.js';

const FRAG = `precision highp float;
uniform vec2 uRes,uPar,uLight;uniform float uDpr,uDolly,uTime,uOn,uR,uSheen;
uniform vec4 uBg,uTi,uFi,uLens;
uniform sampler2D tBg,tBgD,tTi,tFi,tFiD;
float person;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 cam(vec2 p,float k){vec2 c=uRes*vec2(.5,.7);return (p-c)/(1.+uDolly*k*.42)+c-uPar*k;}
vec2 uv(vec2 p,vec4 r){return (p-r.xy)/r.zw;}
float inside(vec2 u){vec2 s=step(0.,u)*step(u,vec2(1.));return s.x*s.y;}
vec3 scene(vec2 p){
  vec2 u=uv(cam(p,.2),uBg);
  float d=texture2D(tBgD,u).r,y=p.y/uRes.y;
  vec3 c=texture2D(tBg,uv(cam(p,mix(.06,.46,d)),uBg)).rgb;
  float m=vn(p/uRes.y*vec2(2.2,5.)+vec2(uTime*.035,0.))*.65+vn(p/uRes.y*vec2(5.,11.)-vec2(uTime*.05,0.))*.35;
  c=mix(c,vec3(1.),smoothstep(.45,.9,m)*.34*smoothstep(.5,.78,y));
  u=uv(cam(p,.55)-vec2(0.,-uDolly*uRes.y*.10),uTi);
  vec4 t=texture2D(tTi,u)*inside(u);
  c=c*(1.-t.a)+t.rgb;
  u=uv(cam(p,1.),uFi);
  float fd=texture2D(tFiD,u).r;
  u=uv(cam(p,.86+.34*fd),uFi);
  vec4 f=texture2D(tFi,u)*inside(u);
  person=f.a;
  c=c*(1.-f.a)+f.rgb;
  return mix(c,vec3(1.),smoothstep(.79,.965,y+(m-.5)*.09));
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
    c+=(exp(-g*g*60.)*.15+exp(-g*g*420.)*.06)*vec3(1.,.97,.92)*mix(.3,1.,person);
    float sd=box(q-vec2(0.,9.),uLens.zw,R);
    c*=1.-.17*uOn*exp(-max(sd,0.)*.075)*smoothstep(0.,1.5,d);
  }
  gl_FragColor=vec4(c+(h21(gl_FragCoord.xy)-.5)*.016,1.);
}`;

const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function portrait(root) {
  const canvas = root.querySelector('.portrait-gl'), back = root.querySelector('.portrait-back'), front = root.querySelector('.portrait-front'), title = root.querySelector('.portrait-title');
  let g, W = 0, H = 0, dpr = 1, dolly = 0, dollyTo = 0, flight = null, touch = 0, setTitle;
  const par = { x: 0, y: 0, tx: 0, ty: 0 }, lens = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, w: 0, h: 0, on: 0, live: true }, input = { pointer: false, tilt: false };
  const box = (n, r) => { const b = n.getBoundingClientRect(); return [b.left - r.left, b.top - r.top, b.width, b.height]; };

  function drawTitle() {
    const cs = getComputedStyle(title), b = title.getBoundingClientRect(), k = Math.min(dpr, 2048 / b.width);
    const c = document.createElement('canvas'); c.width = Math.ceil(b.width * k); c.height = Math.ceil(b.height * k);
    const x = c.getContext('2d'), size = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, word = title.textContent;
    x.scale(k, k); x.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`; x.fillStyle = cs.color; x.textBaseline = 'alphabetic';
    const m = x.measureText(word), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    const base = (b.height - (asc + desc)) / 2 + asc, left = (b.width - (m.width + ls * word.length)) / 2;
    [...word].forEach((ch, i) => x.fillText(ch, left + x.measureText(word.slice(0, i + 1)).width - x.measureText(ch).width + ls * i, base));
    return c;
  }

  function measure() {
    const r = root.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H)));
    g.size(Math.round(W * dpr), Math.round(H * dpr));
    dpr = canvas.width / W;
    g.u('uRes', W, canvas.height / dpr); g.u('uDpr', dpr);
    g.u('uBg', ...box(back, r)); g.u('uTi', ...box(title, r)); g.u('uFi', ...box(front, r));
    const t = drawTitle();
    setTitle ? setTitle(t) : setTitle = g.texture('tTi', t);
    const tb = title.getBoundingClientRect();
    lens.w = clamp(tb.width * .14, 64, 168); lens.h = clamp(tb.height * .25, 34, 80);
    if (!lens.x) { [lens.x, lens.y] = home(0); }
  }

  const home = t => { // where the lens drifts when nobody is touching it
    const b = title.getBoundingClientRect();
    return [Math.min(W - lens.w - 14, W * .5 + b.width * (.27 + .14 * Math.sin(t * .37))), b.top + b.height * (.52 + .13 * Math.sin(t * .53 + 1))];
  };

  function frame(now, dt) {
    const e = 1 - Math.exp(-dt * 5);
    if (!input.pointer && !input.tilt) { par.tx = Math.sin(now * .42) * .5; par.ty = Math.sin(now * .31 + 2) * .4; }
    par.x = lerp(par.x, par.tx, e); par.y = lerp(par.y, par.ty, e); dolly = lerp(dolly, dollyTo, e);
    const amp = clamp(W * .026, 15, 34);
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

  try {
    const [bd, fd] = await Promise.all([load('assets/img/portrait/mountains-depth.webp'), load('assets/img/portrait/figure-depth.webp'), back.decode(), front.decode(), document.fonts.load('900 100px Onest', 'Рамазан')]);
    g = gl(canvas, FRAG);
    if (!g) throw new Error('WebGL недоступен');
    g.texture('tBg', back); g.texture('tBgD', bd); g.texture('tFi', front); g.texture('tFiD', fd);
    measure();
    frame(performance.now() / 1000, .016);
    root.classList.add('is-gl');
  } catch (e) {
    console.info('Портрет показан без WebGL:', e.message);
    root.classList.remove('is-gl');
    return null;
  }
  canvas.addEventListener('webglcontextlost', () => { run.stop(); root.classList.remove('is-gl'); });
  let on = false;
  new ResizeObserver(() => { if (canvas.isConnected && root.offsetWidth && (root.offsetWidth !== W || root.offsetHeight !== H)) { lens.x = 0; measure(); if (!on || still.matches) once(); } }).observe(root);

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
