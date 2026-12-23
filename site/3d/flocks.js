// One paper world, eleven subjects: what is rising and what is falling. The figures are real; the scenes are made up.
import * as T from './three.min.js';
import * as P from './paper.js';
import { SUBJECTS, figures, howTo } from './subjects.js';
import { SCENES, drawing } from './scenes.js';
import { pageTurn } from './turn.js';

const $ = q => document.querySelector(q), less = matchMedia('(prefers-reduced-motion: reduce)'), IDS = Object.keys(SUBJECTS);
const st = { id: null, pos: 0, shown: 0, show: 0, showTo: 0, t: 40, yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0, play: null };
// calm: nothing moves unless asked. It follows the device's reduced motion setting, also when that changes, until the pause button is used.
let calm = less.matches;
const yr = $('#yr'), pick = $('#pick'), S = () => SUBJECTS[st.id];

// ---------- controls ----------
function label() {
  const s = S(), [a, b, c] = figures(s, st.pos); $('#yy').textContent = a; $('#yy').classList.toggle('long', a.length > 5); $('#nn').textContent = b; $('#gone').textContent = c;
  yr.setAttribute('aria-valuetext', `${a}: ${b}, ${c}`); yr.style.setProperty('--f', (st.pos - s.from) / (s.to - s.from));
}
function setPos(p, own) { const s = S(); p = Math.max(s.from, Math.min(s.to, p)); st.pos = s.bird ? p : Math.round(p); if (s.bird || calm) st.shown = st.pos; if (!own) yr.value = st.pos; label(); wake() }
function playing(on) {
  const s = S(); clearTimeout(st.step); st.play = on ? { from: st.pos >= s.to - .5 ? s.from : st.pos, at: null } : null;
  $('#play').innerHTML = on ? 'stop' : 'play<span>&nbsp;the years</span>'; $('#play').setAttribute('aria-pressed', on); if (on && calm) stepping(st.play.from); wake();
}
// when still, the years go by as a few separate pictures, one for each year or period with a figure
function stepping(p) { const s = S(); setPos(p); const next = (s.years || s.steps.map((q, i) => i)).find(y => y > p + .01); st.step = setTimeout(() => next === undefined ? playing(false) : stepping(next), next === undefined ? 0 : 1800) }
function still(on) {
  if (st.play) playing(false); calm = on; if (on) { st.shown = st.pos; st.show = st.showTo }
  const b = $('#pause'); b.setAttribute('aria-label', on ? 'Let the scene move' : 'Hold the scene still'); b.title = on ? 'let it move' : 'hold it still'; b.classList.toggle('go', on); last = 0; wake();
}
less.addEventListener('change', () => still(less.matches)); $('#pause').onclick = () => still(!calm);
yr.oninput = () => { if (st.play) playing(false); setPos(+yr.value, true) }; yr.onchange = () => { yr.value = st.pos };
yr.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); if (st.play) playing(false); setPos(Math.round(st.pos) + (S().bird ? d : Math.sign(d))) } };
$('#play').onclick = () => playing(!st.play);
$('#miss').onclick = () => { st.showTo = 1 - st.showTo; if (st.showTo && st.pos <= S().from + .5 && !st.play) playing(true); $('#miss').setAttribute('aria-pressed', !!st.showTo); if (calm) st.show = st.showTo; wake() };   // nothing has changed yet at the start, so set the years going
const call = new Audio(); call.preload = 'none';
const callOff = () => { $('#call').setAttribute('aria-pressed', false); $('#call').innerHTML = '♪<em>&nbsp;hear</em><span>&nbsp;one</span>' };
$('#call').onclick = () => { if (call.paused) { call.currentTime = 0; call.play().then(() => { $('#call').setAttribute('aria-pressed', true); $('#call').innerHTML = '♪<em>&nbsp;stop</em>' }).catch(callOff) } else { call.pause(); callOff() } }; call.onended = callOff;
const dlg = $('#how'); $('#info').onclick = () => { $('#howto').innerHTML = howTo(S()); dlg.showModal(); dlg.scrollTop = 0 }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x')) dlg.close() };
pick.innerHTML = [['Rising', 1], ['Falling', 0]].map(([g, u]) => `<optgroup label="${g}">${IDS.filter(i => !!SUBJECTS[i].up === !!u).map(i => `<option value="${i}">${SUBJECTS[i].name}</option>`).join('')}</optgroup>`).join('');
pick.onchange = () => choose(pick.value); const turn = d => choose(IDS[(IDS.indexOf(pick.value) + d + IDS.length) % IDS.length], d); $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (SUBJECTS[h] && h !== st.id) choose(h) });

