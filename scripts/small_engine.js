// A small 3D engine for the paper scenes: flat lit sheets, one sun with soft shadows, a sky light, and our own shaders.
// It is built into site/3d/three.min.js, which held three.js 0.187.0 until December 2026 (why, how it was checked and its limits: small_engine.md).
//   npm i three@0.187.0 esbuild && npx esbuild scripts/small_engine.js --bundle --minify --format=esm --outfile=site/3d/three.min.js --banner:js="/* Small paper engine. Lighting and shadow sums from three.js (MIT, three.js authors); earcut (ISC, Mapbox). */"
// To go back to three.js: git checkout 072af4e -- site/3d/three.min.js, or rebuild it with three_parts.js
// It answers to the same names as the parts of three.js the scenes use, so none of the scene files need changes. It only knows what they use today.
// The lighting and shadow sums are three.js's (MIT), so that the pictures match. WebGL 2 only.
import earcut from 'three/src/extras/lib/earcut.js';

export const DoubleSide = 2, RepeatWrapping = 1000, SRGBColorSpace = 'srgb', PCFShadowMap = 1, RGBADepthPacking = 3201, RGBAFormat = 1023, FloatType = 1015, NearestFilter = 1003,
  NoBlending = 0, NormalBlending = 1, CustomBlending = 5, OneFactor = 201, OneMinusSrcAlphaFactor = 205, GLSL3 = '300 es';

// ---- numbers
export class Vector2 { constructor(x = 0, y = 0) { this.x = x; this.y = y } set(x, y) { this.x = x; this.y = y; return this } equals(o) { return o.x === this.x && o.y === this.y } }
export class Vector3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z) } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this } copy(v) { return this.set(v.x, v.y, v.z) } dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z } addScaledVector(v, k) { return this.set(this.x + v.x * k, this.y + v.y * k, this.z + v.z * k) } normalize() { return this.set(...unit(xyz(this))) } crossVectors(a, b) { return this.set(...cross(xyz(a), xyz(b))) }
  project(cam) { const m = times(cam.lens, cam.view), { x, y, z } = this, r = i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]; return this.set(r(0) / r(3), r(1) / r(3), r(2) / r(3)) } }
const linear = c => c < .04045 ? c * .0773993808 : Math.pow(c * .9478672986 + .0521327014, 2.4), srgb = c => c < .0031308 ? c * 12.92 : 1.055 * Math.pow(c, .41666) - .055;
export class Color {
  constructor(c = 0xffffff) { this.set(c) }
  set(c) { if (c instanceof Color) return this.copy(c); if (typeof c === 'string') c = parseInt(c.length < 5 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16);[this.r, this.g, this.b] = [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => linear(v / 255)); return this }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this }
  lerp(c, f) { this.r += (c.r - this.r) * f; this.g += (c.g - this.g) * f; this.b += (c.b - this.b) * f; return this } multiply(c) { this.r *= c.r; this.g *= c.g; this.b *= c.b; return this } multiplyScalar(k) { this.r *= k; this.g *= k; this.b *= k; return this }
}
const times = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], xyz = v => [v.x, v.y, v.z];
// the view from `eye` towards `to`
const looking = (eye, to) => { const z = unit(eye.map((v, i) => v - to[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]) };

// ---- things in the world
class Layers { mask = 1; set(n) { this.mask = 1 << n } enableAll() { this.mask = -1 } }
class Thing {
  children = []; parent = null; visible = true; layers = new Layers; position = new Vector3; rotation = new Vector3; scale = new Vector3(1, 1, 1); userData = {}; renderOrder = 0;
  add(...a) { for (const o of a) { o.removeFromParent(); o.parent = this; this.children.push(o) } return this }
  removeFromParent() { const c = this.parent?.children; if (c) c.splice(c.indexOf(this), 1); this.parent = null; return this } remove(o) { if (o.parent === this) o.removeFromParent() } updateMatrixWorld() { }
  traverse(f) { f(this); for (const c of [...this.children]) c.traverse(f) }
  place(up) {     // where it is in the world; turns are taken x, then y, then z, as in three.js
    const { x: a, y: b, z: c } = this.rotation, [A, B, C, D, E, F] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)], { x, y, z } = this.scale, p = this.position;
    const m = [C * E * x, (A * F + B * E * D) * x, (B * F - A * E * D) * x, 0, -C * F * y, (A * E - B * F * D) * y, (B * E + A * F * D) * y, 0, D * z, -B * C * z, A * C * z, 0, p.x, p.y, p.z, 1]; this.world = up ? times(up, m) : new Float32Array(m); for (const k of this.children) k.place(this.world);
  }
}
export class Group extends Thing { } export class Scene extends Thing { }
export class Mesh extends Thing { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.castShadow = this.receiveShadow = false } }
export class PerspectiveCamera extends Thing {
  constructor(fov, aspect, near, far) { super(); Object.assign(this, { fov, aspect, near, far }); this.view = looking([0, 0, 0], [0, 0, -1]); this.updateProjectionMatrix() }
  updateProjectionMatrix() { const f = 1 / Math.tan(this.fov * Math.PI / 360), n = this.near, d = this.far - n; this.lens = new Float32Array([f / this.aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, -(this.far + n) / d, -1, 0, 0, -2 * this.far * n / d, 0]) }
  lookAt(x, y, z) { this.view = looking(xyz(this.position), [x, y, z]) }
}
export class Fog { constructor(c, near, far) { this.color = new Color(c); this.near = near; this.far = far } }
export class HemisphereLight extends Thing { constructor(a, b, k) { super(); this.color = new Color(a); this.groundColor = new Color(b); this.intensity = k } }
export class DirectionalLight extends Thing { constructor(c, k) { super(); this.color = new Color(c); this.intensity = k; this.target = new Thing; this.shadow = { mapSize: new Vector2(512, 512), camera: {}, radius: 1, bias: 0, normalBias: 0 } } }

