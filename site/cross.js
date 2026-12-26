// A few paper birds that cross the page with the reader, the first time each screen is reached. Decoration only: they stand for no figure.
// They are drawn like the folded birds in 3d/movers.js, on one canvas that is there only while they fly.
import { dice, light, mix } from './paper2d.js';
// each corner: along the body, out along the wing, how far it rises on the wingbeat. tail and body first, then one wing (the other is its mirror)
const SHAPE = {
  swallow: { body: [[.5, 0], [.1, .11], [-.35, .05], [-1.05, .2], [-.5, 0], [-1.05, -.2], [-.35, -.05], [.1, -.11]], wing: [[.26, .05, 0], [.2, .5, .4], [-.5, 1.2, 1], [-.06, .45, .35], [-.12, .05, 0]] },
  kite: { body: [[.46, 0], [.3, .08], [-.3, .08], [-.85, .24], [-.64, 0], [-.85, -.24], [-.3, -.08], [.3, -.08]], wing: [[.24, .05, 0], [.32, .55, .3], [.02, 1.2, .8], [-.1, .6, .35], [-.16, .05, 0]] },
  small: { body: [[.5, 0], [.25, .12], [-.2, .12], [-.68, .13], [-.6, 0], [-.68, -.13], [-.2, -.12], [.25, -.12]], wing: [[.26, .06, 0], [.16, .6, .5], [-.16, .92, 1], [-.22, .4, .35], [-.2, .06, 0]] },
  starling: { body: [[.62, 0], [.3, .11], [-.2, .11], [-.52, .1], [-.52, -.1], [-.2, -.11], [.3, -.11]], wing: [[.26, .06, 0], [.12, .55, .5], [-.3, 1, 1], [-.2, .06, 0]] },
  butterfly: { body: [[.36, 0], [0, .035], [-.36, 0], [0, -.035]], wing: [[.12, .02, 0], [.5, .62, .8], [.05, .8, 1], [-.42, .6, .8], [-.3, .03, 0]] },
};
// who comes with the reader to each screen. beat: wingbeats a second; glide: share of the time with still wings; bound: rises while it beats and dips while it doesn't, as small birds do
const WHO = [null,
  { shape: 'swallow', n: 6, size: 24, body: '#23315c', wing: '#33477c', time: 2100, beat: 6, glide: .45, spread: .34 },
  { shape: 'small', n: 4, size: 22, body: '#4a5a78', wing: '#c98a5e', time: 2600, beat: 8, glide: .4, spread: .3, bound: 1 },
  { shape: 'kite', n: 1, size: 66, body: '#8a4426', wing: '#a9582f', time: 3000, beat: 1.6, glide: .7, spread: .1 },
  { shape: 'butterfly', n: 3, size: 24, body: '#6b6a3a', wing: '#e6e06a', time: 3400, beat: 5, glide: .1, spread: .3, flutter: 1 },
  { shape: 'small', n: 5, size: 17, body: '#7c7a4a', wing: '#99955c', time: 2500, beat: 11, glide: .4, spread: .4, bound: 1 },
  { shape: 'starling', n: 15, size: 17, body: '#2d2a36', wing: '#454052', time: 2000, beat: 9, glide: .25, spread: .2 },
  { shape: 'small', n: 4, size: 19, body: '#c08a4c', wing: '#e3ae3b', time: 2500, beat: 10, glide: .4, spread: .3, bound: 1 },
];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), seen = new Set(); let stop = null;
export function cross(i, down = true) {
  const w = WHO[i]; if (!w || seen.has(i) || calm.matches || document.hidden) return; seen.add(i); stop?.();
  const cv = document.createElement('canvas'), W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d'), r = dice(i * 97 + 5), L = light(), S = SHAPE[w.shape], big = w.size * (W > 760 ? 1.5 : 1); cv.width = W * k; cv.height = H * k; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:29;pointer-events:none'; document.body.append(cv);
  const dim = c => L.veil ? mix(c, L.sky[0], L.ink === '#2a2119' ? .15 : .3) : c, body = dim(w.body), wing = dim(w.wing), shade = mix(wing, body, .6), side = i % 2 ? 1 : -1;
  const all = Array.from({ length: w.n }, (_, n) => ({ late: n ? r() * 420 : 0, off: n ? (r() - .5) * w.spread * H : 0, back: n ? r() * .16 : 0, ph: r() * 9, size: big * (.85 + r() * .3), bend: r() * .06 }));
  // the way across: in from the side near the top, dipping through the page, then up and out
  const way = (b, t) => { const u = t * 1.35 - .17 - b.back; let X = side > 0 ? u * W : (1 - u) * W, Y = H * (.12 + (.46 + b.bend) * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI * .86)) + b.off; if (!down) Y = H - Y; if (w.bound) Y -= Math.abs(Math.sin(t * 13 + b.ph)) * big * .9; if (w.flutter) { Y += Math.sin(t * 21 + b.ph) * big * .7; X += Math.sin(t * 13 + b.ph) * big * .6 } return [X, Y] };
  const t0 = performance.now(); let id = 0;
  const poly = (pts, colour) => { x.beginPath(); pts.forEach(([a, b], j) => x[j ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.lineWidth = big * .07; x.strokeStyle = L.rim; x.stroke(); x.fillStyle = colour; x.fill() };
  function frame(now) {
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); x.lineJoin = 'round'; let flying = false;
    for (const b of all) {
      const t = (now - t0 - b.late) / w.time; if (t < 1) flying = true; if (t < 0 || t > 1) continue; const [X, Y] = way(b, t), [X1, Y1] = way(b, t + .012), a = Math.atan2(Y1 - Y, X1 - X), c = Math.cos(a), s = Math.sin(a), roll = (w.glide > .6 ? 1.1 : .75) + .25 * Math.sin(t * 7 + b.ph), sec = (now - t0) / 1000;
      const rest = Math.sin(sec * 4.2 + b.ph) < w.glide * 2 - 1, beat = rest ? w.bound ? -.1 : .28 : .15 + .75 * Math.sin(sec * w.beat * 6.283 + b.ph), tuck = rest && w.bound ? .35 : 1;        // a small bird shuts its wings between bursts
      const flip = c < 0 ? -1 : 1, rise = rest ? 0 : -.12 * beat, at = ([p, q, z = 0]) => { const v = (q * tuck * Math.sin(roll) - (z * beat * 1.1 + rise) * Math.cos(roll) * flip * flip) * b.size, f = p * b.size; return [X + c * f - s * v * flip, Y + s * f + c * v * flip] };
      poly(S.wing.map(([p, q, z]) => at([p, -q, z])), shade); poly(S.body.map(at), body); poly(S.wing.map(at), wing);
    }
    if (flying) id = requestAnimationFrame(frame); else stop?.();
  }
  stop = () => { cancelAnimationFrame(id); cv.remove(); stop = null }; id = requestAnimationFrame(frame);
}
