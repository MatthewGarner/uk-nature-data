// The UK's Starlings as one flock, 1970 to 2024. One paper bird = 1,000 breeding Starlings (METHODS.md, section MU).
// The number of birds comes from surveys; the shape and movement of the flock are made up.
import * as T from './three.min.js';
import * as P from './paper.js';

const $ = q => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the numbers ----------
const CHANGE = { 1970: -85.03, 1995: -61.12, 2014: -23.05, 2019: -18.81, 2024: 0 };   // % change from that year to 2024, UK
const PAIRS_2016 = 1750000, PER = 1000;
const known = Object.keys(CHANGE).map(Number), logLevel = known.map(y => -Math.log(1 + CHANGE[y] / 100));
const level = y => { let k = 0; while (k < known.length - 2 && y > known[k + 1]) k++; const f = (y - known[k]) / (known[k + 1] - known[k]); return Math.exp(logLevel[k] + (logLevel[k + 1] - logLevel[k]) * f) };
const birdsIn = y => 2 * PAIRS_2016 * level(y) / level(2016);
const N = Math.round(birdsIn(1970) / PER);
const words = n => 'about ' + (n / 1e6).toPrecision(2) + ' million';

// ---------- the page's controls ----------
const st = { year: 1970, ghosts: 0, ghostsTo: 0, t: 40, yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0, play: null, dirty: true };
const yr = $('#yr');
function label() {
  const y = Math.round(st.year), n = birdsIn(y), gone = Math.round((1 - n / birdsIn(1970)) * 100);
  $('#yy').textContent = y; $('#nn').textContent = words(n) + ' Starlings'; $('#gone').textContent = y === 1970 ? 'the full flock' : `${gone}% fewer than in 1970`;
  yr.setAttribute('aria-valuetext', `${y}: ${words(n)} Starlings breeding in the UK`); yr.style.setProperty('--f', (st.year - 1970) / 54);
}
function setYear(y, fromSlider) { st.year = Math.max(1970, Math.min(2024, y)); if (!fromSlider) yr.value = st.year; label(); st.dirty = true }
function playing(on) { st.play = on ? { from: st.year >= 2023.5 ? 1970 : st.year, at: null } : null; $('#play').innerHTML = on ? 'stop' : 'play<span>&nbsp;the years</span>'; $('#play').setAttribute('aria-pressed', on); if (on) wake() }
yr.oninput = () => { if (st.play) playing(false); setYear(+yr.value, true); wake() };
yr.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); if (st.play) playing(false); setYear(Math.round(st.year) + d); wake() } };
$('#play').onclick = () => playing(!st.play);
$('#miss').onclick = () => { st.ghostsTo = 1 - st.ghostsTo; if (st.ghostsTo && st.year < 1971 && !st.play) playing(true);   // nobody is lost yet in 1970, so set the years going
  $('#miss').setAttribute('aria-pressed', !!st.ghostsTo); if (calm) st.ghosts = st.ghostsTo; wake() };
const call = new Audio(); call.preload = 'none'; call.src = 'audio/starling.mp3';
const callOff = () => { $('#call').setAttribute('aria-pressed', false); $('#call').innerHTML = '♪ hear<span>&nbsp;one</span>' };
$('#call').onclick = () => { if (call.paused) { call.currentTime = 0; call.play().then(() => { $('#call').setAttribute('aria-pressed', true); $('#call').textContent = '♪ stop' }).catch(callOff) } else { call.pause(); callOff() } }; call.onended = callOff;
const dlg = $('#how'); $('#info').onclick = () => dlg.showModal(); dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x')) dlg.close() };
label();

// ---------- the paper scene ----------
const canvas = $('#scene'); let W;
try { W = P.world(canvas) } catch (e) { document.body.classList.add('no3d'); throw e }
const { ren, scene, cam } = W, SUN = [9, 5.5];
const plain = P.paperTexture({ units: 13, seed: 3 }), grass = P.paperTexture({ units: 11, hatch: 1500, lean: .7, seed: 5 }), rough = P.paperTexture({ units: 9, hatch: 2600, lean: 1.1, seed: 9 });
const cream = P.paperMat(P.CREAM, plain);
scene.background = new T.Color('#f8e3b4');

