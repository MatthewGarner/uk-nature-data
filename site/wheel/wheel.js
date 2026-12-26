// The year wheel in cut paper: one petal for each plant or fungus, longest in the weeks it is most often found. Figures: METHODS, sections F, FU and WH.
// Four layers, from the back: torn sky and far ground, the chosen plant standing on it, near ground, then the wheel. Only the wheel is redrawn when a petal is chosen.
import { fromLeft, light, sizeTo, sheet, hole, hill, flat, wobble, ratio } from '../paper2d.js';
// each petal takes its flower's or fungus's own colour, read off by eye
export const COLOUR = {
  Snowdrop: '#f6f5ec', 'Lesser Celandine': '#f0c531', 'Colt\'s-foot': '#e0a21f', Primrose: '#f0e59f', 'Wood Anemone': '#efdcdf', 'Marsh-marigold': '#e8b01c', Bluebell: '#6d67bf', Cowslip: '#ecca52', Cuckooflower: '#d3aecb', 'Meadow Buttercup': '#f1cf3c', 'Oxeye Daisy': '#f5f0df', 'Common Poppy': '#cf4129', Cornflower: '#4467b4', Corncockle: '#b0567f', 'Bee Orchid': '#a8708c', 'Rosebay Willowherb': '#c25590', 'Himalayan Balsam': '#d98fae', Heather: '#96669c', 'Devil\'s-bit Scabious': '#6a62a6', 'Meadow Saffron': '#c39ad0', 'Corn Buttercup': '#d9c94a', 'Annual Knawel': '#8fa066',
  'Scarlet Elfcup': '#c8322b', 'Jelly Ear': '#7d5440', 'Velvet Shank': '#dd8a2c', 'Yellow Brain': '#f0b52e', 'St George\'s Mushroom': '#e3d0b2', 'Dryad\'s Saddle': '#bf9a63', 'Penny Bun': '#a5632f', 'Fly Agaric': '#d6452a', 'Death Cap': '#b9b36f', 'Giant Puffball': '#efece0', Parasol: '#c89a5b', 'Shaggy Inkcap': '#e9d9b8', 'Amethyst Deceiver': '#8d6bab', 'Scarlet Waxcap': '#cf3d3d', 'Parrot Waxcap': '#6d9a4c', 'Honey Fungus': '#c48a3a', 'Porcelain Fungus': '#dfdcd6', 'Candlesnuff Fungus': '#5b5753', 'Beefsteak Fungus': '#b34732', 'Oyster Mushroom': '#9a9ba0', 'Orange Peel Fungus': '#ee7c2b',
};
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-+$/, ''), still = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2, el = (t, c) => { const e = document.createElement(t); e.className = c; e.setAttribute('aria-hidden', 'true'); return e };
const ang = w => (w - 1) / 53 * TAU - Math.PI / 2;

