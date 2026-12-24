// Long jobs in small bites, so the page never stops answering a finger while something is made for the next screen.
const c = new MessageChannel(), waiting = []; c.port1.onmessage = () => waiting.shift()();
export const rest = () => new Promise(f => { waiting.push(f); c.port2.postMessage(0) });
// job: a generator that yields often. wanted(): false once nobody needs the result any more. True if it was finished.
export async function slowly(job, wanted = () => true, ms = 7) {
  for (;;) { const t = performance.now(); do { if (job.next().done) return true } while (performance.now() - t < ms); await rest(); if (!wanted()) return false }
}
export const atOnce = job => { let r; do r = job.next(); while (!r.done); return r.value };
// Drawing size for a moving scene. If pictures come slower than about 48 a second it tries fewer points. If that doesn't help, points weren't the
// trouble (a phone in low power mode shows 30 a second whatever you do), so it goes back to the full size and leaves it there.
export function pace(full) {
  let a = [], ratio = full, before = 0, done = full <= 1; const p = {
    full, quick: false, get ratio() { return ratio },
    note(ms) {      // how long the last picture took. True if the size has changed
      if (ms > 400 || a.push(ms) < 60) return false; const m = a.sort((x, y) => x - y).slice(10, 50).reduce((x, y) => x + y) / 40, was = ratio; a = []; p.quick = m < 21;
      if (done) return false; if (before && m > 21 && m > before * .9) { ratio = Math.min(full, ratio / .8); done = true } else if (m > 21 && ratio > 1) { before = m; ratio = Math.max(1, ratio * .8) } else before = 0; return ratio !== was;
    }
  }; return p;
}
// Can this browser unpack a picture away from the page, the right way up and with its see-through edges intact? Tried once, on two points
let can; export const unpacks = () => can ??= (async () => {
  try {
    const b = await createImageBitmap(new ImageData(new Uint8ClampedArray([200, 100, 50, 9, 10, 20, 30, 255]), 1, 2), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }), c = document.createElement('canvas'), gl = c.getContext('webgl2'), px = new Uint8Array(8);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
    gl.readPixels(0, 0, 1, 2, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.getExtension('WEBGL_lose_context')?.loseContext(); return [10, 20, 30, 255, 200, 100, 50, 9].every((v, i) => Math.abs(v - px[i]) < 6);
  } catch { return false }
})();
