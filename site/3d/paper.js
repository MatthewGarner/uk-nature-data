// A small kit for paper worlds in 3D: flat sheets with torn or cut cream edges, set apart in depth and lit from one side
// so each throws a shadow on the one behind. Used by scenes.js.
import * as T from './three.min.js';
import { slowly, atOnce } from '../slowly.js';

export const CREAM = '#f6eedc', INK = '#2a2119';

// ---- repeatable chance, so the scene is the same on every visit
export function dice(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function wobble(seed) {           // smooth 1D noise, about -1 to 1
  const r = dice(seed), v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return v[i & 255] * (1 - u) + v[i + 1 & 255] * u };
}

// ---- paper textures, drawn once on a canvas. `hatch` adds pen strokes, like the shading in an old engraving
export const paperTexture = o => { const c = document.createElement('canvas'); atOnce(strokes(c, o)); return asTexture(c, o) };
export const paperTextureSlowly = async o => { const c = document.createElement('canvas'); await slowly(strokes(c, o)); return asTexture(c, o) };
function* strokes(c, { size = 512, hatch = 0, lean = .5, seed = 1 }) {
  c.width = c.height = size; const x = c.getContext('2d'), r = dice(seed);
  x.fillStyle = '#fff'; x.fillRect(0, 0, size, size);
  const wrap = (X, Y, L, f) => { for (const a of [0, size]) for (const b of [0, size]) if (X - a > -L && X - a < size + L && Y - b > -L && Y - b < size + L) { x.save(); x.translate(X - a, Y - b); f(); x.restore() } };
  for (let i = 0; i < size * 5; i++) {     // fibres
    if (i % 40 === 0) yield;
    const X = r() * size, Y = r() * size, a = r() * 7, l = 3 + r() * 13, dark = r() < .55;
    wrap(X, Y, 20, () => { x.rotate(a); x.strokeStyle = dark ? `rgba(70,45,30,${.03 + r() * .06})` : `rgba(255,255,255,${.2 + r() * .4})`; x.lineWidth = .5 + r() * .8; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l / 2, r() * 4 - 2, l, 0); x.stroke() });
  }
  for (let i = 0; i < hatch; i++) {        // pen strokes
    if (i % 40 === 0) yield;
    const X = r() * size, Y = r() * size, l = 5 + r() * 15, a = -Math.PI / 2 + (r() - .5) * lean;
    wrap(X, Y, 26, () => { x.rotate(a); x.strokeStyle = `rgba(32,20,16,${.12 + r() * .3})`; x.lineWidth = .7 + r() * .7; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, (r() - .5) * 3, l, (r() - .5) * 5); x.stroke() });
  }
}
function asTexture(c, { units = 14 }) {
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / units, 1 / units); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const paperMat = (color, map) => new T.MeshLambertMaterial({ color, map, side: T.DoubleSide });

