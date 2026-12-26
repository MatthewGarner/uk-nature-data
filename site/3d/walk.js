// The walk through the wood: scrolling, the calendar slider, names on the things you pass, sound if asked for.
// mountWood(host) puts it in a shadow root on host, anywhere on a page. The page can fill four slots: "title" (top left, gone once the walk
// begins), "more" (under "scroll to walk"),
// "skip" (first of the buttons) and "after" (boards on the signpost at the end of the year). host gets a "wood-ready" event once there is something to see;
// its detail.ok is false where 3D can't be drawn and the calendar is shown instead. No parent of host may clip or scroll its content.
//
// This file is only the page parts, so it is small and quick. A finished picture of the wood in the right week (poster/) is shown first; the 3D
// (stage.js, wood.js, three.min.js) is fetched behind it and fades in over the same view. The walk starts on today's date and lasts a year.
import { CSS, HTML } from './walk-ui.js';
import { pace, rest, slowly, unpacks } from '../slowly.js';
import { WOOD, strokes } from './strokes.js';
import { drew, spare } from './spare.js';
import { alive } from './alive.js';

const WEEKS = 52, STEP = 5;
const less = matchMedia('(prefers-reduced-motion: reduce)'), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ENDS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
const here = p => new URL(p, import.meta.url).href;
// name, what the records say, group, and a recording if we have one. Dates are worked out in METHODS, section WD
export const TELL = {
  snowdrop: ['Snowdrop', 'in flower January to April', 'Flowers'], celandine: ['Lesser Celandine', 'in flower March to May', 'Flowers'], primrose: ['Primrose', 'in flower December to May', 'Flowers'], anemone: ['Wood Anemone', 'in flower March to May', 'Flowers'], cuckooflower: ['Cuckooflower', 'in flower March to July, best in April and May', 'Flowers'], bluebell: ['Bluebell', 'in flower April to June', 'Flowers'],
  chiffchaff: ['Chiffchaff', 'back from about 14 March', 'Birds', 1, 'over three times as many as in 1995'], 'willow-warbler': ['Willow Warbler', 'back from about 3 April', 'Birds', 1, 'most have left after early September'], blackcap: ['Blackcap', 'most are back by mid-April', 'Birds', 1], cuckoo: ['Cuckoo', 'back from about 25 April', 'Birds', 1], brambling: ['Brambling', 'comes for the winter, from October', 'Birds', 1], redwing: ['Redwing', 'comes for the winter, from October', 'Birds', 1],
  brimstone: ['Brimstone', 'one of the first butterflies, from March', 'Butterflies'], 'silver-washed': ['Silver-washed Fritillary', 'flies in July and early August', 'Butterflies'], 'speckled-wood': ['Speckled Wood', 'April to October, most in late summer', 'Butterflies'],
  velvet: ['Velvet Shank', 'a winter mushroom, best late December to February', 'Fungi'], elfcup: ['Scarlet Elfcup', 'best late January to early April', 'Fungi'], dryad: ['Dryad’s Saddle', 'best May to July', 'Fungi'], beefsteak: ['Beefsteak Fungus', 'best August to early October', 'Fungi'], pennybun: ['Penny Bun', 'best August to mid-October', 'Fungi'], flyagaric: ['Fly Agaric', 'best mid-September to early November', 'Fungi'], amethyst: ['Amethyst Deceiver', 'best late August to mid-November', 'Fungi'],
  robin: ['Robin', 'here all year', 'Birds', 1], lichen: ['Leafy lichen', 'found more often than in the 1970s and 80s', 'Lichens'],
};
const turn = (x, n) => ((x % n) + n) % n, day = w => Math.min(364.9, turn(w, WEEKS) * 365 / WEEKS), when = w => { const d = day(w), m = ENDS.findIndex(e => e > d) - 1, f = (d - ENDS[m]) / (ENDS[m + 1] - ENDS[m]); return [f < .34 ? 'early' : f < .67 ? 'mid' : 'late', M[m]] };
// how high the sun is, in degrees, seen from the middle of England (to about half a degree)
const sunHigh = (t, lat = 52.5, lon = -1.5) => { const R = Math.PI / 180, n = (t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5, b = 360 * (n - 81) / 364 * R, late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dec = 23.45 * Math.sin(360 / 365 * (n + 284) * R) * R, h = (n % 1 * 24 + lon / 15 + late / 60 - 12) * 15 * R; return Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(h)) / R };

