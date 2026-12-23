// A little life in the finished picture of the wood while the 3D is fetched and made behind it: the tree tops sway, a bird crosses, and leaves fall or butterflies
// are about if it is their time of year. Only transform and opacity are animated, by the browser itself, so it all runs on smoothly while the page is busy.
// Who comes follows the weekly curves in wood.json. Nothing here runs with reduced motion or while the wood is held still.
const svg = (box, d, fill, w) => `<svg viewBox="${box}" width="${w}" aria-hidden="true"><path d="${d}" fill="${fill}" stroke="#f6eedc" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
// folded birds seen from the side: back, wing, breast. All of them keep to the colours of their drawings
const BIRDS = { redwing: ['#5d4a38', '#7a624a', '#b5532c', 3], brambling: ['#3f3a36', '#c9792f', '#e8dcc3', 3], chiffchaff: ['#6f6d42', '#87845a', '#d9d2a6', 1], 'willow-warbler': ['#77793f', '#93954f', '#e3dc9c', 1], blackcap: ['#5e5d58', '#77766f', '#b9b5a8', 1], cuckoo: ['#5f6b76', '#75828d', '#d8d6cd', 1], robin: ['#6b5736', '#81693f', '#cf6a2c', 1] };
const FLIES = { brimstone: '#dfd653', 'speckled-wood': '#5b4027', 'silver-washed': '#cf7a2a' };
const LEAF = 'M10 39C9 33 9 31 9 28C4 30 1 26 4 22C-1 20 0 14 5 14C2 9 6 5 9 8C9 3 12 0 14 2C17 4 16 7 16 9C20 7 23 11 20 15C24 17 23 22 18 22C20 26 16 30 12 28C12 32 12 35 12 39Z';

export function alive(stage, poster, before, level, week, night) {      // before: the element these go in front of. level(name, week): how much something is out, 0 to 1
  const W = stage.clientWidth, H = stage.clientHeight, k = W > 760 ? 1.5 : 1, all = [], box = document.createElement('div'), tops = poster.cloneNode(), dim = night ? 'brightness(.6) saturate(.8)' : ''; let left = 0, over = false, timer = 0;
  const add = (to, html, css = '') => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;will-change:transform;' + css; e.innerHTML = html; to.append(e); return e }, run = (e, frames, ms, more) => { const a = e.animate(frames, { duration: ms, iterations: Infinity, ...more }); all.push(a); return a }, pick = a => a[Math.floor(Math.random() * a.length)], any = (a, b) => a + Math.random() * (b - a);
  // the tree tops lean from the middle of the picture, where the lean is nothing, so no join shows
  tops.id = 'tops'; poster.after(tops); run(tops, ['skewX(-.45deg)', 'skewX(.5deg)', 'skewX(.1deg)', 'skewX(.6deg)', 'skewX(-.45deg)'].map(transform => ({ transform, easing: 'ease-in-out' })), 9000);
  box.id = 'alive'; box.setAttribute('aria-hidden', 'true'); before.before(box);
  const soft = add(box, '', 'width:100%;height:100%');      // what goes when the 3D comes, which has its own
  const fall = level('leaves', week); for (let i = 0; i < 16 * fall; i++) {
    const s = any(11, 25) * k, ms = any(6500, 11000), e = add(soft, '', `left:${any(-5, 100)}%`), t = add(e, svg('-2 -2 28 43', LEAF, pick(['#c67f2b', '#a9501f', '#8a4a24', '#d09a3a']), s), dim && `filter:${dim}`);
    run(e, [{ transform: 'translate(0,-50px)' }, { transform: `translate(${any(-60, 40)}px,${H * .33}px)` }, { transform: `translate(${any(-20, 70)}px,${H * .66}px)` }, { transform: `translate(${any(-60, 60)}px,${H + 40}px)` }], ms, { delay: -any(0, ms) }); run(t, [{ transform: `rotate(${any(0, 90)}deg) rotateY(0deg)` }, { transform: `rotate(${any(180, 400)}deg) rotateY(${pick([360, -360])}deg)` }], any(3000, 5200), { direction: 'alternate', easing: 'ease-in-out' });
  }
  const out = Object.keys(FLIES).filter(n => level(n, week) > .25); if (out.length && !night) for (let i = 0; i < 3; i++) {
    const n = pick(out), s = any(13, 19) * k, x = any(.2, .8) * W, y = any(.42, .66) * H, e = add(soft, ''), c = add(e, ''), p = () => ({ transform: `translate(${x + any(-.17, .17) * W}px,${y + any(-.09, .09) * H}px)`, easing: 'ease-in-out' }), a = p();
    run(e, [a, p(), p(), p(), p(), a], any(9000, 13000)); for (const d of [-1, 1]) run(add(c, svg('0 -2 22 34', 'M0 15L15 0L20 4L17 14L12 16L15 24L9 30L3 26Z', FLIES[n], s), `transform-origin:0 50%`), [{ transform: `scaleX(${d})` }, { transform: `scaleX(${d * .15})` }], any(110, 150), { direction: 'alternate' });
  }
  // birds that are here now, across the clearing. Winter thrushes and finches come in small parties
  const here = Object.keys(BIRDS).filter(n => n !== 'robin' && level(n, week) > .3), flock = () => {
    const name = here.length ? here.reduce((a, b) => level(b, week) > level(a, week) === !left || a === b ? b : a) : 'robin', [back, wing, breast, n] = BIRDS[name], side = left % 2 ? -1 : 1, y0 = (H > W ? any(.5, .58) : any(.36, .46)) * H; left++;
    for (let i = 0; i < n; i++) {
      const s = (name === 'cuckoo' ? 58 : 46) * k * any(.85, 1.05) * (i ? .8 : 1), y = y0 + (i ? any(-.09, .07) * H : 0), e = add(box, ''), b = add(e, '', `width:${s}px;height:${s * .42}px;${dim && `filter:${dim}`}`), x = u => (side > 0 ? u : 1 - u) * (W + 4 * s) - 2 * s, up = -.05 * H, tail = name === 'cuckoo' ? 14 : 0;
      const wingOf = (fill, w, at) => add(b, svg('-12 -38 34 40', 'M18 0C21-12 13-28-5-36L-4-30L-9-29L-6-24L-11-21L-7-17L-10-12L-5-8L-3 0Z', fill, w), `${at};top:auto;transform-origin:50% 95%`);
      const far = wingOf(back, s * .5, `left:${s * .3}px;bottom:${s * .24}px`), body = add(b, `<svg viewBox="${-tail} 0 ${66 + tail} 26" width="${s * (66 + tail) / 62}" aria-hidden="true" stroke="#f6eedc" stroke-width="1.5" stroke-linejoin="round"><path d="M${3 - tail} 12L22 11C29 4 40 2 48 4C53 5 56 7 57 10L63 12L56 14C50 21 36 24 24 17L${2 - tail} 17Z" fill="${back}"/><path d="M23 17C36 24 50 21 56 14C46 16 34 15 23 17Z" fill="${breast}" stroke="none"/></svg>`, `left:${-tail / 62 * s}px`), near = wingOf(wing, s * .56, `left:${s * .24}px;bottom:${s * .2}px`);
      for (const w of [far, near]) run(w, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(-.5)' }], name === 'cuckoo' ? 150 : 85 + i * 9, { direction: 'alternate', easing: 'ease-in-out' });
      b.style.transform = `scaleX(${side})`; const N = 8, waves = Array.from({ length: N + 1 }, (_, j) => ({ transform: `translate(${x(j / N)}px,${y + up * Math.sin(j / N * 3) + (j % 2 ? 1 : -1) * s * .2}px)`, easing: 'ease-in-out' }));      // up on the wingbeats, down between them
      const a = e.animate(waves, { duration: (name === 'cuckoo' ? 3600 : 3000) * (W > 760 ? 1.35 : 1), delay: 150 + i * any(170, 260), fill: 'both' }); a.onfinish = () => { e.remove(); if (over && !box.querySelector('svg')) box.remove() };
    }
    timer = setTimeout(flock, 5200);
  }; flock();
  const clear = () => { clearTimeout(timer); all.forEach(a => a.cancel()); box.remove(); tops.remove() };
  // gently: the 3D is fading in, and a bird on its way may finish its flight
  return now => { if (over && !now) return; over = true; if (now) return clear(); clearTimeout(timer); soft.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, fill: 'forwards' }).onfinish = () => { soft.remove(); if (!box.querySelector('svg')) box.remove() }; setTimeout(() => tops.remove(), 1400) };
}
