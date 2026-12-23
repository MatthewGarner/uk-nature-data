// The ending: a paper garden with four things to tap. Each opens a sheet of ways to help. Words and links are in data.js.
import { backdrop, flat, hill, mix, sheet, wobble } from '../paper2d.js';
import { ORG, SP, TIPS, FIND, GROUPS, GIVE, dated } from './data.js';
const HERE = new URL('./', import.meta.url), CUT = new URL('../3d/cut/', import.meta.url);
const pic = k => SP[k].own ? `${HERE}${k}.webp` : `${CUT}${SP[k].img || k}.webp`;
const out = 'target="_blank" rel="noopener"', IDS = [...Object.keys(SP).filter(k => !SP[k].up), ...Object.keys(SP).filter(k => SP[k].up && !SP[k].back), ...Object.keys(SP).filter(k => SP[k].back)];
const kind = s => s.back ? ['back', 'came back'] : s.up ? ['up', 'rising'] : ['down', 'falling'];
// one drawing off the wood's spring sheet (already loaded by the opening scene): x, y, width and height there, then where it stands here
const plant = (x, y, w, h, X, Y, H, turn = 0) => `<g transform="translate(${X} ${Y}) rotate(${turn})"><svg x="${-H * w / h / 2}" y="${-H}" width="${H * w / h}" height="${H}" viewBox="${x} ${y} ${w} ${h}"><image href="${CUT}wood-spring.webp" width="1832" height="592"/></svg></g>`;
const ART = {
  one: () => `<path d="M20 214Q30 120 22 -14H52Q48 110 60 214Z" fill="#5b4334" stroke="#f8edcf" stroke-width="3"/><path d="M36 60Q34 120 40 190M44 20Q42 60 45 90" stroke="#4a3529" stroke-width="3" fill="none"/>
<path d="M50 116L74 108" stroke="#5b4334" stroke-width="9"/><path d="M68 106h84v86H68z" fill="#b9774f" stroke="#f8edcf" stroke-width="3"/><path d="M68 134h84M68 163h84" stroke="#a2643f" stroke-width="2"/><path d="M56 110L110 78L164 110Z" fill="#6d3f33" stroke="#f8edcf" stroke-width="3"/><circle cx="110" cy="136" r="14" fill="#2a2119"/>
<image href="${CUT}starling.webp" x="42" y="-16" width="112" height="106"/>`,
  home: () => `${plant(355, 0, 390, 515, 58, 172, 116, -4)}${plant(0, 0, 350, 592, 28, 184, 138, -5)}${plant(1285, 0, 240, 425, 168, 180, 104, 5)}${plant(750, 0, 145, 515, 132, 166, 118, 3)}
<path d="M18 180Q24 158 70 160T146 158Q192 162 186 184T116 208Q22 212 18 180Z" fill="#7fb3b8" stroke="#f8edcf" stroke-width="4"/><path d="M54 178q18-7 36 0M100 192q18-7 34 0" stroke="#e3f1ec" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M150 174a15 7 0 1 0 14-5l-13 5z" fill="#4f8a5f"/>
<g class="fly">${plant(1525, 0, 305, 200, 104, 44, 34, 14)}</g>`,
  join: () => `<path d="M36 72h12v142H36zM152 72h12v142h-12z" fill="#5b4334" stroke="#f8edcf" stroke-width="2"/><path d="M22 64L100 34L178 64V77H22Z" fill="#6d3f33" stroke="#f8edcf" stroke-width="3"/><path d="M32 77h136v92H32z" fill="#c99d6a" stroke="#f8edcf" stroke-width="3"/>
<g stroke="#0002"><path d="M44 88l40-3 2 36-40 2z" fill="#f6eedc"/><path d="M97 86l29 3-3 31-29-2z" fill="#f0c25f"/><path d="M135 88l25-2 2 40-25 1z" fill="#a9c9b4"/><path d="M47 131l31 2-2 27-31-2z" fill="#e79c7c"/><path d="M90 130l62 2-1 27-62-2z" fill="#f6eedc"/></g>
<path d="M51 97h26M51 105h24M51 113h18M98 140h44M98 148h30M103 97h16M103 105h14" stroke="#6c5d4c" stroke-width="2.5"/><path d="M143 114q0-14 10-16q0 14-10 16M143 116v-14" fill="#4f8a5f" stroke="#33594a"/><path d="M55 150q6-10 13 0M57 143l0 0M66 143l0 0" stroke="#7a3a22" stroke-width="3" stroke-linecap="round" fill="none"/>
<g fill="#97381f"><circle cx="65" cy="88" r="3.2"/><circle cx="112" cy="90" r="3.2"/><circle cx="148" cy="90" r="3.2"/><circle cx="121" cy="134" r="3.2"/><circle cx="62" cy="134" r="3.2"/></g>`,
  give: () => `<path d="M58 88Q44 96 44 116V190Q44 208 62 208H138Q156 208 156 190V116Q156 96 142 88Z" fill="#dcebe3" fill-opacity=".9" stroke="#f8edcf" stroke-width="4"/><g stroke="#a8761c" stroke-width="2" fill="#e6b23f"><ellipse cx="74" cy="196" rx="20" ry="8"/><ellipse cx="116" cy="198" rx="20" ry="8"/><ellipse cx="136" cy="189" rx="16" ry="7"/><ellipse cx="93" cy="185" rx="20" ry="8"/><ellipse cx="125" cy="177" rx="19" ry="8"/><ellipse cx="72" cy="175" rx="19" ry="8"/><ellipse cx="99" cy="166" rx="19" ry="8"/></g>
<path d="M54 118v64" stroke="#fff9" stroke-width="5" stroke-linecap="round"/><path d="M54 73h92v17H54z" fill="#b9774f" stroke="#f8edcf" stroke-width="3"/><path d="M82 79h36v5H82z" fill="#2a2119"/><g class="coin"><circle cx="100" cy="51" r="16" fill="#e6b23f" stroke="#a8761c" stroke-width="2.5"/><path d="M94 52q5-8 12-2q-5 8-12 2" fill="#a8761c"/></g><path d="M62 113h76v32H62z" fill="#f6eedc" stroke="#0001"/><path d="M100 139c-15-9-13-19-5-19 3 0 5 3 5 4 0-1 2-4 5-4 8 0 10 10-5 19z" fill="#c9503a"/>`,
};
const WAYS = { one: ['Help one creature', `${IDS.length} to choose from`], home: ['Make room at home', 'garden, balcony or wall'], join: ['Join in nearby', 'find a local group'], give: ['Give a little', 'to people already at it'] };
// the paper garden itself, lit by the hour: sheets of sky, the sun or the moon, far trees and three hills
const round = (x, X, Y, r, seed, more = 0) => { const a = wobble(seed); for (let i = 0; i <= 90; i++) { const t = i / 90 * Math.PI * 2, d = r + more + a(i % 90 * .9) * r * .022; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(t) * d, Y + Math.sin(t) * d) } };
function garden(x, W, H, L) {
  const phone = W <= 760, up = phone ? 9 : 18, band = (y, seed, colour, deep) => sheet(x, hill(W, H, y, up, seed), hill(W, H, y, up, seed, 3.5), colour, deep, L); flat(x, W, H, L.sky[0]); band(H * .22, 3, L.sky[1], 9); band(H * .37, 11, L.sky[2], 9);
  const r = Math.min(75, Math.max(40, W * .055)), disc = m => { const p = new Path2D(); round(p, W * .88 - r, H * .17 + r, r, 5, m); return p }; sheet(x, disc(0), disc(3), L.sun, 7, L);
  const k = phone ? .62 : 1, base = H * .52, tone = mix(L.hill[0], L.sky[2], .3), n = Math.round(W / (150 * k)); for (let i = 0; i < n; i++) { const X = (i + .5 + .3 * Math.sin(i * 7.3)) * W / n, h = (70 + i % 3 * 13) * k, q = (21 + i % 3 * 5) * k, t = m => { const p = new Path2D(); p.rect(X - 3 * k - m, base - h, 6 * k + 2 * m, h + 20); round(p, X, base - h, q, i, m); round(p, X + 17 * k, base - h + 14 * k, q * .75, i + 30, m); return p }; sheet(x, t(0), t(1.8), tone, 3, L, 'nonzero') }
  band(H * .5, 7, L.hill[0], 9); band(H * .675, 15, L.hill[1], 10); band(H * .865, 22, L.hill[2], 10);
}
const chev = d => `<svg viewBox="0 0 12 12" width="15" height="15" aria-hidden="true"><path d="M${6 - 2.5 * d} 1.5L${6 + 2.5 * d} 6L${6 - 2.5 * d} 10.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const art = k => `<svg viewBox="0 0 200 212" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${ART[k]()}</svg>`;

export function mountHelp(host) {
  const root = host.attachShadow({ mode: 'open' }), $ = q => root.querySelector(q);
  root.innerHTML = `<style>${CSS}</style><div id="end">

