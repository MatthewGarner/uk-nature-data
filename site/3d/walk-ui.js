// The wood's own page parts. They live in a shadow root (walk.js), so their names and styles can't clash with the page round them.
// Fonts can't be declared in a shadow root: the page that mounts the wood has to load Caveat, EB Garamond and IM Fell English.
export const CSS = `
:host{display:block;color-scheme:light;--paper:#f6eedc;--ink:#2a2119;--deep:#262a1f;--sun:#efb76a;--hand:'Caveat','Segoe Print','Bradley Hand',cursive;--disp:'IM Fell English',Georgia,serif}
*{box-sizing:border-box}
#wood{background:#dfe3e6;color:var(--ink);font:18px/1.4 'EB Garamond',Georgia,serif;text-align:left}
#track{height:1100vh;position:relative}
#stage{position:sticky;top:0;height:100vh;overflow:hidden}
#poster,#dusk{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#poster{object-fit:cover;opacity:0;transition:opacity .3s}.shown #poster{opacity:1}#dusk{mix-blend-mode:multiply;opacity:0}.shown #dusk{opacity:1}.ready :is(#poster,#dusk){visibility:hidden;transition:visibility 0s 1.3s}
#scene{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;opacity:0;transition:opacity 1.2s}#scene:active{cursor:grabbing}.ready #scene{opacity:1}
#head{position:absolute;left:0;top:0;padding:calc(env(safe-area-inset-top,0px) + 18px) 24px 0 max(24px,env(safe-area-inset-left,0px));pointer-events:none;isolation:isolate}
/* what the page round the wood puts at the top left; it folds away once the walk begins */
#title{display:grid;grid-template-rows:1fr;pointer-events:auto;transition:grid-template-rows .6s,opacity .4s,visibility .6s}#title>div{overflow:hidden;min-height:0}.begun #title{grid-template-rows:0fr;opacity:0;visibility:hidden}
#date,#go{background:var(--paper);box-shadow:0 3px 9px #0005;width:max-content}#date{padding:9px 20px 7px 16px;border-radius:3px 6px 5px 4px/5px 3px 7px 4px}
#name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#date{display:flex;flex-direction:column;margin:0;font:400 clamp(36px,3.8vw,52px)/.95 var(--disp)}#a{font:500 clamp(23px,2vw,28px)/1 var(--hand)}
#go{font:500 22px/1.1 var(--hand);margin:-3px 0 0 14px;padding:6px 14px 7px;border-radius:4px 3px 6px 4px;transition:opacity .6s}.begun #go{opacity:0}
#near{pointer-events:auto;margin:-2px 0 0 4px;min-height:44px;color:var(--ink);background:var(--paper);border:0;border-radius:3px 6px 4px 5px;box-shadow:0 3px 9px #0005;padding:0 14px;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;transition:opacity .4s,visibility .4s}#near:focus-visible{outline-color:var(--ink)}.begun #near{opacity:0;visibility:hidden}
#old{position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none}
#tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.tag{position:absolute;left:0;top:0;padding:5px 12px 7px;background:var(--paper);border-radius:3px 5px 4px 6px/5px 3px 6px 4px;box-shadow:0 3px 9px #0005;text-align:center;opacity:0;transition:opacity .35s;max-width:230px;width:max-content}
.tag.on{opacity:1}.tag.off{opacity:0}.tag b{display:block;font:400 20px/1.1 var(--disp)}.tag span{display:block;font:500 18px/1.05 var(--hand)}
.tag::after{content:'';position:absolute;left:calc(50% + var(--n,0px));top:calc(100% - 1px);margin-left:-6px;border:solid transparent;border-width:9px 6px 0;border-top-color:var(--paper)}
#panel{position:absolute;z-index:2;left:0;right:0;bottom:0;bottom:calc(100vh - 100dvh);padding:26px max(24px,env(safe-area-inset-right,0px)) calc(env(safe-area-inset-bottom,0px) + 12px) max(24px,env(safe-area-inset-left,0px));color:var(--paper);display:flex;gap:6px 26px;align-items:center;background:linear-gradient(transparent,#262a1fbf 55%)}
.time{position:relative;flex:1;padding-bottom:16px;min-width:0}
#yr{appearance:none;-webkit-appearance:none;width:100%;height:44px;margin:0;background:none;display:block;cursor:pointer}
#yr::-webkit-slider-runnable-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc80 0)}
#yr::-moz-range-track{height:3px;border-radius:3px;background:linear-gradient(90deg,var(--sun) calc(var(--f,0)*100%),#f6eedc80 0)}
#yr::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:-12.5px;border-radius:52% 48% 50% 50%/48% 52% 48% 52%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}
#yr::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:var(--paper);border:0;box-shadow:0 3px 8px #0009}
#yr:focus-visible{outline:2px dashed var(--paper);outline-offset:-4px;border-radius:12px}
#ms{position:absolute;left:14px;right:14px;top:37px;pointer-events:none;font:500 18px/1 var(--hand)}#ms b{position:absolute;left:calc(var(--p)*1%);transform:translateX(-50%);font-weight:500}
.btns{display:flex;gap:9px;align-items:center}
button{all:unset;box-sizing:border-box;cursor:pointer;font:500 21px/1 var(--hand);color:var(--paper);border:1.5px solid var(--paper);border-radius:18px 14px 20px 12px/14px 20px 12px 18px;min-height:44px;padding:0 14px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;background:#262a1f99}
button[aria-pressed=true]{background:var(--paper);color:var(--deep)}button:focus-visible{outline:2px dashed var(--paper);outline-offset:3px}
#walk{min-width:4.4em}#info,#pause{flex:none}#info{font:italic 400 21px/1 var(--disp);width:44px;padding:0;border-radius:52% 48% 50% 50%/48% 52% 48% 52%}
#pause{width:44px;padding:0;border-radius:48% 52% 50% 50%/52% 48% 50% 50%}#pause::before{content:'';width:12px;height:15px;border:solid;border-width:0 4px}#pause.go::before{width:0;height:0;border-width:8px 0 8px 13px;border-color:transparent transparent transparent currentColor;margin-left:4px}
#say:not(:empty)::before{content:': '}
#again{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center}#again{display:flex;flex-direction:column;gap:12px;align-items:center}#again button{font-size:25px;padding:0 24px;min-height:54px;background:var(--paper);color:var(--ink);border-color:var(--paper);box-shadow:0 4px 14px #0005}
[hidden]{display:none!important}
dialog{border:0;padding:26px 26px 22px;max-width:min(600px,calc(100vw - 28px));max-height:86svh;overflow:auto;background:var(--paper);color:var(--ink);box-shadow:0 18px 60px #0008;border-radius:3px 5px 4px 6px}dialog::backdrop{background:#262a1f99}
#where form{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}#where input{flex:1 1 9em;min-width:0;height:46px;font:400 20px/1 'EB Garamond',Georgia,serif;color:var(--ink);background:#fff9;border:1.5px solid var(--ink);border-radius:4px 6px 3px 5px;padding:0 12px}#where input:focus-visible{outline:2px dashed var(--ink);outline-offset:2px}#where form button{margin:0;min-height:46px}#where button[hidden]+.x{margin-left:0}#found:empty{display:none}
dialog h2{outline:0;font:400 28px/1.05 var(--disp);margin:0 0 10px}dialog p{margin:0 0 10px}dialog button{color:var(--ink);border-color:var(--ink);background:none;margin-top:8px}dialog button:focus-visible{outline-color:var(--ink)}
.cal{margin:4px 0 14px}.cal h3{font:400 19px/1 var(--disp);margin:12px 0 2px}.cal .r{display:grid;grid-template-columns:9.6em minmax(0,1fr);gap:8px;align-items:end;font:500 17px/1.1 var(--hand)}.cal svg{height:20px;width:100%;fill:#5f7d3c;border-bottom:1px solid #2a211933}.cal .ms div{display:grid;grid-template-columns:repeat(12,1fr);text-align:center}.cal i{font-style:normal}
#none,#flat{display:none}.no3d #track{height:auto}.no3d #stage{position:static;height:auto;background:var(--paper)}.no3d #flat,.no3d #none{display:block;max-width:640px;margin:0 auto 10px}.no3d :is(#date,#go,#near,#poster,#dusk,#scene,#old,#tags,#panel,#again button){display:none}.no3d #head{position:static;padding:0;max-width:640px;margin:0 auto 14px}.no3d #again{position:static;transform:none;margin-top:18px}.no3d #stage{padding:40px 24px}.no3d #none h2{font:400 34px/1.05 var(--disp);margin:0 0 8px}
@media (max-width:760px){#panel{flex-direction:column;align-items:stretch;padding-inline:16px;gap:2px}.time{flex:none}.btns{gap:7px}.btns #walk,.btns #sound{flex:1;min-width:0}#ms span{display:none}#head{padding-inline:16px}.tag{max-width:190px;padding:4px 10px 6px}.tag b{font-size:18px}.tag span{font-size:17px}.btns button{font-size:20px}}
@media (max-width:350px){.btns{gap:5px}.btns #walk,.btns #sound{padding:0 7px;font-size:18px}}
@media (max-height:640px){.titled #near{display:none}}      /* no room beside a page's own title; the note behind the i has the same button */
@media (max-height:460px){#near{display:none}#date{font-size:32px}#panel{padding-top:10px;padding-bottom:4px}}
@media (prefers-reduced-motion:reduce){#scene,#poster,.tag,#go,#title{transition:none}.ready :is(#poster,#dusk){transition:none}}
`;
export const HTML = `<div id="wood">
<div id="track">
  <div id="stage">
    <img id="poster" alt="" fetchpriority="high"><div id="dusk"></div>
    <canvas id="scene" role="img" aria-label="A wood cut from paper, changing through the year as you walk along its path."></canvas>
    <canvas id="old" aria-hidden="true"></canvas>
    <div id="tags" aria-hidden="true"></div>
    <div id="head"><h2 id="name">A wood through the year</h2><div id="title"><div><slot name="title"></slot></div></div><p id="date"><span id="a"></span><span id="m"></span></p><p id="go" hidden>scroll to walk through the year</p><button id="near" hidden>plant it from near you</button></div>
    <div id="panel">
      <div class="time"><input id="yr" type="range" min="0" max="51.9" step="any" value="0" aria-label="Time of year"><div id="ms" aria-hidden="true"></div></div>
      <div class="btns"><slot name="skip"></slot><button id="walk" aria-pressed="false">walk</button><button id="sound" aria-pressed="false">♪ birds<span id="say"></span></button><button id="pause" aria-label="Hold the wood still"></button><button id="info" aria-label="How to read this">i</button></div>
    </div>
    <div id="none"><h2>A wood through the year</h2><p>This device can’t draw the paper wood, but here is its calendar: when each thing is out, from January to December.</p></div><div id="flat"></div>
    <div id="again" hidden><button>back to today</button><slot name="after"></slot></div>
  </div>
</div>
<dialog id="where" aria-labelledby="wheret">
  <h2 id="wheret" tabindex="-1" autofocus>A wood near you</h2>
  <p>Give a postcode or a town, and the wood is planted from what people have recorded within about 15 km of it. Near Aviemore, for example, it has fewer Bluebells and no Brimstones.</p>
  <form><input id="put" type="text" aria-label="Postcode or town" placeholder="postcode or town" autocomplete="off" autocapitalize="words" enterkeyhint="go" maxlength="40"><button>plant it</button></form>
  <div id="found" role="status"></div>
  <p>Your place stays in this browser.</p>
  <button id="uk" hidden>back to the whole UK</button> <button class="x">close</button>
</dialog>
<dialog id="how" aria-labelledby="howt">
  <h2 id="howt" tabindex="-1" autofocus>What is real here, and what is made up</h2>
  <p><b>The timing is real.</b> Each flower, leaf, bird, butterfly and mushroom comes and goes in step with UK wildlife records. The more of them you see, the closer you are to their best weeks. This is the calendar the wood follows:</p>
  <div id="chart"></div>
  <p>It shows a typical year for the whole UK. A place you choose changes what is planted, but not the dates. In any one place, or any one spring, things can be weeks earlier or later. The height of each hill is compared only with that subject’s own best week, so it can’t tell you which is commoner.</p>
  <p>The leaves follow about 5,000 notes on eight kinds of woodland tree, left by people using iNaturalist.</p>
  <p>Stand still for a few seconds and something comes closer. It is always one of the things that are out at that time of year.</p>
  <p><b>The wood is made up.</b> So are the time of day after your first steps, the sizes, the movement and which plant grows beside which. The lichens on the trunks don’t change with the season.</p>
  <p>The drawings are from natural history books printed between 1796 and 1906. The Bluebell’s faded flowers have been made bluer, and leaves from a single drawing of an oak leaf stand in for every tree.</p>
  <button id="near2" hidden>plant it from near you</button> <button class="x">close</button>
</dialog>
</div>`;
