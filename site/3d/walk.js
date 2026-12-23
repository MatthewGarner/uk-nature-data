// The walk through the wood: scrolling, the calendar slider, names on the things you pass, sound if asked for.
// mountWood(host) puts it in a shadow root on host, anywhere on a page. The page can fill three slots: "title" (top left, gone once the walk
// begins), "skip" (first of the buttons) and "after" (at the end of the year). host gets a "wood-ready" event once there is something to see;
// its detail.ok is false where 3D can't be drawn and the calendar is shown instead. No parent of host may clip or scroll its content.
import * as T from './three.min.js';
import { makeWood, STEP, WEEKS, path } from './wood.js';
import { CSS, HTML } from './walk-ui.js';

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
const day = w => Math.min(364.9, w * 365 / WEEKS), when = w => { const d = day(w), m = ENDS.findIndex(e => e > d) - 1, f = (d - ENDS[m]) / (ENDS[m + 1] - ENDS[m]); return [f < .34 ? 'early' : f < .67 ? 'mid' : 'late', M[m]] };

export async function mountWood(host) {
const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${HTML}`; const $ = q => root.querySelector(q), box = $('#wood');
const data = await (await fetch(here('./wood.json'))).json();
const level = (k, w) => { if (!data.on[k]) return 1; const i = Math.floor(w), f = w - i, v = data.on[k]; return v[i % 52] * (1 - f) + v[(i + 1) % 52] * f };

// ---- the whole year as a chart: in the note for everyone, and on the page where 3D can't be drawn
const chart = () => { const g = {}; for (const [k, t] of Object.entries(TELL)) if (data.on[k]) (g[t[2]] ??= []).push([t[0], data.on[k]]); (g.Trees = [['Leaves on', data.leaf], ['Leaves turned', data.leaf.map((l, i) => l * data.turn[i])]]);
  const row = ([n, v]) => { const p = v.map((x, i) => `${i ? 'L' : 'M'}${i + .5} ${(10 - 9 * x).toFixed(2)}`).join(''); return `<div class="r"><span>${n}</span><svg viewBox="0 0 52 10.4" preserveAspectRatio="none" aria-hidden="true"><path d="${p}L51.5 10.2L.5 10.2Z"/></svg></div>` };
  return `<div class="cal"><div class="r ms"><span></span><div>${M.map(m => `<i>${m[0]}</i>`).join('')}</div></div>${['Flowers', 'Trees', 'Birds', 'Butterflies', 'Fungi'].map(h => `<h3>${h}</h3>` + g[h].map(row).join('')).join('')}</div>` };
$('#chart').innerHTML = chart(); $('#flat').innerHTML = chart();

// ---- where you are: scroll position and date are the same thing
const track = $('#track'), stage = $('#stage'), yr = $('#yr'), LAST = 51.9, STOP = LAST / 23, st = { w: 0, to: 0, t: 3, look: 0, lookTo: 0, walk: false, shadeAt: 1e9 }; const canvas = $('#scene'); let calm = less.matches, woke = 0, run = 0, last = 0, seen = true, W = null, wood = null, shown = '';
const room = () => Math.max(1, track.offsetHeight - stage.offsetHeight), gone = () => -track.getBoundingClientRect().top, snap = w => Math.max(0, Math.min(23, Math.round(w / STOP))) * STOP;
const scrolled = () => { const w = Math.max(0, Math.min(1, gone() / room())) * LAST; const to = calm ? snap(w) : w; if (calm && wood && Math.abs(to - st.w) > .01) keep(); st.to = to; if (calm || !wood) st.w = st.to; tell(); wake() };
// while still, one picture melts into the next
const old = $('#old'); function keep() { draw(); old.width = canvas.width; old.height = canvas.height; old.getContext('2d').drawImage(canvas, 0, 0); old.style.transition = 'none'; old.style.opacity = 1; old.offsetWidth; old.style.transition = 'opacity .45s'; old.style.opacity = 0 }
const toY = y => scrollTo({ top: scrollY - gone() + y, behavior: 'instant' }), goTo = w => toY(w / LAST * room());   // y: how far into the walk, wherever the wood sits on the page
function tell() { const w = st.to, [a, b] = when(w), s = a + b; if (root.activeElement !== yr || !st.drag) yr.value = w; yr.style.setProperty('--f', w / LAST); if (s !== shown) { shown = s; $('#a').textContent = a; $('#m').textContent = b; const out = Object.keys(TELL).filter(k => data.on[k] && level(k, w) > .45).map(k => TELL[k][0]); yr.setAttribute('aria-valuetext', `${a} ${b}. Out now: ${out.join(', ') || 'little'}`) } box.classList.toggle('begun', w > .6); $('#again').hidden = w < LAST - .6 }
addEventListener('scroll', scrolled, { passive: true }); $('#ms').innerHTML = M.map((m, i) => `<b style="--p:${(ENDS[i] + 15) / 3.65}">${m.slice(0, 1)}<span>${m.slice(1, 3)}</span></b>`).join(''); yr.max = LAST;
yr.oninput = () => { st.drag = true; walking(false); goTo(+yr.value) }; yr.onchange = () => { st.drag = false }; yr.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4.34, PageDown: -4.34 }[e.key]; if (d) { e.preventDefault(); walking(false); goTo(Math.max(0, Math.min(LAST, st.to + d * (calm ? STOP : 1)))) } };
// walking by itself: the year in about a minute and a half. In still mode, one picture every two and a half seconds
let step = 0; function walking(on) { if (on === st.walk) return; st.walk = on; clearInterval(step); $('#walk').textContent = on ? 'stop' : 'walk'; $('#walk').setAttribute('aria-pressed', on); if (on) { if (st.to > LAST - .7) goTo(0); st.y = Math.max(0, gone()); if (calm) step = setInterval(() => { if (st.to >= LAST - .1) return walking(false); goTo(Math.min(LAST, st.to + STOP)) }, 2500) } last = 0; wake() }
$('#walk').onclick = () => walking(!st.walk); $('#again button').onclick = () => { walking(false); goTo(0); scrolled(); st.w = st.to; wake() }; for (const e of ['wheel', 'touchstart']) addEventListener(e, () => walking(false), { passive: true });
function still(on) { walking(false); calm = on; const b = $('#pause'); b.setAttribute('aria-label', on ? 'Let the wood move' : 'Hold the wood still'); b.title = on ? 'let it move' : 'hold it still'; b.classList.toggle('go', on); scrolled() }
$('#pause').onclick = () => still(!calm); less.addEventListener('change', () => still(less.matches));
const dlg = $('#how'); $('#info').onclick = () => { walking(false); dlg.showModal(); dlg.scrollTop = 0 }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x')) dlg.close() };

// ---- sound: only if asked for. The nearest bird that is here calls, then another
const call = new Audio(); let hear = false, was = '', wait = 0; call.preload = 'none';
function next() { clearTimeout(wait); if (!hear) return; const z = -st.w * STEP, near = (wood?.list || []).filter(n => TELL[n.k][3] && z - n.z > 1 && z - n.z < 30 && (n.k === 'robin' || level(n.k, st.w) > .2)).sort((a, b) => b.z - a.z), k = (near.find(n => n.k !== was) || near[0])?.k || 'robin'; was = k; call.src = here(`../audio/${k}.mp3`); call.volume = .6; call.play().then(() => { $('#say').textContent = TELL[k][0] }).catch(() => hush()) }
function hush() { hear = false; clearTimeout(wait); call.pause(); $('#say').textContent = ''; $('#sound').setAttribute('aria-pressed', false) }
call.onended = () => { $('#say').textContent = ''; wait = setTimeout(next, 2200) }; $('#sound').onclick = () => { if (hear) return hush(); hear = true; $('#sound').setAttribute('aria-pressed', true); next() };
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { hush(); walking(false) } else wake() });

// ---- the picture
let ratio = Math.min(devicePixelRatio || 1, 2), size = '', times = [], drops = 0;
function start() {
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .25, 95), hemi = new T.HemisphereLight('#fff', '#aaa', 2), sun = new T.DirectionalLight('#fff', 2.1), s = sun.shadow; sun.castShadow = true; const q = Math.min(innerWidth, innerHeight) < 600 ? 1536 : 2048; s.mapSize.set(q, q); Object.assign(s.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 85 }); s.radius = 3; s.bias = -.0006; s.normalBias = .03; scene.add(hemi, sun, sun.target); return { ren, scene, cam, hemi, sun };
}
function fit() {      // resizing wipes the canvas, so it is always followed at once by a new drawing
  if (!W || !canvas.clientWidth) return; const w = canvas.clientWidth, h = canvas.clientHeight, k = [w, h, ratio].join(); if (k === size) return; size = k; W.ren.setPixelRatio(ratio); W.ren.setSize(w, h, false); const A = w / h; W.cam.aspect = A; W.cam.fov = A < .8 ? 58 : A < 1.25 ? 52 : 44; W.cam.updateProjectionMatrix(); draw();
}
const v = new T.Vector3();
function draw() {
  const z = -st.w * STEP, c = W.cam, sway = calm ? 0 : Math.sin(z * .9) * .025; wood.u.uT.value = st.t; wood.set(z, st.w); c.position.set(path(z), 1.55 + sway, z); const a = st.look, x = path(z - 8) - path(z); c.lookAt(path(z) + x + Math.sin(a) * 8, 1.55 + (c.aspect < .8 ? .55 : .75), z - Math.cos(a) * 8);
  if (Math.abs(st.shadeAt - z) > .7) { st.shadeAt = z; wood.light(z); W.ren.shadowMap.needsUpdate = true } W.ren.setClearColor(W.back, 1); W.ren.render(W.scene, c); tags(z);
}
// names float beside what you are about to pass: two at most, new ones first
const tagBox = $('#tags'), live = new Map(), met = new Map(); let order = 0;
function tags(z) {
  const w = canvas.clientWidth, h = canvas.clientHeight, top = $('#head').offsetHeight + 8, low = h - (innerHeight < h ? h - innerHeight : 0) - $('#panel').offsetHeight - 46, at = n => { v.set(n.x, n.y, n.z).project(W.cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] }, small = w < 600;
  for (const [n, el] of live) { const d = z - n.z; if (d < 2.6 || d > 17 || !wood.up(n, st.w)) { live.delete(n); el.classList.add('off'); setTimeout(() => el.remove(), 400) } }
  if (live.size < 2) { let best = null, score = 1e9; for (const n of wood.list) { const d = z - n.z; if (d < 5.5 || d > 14 || !wood.up(n, st.w)) continue; let twin = false; for (const o of live.keys()) if (o.k === n.k) twin = true; if (twin) continue; const [x, y] = at(n); if (x < w * .08 || x > w * .92 || y < top || y > low) continue; let hit = false; for (const o of live.keys()) { const [X, Y] = at(o); if (Math.abs(Y - y) < 74 && Math.abs(X - x) < 230) hit = true } if (hit) continue; const s = (met.get(n.k) ?? -99) + 99 + Math.abs(d - 9) * .2 + Math.abs(x / w - .5) * 2; if (s < score) { score = s; best = n } }
    if (best && score < 60 + (order - (met.get(best.k) ?? -99) > 4 ? 1e4 : 0)) { met.set(best.k, ++order); const el = document.createElement('div'), t = TELL[best.k]; el.className = 'tag'; el.innerHTML = `<b>${t[0]}</b><span>${t[4] && st.w > 26 ? t[4] : t[1]}</span>`; tagBox.append(el); live.set(best, el); el.wide = el.offsetWidth; el.tall = el.offsetHeight; requestAnimationFrame(() => el.classList.add('on')) } }
  for (const [n, el] of live) { const [x, y] = at(n), X = Math.max(10 + el.wide / 2, Math.min(w - 10 - el.wide / 2, x)), Y = Math.max(top + el.tall, Math.min(low + 30, y - 8)); el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; el.style.setProperty('--n', `${Math.max(-el.wide / 2 + 14, Math.min(el.wide / 2 - 14, x - X)).toFixed(0)}px`) }
}
function tick(time) {
  run = 0; if (!W) return; const real = last ? time - last : 16, dt = Math.min(real, 60) / 1000, moving = st.walk || Math.abs(st.to - st.w) > .002 || Math.abs(st.lookTo - st.look) > .002;
  if (!moving && !calm && last && real < 30) { run = requestAnimationFrame(tick); return }      // standing still, 30 pictures a second are plenty
  last = time; if (st.walk && !calm && Math.abs(gone() - st.y) > 60) walking(false);     // something else moved the page, such as a link
  if (st.walk && !calm) { st.y += dt * room() / 95; toY(st.y); if (st.y >= room()) walking(false) }
  const e = calm ? 1 : 1 - Math.exp(-dt * 7); st.w += (st.to - st.w) * e; if (Math.abs(st.to - st.w) < .001) st.w = st.to; st.look += (st.lookTo - st.look) * e; if (!calm) st.t += dt;
  if (moving && drops < 3 && ratio > 1 && real < 400) { times.push(real); if (times.length === 60) { const mid = times.sort((a, b) => a - b)[30]; times = []; if (mid > 40) { drops++; ratio = Math.max(1, ratio * .78); fit(); if (seen) wake(); return } } }
  draw(); if (seen && (!calm || Math.abs(st.to - st.w) > .001 || Math.abs(st.lookTo - st.look) > .002)) wake();
}
function wake() { if (!run && seen && W && !document.hidden) run = requestAnimationFrame(tick) }
// drag sideways to look about; up and down still scrolls
let hold = null; canvas.onpointerdown = e => { hold = { x: e.clientX, a: st.lookTo } }; canvas.onpointermove = e => { if (hold && (e.pointerType !== 'mouse' || e.buttons)) { const d = hold.a - (e.clientX - hold.x) / canvas.clientWidth * 1.1; st.lookTo = .5 * Math.tanh(d / .5); wake() } }; addEventListener('pointerup', () => hold = null); addEventListener('pointercancel', () => hold = null);

const ready = ok => host.dispatchEvent(new CustomEvent('wood-ready', { detail: { ok } })), flat = () => { box.classList.add('no3d'); $('#again').hidden = false; ready(false) };
if (location.hash) { const i = M.findIndex(m => m.toLowerCase() === location.hash.slice(1).toLowerCase()); if (i >= 0) requestAnimationFrame(() => { goTo((ENDS[i] + 14) / 365 * WEEKS); st.w = st.to }) }
still(calm); $('#go').hidden = false;
let sheet, w3; try { w3 = start(); sheet = await new T.TextureLoader().loadAsync(here('./cut/wood.webp')) } catch (e) { w3 = null; flat() }
if (w3) {
  W = w3; sheet.colorSpace = T.SRGBColorSpace; sheet.anisotropy = 4; const t0 = performance.now(); wood = makeWood(W, data, sheet); wood.ms = performance.now() - t0; st.w = st.to; fit(); box.classList.add('ready'); ready(true); wake();
  new ResizeObserver(fit).observe(canvas); new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; last = 0; if (seen) wake(); else { hush(); walking(false) } }).observe(canvas); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { st.shadeAt = 1e9; wake() });
  if (new URLSearchParams(location.search).has('test')) Object.assign(self, { root, wood, W, st, draw, level, stop() { seen = false } });
}
}