// sky: torn sheets, each with a wider opening than the one behind
const flat = (c, z) => { const m = new T.Mesh(new T.PlaneGeometry(240, 160), P.paperMat(c, plain)); m.position.set(0, 20, z); m.receiveShadow = true; scene.add(m) };
flat('#fbe6b0', -34);
{ const d = new T.Mesh(new T.CircleGeometry(4.3, 80), P.paperMat('#ee8f55', plain)); d.position.set(SUN[0], SUN[1], -32.6); d.castShadow = d.receiveShadow = true; scene.add(d); }
[['#fbd592', 9, 8], ['#f7bd80', 15.5, 13.5], ['#eda27a', 23, 19.5], ['#d98a7e', 31.5, 26], ['#b2748a', 41, 33.5], ['#7d6189', 52, 42.5]].forEach(([c, rx, ry], i) => {
  const z = -31 + i * 3.1, seed = 11 + i * 5;
  scene.add(P.sheet(P.openingShape(SUN[0], SUN[1], rx, ry, seed, .55, 90, .22), P.openingShape(SUN[0], SUN[1], rx, ry, seed, .55, 90, 0), z, c, plain, cream));
});

// land: rolling hills cut from paper, darker as they come nearer
const H = [
  { z: -13, c: '#a97588', y: 1.4, a: 1.7, k: .06, s: 21 }, { z: -9, c: '#8a5f74', y: -.3, a: 1.5, k: .075, s: 22 },
  { z: -4.5, c: '#6f5562', y: -2.2, a: 1.2, k: .08, s: 23, map: grass }, { z: 1, c: '#5b5148', y: -4.3, a: .9, k: .09, s: 24, map: grass }, { z: 6.5, c: '#443d35', y: -6.2, a: .8, k: .1, s: 25, map: rough }];
H.forEach(h => { const n = P.wobble(h.s), e = P.wobble(h.s + 50); h.f = x => h.y + h.a * n((x + 100) * h.k) + .06 * e((x + 100) * 1.7); scene.add(P.sheet(P.hillShape(h.f, -80, 80, -60), P.hillShape(h.f, -80, 80, -60, .5, x => .13 + .05 * e((x + 90) * 2.3)), h.z, h.c, h.map || plain, cream)) });
const cut = (hill, dz, color, draw, seed) => { const s = new P.Strokes(); draw(s, P.dice(seed), hill.f); const m = s.mesh(P.paperMat(color, plain)); m.position.z = hill.z + dz; scene.add(m) };
cut(H[1], -.6, '#5a3c55', (s, r, f) => { for (const [x, h] of [[-27, 3.4], [-24.6, 4.1], [-22.5, 3], [-3.4, 3.2], [-1.4, 2.6], [21, 3.6], [23.4, 4.4], [26, 3.2], [39, 4], [-41, 4.2]]) P.bareTree(s, r, x, f(x) - .2, h) }, 4);
cut(H[2], -.5, '#3b2a38', (s, r, f) => { for (const [x, h] of [[-13.5, 7], [-33, 6.6], [15.6, 5.9], [18.8, 7.8], [34, 6.5], [-6.8, 5.2]]) P.bareTree(s, r, x, f(x) - .3, h) }, 8);
cut(H[1], -1, '#5d4258', (s, r, f) => {          // a village church among roofs
  const b = f(5) - .6, x = 5; s.poly([[x, b], [x + 1.15, b], [x + 1.15, b + 2.3], [x, b + 2.3]]); s.poly([[x - .1, b + 2.25], [x + 1.25, b + 2.25], [x + .575, b + 4.7]]); s.poly([[x + 1, b], [x + 4, b], [x + 4, b + 1.2], [x + 1, b + 1.2]]); s.poly([[x + .95, b + 1.15], [x + 4.15, b + 1.15], [x + 3.75, b + 2], [x + 1.1, b + 2]]);
  for (const [a, w, h] of [[-3.2, 1.7, .9], [-1.2, 1.3, .8], [10.6, 1.6, .95]]) { const y = f(a) - .5; s.poly([[a, y], [a + w, y], [a + w, y + h], [a, y + h]]); s.poly([[a - .12, y + h - .04], [a + w + .12, y + h - .04], [a + w * .82, y + h + .6], [a + w * .18, y + h + .6]]); s.poly([[a + w * .25, y + h + .4], [a + w * .25 + .2, y + h + .4], [a + w * .25 + .2, y + h + .95], [a + w * .25, y + h + .95]]) }
}, 6);