// ---- shapes
let ids = 0; const gone = new Set;
export class BufferAttribute { constructor(array, itemSize) { this.array = array; this.itemSize = itemSize } clone() { return this } } export class InstancedBufferAttribute extends BufferAttribute { each = 1 }
export class BufferGeometry { attributes = {}; index = null; setAttribute(k, v) { this.attributes[k] = v; return this } setIndex(a) { this.index = a instanceof BufferAttribute ? a : new BufferAttribute(this.attributes.position.array.length / 3 < 65536 ? new Uint16Array(a) : new Uint32Array(a), 1) } translate(x, y, z) { const p = this.attributes.position.array; for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z } return this } dispose() { for (const f of gone) f(this) } }
export class InstancedBufferGeometry extends BufferGeometry { instanceCount = 0 }
const flat = (g, p, uv, index) => { const n = p.length / 3, N = new Float32Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 2] = 1; g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(index) };
export class PlaneGeometry extends BufferGeometry { constructor(w, h) { super(); w /= 2; h /= 2; flat(this, [-w, h, 0, w, h, 0, -w, -h, 0, w, -h, 0], [0, 1, 1, 1, 0, 0, 1, 0], [0, 2, 1, 2, 3, 1]) } }
export class CircleGeometry extends BufferGeometry { constructor(r, n) { super(); const p = [0, 0, 0], uv = [.5, .5], q = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); p.push(x * r, y * r, 0); uv.push((x + 1) / 2, (y + 1) / 2); if (i) q.push(i, i + 1, 0) } flat(this, p, uv, q) } }
export class Path { constructor(points = []) { this.points = [...points]; this.holes = [] } moveTo(x, y) { this.points = [new Vector2(x, y)] } lineTo(x, y) { this.points.push(new Vector2(x, y)) } closePath() { } }
export class Shape extends Path { }
export class ShapeGeometry extends BufferGeometry {
  constructor(shape) {
    super(); const p = [], v = [], holes = [], ring = (q, turn) => { q = q.filter((a, i) => !i || !a.equals(q[i - 1])); if (q.length > 2 && q.at(-1).equals(q[0])) q.pop(); let s = 0; q.forEach((b, i) => { const a = q.at(i - 1); s += a.x * b.y - b.x * a.y }); if (s < 0 !== turn) q.reverse(); for (const a of q) { v.push(a.x, a.y); p.push(a.x, a.y, 0) } };
    ring(shape.points, true); for (const h of shape.holes) { holes.push(v.length / 2); ring(h.points, false) } flat(this, p, v, earcut(v, holes));
  }
}

