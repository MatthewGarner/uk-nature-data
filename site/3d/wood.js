// A wood you walk through for a year. What is out, and when, comes from records (wood.json); the wood itself is made up.
// The walk runs along -z, one week every STEP units. Everything in sight shares one date, the date where you stand.
import * as T from './three.min.js';
import * as P from './paper.js';

export const STEP = 5, WEEKS = 52, END = -STEP * WEEKS;
const FAR = END - 70, EYE = 1.55;
export const path = z => 2.3 * Math.sin(z * .043) + 1.1 * Math.sin(z * .101 + 1);
const bank = P.wobble(12), lump = P.wobble(31), smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
const ground = (x, z) => { const d = Math.abs(x - path(z)); return smooth(1, 9, d) * (.75 + .5 * bank((x + z * .6) * .11 + 60)) + smooth(.9, 2.2, d) * .1 * lump(x * .8 + z * .37 + 300) - .06 * (1 - smooth(.6, 1.2, d)) };

// ---- the look of each part of the year. Colours in between are mixed
const LOOK = [
  // week, haze, sky from far to near, light above, light below, sun, sun height, ground a, b, path, grass, bark
  [0, '#dfe3e6', ['#fdf6e6', '#f1e6d8', '#d9dcdf'], '#eef2fb', '#b9b2ad', '#fff0d4', 17, '#a99f86', '#9a9078', '#cdbfa4', '#8b8a68', '#8d7f75'],
  [7, '#e4e4e0', ['#fff8e2', '#f6ead2', '#dfe0da'], '#f3f3f4', '#b8b09f', '#fff2d2', 27, '#a5a07c', '#949370', '#cbbb9c', '#83905f', '#8f8172'],
  [13, '#e3ead9', ['#fffbe0', '#f3f0cb', '#d9e6c9'], '#f7f8ee', '#b0b48f', '#fff4cf', 41, '#97a968', '#86995c', '#cdbb95', '#6f9850', '#8d7e6a'],
  [18, '#d8e8bf', ['#fffdd8', '#f0f4b8', '#cfe2a2'], '#fbffe9', '#a5b678', '#fff6cc', 53, '#85a65a', '#75964f', '#ccb78c', '#5f9446', '#85755f'],
  [25, '#c3d9a4', ['#fdfbc8', '#e0eba2', '#b4cf8b'], '#f4fbd9', '#8fa566', '#fff3bd', 61, '#6d8f4b', '#5f8244', '#c4ab7e', '#4d7f3d', '#76674f'],
  [34, '#d3dba9', ['#fff5c2', '#efe6a0', '#cdd38e'], '#fdf8d8', '#a5a267', '#ffecae', 49, '#7f914c', '#728544', '#c9ab7a', '#698442', '#7a6950'],
  [41, '#eed9ae', ['#fff0c0', '#f8d896', '#e8bf82'], '#fff3d8', '#b99765', '#ffe0a0', 30, '#a5874c', '#957845', '#c79e6c', '#8c8644', '#7f6650'],
  [46, '#ead0b4', ['#ffe6bd', '#f3c79c', '#ddb295'], '#fdeadb', '#b38d74', '#ffd49a', 21, '#b0804c', '#9f7345', '#bd946a', '#978351', '#7f685a'],
  [50, '#dcdadb', ['#fdf0dc', '#eedccb', '#d4d3d6'], '#eef0f8', '#b3a8a3', '#ffeaca', 15, '#a6947c', '#97866f', '#c6b498', '#8c8566', '#877870'],
];
const COL = [1, 3, 4, 5, 7, 8, 9, 10, 11];

// ---- many small shapes gathered into one mesh for each stretch of path and each colour of paper
const CHUNK = 20; class Heap {
  constructor() { this.m = new Map() }
  at(key, z) { const k = key + '|' + Math.floor(-z / CHUNK); let s = this.m.get(k); if (!s) this.m.set(k, s = { key, p: [], n: [], uv: [], i: [] }); return s }
  ribbon(key, pts, w, z, turn = 0, cx = 0, grow = 0) {     // pts [x, y], w(t) full width; upright, turned a little about cx
    const s = this.at(key, z), b = s.p.length / 3, n = pts.length, c = Math.cos(turn), q = Math.sin(turn);
    pts.forEach(([x, y], k) => {
      const [ax, ay] = pts[Math.max(0, k - 1)], [bx, by] = pts[Math.min(n - 1, k + 1)], L = Math.hypot(bx - ax, by - ay) || 1, h = w(k / (n - 1), k) / 2, hw = [Math.max(0, h) + grow, Math.max(0, h) + grow], nx = -(by - ay) / L, ny = (bx - ax) / L;
      for (const e of [1, -1]) { const X = x + nx * hw[0] * e - cx, Y = y + ny * hw[0] * e; s.p.push(cx + X * c, Y, z - X * q); s.n.push(q, 0, c); s.uv.push(X + cx, Y) }
      if (k < n - 1) { const o = b + k * 2; s.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) }
    });
  }
  quads(key, z, rows, normal) { const s = this.at(key, z), b = s.p.length / 3, n = rows[0].length; rows.forEach(r => r.forEach(p => { s.p.push(...p); s.n.push(...normal); s.uv.push(p[0], -p[2]) })); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) { const o = b + j * n + i; s.i.push(o, o + 1, o + n, o + 1, o + n + 1, o + n) } }
  meshes(mats, to) {
    for (const s of this.m.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(s.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(s.n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(s.uv), 2)); g.setIndex(s.i); const m = new T.Mesh(g, mats[s.key]); m.castShadow = !/^(a|b|path)$/.test(s.key); m.receiveShadow = true; to.add(m) }
  }
}