// reeds, where Starlings come down to sleep: three rows at the front
const reeds = [['#4f3b3b', '#a87a62', 9, 2.1, 4.2, 30], ['#38292e', '#7d5548', 12.5, 2.1, 4.8, 31], ['#211a1e', '#46323a', 16, 2.6, 4.6, 32]].map(([c, head, z, gap, h, seed]) => {
  const g = new T.Group(), s = new P.Strokes(), pl = new P.Strokes(), r = P.dice(seed), n = P.wobble(seed); for (let x = -48; x < 48; x += gap * (.3 + r() * .9)) { const clump = .5 + .5 * n((x + 60) * .16); P.reed(s, pl, r, x, -2, 2 + h * (.45 + r() * .55) * (.35 + clump), .25 + r() * 1.3) }
  g.add(s.mesh(P.paperMat(c, plain))); const heads = pl.mesh(P.paperMat(head, plain)); heads.position.z = .06; g.add(heads); const bank = P.wobble(seed + 9); g.add(P.sheet(P.hillShape(x => bank((x + 60) * .3) * .35, -60, 60, -40), null, .2, c, rough)); g.position.z = z; scene.add(g); return g });

// the pair of Starlings from Naumann's plate, cut out with their branch
const pair = new T.Group(); scene.add(pair);
new T.TextureLoader().load('3d/starlings.webp', t => {
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const g = new T.PlaneGeometry(1, 972 / 1024); g.translate(.5, 0, 0);
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: t, alphaTest: .5, alphaToCoverage: true, side: T.DoubleSide })); m.castShadow = true; m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: .5 });
  pair.add(m); W.redrawShadows(); wake();
});