// ---- pictures
class Texture { image = null; version = 0; source = {}; wrapS = 1001; wrapT = 1001; repeat = new Vector2(1, 1); colorSpace = ''; anisotropy = 1; flipY = true; generateMipmaps = true; minFilter = 1008; magFilter = 1006; constructor(o) { Object.assign(this, o) } set needsUpdate(v) { this.version++ } dispose() { for (const f of gone) f(this) } }
export class CanvasTexture extends Texture { constructor(c) { super({ image: c, version: 1 }) } }
export class DataTexture extends Texture { constructor(data, w, h, format, type) { super({ data, w, h, type, flipY: false, generateMipmaps: false, minFilter: NearestFilter, magFilter: NearestFilter }) } }
export class DepthTexture extends DataTexture { constructor(w, h) { super(null, w, h, 0, 'depth') } }
export class FramebufferTexture extends DataTexture { constructor(w, h) { super(null, w, h) } }
export class TextureLoader { load(url, done) { const t = new Texture, i = new Image; i.crossOrigin = 'anonymous'; i.onload = () => { t.image = i; t.version++; done?.(t) }; i.src = url; return t } }
export class WebGLRenderTarget { constructor(w, h, o = {}) { const { samples = 0, count = 1, depthBuffer = true, depthTexture, ...t } = o; Object.assign(this, { width: w, height: h, samples, depthBuffer }); this.textures = Array.from({ length: count }, () => new DataTexture(null, w, h, RGBAFormat, o.type)); for (const q of this.textures) Object.assign(q, { magFilter: 1006, minFilter: 1006, ...t, target: this }); this.texture = this.textures[0]; this.depthTexture = depthTexture; this.all = depthTexture ? [...this.textures, depthTexture] : this.textures; if (depthTexture) depthTexture.target = this } setSize(w, h) { if (w === this.width && h === this.height) return; this.width = w; this.height = h; for (const t of this.all) { t.w = w; t.h = h } this.dispose() } dispose() { for (const f of gone) { f(this); this.all.forEach(f) } } }