export async function mountWood(host) {
host.classList.add('in');
const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${HTML}`; const $ = q => root.querySelector(q), box = $('#wood'), ask = new URLSearchParams(location.search);
// ---- today, in Britain. ?now=2026-05-01T05:30Z asks for another moment
const now = ask.get('now') && !isNaN(new Date(ask.get('now'))) ? new Date(ask.get('now')) : new Date(), [D0, M0] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'numeric' }).formatToParts(now).filter(p => p.type !== 'literal').map(p => +p.value), W0 = Math.min(51, Math.floor((ENDS[M0 - 1] + D0 - 1) * WEEKS / 365)) + .5;
const high = sunHigh(now), dusk = high < -6 ? 'today, after dark' : high < 4 ? now.getUTCHours() < 12 ? 'today, at dawn' : 'today, at dusk' : 'today';
const wide = () => stage.clientWidth >= stage.clientHeight, poster = $('#poster');

// ---- where you are: the scroll position is a number of weeks from today, 0 to 52
const track = $('#track'), stage = $('#stage'), yr = $('#yr'), LAST = WEEKS, STOP = LAST / 24, st = { o: W0, w: 0, to: 0, t: 3, sway: 3, look: 0, lookTo: 0, walk: false, shadeAt: 1e9, leap: false, hour: { high } }; const canvas = $('#scene'); let life = null, calm = less.matches, run = 0, last = 0, seen = true, W = null, wood = null, shown = '', data = null;
const level = (k, w) => { const v = k.at ? typeof k === 'string' ? data?.on[k] : k : null; if (!v) return 1; w = turn(w, WEEKS); const i = Math.floor(w), f = w - i; return v[i % 52] * (1 - f) + v[(i + 1) % 52] * f }, on = (k, w) => wood ? wood.on(k, w) : level(k, w);
const room = () => Math.max(1, track.offsetHeight - stage.offsetHeight), gone = () => -track.getBoundingClientRect().top, snap = w => Math.max(0, Math.min(24, Math.round(w / STOP))) * STOP;
const scrolled = () => { const w = Math.max(0, Math.min(1, gone() / room())) * LAST; st.to = calm ? snap(w) : w; if (!wood) { st.w = st.to; if (st.to > 1) life?.() } else if (Math.abs(st.to - st.w) > (calm ? .01 : 7)) leap(); tell(); wake() };
// a long way at once, or any step in still mode: the old picture stays until the new place is ready, then one melts into the other
const old = $('#old'); function leap() { if (!st.leap) { st.leap = true; draw(); copy() } wood.leave(); st.g?.fill(0); st.rest = 0; hushed(); st.w = st.to }
const copy = () => { old.width = canvas.width; old.height = canvas.height; old.getContext('2d').drawImage(canvas, 0, 0); old.style.transition = 'none'; old.style.opacity = 1; old.offsetWidth };
const landed = () => { st.leap = false; old.style.transition = 'opacity .45s'; old.style.opacity = 0 };
const toY = y => scrollTo({ top: scrollY - gone() + y, behavior: 'instant' }), goTo = w => toY(w / LAST * room());   // y: how far into the walk, wherever the wood sits on the page
function tell() {
  const w = st.to, [a, b] = w < .4 || w > LAST - .1 ? [w < .4 ? dusk : 'a year on', `${D0} ${M[M0 - 1]}`] : when(st.o + w), s = a + b; if (root.activeElement !== yr || !st.drag) yr.value = w; yr.style.setProperty('--f', w / LAST);
  if (s !== shown) { shown = s; $('#a').textContent = a; $('#m').textContent = b; const out = data ? Object.keys(TELL).filter(k => data.on[k] && on(k, st.o + w) > .45).map(k => TELL[k][0]) : []; yr.setAttribute('aria-valuetext', `${a} ${b}. Out now: ${out.join(', ') || 'little'}`) } box.classList.toggle('begun', w > .6); if (!wood) sign();
}
addEventListener('scroll', scrolled, { passive: true }); yr.max = LAST; const first = (W0 / WEEKS) * 365;
$('#ms').innerHTML = M.map((m, i) => [turn(ENDS[i] + 15 - first, 365) / 3.65, m]).filter(([p]) => p > 1 && p < 99).map(([p, m]) => `<b style="--p:${p}">${m.slice(0, 1)}<span>${m.slice(1, 3)}</span></b>`).join('');
yr.oninput = () => { st.drag = true; walking(false); goTo(+yr.value) }; yr.onchange = () => { st.drag = false }; yr.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4.34, PageDown: -4.34 }[e.key]; if (d) { e.preventDefault(); walking(false); goTo(Math.max(0, Math.min(LAST, st.to + d * (calm ? STOP : 1)))) } };
// walking by itself: the year in about a minute and a half. In still mode, one picture every two and a half seconds
let step = 0; function walking(on) { if (on === st.walk) return; st.walk = on; clearInterval(step); $('#walk').textContent = on ? 'stop' : 'walk'; $('#walk').setAttribute('aria-pressed', on); if (on) { if (st.to > LAST - .7) goTo(0); st.y = Math.max(0, gone()); if (calm) step = setInterval(() => { if (st.to >= LAST - .1) return walking(false); goTo(Math.min(LAST, st.to + STOP)) }, 2500) } last = 0; wake() }
$('#walk').onclick = () => walking(!st.walk); $('#again button').onclick = () => { walking(false); goTo(0); scrolled() }; for (const e of ['wheel', 'touchstart']) addEventListener(e, () => walking(false), { passive: true });
function still(on) { walking(false); calm = on; if (on) life?.(true); const b = $('#pause'); b.setAttribute('aria-label', on ? 'Let the wood move' : 'Hold the wood still'); b.title = on ? 'let it move' : 'hold it still'; b.classList.toggle('go', on); scrolled(); if (wood) visitStill() }
$('#pause').onclick = () => still(!calm); less.addEventListener('change', () => still(less.matches));
const dlg = $('#how'); $('#info').onclick = () => { walking(false); dlg.showModal(); dlg.scrollTop = 0 }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x')) dlg.close() };

// ---- sound: only if asked for. The nearest bird that is here calls, then another
const call = new Audio(); let hear = false, was = '', wait = 0; call.preload = 'none';
function next() { clearTimeout(wait); if (!hear) return; const w = st.o + st.w, z = -w * STEP, near = (wood?.notes || []).filter(n => TELL[n.k][3] && z - n.z > 1 && z - n.z < 30 && (n.k === 'robin' || on(n.k, w) > .2)).sort((a, b) => b.z - a.z), k = (near.find(n => n.k !== was) || near[0])?.k || 'robin'; was = k; call.src = here(`../audio/${k}.mp3`); call.volume = .6; call.play().then(() => { $('#say').textContent = TELL[k][0] }).catch(() => hush()) }
function hush() { hear = false; clearTimeout(wait); call.pause(); $('#say').textContent = ''; $('#sound').setAttribute('aria-pressed', false) }
call.onended = () => { $('#say').textContent = ''; wait = setTimeout(next, 2200) }; $('#sound').onclick = () => { if (hear) return hush(); hear = true; $('#sound').setAttribute('aria-pressed', true); next() };
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { hush(); walking(false) } else wake() });

// ---- the picture
const speed = pace(Math.min(devicePixelRatio || 1, 2)); let ratio = speed.full, size = '', beat = 0;
function fit() {      // resizing wipes the canvas, so it is always followed at once by a new drawing
  if (!W || !canvas.clientWidth) return; const w = canvas.clientWidth, h = canvas.clientHeight, k = [w, h, ratio].join(); if (k === size) return; size = k; W.size(w, h, ratio); draw();
}
const where = () => { const w = st.o + st.w; return [w, -w * STEP] };
// stand still and something comes closer: a bird lands, then a plant or mushroom comes up, then a butterfly. Walk on and they leave
function visit(dt, moving) {
  const g = st.g ??= [0, 0, 0]; if (moving) { st.rest = 0; if (wood.comes) { for (let i = 0; i < 3; i++) g[i] = Math.max(0, g[i] - dt * 1.4); wood.arrive(...g); if (!g[0] && !g[1] && !g[2]) wood.leave() } return }
  st.rest = (st.rest || 0) + dt; const [w, z] = where(); if (st.rest > 3 && !wood.comes) { g.fill(0); wood.invite(z, w, W.cam.aspect >= 1) } if (!wood.comes) return;
  const was = g.join(); [[3, 1.5], [6, 3.2], [10, 1.5]].forEach(([from, long], i) => { if (st.rest > from && g[i] < 1) { g[i] = Math.min(1, g[i] + dt / long); if (g[i] === 1) { st.shadeAt = 1e9; st.redo = true } } }); if (g.join() !== was) wood.arrive(...g);
}
// where nothing should move, the same visitors fade in as a new picture
let calls = []; const hushed = () => { calls.forEach(clearTimeout); calls = [] };
function visitStill() { hushed(); if (!calm || st.walk) return; wood.leave(); const show = (b, p, f) => () => { if (!calm || !seen || document.hidden || st.leap || dlg.open) return; const [w, z] = where(); melt(() => { if (!wood.comes) wood.invite(z, w, W.cam.aspect >= 1); wood.arrive(b, p, f); st.g = [b, p, f]; st.shadeAt = 1e9; draw() }) }; calls = [setTimeout(show(1, 0, 0), 3500), setTimeout(show(1, 1, 1), 7500)] }
const melt = f => { draw(); copy(); f(); old.style.transition = 'opacity 1.1s'; old.style.opacity = 0 };
function draw() {
  const [w, z] = where(); wood.u.uT.value = st.t; wood.u.uS.value = st.sway; wood.set(z, w, st.hour && { high: st.hour.high, k: Math.max(0, 1 - st.w / 1.3) }); W.aim(z, st.look, calm ? 0 : Math.sin(z * .9) * .025);
  // the shadows reach well past what you see, so they need not follow every step. They are made a part at a time, unless you have got far ahead of them
  const off = Math.abs(st.shadeAt - z), D = W.ren.shadowMap, now = off > 9 && off < 1e8 || wood.near || calm; if (now ? off > 0 || wood.near : off > (W.ren.fades ? 2.5 : 1.4) && !D.busy) { st.shadeAt = z; wood.near = false; wood.light(z, now); D.gently = !now; D.needsUpdate = true } wood.fresh = false; W.full(); sign(z); tags(z, w);
}
// where the year ends a signpost stands on the path. It comes into sight some weeks before, small and far off, and is full size when you reach it. z: where you stand; without the 3D it is simply there at the end
const post = $('#again');
function sign(z) {
  if (box.classList.contains('no3d')) { post.hidden = false; post.inert = false; return }
  const far = W && wood ? wide() ? 6.4 : 5.2 : 1, end = -(st.o + LAST) * STEP - far, d = W && wood ? z - end : 1, to = d - far; st.sign = to < 1.6 * STEP; post.hidden = W && wood ? to > 7 * STEP : st.to < LAST - .6; post.inert = to > .8 * STEP; if (post.hidden) return;
  const w = stage.clientWidth, h = stage.clientHeight, low = h - $('#panel').offsetHeight + 14, top = $('#date').offsetHeight + $('#date').offsetTop + 6, foot = p => Math.min(low, p[1]), [x, y] = W && wood ? W.at({ x: wood.path(end), y: .1, z: end }) : [w / 2, low], tall = post.offsetHeight, broad = post.offsetWidth;
  const s = far / d * Math.min(1, (foot([0, y]) - (broad > w * .4 || w < 500 ? top : 12)) / tall || 1); post.style.transform = `translate(${x.toFixed(1)}px,${foot([0, y]).toFixed(1)}px) scale(${s.toFixed(4)}) translate(-50%,-100%)`; post.style.opacity = Math.max(0, Math.min(1, (7 * STEP - to) / 8));
}
// names float beside what you are about to pass: two at most, new ones first
const tagBox = $('#tags'), live = new Map(), met = new Map(); let order = 0;
function tags(z, W1) {
  const put = (n, say) => { met.set(n.k, ++order); const el = document.createElement('div'), t = TELL[n.k]; el.className = 'tag'; el.innerHTML = `<b>${t[0]}</b><span>${say || (t[4] && turn(W1, WEEKS) > 26 ? t[4] : t[1])}</span>`; tagBox.append(el); live.set(n, el); el.wide = el.offsetWidth; el.tall = el.offsetHeight; requestAnimationFrame(() => el.classList.add('on')) };
  const w = canvas.clientWidth, h = canvas.clientHeight, top = $('#head').offsetHeight + 8, low = h - (innerHeight < h ? h - innerHeight : 0) - $('#panel').offsetHeight - 46, at = W.at;
  // is something of another kind standing just in front, so that the name would seem to belong to that?
  const behind = (n, [x, y]) => wood.notes.some(o => { if (o.k === n.k || o.z <= n.z || o.z > n.z + 6 || z - o.z < 1.5 || !wood.up(o, W1)) return false; const [X, Y] = at(o), tall = at({ x: o.x, y: o.y - o.top, z: o.z })[1] - Y; return Math.abs(X - x) < tall * .5 && y > Y - tall * .2 && y < Y + tall });
  for (const [n, el] of live) { const d = z - n.z, p = at(n); if (d < 2.6 || d > 17 || st.sign || !wood.up(n, W1) || !n.slot && (p[0] < 0 || p[0] > w || behind(n, p))) { live.delete(n); el.classList.add('off'); setTimeout(() => el.remove(), 400) } }
  if (st.sign) return;      // nothing in front of the signpost
  for (const n of wood.guests) if (!live.has(n) && wood.up(n, W1) && !n.told) { n.told = true; const [x, y] = at(n); for (const [o, el] of live) { const [X, Y] = at(o); if (o.k !== n.k && !o.slot && (Math.abs(Y - y) > 74 || Math.abs(X - x) > 230)) continue; live.delete(o); el.classList.add('off'); setTimeout(() => el.remove(), 400) } if (live.size < 2) put(n, n.slot === wood.guests[0].slot && !st.met ? (st.met = true, 'comes closer when you stand still') : null) }
  if (live.size < 2) { let best = null, score = 1e9; for (const n of wood.notes) { const d = z - n.z; if (d < 5.5 || d > 14 || !wood.up(n, W1)) continue; let twin = false; for (const o of live.keys()) if (o.k === n.k) twin = true; if (twin) continue; const [x, y] = at(n); if (x < w * .08 || x > w * .92 || y < top || y > low) continue; let hit = false; for (const o of live.keys()) { const [X, Y] = at(o); if (Math.abs(Y - y) < 74 && Math.abs(X - x) < 230) hit = true } if (hit) continue; const s = (met.get(n.k) ?? -99) + 99 + Math.abs(d - 9) * .2 + Math.abs(x / w - .5) * 2; if (s < score && !behind(n, [x, y])) { score = s; best = n } }
    if (best && score < 60 + (order - (met.get(best.k) ?? -99) > 4 ? 1e4 : 0)) put(best) }
  for (const [n, el] of live) { const [x, y] = at(n), X = Math.max(10 + el.wide / 2, Math.min(w - 10 - el.wide / 2, x)), Y = Math.max(top + el.tall, Math.min(low + 30, y - 8)); el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; el.style.setProperty('--n', `${Math.max(-el.wide / 2 + 14, Math.min(el.wide / 2 - 14, x - X)).toFixed(0)}px`) }
}
function tick(time) {
  run = 0; if (!W) return; const real = last ? time - last : 16, dt = Math.min(real, 60) / 1000, moving = st.walk || Math.abs(st.to - st.w) > .002 || Math.abs(st.lookTo - st.look) > .002;
  if (!moving && !calm && !st.leap && last && real < (speed.quick ? 15 : 30)) return wake();      // standing still, 60 pictures a second are plenty, or 30 where the walk itself is slower
  last = time; if (st.walk && !calm && Math.abs(gone() - st.y) > 60) walking(false);     // something else moved the page, such as a link
  if (st.walk && !calm) { st.y += dt * room() / 95; toY(st.y); if (st.y >= room()) walking(false) }
  const e = calm ? 1 : 1 - Math.exp(-dt * 7); st.w += (st.to - st.w) * e; if (Math.abs(st.to - st.w) < .001) st.w = st.to; st.look += (st.lookTo - st.look) * e; if (!calm) st.t += dt; if (moving && !calm) st.sway += dt;
  const all = wood.grow(where()[1], st.leap ? 30 : 4); pictures();
  if (!calm && !st.leap) visit(dt, moving);
  if (st.leap) { if (all) { draw(); landed(); if (calm) { visitStill(); return } } return wake() }
  // a slow device walks with fewer points, and gets them all back when you stop, because a wood that stands still is only drawn once
  if (moving && real > 0) speed.note(real); const points = moving || (st.rest || 0) < .5 && ratio === speed.ratio ? speed.ratio : speed.full; if (points !== ratio && !calm) { ratio = points; fit(); if (seen) wake(); return }
  if (moving || calm || wood.fresh || st.redo || W.ren.shadowMap.busy) { st.redo = false; draw() } else { wood.u.uT.value = st.t; W.idle(); if (++beat % 10 === 0) { const [w, z] = where(); tags(z, w) } }
  if (seen && (!calm || !all)) wake();
}
function wake() { if (!run && seen && W && !document.hidden) run = requestAnimationFrame(tick) }
// drag sideways to look about; up and down still scrolls
let hold = null; canvas.onpointerdown = e => { hold = { x: e.clientX, a: st.lookTo } }; canvas.onpointermove = e => { if (hold && (e.pointerType !== 'mouse' || e.buttons)) { const d = hold.a - (e.clientX - hold.x) / canvas.clientWidth * 1.1; st.lookTo = .5 * Math.tanh(d / .5); wake() } }; addEventListener('pointerup', () => hold = null); addEventListener('pointercancel', () => hold = null);

// ---- the drawings come in six files; each is fetched shortly before it is needed
const got = new Map(); let look = 0, early = new Map();
const files = (w, ahead) => Object.entries(data.files).filter(([n, f]) => n === 'always' || f.has.some(k => [-1, 0, 1, 2, 3, 4, 5].some(j => j <= ahead && level(k, w + j) > .06))).map(q => q[0]), fetchOne = name => { const i = new Image(); i.src = here(`./cut/wood-${name}.webp`); return i };
const picture = name => { if (!got.has(name)) { const i = early.get(name) || fetchOne(name); early.delete(name); got.set(name, i.decode().then(async () => { const flat = W && await unpacks() ? await fetch(i.src).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })).catch(() => null) : null; if (!wood) return; wood.put(name, i, flat); flat?.close(); st.redo = true; W.stale(); wake(); return i }).catch(() => { setTimeout(() => got.delete(name), 5000) })) } return got.get(name) };
function pictures(now) { const w = Math.round(where()[0]); if (now) return Promise.all(files(w, 0).map(picture)); if (w !== look) { look = w; files(w, 5).forEach(picture) } }

// ---- first the finished picture, then the living one
const ready = ok => host.dispatchEvent(new CustomEvent('wood-ready', { detail: { ok } }));
if (location.hash) { const i = M.findIndex(m => m.toLowerCase() === location.hash.slice(1).toLowerCase()); if (i >= 0) requestAnimationFrame(() => { goTo(turn((ENDS[i] + 14) / 365 * WEEKS - W0, WEEKS)); st.w = st.to }) }
still(calm); $('#go').hidden = false; $('#dusk').style.background = high < -3 ? '#5f76ad' : high < 9 ? '#f7c49c' : 'none';
poster.src = here(`./poster/${wide() ? 'wide' : 'tall'}-${String(Math.floor(W0)).padStart(2, '0')}.webp`); const paint = poster.decode().catch(() => { });
const json = fetch(here('./wood.json')).then(r => r.json()); await Promise.race([paint, new Promise(f => setTimeout(f, 4000))]); box.classList.add('shown'); data = await json;
if (!calm && st.to < .3 && !document.hidden) life = alive(stage, poster, $('#tags'), (k, w) => k === 'leaves' ? w > 38 ? Math.min(1, Math.max(0, level(data.turn, w) - .08) * 1.5) * Math.min(1, (52 - w) / 1.5) : 0 : level(k, w), W0, high < -3);

// the whole year as a chart: in the note for everyone, and on the page where 3D can't be drawn
{ const g = {}; for (const [k, t] of Object.entries(TELL)) if (data.on[k]) (g[t[2]] ??= []).push([t[0], data.on[k]]); g.Trees = [['Leaves on', data.leaf], ['Leaves turned', data.leaf.map((l, i) => l * data.turn[i])]];
  const row = ([n, v]) => { const p = v.map((x, i) => `${i ? 'L' : 'M'}${i + .5} ${(10 - 9 * x).toFixed(2)}`).join(''); return `<div class="r"><span>${n}</span><svg viewBox="0 0 52 10.4" preserveAspectRatio="none" aria-hidden="true"><path d="${p}L51.5 10.2L.5 10.2Z"/></svg></div>` };
  $('#chart').innerHTML = $('#flat').innerHTML = `<div class="cal"><div class="r ms"><span></span><div>${M.map(m => `<i>${m[0]}</i>`).join('')}</div></div>${['Flowers', 'Trees', 'Birds', 'Butterflies', 'Fungi'].map(h => `<h3>${h}</h3>` + g[h].map(row).join('')).join('')}</div>` }

// the papers are drawn while the 3D is on its way
const papers = (async () => { const t = {}; for (const k in WOOD) { t[k] = document.createElement('canvas'); await slowly(strokes(t[k], WOOD[k])) } return t })();
// and again finer, once the wood is up, so that nobody waits for them
const finer = async () => { await new Promise(f => setTimeout(f, ask.has('test') ? 0 : 1500)); for (const k in WOOD) { const c = document.createElement('canvas'); if (!await slowly(strokes(c, { ...WOOD[k], sharp: WOOD[k].close }), () => wood, 4)) return; await new Promise(requestAnimationFrame); if (!wood) return; wood.paper(k, c); st.redo = true; W.stale(); wake() } };
const no3d = () => { W = wood = null; life?.(true); box.classList.remove('ready'); box.classList.add('no3d'); sign(); ready(false) };
let came = false;
try {
  for (const n of files(Math.round(W0), 0)) early.set(n, fetchOne(n));
  const [A, B] = await Promise.all([import('./stage.js'), import('./wood.js'), import('./three.min.js'), import('./paper.js')]); came = true; const w3 = A.makeStage(canvas), wd = B.makeWood(w3, data, await papers); await rest(); let shaders;
  for (let done = false; !done;) { done = wd.grow(-(st.o + st.w) * STEP, 12); if (wd.fresh) shaders ??= w3.compile(); await rest() }      // the shaders are made ready beside the rest of the wood
  W = w3; wood = wd; seen = false; await pictures(true); await shaders; await W.compile();
  st.w = st.to; shown = ''; tell(); fit(); st.redo = false; seen = true; if (size) drew(W.ren).then(ok => { if (!ok) { console.warn('nothing drawn'); if (!spare(null, true)) no3d() } });
} catch (e) { console.warn(e); if (!(came || e instanceof SyntaxError) || !spare(e, true)) no3d(); else W = null }
if (W) {
  box.classList.add('ready'); life?.(); ready(true); requestAnimationFrame(wake); st.fine = finer(); if (calm) visitStill();
  new ResizeObserver(fit).observe(canvas); new IntersectionObserver(e => { seen = e[e.length - 1].intersectionRatio >= .01; last = 0; if (seen) wake(); else { hush(); walking(false) } }, { threshold: [0, .01] }).observe(canvas); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); box.classList.remove('ready') }); canvas.addEventListener('webglcontextrestored', () => { box.classList.add('ready'); got.clear(); look = -1; st.shadeAt = 1e9; W.stale(); wake() });
  if (ask.has('test')) Object.assign(self, { root, wood, W, st, draw, level, where, pictures, stop() { seen = false; cancelAnimationFrame(run); run = 1 } });
}
}
