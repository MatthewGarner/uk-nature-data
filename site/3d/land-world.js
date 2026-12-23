// The paper landscape itself: a flat sheet for the land on sheets of sea, and a torn strip of hills standing on it every 18 km from south to north.
// There are three things to draw. Every shadow is worked out from the hill heights, so nothing is drawn twice, and nothing is drawn at all unless something has changed.
import * as T from './three.min.js';
import { paperTexture } from './paper.js';
import { ground } from './land-field.js';

const WIDE = 70, LONG = 126, GAP = 1.8, ROWS = Math.ceil(LONG / GAP), TALL = 9, X0 = 34, Z0 = 60;      // 1 unit is 10 km. x runs east, z runs south, and the tallest hill of each bird is TALL high
const COMMON = `precision highp float; uniform sampler2D uHill,uCoast,uPaper; uniform float uComp; 
  float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
  float n1(float x){ float i=floor(x),f=fract(x); f*=f*(3.-2.*f); return mix(h1(i),h1(i+1.),f)*2.-1.; }
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y)*2.-1.; }
  float coast(vec2 p){ vec2 c=clamp(p,vec2(-.9,.1),vec2(68.9,125.9)); float v=(texture2D(uCoast,vec2((c.x+1.)/70.,c.y/126.)).r*255.-128.)/50.; return (v>0.?v:v*2.2)-distance(p,c); }              // how far inland, in units of 10 km; below nought is sea. p is east, north
  vec2 hill(vec2 p){ vec2 h=texture2D(uHill,(p+vec2(.5))/vec2(70.5,126.5)).rg*${TALL}.; return h*smoothstep(-.05,1.,coast(p)); }   // now, and in 1994-98
  float edge(float x,float row,float h){ return h+(n1(x*3.1+row*17.3)*.1+n1(x*9.7+row*5.1)*.055)*min(1.,h*2.); }                   // torn along the top
  float top(vec2 p,float row){ vec2 h=hill(p); return edge(p.x,row,mix(h.x,max(h.x,h.y),uComp)); }
  const vec3 L=vec3(-.62,.5,.6);                                                                                                  // towards the lamp: low, from the south-west
  float shade(vec3 q,float row0,float first){ float s=0.; for(int j=0;j<4;j++){ float r=row0-float(j), t=(first+float(j)*${GAP.toFixed(1)})/L.z; vec2 p=vec2(q.x+L.x*t,r*${GAP.toFixed(1)}); if(r<0.)break; float y=q.y+L.y*t, w=.1+.1*float(j); s=max(s,smoothstep(-w,w,top(p,r)-y)*step(.12,top(p,r))*(1.-.12*float(j))); } return s; }
  vec3 paper(vec2 u){ return .8+.2*texture2D(uPaper,u).rgb; }`;
const HILLV = `attribute float row; varying vec3 q; varying float vr; ${COMMON} void main(){ vr=row; float n=row*${GAP.toFixed(1)}; vec2 h=vec2(0.); for(int i=-1;i<2;i++)h=max(h,hill(vec2(position.x+float(i)*.5,n))); q=vec3(position.x,position.y*(max(h.x,h.y*uComp)+.25),n); gl_Position=projectionMatrix*viewMatrix*vec4(q.x-${X0}.,q.y,${Z0}.-n,1.); }`;
const HILLF = `varying vec3 q; varying float vr; ${COMMON}
  void main(){ vec2 p=vec2(q.x,q.z), h=hill(p); float now=edge(q.x,vr,h.x), was=edge(q.x,vr,h.y), up=mix(now,max(now,was),uComp), d=up-q.y, aa=max(fwidth(d),1e-4); float a=clamp(d/aa+.5,0.,1.); if(a<.02||up<.13)discard;
    float t=q.y/${TALL}.+n1(q.x*1.3+vr*3.)*.012; vec3 c=mix(vec3(.545,.655,.455),vec3(.71,.73,.46),smoothstep(.02,.2,t)); c=mix(c,vec3(.88,.75,.45),smoothstep(.2,.42,t)); c=mix(c,vec3(.80,.52,.30),smoothstep(.42,.68,t)); c=mix(c,vec3(.62,.29,.20),smoothstep(.68,.97,t));
    c*=.94+.1*h1(vr*3.7); vec3 cream=vec3(.965,.933,.863);
    float fresh=uComp*smoothstep(-.02,.02,q.y-was-.03)*step(.12,h.x-h.y), gone=uComp*smoothstep(-.02,.02,q.y-now)*step(now,was);
    c=mix(c,vec3(.93,.65,.19),fresh); c=mix(c,cream*vec3(.985,.97,.94),gone);
    float rim=.12+.07*n1(q.x*5.+vr*9.); c=mix(c,cream,max(smoothstep(rim+aa,rim,d),(1.-gone)*uComp*step(now,was)*smoothstep(rim+aa,rim,now-q.y)));
    c*=paper(vec2(q.x*.09+vr*.37,q.y*.09)); float s=shade(vec3(q.xy,0.),vr-1.,${GAP.toFixed(1)}); c*=mix(vec3(1.),vec3(.62,.60,.70),s); c*=.86+.14*smoothstep(0.,1.1,q.y); gl_FragColor=vec4(c,a); }`;
