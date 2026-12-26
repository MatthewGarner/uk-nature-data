// How trees came back after the ice. A paper wood where one tree or one tuft stands for one hundredth of the land.
// Numbers: ice.json, made by scripts/afterice/make.py from a published reconstruction (METHODS section IC). Where each tree stands is invented.
import { dice, flat, hill, light, mix, ratio, sheet, sizeTo, wobble } from '../paper2d.js';
import { rest } from '../slowly.js';
const url = f => new URL(f, import.meta.url).href, calm = matchMedia('(prefers-reduced-motion: reduce)'), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e };
const MARK = 400;        // the size trees are drawn at before they are shrunk to their place
// each tree: its colour, its bark, its height beside the others (not to scale), where its stems split, and the lumps of its crown as [across, up, wide, high]
const KIND = {
  Birch: { c: '#c3bc58', bark: '#f3ecdc', tall: .98, stem: [.034], lumps: [[0, .8, .13, .19], [-.09, .6, .14, .2], [.1, .56, .15, .21], [-.02, .42, .2, .15]] },
  Pine: { c: '#3b6a5e', bark: '#b06a40', tall: 1.12, stem: [.042], lumps: [[.02, .9, .2, .09], [-.13, .77, .2, .08], [.15, .7, .21, .08], [-.08, .6, .15, .06]] },
  Hazel: { c: '#d09a35', bark: '#80603f', tall: .6, stem: [.022, .024, .024, .022], fan: .3, lumps: [[-.22, .55, .24, .25], [.22, .55, .24, .26], [0, .72, .28, .25], [0, .4, .33, .2]] },
  Willow: { c: '#a8bcaa', bark: '#75654f', tall: .52, stem: [.05, .04], fan: .16, lumps: [[-.2, .58, .24, .27], [.2, .56, .25, .28], [0, .76, .25, .22], [0, .42, .3, .18]] },
  Elm: { c: '#7e9c4a', bark: '#5d4a39', tall: 1.2, stem: [.055], lumps: [[-.13, .8, .2, .17], [.15, .78, .19, .18], [0, .9, .16, .1], [-.05, .56, .17, .14], [.1, .5, .13, .1]] },
  Oak: { c: '#587536', bark: '#574230', tall: 1, stem: [.085], lumps: [[-.29, .56, .22, .18], [.29, .57, .22, .19], [-.13, .77, .24, .19], [.16, .78, .23, .18], [0, .54, .32, .2]] },
  Alder: { c: '#3f5a44', bark: '#463830', tall: .9, stem: [.04], lumps: [[0, .85, .09, .14], [0, .66, .16, .17], [-.02, .46, .21, .17], [.02, .3, .23, .13]] },
  Lime: { c: '#a8c65f', bark: '#6c5644', tall: 1.14, stem: [.06], lumps: [[0, .84, .17, .15], [-.13, .65, .2, .18], [.14, .63, .2, .19], [0, .42, .3, .19]] },
  Ash: { c: '#8db393', bark: '#8a8071', tall: 1.1, stem: [.05], lumps: [[-.05, .86, .16, .12], [.17, .72, .16, .13], [-.2, .66, .17, .13], [.05, .55, .2, .13]] },
  Beech: { c: '#b4633d', bark: '#9a948a', tall: 1.15, stem: [.065], lumps: [[0, .8, .24, .19], [-.19, .59, .22, .19], [.2, .58, .22, .2], [0, .43, .33, .17]] },
  other: { c: '#6d7f6a', bark: '#6a5846', tall: .5, stem: [.03], lumps: [[0, .8, .1, .18], [0, .52, .17, .22], [0, .28, .2, .18]] },
};
const NAME = k => k === 'other' ? 'other trees' : k;
// what each stretch of time is called, and what people or the land were up to
const when = (a, b) => b < 0 ? 'since 1850' : a <= 350 ? '1600 to 1850' : a === 700 ? '1250 to 1600' : a === 1200 ? '750 to 1250' : a === 1700 ? '250 to 750' : a === 2200 ? '250 BC to AD 250' : `${a.toLocaleString('en-GB')} to ${b.toLocaleString('en-GB')} years ago`;
// one line for each stretch, keyed by the year it starts. Each one is checked against the numbers in METHODS
const SAY = {
  south: { 11700: 'The ice has gone. Birch leads the way into open ground.', 11200: 'Hazel overtakes birch. You can still walk to the continent.', 10700: 'Hazel spreads fast.', 10200: 'Trees cover three quarters of the land, more than ever again. Most are hazel.', 9700: 'Elm and oak move in among the hazel.', 9200: 'Hazel begins to give way to taller trees.', 8700: 'Elm and oak are now common.', 8200: 'Alder and lime arrive as the sea cuts Britain off.', 7700: 'Oak pulls ahead of elm.', 7200: 'A mixed wood of hazel, oak, elm, lime and alder.', 6700: 'Lime is at its height. It likes it warm.', 6200: 'The first farmers arrive, and elm starts to fall.', 5700: 'Elm has lost more than half its ground. Disease and farming are both suspects.', 5200: 'Stonehenge is begun. Half the land is still wooded.', 4700: 'The woods hold on for a while.', 4200: 'Bronze Age farmers open up the land.', 3700: 'The woods shrink fast, and lime almost goes.', 3200: 'Two thirds of the land is open now.', 2700: 'Iron tools, and more fields.', 2200: 'The Romans come to a country already cleared.', 1700: 'Little changes as the Romans leave.', 1200: 'Domesday Book is written. Less than a fifth is wooded.', 700: 'Even hazel is scarce now.', 350: 'About as few trees as at any time since the ice.', 100: 'A few more trees. Pine and beech are now the commonest.' },
  north: { 11700: 'The ice has gone. Birch and willow come first.', 11200: 'Birch and hazel spread.', 10700: 'Hazel overtakes birch.', 10200: 'Half the land is wooded, and half of that is hazel.', 9700: 'Hazel and birch are everywhere.', 9200: 'Trees cover more of Scotland than they ever will again.', 8700: 'Elm moves in.', 8200: 'Pine is spreading. The sea is cutting Britain off.', 7700: 'Pine is at its height. It is still most at home here.', 7200: 'Elm and oak grow among the hazel and birch.', 6700: 'Elm and oak are at their height.', 6200: 'The first farmers arrive, and elm starts to fall.', 5700: 'Elm has lost most of its ground. Disease and farming are both suspects.', 5200: 'Skara Brae is built on Orkney. The woods are thinning.', 4700: 'Open ground wins, and peat is spreading.', 4200: 'Less than a third of the land is wooded.', 3700: 'The woods hold on for a while.', 3200: 'The woods go on shrinking.', 2700: 'Under a quarter is wooded.', 2200: 'The Romans come to a land already mostly open.', 1700: 'Moor and grass on every side.', 1200: 'Little changes for centuries.', 700: 'Even hazel is scarce now.', 350: 'Old pinewoods are being felled for timber.', 100: 'The barest Scotland has been since the ice.' },
};

