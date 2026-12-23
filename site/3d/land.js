// Britain as a paper landscape: rows of torn hills, as high as a bird is common, that rise and sink from 1994 to 2024.
// The heights come from land.json (METHODS.md, section PL). This file is the page parts; the drawing is in land-world.js.
import { BIRDS } from './land-birds.js';

const get = f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw Error(f); return r });
const NOW = 5;                                       // the last of the six periods
// One figure in words a walker would use. A bird keeps one unit throughout, so its figures can be compared by eye.
const unit = b => b.peak >= 5 ? 1 : Math.min(...b.mean) * 10 < .5 ? 100 : 10;
function per(v, b) { const k = unit(b), n = v * k; return `${n >= 9.95 || k > 1 && n >= .95 ? Math.round(n) : n >= .95 ? +n.toFixed(1) : k > 1 ? n > 0 ? 'fewer than 1' : 'none' : n.toFixed(1)} per ${k === 1 ? 'walk' : k + ' walks'}` }
const versus = (r, was) => r > 1.95 ? `${r > 9.5 ? Math.round(r) : +r.toFixed(1)} times as many as in ${was}` : r > 1.02 ? `${Math.round((r - 1) * 100)}% more than in ${was}` : r > .98 ? `about the same as in ${was}` : `${Math.round((1 - r) * 100)}% fewer than in ${was}`;
const many = n => /finch$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's';