const LANDV = `varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(q.x-${X0}.,0.,${Z0}.-q.y,1.); }`;
const LANDF = `varying vec2 q; uniform vec2 uFade; ${COMMON}
  float torn(vec2 p,float k){ return n2(p*1.7+k)*.16+n2(p*5.+k)*.07; }
  // one sheet of sea paper lying on the next, its edge a set way out from the coast
  vec3 sheet(vec3 under,vec3 c,float far,float k,vec2 p,float d,vec2 lamp){ float e=d+far+torn(p*.45,k)*far*.75, s=coast(p+lamp*.42)+far+torn((p+lamp*.42)*.45,k)*far*.75; float aa=fwidth(e)+.02; under*=1.-.2*smoothstep(-.15,.25,s)*(1.-smoothstep(-aa,aa,e)); vec3 f=mix(vec3(.90,.92,.87),c,smoothstep(.1,.1+aa,e)); return mix(under,f,smoothstep(-aa,aa,e)); }
  void main(){ vec2 p=q; float d=coast(p); vec2 lamp=vec2(L.x,-L.z)/L.y;
    vec3 c=vec3(.50,.665,.675); c=sheet(c,vec3(.585,.73,.725),3.4,11.,p,d,lamp); c=sheet(c,vec3(.69,.805,.78),1.35,5.,p,d,lamp);
    float e=d+torn(p,2.)*.55, aa=fwidth(e)+.01, s=coast(p+lamp*.4)+torn(p+lamp*.4,2.)*.55; c*=1.-.3*smoothstep(-.12,.14,s)*(1.-smoothstep(-aa,aa,e));
    vec3 land=mix(vec3(.965,.933,.863),vec3(.60,.70,.49)*(.97+.05*n2(p*.6)),smoothstep(.13,.13+aa,e)); c=mix(c,land,smoothstep(-aa,aa,e)); c*=paper(p*.075);
    float r=floor(p.y/${GAP.toFixed(1)}); if(d>-7.)c*=mix(vec3(1.),vec3(.64,.64,.74),shade(vec3(p.x,0.,0.),r,p.y-r*${GAP.toFixed(1)}));
    gl_FragColor=vec4(c,1.); }`;

