// If our small 3D engine (three.min.js) fails on a device, use the whole of three.js there instead. The head of index.html reads the note
// left here and points every import of the small engine at three.full.min.js, so nobody else downloads it. If that fails too, the still pictures show.
export function spare(e, again) {      // e: what went wrong. again: open the page once more now, not just use three.js from the next visit
  if (self.sfSpare !== false || e?.message === 'no WebGL 2') return false;
  try { localStorage.setItem('sf-spare', Date.now() + 30 * 864e5) } catch { return false }      // for a month, then the small one gets another try
  self.sfSpare = true; if (again) location.reload(); return again;
}
// Did the last drawing leave anything on the canvas? Call straight after drawing. Two thin lines are read back without holding up the page.
// False only if every point is the same colour; true if we can't tell
export async function drew(ren) {
  try {
    const gl = ren.gl || ren.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, P = gl.PIXEL_PACK_BUFFER, b = gl.createBuffer(), px = new Uint8Array((w + h) * 4), done = () => gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED;
    gl.bindBuffer(P, b); gl.bufferData(P, px.length, gl.STREAM_READ); gl.readPixels(0, h * .4 | 0, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.readPixels(w * .3 | 0, 0, 1, h, gl.RGBA, gl.UNSIGNED_BYTE, w * 4); gl.bindBuffer(P, null);
    const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 100 && !done(); i++) await new Promise(f => setTimeout(f, 20));
    if (!done() || gl.isContextLost()) return true; gl.bindBuffer(P, b); gl.getBufferSubData(P, 0, px); gl.bindBuffer(P, null); gl.deleteSync(s); gl.deleteBuffer(b);
    return gl.isContextLost() || px.some((v, i) => Math.abs(v - px[i % 4]) > 3);
  } catch { return true }
}