// ---------- the flock ----------
const u = { uT: { value: st.t }, uLive: { value: 1 }, uTight: { value: 1 }, uGhost: { value: 0 }, uExt: { value: new T.Vector3(14, 6, 7) }, uMid: { value: new T.Vector3(0, 8, -2) }, uSize: { value: .2 } };
const geo = new T.InstancedBufferGeometry();
{ // one folded bird: two swept wings, a body and a short tail. The third number is how much a point rises on the wingbeat
  const v = [[.62, 0, 0], [.16, .13, 0], [.16, -.13, 0], [-.42, .06, 0], [-.42, -.06, 0], [-.66, .13, 0], [-.66, -.13, 0], [.3, .1, 0], [-.16, .1, 0], [-.2, 1, 1], [.12, .58, .5], [.3, -.1, 0], [-.16, -.1, 0], [-.2, -1, 1], [.12, -.58, .5]];
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(v.flat()), 3)); geo.setIndex([0, 1, 2, 1, 3, 2, 3, 4, 2, 3, 5, 6, 3, 6, 4, 7, 10, 8, 10, 9, 8, 11, 12, 14, 14, 12, 13]);
  const r = P.dice(1970), q = new Float32Array(N * 4), rank = new Float32Array(N), order = Array.from({ length: N }, (_, i) => i);
  for (let i = 0; i < N; i++) { let a, b, c, d; do { a = r() * 2 - 1; b = r() * 2 - 1; c = r() * 2 - 1; d = a * a + b * b + c * c } while (d > 1 || d < 1e-4); const far = i % 40 === 0 ? 1 + r() * .22 : 1, k = Math.pow(d, .12) * far; q.set([a * k, b * k, c * k, r()], i * 4); rank[i] = (i + .5) / N }
  geo.setAttribute('q', new T.InstancedBufferAttribute(q, 4)); geo.setAttribute('rank', new T.InstancedBufferAttribute(rank, 1)); geo.instanceCount = N;
}
const flock = new T.Mesh(geo, new T.ShaderMaterial({
  uniforms: u, side: T.DoubleSide,
  vertexShader: `
    uniform float uT,uLive,uTight,uGhost,uSize; uniform vec3 uExt,uMid; attribute vec4 q; attribute float rank; varying float vLit,vGhost,vFar;
    vec3 where(vec3 b,float t,float k){                       // where a bird is at time t; k shrinks the flock as it loses birds
      float s=t*.21; b.xz=mat2(cos(s),sin(s),-sin(s),cos(s))*b.xz;                       // birds stream round inside the flock
      float l=t-b.x*1.5;                                                                  // the tail follows where the head has been
      float side=sin(t*.13+.6), neck=mix(1.,.34,smoothstep(-.15,1.05,b.x*side));          // one end draws out thin
      vec3 p=b*vec3(1.+.16*sin(l*.31),(.62+.24*sin(l*.43+b.x*1.6))*neck,(.8+.15*sin(l*.29))*neck);
      float a=b.x*1.25*sin(t*.17+.4)+.5*sin(l*.37); p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
      p+=.17*sin(p.yzx*vec3(3.1,2.7,3.3)+l*vec3(.7,.5,.6)); p+=.075*sin(p.zxy*6.6+l*vec3(1.1,.9,1.2)); p+=.028*sin(p.yzx*15.+l*1.7);
      return (p*k+vec3(.27*sin(.19*l),.2*sin(.27*l+1.),.3*sin(.23*l)))*uExt+uMid;
    }
    void main(){
      float live=1.-smoothstep(uLive-.004,uLive+.03*step(uLive,.999),rank), k=mix(1.15,uTight,live);   // a lost bird drifts outwards as it goes
      float size=uSize*max(live,uGhost*.92);
      if(size<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 a=where(q.xyz,uT,k),b=where(q.xyz,uT+.07,k),f=normalize(b-a+vec3(1e-5)),r=normalize(cross(f,vec3(0.,1.,0.))),up=cross(r,f);
      float wave=sin(dot(q.xyz,vec3(3.2,1.7,2.1))-uT*1.5), roll=1.15*wave*abs(wave)+(q.w-.5)*.7;           // a turn that ripples through the flock
      vec3 r2=r*cos(roll)+up*sin(roll),u2=up*cos(roll)-r*sin(roll);
      float glide=smoothstep(-.3,.5,sin(uT*1.1+q.w*40.)), beat=mix(.32,.2+.6*sin(uT*17.+q.w*60.),glide);
      vec3 w=a+(f*position.x+r2*position.y+u2*position.z*beat)*size*(.85+.3*q.w);
      vec4 m=modelViewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m;
      vec3 n=normalize(u2+r2*sign(position.y)*beat*.7); vLit=abs(n.z)*.5+max(n.y,0.)*.5; vGhost=1.-live; vFar=clamp((uMid.z+uExt.z-a.z)/(uExt.z*2.4),0.,1.);
    }`,
  fragmentShader: `
    varying float vLit,vGhost,vFar;
    void main(){ vec3 c=mix(vec3(.105,.075,.095),vec3(.25,.19,.26),vLit*.75); c=mix(c,vec3(.52,.33,.38),vFar*vFar*.8); c=mix(c,vec3(1.,.965,.88)*(.86+.14*vLit),smoothstep(.02,.35,vGhost)); gl_FragColor=vec4(c,1.); }`
}));
flock.frustumCulled = false; scene.add(flock);