export async function mountWheel(section, cv, choose) {
  const back = el('canvas', 'wh-back'), near = el('canvas', 'wh-back'), plants = el('div', 'wh-plants'), text = section.querySelector('#fsel'), card = section.querySelector('#pcard'); section.prepend(back, plants, near);
  const size = await fetch(new URL('sizes.json', import.meta.url)).then(r => r.json()).catch(() => ({}));
  let G = null, base = null, petals = [], was = '', stood = '', shown = still.matches ? 1 : 0, sweeping = 0, last = null;

  // ---- every plant can be reached: one bead for each round the wheel, in the order of their seasons, a grip on the chosen one to slide round, and a step either way
  const fig = cv.parentElement, grip = el('div', 'wh-grip'), step = d => { const b = document.createElement('button'); b.className = 'wh-step'; b.textContent = d < 0 ? '‹' : '›'; b.setAttribute('aria-label', d < 0 ? 'The one before it in the year' : 'The next one in the year'); b.onclick = () => { const L = base.list.slots, i = L.findIndex(q => q.f.t === last[1]); choose(L[(i + d + L.length) % L.length].f) }; return b }, back1 = step(-1), on1 = step(1); fig.append(grip, back1, on1);
  // a bead sits by its plant's best week, moved only as far as it takes to leave a finger room between it and the next
  const thread = list => { const L = list.slice().sort((a, b) => a.pk - b.pk).map(f => ({ f, a: ang(f.pk + .5) })), n = L.length, gap = TAU / n * .8; for (let q = 0; q < 400; q++) for (let i = 0; i < n; i++) { const p = L[i], r = L[(i + 1) % n], d = r.a + (i === n - 1 ? TAU : 0) - p.a; if (d < gap) { p.a -= (gap - d) / 2; r.a += (gap - d) / 2 } } return L };
  const nearest = (X, Y) => { const a = Math.atan2(Y - G.cy, X - G.cx), off = q => { const d = Math.abs(q.a - a) % TAU; return Math.min(d, TAU - d) }; return base.list.slots.reduce((m, q) => off(q) < off(m) ? q : m).f };
  const here = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }; let held = false;
  grip.onpointerdown = e => { held = true; grip.setPointerCapture(e.pointerId); e.preventDefault() }; grip.onpointermove = e => { if (!held) return; const f = nearest(...here(e)); if (f.t !== last[1]) choose(f, true) }; grip.onpointerup = grip.onpointercancel = () => { if (held) { held = false; choose(base.list.slots.find(q => q.f.t === last[1]).f) } };
  function beads(x, L, f) {
    for (const q of base.list.slots) { if (q.f === f) continue; const X = G.cx + Math.cos(q.a) * G.B, Y = G.cy + Math.sin(q.a) * G.B; x.beginPath(); x.arc(X, Y, G.small ? 5 : 6, 0, 7); x.fillStyle = L.rim; x.shadowColor = L.shade; x.shadowBlur = 4; x.shadowOffsetY = 2; x.fill(); x.shadowColor = 'transparent'; x.beginPath(); x.arc(X, Y, G.small ? 3.6 : 4.4, 0, 7); x.fillStyle = COLOUR[q.f.v] || '#c9b48a'; x.fill() }
    const q = base.list.slots.find(q => q.f === f), r = cv.getBoundingClientRect(), o = fig.getBoundingClientRect(); if (!q) return; const put = (e, X, Y) => { e.style.left = r.left - o.left + X + 'px'; e.style.top = r.top - o.top + Y + 'px' };
    put(grip, G.cx + Math.cos(q.a) * G.B, G.cy + Math.sin(q.a) * G.B); grip.style.setProperty('--c', COLOUR[f.v] || '#c9b48a'); grip.style.setProperty('--rim', L.rim); put(back1, 22, G.H - 22); put(on1, G.W - 22, G.H - 22);
  }

  // ---- the shape of a petal: the plant's own weeks, with a smooth curve through them
  const curve = (f, w) => { if (w <= f.a || w >= f.b) return 0; const g = i => i < f.a || i > f.b ? 0 : f.p[(i % 53 + 53) % 53], i = Math.floor(w), t = w - i, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return Math.max(0, .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)) };
  const petal = (f, more, seed) => { const { cx, cy, R0, R1 } = G, p = new Path2D(), b = wobble(seed + 40), n = 150, r0 = R0 * .7; for (let i = 0; i <= n; i++) { const r = r0 + (R1 - r0) * curve(f, f.a + (f.b - f.a) * i / n) + more * (1 + .5 * b(i * .45)), q = ang(f.a + (f.b - f.a) * i / n + 1) + (i / n - .5) * 2 * more / Math.max(R0, r); p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(q) * r, cy + Math.sin(q) * r) } p.lineTo(cx, cy); p.closePath(); return p };
  const disc = more => { const { cx, cy, R0 } = G, p = new Path2D(), b = wobble(5); for (let i = 0; i <= 90; i++) { const r = R0 + more + b(i / 90 * 24) * 1.2 * Math.min(1, i / 5, (90 - i) / 5), a = i / 90 * TAU; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r) } return p };

  function ground(L) {      // everything behind the wheel; only when the size or the light changes
    const W = document.documentElement.clientWidth, H = section.clientHeight, s = section.getBoundingClientRect(), c = cv.getBoundingClientRect(), phone = W <= 760, X = c.left - s.left + fromLeft(section) + G.cx, Y = c.top - s.top + G.cy; for (const e of [back, near, plants]) e.style.left = -fromLeft(section) + 'px'; plants.style.width = W + 'px';
    let x = sizeTo(back, W, H); flat(x, W, H, L.sky[3]);
    [[1.27, 2], [1.66, 1], [2.1, 0]].forEach(([k, i]) => { const r = G.R1 * k; sheet(x, hole(W, H, X, Y, r, r, 11 + i * 5), hole(W, H, X, Y, r, r, 11 + i * 5, phone ? 3 : 4.5), L.sky[i], phone ? 7 : 12, L) });
    const far = phone ? H - (text.offsetHeight + (section.querySelector('.src:not([hidden])')?.offsetHeight || 0) + 40) : H - 50; const src = section.querySelector('.src:not([hidden])'); G.foot = phone ? src?.offsetHeight ? s.bottom - src.getBoundingClientRect().top + 7 : 12 : 16; sheet(x, hill(W, H, far, phone ? 6 : 10, 3), hill(W, H, far, phone ? 6 : 10, 3, 3), L.hill[0], 8, L);
    const nh = G.foot + 26; x = sizeTo(near, W, nh); near.style.top = H - nh + 'px'; sheet(x, hill(W, nh, 26, phone ? 3 : 8, 8), hill(W, nh, 26, phone ? 3 : 8, 8, 3), L.hill[1], 7, L);
  }
  function standing(f) {    // the chosen plant comes up from behind the near ground
    const k = slug(f.v), z = size[k], W = document.documentElement.clientWidth, H = section.clientHeight, phone = W <= 760, key = [k, W, H].join(); if (key === stood) return; stood = key;
    card.classList.toggle('stands', !!z && !phone); for (const o of plants.children) { o.classList.remove('up'); setTimeout(() => o.remove(), 600) } if (!z) return;
    const src = new URL(k + '.webp', import.meta.url).href, first = new Image(); first.src = src; first.decode().then(() => {
      if (stood !== key) return; const c = card.getBoundingClientRect(), s = section.getBoundingClientRect(), right = phone ? W - 34 : c.right - s.left + fromLeft(section), room = phone ? Math.min(132, W * .36) : Math.max(150, H - (c.bottom - s.top) - 6), wide = phone ? Math.min(120, W * .3) : c.width, tall = Math.min(phone ? 178 : 440, room, wide * (z[0] > z[1] ? .9 : .82) * z[1] / z[0]), w = tall * z[0] / z[1], many = w < wide * .5 ? phone ? 2 : 3 : 1;
      for (let i = 0; i < many; i++) { const o = i ? new Image() : first, h = tall * [1, .74, .66][i], at = many === 1 ? wide / 2 : phone ? [.68, .22][i] * wide : [.52, .16, .86][i] * wide; o.src = src; o.alt = ''; o.style.cssText = `height:${h}px;left:${right - wide + at - h * z[0] / z[1] / 2}px;bottom:${[4, 0, 2][i]}px;--lean:${[.02, -.05, .06][i]}rad;transition-delay:${i * 90}ms`; plants.append(o); o.offsetWidth; o.classList.add('up') }
    }).catch(() => { });
  }
  function wheel(list, L) { // every petal once, the broadest at the back, kept as one picture
    const { W, H, cx, cy, R0, R1 } = G; const x = sizeTo(base, W, H), phone = W < 500; petals = [];
    x.strokeStyle = L.ink; x.globalAlpha = .45; x.beginPath(); x.arc(cx, cy, R1 + 4, 0, 7); x.stroke(); x.globalAlpha = 1;
    list.slice().sort((a, b) => b.area - a.area).forEach((f, i) => { const face = petal(f, 0, i); petals.push({ f, face }); sheet(x, face, petal(f, phone ? 1.5 : 2.4, i), COLOUR[f.v] || '#c9b48a', phone ? 2.6 : 4.5, L); if (L.veil) { x.fillStyle = L.veil; x.fill(face) } });
  }
  let fit = 0, fitFor = '';
  function fitted(W) {      // on a phone the wheel gives up height until the whole section fits one screen
    const screen = document.documentElement.clientHeight, key = [W, screen, text.offsetHeight, section.querySelector('.src:not([hidden])')?.offsetHeight].join(); if (key === fitFor) return fit; fitFor = key;
    const most = Math.round(Math.min(W * 1.04, Math.max(W * .84, screen * .6))); cv.style.height = most + 'px'; fit = Math.round(Math.max(Math.min(most, W * .84), most - Math.max(0, section.offsetHeight - screen))); cv.style.height = fit + 'px'; return fit;
  }
  function draw(list, chosen, marks, now) {
    last = [list, chosen, marks, now]; const L = light(), box = cv.parentElement, phone = innerWidth <= 760; let W, H;
    if (phone) { W = Math.min(box.clientWidth, 940); H = fitted(W) } else W = H = Math.min(box.clientWidth, box.clientHeight || 820, 900);
    const key = [W, H, section.clientHeight, document.documentElement.clientWidth, ratio(), document.documentElement.dataset.light, text.offsetHeight > 50].join(), fresh = key !== was, R1 = phone ? Math.min(W * .355, H * .36) : W * .372;
    if (fresh) { was = key; sizeTo(cv, W, H); G = { W, H, cx: W / 2, cy: H / 2, R1, R0: R1 * .19, B: Math.min(W, H) / 2 - 10, small: W < 500 }; ground(L); stood = '' } if (fresh || base.list !== list) { list.slots ??= thread(list); base ??= document.createElement('canvas'); base.list = list; wheel(list, L) }
    const x = cv.getContext('2d'), k = ratio(), { cx, cy, R0 } = G, f = list.find(f => f.t === chosen), small = W < 500; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    x.save(); if (shown < 1) { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, W, -Math.PI / 2, -Math.PI / 2 + TAU * shown); x.closePath(); x.clip() } x.drawImage(base, 0, 0, W, H);
    if (f && shown >= 1) sheet(x, petal(f, 0, 77), petal(f, small ? 2.6 : 4, 77), COLOUR[f.v] || '#c9b48a', small ? 7 : 12, L); x.restore();
    sheet(x, disc(0), disc(2), L.disc, small ? 4 : 7, L);
    x.font = `500 ${small ? 17 : 21}px Caveat, cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = x.strokeStyle = L.ink; x.lineWidth = 1.2;
    'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').forEach((m, i) => { const a = ang(1 + (i + .5) * 53 / 12), b = ang(1 + i * 53 / 12); x.fillText(m, cx + Math.cos(a) * (R1 + (small ? 18 : 24)), cy + Math.sin(a) * (R1 + (small ? 15 : 21))); x.beginPath(); x.moveTo(cx + Math.cos(b) * R1, cy + Math.sin(b) * R1); x.lineTo(cx + Math.cos(b) * (R1 + 9), cy + Math.sin(b) * (R1 + 9)); x.stroke() });
    if (f && marks) for (const [d, hue] of [[marks[0], L.ink], [marks[1], L.now]]) { const a = ang(d / 7 + 1); x.strokeStyle = hue; x.lineWidth = 3.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * (R1 - 5), cy + Math.sin(a) * (R1 - 5)); x.lineTo(cx + Math.cos(a) * (R1 + 11), cy + Math.sin(a) * (R1 + 11)); x.stroke() }
    beads(x, L, f);
    const a = ang(now); x.strokeStyle = x.fillStyle = L.hot; x.lineWidth = small ? 1.8 : 2.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * R0 * 1.12, cy + Math.sin(a) * R0 * 1.12); x.lineTo(cx + Math.cos(a) * (R1 + 9), cy + Math.sin(a) * (R1 + 9)); x.stroke(); // the word stands between the two nearest month names, where there is always room
    const t = ang(1 + Math.round((now - 1) / 53 * 12) * 53 / 12); x.font = `700 ${small ? 19 : 24}px Caveat, cursive`; x.fillText('today', Math.max(20, Math.min(W - 26, cx + Math.cos(t) * (R1 + (small ? 27 : 33)))), cy + Math.sin(t) * (R1 + (small ? 17 : 23)));
  }
  const again = () => last && draw(...last);
  // the first time it is seen, the year is dealt out from January round to December
  new IntersectionObserver((e, o) => { if (!e.some(q => q.isIntersecting)) return; o.disconnect(); if (shown >= 1) return; Promise.resolve(section.turning).then(() => { const t0 = performance.now(), step = t => { const q = Math.min(1, (t - t0) / 1500); shown = q < 1 ? 1 - (1 - q) ** 2 : 1; again(); if (q < 1) requestAnimationFrame(step) }; requestAnimationFrame(step) }) }, { threshold: .35 }).observe(cv);
  return {
    draw, standing, again, colour: f => COLOUR[f.v] || '#c9b48a',
    // the petal under a finger is the one on top there, and pressing again goes down to the ones it hides. Beside the petals, the nearest bead
    at(X, Y, again) { const x = base.getContext('2d'), k = ratio(), L = petals.slice().reverse().filter(p => x.isPointInPath(p.face, X * k, Y * k)).map(p => p.f), top = L.findIndex(f => f.t === last[1]); if (L.length) return again && top >= 0 ? L[(top + 1) % L.length] : L[0]; const d = Math.hypot(X - G.cx, Y - G.cy); return d < G.R0 || d > G.B + 24 ? null : nearest(X, Y) },
  };
}