<div id="hello" class="slip"><h2>Want to help?</h2><p>Pick whatever suits you. All of it is useful.</p></div>
<div id="four">${Object.keys(WAYS).map(k => `<button data-k="${k}" aria-haspopup="dialog"><span class="art">${art(k)}</span><span class="lab slip"><b>${WAYS[k][0]}</b><span>${WAYS[k][1]}</span></span></button>`).join('')}</div></div>
<dialog aria-labelledby="dt"><div id="hd"><span id="mini"></span><h2 id="dt" tabindex="-1" autofocus></h2><button class="x" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5.5Q12 11 19 19M19 5Q12 12 5 18.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div id="di"></div><nav id="else" aria-label="Other ways to help"></nav></dialog>`;
  backdrop($('#end'), garden);
  const d = $('dialog'), now = new URLSearchParams(location.search).get('now') || undefined; let at = 'swift', way = null, held = '';
  const go = (t, u, who) => `<a class="go" href="${u}" ${out} aria-label="${t}: ${who} (opens a new tab)">${t}<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 10L10 2M4 2h6v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`;
  const li = (t, p, b, u) => `<li><div><h4>${t}</h4><p>${p}</p></div>${go(b, u, t)}</li>`, ul = a => `<ul>${a.join('')}</ul>`, orgs = ks => ul(ks.map(k => li(ORG[k][0], ORG[k][2], k === 'lichen' ? 'join' : k === 'crane' ? 'visit' : 'give', ORG[k][1])));
  const link = ([t, u]) => `<a href="${u}" ${out}>${t}</a>`;
  function one() {
    const s = SP[at], o = ORG[s.org], [cls, word] = kind(s), group = (l, f) => `<optgroup label="${l}">${IDS.filter(k => f(SP[k])).map(k => `<option value="${k}"${k === at ? ' selected' : ''}>${SP[k].n}</option>`).join('')}</optgroup>`;
    $('#di').innerHTML = `<div class="one"><div class="who ${cls}"><div class="frame"><img src="${pic(at)}" alt="Old drawing: ${s.n}"></div><div class="choose"><button class="turn" data-d="-1" aria-label="Previous creature">${chev(-1)}</button><span class="sel"><select aria-label="Choose a creature">${group('Falling', x => !x.up)}${group('Rising', x => x.up && !x.back)}${group('Came back', x => x.back)}</select></span><button class="turn" data-d="1" aria-label="Next creature">${chev(1)}</button></div><span class="way">${word}</span></div>
