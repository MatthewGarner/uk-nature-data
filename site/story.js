// How each screen becomes the next. Before a screen is seen for the first time it lies under a sheet of paper, and on the sheet the last picture turns
// into the new one: the year bends into a ring, the birds on the map gather into dates, 366 springs shrink to the end of a much longer line.
// Then the sheet tears open on the real thing. One line of words goes with each.
// A tap or a key opens the sheet at once. With reduced motion the finished drawing is shown, still, and then the sheet is taken away.
// What is drawn is taken from the screens themselves (peek, given by index.html), so it lands where the real picture is. METHODS section ST2.
import { dice, flat, fromLeft, mix, ratio, sizeTo, wobble } from './paper2d.js';

const TAU = Math.PI * 2, INK = '#2a2119', SOFT = '#6c5d4c', PAGE = '#f2ecdf', RIM = '#fffaf0', HOT = '#b2432f';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const HAND = (size, bold = 500) => `${bold} ${size}px Caveat, cursive`;
const word = (x, text, X, Y, size, colour, align = 'center') => { x.font = HAND(size); x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = colour; x.fillText(text, X, Y) };
// the small curved mark that stands for a flying bird on the map of one bird's year. Two dozen are drawn at a stroke: one by one is slow, and so is one stroke for hundreds that lie over each other
let some = 0; const flush = x => { x.stroke(); x.beginPath(); some = 0 };
const wing = (x, X, Y, a, w) => { if (++some > 24) flush(x); x.moveTo(X - Math.cos(a + .9) * w, Y - Math.sin(a + .9) * w); x.quadraticCurveTo(X, Y, X - Math.cos(a - .9) * w, Y - Math.sin(a - .9) * w) };
const along = (a, b, c, t) => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t * t * c[i]);

/* The seven handovers, by the id of the screen they lead to.
   say: its line. make(g): looks at the screens once, when the drawing is about to start, and gives back draw(x, t), t from 0 (the last picture) to 1 (the new one).
   g: W and H of the sheet, phone, box(element) -> where an element will be on the sheet, r (dice) and peek. open: where the tear begins, as shares of W and H, or a point set by make in g.at */