export async function landWorld(canvas, D, moved) {
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 5, 600), G = await ground(D);
  if (!ren.capabilities.maxVertexTextures) throw Error('no vertex textures');
  const LINEAR = 1006, hillTex = new T.DataTexture(new Uint8Array(G.W * G.H * 4), G.W, G.H, T.RGBAFormat); hillTex.magFilter = hillTex.minFilter = LINEAR;
  const coastTex = new T.CanvasTexture(G.coast); coastTex.flipY = false; coastTex.generateMipmaps = false; coastTex.magFilter = coastTex.minFilter = LINEAR; coastTex.colorSpace = '';
  const paperTex = paperTexture({ size: 512, units: 1, hatch: 260, lean: 6, seed: 4 }); paperTex.colorSpace = '';
  const u = { uHill: { value: hillTex }, uCoast: { value: coastTex }, uPaper: { value: paperTex }, uComp: { value: 0 } };
  const mat = (vertexShader, fragmentShader, more) => new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: T.DoubleSide, ...more });
  const flat = new T.PlaneGeometry(900, 900); flat.translate(X0, 60, 0); const sea = new T.Mesh(flat, mat(LANDV, LANDF)); sea.frustumCulled = false; scene.add(sea);
  const strip = new T.InstancedBufferGeometry(), N = 140, pos = [], ix = []; for (let i = 0; i <= N; i++) { const x = i / N * WIDE; pos.push(x, 0, 0, x, 1, 0); if (i < N) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } }
  strip.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); strip.setIndex(ix); strip.setAttribute('row', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: ROWS }, (_, i) => i)), 1)); strip.instanceCount = ROWS;
  const hills = new T.Mesh(strip, mat(HILLV, HILLF, { alphaToCoverage: true })); hills.frustumCulled = false; hills.renderOrder = -1; scene.add(hills);
  // the bird, a cut-out card, and its shadow on the paper behind
  const load = new T.TextureLoader(), card = new T.PlaneGeometry(1, 1), one = (tint, order) => { const m = new T.Mesh(card, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, o: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D t; uniform float o; varying vec2 v; void main(){ vec4 c=texture2D(t,v${tint ? ',2.' : ''}); gl_FragColor=vec4(${tint ? 'vec3(.12,.1,.16),c.a*.33*o' : 'c.rgb,c.a*o'}); }` })); m.renderOrder = order; m.visible = false; scene.add(m); return m }, dark = one(1, 8), bird = one(0, 9);
  const SIZE = 12.5; let shape = [1, 1], id = '';

  const st = { at: 0, to: 0, comp: 0, compTo: 0, yaw: .1, yawTo: .1, tilt: 0, tiltTo: 0, spot: null, from: null, fly: 1, cur: 'none' }; let B = null, swap = null, run = 0, last = 0, seen = true, w = 1, h = 1, room = [.2, .3], ratio = Math.min(devicePixelRatio || 1, 2), slow = [], drops = 0;
  const data = hillTex.image.data, v = new T.Vector3();
  function fill() {                           // the heights between two periods, or between two birds
    const a = Math.min(4, Math.floor(st.at)), f = st.at - a, A = B.h[a], C = B.h[a + 1], O = B.h[0], k = swap ? swap.k : 1;
    for (let i = 0, j = 0; i < A.length; i++, j += 4) { let n = A[i] + (C[i] - A[i]) * f, o = O[i]; if (k < 1) { n = swap.h[i] + (n - swap.h[i]) * k; o = n } data[j] = n * 255 + .5; data[j + 1] = o * 255 + .5 } hillTex.needsUpdate = true;
  }
  const perch = () => { const p = G.peak(B, Math.round(st.to)); return [p[0] / 10, G.at(B, p, st.to) * TALL, p[1] / 10] };
  function place() {                          // the bird flies in a low arc from one highest hill to the next
    const a = st.from, b = st.spot, k = st.fly, e = k * k * (3 - 2 * k), far = Math.hypot(b[0] - a[0], b[2] - a[2]), lift = Math.sin(k * Math.PI) * Math.min(9, far * .25);
    const x = a[0] + (b[0] - a[0]) * e - X0, y = a[1] + (b[1] - a[1]) * e + lift, z = Z0 - (a[2] + (b[2] - a[2]) * e), s = SIZE * Math.min(1, .62 + w / h * .38) * (w / h < .9 ? 1.25 : 1), W = s * shape[0], H = s * shape[1];
    bird.quaternion.copy(cam.quaternion); dark.quaternion.copy(cam.quaternion); bird.scale.set(W, H, 1); dark.scale.set(W, H, 1); v.set(0, H * .5 + .2, 0).applyQuaternion(cam.quaternion); bird.position.set(x + v.x, y + v.y, z + v.z); v.set(1 + lift * .3, H * .5 - .7 - lift, 0).applyQuaternion(cam.quaternion); dark.position.set(x + v.x, y + v.y, z + v.z); foot = [x, y, z]; v.set(0, H * .5, 0).applyQuaternion(cam.quaternion).add(bird.position); crown = [v.x, v.y, v.z];
  } let foot = [0, 0, 0], crown = [0, 0, 0];
  // The camera backs off until all of Britain, hills included, fits between the title and the panel.
  const EDGE = [[.8, 0, 1], [16, 0, 1], [65.5, 0, 16], [65.5, TALL, 30], [46, 5, 121], [0, 2, 80], [30, 0, 5], [20, TALL, 95]];
  function aim() {
    const A = w / h, tall = A < .9, up = (tall ? .68 : .64) + st.tilt, y = Math.cos(up), dir = [Math.sin(st.yaw) * y, Math.sin(up), Math.cos(st.yaw) * y], freeT = 1 - room[0] * 2, freeB = -1 + room[1] * 2, side = tall ? .97 : .9; let dist = 200, cx = 0, cy = 0;
    cam.aspect = A;
    for (let i = 0; i < 7; i++) {
      cam.position.set(dir[0] * dist, dir[1] * dist, dir[2] * dist); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); let l = 9, r = -9, b = 9, t = -9; for (const [e, ht, n] of EDGE) { v.set(e - X0, ht, Z0 - n).project(cam); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y) }
      cx = (l + r) / 2; cy = (b + t) / 2; const k = Math.max((r - l) / 2 / side, (t - b) / (freeT - freeB)); if (i < 6) dist *= k;
    }
    cam.projectionMatrix.elements[8] += cx; cam.projectionMatrix.elements[9] += cy - (freeT + freeB) / 2; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  const draw = () => { u.uComp.value = st.comp; if (B && st.spot) place(); ren.render(scene, cam); moved() };
  function tick(t) {
    run = 0; const real = last ? t - last : 16, dt = Math.min(real, 60) / 1000; last = t; let more = false;
    const near = (k, to, rate) => { const d = st[to] - st[k]; if (!d) return false; if (Math.abs(d) < .002) { st[k] = st[to]; return true } st[k] += d * (1 - Math.exp(-dt * rate)); return more = true };
    if (B) { let f = near('at', 'to', 3.2); if (swap) { swap.k = Math.min(1, swap.k + dt / .9); f = more = true } if (f) fill(); if (swap?.k === 1) swap = null; if (st.fly < 1) { st.fly = Math.min(1, st.fly + dt / 1.3); more = true } }
    near('comp', 'compTo', 6); const a = near('yaw', 'yawTo', 9), b = near('tilt', 'tiltTo', 9); if (a || b) aim(); draw();
    if (more && real < 400) { slow.push(real); if (slow.length === 40) { const mid = slow.sort((a, b) => a - b)[20]; slow = []; if (mid > 40 && drops < 2 && ratio > 1) { drops++; ratio = Math.max(1, ratio * .75); size() } } }      // a slow device gets a softer picture, twice at most
    if (more) wake(); else last = 0;
  }
  function wake() { if (!run && seen) run = requestAnimationFrame(tick) }
  function size() { ren.setPixelRatio(ratio); ren.setSize(w, h, false); aim(); draw() }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { hillTex.needsUpdate = coastTex.needsUpdate = paperTex.needsUpdate = true; wake() });
  const screen = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] }, half = a => Math.tanh(a);
  return {
    ready: ren.compileAsync(scene, cam),
    // still: change at once, with nothing sliding or flying
    show(p, still) { if (!B) return; st.from = st.fly < 1 ? [foot[0] + X0, foot[1], Z0 - foot[2]] : st.spot; st.to = p; st.spot = perch(); st.fly = still || (st.from[0] === st.spot[0] && st.from[2] === st.spot[2]) ? 1 : 0; if (still) { st.at = p; fill(); draw() } wake() },
    bird(name, b, still) {
      const old = B && !still ? B.h[Math.round(st.at)] : null; B = G.bird(b); id = name; swap = old ? { h: old, k: 0 } : null; st.at = st.to = 0; st.spot = st.from = perch(); st.fly = 1; bird.visible = dark.visible = false; fill();
      load.load(new URL(`cut/land-${name}.webp`, import.meta.url).href, t => { if (id !== name) return t.dispose(); bird.material.uniforms.t.value?.dispose(); bird.material.uniforms.t.value = dark.material.uniforms.t.value = t; const { width: a, height: c } = t.image, m = Math.max(a, c); shape = [a / m, c / m]; bird.visible = dark.visible = true; still ? draw() : wake() }); still ? draw() : wake();
    },
    compare(on, still) { st.compTo = on; if (still) st.comp = on; wake() },
    look(yaw, tilt) { if (yaw === undefined) return [st.yawTo, st.tiltTo]; st.yawTo = .5 * half(yaw / .5); st.tiltTo = .3 * half(tilt / .3); wake() },
    awake(on) { seen = on; last = 0; if (on) wake(); else { cancelAnimationFrame(run); run = 0 } },
    resize(a, b, head, panel) { w = a; h = b; room = [Math.min(.4, (a > b * 1.2 ? 26 : head + 6) / h), Math.min(.45, (panel + 14) / h)]; size() },
    height: (p, k = st.to) => G.at(B, p, k) * B.peak, peak: () => G.peak(B, Math.round(st.to)), top: k => G.at(B, G.peak(B, k), k) * B.peak, sure: p => G.sure(B, p),
    birdTop: () => screen(...crown), spot: ([e, n]) => screen(e / 10 - X0, G.at(B, [e, n], st.at) * TALL, Z0 - n / 10),
    // which hill, or which piece of ground, lies under a tap: the nearest strip that the line of sight meets
    pick(x, y) {
      const o = cam.position, d = v.set(x / w * 2 - 1, 1 - y / h * 2, .5).unproject(cam).sub(o).normalize().clone(); let hit = null;
      for (let r = 0; r < ROWS && !hit; r++) { const t = (Z0 - r * GAP - o.z) / d.z, e = (o.x + d.x * t + X0) * 10, up = o.y + d.y * t, n = r * GAP * 10; if (up > 0 && G.land(e, n) && up < G.at(B, [e, n], st.at) * TALL) hit = [e, n] }
      if (!hit) { const t = -o.y / d.y; hit = [(o.x + d.x * t + X0) * 10, (Z0 - o.z - d.z * t) * 10] } return G.land(...hit) ? hit : null;
    }
  };
}