<div class="say" aria-live="polite"><h3>What’s behind it</h3><p>${s.why}</p><h3>What you can do</h3><p>${s.do}</p>${s.sure ? `<h3>Does it work?</h3><p>${s.sure}</p>` : ''}<h3>Who to support</h3>${ul([li(o[0], o[2], 'visit', o[1])])}<h3>Read more</h3><p class="more">${s.more.map(link).join('')}</p></div></div>`;
    const im = $('.frame img'); im.onerror = () => { im.style.visibility = 'hidden' };
    $('select').onchange = e => pick(e.target.value, 'select'); root.querySelectorAll('.turn').forEach(b => b.onclick = () => pick(IDS[(IDS.indexOf(at) + +b.dataset.d + IDS.length) % IDS.length], `.turn[data-d="${b.dataset.d}"]`));
  }
  function pick(k, focus) { at = k; one(); d.scrollTop = 0; $(focus).focus({ preventScroll: true }) }
  const PAGE = {
    one,
    home: () => `<p class="lead">You don’t need much space. Any one of these is a good start.</p>${ul(TIPS.map(t => li(...t)))}<h3>No garden?</h3><p>Write down what you see. Much of this site is made from sightings that people sent in.</p>${ul([li('iRecord', 'Takes any wild plant or animal, anywhere in the UK.', 'record', 'https://irecord.org.uk/'), li('Big Garden Birdwatch', `Count birds for an hour with the RSPB. ${dated('birdwatch', now)}`, 'join in', 'https://www.rspb.org.uk/whats-happening/big-garden-birdwatch')])}`,
    join: () => `<p class="lead">Start with your postcode. These two finders cover most kinds of help.</p>${ul(FIND.map(([t, p, u]) => li(t, p, 'find yours', u)))}<h3>Groups for one kind of wildlife</h3>${ul(GROUPS.map(([t, p, u]) => li(t, p, 'find one', u)))}<h3>Start something</h3><p>A street, school or parish can do a lot together: count the Swift nests, ask for a verge to be left long, or open every fence for hedgehogs. Your Wildlife Trust is a good first call.</p>`,
    give: () => `<p class="lead">These groups look after the wildlife on this site. Each button goes to the group’s own page.</p><h3>For wildlife everywhere</h3>${orgs(GIVE.all)}<h3>For one kind of wildlife</h3>${orgs(GIVE.one)}<p class="fine">We chose these because they work with species on this site. Nobody paid to be here.</p>`,
  };
  function open(k = 'one', id) {
    way = PAGE[k] ? k : 'one'; if (SP[id]) at = id; d.dataset.k = way; $('#dt').textContent = WAYS[way][0]; $('#mini').innerHTML = art(way);
    const html = PAGE[way](); if (html) $('#di').innerHTML = `<div class="list">${html}</div>`;
    $('#else').innerHTML = `<span>or</span>${Object.keys(WAYS).filter(w => w !== way).map(w => `<button data-k="${w}">${WAYS[w][0].toLowerCase()}</button>`).join('')}`;
    if (!d.open) { held = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; d.showModal() } else $('#dt').focus({ preventScroll: true }); d.scrollTop = 0;
  }
  root.addEventListener('click', e => { const b = e.target.closest('[data-k]:not(dialog)'); if (b) open(b.dataset.k); else if (e.target.closest('.x')) d.close() });
  // close on a press outside, but not when a press began inside and slid off
  let from; d.addEventListener('pointerdown', e => { from = e.target }); d.addEventListener('click', e => { if (e.target === d && from === d) d.close() });
  d.addEventListener('close', () => { document.documentElement.style.overflow = held });
  return { open, isOpen: () => d.open };
}
const CSS = `:host{display:block;color-scheme:light;color:var(--ink);font:18px/1.42 'EB Garamond',Georgia,serif;text-align:left;--paper:#f6eedc;--ink:#2a2119;--soft:#5f5141;--edge:#f8edcf;--rule:#cbbfa6;--hand:'Caveat','Segoe Print','Bradley Hand',cursive;--disp:'IM Fell English',Georgia,serif}
*{box-sizing:border-box;min-width:0}h2,h3,h4{font-family:var(--disp);font-weight:400;margin:0;line-height:1.05;text-wrap:balance}p{margin:0;text-wrap:pretty}button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
#end{position:relative;min-height:100vh;min-height:100svh;overflow:hidden;isolation:isolate;display:grid;grid-template-rows:auto 1fr;padding:calc(env(safe-area-inset-top,0px) + 16px) max(26px,calc(env(safe-area-inset-right,0px) + 22px)) calc(env(safe-area-inset-bottom,0px) + 14px) max(16px,env(safe-area-inset-left,0px))}
.slip{background:var(--paper);border-radius:5px 3px 6px 4px/4px 6px 3px 5px;box-shadow:0 3px 9px #0005}
#hello{padding:12px 20px 13px 18px;justify-self:start;max-width:100%}#hello h2{font-size:clamp(34px,4.2vw,58px)}#hello p{margin-top:5px;font:500 clamp(20px,1.7vw,25px)/1.1 var(--hand)}
#four{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;align-content:end;max-width:1240px;width:100%;margin:12px auto 0}
#four button{display:grid;grid-template-rows:auto 1fr;align-items:stretch}.art{display:block;height:clamp(116px,24svh,240px);transition:transform .3s cubic-bezier(.3,1.5,.5,1)}.art>svg,#mini>svg{width:100%;height:100%;display:block;overflow:visible}.art>svg{filter:drop-shadow(0 4px 4px #0004)}
.lab{position:relative;margin-top:-7px;padding:8px 8px 9px;text-align:center;display:grid;align-content:center;min-height:66px;transition:box-shadow .2s}.lab b{font:400 21px/1.05 var(--disp);text-wrap:balance}.lab span{font:500 18px/1.05 var(--hand);color:var(--soft);margin-top:2px}
#four button:focus-visible{outline:0}#four button:focus-visible .lab{outline:3px dashed var(--ink);outline-offset:3px;box-shadow:0 0 0 7px var(--paper)}#four button:active .lab{box-shadow:0 1px 3px #0006}#four button:active .art{transform:translateY(2px)}
@media(hover:hover){#four button:hover .art{transform:translateY(-7px)}#four button:hover .lab{box-shadow:0 7px 16px #0006}.go:hover,.turn:hover,#else button:hover{background:var(--ink)!important;color:var(--paper)!important}.x:hover{background:#0001}}
.fly{animation:fly 7s ease-in-out infinite;transform-origin:104px 30px}@keyframes fly{0%,100%{transform:translate(0,0) rotate(0)}30%{transform:translate(26px,-12px) rotate(9deg)}62%{transform:translate(-22px,-4px) rotate(-12deg)}}
.coin{transition:transform .35s ease-in}@media(hover:hover){#four button:hover .coin{transform:translateY(7px)}}
dialog{border:0;padding:0;background:var(--paper);color:var(--ink);box-shadow:0 18px 60px #0008;border-radius:4px 6px 5px 7px;width:min(860px,calc(100vw - 48px));max-height:min(86vh,780px);max-height:min(86svh,780px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#b9aa8c transparent;scroll-padding:80px 0 70px}
dialog::backdrop{background:#211a1ea6}dialog[open]{animation:up .32s cubic-bezier(.2,.8,.2,1)}dialog[open]::backdrop{animation:dim .3s}@keyframes up{from{transform:translateY(28px);opacity:0}}@keyframes dim{from{opacity:0}}
#hd{--tint:#f2cc93;position:sticky;top:0;z-index:3;display:grid;grid-template-columns:50px minmax(0,1fr) 44px;gap:14px;align-items:center;padding:8px 10px 8px 20px;background:var(--tint);border-bottom:3px solid var(--edge);box-shadow:0 2px 7px #0003}
dialog[data-k=home] #hd{--tint:#a9c9a4}dialog[data-k=join] #hd{--tint:#a9c8c6}dialog[data-k=give] #hd{--tint:#f3d27c}#mini{height:52px;overflow:hidden}#mini .fly{animation:none}#hd h2{font-size:30px;outline:0}
.x{width:44px;height:44px;display:grid;place-items:center;border-radius:50%}
.list{padding:20px 24px 6px}.lead{font-size:20px}h3{font-size:24px;margin:24px 0 3px}.list>.lead+h3{margin-top:18px}
ul{list-style:none;margin:0;padding:0}li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 18px;padding:13px 0;border-bottom:1px solid var(--rule);align-items:center}li:last-child{border-bottom:0}h4{font-size:21px}li p{font-size:17.5px;line-height:1.32;margin-top:3px;color:#463a2d}
.go{font:500 21px/1 var(--hand);color:var(--ink);border:1.5px solid var(--ink);border-radius:18px 14px 20px 12px/14px 20px 12px 18px;min-height:44px;min-width:84px;padding:0 13px;display:inline-flex;gap:7px;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap;transition:background .15s,color .15s}
.fine{font-size:16px;line-height:1.35;color:var(--soft);margin:10px 0 0}
.one{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr)}.who{--t:#efc3a4;background:var(--t);padding:22px 18px;display:grid;align-content:start;justify-items:center;gap:12px}.who.up{--t:#cfdcae}.who.back{--t:#b6d3cb}
.frame{width:100%;height:270px;display:grid;place-items:center}.frame img{max-width:100%;max-height:270px;object-fit:contain;filter:drop-shadow(0 5px 5px #0004);animation:dim .35s}
.choose{display:flex;align-items:center;gap:6px;width:100%}.sel{flex:1;position:relative}.sel::after{content:'';position:absolute;right:7px;top:44%;width:8px;height:8px;border:solid var(--ink);border-width:0 2px 2px 0;transform:translateY(-50%) rotate(45deg);pointer-events:none}
select{appearance:none;-webkit-appearance:none;width:100%;min-height:44px;font:400 23px/1.1 var(--disp);color:var(--ink);background:none;border:0;border-bottom:2px solid #2a211966;border-radius:0;padding:0 22px 0 2px;margin:0;text-overflow:ellipsis;cursor:pointer}select option,optgroup{font:17px Georgia,serif;background:var(--paper);color:var(--ink)}
.turn{width:44px;height:44px;flex:none;display:grid;place-items:center;font:400 27px/1 var(--disp);border:1.5px solid var(--ink);border-radius:52% 48% 50% 50%/48% 52% 48% 52%;background:#f6eedc88}
.way{font:500 20px/1 var(--hand);color:#fff8ea;background:#97381f;padding:4px 12px 5px;border-radius:14px 11px 15px 10px}.up .way,.back .way{background:#1f6153}
.say{padding:18px 26px 8px}.say h3{font-size:22px;margin:18px 0 2px}.say h3:first-child{margin-top:0}.say li{padding:4px 0}.say li p{margin-top:1px}
.more{display:flex;flex-wrap:wrap;gap:0 20px}a:not(.go){color:#1f6153;text-underline-offset:4px;text-decoration-thickness:1px;display:inline-flex;align-items:center;min-height:40px}a:not(.go):hover{text-decoration-thickness:2px}
#else{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:center;padding:8px 14px calc(env(safe-area-inset-bottom,0px) + 8px);background:var(--paper);border-top:1px solid var(--rule);font:500 20px/1 var(--hand);color:var(--soft)}#else button{min-height:44px;padding:0 12px;display:inline-flex;align-items:center;color:var(--ink);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;border-radius:14px}
:focus-visible{outline:2px dashed var(--ink);outline-offset:3px}#dt:focus{outline:0}
@media(min-width:800px){#end{padding:calc(env(safe-area-inset-top,0px) + 30px) 40px 28px}#four{grid-template-columns:repeat(4,minmax(0,1fr));gap:26px}.art{height:min(44svh,360px)}.lab{min-height:80px}.lab b{font-size:27px}.lab span{font-size:21px}#near{height:50%}#far{bottom:45%;height:130px}}
@media(max-width:799px) and (max-height:480px),(min-width:800px) and (max-height:480px){#end{padding-top:12px}#four{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.art{height:42svh}.lab{min-height:56px}.lab b{font-size:19px}.lab span{font-size:17px}#hello h2{font-size:30px}#sun{width:64px;top:8%}.frame{height:112px}.frame img{max-height:112px}.who{padding:12px 16px;gap:6px}#hd{padding-block:2px}#else{padding-block:2px}}
@media(max-width:700px){dialog{margin:auto 0 0;width:100%;max-width:100%;max-height:90vh;max-height:90svh;border-radius:14px 16px 0 0}dialog[data-k=one]{height:90vh;height:90svh}dialog[open]{animation-name:sheet}@keyframes sheet{from{transform:translateY(100%)}}
  #hd{padding-left:16px;grid-template-columns:42px minmax(0,1fr) 44px;gap:12px}#mini{height:44px}#hd h2{font-size:27px}.list{padding:16px 16px 4px}li{gap:6px 12px}.go{min-width:0;font-size:20px;padding:0 11px}
  .one{grid-template-columns:minmax(0,1fr)}.who{grid-template-columns:112px minmax(0,1fr);gap:2px 14px;padding:14px 16px;align-content:center;align-items:center}.frame{height:140px;grid-row:1/3}.frame img{max-height:140px}.choose{align-self:end;flex-wrap:wrap}.sel{flex:1 0 100%;order:-1}.way{align-self:start;justify-self:end;margin-top:-37px}.turn{width:44px}.say{padding:16px 16px 4px}
  #else{font-size:18px;gap:0 2px;padding-inline:6px}#else button{padding:0 7px}}
@media(max-width:350px){#hello h2{font-size:30px}#hello p{font-size:17px}#hello{padding-inline:14px 12px}.lab b{font-size:18px}.lab span{font-size:16px}#else span{display:none}#else{font-size:16px;padding-inline:2px}#else button{padding:0 5px}#hd h2{font-size:25px}#hd{gap:9px}.who{grid-template-columns:88px minmax(0,1fr)}h4{font-size:19px}.way{font-size:17px;padding:4px 9px}.choose{gap:4px}}
@media(prefers-reduced-motion:reduce){*,dialog[open],dialog[open]::backdrop{animation:none!important;transition:none!important}}
@media(forced-colors:active){.lab,.go,.turn,dialog,.way{border:1px solid}}`;