const STEPS = {
  wheel: {
    say: 'That was a year in the wood. Here’s what flowers, and when.', time: 2000,
    make(g) {
      const b = g.box('#clock') || { x: g.W * .3, y: g.H * .2, w: g.H * .7, h: g.H * .7 }, R = g.phone ? Math.min(b.w * .355, b.h * .36) : b.w * .372, cx = b.x + b.w / 2, cy = b.y + b.h / 2, long = Math.min(g.W - 56, 900), y0 = g.H * (g.phone ? .62 : .66), n = 240, M = [...'JFMAMJJASOND'], hues = g.peek.flowers().map(([w, c]) => { const e = document.createElement('canvas'), y = sizeTo(e, 48, 48); y.shadowColor = 'rgba(80,50,25,.4)'; y.shadowBlur = 8; y.shadowOffsetY = 4; for (const [r, q] of [[19, RIM], [16, c]]) { y.beginPath(); y.arc(24, 23, r, 0, 7); y.fillStyle = q; y.fill(); y.shadowColor = 'transparent' } return [w, e] }); g.at = [cx, cy];
      return (x, t) => {
        // a line that curls: its length and its whole turn change together, so it closes into the wheel's own ring with January at the top
        const e = ease(t), turn = TAU * e, len = lerp(long, TAU * R, e), P = []; let X = 0, Y = 0, a = Math.PI * e - turn / 2, mx = 0, my = 0;
        for (let i = 0; i <= n; i++) { P.push([X, Y, a]); mx += X; my += Y; X += Math.cos(a) * len / n; Y += Math.sin(a) * len / n; a += turn / n }
        const ox = lerp(g.W / 2, cx, e) + (g.phone ? 0 : g.W * .15 * Math.sin(e * Math.PI)) - mx / (n + 1), oy = lerp(y0, cy, e) - my / (n + 1); for (const p of P) { p[0] += ox; p[1] += oy }
        x.lineWidth = 2; x.strokeStyle = INK; x.beginPath(); P.forEach(p => x.lineTo(p[0], p[1])); x.stroke();
        M.forEach((m, i) => { const p = P[Math.round(i / 12 * n)], q = P[Math.round((i + .5) / 12 * n)], out = [Math.sin(q[2]), -Math.cos(q[2])]; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.sin(p[2]) * 9, p[1] - Math.cos(p[2]) * 9); x.stroke(); word(x, m, q[0] + out[0] * 19, q[1] + out[1] * 19, g.phone ? 19 : 23, INK) });
        // each flower stands at its best week on the inside of the line, and grows as the ring closes
        const up = part(t, .1, .9); for (const [w, c] of hues) { const p = P[Math.round(w * n)], z = (g.phone ? 5 : 7) * (.8 + up), d = z + 7, X = p[0] - Math.sin(p[2]) * d, Y = p[1] + Math.cos(p[2]) * d; const s = z / 16 * 48; x.drawImage(c, X - s / 2, Y - s / 2, s, s) }
      };
    },
  },
  bird: {
    say: 'Swallows spend the winter in Africa. Most are back here by the end of April.', time: 2300, wide: 1,
    make(g) {
      const c = g.box('#clock', true) || { x: g.W * .3, y: g.H * .2, w: g.H * .7, h: g.H * .7 }, R = (g.phone ? .355 : .372) * c.w, cx = c.x + c.w / 2, cy = clamp(c.y + c.h / 2, g.phone ? R + 150 : 0, g.H - R - 30), home = g.peek.flock(), box = g.box('#flock') || { x: g.W * .5, y: g.H * .1, w: g.W * .4, h: g.H * .8 };
      const birds = (home.length ? home : Array.from({ length: 300 }, () => [g.r() * box.w, g.r() * box.h])).map(([X, Y, a]) => { const q = (3.3 + g.r() * 1.2) / 12 * TAU - Math.PI / 2, d = R + (g.r() - .5) * 26; return { from: [cx + Math.cos(q) * d, cy + Math.sin(q) * d], to: [box.x + X, box.y + Y], a, late: g.r() * .3, bend: [lerp(cx, box.x + box.w * .5, .6) + (g.r() - .3) * g.W * .3, g.H * (.95 + g.r() * .2)] } }); g.at = [box.x + box.w * .55, box.y + box.h * .7];
      return (x, t) => {
        x.globalAlpha = 1 - part(t, .25, .6); if (x.globalAlpha) { x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();[...'JFMAMJJASOND'].forEach((m, i) => { const a = (i + .5) / 12 * TAU - Math.PI / 2; word(x, m, cx + Math.cos(a) * (R + 22), cy + Math.sin(a) * (R + 22), g.phone ? 19 : 23, i === 3 || i === 4 ? HOT : INK) }) }
        x.globalAlpha = .85; x.strokeStyle = INK; x.lineWidth = g.phone ? 1.1 : 1.4; x.lineCap = 'round'; x.beginPath();
        for (const b of birds) { const u = ease(part(t, .1 + b.late, .7 + b.late)), [X, Y] = along(b.from, b.bend, b.to, u), [X1, Y1] = along(b.from, b.bend, b.to, Math.min(1, u + .02)), a = u > .97 || u === 0 ? b.a : Math.atan2(Y1 - Y, X1 - X); wing(x, X, Y, a, (g.phone ? 2.6 : 4.4) * (1 + 1.1 * Math.sin(u * Math.PI))) } flush(x); x.globalAlpha = 1;
      };
    },
  },
  early: {
    say: 'They don’t turn up on the same day every year, though.', time: 2300, wide: 1,
    make(g) {
      const s = g.peek.springs(), m = g.box('#flock', true) || { x: g.W * .5, y: g.H * .1, w: g.W * .4, h: g.H * .8 }, box = g.box('#springs') || { x: 20, y: g.H * .35, w: g.W - 40, h: g.H * .5 }, dots = (s.length ? s : Array.from({ length: 13 }, (_, i) => [box.w * (.5 + .1 * Math.sin(i * 2)), 14 + i * box.h / 14, 2014 + i])).map(([X, Y, y]) => [box.x + X, box.y + Y, y]), birds = g.peek.flock().map(([X, Y, a], i) => ({ x: m.x + X, y: m.y + Y, a, to: dots[i % dots.length], late: g.r() * .25 + (i % dots.length) / dots.length * .2 })); g.at = dots[dots.length >> 1];
      return (x, t) => {
        dots.forEach(([X, Y, y], i) => { const f = part(t, .25 + i * .03, .5 + i * .03); x.globalAlpha = f; x.fillStyle = 'rgba(201,143,74,.16)'; x.fillRect(box.x + (g.phone ? 50 : 60), Y - 6, box.w - (g.phone ? 66 : 76), 12); word(x, g.phone ? `’${String(y).slice(2)}` : y, box.x + (g.phone ? 42 : 52), Y, g.phone ? 16 : 20, INK, 'right') });
        x.strokeStyle = INK; x.lineCap = 'round'; x.globalAlpha = .85; x.lineWidth = g.phone ? 1.1 : 1.4; x.beginPath(); for (const b of birds) { const u = ease(part(t, b.late, b.late + .5)); if (u >= 1) continue; const X = lerp(b.x, b.to[0], u), Y = lerp(b.y, b.to[1], u) - Math.sin(u * Math.PI) * 40, a = u ? lerp(b.a, Math.atan2(b.to[1] - b.y, b.to[0] - b.x), Math.min(1, u * 5)) : b.a; wing(x, X, Y, a, g.phone ? 2.6 : 4.4) } flush(x); x.globalAlpha = 1;
        dots.forEach(([X, Y], i) => { const f = ease(part(t, .35 + i / dots.length * .2, .75 + i / dots.length * .2)); if (!f) return; x.fillStyle = INK; x.beginPath(); x.arc(X, Y, 4.6 * f, 0, 7); x.fill() });
        const k = part(t, .78, 1) * (dots.length - 1); if (k > 0) { x.lineWidth = 2.6; x.beginPath(); x.moveTo(dots[0][0], dots[0][1]); for (let i = 1; i < dots.length && i - 1 < k; i++) { const f = Math.min(1, k - i + 1); x.lineTo(lerp(dots[i - 1][0], dots[i][0], f), lerp(dots[i - 1][1], dots[i][1], f)) } x.stroke() }
      };
    },
  },
  ice: {
    say: 'Now go back a lot further, to when the ice had just melted.', time: 2900, wide: 1,
    make(g) {
      const s = g.box('#stripes', true) || { x: 20, y: g.H * .3, w: g.W - 40, h: 90 }, hues = g.peek.stripes(), rib = document.querySelector('#ice .ai-time canvas'), high = Math.max(14, s.h - 52), a = { x: s.x + 10, y: clamp(s.y + 8, g.H * .38, g.H * .7), w: s.w - 20, h: high }, z = g.box('#ice .ai-time'), b = z ? { x: z.x + 9, y: z.y, w: z.w - 18, h: z.h } : { x: 40, y: g.H * .8, w: g.W - 80, h: 50 }, mid = { x: 24, y: g.H * .55, w: g.W - 48, h: g.phone ? 46 : 60 }, share = 367 / 11700; g.at = [g.W * .5, g.H * .42];        // 1659 to 2025, as a share of the longer line: true to scale
      const hue = x => { const q = x.createLinearGradient(0, 0, 1, 0); [[0, '#cfdfe4'], [.06, '#c3bc58'], [.2, '#d09a35'], [.45, '#7e9c4a'], [.75, '#c9bd8a'], [1, '#e2d3ae']].forEach(c => q.addColorStop(...c)); return q };
      return (x, t) => {
        const shrink = ease(part(t, .04, .42)), back = ease(part(t, .42, .78)), down = ease(part(t, .8, 1)), L = { x: lerp(mid.x, b.x, down), y: lerp(lerp(a.y, mid.y, shrink), b.y, down), w: lerp(mid.w, b.w, down), h: lerp(lerp(a.h, mid.h, shrink), b.h, down) }, w = lerp(a.w, L.w * share, shrink), X = lerp(a.x + a.w, L.x + L.w, shrink) - w;
        if (shrink) { x.save(); x.beginPath(); x.rect(lerp(X, L.x, shrink), L.y, X - lerp(X, L.x, shrink) + 1, L.h); x.clip(); x.translate(L.x, L.y); x.scale(L.w, L.h); x.fillStyle = hue(x); x.fillRect(0, 0, 1, 1); x.restore() }
        hues.forEach((c, i) => { x.fillStyle = c; x.fillRect(X + i / hues.length * w, L.y, Math.max(.6, w / hues.length + .3), L.h) });
        if (down && rib?.width) { x.globalAlpha = down; x.drawImage(rib, L.x - 9 * L.w / b.w, L.y, L.w + 18 * L.w / b.w, L.h); x.globalAlpha = 1 }        // and it settles as the strip under the wood
        const lab = L.y - 16, size = g.phone ? 18 : 22; x.globalAlpha = 1 - part(t, .05, .2); word(x, '1659', a.x, a.y + a.h + 14, size, SOFT, 'left'); word(x, 'now', a.x + a.w, a.y + a.h + 14, size, SOFT, 'right');
        x.globalAlpha = part(t, .3, .42) * (1 - down); word(x, 'since 1659', L.x + L.w, lab, size, HOT, 'right'); x.globalAlpha = back * (1 - down); word(x, '11,700 years ago', L.x, lab, size, SOFT, 'left'); x.globalAlpha = 1;
        const f = part(t, .38, .44); if (f) { const Y = L.y + L.h / 2, q = lerp(L.x + L.w, L.x, back); x.fillStyle = INK; x.globalAlpha = f; x.fillRect(q - 1.5, L.y - 4, 3, L.h + 8); x.beginPath(); x.arc(q, Y, 9, 0, 7); x.fillStyle = HOT; x.fill(); x.lineWidth = 2.5; x.strokeStyle = RIM; x.stroke(); x.globalAlpha = 1 }
      };
    },
  },
  flocks: {
    say: 'That was 11,700 years. This is just the part since 1970.', time: 2700, wide: 1,
    make(g) {
      const z = g.box('#ice .ai-time', true), rib = document.querySelector('#ice .ai-time canvas'), a = z && z.h ? { x: z.x, y: clamp(z.y, g.H * .4, g.H - z.h - 60), w: z.w, h: z.h } : { x: 24, y: g.H * .7, w: g.W - 48, h: 56 }, bit = 54 / 11700, birds = Array.from({ length: g.phone ? 26 : 44 }, () => ({ x: g.r(), y: g.r(), late: g.r() * .5, z: .6 + g.r() * .8, p: g.r() * 7 })); g.at = [g.W * .5, g.H * .5];       // 1970 to 2024, as a share of the same line: true to scale
      return (x, t) => {
        const f = ease(part(t, .22, .72)), y = lerp(a.y, g.H * .56, f), h = lerp(a.h, g.phone ? 60 : 84, f), wide = a.w * bit, full = g.W + 4, grown = wide * (full / wide) ** f, w = Math.max(3, grown), right = lerp(a.x + a.w, g.W + 2, f), old = a.w * grown / wide;       // the last 54 years grow, at a steady rate, until they fill the sheet
        if (rib?.width && f < .8) { const cut = Math.min(1, right / (old || 1)); x.drawImage(rib, rib.width * (1 - cut), 0, rib.width * cut, rib.height, right - old * cut, y, old * cut, h) }
        x.fillStyle = mix('#c4512f', '#e0a24a', f); x.fillRect(right - w, y, w, h); const size = g.phone ? 18 : 22;
        const s = part(t, 0, .14) * (1 - part(t, .24, .34)); if (s) { x.globalAlpha = s; word(x, '1970 to now', a.x + a.w, a.y - 24, size, HOT, 'right'); x.fillStyle = HOT; x.beginPath(); x.moveTo(right - w / 2 - 6, y - 12); x.lineTo(right - w / 2 + 6, y - 12); x.lineTo(right - w / 2, y - 3); x.fill(); x.globalAlpha = 1 }
        const e = part(t, .66, .8); if (e) { x.globalAlpha = e; word(x, '1970', 22, y + h + 16, size + 3, INK, 'left'); word(x, 'now', g.W - 34, y + h + 16, size + 3, INK, 'right'); x.globalAlpha = 1 }
        for (const b of birds) { const u = part(t, .56 + b.late * .4, 1 + b.late * .4); if (!u) continue; const X = g.W * (b.x + .05 * Math.sin(u * 3 + b.p)), Y = lerp(y, y - g.H * (.04 + .3 * b.y), ease(u)), k = b.z * (g.phone ? 9 : 14) * Math.min(1, u * 3), beat = Math.sin(t * 17 + b.p) * .35; x.strokeStyle = '#8a4426'; x.lineWidth = Math.max(1.4, k * .2); x.lineCap = 'round'; x.beginPath(); x.moveTo(X - k, Y - k * (.25 + beat)); x.quadraticCurveTo(X - k * .4, Y - k * .3, X, Y); x.quadraticCurveTo(X + k * .4, Y - k * .3, X + k, Y - k * (.25 + beat)); x.stroke() }
      };
    },
  },
  around: {
    say: 'So which birds would you see near you on a spring morning?', time: 2500, wide: 1, low: 1,
    make(g) {
      const m = g.peek.around(), box = g.box('#around .ar-map') || { x: g.W * .1, y: g.H * .1 }, all = m ? m.marks.filter((_, i) => i % Math.ceil(m.marks.length / (g.phone ? 750 : 1100)) === 0) : [], ring = m ? [box.x + m.ring[0], box.y + m.ring[1]] : [g.W / 2, g.H / 2]; g.at = ring;
      const birds = all.map(([X, Y, c]) => { const q = g.r() * TAU, d = Math.sqrt(g.r()); return { c, from: [g.W * (.5 + .42 * d * Math.cos(q)), g.H * ((g.phone ? .34 : .6) + (g.phone ? .24 : .27) * d * Math.sin(q))], to: [box.x + X, box.y + Y], late: g.r() * .25, p: g.r() * 7 } }), hues = new Map(); for (const b of birds) hues.has(b.c) ? hues.get(b.c).push(b) : hues.set(b.c, [b]);
      return (x, t) => {
        const all = ease(part(t, .2, .75)); x.lineCap = 'round'; x.lineWidth = lerp(1.6, g.phone ? 2.2 : 3.4, all);
        for (const [c, flock] of hues) { x.strokeStyle = c; x.beginPath(); for (const b of flock) { const u = ease(part(t, .12 + b.late, .55 + b.late)), sway = (1 - u) * 14, X = lerp(b.from[0], b.to[0], u) + Math.sin(t * 9 + b.p + b.from[1] * .012) * sway, Y = lerp(b.from[1], b.to[1], u) + Math.cos(t * 8 + b.p) * sway * .6; wing(x, X, Y, lerp(Math.sin(t * 5 + b.p), b.p, u), lerp(g.phone ? 4.5 : 7, g.phone ? 2.4 : 3.6, u)) } flush(x) }
        const f = ease(part(t, .72, 1)); if (f) { x.globalAlpha = Math.min(1, f * 3); x.strokeStyle = HOT; x.lineWidth = 3.4; x.beginPath(); x.arc(ring[0], ring[1], lerp(g.phone ? 150 : 240, 22, f), 0, 7); x.stroke(); x.globalAlpha = 1 }
      };
    },
  },
  help: {
    say: 'The pale birds have gone missing since the 1990s. We can help bring some of them back.', time: 2600, wide: 1,
    make(g) {
      const pics = g.peek.birds(), cols = g.phone ? 4 : 8, rows = g.phone ? 6 : 4, top = g.H * (g.phone ? .26 : .28), cw = (g.W - 40) / cols, ch = (g.H * .95 - top) / rows, birds = []; g.at = [g.W * .5, g.H * .62];
      if (pics.length) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const p = pics[(j * 5 + i * 3) % pics.length], X = 20 + (i + .5 + (g.r() - .5) * .4) * cw, Y = top + (j + .5 + (g.r() - .5) * .4) * ch, back = g.r() < .55; birds.push({ p, X, Y, back, d: Math.hypot((X - g.W / 2) / g.W, (Y - g.at[1]) / g.H), k: Math.min(cw * .86 / p.w, ch * .86 / p.h, 2.6) }) }
      return (x, t) => { for (const b of birds) { const u = b.back ? ease(part(t, .12 + b.d * .8, .36 + b.d * .8)) : 0, k = b.k * (1 + .16 * Math.sin(u * Math.PI)), w = b.p.w * k, h = b.p.h * k, Y = b.Y - Math.sin(u * Math.PI) * 12; x.globalAlpha = 1 - u; if (u < 1) x.drawImage(b.p.pale, b.X - w / 2, Y - h / 2, w, h); x.globalAlpha = u; if (u) x.drawImage(b.p.full, b.X - w / 2, Y - h / 2, w, h) } x.globalAlpha = 1 };
    },
  },
};