// ---- papers and shaders
class Material { side = 0; transparent = false; blending = NormalBlending; depthTest = true; depthWrite = true; depthFunc = 3; alphaTest = 0; opacity = 1; constructor(o) { Object.assign(this, o); if (typeof o.color === 'string') this.color = new Color(o.color) } dispose() { } }
export class ShaderMaterial extends Material { } export class MeshLambertMaterial extends Material { constructor(o) { super({ color: '#fff', ...o }) } } export class MeshBasicMaterial extends Material { } export class MeshDepthMaterial extends Material { }
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
`, OLD = [`#define attribute in
#define varying out
#define texture2D texture
`, `#define varying in
#define texture2D texture
#define gl_FragColor outColor
layout(location=0) out highp vec4 outColor;
`], GIVEN = 'uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix; in vec3 position,normal; in vec2 uv;\n';
// the marks in < > are where the wood's cut-outs put their own lines in, by the names three.js uses for those places
const ENC = 'uniform float encode; vec3 enc(vec3 k){ return encode>0.?mix(k*12.92,1.055*pow(k,vec3(.41666))-.055,step(.0031308,k)):k; }', FILL = { common: '', uv_vertex: '', begin_vertex: 'vec3 transformed=position;', map_fragment: 'diffuseColor*=texture(map,vMapUv);' };
const PAPER = [`uniform mat4 lamp,lampWas; uniform vec2 uvScale; uniform float lift; varying vec2 vMapUv; varying vec3 vN,vS,vSWas; varying float vFog;
#include <common>
void main(){ vMapUv=uv*uvScale;
#include <uv_vertex>
#include <begin_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vN=normalize(mat3(modelMatrix)*normal); vec4 q=vec4(w.xyz+vN*lift,1.); vS=(lamp*q).xyz; vSWas=(lampWas*q).xyz; w=viewMatrix*w; vFog=-w.z; gl_Position=projectionMatrix*w; }`,
`uniform sampler2D map; uniform sampler2DShadow shade,shadeWas; uniform vec3 diffuse,skyUp,skyDown,sun,sunDir,fogColor; uniform vec2 fogAt; uniform float cut,melt,dots,broad,fade,takes; varying vec2 vMapUv; varying vec3 vN,vS,vSWas; varying float vFog; ${ENC}
// how much of the sun gets here. Four soft taps (nine where the shadow should be broad), placed and weighed so that the edge is smooth without any speckle; after I. Castano, "Shadow mapping summary". It thins out towards the rim of the shadow picture
float sunlit(sampler2DShadow m,vec3 p){
  vec2 e=abs(p.xy-.5); float rim=smoothstep(.5,.44,max(e.x,e.y)); if(rim<=0.||p.z>1.)return 1.;
  vec2 q=p.xy*dots,b=floor(q+.5),f=q+.5-b; b-=.5; float s=0.;
  if(broad>0.){ vec2 w[3],o[3]; w[0]=4.-3.*f; w[1]=vec2(7.); w[2]=1.+3.*f; o[0]=(3.-2.*f)/w[0]-2.; o[1]=(3.+f)/7.; o[2]=f/w[2]+2.;
    for(int i=0;i<3;i++)for(int j=0;j<3;j++)s+=w[i].x*w[j].y*texture(m,vec3((b+vec2(o[i].x,o[j].y))/dots,p.z)); s/=144.; }
  else{ vec2 w0=3.-2.*f,w1=1.+2.*f,o0=(b+(2.-f)/w0-1.)/dots,o1=(b+f/w1+1.)/dots;
    s=(w0.x*w0.y*texture(m,vec3(o0,p.z))+w1.x*w0.y*texture(m,vec3(o1.x,o0.y,p.z))+w0.x*w1.y*texture(m,vec3(o0.x,o1.y,p.z))+w1.x*w1.y*texture(m,vec3(o1,p.z)))/16.; }
  return mix(1.,s,rim); }
#include <common>
void main(){ vec4 diffuseColor=vec4(diffuse,1.);
#include <map_fragment>
  if(melt>0.){ float a=diffuseColor.a; a=clamp((a-cut)/max(fwidth(a),1e-4)+.5,0.,1.); if(a==0.)discard; diffuseColor.a=a; }else{ if(cut>0.&&diffuseColor.a<cut)discard; diffuseColor.a=1.; }
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); float s=1.;
  if(takes>0.){ s=sunlit(shade,vS); if(fade<1.)s=mix(sunlit(shadeWas,vSWas),s,fade); }
  vec3 l=mix(skyDown,skyUp,.5*n.y+.5)+max(dot(n,sunDir),0.)*s*sun, k=enc(diffuseColor.rgb*l*.3183098861837907); if(fogAt.y>0.)k=mix(k,fogColor,smoothstep(fogAt.x,fogAt.y,vFog)); gl_FragColor=vec4(k,diffuseColor.a); }`];