// ---------- the world ----------
const canvas = $('#scene'); let W = null, now = null, pal = null; try { W = P.world(canvas) } catch (e) { document.body.classList.add('no3d', 'ready') }
const page = W && pageTurn(W); let ask = 0, came = false, hold = 0;
const FOV = 30, tan = Math.tan(FOV / 2 * Math.PI / 180), aim = new T.Vector3(); let dist = 45, F = null;
// A phone sees a tall slice of the world, a wide screen a broad one. Settings are built to fit, so every bird that is counted can be seen.
function frame() {
  const w = canvas.clientWidth, h = canvas.clientHeight, A = w / h, panel = $('#panel').offsetHeight / h, head = Math.min(.3, $('#head').offsetHeight / h), H = Math.max(24, 19 / A), tall = A < .9, cy = tall ? H * .5 - 5.6 - H * panel : 4.4;
  dist = H / 2 / tan; aim.set(0, cy, 0); Object.assign(W.cam, { fov: FOV, aspect: A, far: dist + 60, near: 4 }); W.cam.updateProjectionMatrix();
  const see = z => { const hh = (dist - z) * tan; return { l: -hh * A, r: hh * A, b: cy - hh, t: cy + hh, h: hh * 2, w: hh * 2 * A } };
  const base = (z, i) => { const s = see(z), q = tall ? [.075, .035, -.005] : [.04, -.03, -.095], a = Math.floor(i), b = Math.min(2, a + 1); return s.b + s.h * ((tall ? panel : Math.max(panel, .13)) + q[a] + (q[b] - q[a]) * (i - a)) };
  F = { W, tall, see, base, panel, head, wake: sh => { came = true; W.touch(!!sh); wake() } };
}
function build() {
  if (now) { P.clear(now.back); P.clear(now.front); now.mover.mesh.removeFromParent(); now.mover.free(); if (pal) { pal.userData.free(); P.clear(pal) } }
  const s = S(); now = SCENES[st.id](F, s); now.front.traverse(m => m.layers.set(P.FRONT)); W.scene.add(now.back, now.front); W.stage.add(now.mover.mesh); W.hemi.color.set(now.light[0]); W.hemi.groundColor.set(now.light[1]);
  pal = drawing(st.id, F, F.wake); if (pal) W.scene.add(pal); document.documentElement.style.setProperty('--deep', now.dark);
  const u = now.mover.u; if (s.bird) {
    const v = F.see(0), floor = -.6, top = v.t - v.h * (F.tall || ['red-kite', 'swift', 'curlew'].includes(st.id) ? F.head + .02 : .05), ry = (top - floor) / 2, E = u.uExt.value, M = u.uMid.value;
    if (now.ext) E.set(...now.ext); else if (F.tall) { E.set(v.w * .34, Math.min(ry * .82, v.w * .52), 6); M.set(0, floor + ry * 1.2, -2) } else { E.set(Math.min(v.w * .27, 15), ry * .82, 9); M.set(Math.min(v.w * .07, 3), floor + ry * 1.16, -2) }
    if (st.id === 'red-kite') { E.set(v.w * (F.tall ? .4 : .42), ry * .74, 6); M.x = 0 } if (st.id === 'swift') { E.set(v.w * (F.tall ? .38 : .4), ry * .82, 6); M.x = 0 } if (st.id === 'curlew') { E.set(v.w * .5, ry * .7, 7); M.x = 0 }
  }
  W.touch(true);
}
// The old scene goes on until the next old drawing has arrived (1.5 seconds at most). A quicker second choice replaces the first.
async function choose(id, dir) {
  const mine = ++ask; pick.value = id; if (id === st.id) return; const img = new Image(); img.crossOrigin = 'anonymous'; img.src = plate(id);
  await Promise.race([img.decode().catch(() => { }), new Promise(r => setTimeout(r, 1500))]); if (mine !== ask) return;
  const turning = W && F && seenIt && !document.hidden; if (turning) { draw(); page.keep(dir || Math.sign(IDS.indexOf(id) - IDS.indexOf(st.id)), calm); came = false; hold = 0 }
  set(id); for (const e of document.querySelectorAll('#head p,.now,.marks')) e.animate({ opacity: [0, 1] }, { duration: 500, delay: turning && !calm ? 420 : 0, fill: 'backwards' });
}
const plate = id => `3d/cut/${id === 'lichen' ? 'parmotrema' : id}.webp`;
function set(id, first) {
  const s = SUBJECTS[id]; if (st.play) playing(false); call.pause(); callOff(); st.id = id; pick.value = id; pick.classList.toggle('long', s.name.length > 14); document.title = `${s.name}: rising and falling`;
  $('#key').textContent = s.key; $('#way').textContent = s.up ? 'rising' : 'falling'; $('#way').className = s.up ? 'up' : 'down'; $('#call').hidden = !s.call; if (s.call) call.src = `audio/${id}.mp3`;
  $('#miss').textContent = s.up ? 'mark the new' : 'show the lost'; st.show = st.showTo = 0; $('#miss').setAttribute('aria-pressed', false); $('#flat').src = plate(id);
  Object.assign(yr, { min: s.from, max: s.to, step: 'any' }); const marks = s.bird ? s.years.map(y => [y, y]) : s.steps.map((q, i) => [i, q[0]]), at = p => (p - s.from) / (s.to - s.from) * 100;
  $('#marks').innerHTML = marks.map(([p, l]) => `<i style="--p:${at(p)}"></i>` + (l === 2019 ? '' : `<b style="--p:${at(p)}">${l}</b>`)).join(''); $('#marks').classList.toggle('few', !s.bird);
  st.pos = st.shown = s.from; yr.value = s.from; label(); if (!first) { try { history.replaceState(null, '', '#' + id) } catch (e) { } }
  if (W && F) { frame(); build(); draw(); wake() }
}
// Resizing wipes the canvas, so every resize is followed at once by a new drawing. Without that the screen flashes blank.
let ratio = Math.min(devicePixelRatio || 1, 2), was = '', shape = '';
function resize() {
  if (!W || !canvas.clientWidth) return; const k = [canvas.clientWidth, canvas.clientHeight, $('#panel').offsetHeight].join(); if (k === was) return wake(); was = k; page.end();
  W.resize(canvas.clientWidth, canvas.clientHeight, ratio); frame(); build(); draw(); wake();
}
// drag to look around the edges of the paper
let drag = null;
canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, a: st.yawTo, b: st.pitchTo }; canvas.setPointerCapture(e.pointerId) };
canvas.onpointermove = e => { if (!drag) return; const lim = (v, m) => m * Math.tanh(v / m); st.yawTo = lim(drag.a - (e.clientX - drag.x) / canvas.clientWidth * .6, .19); st.pitchTo = lim(drag.b + (e.clientY - drag.y) / canvas.clientHeight * .35, .09); wake() };
canvas.onpointerup = canvas.onpointercancel = () => { drag = null };