const CSS = `.turn{position:absolute;top:0;z-index:8;height:100%;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}.turn canvas{position:absolute;left:0;top:0;max-width:none}
.turn p{position:absolute;left:max(6vw,calc(50vw - 590px));top:clamp(26px,9vh,84px);margin:0;max-width:min(9.6em,29vw);font:400 clamp(29px,2.9vw,42px)/1.1 var(--f-display);color:${INK};text-wrap:balance;transition:opacity .3s}.turn.wide p{max-width:min(22em,80vw)}.turn.low p{left:42vw;max-width:min(22em,50vw)}.turn.gone{pointer-events:none}.turn.gone p{opacity:0}
.told{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}section:has(>.turn){position:relative}
@media (max-width:760px){.turn p,.turn.wide p{left:22px;right:40px;top:calc(env(safe-area-inset-top,0px) + 22px);max-width:none;font-size:clamp(23px,6.7vw,28px)}.turn.low p{top:auto;bottom:15vh}}`;

export function story(sections, peek) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), style = document.createElement('style'); style.textContent = CSS; document.head.append(style); const all = new Map();
  for (const s of sections) {
    const step = STEPS[s.id]; if (!step) continue; const told = document.createElement('p'); told.className = 'told'; told.textContent = step.say; s.prepend(told); if (s.getBoundingClientRect().top < innerHeight * .9) continue;        // already being read
    const e = document.createElement('div'), cv = document.createElement('canvas'), p = document.createElement('p'); e.className = 'turn' + (step.wide ? ' wide' : '') + (step.low ? ' low' : ''); e.setAttribute('aria-hidden', 'true'); p.textContent = step.say; const paper = document.createElement('canvas'); e.append(paper, cv, p); s.prepend(e); s.dataset.sheet = 'on';        // data-sheet: what is under a sheet keeps still until the sheet has gone
    const q = { s, e, cv, paper, step, before: sections[sections.indexOf(s) - 1], run: 0, on: false, fresh: false }; s.turning = new Promise(r => { q.free = r }); all.set(s, q);        // s.turning: settled as the sheet starts to open, for things that should wait to be seen
    e.addEventListener('click', () => open(q, true)); s.addEventListener('focusin', () => open(q, true)); q.watch = new ResizeObserver(() => { if (q.x && !q.on && (q.W !== document.documentElement.clientWidth || q.H !== s.offsetHeight)) first(q) }); q.watch.observe(s);
  }
  addEventListener('keydown', ev => { if (ev.key === 'Tab' || ev.metaKey || ev.ctrlKey || ev.altKey) return; for (const q of all.values()) if (q.on) open(q, true) });

  // Making the screen after next is heavy work. Whoever is about to do it asks here first, and is held while a sheet is on its way in, playing or opening. The screen under that sheet is never held
  const held = new Set(), busy = s => [...all.values()].some(q => q.s !== s && (q.fresh || q.on || q.opening)), release = () => { for (const h of held) if (!busy(h.s)) { held.delete(h); h.go() } }, rested = () => setTimeout(release, 500);
  function done(q) { if (!all.has(q.s)) return; all.delete(q.s); cancelAnimationFrame(q.run); q.watch.disconnect(); delete q.s.dataset.sheet; q.free(); q.e.remove(); q.cv.width = q.paper.width = 0; rested(); dispatchEvent(new Event('sf-turned')) }
    // the paper is painted once and the drawing moves on a clear sheet over it, so each step only has the moving parts to draw
  function first(q) {
    const W = document.documentElement.clientWidth, H = q.s.offsetHeight; if (!W || !H) return; q.e.style.width = W + 'px'; q.e.style.left = -fromLeft(q.s) + 'px'; { const k = Math.min(ratio(), Math.sqrt(4e6 / W / H)); q.cv.width = Math.round(W * k); q.cv.height = Math.round(H * k); q.cv.style.width = W + 'px'; q.cv.style.height = H + 'px'; q.x = q.cv.getContext('2d'); q.x.setTransform(k, 0, 0, k, 0, 0) } q.px = sizeTo(q.paper, W, H); flat(q.px, W, H, PAGE); q.W = W; q.H = H; set(q); paint(q, 0);
  }
  function set(q) {
    const own = q.e.getBoundingClientRect(), old = q.before.getBoundingClientRect(), g = q.g = { W: q.W, H: q.H, phone: q.W <= 760, r: dice(q.W + 11), peek, at: null }; q.sure = peek.ready(q.s.id);
    // where something is on this sheet; of the last screen (was), where it was while that screen was the one being read
    g.box = (sel, was) => { const n = document.querySelector(sel), r = n?.getBoundingClientRect(); return r && r.width ? { x: r.left - own.left, y: r.top - (was ? old.top : own.top), w: r.width, h: r.height } : null }; q.draw = q.step.make(g);
  }
  function paint(q, t) { const { x, W, H } = q; x.clearRect(0, 0, W, H); x.save(); q.draw(x, t); x.restore() }
  // the tear: a ragged hole that grows from the new picture, with a pale edge like the other cut paper. It only ever grows, so nothing under it is drawn again
  function tear(q, f) {
    const { W, H, g } = q, [cx, cy] = g.at || [W / 2, H / 2], R = (Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.08 + 20) * f, a = wobble(q.W + 5); if (!q.rag) { q.rag = []; for (let i = 0; i <= 160; i++) { const n = i % 160, k = Math.min(1, n / 8, (160 - n) / 8), u = n / 160 * TAU; q.rag.push([Math.cos(u), Math.sin(u), 1 + (.05 * a(n * .14) + .018 * a(n * 1.1 + 60)) * k]) } }
    for (const x of [q.px, q.x]) { x.beginPath(); for (const [c, s, d] of q.rag) x.lineTo(cx + c * R * d, cy + s * R * d); x.closePath(); if (x === q.px) { x.globalCompositeOperation = 'source-atop'; x.lineWidth = 16 * Math.min(1, f * 6); x.strokeStyle = RIM; x.stroke() } x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fill(); x.globalCompositeOperation = 'source-over' }
  }
  // Every movement goes by time shown, not time passed: after a hitch it carries on from where it was, and never jumps ahead
  const clock = (q, tick) => { let last = performance.now(), sum = 0; const step = now => { const real = now - last; last = now; sum += Math.min(real, 50); if (tick(sum, real, now) !== false && all.has(q.s)) q.run = requestAnimationFrame(step) }; q.run = requestAnimationFrame(step) };
  function open(q, soon) {
    if (!all.has(q.s) || q.opening) return; q.opening = true; cancelAnimationFrame(q.run); if (!q.x || calm.matches) return done(q); const D = soon ? 420 : 950; q.free(); q.e.classList.add('gone');
    clock(q, ms => { const f = clamp(ms / D); if (f >= 1) { done(q); return false } tear(q, .001 + .999 * f * f * (2.2 - 1.2 * f)) });
  }
  function play(q) {
    q.on = true; release(); let began = false, from = 0, still = 0, came = 0, idle = 0; const D = calm.matches ? 1 : q.step.time;
    clock(q, (ms, real, now) => {
      const top = q.s.getBoundingClientRect().top; if (Math.abs(top) > innerHeight * .5) { q.on = q.fresh = false; rested(); paint(q, 0); return false }        // scrolled on before it was over: it starts again next time
      // it waits for the page to come to rest, for the new screen to be made, and for a few easy steps in a row, so it doesn't start in the middle of other work. If the new screen still isn't there after 7 seconds, the sheet opens on whatever is
      if (!began) { still = Math.abs(top) < 3 && real < 40 ? still + 1 : 0; if (Math.abs(top) >= 3) return; came ||= now; if (peek.busy()) { still = 0; idle = now } const ready = peek.ready(q.s.id); if (!(ready && (still > 5 || now - Math.max(came, idle) > 1100 || now - came > 3000))) { if (now - came > 7000) { open(q); return false } return } began = true; performance.mark('sf-turn'); from = ms; if (!q.sure) set(q) }
      const t = calm.matches ? 1 : clamp((ms - from) / D); if (t !== q.t) { q.t = t; paint(q, t) } if (ms - from > (calm.matches ? 2600 : D + 380)) { open(q); return false }
    });
  }
  let due = 0; const look = () => { due = 0; const H = innerHeight; for (const q of [...all.values()]) { const top = q.s.getBoundingClientRect().top; if (top < -H * .2) { done(q); continue } if (q.opening) continue; if (!q.x && top < H * 1.05) first(q);
    if (!q.on) { if (top > H * .995) q.fresh = false; else if (!q.fresh && q.x) { q.fresh = true; release(); set(q); paint(q, 0) } }        // as it comes into sight it takes up the last screen as the reader left it
    if (!q.on && top < H * .12) play(q) } };
  addEventListener('scroll', () => { due ||= requestAnimationFrame(look) }, { passive: true }); addEventListener('resize', () => { due ||= requestAnimationFrame(look) }); look();
  // going straight to a screen, out of order: no sheet, because its line follows from the one before
  return { drop: s => { const q = all.get(s); if (q) done(q) }, covered: s => all.has(s),
    quiet: s => busy(s) ? new Promise(go => held.add({ s, go })) : Promise.resolve() };
}
