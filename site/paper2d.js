// Cut and torn paper on a flat canvas, for the screens that need no 3D: sheets with a cream edge and a soft shadow, lit by the hour of the day.
// The hour is worked out in the head of index.html, which writes day, low (dawn or dusk) or night on <html data-light>.
export const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
export const wobble = seed => { const r = dice(seed), v = Array.from({ length: 256 }, () => r() * 2 - 1); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return v[i & 255] * (1 - u) + v[i + 1 & 255] * u } };
// sky: from the outermost sheet to the innermost. veil: laid over coloured paper, so its colours belong to the hour
export const LIGHTS = {
  day: { ink: '#2a2119', soft: '#54452f', sky: ['#efc09c', '#f3d09a', '#f7dfa1', '#faeab9'], hill: ['#9dbb95', '#74966f', '#4c7350'], rim: '#f6eedc', veil: null, disc: '#f6eedc', hot: '#a53d1f', now: '#c4512f', shade: 'rgba(80,50,25,.42)' },
  low: { ink: '#2a2119', soft: '#58404a', sky: ['#a99bc0', '#cfa9b8', '#eebca6', '#f9d7ab'], hill: ['#93a08f', '#687f78', '#455f62'], rim: '#fbe9d3', veil: 'rgba(214,120,96,.13)', disc: '#fdeed8', hot: '#a53d1f', now: '#c4512f', shade: 'rgba(70,36,60,.42)' },
  night: { ink: '#f6eedc', soft: '#d5d6e2', sky: ['#26356b', '#31447f', '#40568f', '#5a71a4'], hill: ['#24385a', '#1b2c49', '#132138'], rim: '#aebfe0', veil: 'rgba(40,58,128,.24)', disc: '#dfe4ef', hot: '#ffd27a', now: '#ff8a66', shade: 'rgba(6,10,34,.62)' },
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
