// Between one screen and the next: strips of torn paper that fan open while the page is moving and are gone when it rests, in colours that lead from one picture to the other.
// Decoration only. Nothing here runs when motion is turned off.
import { fromLeft, light, sizeTo, sheet, hill } from './paper2d.js';
const PAGE = '#f2ecdf';
// for each screen: the strips from the back to the front. The front one is the colour the next screen starts with
const STRIPS = [null, L => ['#33594a', L.sky[1], L.sky[0]], () => ['#e69b4e', '#9dbb95', PAGE], () => ['#c98f4a', '#84b2c8', PAGE], L => ['#587536', '#d09a35', L.ink === '#2a2119' ? '#e4e6dc' : L.sky[2]], () => ['#6c5d4c', '#f3d09a', '#e9b294'], () => ['#84b2c8', '#d9bf8c', '#f0e8d9'], L => [L.sky[2], L.sky[1], L.sky[0]]];
export function seams(sections) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const all = sections.map((s, i) => { if (!STRIPS[i]) return null; const e = document.createElement('div'); e.className = 'seam'; e.setAttribute('aria-hidden', 'true'); s.prepend(e); return { s, e, i, at: '', strips: [0, 1, 2].map(() => e.appendChild(document.createElement('canvas'))) } }).filter(Boolean);
  function paint(q, W, tall) {
    const L = light(), c = STRIPS[q.i](L), under = !!q.s.querySelector(':scope>.turn'), key = [W, tall, under].join(); if (under) c[2] = PAGE;        // a screen still under its sheet (story.js) starts with the sheet's colour
    if (q.at === key) return; q.at = key; q.e.style.width = W + 'px'; q.e.style.left = -fromLeft(q.s) + 'px'; q.e.style.height = tall + 'px';
    q.strips.forEach((cv, j) => { const h = Math.round(tall * [1, .68, .36][j]), x = sizeTo(cv, W, h); q['h' + j] = h; const y = 16, up = tall * .045, seed = q.i * 7 + j * 3; sheet(x, hill(W, h, y, up, seed), hill(W, h, y, up, seed, 3), c[j], 6, L) });
  }
  let due = 0; const move = () => { due = 0; const H = innerHeight, W = document.documentElement.clientWidth, tall = W <= 760 ? 124 : 176; for (const q of all) { const p = q.s.getBoundingClientRect().top / H, on = p > .004 && p < .996; if (!on) { if (q.on) { q.on = false; q.e.style.visibility = 'hidden' } continue } if (!q.on) { q.on = true; q.e.style.visibility = 'visible'; paint(q, W, tall) } const open = Math.sin(Math.PI * p) ** .7; q.strips.forEach((cv, j) => { const o = Math.min(1, Math.max(0, open * 1.25 - (2 - j) * .125)); cv.style.transform = `translate3d(0,${((1 - o) * q['h' + j]).toFixed(1)}px,0)` }) } };
  addEventListener('scroll', () => { due ||= requestAnimationFrame(move) }, { passive: true }); addEventListener('resize', () => { due ||= requestAnimationFrame(move) }); move();
}