// ---- cut-out cards, all drawn at once. Each has a rank: it is up while its rank is below its subject's level for the date
const KIND = { stand: 0, perch: 1, fly: 2, bark: 3, fall: 4, litter: 5, spray: 6 };
const GL = N => `
  uniform float uT,uOn[${N}],uLeaf,uFall,uZ,uCalm; attribute vec3 iPos; attribute vec4 iBox,iUV,iWho; varying float vTurn,vRnd;   // iBox: width, height, turn, foot; iWho: subject, kind, rank, chance
  vec3 place(){
    float k=iWho.y,r=iWho.w,on=uOn[int(iWho.x+.5)],a=smoothstep(iWho.z*.86,iWho.z*.86+.14,on); vTurn=0.; vRnd=r; vec3 p=vec3(position.x*iBox.x,(position.y-iBox.w)*abs(iBox.y),0.),o=iPos; float t=uT,c,s;
    if(k<.5){ a=min(a*1.12-.12*sin(a*3.14159)*step(.5,a),1.06); float f=(1.-a)*1.75; p.x+=.035*p.y*sin(t*.9+iPos.x*2.+iPos.z); p=vec3(p.x,p.y*cos(f),-p.y*sin(f)); if(a<.02)p*=0.; }
    else if(k<1.5){ float hop=pow(max(0.,sin(t*(.35+.3*r)+r*40.)),24.); p*=smoothstep(0.,.25,a); p.y+=hop*.07; float q=.05*sin(t*.8+r*30.); p.xy=mat2(cos(q),sin(q),-sin(q),cos(q))*p.xy; float d=1.-a; o+=vec3(sign(iBox.x)*-5.*d,3.4*d+sin(d*9.)*.5*d,1.5*d); }
    else if(k<2.5){ float q=t*(.5+.25*r)+r*90.,rest=smoothstep(.6,.85,sin(q*.6)),fl=mix(.15+1.05*(.5+.5*sin(t*(12.+5.*r)+r*50.)),.3+.2*sin(t*1.3+r*9.),rest); p=vec3(p.x*cos(fl),p.y,abs(p.x)*sin(fl))*smoothstep(0.,.3,a); q=t*(.45+.2*r)+r*70.; o+=vec3(1.3*sin(q*1.1)+.4*sin(q*3.1),.5*sin(q*1.7)+.2*sin(q*4.3),.6*sin(q*.9)); c=iBox.z+.5*sin(q*1.3); p.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*p.xy*smoothstep(2.2,3.6,uZ-o.z); }
    else if(k<3.5){ p*=a; p.xy=mat2(cos(iBox.z),sin(iBox.z),-sin(iBox.z),cos(iBox.z))*p.xy; }
    else if(k<4.5){ float v=.35+.3*r; p*=step(iWho.z,uFall)*1.; o.y=mod(iPos.y-t*v,8.5)-.3; o.z=uZ-2.-mod(-iPos.z+uZ*1.,26.); o.x+=.9*sin(t*.7+r*50.)+path0(o.z); c=t*(.8+r)+r*30.; s=.9*sin(t*1.1+r*20.); p=vec3(p.x*cos(s),p.y,p.x*sin(s)); p.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*p.xy; vTurn=1.; }
    else if(k<5.5){ c=iBox.z; p.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*p.xy*a; p=vec3(p.x,.02+p.y*.12,-p.y); vTurn=1.; }
    else { a=smoothstep(iWho.z*.8,iWho.z*.8+.2,uLeaf); c=iBox.z+.03*sin(t*.6+iPos.x+iPos.z*.3); p.xy=mat2(cos(c),sin(c),-sin(c),cos(c))*p.xy*(a<.02?0.:.35+.65*a); }
    return o+p; }`;