// ---------- framing: a phone sees a tall slice of the same world, a wide screen a broad one ----------
const FOV = 30; let dist = 45, aim = new T.Vector3();
function frame() {
  const w = canvas.clientWidth, h = canvas.clientHeight, A = w / h, panel = $('#panel').offsetHeight / h, head = Math.min(.3, $('#head').offsetHeight / h);
  const hgt = Math.max(24, 19 / A), t = Math.tan(FOV / 2 * Math.PI / 180); dist = hgt / 2 / t; cam.fov = FOV; cam.aspect = A; cam.far = dist + 60; cam.near = 4;
  const tall = A < .9, cy = tall ? hgt * .5 - 5.6 - hgt * panel : 4.4; aim.set(0, cy, 0); cam.updateProjectionMatrix();
  const seen = z => { const hh = (dist - z) * t; return { l: -hh * A, r: hh * A, b: cy - hh, t: cy + hh, h: hh * 2, w: hh * 2 * A } }, F = seen(0);
  const floor = -.6, top = F.t - F.h * (tall ? head + .02 : .05), ry = (top - floor) / 2;
  if (tall) { u.uExt.value.set(F.w * .34, Math.min(ry * .82, F.w * .52), 6); u.uMid.value.set(0, floor + ry * 1.2, -2); u.uSize.value = .145 }
  else { const x = Math.min(F.w * .27, 15); u.uExt.value.set(x, ry * .82, 9); u.uMid.value.set(Math.min(F.w * .07, 3), floor + ry * 1.16, -2); u.uSize.value = .17 }
  reeds.forEach((g, i) => { const s = seen(g.position.z); g.position.y = s.b + s.h * (tall ? panel + [.075, .035, -.005][i] : Math.max(panel, .13) + [.04, -.03, -.095][i]) });
  const zp = 18, s = seen(zp), size = tall ? s.w * .62 : Math.min(s.h * .5, s.w * .3); pair.scale.setScalar(size); pair.position.set(pair.userData.x = s.l - size * .02, tall ? s.b + s.h * panel + size * .36 : s.b + s.h * Math.max(.36, panel + .2), zp); pair.rotation.y = .1;
  W.redrawShadows(); st.dirty = true;
}
let ratio = Math.min(devicePixelRatio || 1, 2);
function resize() { ren.setPixelRatio(ratio); ren.setSize(canvas.clientWidth, canvas.clientHeight, false); frame(); wake() }
new ResizeObserver(resize).observe(canvas); document.fonts?.ready.then(resize);

// drag to look around the edges of the paper
let drag = null;
canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, a: st.yawTo, b: st.pitchTo }; canvas.setPointerCapture(e.pointerId) };
canvas.onpointermove = e => { if (!drag) return; const lim = (v, m) => m * Math.tanh(v / m); st.yawTo = lim(drag.a - (e.clientX - drag.x) / canvas.clientWidth * .6, .19); st.pitchTo = lim(drag.b + (e.clientY - drag.y) / canvas.clientHeight * .35, .09); wake() };
canvas.onpointerup = canvas.onpointercancel = () => { drag = null };

// ---------- the clock ----------
let run = 0, last = 0, seenIt = true, slow = 0, n = 0;
function draw() {
  const lv = birdsIn(st.year) / PER / N; u.uT.value = st.t; u.uLive.value = lv; u.uTight.value = Math.pow(lv, .22); u.uGhost.value = st.ghosts;
  geo.instanceCount = st.ghosts > .01 ? N : Math.min(N, Math.ceil(N * (lv + .035)));
  pair.position.x = pair.userData.x - Math.max(0, -st.yaw) * 22;      // the branch always reaches in from the edge
  const cy = Math.cos(st.pitch); cam.position.set(aim.x + Math.sin(st.yaw) * cy * dist, aim.y + Math.sin(st.pitch) * dist, Math.cos(st.yaw) * cy * dist); cam.lookAt(aim); ren.render(scene, cam); st.dirty = false;
}
function tick(now) {
  run = 0; const real = last ? now - last : 16, dt = Math.min(real, 60) / 1000; last = now;
  if (st.play) { st.play.at ??= now; const y = st.play.from + (now - st.play.at) / 1000 * 54 / 16; setYear(y); if (y >= 2024) playing(false) }
  if (!calm) st.t += dt; const ease = calm ? 1 : 1 - Math.exp(-dt * 7);
  st.yaw += (st.yawTo - st.yaw) * ease; st.pitch += (st.pitchTo - st.pitch) * ease; st.ghosts += (st.ghostsTo - st.ghosts) * (calm ? 1 : 1 - Math.exp(-dt * 3)); draw();
  if (real < 400 && ++n > 20) { slow = slow * .95 + real * .05; if (n > 70 && slow > 26 && ratio > .9) { ratio = Math.max(.9, ratio * .8); n = 0; slow = 0; ren.setPixelRatio(ratio); ren.setSize(canvas.clientWidth, canvas.clientHeight, false) } }   // a slow phone gets a slightly softer picture
  if (seenIt && (!calm || st.play)) wake();
}
function wake() { if (!run && seenIt) run = requestAnimationFrame(tick) }
new IntersectionObserver(e => { seenIt = e[0].isIntersecting; last = 0; wake() }).observe(canvas);
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) call.pause(), callOff() });
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { W.redrawShadows(); wake() });
resize(); document.body.classList.add('ready');
