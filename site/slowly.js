// Long jobs in small bites, so the page never stops answering a finger while something is made for the next screen.
const c = new MessageChannel(), waiting = []; c.port1.onmessage = () => waiting.shift()();
export const rest = () => new Promise(f => { waiting.push(f); c.port2.postMessage(0) });
// job: a generator that yields often. wanted(): false once nobody needs the result any more. True if it was finished.
export async function slowly(job, wanted = () => true, ms = 7) {
  for (;;) { const t = performance.now(); do { if (job.next().done) return true } while (performance.now() - t < ms); await rest(); if (!wanted()) return false }
}
export const atOnce = job => { let r; do r = job.next(); while (!r.done); return r.value };
