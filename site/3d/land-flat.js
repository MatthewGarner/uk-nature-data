// The same hills drawn flat with a pen, for a device that cannot draw in 3D.
import { ground } from './land-field.js';
export function flatLand(old, D, moved) {
  const c = document.createElement('canvas'); for (const a of ['id', 'role']) c.setAttribute(a, old.getAttribute(a)); old.replaceWith(c);      // a canvas that has tried 3D can't be drawn on flat
  let G, B, name, w = 1, h = 1, top = 0, foot = 0, p = 0, comp = 0, img = null, ratio = Math.min(devicePixelRatio || 1, 2); const GAP = 18, x = c.getContext('2d'), scale = () => Math.min((w - 24) / 700, (h - top - foot) / 900), X = e => w / 2 + (e - 340) * scale(), Y = (n, up) => h - foot - (n * .66 + up * 80) * scale();
  function row(k, n, fill, line) { x.beginPath(); let on = false; for (let e = 0; e <= 700; e += 5) { const l = G.land(e, n); if (l) { const y = Y(n, G.at(B, [e, n], k)); if (!on) x.moveTo(X(e), Y(n, 0)); x.lineTo(X(e), y); on = true } if (on && (!l || e === 700)) { x.lineTo(X(e - 5), Y(n, 0)); on = false } } x.fillStyle = fill; x.fill(); x.strokeStyle = line; x.lineWidth = 1.2; x.stroke() }
  function draw() {
    if (!B || w < 2) return; x.setTransform(ratio, 0, 0, ratio, 0, 0); x.fillStyle = '#a9c5c2'; x.fillRect(0, 0, w, h); for (let n = 1240; n > 0; n -= GAP) { if (comp) row(0, n, '#f6eedc', '#2a211966'); row(p, n, '#9db07c', '#2a2119') }
    if (img?.complete && img.width) { const [a, b] = G.peak(B, p), s = Math.min(110, w * .24) / Math.max(img.width, img.height); x.drawImage(img, X(a) - img.width * s / 2, Y(b, G.at(B, [a, b], p)) - img.height * s, img.width * s, img.height * s) } moved();
  }
  return {
    ready: ground(D).then(g => { G = g }), show(k) { p = k; draw() }, bird(id, b) { B = G.bird(b); p = 0; name = id; img = new Image(); img.onload = draw; img.src = new URL(`cut/land-${id}.webp`, import.meta.url).href; draw() }, compare(on) { comp = on; draw() }, look: a => a === undefined ? [0, 0] : undefined, awake() { },
    resize(a, b, head, panel) { w = a; h = b; top = head + 60; foot = panel + 26; c.width = w * ratio; c.height = h * ratio; draw() }, height: (q, k = p) => G.at(B, q, k) * B.peak, peak: () => G.peak(B, p), top: k => G.at(B, G.peak(B, k), k) * B.peak, sure: q => G.sure(B, q),
    birdTop() { const q = G.peak(B, p); return [X(q[0]), Y(q[1], G.at(B, q, p)) - (img?.width ? img.height * Math.min(110, w * .24) / Math.max(img.width, img.height) : 0)] }, spot: q => [X(q[0]), Y(q[1], G.at(B, q, p))], pick(a, b) { const e = (a - w / 2) / scale() + 340, n = (h - foot - b) / scale() / .66; return G.land(e, n) ? [e, n] : null }
  };
}
