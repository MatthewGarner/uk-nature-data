// A wood near you: finds the 10 km square for a postcode or town, and how often each subject is recorded round it (near.json, METHODS section WD).
// Fetched only when someone gives a place. The place is kept in this browser and never sent anywhere; the rest of the site shares it ('sf-me').
const get = f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw r.status; return r.json() });
export async function find(text) {
  const P = await get('../places.json'), q = text.trim(), pc = q.toUpperCase().replace(/\s+/g, ''), has = (o, k) => o[k] !== undefined && { i: o[k] };
  if (/^BT\d/.test(pc)) return { ni: true };
  if (/^[A-Z]{1,2}\d[\dA-Z]?\d[A-Z]{2}$/.test(pc) || /^[A-Z]{1,2}\d[\dA-Z]?\d$/.test(pc)) { const s = pc.replace(/[A-Z]{2}$/, ''), d = s.slice(0, -1), a = has(P.sec, s); if (a) return { ...a, label: d + ' ' + s.slice(-1) }; const b = has(P.dist, d); if (b) return { ...b, label: d } }
  const c = has(P.dist, pc); if (c) return { ...c, label: pc }; if (q.length < 3) return null;
  const low = q.toLowerCase(), names = Object.keys(P.town), t = names.find(n => n.toLowerCase() === low) || names.find(n => n.toLowerCase().startsWith(low)); return t ? { i: P.town[t], label: t } : null;
}
// how much of each subject to plant (0 to 1), which are missing, scarcer or too little recorded to say, and roughly where the square is
export async function around(i) {
  const N = await get('./near.json'), row = N.rows[i]; if (!row) return null; const out = {}, none = [], few = [], thin = [];
  N.keys.forEach((k, j) => { const c = row[j]; out[k] = { 0: 0, 1: .25, 2: .5 }[c] ?? 1; if (c === '0') none.push(k); if (c === '1') few.push(k); if (c === '-') thin.push(k) });
  const [e, n] = N.at[i], lat = 49.77 + (n * 10 + 5) / 111.2; return { out, none, few, thin, lat, lon: -2 + (e * 10 - 395) / (111.3 * Math.cos(lat * Math.PI / 180)) };
}
const KEY = 'sf-me'; export const kept = () => { try { const m = JSON.parse(localStorage.getItem(KEY)); return Number.isInteger(m?.i) && typeof m.label === 'string' ? m : null } catch (e) { return null } };
export const keep = m => { try { m ? localStorage.setItem(KEY, JSON.stringify({ i: m.i, label: m.label })) : localStorage.removeItem(KEY) } catch (e) { } };