// ---- one sheet: the coloured face, and a cream sheet a hair behind it that shows along the edge
export function sheet(face, rim, z, color, map, cream) {
  const g = new T.Group(), add = (shape, mat, dz, cast) => { const m = new T.Mesh(new T.ShapeGeometry(shape, 1), mat); m.position.z = dz; m.castShadow = cast; m.receiveShadow = true; g.add(m); return m };
  add(face, paperMat(color, map), .03, false); if (rim) add(rim, cream, 0, true);
  g.position.z = z; return g;
}
// a hill: outline y = f(x), closed along the bottom
export function hillShape(f, x0, x1, bottom, step = .5, lift = 0) {
  const s = new T.Shape(); s.moveTo(x0, bottom); for (let x = x0; x <= x1; x += step) s.lineTo(x, f(x) + (typeof lift === 'function' ? lift(x) : lift)); s.lineTo(x1, bottom); s.closePath(); return s;
}
// a sheet with a torn opening in the middle, as in a tunnel book
export function openingShape(cx, cy, rx, ry, seed, tear, big = 90, grow = 0, n = 260) {
  const s = new T.Shape([[-big, -30], [big, -30], [big, big], [-big, big]].map(p => new T.Vector2(...p))), a = wobble(seed), b = wobble(seed + 7), h = new T.Path();
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, w = Math.sin(t * 2 + seed) * .05 + Math.sin(t * 3 + seed * 2) * .035, k = 1 + w, d = a(i / n * 64 % 64) * tear * .5 * Math.min(1, i / 4, (n - i) / 4) + (grow ? grow * (1 + .8 * b(i / n * 90) * Math.min(1, i / 4, (n - i) / 4)) : 0); const X = cx + Math.cos(t) * (rx * k + d), Y = cy + Math.sin(t) * (ry * k + d); i ? h.lineTo(X, Y) : h.moveTo(X, Y) }
  s.holes.push(h); return s;
}
// ---- many small flat strokes joined into one shape (reeds, bare trees)
export class Strokes {
  constructor() { this.p = []; this.i = [] }
  line(pts, w0, w1) {                       // a tapering ribbon through the points
    const b = this.p.length / 3, n = pts.length;
    pts.forEach(([x, y], k) => { const [ax, ay] = pts[Math.max(0, k - 1)], [bx, by] = pts[Math.min(n - 1, k + 1)], L = Math.hypot(bx - ax, by - ay) || 1, w = (w0 + (w1 - w0) * k / (n - 1)) / 2, nx = -(by - ay) / L * w, ny = (bx - ax) / L * w; this.p.push(x + nx, y + ny, 0, x - nx, y - ny, 0); if (k < n - 1) { const q = b + k * 2; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } });
  }
  blob(x, y, w, h, r, bumps = 7) {           // a leafy clump, cut roughly round
    const n = bumps * 3, a0 = r() * 6, b = this.p.length / 3; this.p.push(x, y, 0); for (let k = 0; k < n; k++) { const a = a0 + k / n * Math.PI * 2, q = 1 + (k % 3 === 0 ? -.13 : .06) + (r() - .5) * .1; this.p.push(x + Math.cos(a) * w * q, y + Math.sin(a) * h * q, 0); this.i.push(b, b + 1 + k, b + 1 + (k + 1) % n) }
  }
  poly(pts) { const b = this.p.length / 3; pts.forEach(([x, y]) => this.p.push(x, y, 0)); for (let k = 1; k < pts.length - 1; k++) this.i.push(b, b + k, b + k + 1) }
  mesh(mat, cast = true) {
    const g = new T.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2), nm = new Float32Array(n * 3); for (let k = 0; k < n; k++) { uv[k * 2] = this.p[k * 3]; uv[k * 2 + 1] = this.p[k * 3 + 1]; nm[k * 3 + 2] = 1 }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('normal', new T.BufferAttribute(nm, 3)); g.setIndex(this.i);
    const m = new T.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
export function bareTree(s, r, x, y, h) {
  const grow = (x, y, a, l, w, d) => { const n = 3, pts = [[x, y]]; let b = a; for (let k = 0; k < n; k++) { b += (r() - .5) * .28; x += Math.cos(b) * l / n; y += Math.sin(b) * l / n; pts.push([x, y]) } s.line(pts, w, w * .62); if (d) { const m = d > 3 ? 2 : 2 + (r() < .55); for (let k = 0; k < m; k++) grow(x, y, b + (k - (m - 1) / 2) * (.62 + r() * .3) + (r() - .5) * .25, l * (.66 + r() * .16), w * .6, d - 1) } };
  grow(x, y, Math.PI / 2 + (r() - .5) * .15, h * .3, h * .055, 5);
}
export function grass(s, r, x, y, h) { const d = (r() - .4) * h * .7; s.line([[x, y], [x + d * .2, y + h * .5], [x + d * .6, y + h * .85], [x + d, y + h * (.9 + r() * .15)]], .1, .01) }
export function reed(s, plume, r, x, y, h, bend) {
  const at = t => [x + bend * t * t, y + h * t]; s.line([0, .25, .5, .75, 1].map(at), .1, .04);
  for (let k = 0; k < 2; k++) { const t = .15 + r() * .5, [a, b] = at(t), d = (r() < .5 ? -1 : 1) * (.7 + r() * 1.1), u = 1.2 + r() * 1.5; s.line([[a, b], [a + d * .35, b + u * .55], [a + d * .75, b + u * .8], [a + d * 1.15, b + u * (.7 + r() * .25)]], .15, .01) }
  const g = bend < 0 ? -1 : 1, [tx, ty] = at(.93), size = .75 + r() * .4;               // the feathery head, blown to one side
  for (let k = 0; k < 17; k++) { const t = k / 16, a = tx + g * t * t * .5 * size, b = ty + t * 1.25 * size, l = Math.sin((t * .8 + .2) * Math.PI) * (.42 + r() * .3) * size + .12, side = k % 4 === 3 ? -.45 : 1; plume.line([[a, b], [a + g * side * l * .45, b + l * .55], [a + g * side * l, b + l * (.45 + r() * .3)]], .1, .015) }
  plume.line([at(.9), [tx + g * .12 * size, ty + .65 * size], [tx + g * .55 * size, ty + 1.35 * size]], .09, .02);
}

// ---- the world: renderer, camera and one lamp. Paper that stands still is drawn once into two pictures, one for what lies
// behind the moving things and one for what lies in front (layer FRONT). Each frame then only draws back, movers, front.
// The pictures are redrawn when the camera moves or the size changes.
export const FRONT = 1;
export function world(canvas, sky = '#f8e3b4') {
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false; ren.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 5, 400), stage = new T.Scene();
  const hemi = new T.HemisphereLight('#ffdfe0', '#e0a3a8', 2.15), sun = new T.DirectionalLight('#fff3d2', 1.6);
  sun.position.set(-26, 46, 60); sun.target.position.set(0, 8, -8); sun.castShadow = true; hemi.layers.enableAll(); sun.layers.enableAll();
  const s = sun.shadow; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -58, right: 58, top: 42, bottom: -34, near: 5, far: 180 }); s.radius = 5; s.bias = -.0008; s.normalBias = .02;
  scene.add(hemi, sun, sun.target);
  const target = () => { const t = new T.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: T.SRGBColorSpace, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); return t }, back = target(), front = target();
  const quad = (t, order, clear) => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { t: { value: t.texture } }, depthTest: false, depthWrite: false, transparent: true, blending: clear ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec4 c=texture2D(t,v); vec3 k=c.a>0.?c.rgb/c.a:vec3(0.); k=mix(k*12.92,1.055*pow(k,vec3(1./2.4))-.055,step(.0031308,k)); gl_FragColor=vec4(k*c.a,c.a); }' }));
    m.frustumCulled = false; m.renderOrder = order; stage.add(m); return m;
  };
  quad(back, 0, false); quad(front, 9, true);
  const size = new T.Vector2(), skyc = new T.Color(sky), none = new T.Color(0); let stale = true, shade = true;
  const W = {
    ren, scene, cam, sun, hemi, stage,
    sky(c) { skyc.set(c); stale = true }, touch(shadows) { stale = true; if (shadows) shade = true },
    resize(w, h, ratio) { ren.setPixelRatio(ratio); ren.setSize(w, h, false); ren.getDrawingBufferSize(size); back.setSize(size.x, size.y); front.setSize(size.x, size.y); stale = true },
    async compile() { cam.layers.enableAll(); ren.setRenderTarget(back); const a = ren.compileAsync(scene, cam); ren.setRenderTarget(null); const b = ren.compileAsync(stage, cam); cam.layers.set(0); await a; await b },      // get the shaders ready without holding up the page
    draw() {
      if (stale) {
        const put = (t, layer, c, a) => { ren.setRenderTarget(t); ren.setClearColor(c, a); ren.clear(); layer < 0 ? cam.layers.enableAll() : cam.layers.set(layer); ren.render(scene, cam) };
        if (shade) { ren.shadowMap.needsUpdate = true; put(back, -1, skyc, 1); shade = false }     // every sheet throws its shadow, front ones too
        put(back, 0, skyc, 1); put(front, FRONT, none, 0); ren.setRenderTarget(null); cam.layers.set(0); stale = false;
      }
      ren.setClearColor(skyc, 1); ren.clear(); ren.render(stage, cam);
    }
  };
  return W;
}
// throw away a scene's shapes; textures are shared between scenes and kept
export const clear = o => { o.traverse(m => { m.geometry?.dispose(); m.customDepthMaterial?.dispose(); m.material?.dispose() }); o.removeFromParent() };
export const inFront = o => { o.traverse(m => m.layers.set(FRONT)); return o };
