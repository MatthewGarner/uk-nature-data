// One paper world, eleven subjects: what is rising and what is falling. The figures are real; the scenes are made up.
// This file is only the page parts and the figures, so it is small and quick. The first subject's scene is shown as a finished picture
// (poster/kite-*.webp) while the 3D is fetched and made behind it, a piece at a time.
import { SUBJECTS, figures, howTo } from './subjects.js';
import { pace, rest } from '../slowly.js';
import { drew, spare } from './spare.js';
let T, P, SCENES, drawing, makePaper, pageTurn; const heavy = async () => { [T, P, { SCENES, drawing, makePaper }, { pageTurn }] = await Promise.all([import('./three.min.js'), import('./paper.js'), import('./scenes.js'), import('./turn.js'), import('./movers.js')]) };


try { self.CSS.registerProperty({ name: '--deep', syntax: '<color>', inherits: true, initialValue: '#211a1e' }) } catch (e) { }      // lets the panel's colour melt from one scene's to the next's
// Its own HTML and styles sit in a shadow root, so it can live inside any page without clashing.
// alone: it is the whole page, so the address and title follow the subject. maps(id): shows a button to look up any species. help(id): shows one that opens the ending’s sheet for this subject.
export function mountFlocks(host, { alone = false, maps, help } = {}) {
const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${HTML}`; const $ = q => root.querySelector(q), box = $('#stage'), less = matchMedia('(prefers-reduced-motion: reduce)'), IDS = Object.keys(SUBJECTS);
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
$('#maps').hidden = !maps; $('#why').hidden = !help; $('#why').onclick = () => help(st.id); $('#maps').onclick = () => maps(st.id);
if (alone) addEventListener('hashchange', () => { const h = location.hash.slice(1); if (SUBJECTS[h] && h !== st.id) choose(h) });

// ---------- the world ----------
const canvas = $('#scene'); let W = null, now = null, pal = null, page = null, up = false, made = ''; let ask = 0, came = false, hold = 0;
const FOV = 30, tan = Math.tan(FOV / 2 * Math.PI / 180), view = { y: 0 }; let dist = 45, F = null;
// A phone sees a tall slice of the world, a wide screen a broad one. Settings are built to fit, so every bird that is counted can be seen.
function frame() {
  const w = canvas.clientWidth, h = canvas.clientHeight, A = w / h, panel = $('#panel').offsetHeight / h, head = Math.min(.3, $('#head').offsetHeight / h), H = Math.max(24, 19 / A), tall = A < .9, cy = tall ? H * .5 - 5.6 - H * panel : 4.4;
  dist = H / 2 / tan; view.y = cy; Object.assign(W.cam, { fov: FOV, aspect: A, far: dist + 60, near: 4 }); W.cam.updateProjectionMatrix();
  const see = z => { const hh = (dist - z) * tan; return { l: -hh * A, r: hh * A, b: cy - hh, t: cy + hh, h: hh * 2, w: hh * 2 * A } };
  const base = (z, i) => { const s = see(z), q = tall ? [.075, .035, -.005] : [.04, -.03, -.095], a = Math.floor(i), b = Math.min(2, a + 1); return s.b + s.h * ((tall ? panel : Math.max(panel, .13)) + q[a] + (q[b] - q[a]) * (i - a)) };
  F = { W, tall, see, base, panel, head, wake: sh => { came = true; W.touch(!!sh); wake() } };
}
function build() {
  if (now) { P.clear(now.back); P.clear(now.front); now.mover.mesh.removeFromParent(); now.mover.free(); if (pal) { pal.userData.free(); P.clear(pal) } }
  const s = S(); made = st.id; now = SCENES[st.id](F, s); now.front.traverse(m => m.layers.set(P.FRONT)); W.scene.add(now.back, now.front); W.stage.add(now.mover.mesh); W.hemi.color.set(now.light[0]); W.hemi.groundColor.set(now.light[1]);
  pal = drawing(st.id, F, F.wake); if (pal) W.scene.add(pal); box.style.setProperty('--deep', now.dark);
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
  const turning = up && seenIt && !document.hidden; if (turning) { draw(); page.keep(dir || Math.sign(IDS.indexOf(id) - IDS.indexOf(st.id)), calm); came = false; hold = 0 }
  set(id); for (const e of root.querySelectorAll('#head p,.now,.marks')) e.animate({ opacity: [0, 1] }, { duration: 500, delay: turning && !calm ? 420 : 0, fill: 'backwards' });
}
const plate = id => `3d/cut/${id === 'lichen' ? 'parmotrema' : id}.webp`;
function set(id, first) {
  const s = SUBJECTS[id]; if (st.play) playing(false); call.pause(); callOff(); st.id = id; pick.value = id; pick.classList.toggle('long', s.name.length > 14); if (alone) document.title = `${s.name}: rising and falling`;
  $('#key').textContent = s.key; $('#way').textContent = s.up ? 'rising' : 'falling'; $('#way').className = s.up ? 'up' : 'down'; $('#call').hidden = !s.call; if (s.call) call.src = `audio/${id}.mp3`;
  $('#miss').textContent = s.up ? 'mark the new' : 'show the lost'; st.show = st.showTo = 0; $('#miss').setAttribute('aria-pressed', false); if (box.classList.contains('no3d')) $('#flat').src = plate(id);
  Object.assign(yr, { min: s.from, max: s.to, step: 'any' }); const marks = s.bird ? s.years.map(y => [y, y]) : s.steps.map((q, i) => [i, q[0]]), at = p => (p - s.from) / (s.to - s.from) * 100;
  $('#marks').innerHTML = marks.map(([p, l]) => `<i style="--p:${at(p)}"></i>` + (l === 2019 ? '' : `<b style="--p:${at(p)}">${l}</b>`)).join(''); $('#marks').classList.toggle('few', !s.bird);
  st.pos = st.shown = s.from; yr.value = s.from; label(); if (!first && alone) { try { history.replaceState(null, '', '#' + id) } catch (e) { } }
  if (up) { frame(); build(); draw(); wake() } else poster()
}
// Resizing wipes the canvas, so every resize is followed at once by a new drawing. Without that the screen flashes blank.
const speed = pace(Math.min(devicePixelRatio || 1, 2)); let was = '', shape = '';
const shapeNow = () => [canvas.clientWidth, canvas.clientHeight, $('#panel').offsetHeight].join();
function resize() {
  if (!up || !canvas.clientWidth) return; const k = shapeNow(); if (k === was) return wake(); was = k; page.end();
  W.resize(canvas.clientWidth, canvas.clientHeight, speed.ratio); frame(); build(); draw(); wake();
}
// drag to look around the edges of the paper
let drag = null;
canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, a: st.yawTo, b: st.pitchTo }; canvas.setPointerCapture(e.pointerId) };
canvas.onpointermove = e => { if (!drag) return; const lim = (v, m) => m * Math.tanh(v / m); st.yawTo = lim(drag.a - (e.clientX - drag.x) / canvas.clientWidth * .6, .19); st.pitchTo = lim(drag.b + (e.clientY - drag.y) / canvas.clientHeight * .35, .09); wake() };
canvas.onpointerup = canvas.onpointercancel = () => { drag = null };

// ---------- the clock ----------
let run = 0, last = 0, seenIt = true, looked = '', drawn = false;
function draw() {
  const s = S(), start = s.up ? s.live(s.from) : null; now.mover.step(st.t, s.live(st.shown), st.show, start, s.live2?.(st.shown));
  const look = st.yaw.toFixed(4) + st.pitch.toFixed(4); if (look !== looked) { looked = look; W.touch() }
  if (pal) { const d = pal.userData; pal.position.x = d.x + d.side * Math.max(0, d.side * st.yaw) * 22 }      // the branch always reaches in from the edge
  const c = Math.cos(st.pitch); W.cam.position.set(Math.sin(st.yaw) * c * dist, view.y + Math.sin(st.pitch) * dist, Math.cos(st.yaw) * c * dist); W.cam.lookAt(0, view.y, 0); W.draw();
}
function tick(time) {
  run = 0; if (up && drawn && host.parentElement?.dataset.sheet) { last = 0; return wake() }       // under a sheet of paper (story.js) nothing needs to move
  const real = last ? time - last : 16, dt = Math.min(real, 60) / 1000, s = S(); last = time;
  if (st.play && !calm) { st.play.at ??= time; const p = st.play.from + (time - st.play.at) / 1000 * (s.to - s.from) / (s.bird ? 14 : s.to * 2.2); setPos(p); if (p >= s.to) playing(false) }
  if (!up) { if (st.play && !calm) wake(); return }
  if (!calm) st.t += dt; const ease = calm ? 1 : 1 - Math.exp(-dt * 7), near = (a, b, e) => Math.abs(b - a) < 3e-4 ? b : a + (b - a) * e;
  st.yaw = near(st.yaw, st.yawTo, ease); st.pitch = near(st.pitch, st.pitchTo, ease); st.show = near(st.show, st.showTo, calm ? 1 : 1 - Math.exp(-dt * 3)); st.shown = near(st.shown, st.pos, s.bird || calm ? 1 : 1 - Math.exp(-dt * 3));
  // on a slow device, fewer points
  if (!page.on && speed.note(real)) W.resize(canvas.clientWidth, canvas.clientHeight, speed.ratio);
  // the page waits until the scene under it is complete, then turns
  if (page.on) { hold += dt; if (hold > .7 || came && hold > .06) page.step(Math.min(dt, .05)) }
  draw(); drawn = true; if (seenIt && (!calm || page.on)) wake();
}
function wake() { if (!run && seenIt) run = requestAnimationFrame(tick) }     // nothing is drawn while the scene is off screen or the tab is hidden
new IntersectionObserver(e => { seenIt = e.at(-1).intersectionRatio >= .01;       // not isIntersecting: that is also true of a neighbour that only touches the edge of the screen
  last = 0; if (!seenIt) { if (st.play) playing(false); call.pause(); callOff() } wake() }, { threshold: [0, .01] }).observe(canvas);
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { call.pause(); callOff() } });
canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { build(); wake() });

// ---------- first the finished picture, then the living one ----------
// The tall picture was made 390 wide with its panel 174 high. The ground lies a fixed distance above the panel, so it is hung from there.
function poster() { const p = $('#poster'), tall = canvas.clientWidth / canvas.clientHeight < .9; p.hidden = st.id !== 'red-kite'; if (p.hidden || p.src) return; p.classList.toggle('tall', tall); if (tall) p.style.bottom = $('#panel').offsetHeight - PANEL * canvas.clientWidth / 390 + 'px'; if (made === '') box.style.setProperty('--deep', '#22382d'); p.src = `3d/poster/kite-${tall ? 'tall' : 'wide'}.webp` }
still(calm); const asked = alone && location.hash.slice(1); set(SUBJECTS[asked] ? asked : 'red-kite', true);
(async () => {
  await Promise.race([$('#poster').hidden ? 0 : $('#poster').decode().catch(() => { }), new Promise(f => setTimeout(f, 4000))]); box.classList.add('shown');
  const no3d = () => { up = false; W = null; box.classList.add('no3d', 'ready'); $('#flat').src = plate(st.id) }; let came = false;
  try {
    await heavy(); came = true; await makePaper(); await rest(); W = P.world(canvas); page = pageTurn(W);
    await rest(); W.resize(canvas.clientWidth, canvas.clientHeight, speed.ratio); while (made !== st.id) { was = shapeNow(); frame(); build(); await rest(); await W.compile() }
    await rest(); up = true; if (was === shapeNow()) draw(); resize();
    if (canvas.clientWidth) { draw(); drew(W.ren).then(ok => { if (!ok) { console.warn('nothing drawn'); spare(); no3d() } }) }
  } catch (e) { console.warn(e); if (came || e instanceof SyntaxError) spare(e); no3d(); return }      // the picture now, and three.js from the next visit: opening the page again here would lose your place
  new ResizeObserver(resize).observe(canvas); document.fonts?.ready.then(resize); box.classList.add('ready');
  if (new URLSearchParams(location.search).has('test')) Object.assign(self, { flocks: { draw, st, root, W, panel: $('#panel').offsetHeight, stop() { seenIt = false; cancelAnimationFrame(run); run = 1 } } });
})();
}
const PANEL = 174;
const CSS = `:host{display:block;color-scheme:light;color:var(--ink);font:18px/1.4 'EB Garamond',Georgia,serif;text-align:left;--paper:#f6eedc;--ink:#2a2119;--deep:#211a1e;--sun:#f0a56c;--hand:'Caveat','Segoe Print','Bradley Hand',cursive;--disp:'IM Fell English',Georgia,serif}
*{box-sizing:border-box}
#stage{transition:--deep .9s;background:#f3cdb6;position:relative;height:100vh;height:100svh;min-height:300px;overflow:hidden}
#poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .3s}#poster.tall{height:auto;top:auto;box-shadow:0 50px #2c4b3a}.shown>#poster{opacity:1}.ready>#poster{visibility:hidden;transition:visibility 0s 1s}
#scene{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;opacity:0;transition:opacity .9s}
#scene:active{cursor:grabbing}.ready>#scene{opacity:1}
#head{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 22px) 20px 0 max(28px,env(safe-area-inset-left,0px));pointer-events:none;color:var(--ink)}
.name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.choose{display:flex;align-items:center;gap:8px;pointer-events:auto;max-width:100%}
.sel{position:relative;min-width:0;display:inline-block}
.sel::after{content:'';position:absolute;right:8px;top:46%;width:.24em;height:.24em;font-size:clamp(34px,3.9vw,54px);border-right:2.5px solid;border-bottom:2.5px solid;transform:translateY(-60%) rotate(45deg);pointer-events:none}
#pick{appearance:none;-webkit-appearance:none;field-sizing:content;font:400 clamp(34px,3.9vw,54px)/1.12 var(--disp);color:var(--ink);background:none;border:0;border-bottom:2px solid #2a211966;border-radius:0;padding:0 42px 2px 0;margin:0;max-width:100%;text-overflow:ellipsis;cursor:pointer}
#pick option,#pick optgroup{font-size:17px;font-family:Georgia,serif;background:var(--paper);color:var(--ink)}
#pick:focus-visible{outline:2px dashed var(--ink);outline-offset:4px}
.turn{border-color:var(--ink);color:var(--ink);background:#f6eedc66;width:44px;padding:0;font-size:26px;flex:none}.turn:focus-visible{outline-color:var(--ink)}
#prev{margin-left:auto}
#way{font:500 21px/1 var(--hand);padding:3px 11px 4px;border-radius:14px 11px 15px 10px;color:#fff8ea;flex:none}#way.up{background:#1f6153}#way.down{background:#97381f}
#head p{display:flex;gap:8px;align-items:center;font:500 clamp(21px,1.8vw,26px)/1.1 var(--hand);margin:8px 0 0}
#panel{isolation:isolate;position:absolute;left:0;right:0;bottom:0;padding:0 max(28px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 16px) max(28px,env(safe-area-inset-left,0px));color:var(--paper);display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 34px;align-items:center}
.now{display:grid;grid-template-columns:auto auto;gap:0 16px;align-items:center}
#yy.long{font-size:36px;letter-spacing:-.01em;white-space:nowrap}#yy{font:400 62px/1 var(--disp);min-width:1.92em;grid-row:1/3}
#nn{font:400 23px/1.1 var(--disp);align-self:end;white-space:nowrap;min-width:12.6em}
#gone{font:500 21px/1.1 var(--hand);color:var(--sun);align-self:start;white-space:nowrap}
.time{position:relative;padding-bottom:20px}
#yr{appearance:none;-webkit-appearance:none;width:100%;height:44px;margin:0;background:none;display:block;cursor:pointer}
#yr::-webkit-slider-runnable-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc66 0)}
#yr::-moz-range-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc66 0)}
#yr::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-12.5px;border-radius:52% 48% 50% 50%/48% 52% 48% 52%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}
#yr::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}
#yr:focus-visible{outline:2px dashed var(--paper);outline-offset:-4px;border-radius:12px}
.marks{position:absolute;left:14px;right:14px;top:22px;pointer-events:none;font:500 18px/1 var(--hand)}
.marks i{position:absolute;left:calc(var(--p)*1%);top:-4.5px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:var(--paper)}
.marks b{position:absolute;left:calc(var(--p)*1%);top:19px;transform:translateX(-50%);font-weight:500;white-space:nowrap}
.marks.few b:first-of-type{transform:translateX(-14px)}.marks.few b:last-of-type{transform:translateX(calc(-100% + 14px))}
[hidden]{display:none!important}
#maps,#why{border-color:var(--ink);color:var(--ink);background:#f6eedcb3;min-height:44px;pointer-events:auto;margin-top:8px}.off{display:flex;flex-wrap:wrap;gap:0 8px}#maps:focus-visible,#why:focus-visible{outline-color:var(--ink)}
.btns{display:flex;gap:10px;align-items:center}
button{all:unset;box-sizing:border-box;cursor:pointer;font:500 21px/1 var(--hand);color:var(--paper);border:1.5px solid var(--paper);border-radius:18px 14px 20px 12px/14px 20px 12px 18px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;background:color-mix(in srgb,var(--deep) 55%,transparent)}
button[aria-pressed=true]{background:var(--paper);color:var(--deep)}
em{font-style:normal}
button:focus-visible{outline:2px dashed var(--paper);outline-offset:3px}
#play{min-width:7.2em}
#info{font:italic 400 21px/1 var(--disp);width:44px;padding:0;border-radius:52% 48% 50% 50%/48% 52% 48% 52%}
#pause{width:44px;padding:0;flex:0 0 44px;border-radius:48% 52% 50% 50%/52% 48% 50% 50%}#pause::before{content:'';width:12px;height:15px;border:solid;border-width:0 4px}#pause.go::before{width:0;height:0;border-width:8px 0 8px 13px;border-color:transparent transparent transparent currentColor;margin-left:4px}
dialog{border:0;padding:26px 26px 22px;max-width:min(540px,calc(100vw - 28px));max-height:84svh;overflow:auto;background:var(--paper);color:var(--ink);box-shadow:0 18px 60px #0008;border-radius:3px 5px 4px 6px}
dialog::backdrop{background:#211a1e99}
dialog h2{outline:0;font:400 28px/1.05 var(--disp);margin:0 0 10px}dialog p{margin:0 0 10px}
dialog button{color:var(--ink);border-color:var(--ink);background:none}dialog button:focus-visible{outline-color:var(--ink)}
.none{display:none}#flat{display:none}#stage.no3d #flat{display:block;position:absolute;left:50%;top:20%;transform:translateX(-50%);max-height:34%;max-width:70%}#stage.no3d #poster{display:none}#stage.no3d:has(#maps:not([hidden])) #flat{top:28%;max-height:27%}#stage.no3d #pause{display:none}#stage.no3d .none{display:block;position:absolute;inset:57% 28px auto;font:500 24px/1.2 var(--hand)}#stage.no3d #panel{background:var(--deep);padding-top:12px}
#panel::before{content:'';position:absolute;inset:-26px 0 0;z-index:-1;pointer-events:none;background:linear-gradient(transparent,color-mix(in srgb,var(--deep) 72%,transparent) 60%)}
@media (max-width:1080px){.marks.few{font-size:15.5px}#panel{grid-template-columns:auto minmax(0,1fr)}.btns{grid-column:1/3;justify-self:end}}
@media (max-width:760px){
  #head{padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 0}
  #panel{grid-template-columns:minmax(0,1fr);gap:0;padding-inline:16px;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 12px)}
  .now,.btns{grid-column:1;grid-row:auto}.now{justify-content:start}.btns{justify-self:stretch;gap:7px;margin-top:4px}
  .btns button{flex:1 1 auto;padding:0 8px;font-size:19px;min-width:0}#play{min-width:5.6em}#info,#pause{flex:0 0 44px;padding:0}
  #pick.long{font-size:25px;padding-right:34px}#head p{font-size:19.5px}#way{font-size:19px;padding:3px 9px 4px}#yy{font-size:50px}#yy.long{font-size:33px}#nn{font-size:20px;min-width:0}#gone{font-size:20px}
}
@media (max-width:480px){.btns button span,.off span{display:none}.off button{padding:0 11px;font-size:19.5px}#play{min-width:3.6em}}
@media (max-width:350px){.off{gap:0 5px}.off button{padding:0 8px;font-size:17.5px}}
@media (max-width:350px){#yy{font-size:42px}#yy.long{font-size:28px}.marks.few{font-size:15px}#pick{font-size:29px;padding-right:32px}#pick.long{font-size:19px}#nn{font-size:16px}#gone{font-size:19px}.now{gap:0 10px}.btns{gap:5px}.btns button{font-size:18px;padding:0 4px}.btns em{display:none}#call{min-width:36px}}
@media (prefers-reduced-motion:reduce){#scene,#poster{transition:none}.ready>#poster{transition:none}}`;
const HTML = `<div id="stage">
  <img id="poster" alt="" fetchpriority="high">
  <canvas id="scene" role="img" aria-label="A scene cut from paper. The animals in it grow or shrink in number as the years go by."></canvas>
  <img id="flat" alt="">
  <div id="head"><h2 class="name">UK wildlife that is rising and falling</h2>
    <div class="choose"><span class="sel"><select id="pick" aria-label="Choose an animal or lichen"></select></span><button class="turn" id="prev" aria-label="Previous subject">‹</button><button class="turn" id="next" aria-label="Next subject">›</button></div>
    <p><span id="way"></span><span id="key"></span></p><div class="off"><button id="why" hidden>why, and how to help</button><button id="maps" hidden>find any species<span>&nbsp;on the maps</span></button></div></div>
  <p class="none">This device can’t draw the paper scenes, but the numbers below still work.</p>
  <div id="panel">
    <div class="now"><div id="yy"></div><div id="nn"></div><div id="gone"></div></div>
    <div class="time"><div class="marks" id="marks" aria-hidden="true"></div><input id="yr" type="range" min="0" max="1" step="any" aria-label="Year"></div>
    <div class="btns"><button id="play" aria-pressed="false">play<span>&nbsp;the years</span></button><button id="miss" aria-pressed="false">show the lost</button><button id="call" aria-label="Hear one" aria-pressed="false">♪<em>&nbsp;hear</em><span>&nbsp;one</span></button><button id="pause" aria-label="Hold the scene still"></button><button id="info" aria-label="How to read this">i</button></div>
  </div>
</div>
<dialog id="how" aria-labelledby="howt">
  <h2 id="howt" tabindex="-1" autofocus>What is real here, and what is made up</h2>
  <div id="howto"></div>
  <button class="x">close</button>
</dialog>`;