// ---------- the clock ----------
let run = 0, last = 0, seenIt = true, times = [], drops = 0, looked = '';
function draw() {
  const s = S(), start = s.up ? s.live(s.from) : null; now.mover.step(st.t, s.live(st.shown), st.show, start, s.live2?.(st.shown));
  const look = st.yaw.toFixed(4) + st.pitch.toFixed(4); if (look !== looked) { looked = look; W.touch() }
  if (pal) { const d = pal.userData; pal.position.x = d.x + d.side * Math.max(0, d.side * st.yaw) * 22 }      // the branch always reaches in from the edge
  const c = Math.cos(st.pitch); W.cam.position.set(aim.x + Math.sin(st.yaw) * c * dist, aim.y + Math.sin(st.pitch) * dist, Math.cos(st.yaw) * c * dist); W.cam.lookAt(aim); W.draw();
}
function tick(time) {
  run = 0; const real = last ? time - last : 16, dt = Math.min(real, 60) / 1000, s = S(); last = time;
  if (st.play && !calm) { st.play.at ??= time; const p = st.play.from + (time - st.play.at) / 1000 * (s.to - s.from) / (s.bird ? 14 : s.to * 2.2); setPos(p); if (p >= s.to) playing(false) }
  if (!W) { if (st.play && !calm) wake(); return }
  if (!calm) st.t += dt; const ease = calm ? 1 : 1 - Math.exp(-dt * 7), near = (a, b, e) => Math.abs(b - a) < 3e-4 ? b : a + (b - a) * e;
  st.yaw = near(st.yaw, st.yawTo, ease); st.pitch = near(st.pitch, st.pitchTo, ease); st.show = near(st.show, st.showTo, calm ? 1 : 1 - Math.exp(-dt * 3)); st.shown = near(st.shown, st.pos, s.bird || calm ? 1 : 1 - Math.exp(-dt * 3));
  // If most of the last 90 frames were slower than 25 a second, use a softer picture, twice at most. 30 a second is normal in low power mode and is left alone.
  if (drops < 2 && ratio > 1 && real < 400 && !page.on) { times.push(real); if (times.length === 90) { const mid = times.sort((a, b) => a - b)[45]; times = []; if (mid > 40) { drops++; ratio = Math.max(1, ratio * .75); W.resize(canvas.clientWidth, canvas.clientHeight, ratio) } } }
  // the page waits until the scene under it is complete, then turns
  if (page.on) { hold += dt; if (hold > .7 || came && hold > .06) page.step(Math.min(dt, .05)) }
  draw(); if (seenIt && (!calm || page.on)) wake();
}
function wake() { if (!run && seenIt) run = requestAnimationFrame(tick) }     // nothing is drawn while the scene is off screen or the tab is hidden
new IntersectionObserver(e => { seenIt = e[0].isIntersecting; last = 0; wake() }).observe(canvas);
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { call.pause(); callOff() } });
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { build(); wake() });
still(calm); set(SUBJECTS[location.hash.slice(1)] ? location.hash.slice(1) : 'red-kite', true); resize(); new ResizeObserver(resize).observe(canvas); document.fonts?.ready.then(resize); document.body.classList.add('ready');