export async function mountIce(host, { info } = {}) {
  const css = el('link'), styled = new Promise(ok => { css.rel = 'stylesheet'; css.href = url('afterice.css'); css.onload = css.onerror = ok; document.head.append(css) });
  const [D] = await Promise.all([fetch(url('ice.json')).then(r => { if (!r.ok) throw Error(r.status); return r.json() }), styled]);
  const kinds = [...D.trees, 'other'], N = D.ends.length - 1, from = i => D.ends[N - i], to = i => D.ends[N - 1 - i];
  // whole trees and tufts, always a hundred: the largest remainders are rounded up
  const share = (reg, i) => { const r = D.regions[reg][i], v = [...r.trees, r.other, r.open], t = v.reduce((a, b) => a + b, 0), x = v.map(a => a / t * 100), n = x.map(Math.floor); let left = 100 - n.reduce((a, b) => a + b, 0); x.map((a, j) => [a % 1, j]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, j]) => n[j]++); return n };
  const COUNT = { south: [], north: [] }, PLAN = {}; for (const g in COUNT) for (let i = 0; i < N; i++) COUNT[g].push(share(g, i));
  // ---- where trees can stand, back to front. Whoever stands somewhere stays as long as the numbers allow
  const r = dice(42), spots = []; [16, 15, 14, 12, 12, 10, 9, 7, 5].forEach((m, j, a) => { for (let i = 0; i < m; i++) spots.push({ x: (i + .5 + (r() - .5) * .8) / m, y: (j + r() * .7) / (a.length - .3), v: r() * 3 | 0, s: .84 + r() * .34, late: r() }) }); spots.sort((a, b) => a.y - b.y);
  const order = spots.map((_, i) => i); for (let i = 99; i > 0; i--) { const j = r() * (i + 1) | 0;[order[i], order[j]] = [order[j], order[i]] }
  for (const g in COUNT) { let now = Array(100).fill(-1); PLAN[g] = COUNT[g].map(n => { now = now.slice(); kinds.forEach((_, k) => { let have = now.filter(a => a === k).length; for (const o of order) if (have > n[k] && now[o] === k) { now[o] = -1; have-- } }); kinds.forEach((_, k) => { let have = now.filter(a => a === k).length; for (const o of order) if (have < n[k] && now[o] < 0) { now[o] = k; have++ } }); return now }) }
  // ---- the page
  const root = el('div', 'ai'), cv = el('canvas'), top = el('div', 'ai-top'), ib = el('button', 'ai-i', 'i'), foot = el('div', 'ai-foot'), row = el('div', 'ai-row'), play = el('button', 'ai-play', '▶ play'), S = el('button', '', 'England & Wales'), Nn = el('button', '', 'Scotland'), card = el('div', 'ai-card'), say = el('div', 'ai-say'), big = el('div', 'ai-n'), words = el('div', 'ai-words'), whenP = el('p', 'ai-when'), line = el('p', 'ai-line'), chips = el('div', 'ai-kinds'), time = el('div', 'ai-time'), rib = el('canvas'), inp = el('input'), ends = el('div', 'ai-ends');
  cv.setAttribute('role', 'img'); rib.setAttribute('aria-hidden', 'true'); ib.setAttribute('aria-label', 'How to read this'); ib.onclick = info; ib.hidden = !info; Object.assign(inp, { type: 'range', min: 0, max: N - 1, step: 1, value: 0 }); inp.setAttribute('aria-label', 'Time, from the end of the ice to now'); chips.setAttribute('aria-label', 'Trees: press one to see it alone');
  top.append(el('h2', '', 'How trees came back after the ice'), ib); words.append(whenP, line); say.append(big, words); time.append(rib, inp); ends.append(el('span', '', '11,700 years ago'), el('span', '', 'woodland over time'), el('span', '', 'now')); { const l = el('div'), q = el('div'); l.append(say, chips); q.append(time, ends); card.append(l, q) }; row.append(play, S, Nn); foot.append(row, card);
  root.append(cv, top, el('p', 'ai-one', 'Here is the land as 100 patches. A tree is a patch of wood, and a tuft of grass is open ground.'), foot); host.replaceChildren(root);
  // ---- the trees, cut out of paper once
  const F = Math.max(screen.width, screen.height) < 1000 ? .5 : .85, ART = {}, L = light(),        // trees are cut only as big as this screen can show them
    dim = c => L.veil ? mix(c, L.sky[0], L.ink === '#2a2119' ? .12 : .34) : c; root.dataset.light = document.documentElement.dataset.light || 'day';
  const blob = (p, [a, b, w, h], seed, more) => { const q = wobble(seed), n = 54; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, d = 1 + q((i % n) * .85) * .075 + q((i % n) * 2.3 + 40) * .035; p[i ? 'lineTo' : 'moveTo']((a + Math.cos(t) * w * d) * MARK + Math.cos(t) * more, -(b + Math.sin(t) * h * d) * MARK - Math.sin(t) * more) } p.closePath() };
  function cut(k, v) {
    const K = KIND[k], c = el('canvas'), x = sizeTo(c, MARK * 1.2 * F, MARK * 1.12 * F), q = dice(v * 31 + k.length * 7 + k.charCodeAt(0)), flip = v % 2 ? -1 : 1; x.scale(F, F); x.translate(MARK * .6, MARK * 1.07); const lumps = K.lumps.map(([a, b, w, h]) => [flip * a + (q() - .5) * .05, b + (q() - .5) * .03, w * (.94 + q() * .13), h * (.94 + q() * .13)]);
    const stems = m => { const p = new Path2D(), n = K.stem.length; K.stem.forEach((w, i) => { const lean = n > 1 ? (i / (n - 1) - .5) * 2 * (K.fan || 0) : (q() - .5) * .03, a = w * MARK + m, up = lumps[0][1] * MARK * .86, X = n > 1 ? (i / (n - 1) - .5) * .06 * MARK : 0; p.moveTo(X - a * 1.35, 6); p.quadraticCurveTo(X - a * .7, -up * .3, X + lean * MARK - a * .35, -up); p.lineTo(X + lean * MARK + a * .35, -up); p.quadraticCurveTo(X + a * .8, -up * .3, X + a * 1.35, 6); p.closePath() }); return p };
    sheet(x, stems(0), stems(4), dim(K.bark), 4 * F, L, 'nonzero'); if (k === 'Birch') { x.strokeStyle = '#4a4038'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 6; i++) { const y = -MARK * (.04 + i * .055); x.moveTo((q() - .7) * 14, y); x.lineTo((q() + .1) * 13, y - 2) } x.stroke() }
    // the whole crown as one torn sheet, then each lump again a little smaller and lighter towards the top, so it reads as layers
    const crown = m => { const p = new Path2D(); lumps.forEach((l, i) => blob(p, l, v * 50 + i * 9 + 3, m)); return p }; sheet(x, crown(0), crown(6), dim(mix(K.c, '#1f2a1c', .2)), 9 * F, L, 'nonzero');
    lumps.slice().sort((a, b) => a[1] - b[1]).forEach((l, i, a) => { const p = new Path2D(), s = [l[0] - .012, l[1] + .012, l[2] * .82, l[3] * .8]; blob(p, s, v * 50 + i * 13 + 200, 0); x.save(); x.shadowColor = 'rgba(30,25,10,.35)'; x.shadowBlur = 9 * F * ratio(); x.shadowOffsetY = 4 * F * ratio(); x.fillStyle = dim(mix(K.c, i / a.length > .5 ? '#fff3c4' : '#1f2a1c', i / a.length > .5 ? .1 : .06)); x.fill(p); x.restore(); x.fillStyle = x.grain; x.fill(p) });
    return c;
  }
  const small = c => { const w = el('canvas'); w.width = c.width / 2; w.height = c.height / 2; w.getContext('2d').drawImage(c, 0, 0, w.width, w.height); return w };        // a half-size copy, so that far trees stay crisp
  for (const k of kinds) { ART[k] = []; for (let v = 0; v < 3; v++) { const c = cut(k, v); ART[k].push([c, small(c)]); await rest() } }
  // ---- the scene
  let reg = 'south', at = 0, W = 0, H = 0, ground, x, a = PLAN.south[0], b = a, p = 1, t0 = 0, raf = 0, only = -1, playing = false, timer = 0, shown = false, hits = [], floor = 0, sky = 0; const LEN = 820;
  // sky and hills, twice: grey and cold as the ice goes, then green. The two are blended while the land warms, so nothing jumps
  function paintGround(cold) {
    const c = el('canvas'), g = sizeTo(c, W, H), up = W < 761 ? 9 : 17, tone = q => dim(mix(q, '#c9cdc0', cold * .75)); flat(g, W, H, mix(L.sky[2], '#dfe6e4', L.ink === '#2a2119' ? .3 + cold * .5 : 0)); const h = floor - sky;
    [[sky - h * .1, 3, '#b9c6a4', 8], [sky + h * .02, 11, '#a9b987', 7], [sky + h * .3, 7, '#9caf72', 6], [sky + h * .62, 23, '#8fa362', 5]].forEach(([y, seed, col, deep]) => sheet(g, hill(W, H, y, up, seed), hill(W, H, y, up, seed, 3.5), tone(col), deep, L)); return c
  }
  let grounds = [], cold = 1, coldFrom = 1; const coldAt = i => Math.max(0, 1 - i / 3);
  const place = s => { const near = .36 + .64 * s.y; return [s.x * (W + 20) - 10, sky + 10 + s.y * (floor - sky - 10), near * s.s * unit] }; let unit = 1;
  const TUFT = ['#96637e', '#6e7c3c', '#6e7c3c', '#a08c46'].map(col => { const c = el('canvas'), g = sizeTo(c, 48, 36); g.scale(1.25, 1.25); g.lineCap = 'round'; g.lineWidth = 2.1; g.strokeStyle = dim(col); g.beginPath(); for (let j = -3; j < 4; j++) { g.moveTo(19.2 + j * 1.7, 26.5); g.quadraticCurveTo(19.2 + j * 2, 19.5, 19.2 + j * 4.2, 26.5 - (11 + j * j * 7 % 6) * 1.25) } g.stroke(); return c });
  const tuft = (X, Y, z, i) => { const n = z / unit * Math.min(1, unit / 120) / 1.25; x.drawImage(TUFT[i % 4 ? i % 3 ? 1 : 3 : 0], X - 24 * n, Y - 33 * n, 48 * n, 36 * n) };
  const ease = q => q < 0 ? 0 : q >= 1 ? 1 : 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2;        // springs up a touch too far, like a pop-up book
  function draw() {
    if (!W) return; const icy = coldFrom + (cold - coldFrom) * p; x.globalAlpha = 1; if (icy < 1) x.drawImage(grounds[0] ||= paintGround(0), 0, 0, W, H); if (icy > 0) { x.globalAlpha = icy; x.drawImage(grounds[1] ||= paintGround(1), 0, 0, W, H); x.globalAlpha = 1 } hits = [];
    spots.forEach((s, i) => {
      const [X, Y, z] = place(s), q = calm.matches ? p : Math.min(1, Math.max(0, (p * 1.5 - s.late * .5))), same = a[i] === b[i], out = same ? 1 : 1 - Math.min(1, q * 2), into = same ? 1 : ease(q * 2 - 1);
      const one = (k, f) => { if (f <= 0) return; if (k < 0) { if (only < 0) x.globalAlpha = Math.min(1, f); else x.globalAlpha = .35; tuft(X, Y, z, i); x.globalAlpha = 1; return } const K = KIND[kinds[k]], h = z * K.tall, w = h * 1.2 / 1.12; x.globalAlpha = only >= 0 && only !== k ? .16 : 1; const art = ART[kinds[k]][s.v]; x.drawImage(art[h < MARK * F * .52 ? 1 : 0], X - w / 2, Y - h * f * .955, w, h * f); x.globalAlpha = 1; hits.push([X, Y, w * .36, h, k]) };
      if (same) one(b[i], 1); else { one(a[i], out); one(b[i], into) }
    });
  }
  const step = now => { raf = 0; p = Math.min(1, (now - t0) / (calm.matches ? 1 : LEN)); draw(); if (p < 1) raf = requestAnimationFrame(step); else if (playing) at < N - 1 && shown ? timer = setTimeout(() => go(at + 1), calm.matches ? 1900 : 1150) : stop() };
  // ---- the strip under the wood: the share of the land that is wooded, one colour for each tree
  function ribbon() {
    const w = time.clientWidth, h = time.clientHeight; if (!w) return; const g = sizeTo(rib, w, h); rib.style.cssText = ''; const X = i => 9 + i / (N - 1) * (w - 18), n = D.regions[reg], v = (i, k) => k < D.trees.length ? n[i].trees[k] : n[i].other, base = h - 3, room = h - 8;
    g.fillStyle = '#e6dac1'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); let low = Array(N).fill(0); const peak = only < 0 ? 78 : Math.max(...n.map((_, i) => v(i, only)), .1) * 1.08;
    for (const k of only < 0 ? [5, 4, 2, 0, 1, 3, 6, 7, 8, 9, 10] : [only]) { const hi = low.map((l, i) => l + v(i, k)); g.fillStyle = KIND[kinds[k]].c; g.beginPath(); hi.forEach((y, i) => g[i ? 'lineTo' : 'moveTo'](X(i), base - y / peak * room)); for (let i = N - 1; i >= 0; i--) g.lineTo(X(i), base - low[i] / peak * room); g.closePath(); g.fill(); low = hi }
    const y = X(at); g.fillStyle = '#2a2119'; g.fillRect(y - 1.5, 0, 3, h); g.beginPath(); g.arc(y, h - 11, 9, 0, 7); g.fillStyle = '#c4512f'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#f6eedc'; g.stroke();
  }
  function tell() {
    const n = COUNT[reg][at], open = n[n.length - 1], span = when(from(at), to(at)); whenP.textContent = span[0].toUpperCase() + span.slice(1);
    if (only < 0) { big.innerHTML = ''; big.append(String(100 - open), el('small', '', 'in 100 wooded')); line.textContent = SAY[reg][from(at)] }
    else { const all = COUNT[reg].map(c => c[only]), m = D.regions[reg].map(r => only < D.trees.length ? r.trees[only] : r.other), hi = m.indexOf(Math.max(...m)), nm = NAME(kinds[only]); big.innerHTML = ''; big.append(String(n[only]), el('small', '', `in 100 ${nm.toLowerCase()}`)); line.textContent = m[hi] < .5 ? 'It never covered as much as 1 patch in 100 here.' : `Its most here was ${all[hi]} in 100, ${/^\d+ to|^250 BC/.test(when(from(hi), to(hi))) && hi > 18 ? 'from ' : ''}${when(from(hi), to(hi))}.` }
    const list = n.slice(0, -1).map((c, k) => [k, c]).filter(([k, c]) => c || k === only).sort((p, q) => q[1] - p[1] || p[0] - q[0]), rows = innerWidth > 1180 ? 1 : 2, had = chips.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const chip = ([k, c]) => { const e = el('button'), i = el('i'); i.style.background = KIND[kinds[k]].c; e.append(i, `${NAME(kinds[k])} ${c}`); e.dataset.k = k; e.setAttribute('aria-pressed', String(k === only)); e.onclick = () => pick(k); return e };
    chips.replaceChildren(...list.map(chip)); const more = el('span'); let left = 0;        // the commonest trees first, as many as the rows hold
    while (chips.children.length > 2 && chips.firstChild.offsetHeight && chips.offsetHeight > chips.firstChild.offsetHeight * rows + 6) { const last = [...chips.children].filter(e => e.dataset.k && +e.dataset.k !== only).at(-1); left += n[last.dataset.k]; last.remove(); more.textContent = `+ ${left} more`; chips.append(more) }
    if (had !== null) chips.querySelector(`[data-k="${had}"]`)?.focus();
    inp.value = at; inp.setAttribute('aria-valuetext', `${span}: ${100 - open} in 100 wooded`); cv.setAttribute('aria-label', `A paper wood, ${span}. Of 100 patches: ${list.map(([k, c]) => `${NAME(kinds[k])} ${c}`).join(', ')}, open ground ${open}.`); if (W) ribbon();
  }
  const go = i => { clearTimeout(timer); if (raf && p < 1) { cancelAnimationFrame(raf); raf = 0 } coldFrom += (cold - coldFrom) * p; cold = coldAt(i); a = b; at = i; b = PLAN[reg][i]; p = 0; t0 = performance.now(); tell(); raf ||= requestAnimationFrame(step) };
  const stop = () => { playing = false; clearTimeout(timer); play.textContent = '▶ play' }, pick = k => { only = only === k ? -1 : k; tell(); draw() };
  play.onclick = () => { if (playing) return stop(); playing = true; play.textContent = 'pause'; go(at >= N - 1 ? 0 : at + 1) }; inp.oninput = () => { stop(); go(+inp.value) };
  const side = g => { reg = g; S.setAttribute('aria-pressed', String(g === 'south')); Nn.setAttribute('aria-pressed', String(g === 'north')) }; S.onclick = () => { side('south'); go(at) }; Nn.onclick = () => { side('north'); go(at) }; side('south');
  cv.onclick = e => { const X = e.offsetX, Y = e.offsetY; for (let i = hits.length - 1; i >= 0; i--) { const [cx, cy, w, h, k] = hits[i]; if (Math.abs(X - cx) < w && Y < cy && Y > cy - h) return pick(k) } if (only >= 0) pick(only) };
  const fit = () => { const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; W = w; H = h; x = sizeTo(cv, W, H); cv.style.width = cv.style.height = ''; const phone = innerWidth < 761, head = root.querySelector('.ai-one').offsetTop + root.querySelector('.ai-one').offsetHeight; tell(); floor = foot.offsetTop - 6; unit = phone ? Math.min(W * .36, (floor - head) * .52) : Math.min(W * .19, (floor - head) * .5); sky = phone ? head + unit * .36 + 8 : head + unit * .42; grounds = []; draw(); rest().then(() => { if (!grounds[0] && W === w && H === h) grounds[0] = paintGround(0) }) }        // the green one is ready before it is needed;
  fit(); new ResizeObserver(fit).observe(root); new IntersectionObserver(e => { shown = e.at(-1).isIntersecting; if (!shown && playing) stop() }).observe(root);
  return { go: (g, i) => { stop(); side(g); go(i); p = 1; cancelAnimationFrame(raf); raf = 0; a = b; draw() }, pick, count: COUNT };
}