export function mountLand(host, { alone = false } = {}) {
  const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${HTML}`; const $ = q => root.querySelector(q), box = $('#stage'), less = matchMedia('(prefers-reduced-motion: reduce)'), IDS = Object.keys(BIRDS);
  const st = { id: null, pos: 0, comp: 0, flag: null, play: 0 }; let D = null, W = null, on = false, was = '';
  const B = () => D.birds[BIRDS[st.id].name], yr = $('#yr'), pick = $('#pick');

  // ---------- the words ----------
  function words() {
    if (!D) return; const b = B(), v = b.mean[st.pos], p = D.periods[st.pos], first = D.periods[0];
    $('#yy').textContent = p; $('#nn').textContent = per(v, b); $('#gone').textContent = st.pos ? versus(v / b.mean[0], first) : 'on an average survey walk';
    yr.setAttribute('aria-valuetext', `${p}: ${per(v, b)}, ${$('#gone').textContent}`); yr.style.setProperty('--f', st.pos / NOW);
    $('#scene').setAttribute('aria-label', `Britain cut from paper. Hills are higher where more ${many(BIRDS[st.id].name)} are seen. ${p}: ${per(v, b)} on average. The highest hill is near ${on ? near(W.peak())[0] : ''}.`); tags();
  }
  const near = ([e, n]) => D.towns.reduce((a, t) => { const d = Math.hypot(t[1] * 10 + 5 - e, t[2] * 10 + 5 - n); return d < a[1] ? [t[0], d] : a }, ['', 1e9]);
  // the two small paper labels: on the highest hill, and on a place the reader has tapped
  function tags() {
    if (!on) return; const w = $('#scene').clientWidth, put = (el, s, edge, least = 0) => { el.hidden = !s; if (!s) return; const half = el.offsetWidth / 2 + 6; el.style.transform = `translate(${Math.max(half, Math.min(w - half, s[0]))}px,${Math.max(least + el.offsetHeight, s[1])}px) translate(-50%,${edge})` };
    const top = $('#top'), room = c.clientWidth > c.clientHeight * 1.2 ? 8 : $('#head').offsetHeight; top.textContent = per(W.height(W.peak()), B()); put(top, W.birdTop(), 'calc(-100% + 2px)', room);
    const f = $('#flag'); if (st.flag) { const [e, n] = st.flag, h = W.height(st.flag, st.pos), a = W.height(st.flag, 0), sure = W.sure(st.flag); f.innerHTML = `<b></b><span></span>${st.pos === NOW ? '<i></i>' : ''}`; f.children[0].textContent = 'near ' + near(st.flag)[0]; f.children[1].textContent = per(h, B()); if (f.children[2]) f.children[2].textContent = sure === 1 ? `was ${per(a, B())}: too close to call` : `was ${per(a, B())}`; f.hidden = false; const s = W.spot([e, n]), low = s[1] - f.offsetHeight < room; f.classList.toggle('low', low); put(f, s, low ? '12px' : 'calc(-100% - 12px)'); top.hidden = true } else f.hidden = true;
  }

  // ---------- the controls ----------
  function go(p) { st.pos = Math.max(0, Math.min(NOW, Math.round(p))); yr.value = st.pos; on && W.show(st.pos, less.matches); words() }
  function playing(on) { clearTimeout(st.play); st.play = 0; const b = $('#play'); b.innerHTML = on ? 'stop' : 'play<span>&nbsp;the years</span>'; b.setAttribute('aria-pressed', on); if (!on) return; if (st.pos === NOW) go(0); const next = () => { st.play = setTimeout(() => { go(st.pos + 1); st.pos === NOW ? playing(false) : next() }, less.matches ? 1800 : 1500) }; next() }
  yr.oninput = () => { if (st.play) playing(false); if (Math.round(yr.value) !== st.pos) { const p = Math.round(yr.value); st.pos = p; on && W.show(p, less.matches); words() } }; yr.onchange = () => { yr.value = st.pos };
  yr.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); if (st.play) playing(false); go(st.pos + d) } };
  $('#play').onclick = () => playing(!st.play);
  $('#comp').onclick = () => { st.comp = 1 - st.comp; $('#comp').setAttribute('aria-pressed', !!st.comp); $('#legend').hidden = !st.comp; $('#key').hidden = !!st.comp; if (st.comp && st.pos === 0) { if (st.play) playing(false); go(NOW) } W?.compare(st.comp, less.matches) };
  const call = new Audio(); call.preload = 'none'; const callOff = () => { $('#call').setAttribute('aria-pressed', false); $('#call').innerHTML = '♪<em>&nbsp;hear</em><span>&nbsp;one</span>' };
  $('#call').onclick = () => { if (call.paused) { call.currentTime = 0; call.play().then(() => { $('#call').setAttribute('aria-pressed', true); $('#call').innerHTML = '♪<em>&nbsp;stop</em>' }).catch(callOff) } else { call.pause(); callOff() } }; call.onended = callOff;
  const dlg = $('#how'); $('#info').onclick = () => { $('#howto').innerHTML = howTo(); dlg.showModal(); dlg.scrollTop = 0 }; dlg.onclick = e => { if (e.target === dlg || e.target.closest('.x')) dlg.close() };
  pick.innerHTML = [['Shifting north', 'moved'], ['Rising', 'up'], ['Falling', 'down'], ['Holding steady', 'steady']].map(([g, k]) => `<optgroup label="${g}">${IDS.filter(i => BIRDS[i].way === k).map(i => `<option value="${i}">${BIRDS[i].name}</option>`).join('')}</optgroup>`).join('');
  pick.onchange = () => choose(pick.value); const turn = d => choose(IDS[(IDS.indexOf(st.id) + d + IDS.length) % IDS.length]); $('#prev').onclick = () => turn(-1); $('#next').onclick = () => turn(1);
  if (alone) addEventListener('hashchange', () => { const h = location.hash.slice(1); if (BIRDS[h] && h !== st.id) choose(h) });
  function choose(id, first) {
    st.id = id; const s = BIRDS[id]; pick.value = id; if (st.play) playing(false); call.pause(); callOff(); call.src = `audio/${id}.mp3`; if (alone) document.title = `${s.name}: Britain as a paper landscape`;
    $('#way').textContent = { moved: 'shifting north', up: 'rising', down: 'falling', steady: 'steady' }[s.way]; $('#way').className = s.way; $('#key').textContent = `higher hill = more ${many(s.name)}`;
    pick.classList.toggle('long', s.name.length > 11); st.pos = 0; yr.value = 0; if (on) W.bird(id, B(), less.matches || first); words(); if (!first && alone) try { history.replaceState(null, '', '#' + id) } catch (e) { }
  }
  function howTo() {
    const s = BIRDS[st.id], b = B(), n = many(s.name), top = Math.max(...D.periods.map((p, i) => on ? W.top(i) : 0)), [lo, hi] = b.range.map(r => r < 1 ? `${Math.round((1 - r) * 100)}% fewer` : `${Math.round((r - 1) * 100)}% more`);
    return `<p><b>What the hills are.</b> Each spring since 1994, volunteers have walked the same kind of route, two kilometres through a square of countryside or town picked at random, and counted every bird. A hill is as high as the number of ${n} counted on a walk near there. The highest in any period is ${per(top, b)}. Each bird has its own scale, so don’t compare one bird’s hills with another’s.</p>
    <p><b>The bird</b> stands on the highest hill of the period, among places well back from the sea, and the label beside it gives the figure. Tap anywhere to read a place.</p>
    <p><b>Compare with 1994–98:</b> cream paper is height that has gone. Gold is height that is new.</p>
    <p><b>How sure is it?</b> For ${n}, the average for Britain changed by between ${lo} and ${hi} from 1994–98 to 2019–24. A walk finds only some of the birds, so these are not totals. Each spot borrows from walks up to about 50 km away, and further in the Highlands and islands where few people walk, so small local ups and downs are smoothed away. “Too close to call” means the local change could be chance.</p>
    <p><b>Why it starts in 1994.</b> That is when these counts began. The older bird atlases say where a bird bred, but not how many there were. Northern Ireland is left out because too few squares were walked in the early years.</p>
    <p>The torn paper, the colours and the light are made up. Green is low and red-brown is high.</p>
    <p>Counts: BTO/JNCC/RSPB Breeding Bird Survey, 1994–2024 (CC BY-NC), a partnership jointly funded by the BTO, RSPB and JNCC, with fieldwork by volunteers. Coastline: Natural Earth. Drawing: ${s.by}. Call: ${s.call}.</p>`;
  }

  // ---------- a tap reads a place, a drag looks around ----------
  let c = $('#scene'), drag = null;
  function hands() {
    c.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, far: 0, a: W?.look() }; c.setPointerCapture(e.pointerId) };
    c.onpointermove = e => { if (!drag || !W) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far > 6) W.look(drag.a[0] - dx / c.clientWidth * 1.3, drag.a[1] + (e.pointerType === 'mouse' ? dy / c.clientHeight * .7 : 0)) };
    c.onpointerup = e => { if (drag && drag.far <= 6 && W) { const r = c.getBoundingClientRect(); st.flag = W.pick(e.clientX - r.left, e.clientY - r.top); tags() } drag = null }; c.onpointercancel = () => { drag = null };
  }

  // ---------- begin ----------
  // Resizing wipes the canvas, so the world draws again at once after any resize.
  function resize() { if (!on || !c.clientWidth) return; const h = box.clientHeight, k = [c.clientWidth, h, $('#panel').offsetHeight, $('#head').offsetHeight].join(); if (k === was) return; was = k; W.resize(c.clientWidth, h, $('#head').offsetHeight, $('#panel').offsetHeight); tags() }
  const asked = alone && location.hash.slice(1); choose(BIRDS[asked] ? asked : IDS[0], true);
  let seen = false; new IntersectionObserver(e => { seen = e[0].isIntersecting; W?.awake(seen); if (!seen) { if (st.play) playing(false); call.pause(); callOff() } }).observe(box); document.addEventListener('visibilitychange', () => { if (document.hidden) { call.pause(); callOff() } });
  (async () => {
    try { D = await (await get('land.json')).json() } catch (e) { box.classList.add('lost'); return } words();
    const flat = async () => { const { flatLand } = await import('./land-flat.js'); W = flatLand(c, D, tags); c = $('#scene'); box.classList.add('no3d') };
    try { if (new URLSearchParams(location.search).has('flat')) throw 0; const { landWorld } = await import('./land-world.js'); W = await landWorld(c, D, tags) } catch (e) { if (e) console.warn(e); await flat() }
    hands(); await W.ready; W.awake(seen); was = ''; W.bird(st.id, B(), true); on = true; resize(); W.show(st.pos, true); words(); box.classList.add('ready'); new ResizeObserver(resize).observe(box); document.fonts?.ready.then(() => { was = ''; resize() });
    if (new URLSearchParams(location.search).has('test')) self.paperLand = { W, D, st, go, choose, tags };
  })();
}
const CSS = `:host{display:block;color-scheme:light;color:var(--ink);font:18px/1.4 'EB Garamond',Georgia,serif;text-align:left;--paper:#f6eedc;--ink:#2a2119;--deep:#1d3a42;--sun:#f3b672;--hand:'Caveat','Segoe Print','Bradley Hand',cursive;--disp:'IM Fell English',Georgia,serif}
*{box-sizing:border-box}[hidden]{display:none!important}
#stage{background:#a9c5c2;position:relative;height:100vh;height:100svh;min-height:300px;overflow:hidden}
#scene{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;opacity:0;transition:opacity .9s}#scene:active{cursor:grabbing}.ready>#scene{opacity:1}
#head{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 22px) 20px 0 max(28px,env(safe-area-inset-left,0px));pointer-events:none}
h2{font:500 clamp(20px,1.7vw,25px)/1.1 var(--hand);margin:0 0 2px}
.choose{display:flex;align-items:center;gap:8px;pointer-events:auto;max-width:100%}
.sel{position:relative;min-width:0;display:inline-block}.sel::after{content:'';position:absolute;right:8px;top:46%;width:.24em;height:.24em;font-size:clamp(34px,3.9vw,54px);border-right:2.5px solid;border-bottom:2.5px solid;transform:translateY(-60%) rotate(45deg);pointer-events:none}
#pick{appearance:none;-webkit-appearance:none;field-sizing:content;font:400 clamp(34px,3.9vw,54px)/1.12 var(--disp);color:var(--ink);background:none;border:0;border-bottom:2px solid #2a211966;border-radius:0;padding:0 42px 2px 0;margin:0;max-width:100%;text-overflow:ellipsis;cursor:pointer}
#pick option,#pick optgroup{font-size:17px;font-family:Georgia,serif;background:var(--paper);color:var(--ink)}#pick:focus-visible{outline:2px dashed var(--ink);outline-offset:4px}
.turn{border-color:var(--ink);color:var(--ink);background:#f6eedc66;width:44px;padding:0;font-size:26px;flex:none}.turn:focus-visible{outline-color:var(--ink)}#prev{margin-left:auto}
#way{font:500 21px/1 var(--hand);padding:3px 11px 4px;border-radius:14px 11px 15px 10px;color:#fff8ea;flex:none;background:#55503f}#way.up{background:#1f6153}#way.down{background:#97381f}#way.moved{background:#7a4a14}
#head p{display:flex;gap:8px;align-items:center;font:500 clamp(21px,1.8vw,26px)/1.1 var(--hand);margin:8px 0 0}
#legend i{display:inline-block;width:15px;height:15px;border-radius:4px 3px 5px 3px;margin:0 5px -2px 0;border:1px solid #2a211955}#legend i+span{margin-right:12px}
.tag{position:absolute;left:0;top:0;pointer-events:none;font:500 19px/1.1 var(--hand);color:var(--ink);background:var(--paper);padding:3px 9px 4px;border-radius:9px 12px 8px 13px;box-shadow:0 2px 5px #0004;white-space:nowrap;text-align:center;opacity:0;transition:opacity .4s}.ready>.tag{opacity:1}
#flag{z-index:2;padding:5px 11px 6px}#flag *{display:block;font-style:normal;font-weight:500}#flag b{font-size:21px}#flag i{color:#7a2f19}#flag::after{content:'';position:absolute;left:50%;bottom:-11px;width:2px;height:12px;background:var(--ink)}#flag.low::after{bottom:auto;top:-11px}
#panel{isolation:isolate;position:absolute;left:0;right:0;bottom:0;padding:0 max(28px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 16px) max(28px,env(safe-area-inset-left,0px));color:var(--paper);display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 34px;align-items:center}
#panel::before{content:'';position:absolute;inset:-34px 0 0;z-index:-1;pointer-events:none;background:linear-gradient(transparent,var(--deep) 38px)}
.now{display:grid;grid-template-columns:auto auto;gap:0 16px;align-items:center}
#yy{font:400 38px/1 var(--disp);min-width:5.1em;grid-row:1/3;white-space:nowrap;letter-spacing:-.01em}#nn{font:400 23px/1.1 var(--disp);align-self:end;white-space:nowrap;min-width:11em}#gone{font:500 21px/1.1 var(--hand);color:var(--sun);align-self:start;white-space:nowrap}
.time{position:relative;padding-bottom:20px}#yr{appearance:none;-webkit-appearance:none;width:100%;height:44px;margin:0;background:none;display:block;cursor:pointer}
#yr::-webkit-slider-runnable-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc66 0)}#yr::-moz-range-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc66 0)}
#yr::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-12.5px;border-radius:52% 48% 50% 50%/48% 52% 48% 52%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}#yr::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}
#yr:focus-visible{outline:2px dashed var(--paper);outline-offset:-4px;border-radius:12px}
.marks{position:absolute;left:14px;right:14px;top:22px;pointer-events:none;font:500 18px/1 var(--hand)}.marks i{position:absolute;left:calc(var(--p)*20%);top:-4.5px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:var(--paper)}.marks b{position:absolute;left:calc(var(--p)*20%);top:19px;transform:translateX(-50%);font-weight:500}
.btns{display:flex;gap:10px;align-items:center}
button{all:unset;box-sizing:border-box;cursor:pointer;font:500 21px/1 var(--hand);color:var(--paper);border:1.5px solid var(--paper);border-radius:18px 14px 20px 12px/14px 20px 12px 18px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
button[aria-pressed=true]{background:var(--paper);color:var(--deep)}em{font-style:normal}button:focus-visible{outline:2px dashed var(--paper);outline-offset:3px}
#play{min-width:7.2em}#info{font:italic 400 21px/1 var(--disp);width:44px;padding:0;border-radius:52% 48% 50% 50%/48% 52% 48% 52%}
dialog{border:0;padding:26px 26px 22px;max-width:min(560px,calc(100vw - 28px));max-height:84svh;overflow:auto;background:var(--paper);color:var(--ink);box-shadow:0 18px 60px #0008;border-radius:3px 5px 4px 6px}dialog::backdrop{background:#211a1e99}
dialog h3{outline:0;font:400 28px/1.05 var(--disp);margin:0 0 10px}dialog p{margin:0 0 10px}dialog button{color:var(--ink);border-color:var(--ink)}dialog button:focus-visible{outline-color:var(--ink)}
.none{display:none}.lost>.none{display:block;position:absolute;inset:45% 28px auto;font:500 24px/1.2 var(--hand)}
@media (max-width:1500px){.btns button span{display:none}#play{min-width:3.8em}}
@media (max-width:1080px){#panel{grid-template-columns:auto minmax(0,1fr)}.btns{grid-column:1/3;justify-self:end}}
@media (max-width:760px){
  #head{padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 0}#panel{grid-template-columns:minmax(0,1fr);gap:0;padding-inline:16px;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 12px)}
  .now,.btns{grid-column:1;grid-row:auto}.now{justify-content:start;gap:0 12px}.btns{justify-self:stretch;gap:7px;margin-top:4px}.btns button{flex:1 1 auto;padding:0 8px;font-size:19px;min-width:0}#play{min-width:3.6em}#info{flex:0 0 44px;padding:0}
  .btns button span{display:none}#pick.long{font-size:28px;padding-right:34px}#head p{font-size:19.5px;margin-top:6px}#way{font-size:19px;padding:3px 9px 4px}#yy{font-size:29px;min-width:5em}#nn{font-size:20px;min-width:0}#gone{font-size:20px}.tag{font-size:17px}
}
@media (max-width:350px){#yy{font-size:24px}#pick{font-size:29px;padding-right:32px}#pick.long{font-size:21px}#nn{font-size:17px}#gone{font-size:17px}.now{gap:0 9px}.btns{gap:5px}.btns button{font-size:18px;padding:0 4px}.btns em{display:none}#call{min-width:36px}#head p{font-size:18px}}
@media (prefers-reduced-motion:reduce){#scene,.tag{transition:none}}`;
const HTML = `<div id="stage">
  <canvas id="scene" role="img"></canvas>
  <div class="tag" id="top" hidden></div><div class="tag" id="flag" role="status" hidden></div>
  <div id="head"><h2>Britain, with hills made of birds</h2>
    <div class="choose"><span class="sel"><select id="pick" aria-label="Choose a bird"></select></span><button class="turn" id="prev" aria-label="Previous bird">‹</button><button class="turn" id="next" aria-label="Next bird">›</button></div>
    <p><span id="way"></span><span id="key"></span><span id="legend" hidden><i style="background:#f8f1e0"></i><span>gone since 1994–98</span><i style="background:#eda52f"></i><span>new</span></span></p></div>
  <p class="none">The landscape did not load. Please try again.</p>
  <div id="panel">
    <div class="now"><div id="yy"></div><div id="nn"></div><div id="gone"></div></div>
    <div class="time"><div class="marks" aria-hidden="true">${[1994, 1999, 2004, 2009, 2014, 2019].map((y, i) => `<i style="--p:${i}"></i><b style="--p:${i}">${y}</b>`).join('')}</div><input id="yr" type="range" min="0" max="5" step="any" value="0" aria-label="Period"></div>
    <div class="btns"><button id="play" aria-pressed="false">play<span>&nbsp;the years</span></button><button id="comp" aria-pressed="false">compare<span>&nbsp;with 1994–98</span></button><button id="call" aria-label="Hear one" aria-pressed="false">♪<em>&nbsp;hear</em><span>&nbsp;one</span></button><button id="info" aria-label="How to read this">i</button></div>
  </div>
</div>
<dialog id="how" aria-labelledby="howt"><h3 id="howt" tabindex="-1" autofocus>How to read the hills</h3><div id="howto"></div><button class="x">close</button></dialog>`;
