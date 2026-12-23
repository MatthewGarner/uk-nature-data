// Cut and torn paper on a flat canvas, for the screens that need no 3D: sheets with a cream edge and a soft shadow, lit by the hour of the day.
// The hour is worked out in the head of index.html, which writes day, low (dawn or dusk) or night on <html data-light>.
export const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const wobble = seed => { const r = dice(seed), v = Array.from({ length: 256 }, () => r() * 2 - 1); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return v[i & 255] * (1 - u) + v[i + 1 & 255] * u } };
// sky: from the outermost sheet to the innermost. veil: laid over coloured paper, so its colours belong to the hour
export const LIGHTS = {
  day: { ink: '#2a2119', soft: '#54452f', sky: ['#efc09c', '#f3d09a', '#f7dfa1', '#faeab9'], hill: ['#9dbb95', '#74966f', '#4c7350'], sun: '#f3bd4e', sea: ['#8fbdc0', '#aacfcb', '#c6dfd4'], rim: '#f6eedc', veil: null, disc: '#f6eedc', hot: '#a53d1f', now: '#c4512f', shade: 'rgba(80,50,25,.42)' },
  low: { ink: '#2a2119', soft: '#412f3b', sky: ['#a99bc0', '#cfa9b8', '#eebca6', '#f9d7ab'], hill: ['#93a08f', '#687f78', '#455f62'], sun: '#ef9a5b', sea: ['#8d9cbc', '#aeb0c9', '#d3bfc6'], rim: '#fbe9d3', veil: 'rgba(214,120,96,.13)', disc: '#fdeed8', hot: '#a53d1f', now: '#c4512f', shade: 'rgba(70,36,60,.42)' },
  night: { ink: '#f6eedc', soft: '#d5d6e2', sky: ['#26356b', '#31447f', '#40568f', '#5a71a4'], hill: ['#24385a', '#1b2c49', '#132138'], sun: '#dfe4ef', sea: ['#1f2d5c', '#2b3d74', '#3b5089'], rim: '#aebfe0', veil: 'rgba(40,58,128,.24)', disc: '#dfe4ef', hot: '#ffd27a', now: '#ff8a66', shade: 'rgba(6,10,34,.62)' },
};
export const light = () => LIGHTS[document.documentElement.dataset.light] || LIGHTS.day;
export const ratio = () => Math.min(2, devicePixelRatio || 1);