const SHADE = [`uniform mat4 lens; varying vec2 vMapUv;
#include <common>
void main(){ vMapUv=uv;
#include <uv_vertex>
#include <begin_vertex>
gl_Position=lens*modelMatrix*vec4(transformed,1.); }`, 'uniform sampler2D map; uniform float cut; varying vec2 vMapUv; void main(){ if(cut>0.&&texture(map,vMapUv).a<cut)discard; }'];
const FLAT = ['void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `uniform vec3 diffuse; uniform float opacity; ${ENC} void main(){ gl_FragColor=vec4(enc(diffuse),opacity); }`];

export class WebGLRenderer {
  shadowMap = { gently: false, busy: false }; fades = true; autoClear = true; capabilities = {}; extensions = { get: n => this.gl.getExtension(n) };
  constructor({ canvas, antialias, powerPreference }) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias, powerPreference, stencil: false }); if (!gl) throw Error('no WebGL 2');
    this.domElement = canvas; this.ratio = 1; this.target = null; this.clearTo = [0, 0, 0, 0]; const begin = () => { this.made = new WeakMap; this.programs = new Map; this.waits = gl.getExtension('KHR_parallel_shader_compile'); this.far = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('EXT_color_buffer_float'); this.capabilities.maxVertexTextures = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS); this.most = this.far ? gl.getParameter(this.far.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL) };
    begin(); canvas.addEventListener('webglcontextrestored', begin, true);     // before the page's own listeners, which start drawing again
    gone.add(o => { const m = this.made.get(o); if (!m) return; this.made.delete(o); m.free?.() });
  }
  setPixelRatio(r) { this.ratio = r } setSize(w, h) { const c = this.domElement; this.w = c.width = Math.floor(w * this.ratio); this.h = c.height = Math.floor(h * this.ratio) } getDrawingBufferSize(v) { return v.set(this.w, this.h) }
  setClearColor(c, a) { this.back = c; this.backA = a }
  // things made on the graphics chip are remembered here, and made again if the device takes them away
  keep(o, make) { let m = this.made.get(o); if (!m) this.made.set(o, m = make()); return m }
  // ---- shaders. `began` starts one without waiting for it
  began(mat) {
    const had = this.made.get(mat); if (had) return had.P; const own = mat instanceof ShaderMaterial, old = mat.glslVersion !== GLSL3; let parts = own ? [mat.vertexShader, mat.fragmentShader] : mat instanceof MeshLambertMaterial ? PAPER : mat instanceof MeshBasicMaterial ? FLAT : SHADE;
    if (!own) { const s = mat.wired = { uniforms: {}, vertexShader: parts[0], fragmentShader: parts[1] }; mat.onBeforeCompile?.(s); parts = [s.vertexShader, s.fragmentShader].map(p => p.replace(/#include <(\w+)>/g, (_, k) => FILL[k])) }
    const key = parts.join('|'); let P = this.programs.get(key); if (P) { this.made.set(mat, { P }); return P }
    const gl = this.gl, p = gl.createProgram(), sh = [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].map((t, i) => { const s = gl.createShader(t); gl.shaderSource(s, HEAD + (old ? OLD[i] : '') + (i ? '' : GIVEN) + parts[i]); gl.compileShader(s); gl.attachShader(p, s); return s }); gl.linkProgram(p); this.programs.set(key, P = { p, sh }); this.made.set(mat, { P }); return P;
  }
  program(mat) {
    const P = this.began(mat), gl = this.gl, { p } = P; if (P.u) return P; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error('shader: ' + gl.getProgramInfoLog(p) + P.sh.map(s => gl.getShaderInfoLog(s)));
    const list = (n, get) => Array.from({ length: gl.getProgramParameter(p, n) }, (_, i) => gl[get](p, i)); P.a = list(gl.ACTIVE_ATTRIBUTES, 'getActiveAttrib').map(a => [a.name, gl.getAttribLocation(p, a.name)]).filter(a => a[1] >= 0); let unit = 0;
    P.u = list(gl.ACTIVE_UNIFORMS, 'getActiveUniform').map(u => { const at = gl.getUniformLocation(p, u.name), name = u.name.replace('[0]', ''), T = u.type; if (T === gl.SAMPLER_2D || T === gl.SAMPLER_2D_SHADOW) return { name, at, unit: unit++ }; return { name, at, set: { [gl.FLOAT]: u.size > 1 ? 'uniform1fv' : 'uniform1f', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv', [gl.FLOAT_MAT4]: 'uniformMatrix4fv' }[T] } }); return P;
  }
  async compileAsync(scene) { const all = new Set, gl = this.gl, k = this.waits; scene.traverse(o => { if (o.material) all.add(this.began(o.material)); if (o.customDepthMaterial) all.add(this.began(o.customDepthMaterial)) }); if (this.shadowMap.enabled) all.add(this.began(this.plain ||= new MeshDepthMaterial({}))); gl.flush(); if (k) while ([...all].some(P => !gl.getProgramParameter(P.p, k.COMPLETION_STATUS_KHR))) await new Promise(f => setTimeout(f, 10)) }
  // ---- pictures
  texture(t) {
    const gl = this.gl, m = this.keep(t || this, () => { const g = gl.createTexture(); return { g, v: -1, free: () => gl.deleteTexture(g) } }); if (t?.target) this.buffer(t.target);
    if (m.v === (t?.version ?? 0)) return m.g; m.v = t?.version ?? 0; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, m.g);
    if (!t || t.version === 0 && !t.w) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return m.g }     // not here yet: clear
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); const deep = t.type === 'depth', inner = deep ? gl.DEPTH_COMPONENT24 : t.type === FloatType ? gl.RGBA32F : t.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, kind = deep ? gl.UNSIGNED_INT : t.type === FloatType ? gl.FLOAT : gl.UNSIGNED_BYTE, W = n => n === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE, F = n => ({ 1003: gl.NEAREST, 1006: gl.LINEAR, 1008: gl.LINEAR_MIPMAP_LINEAR })[n], par = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (t.image) gl.texImage2D(gl.TEXTURE_2D, 0, inner, gl.RGBA, kind, t.image); else gl.texImage2D(gl.TEXTURE_2D, 0, inner, t.w, t.h, 0, deep ? gl.DEPTH_COMPONENT : gl.RGBA, kind, t.data);
    par(gl.TEXTURE_WRAP_S, W(t.wrapS)); par(gl.TEXTURE_WRAP_T, W(t.wrapT)); par(gl.TEXTURE_MAG_FILTER, F(t.magFilter)); par(gl.TEXTURE_MIN_FILTER, F(t.minFilter)); if (t.generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D); if (this.far && t.anisotropy > 1) par(this.far.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, this.most)); return m.g;
  }
  copyFramebufferToTexture(t) { const gl = this.gl; t.version ||= 1; const g = this.texture(t); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, g); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, t.w, t.h) }
  // put one picture into a part of another
  copyTextureToTexture(from, to, _, at) { const gl = this.gl, g = this.texture(to); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, g); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, from.flipY); gl.texSubImage2D(gl.TEXTURE_2D, 0, at.x, at.y, gl.RGBA, gl.UNSIGNED_BYTE, from.image); if (to.generateMipmaps) gl.generateMipmap(gl.TEXTURE_2D) }
  buffer(T) {
    const gl = this.gl; return this.keep(T, () => {
      const f = gl.createFramebuffer(), extra = [], m = { f, free: () => { gl.deleteFramebuffer(f); if (m.f2) gl.deleteFramebuffer(m.f2); extra.forEach(r => gl.deleteRenderbuffer(r)) } }; this.made.set(T, m); const store = (at, form) => { const r = gl.createRenderbuffer(); extra.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, T.samples, form, T.width, T.height); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r) };
      const all = T.all.map(t => { t.version ||= 1; const k = t.target; t.target = null; const g = this.texture(t); t.target = k; return g }), pics = all.slice(0, T.textures.length), into = () => { if (T.depthTexture) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, all.at(-1), 0); pics.forEach((g, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, g, 0)); gl.drawBuffers(pics.map((g, i) => gl.COLOR_ATTACHMENT0 + i)) };
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (T.samples) store(gl.COLOR_ATTACHMENT0, T.texture.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8); else into(); if (T.depthBuffer) store(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24); if (T.samples) { m.f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, m.f2); into() } this.aim(); return m;
    });
  }
  aim() { const gl = this.gl, T = this.target; gl.bindFramebuffer(gl.FRAMEBUFFER, T ? this.buffer(T).f : null); T ? gl.viewport(0, 0, T.width, T.height) : gl.viewport(0, 0, this.w, this.h) }
  // are colours stored as the screen wants them? Yes on the canvas, and in a picture marked asSeen, which then looks exactly like the canvas
  get asSeen() { return !this.target || !!this.target.asSeen }
  setRenderTarget(T) { if (T) this.buffer(T); this.target = T; this.aim() }
  clear() { const gl = this.gl, c = this.back, a = this.backA, f = this.asSeen ? srgb : v => v; gl.depthMask(true); gl.clearColor(f(c.r) * a, f(c.g) * a, f(c.b) * a, a); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT) }
  shape(g) { const gl = this.gl; return this.keep(g, () => { const b = new Map, v = new Map; return { b, v, free: () => { b.forEach(x => gl.deleteBuffer(x)); v.forEach(x => gl.deleteVertexArray(x)) } } }) }
  sent(G, a, kind) { const gl = this.gl; let b = G.b.get(a); if (b) return gl.bindBuffer(kind, b); G.b.set(a, b = gl.createBuffer()); gl.bindBuffer(kind, b); gl.bufferData(kind, a, gl.STATIC_DRAW) }
  // send a shape to the graphics chip before it is first drawn, so that the picture it appears in is not held up
  warm(o) { const gl = this.gl, g = o.geometry, G = this.shape(g); gl.bindVertexArray(null); for (const k in g.attributes) this.sent(G, g.attributes[k].array, gl.ARRAY_BUFFER); if (g.index) this.sent(G, g.index.array, gl.ELEMENT_ARRAY_BUFFER) }
  // ---- drawing
  put(o, mat, given) {
    const gl = this.gl, P = this.program(mat), g = o.geometry, own = mat.uniforms || mat.wired.uniforms; gl.useProgram(P.p);
    for (const u of P.u) {
      let v = given[u.name]; if (v === undefined) v = own?.[u.name]?.value; if (u.unit !== undefined) { const t = v instanceof WebGLTexture ? v : this.texture(v); gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.at, u.unit); continue }
      if (v === undefined) continue; if (u.set === 'uniformMatrix4fv') gl.uniformMatrix4fv(u.at, false, v); else { if (Array.isArray(v) && typeof v[0] === 'object') v = v.flatMap(c => [c.r, c.g, c.b]); else if (v.r !== undefined) v = [v.r, v.g, v.b]; else if (v.x !== undefined) v = v.z === undefined ? [v.x, v.y] : [v.x, v.y, v.z]; gl[u.set](u.at, v) }
    }
    const G = this.shape(g), buf = (a, kind) => this.sent(G, a, kind);
    let V = G.v.get(P); if (!V) { G.v.set(P, V = gl.createVertexArray()); gl.bindVertexArray(V); for (const [k, at] of P.a) { const a = g.attributes[k]; if (!a) continue; buf(a.array, gl.ARRAY_BUFFER); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, a.itemSize, gl.FLOAT, false, 0, 0); if (a.each) gl.vertexAttribDivisor(at, 1) } if (g.index) buf(g.index.array, gl.ELEMENT_ARRAY_BUFFER) } else gl.bindVertexArray(V);
    const m = o.world, mirrored = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0; gl.frontFace(mirrored ? gl.CW : gl.CCW); const n = g.index?.array.length ?? g.attributes.position.array.length / 3, many = g.instanceCount, kind = g.index?.array instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    if (g.index) many === undefined ? gl.drawElements(gl.TRIANGLES, n, kind, 0) : gl.drawElementsInstanced(gl.TRIANGLES, n, kind, 0, many); else many === undefined ? gl.drawArrays(gl.TRIANGLES, 0, n) : gl.drawArraysInstanced(gl.TRIANGLES, 0, n, many); gl.bindVertexArray(null);
  }
  // a shadow picture, empty until the lamp has been round. There are two, so that a new one can be made while the last is still in use
  dark(s, k) { const gl = this.gl, w = s.mapSize.x, h = s.mapSize.y; s.two ||= [{}, {}]; return this.keep(s.two[k], () => { const g = gl.createTexture(), f = gl.createFramebuffer(), par = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, g); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h); par(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); par(gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); par(gl.TEXTURE_MIN_FILTER, gl.LINEAR); par(gl.TEXTURE_MAG_FILTER, gl.LINEAR); par(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); par(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, g, 0); gl.drawBuffers([gl.NONE]); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); this.aim(); return { g, f } }) }
  // where the lamp is now, and what throws a shadow
  lampAt(sun, list) {
    const s = sun.shadow, { left: l, right: r, top: t, bottom: b, near: n, far: f } = s.camera, lens = times(new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]), looking(xyz(sun.position), xyz(sun.target.position)));
    return { s, lens, lamp: times(new Float32Array([.5, 0, 0, 0, 0, .5, 0, 0, 0, 0, .5, 0, .5, .5, .5 + s.bias, 1]), lens), dir: unit(xyz(sun.position).map((p, i) => p - xyz(sun.target.position)[i])), k: s.now ? 1 - s.now.k : 0, list: list.filter(o => o.castShadow), i: 0 };
  }
  // draw this many things into the new shadow picture; once all are in, it takes over from the last
  shades(job, many) {
    const gl = this.gl, { s, lens, list } = job, M = this.dark(s, job.k);
    gl.bindFramebuffer(gl.FRAMEBUFFER, M.f); gl.viewport(0, 0, s.mapSize.x, s.mapSize.y); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthFunc(gl.LEQUAL); if (!job.i) gl.clear(gl.DEPTH_BUFFER_BIT);
    const plain = this.plain ||= new MeshDepthMaterial({}); for (; many-- > 0 && job.i < list.length; job.i++) { const o = list[job.i], m = o.customDepthMaterial || plain; if (o.parent) this.put(o, m, { lens, modelMatrix: o.world, map: m.map, cut: m.alphaTest }) } this.aim();
    if (job.i < list.length) return; this.job = null; s.was = s.now; s.now = job; s.from = job.slowly && s.was && dot(s.was.dir, job.dir) < .999999 ? performance.now() : 0;      // melt from one to the other only if the sun has moved
  }
  render(scene, cam) {
    const gl = this.gl, solid = [], glass = []; let sun, hemi; scene.place();
    (function walk(o) { if (!o.visible) return; if (o instanceof DirectionalLight) sun = o; else if (o instanceof HemisphereLight) hemi = o; else if (o.material && o.layers.mask & cam.layers.mask) (o.material.transparent ? glass : solid).push(o); o.children.forEach(walk) })(scene);
    // gently: the new shadow picture is made over three drawings, and melts into place if the sun has moved. Otherwise it is there at once
    const D = this.shadowMap, S = sun?.shadow; if (sun && D.needsUpdate) { D.needsUpdate = false; this.job = this.lampAt(sun, solid); this.job.slowly = D.gently && S.now } if (this.job?.s === S && S) this.shades(this.job, this.job.slowly ? Math.ceil(this.job.list.length / 3) : 1 / 0);
    let fade = 1; if (S?.from) { const t = Math.min(1, (performance.now() - S.from) / 900); fade = t * t * (3 - 2 * t); if (t === 1) S.from = 0 } if (S) D.busy = !!this.job || !!S.from;
    const v = cam.view, deep = o => v[2] * o.world[12] + v[6] * o.world[13] + v[10] * o.world[14]; for (const [l, s] of [[solid, -1], [glass, 1]]) l.sort((a, b) => a.renderOrder - b.renderOrder || s * (deep(a) - deep(b)));
    const light = {}, F = scene.fog; if (sun) { const c = (c, k) => [c.r * k, c.g * k, c.b * k], N = S.now || this.lampAt(sun, []), O = fade < 1 ? S.was : N; Object.assign(light, { skyUp: c(hemi.color, hemi.intensity), skyDown: c(hemi.groundColor, hemi.intensity), sun: c(sun.color, sun.intensity), sunDir: unit(N.dir.map((v, i) => O.dir[i] + (v - O.dir[i]) * fade)), shade: this.dark(S, N.k).g, shadeWas: this.dark(S, O.k).g, lamp: N.lamp, lampWas: O.lamp, fade, dots: S.mapSize.x, broad: S.broad ? 1 : 0, lift: S.normalBias }) }
    const flag = (k, on) => on ? gl.enable(k) : gl.disable(k); for (const o of [...solid, ...glass]) {
      const m = o.material, blend = m.blending === CustomBlending || m.blending === NormalBlending && m.transparent; flag(gl.DEPTH_TEST, m.depthTest); gl.depthFunc(m.depthFunc === 1 ? gl.ALWAYS : gl.LEQUAL); gl.depthMask(m.depthWrite); flag(gl.CULL_FACE, m.side !== DoubleSide); flag(gl.BLEND, blend); if (blend) m.blending === CustomBlending ? gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) : gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); flag(gl.SAMPLE_ALPHA_TO_COVERAGE, m.alphaToCoverage); gl.colorMask(true, true, true, !!this.target || !m.alphaToCoverage);      // a softened edge must not let the page show through the canvas
      this.put(o, m, { modelMatrix: o.world, viewMatrix: v, projectionMatrix: cam.lens, modelViewMatrix: times(v, o.world), ...(m.color && { ...light, diffuse: m.color, opacity: m.transparent ? m.opacity : 1, map: m.map, uvScale: m.map?.repeat, cut: m.alphaTest, melt: m.alphaToCoverage ? 1 : 0, fogColor: F && (this.asSeen ? ['r', 'g', 'b'].map(k => srgb(F.color[k])) : F.color), fogAt: F && m.fog !== false ? [F.near, F.far] : [0, 0], takes: o.receiveShadow ? 1 : 0, encode: this.asSeen ? 1 : 0 }) });
    }
    gl.colorMask(true, true, true, true); const T = this.target; if (T?.samples) { const B = this.buffer(T); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.f2); gl.blitFramebuffer(0, 0, T.width, T.height, 0, 0, T.width, T.height, gl.COLOR_BUFFER_BIT | (T.depthTexture ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST); this.aim() }
  }
}
