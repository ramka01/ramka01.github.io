export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export const tall = matchMedia('(max-aspect-ratio: 4/5)');
export const HORIZON = .36; // where the water begins in the last chapter, from the bottom

export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k != null));
  return n;
}

/** Russian lines should not end with a preposition: short words are glued to the next one. */
export const glue = s => s.split(' ').reduce((a, w) => a + (/(^|\s)([а-яё]{1,2}|над|под|без|для|при)$/i.test(a) ? '\u00a0' : ' ') + w);

/** rAF loop that can be started and stopped; dt is in seconds. */
export function loop(fn, fps = 0) {
  let id = 0, last = 0;
  const tick = now => {
    id = requestAnimationFrame(tick);
    if (fps && now - last < 1000 / fps - 2) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    fn(now / 1000, dt);
  };
  return {
    start() { if (!id) { last = performance.now(); id = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(id); id = 0; },
  };
}

/** Small seeded random, so hand-drawn shapes stay the same between visits. */
export function seeded(s) {
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

export function gl(canvas, frag, opts = {}) {
  const c = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', ...opts });
  if (!c) return null;
  const sh = (type, src) => {
    const s = c.createShader(type);
    c.shaderSource(s, src); c.compileShader(s);
    if (!c.getShaderParameter(s, c.COMPILE_STATUS)) throw new Error(c.getShaderInfoLog(s));
    return s;
  };
  const p = c.createProgram();
  c.attachShader(p, sh(c.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  c.attachShader(p, sh(c.FRAGMENT_SHADER, frag));
  c.linkProgram(p);
  if (!c.getProgramParameter(p, c.LINK_STATUS)) throw new Error(c.getProgramInfoLog(p));
  c.useProgram(p);
  c.bindBuffer(c.ARRAY_BUFFER, c.createBuffer());
  c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), c.STATIC_DRAW);
  c.enableVertexAttribArray(0);
  c.bindAttribLocation(p, 0, 'a');
  c.vertexAttribPointer(c.getAttribLocation(p, 'a'), 2, c.FLOAT, false, 0, 0);
  const locs = {};
  const u = (name, ...v) => c[`uniform${v.length}f`](locs[name] ??= c.getUniformLocation(p, name), ...v);
  let unit = 0;
  const texture = (name, src) => {
    const i = unit++;
    c.activeTexture(c.TEXTURE0 + i);
    c.bindTexture(c.TEXTURE_2D, c.createTexture());
    c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, c.RGBA, c.UNSIGNED_BYTE, src);
    for (const [k, v] of [[c.TEXTURE_MIN_FILTER, c.LINEAR], [c.TEXTURE_MAG_FILTER, c.LINEAR], [c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE], [c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE]]) c.texParameteri(c.TEXTURE_2D, k, v);
    c.uniform1i(c.getUniformLocation(p, name), i);
    return next => { c.activeTexture(c.TEXTURE0 + i); c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, c.RGBA, c.UNSIGNED_BYTE, next); };
  };
  return {
    c, u, texture,
    size(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } c.viewport(0, 0, w, h); },
    draw() { c.drawArrays(c.TRIANGLES, 0, 3); },
  };
}