let fibre = null;
function fibres() {      // one tile of short fibres, dark and pale
  if (fibre) return fibre; const k = ratio(), c = fibre = document.createElement('canvas'), x = c.getContext('2d'), r = dice(3); c.width = c.height = 320 * k; x.scale(k, k);
  for (const dark of [1, 0]) { x.strokeStyle = dark ? 'rgba(60,38,25,.075)' : 'rgba(255,255,255,.12)'; for (const w of [.5, .8]) { x.lineWidth = w; x.beginPath(); for (let i = 0; i < 520; i++) { const X = r() * 320, Y = r() * 320, a = r() * 7, l = 2 + r() * 5; x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l / 2 + r() * 2, Y + Math.sin(a) * l / 2, X + Math.cos(a) * l, Y + Math.sin(a) * l) } x.stroke() } }
  return c;
}
export function sizeTo(cv, w, h) { const k = ratio(); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.style.width = w + 'px'; cv.style.height = h + 'px'; const x = cv.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); return x }
export function grain(x) { const p = x.createPattern(fibres(), 'repeat'); p.setTransform(new DOMMatrix().scale(1 / ratio())); return p }
// one sheet: its cream edge with a shadow under it, then the coloured face. deep: how far it stands off the sheet behind
export function sheet(x, face, edge, colour, deep, L = light(), fill = 'evenodd') {
  const k = ratio(); x.save(); x.shadowColor = L.shade; x.shadowBlur = deep * 2.2 * k; x.shadowOffsetX = -deep * .7 * k; x.shadowOffsetY = deep * k; x.fillStyle = L.rim; x.fill(edge, fill); x.restore();
  x.fillStyle = colour; x.fill(face, fill); x.fillStyle = x.grain ??= grain(x); x.fill(face, fill);
}
// a sheet with a torn opening. more: how much smaller the opening is, uneven, for the cream edge
export function hole(w, h, cx, cy, rx, ry, seed, more = 0) {
  const p = new Path2D(), a = wobble(seed), b = wobble(seed + 9), n = 420; p.rect(-60, -60, w + 120, h + 120);
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, k = 1 + .035 * Math.sin(t * 2 + seed) + .02 * Math.sin(t * 3 + seed * 2), f = Math.min(1, i / 8, (n - i) / 8), d = (a(i / n * 70) * 5 + a(i / n * 200) * 1.6) * f + more * (1 + .7 * b(i / n * 110) * f); p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * (rx * k - d), cy + Math.sin(t) * (ry * k - d)) }
  p.closePath(); return p;
}
export function hill(w, h, y, high, seed, more = 0) {
  const p = new Path2D(), a = wobble(seed); p.moveTo(-9, h + 40); for (let X = -9; X <= w + 9; X += 3) p.lineTo(X, y - high * Math.sin((X / w + seed * .13) * 3) + a(X * .13) * 1.8 + a(X * .012) * high * .4 - more * (1 + .5 * a(X * .2 + 50))); p.lineTo(w + 12, h + 40); p.closePath(); return p;
}
export function flat(x, w, h, colour) { x.fillStyle = colour; x.fillRect(0, 0, w, h); x.fillStyle = x.grain ??= grain(x); x.fillRect(0, 0, w, h) }
// a cut-out drawing standing at (X, Y), its foot there
export function stand(x, im, X, Y, high, lean, L = light()) { const k = ratio(), w = high * im.width / im.height; x.save(); x.translate(X, Y); x.rotate(lean); x.shadowColor = L.shade; x.shadowBlur = 12 * k; x.shadowOffsetX = -4 * k; x.shadowOffsetY = 6 * k; x.drawImage(im, -w / 2, -high, w, high); x.restore() }
// a long torn strip, corner to corner. more: how much larger, for the cream edge
export function strip(x0, y0, x1, y1, seed, more = 0) {
  const p = new Path2D(), a = wobble(seed), along = Math.abs(x1 - x0) > Math.abs(y1 - y0), n = Math.ceil((along ? x1 - x0 : y1 - y0) / 4), at = (t, side) => { const d = a(t * n * .35 + side * 90) * 1.3 + side * more * (1 + .4 * a(t * n * .5 + 40)); return along ? [x0 - more + (x1 - x0 + 2 * more) * t, (side < 0 ? y0 : y1) + d] : [(side < 0 ? x0 : x1) + d, y0 - more + (y1 - y0 + 2 * more) * t] };
  for (let i = 0; i <= n; i++) p[i ? 'lineTo' : 'moveTo'](...at(i / n, -1)); for (let i = n; i >= 0; i--) p.lineTo(...at(i / n, 1)); p.closePath(); return p;
}
// two colours mixed, both written #rrggbb or rgb(): f = 0 gives the first
export function mix(a, b, f) { const v = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).map(Number), p = v(a), q = v(b); return `rgb(${p.map((n, i) => Math.round(n + (q[i] - n) * f)).join(',')})` }
// a canvas that fills the screen's width behind a section. paint(x, W, H, L, box) gets the section's own box on the page
export function backdrop(host, paint) {
  const cv = document.createElement('canvas'); cv.className = 'wh-back'; cv.setAttribute('aria-hidden', 'true'); Object.assign(cv.style, { position: 'absolute', top: 0, zIndex: -1, pointerEvents: 'none', maxWidth: 'none' }); host.prepend(cv); let was = '';
  const draw = again => { const W = document.documentElement.clientWidth, H = host.clientHeight, box = host.getBoundingClientRect(), key = [W, H, ratio()].join(); if (!H || (key === was && !again)) return; was = key; cv.style.left = -box.left + 'px'; paint(sizeTo(cv, W, H), W, H, light(), box) };
  new ResizeObserver(() => draw()).observe(host); return () => draw(true);
}
// Britain and its sea as torn paper (coast.json, from scripts/coast_paper.py). s: the size of a 10 km square; (X, Y): the bottom left corner of the national grid
let shore = null; export const coastReady = () => shore ??= fetch(new URL('coast.json', import.meta.url)).then(r => r.json());
export function coast(D, name, s, X, Y) { const p = new Path2D(); for (const l of D[name]) { let e = 0, n = 0; for (let i = 0; i < l.length; i += 2) { e += l[i]; n += l[i + 1]; p[i ? 'lineTo' : 'moveTo'](X + e / 10 * s, Y - n / 10 * s) } p.closePath() } return p }
export function island(x, W, H, L, D, s, X, Y, land) {
  flat(x, W, H, L.sea[0]); const k = ratio();
  for (const [name, colour, rim, deep] of [['far', L.sea[1], 2, 6], ['near', L.sea[2], 2, 5], ['land', land, Math.max(1.6, s * .28), Math.max(3, s * .6)]]) { const p = coast(D, name, s, X, Y); x.save(); x.lineJoin = 'round'; x.lineWidth = rim * 2; x.strokeStyle = x.fillStyle = name === 'land' ? L.rim : mix(L.rim, colour, .35); x.shadowColor = L.shade; x.shadowBlur = deep * 2 * k; x.shadowOffsetX = -deep * .6 * k; x.shadowOffsetY = deep * k; x.stroke(p); x.restore(); x.fillStyle = colour; x.fill(p); x.fillStyle = x.grain ??= grain(x); x.fill(p) }
}