const PATH0 = 'float path0(float z){ return 2.3*sin(z*.043)+1.1*sin(z*.101+1.); }';
class Cards {
  constructor() { this.a = [] }
  add(who, kind, x, y, z, w, h, uv, rank, r, turn = 0, foot = 0) { this.a.push([x, y, z, w, h, turn, foot, ...uv, who, KIND[kind], rank, r]); return this.a.length - 1 }
  mesh(u, N, map, side) {
    const g = new T.InstancedBufferGeometry(), n = this.a.length, cut = (o, k) => new T.InstancedBufferAttribute(new Float32Array(this.a.flatMap(q => q.slice(o, o + k))), k);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, 0, 0, 0, 0, 1, 0, -.5, 1, 0, .5, 0, 0, .5, 1, 0]), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(Array(6).fill([0, .25, .97]).flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, .5, 0, .5, 1, 0, 1, 1, 0, 1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]);
    g.setAttribute('iPos', cut(0, 3)); g.setAttribute('iBox', cut(3, 4)); g.setAttribute('iUV', cut(7, 4)); g.setAttribute('iWho', cut(11, 4)); g.instanceCount = n;
    const hook = (m, colour) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PATH0 + GL(N)).replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=iUV.xy+uv*iUV.zw;').replace('#include <begin_vertex>', 'vec3 transformed=place();'); if (colour) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTurn; uniform vec3 uGreen; varying float vTurn,vRnd;').replace('#include <map_fragment>', `#include <map_fragment>
        { float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 gold=vRnd<.4?vec3(.86,.52,.13):vRnd<.75?vec3(.72,.31,.09):vec3(.55,.27,.12); ${side === 'spray' ? 'float g=smoothstep(vRnd*.85,vRnd*.85+.12,uTurn*1.02-.03); vec3 k=mix(uGreen*(.85+.4*fract(vRnd*7.3)),gold,g); diffuseColor.rgb=mix(k*lum*3.,vec3(.97,.95,.84)*lum*1.15,smoothstep(.5,.72,lum));' : 'if(vTurn>.5)diffuseColor.rgb=mix(gold*lum*3.4,vec3(1.,.95,.84)*lum*1.15,smoothstep(.62,.8,lum));'} }`) }; m.customProgramCacheKey = () => side + colour; return m };
    const m = new T.Mesh(g, hook(new T.MeshLambertMaterial({ map, alphaTest: .45, side: T.DoubleSide }), true)); m.customDepthMaterial = hook(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .45, side: T.DoubleSide }), false); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
  }
}

// ---- where everything stands
// size: height in the scene (all larger than life); n: how many cards; near and far: distance from the middle of the path; foot: where a bird's feet are, up from the bottom of its picture
export const CAST = {
  snowdrop: { h: .62, n: 95, near: 1.05, far: 4.5, clump: 7 }, celandine: { h: .5, n: 85, near: 1, far: 4, clump: 6 }, primrose: { h: .6, n: 60, near: 1.05, far: 4, clump: 4 }, anemone: { h: .72, n: 110, near: 1.1, far: 5, clump: 8 }, bluebell: { h: .98, n: 230, near: 1.1, far: 9, clump: 14 }, cuckooflower: { h: .85, n: 45, near: 1.1, far: 4, clump: 4 },
  elfcup: { h: .5, n: 26, near: 1.05, far: 3, clump: 2 }, pennybun: { h: .75, n: 28, near: 1.1, far: 4, clump: 2 }, flyagaric: { h: .85, n: 44, near: 1.1, far: 5, clump: 4 }, amethyst: { h: .62, n: 34, near: 1.05, far: 3.5, clump: 3 },
  velvet: { h: .42, n: 16, bark: 1 }, dryad: { h: .62, n: 12, bark: 1 }, beefsteak: { h: .55, n: 12, bark: 1 }, lichen: { h: .55, n: 60, bark: 1 },
  chiffchaff: { h: .62, foot: .16, face: -1 }, 'willow-warbler': { h: .4, foot: .05, face: -1 }, blackcap: { h: .92, foot: .26, face: -1 }, cuckoo: { h: 1.05, foot: .46, face: 1 }, redwing: { h: .74, foot: .14, face: 1 }, brambling: { h: .68, foot: .3, face: -1 }, robin: { h: .48, foot: .02, face: 1 },
  brimstone: { h: .3, n: 26, fly: 1 }, 'speckled-wood': { h: .28, n: 40, fly: 1 }, 'silver-washed': { h: .36, n: 24, fly: 1 },
};

export function makeWood(W, data, sheet) {
  const names = Object.keys(CAST), N = names.length + 1, LIT = names.length, r = P.dice(1851), scene = W.scene, world = new T.Group(); scene.add(world);
  const on = (k, w) => { if (k === 'robin' || k === 'lichen') return 1; const v = data.on[k], i = Math.floor(w), f = w - i, m = q => v[((q % 52) + 52) % 52]; return m(i) * (1 - f) + m(i + 1) * f };
  const curve = (v, w) => { const i = Math.floor(w), f = w - i; return v[((i % 52) + 52) % 52] * (1 - f) + v[(((i + 1) % 52) + 52) % 52] * f };

  // ---- paper: colours are shared, so the whole wood changes with the season
  const plain = P.paperTexture({ units: 7, seed: 3 }), rough = P.paperTexture({ units: 5, hatch: 1500, lean: 1.2, seed: 9 }), bark = P.paperTexture({ units: 3.2, hatch: 1500, lean: .35, seed: 5 });
  const mats = { a: P.paperMat('#999', rough), b: P.paperMat('#999', rough), path: P.paperMat('#ccc', plain), grass: P.paperMat('#8a8', plain), grass2: P.paperMat('#797', plain), bark: P.paperMat('#887', bark), bark2: P.paperMat('#776', bark), birch: P.paperMat('#e9e2d2', bark), cream: P.paperMat(P.CREAM, plain) };
  const H = new Heap(), xs = []; for (let x = -30; x <= 30; x += Math.abs(x) < 6 ? .3 : .9) xs.push(x);
  // ground: overlapping sheets, each torn along its far edge, with the path laid over them
  let k = 0; for (let z = 14; z > FAR; z -= 2.7, k++) {
    const tear = P.wobble(200 + k), fine = P.wobble(700 + k), far = x => z - 3.1 - .55 * tear((x + 40) * .33) - .14 * fine((x + 40) * 2.1), mid = path(z - 1.5), row = (f, up) => xs.map(x => [x + mid, ground(x + mid, f(x)) + up, f(x)]), key = k % 2 ? 'a' : 'b';
    H.quads(key, z, [row(() => z + .6, -.06), row(() => z - 1.2, .02), row(far, .1)], [0, .9, .43]); H.quads('cream', z, [row(x => far(x) + .3, .06), row(x => far(x) - .07 - .035 * fine(x * 3 + 90), .092)], [0, .8, .6]);
    const w = z => .82 + .1 * Math.sin(z * 1.3), pr = P.wobble(400 + k), ps = [-1, -.6, -.2, .2, .6, 1], pf = q => far(q) + .2 + .1 * pr(q * 4 + 50), prow = (f, up, g = 0) => ps.map(q => { const Z = f(q), X = path(Z) + q * (w(Z) + g + .1 * pr(q * 2 + Z)); return [X, ground(path(Z), Z) + up + .05 * (1 - Math.abs(q)), Z] });
    H.quads('path', z, [prow(() => z + .6, .02), prow(() => z - .7, .07), prow(() => z - 1.9, .1), prow(pf, .15)], [0, .9, .43]); H.quads('cream', z, [prow(() => z + .6, 0, .05), prow(() => z - .7, .05, .05), prow(() => z - 1.9, .08, .05), prow(q => pf(q) - .06, .13, .05)], [0, .9, .43]);
    // grass and ferns standing along the torn edge
    const blade = (key, x, z, h) => { const y = ground(x, z) - .05, d = (r() - .45) * h * .8; H.ribbon(key, [[x, y], [x + d * .25, y + h * .5], [x + d, y + h]], t => .085 * (1 - t) + .008, z) };
    for (let i = 0; i < 46; i++) { const s = r() < .5 ? -1 : 1, d = 1.05 + Math.pow(r(), 1.6) * 9, x = mid + s * d, Z = z - 2.9 + r() * .5; for (let j = 0; j < 3; j++) blade(i % 3 ? 'grass' : 'grass2', x + (r() - .5) * .35, Z, .16 + r() * .3) }
    if (r() < .8) for (const s of [-1, 1]) if (r() < .6) { const x = mid + s * (1.9 + r() * 4), Z = z - 2.5, y = ground(x, Z) - .05; for (let f = -2; f <= 2; f++) { const L = .75 + r() * .5, a = f * .42 + (r() - .5) * .2, at = t => [x + Math.sin(a) * L * t + f * .1 * t * t, y + Math.cos(a) * L * t - .14 * Math.abs(f) * t * t]; H.ribbon('grass2', [0, .33, .66, 1].map(at), t => .03, Z + f * .02); for (let q = 1; q < 11; q++) for (const e of [-1, 1]) { const [X, Y] = at(q / 11), l = .24 * Math.sin((1 - q / 11.5) * 2.2 + .35); H.ribbon('grass2', [[X, Y], [X + Math.cos(a) * e * l, Y - Math.sin(a) * e * l + l * .35]], t => .055 * (1 - t) + .006, Z + f * .02) } } }
  }
  // ---- trees
  const sprays = new Cards(), cards = new Cards(), trunks = [], full = [0, 0, 1, 1]; let sp = 0; const spray = (x, y, z, s) => sprays.add(0, 'spray', x, y, z, s * (r() < .5 ? -1 : 1), s, full, (sp++ * .618) % 1, r(), (r() - .5) * 1.2, .5);
  const tree = (x, z, w, key, limbs, tall = 13) => {
    const y = ground(x, z) - .15, lean = (r() - .5) * .9, e = P.wobble(1000 + trunks.length), turn = (r() - .5) * .3, n = 15, at = t => [x + lean * t + .16 * e(t * 5 + 9), y + tall * t], wide = t => w * (1 - .5 * t) * (1 + .1 * e(t * 26 + 40)) + w * 1.3 * Math.pow(Math.max(0, 1 - t * 9), 2), pts = Array.from({ length: n }, (_, i) => at(Math.pow(i / (n - 1), 1.7)));
    const wd = t => wide(Math.pow(t, 1.7)); H.ribbon('cream', pts, wd, z - .03, turn, x, .055); H.ribbon(key, pts, wd, z, turn, x);
    if (key === 'birch') for (let i = 0; i < 12; i++) { const t = .03 + r() * .6, [X, Y] = at(t), h = wide(t) * (.2 + r() * .35), s = r() < .5 ? -1 : 1; H.ribbon('bark2', [[X + s * wide(t) * .48, Y], [X + s * wide(t) * .48 - s * h, Y + .03]], q => .07 * (1 - q) + .01, z + .015, turn, x) }
    for (let i = 0; i < limbs; i++) { const t = .2 + .4 * (i + r() * .7) / limbs, [X, Y] = at(t), s = i % 2 ? 1 : -1; let a = Math.PI / 2 - s * (.75 + r() * .45), q = [[X, Y]], L = 1.3 + r() * 1.6; for (let j = 0; j < 4; j++) { a += (r() - .5) * .5 + s * .05; const [u, v] = q[j]; q.push([u + Math.cos(a) * L * .45, v + Math.sin(a) * L * .45]) } const lw = w * (.3 + r() * .12); H.ribbon(key, q, t => lw * (1 - .85 * t), z + .02 + i * .004); q.slice(2).forEach(([u, v], j) => { const b = a + (r() - .5) * 1.8, l = .6 + r() * .9; H.ribbon(key, [[u, v], [u + Math.cos(b) * l * .5, v + Math.sin(b) * l * .5], [u + Math.cos(b + .3) * l, v + Math.sin(b + .3) * l]], t => lw * .4 * (1 - .85 * t), z + .02 + i * .004); if (j !== 1) spray(u + Math.cos(b) * l, v + Math.sin(b) * l * .8, z + .12 + r() * .5, 1.7 + r() * 1.1) }) }
    trunks.push({ x, y, z, at, wide, tall, used: false }); return trunks[trunks.length - 1];
  };
  const kinds = ['bark', 'bark', 'bark2', 'birch', 'bark2'], tone = () => kinds[Math.floor(r() * 5)];
  for (let z = 6, i = 0; z > FAR; z -= 2.5 + r() * .8, i++) {
    const s = i % 2 ? 1 : -1; tree(path(z) + s * (2.9 + r() * 1.5), z, .42 + r() * .5, tone(), 5);
    if (r() < .85) tree(path(z) - s * (5.5 + r() * 3.5), z - r(), .4 + r() * .5, tone(), 4); tree(path(z) + s * (9 + r() * 6), z - r() * 2, .4 + r() * .6, tone(), 3); tree(path(z) - s * (13 + r() * 7), z - r() * 2, .5 + r() * .6, tone(), 2);
    if (r() < .55) { const e = r() < .5 ? 1 : -1, x = path(z) + e * (2.5 + r() * 3), y = ground(x, z); for (let j = 0; j < 5; j++) { const a = (j - 2) * .3 + (r() - .5) * .2, l = 1.5 + r() * 1.2; H.ribbon('bark2', [[x, y - .1], [x + Math.sin(a) * l * .5, y + l * .55], [x + Math.sin(a) * l * 1.1, y + l]], t => .07 * (1 - .8 * t), z + .3 + j * .02); spray(x + Math.sin(a) * l * 1.05, y + l * .92, z + .4 + j * .03, .95 + r() * .5) } }
    if (i % 2) spray(path(z) + (r() - .5) * 4, 6 + r() * 1.6, z, 2.6 + r());
  }
  // ---- the cast
  const list = [], who = k => names.indexOf(k), uvOf = k => data.at[k], wide = (k, h) => h * uvOf(k)[2] / uvOf(k)[3], note = (k, x, y, z, rank, top) => list.push({ k, x, y, z, rank, top });
  const spans = k => { const q = []; for (let w = 0; w < 52; w++) if (on(k, w) > .02) q.push(w); const z = new Set; q.forEach(w => { for (let j = 0; j < 9; j++) z.add(w + j); if (w > 43) z.add(w - 52) }); return [...z].filter(w => w < 60) };   // every stretch of path that is in sight while the subject is out
  for (const k of names) {
    const c = CAST[k], S = spans(k); if (c.clump) {
      const m = Math.ceil(c.n * Math.max(1, S.length / 22)); let i = 0; while (i < m) { const w = S[Math.floor((i / m) * S.length)] + r(), z0 = -w * STEP - 1.5, s = r() < .5 ? -1 : 1, d0 = c.near + Math.pow(r(), 1.5) * (c.far - c.near); for (let j = 0; j < c.clump && i < m; j++, i++) { const z = z0 + (r() - .5) * 1.8, d = Math.max(c.near, d0 + (r() - .5) * (c.far > 6 ? 3.5 : 1.7)), x = path(z) + s * d, h = c.h * (.78 + r() * .4), y = ground(x, z) - .03, rank = (i * .618) % 1; cards.add(who(k), 'stand', x, y, z, wide(k, h) * (r() < .5 ? -1 : 1), h, uvOf(k), rank, r()); if (d < 2.6) note(k, x, y + h, z, rank, h) } }
    } else if (c.fly) for (let i = 0; i < c.n; i++) { const z = -S[Math.floor(i / c.n * S.length)] * STEP - r() * 5, x = path(z) + (r() - .5) * 3.6, y = 1 + r() * 1.5, rank = (i * .618) % 1; cards.add(who(k), 'fly', x, y, z, wide(k, c.h), c.h, uvOf(k), rank, r(), (r() - .5) * .5, .5); note(k, x, y + .35, z, rank, .3) }
  }
  // things on bark: the nearest trunks to the path, turned to face you
  const near = trunks.filter(t => Math.abs(t.x - path(t.z)) < 4.6); for (const k of names) { const c = CAST[k]; if (!c.bark) continue; const S = spans(k), room = near.filter(t => S.includes(Math.floor(-t.z / STEP)) && (k === 'lichen' || !t.used)); for (let i = 0; i < Math.min(c.n, room.length); i++) { const t = room[Math.floor(i * room.length / Math.min(c.n, room.length))]; if (k !== 'lichen') t.used = true; const q = k === 'lichen' ? (t.used ? 2.4 : 1.3) + r() * .9 : 1.15 + r() * .7, [x, y] = t.at(q / t.tall), h = c.h * (.8 + r() * .4), rank = (i * .618) % 1; cards.add(who(k), 'bark', x + (r() - .5) * .2, y, t.z + .1, wide(k, h), h, uvOf(k), rank, r(), k === 'lichen' ? r() * 6 : (r() - .5) * .3 + (k === 'velvet' ? 1.57 : 0), .5); note(k, x, y + h * .5, t.z + .1, rank, h) } }
  // birds: each has a branch reaching in over the path, placed where it will be passed while the bird is here
  const flock = names.filter(k => CAST[k].foot !== undefined && k !== 'robin'); let last = 0;
  for (let z = -5, i = 0; z > END - 34; z -= 5.6 + r() * 1.6, i++) {
    const w = -z / STEP - 2, here = flock.filter(k => on(k, Math.max(0, Math.min(51.5, w))) > .3 || on(k, Math.max(0, Math.min(51.5, w - 1.5))) > .3), k = i % 4 === 1 || !here.length ? 'robin' : here[last++ % here.length], c = CAST[k], s = i % 2 ? 1 : -1, low = k === 'robin', y0 = low ? .95 + r() * .4 : 1.9 + r() * .7, d = low ? 1.25 + r() * .4 : 1.05 + r() * .6, x = path(z) + s * d, bx = path(z) + s * 4.1, y = ground(x, z) + y0;
    if (low) { const top = y - .02, b = ground(x, z) - .1, wd = t => .42 + .3 * Math.pow(1 - t, 3); for (const [key, g, dz] of [['cream', .045, -.03], ['bark', 0, 0]]) H.ribbon(key, [[x, b], [x + .02, b + (top - b) * .3], [x + .03, b + (top - b) * .7], [x, top + g * .8]], wd, z + dz, .1 * s, x, g); H.ribbon('bark', [[x - .12, top - .05], [x - .15, top + .22]], t => .2 * (1 - t), z - .01); H.ribbon('bark', [[x + .15, top - .05], [x + .17, top + .13]], t => .13 * (1 - t), z - .01) }   // a broken stump
    else {
      const at = t => [bx + (x - s * .9 - bx) * t, y - .75 + .95 * Math.pow(t, .8) + .07 * Math.sin(t * 7 + i)], tx = t => (bx - x) / (bx - x + s * .9), q = Array.from({ length: 10 }, (_, j) => at(j / 9)), dy = y - at(tx())[1]; q.forEach(p => p[1] += dy); const wd = t => .2 * (1 - .9 * t) + .015; H.ribbon('cream', q, wd, z - .05, 0, 0, .022); H.ribbon('bark2', q, wd, z - .02); tree(bx + s * .15, z - .1, .5, 'bark', 4);
    for (const [q, l] of [[.35, .5], [.7, .35]]) { const X = bx + (x - bx) * q, Y = y - .62 * (1 - q); H.ribbon('bark2', [[X, Y], [X - s * l * .5, Y + l * .6], [X - s * l * .7, Y + l]], t => .05 * (1 - .8 * t), z - .01); spray(X - s * l * .7, Y + l, z - .2, .7) }
    }
    const flip = r() < .75 ? -s * c.face : s * c.face, rank = low ? 0 : .1 + r() * .35; cards.add(who(k), 'perch', x, y + .03, z + .06, wide(k, c.h) * flip, c.h, uvOf(k), rank, r(), 0, c.foot); note(k, x, y + c.h * (1 - c.foot), z, rank, c.h);
  }
  for (let i = 0; i < 150; i++) cards.add(0, 'fall', (r() - .5) * 11, r() * 8.5, -r() * 26, .15 + r() * .1, .27 + r() * .12, uvOf('oak'), i / 150, r(), 0, .5);
  for (let i = 0; i < 900; i++) { const z = 4 - r() * (FAR * -1), d = (r() < .5 ? -1 : 1) * (Math.pow(r(), 1.3) * 5), x = path(z) + d; cards.add(LIT, 'litter', x, ground(x, z) + .1, z, .17 + r() * .08, .3 + r() * .1, uvOf('oak'), r(), r(), r() * 6.3, .5) }
  H.meshes(mats, world);

  // ---- a spray of oak leaves, made from the one drawn leaf
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), im = sheet.image, [u0, v0, uw, vh] = uvOf('oak'), q = P.dice(88); const leaves = []; for (let i = 0; i < 30; i++) { const a = i * 2.4, d = 172 * Math.sqrt((i + .3) / 30); leaves.push([256 + Math.cos(a) * d, 256 + Math.sin(a) * d, a + Math.PI / 2 + (q() - .5) * .9, .8 + q() * .4, d]) }
  leaves.reverse().forEach(([x, y, a, s, d]) => { g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(30,30,10,.55)'; g.shadowBlur = 7; g.shadowOffsetY = 4; const h = 122 * s, w = h * uw / vh; g.drawImage(im, u0 * im.width, (1 - v0 - vh) * im.height, uw * im.width, vh * im.height, -w / 2, -h * .62, w, h); g.restore() });
  const px = g.getImageData(0, 0, 512, 512); for (let i = 0; i < px.data.length; i += 4) if (px.data[i + 3] < 200) { px.data[i + 3] = 0; px.data[i] = 120; px.data[i + 1] = 130; px.data[i + 2] = 80 } g.putImageData(px, 0, 0); const leafMap = new T.CanvasTexture(c); leafMap.colorSpace = T.SRGBColorSpace; leafMap.anisotropy = 4;

  const u = { uT: { value: 0 }, uOn: { value: new Float32Array(N) }, uLeaf: { value: 0 }, uTurn: { value: 0 }, uFall: { value: 0 }, uZ: { value: 0 }, uCalm: { value: 0 }, uGreen: { value: new T.Color('#6f9440') } };
  scene.add(cards.mesh(u, N, sheet, 'cards'), sprays.mesh(u, N, leafMap, 'spray'));

  // ---- the far end: torn sheets round the light, always the same distance ahead
  const sky = new T.Group(), flat = c => { const m = P.paperMat(c, plain); m.fog = false; return m }, skies = ['#fff', '#eee', '#ddd'].map(flat), rim = new T.MeshBasicMaterial({ color: '#fff8ea', side: T.DoubleSide }); rim.fog = false;
  const base = new T.Mesh(new T.PlaneGeometry(300, 200), skies[0]); base.position.set(0, 10, -72); sky.add(base); [[13, 11], [23, 19]].forEach(([rx, ry], i) => { const a = new T.Mesh(new T.ShapeGeometry(P.openingShape(0, 5, rx, ry, 40 + i * 9, .8, 120, .3), 1), skies[i + 1]), b = new T.Mesh(new T.ShapeGeometry(P.openingShape(0, 5, rx, ry, 40 + i * 9, .8, 120, 0), 1), rim); a.position.z = -69 + i * 3; b.position.z = -69.1 + i * 3; sky.add(a, b) }); scene.add(sky);
  scene.fog = new T.Fog('#fff', 9, 58);

  // ---- set the date
  const A = new T.Color, B = new T.Color, mixTo = (to, a, b, f) => to.copy(A.set(a)).lerp(B.set(b), f), sun = W.sun, up = new T.Vector3, side = new T.Vector3, dir = new T.Vector3;
  const greens = [[10, '#aab45a'], [16, '#93ac52'], [22, '#6d9047'], [32, '#5b7d40'], [40, '#74863a'], [52, '#8c8440']];
  return {
    u, list, on, scene,
    level(k, w) { return on(k, w) }, out(w) { return names.filter(k => k !== 'lichen' && k !== 'robin' && on(k, w) > .35) }, leaf: w => [curve(data.leaf, w), curve(data.turn, w)],
    up(n, w) { return on(n.k, w) > n.rank * .86 + .1 },
    set(z, w) {
      const L = w >= 52 ? 52 : w; let i = LOOK.findIndex(q => q[0] > L) - 1; if (i < -1 || i === -2) i = LOOK.length - 1; const a = LOOK[i], b = LOOK[i + 1] || LOOK[0], f = (L - a[0]) / ((b[0] || 52) - a[0]);
      mixTo(scene.fog.color, a[1], b[1], f); W.back = scene.fog.color; skies.forEach((m, j) => mixTo(m.color, a[2][j], b[2][j], f)); mixTo(W.hemi.color, a[3], b[3], f); mixTo(W.hemi.groundColor, a[4], b[4], f); mixTo(sun.color, a[5], b[5], f);
      mixTo(mats.a.color, a[7], b[7], f); mixTo(mats.b.color, a[8], b[8], f); mixTo(mats.path.color, a[9], b[9], f); mixTo(mats.grass.color, a[10], b[10], f); mats.grass2.color.copy(mats.grass.color).multiplyScalar(.8); mixTo(mats.bark.color, a[11], b[11], f); mats.bark2.color.copy(mats.bark.color).multiplyScalar(.72);
      const e = (a[6] + (b[6] - a[6]) * f) * Math.PI / 180; dir.set(-.55 * Math.cos(e), Math.sin(e), .84 * Math.cos(e) + .15).normalize();
      names.forEach((k, j) => u.uOn.value[j] = on(k, w)); const lf = curve(data.leaf, w), tn = curve(data.turn, w); u.uLeaf.value = lf; u.uTurn.value = tn; u.uFall.value = w > 38 ? Math.min(1, Math.max(0, tn - .08) * 1.5) * smooth(52, 50, w) : 0; u.uOn.value[LIT] = w > 38 ? smooth(40, 48, w) : .8 * (1 - smooth(4, 15, w)); if (w > 38 && w < 52) u.uOn.value[LIT] = smooth(40, 48, w) * (1 - .2 * smooth(48, 52, w));
      let j = greens.findIndex(q => q[0] > w); if (j < 1) j = w < 10 ? 1 : greens.length - 1; mixTo(u.uGreen.value, greens[j - 1][1], greens[j][1], Math.max(0, Math.min(1, (w - greens[j - 1][0]) / (greens[j][0] - greens[j - 1][0])))); u.uZ.value = z; sky.position.set(path(z - 30) * .6, 0, z);
    },
    light(z) {     // move the lamp along, in whole steps of the shadow picture so that shadows don't shimmer
      const s = sun.shadow.camera, px = (s.right - s.left) / sun.shadow.mapSize.x, x = path(z - 14), y = 2; up.set(0, 1, 0); side.crossVectors(up, dir).normalize(); const v = new T.Vector3().crossVectors(dir, side), t = new T.Vector3(x, y, z - 15); const a = t.dot(side), b = t.dot(v); t.addScaledVector(side, Math.round(a / px) * px - a).addScaledVector(v, Math.round(b / px) * px - b); sun.target.position.copy(t); sun.position.copy(t).addScaledVector(dir, 40); sun.target.updateMatrixWorld();
    }
  };
}
