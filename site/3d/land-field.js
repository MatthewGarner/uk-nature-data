// The numbers under the hills: heights every 20 km, smoothed to every 5 km, and the shape of the coast. Places are kilometres on the national grid, [east, north].
const STEP = 5;
export async function ground(D) {
  const [NX, NY] = D.size, Q = D.step / STEP, W = 141, H = 253, img = new Image(); img.src = new URL('land-coast.webp', import.meta.url).href; await img.decode();
  const coast = document.createElement('canvas'); coast.width = img.width; coast.height = img.height; const x = coast.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const px = x.getImageData(0, 0, coast.width, coast.height).data;
  const land = (e, n) => { const i = Math.round((e + 10) / 700 * coast.width - .5), j = Math.round(n / 1260 * coast.height - .5); return i >= 0 && j >= 0 && i < coast.width && j < coast.height && px[(j * coast.width + i) * 4] > 127 };
  const inland = [];      // at least 9 km from the sea, so the bird has something to stand on
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (land(i * STEP, j * STEP) && px[(Math.min(coast.height - 1, Math.round(j * STEP / 2.5)) * coast.width + Math.round((i * STEP + 10) / 2.5)) * 4] > 172) inland.push(j * W + i);
  // a smooth curve through the known points, first along each row and then up each column
  const curve = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  function fine(a) {
    const mid = new Float32Array(W * NY), out = new Float32Array(W * H), g = (i, j) => a[j * NX + Math.max(0, Math.min(NX - 1, i))], m = (i, j) => mid[Math.max(0, Math.min(NY - 1, j)) * W + i];
    for (let j = 0; j < NY; j++) for (let i = 0; i < W; i++) { const k = Math.floor(i / Q), t = i / Q - k; mid[j * W + i] = curve(g(k - 1, j), g(k, j), g(k + 1, j), g(k + 2, j), t) }
    for (let j = 0; j < H; j++) { const k = Math.floor(j / Q), t = j / Q - k; for (let i = 0; i < W; i++) out[j * W + i] = Math.max(0, Math.min(1, curve(m(i, k - 1), m(i, k), m(i, k + 1), m(i, k + 2), t))) } return out;
  }
  const seen = new Map();
  return {
    W, H, coast, land,
    bird(b) { if (seen.has(b)) return seen.get(b); const raw = atob(b.h), n = NX * NY, h = []; for (let p = 0; p < 6; p++) { const a = new Float32Array(n); for (let i = 0; i < n; i++) { const q = raw.charCodeAt(p * n + i) / 255; a[i] = q * q } h.push(fine(a)) } const o = { h, peak: b.peak, sure: b.sure, tops: [] }; seen.set(b, o); return o },
    peak(o, p) { return o.tops[p] ??= (() => { let best = 0, at = 0; for (const i of inland) if (o.h[p][i] > best) { best = o.h[p][i]; at = i } return [at % W * STEP, Math.floor(at / W) * STEP] })() },
    at(o, [e, n], p) { const i = Math.max(0, Math.min(W - 1, Math.round(e / STEP))), j = Math.max(0, Math.min(H - 1, Math.round(n / STEP))), k = j * W + i, a = Math.min(4, Math.floor(p)); return o.h[a][k] + (o.h[a + 1][k] - o.h[a][k]) * (p - a) },
    sure: (o, [e, n]) => +o.sure[Math.max(0, Math.min(NY - 1, Math.round(n / D.step))) * NX + Math.max(0, Math.min(NX - 1, Math.round(e / D.step)))]
  };
}
