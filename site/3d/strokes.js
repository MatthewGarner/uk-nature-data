// The marks on a sheet of paper, drawn on a canvas. Apart from paper.js because it needs no 3D: the wood's papers are drawn while the 3D is still on its way.
// repeatable chance, so the scene is the same on every visit
export function dice(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// close: how much finer the canvas is for the second set, the same strokes drawn again once the wood is up, for paper that is seen close to
export const WOOD = { plain: { units: 7, size: 256, seed: 3, close: 3 }, rough: { units: 5, hatch: 1500, lean: 1.2, seed: 9, close: 2 }, bark: { units: 3.2, hatch: 1500, lean: .35, seed: 5, close: 2 } };
export function* strokes(c, { size = 512, hatch = 0, lean = .5, seed = 1, sharp = 1 }) {
  c.width = c.height = size * sharp; const x = c.getContext('2d'), r = dice(seed); x.scale(sharp, sharp);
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
