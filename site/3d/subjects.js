// What each scene shows, and where its figures come from (METHODS.md, section MU).
// change: % change in the UK breeding population from that year to 2024. pairs: UK breeding pairs or territories in 2016.
// steps: surveys or periods with a figure of their own, for subjects that have no yearly numbers.
const NAUMANN = 'Naumann’s bird book, reprinted in 1897–1905', LILFORD = 'Lord Lilford’s bird book, 1885–97', BBS = 'BTO/JNCC/RSPB Breeding Bird Survey, 2025', DEFRA = 'Defra, <i>Wild bird populations in the UK</i>', APEP = '<i>Population estimates of birds in Great Britain and the United Kingdom</i>, 2020';
export const SUBJECTS = {
  'red-kite': { name: 'Red Kite', up: 1, one: 'kite', per: 10, change: { 1995: 2613.19, 2014: 127.9, 2019: 48.66, 2024: 0 }, pairs: 4400, call: 'mothyfriend (iNaturalist, CC BY-NC)', by: LILFORD, src: [BBS, APEP],
    note: 'Few kites were seen in the first surveys, so the 1995 figure is the least certain: it could be anywhere from about 370 to 1,000 birds. Kites had been brought back to England and Scotland from 1989, after surviving only in Wales.', made: 'The circling is made up. Real kites are spread across the country, not gathered over one valley.' },
  goldfinch: { name: 'Goldfinch', up: 1, one: 'finch', per: 1000, change: { 1970: 191.4, 1995: 148.05, 2014: 13.89, 2019: -3.77, 2024: 0 }, pairs: 1650000, call: 'whalefalls (iNaturalist, CC BY-NC)', by: NAUMANN, src: [DEFRA, BBS, APEP],
    note: 'Numbers have slipped back by about 4% since 2019.', made: 'The flock is made up. Goldfinches do gather in autumn, but in dozens, not millions.' },
  chiffchaff: { name: 'Chiffchaff', up: 1, one: 'bird', per: 1000, change: { 1970: 218.95, 1995: 227.41, 2014: 58.87, 2019: 54.59, 2024: 0 }, pairs: 1750000, call: 'Daniel Seth Jackson (iNaturalist, CC BY-NC)', by: NAUMANN, src: [DEFRA, BBS, APEP],
    note: 'The 2016 count is of singing males’ territories. Two birds are drawn for each one.', made: 'The wood is made up. Chiffchaffs live apart, each pair with its own patch.' },
  beaver: { name: 'River Tay beavers', up: 1, one: 'beaver', key: '1 paper beaver = 1 beaver territory', steps: [['2012', 39], ['2017–18', 114], ['2020–21', 251]], by: 'Schreber’s book of mammals, from 1774', src: ['NatureScot Research Report 1274'],
    note: 'These are counts of territories, not animals: one territory is usually a family. The later surveys also searched more riverbank, so part of the rise is better looking.', made: 'The river is drawn from imagination, and the beavers are not placed where the real territories are.' },
  lichen: { name: 'Lichens on bark', up: 1, key: 'more patches = found in more places', steps: [['1970–89', .644, .961], ['1990–99', .522, .941], ['2000–09', .805, .818], ['2010–19', .888, .593], ['2020–26', .948, .317]], by: 'Smith and Sowerby’s <i>English Botany</i>, 1796 (the leafy one)', src: ['British Lichen Society and other records on GBIF, corrected for how much people were recording'],
    note: 'The pale leafy lichen is <i>Parmotrema perlatum</i>. The grey-green crust is <i>Lecanora conizaeoides</i>, which thrived in air full of coal smoke. The figures say how often each is found where it could live. They do not say how much of it there is.', made: 'The branch is made up, and the crust is drawn by hand from its description.' },
  starling: { name: 'Starling', one: 'bird', per: 1000, change: { 1970: -85.03, 1995: -61.12, 2014: -23.05, 2019: -18.81, 2024: 0 }, pairs: 1750000, call: 'Andrew Skotnicki (iNaturalist, CC BY)', by: NAUMANN, src: [DEFRA, BBS, APEP],
    note: '', made: 'The flock is made up. No real flock holds every Starling in the country. Real ones gather in the colder months, when birds from northern Europe join ours. Those visitors are not counted here.' },
  swift: { name: 'Swift', one: 'swift', per: 100, change: { 1995: -69.9, 2014: -44.35, 2019: -26.27, 2024: 0 }, pairs: 59000, call: 'LibProj (iNaturalist, CC BY-NC)', by: NAUMANN, src: [BBS, APEP],
    note: 'Swifts are hard to count, and the 2016 estimate is thought to be on the low side.', made: 'The town is made up, and so are the birds’ paths over it.' },
  'turtle-dove': { name: 'Turtle Dove', one: 'dove', per: 100, change: { 1970: -99.26, 1995: -97.91, 2014: -72.23, 2019: -52.61, 2024: 0 }, pairs: 3600, call: 'dbeadle (iNaturalist, CC BY-NC)', by: LILFORD, src: [DEFRA, BBS, APEP],
    note: 'So few are left that recent surveys meet them only a handful of times, and the figures since 2014 are rough. The early totals are worked back from a count of 3,600 territories in 2016.', made: 'The hedge is made up. No single hedge ever held them all.' },
  curlew: { name: 'Curlew', one: 'curlew', per: 100, change: { 1995: -51, 2014: -8.98, 2019: -5, 2024: 0 }, pairs: 58500, call: 'Christoph Moning (iNaturalist, CC BY)', by: LILFORD, src: [BBS, APEP],
    note: 'The small falls since 2014 are within the surveys’ margin of error. Curlews from northern Europe that spend the winter here are not counted.', made: 'The moor and the long lines of birds are made up.' },
  greenfinch: { name: 'Greenfinch', one: 'finch', per: 1000, change: { 1970: -65.25, 1995: -64.73, 2014: -41.89, 2019: 4.28, 2024: 0 }, pairs: 785000, call: 'Rachel (iNaturalist, CC BY)', by: NAUMANN, src: [DEFRA, BBS, APEP],
    note: 'Numbers have been steady since about 2019, after a long fall.', made: 'The garden is made up. A real feeder draws a few birds at a time.' },
  fritillary: { name: 'High Brown Fritillary', one: 'butterfly', key: 'fewer butterflies = found in fewer places', steps: [['1970–89', .303], ['1990–99', .112], ['2000–09', .058], ['2010–19', .033]], by: 'South’s <i>Butterflies of the British Isles</i>, 1906', src: ['Butterfly Conservation and other records on GBIF, corrected for how much people were recording'],
    note: 'The figures say how often this butterfly is found where it could live, not how many there are. The records used here stop at 2019.', made: 'The slope is made up, and one paper butterfly does not stand for a number of real ones.' }
};
const many = s => s.name + (/ch$/.test(s.name) ? 'es' : 's');
for (const [id, s] of Object.entries(SUBJECTS)) {
  s.id = id; s.bird = !!s.change;
  if (s.bird) {
    s.key = `1 paper ${s.one} = ${s.per.toLocaleString('en-GB')} breeding ${many(s)}`; const ys = Object.keys(s.change).map(Number), lg = ys.map(y => -Math.log(1 + s.change[y] / 100)); s.years = ys; s.from = ys[0]; s.to = 2024;
    const level = y => { let k = 0; while (k < ys.length - 2 && y > ys[k + 1]) k++; const f = (y - ys[k]) / (ys[k + 1] - ys[k]); return Math.exp(lg[k] + (lg[k + 1] - lg[k]) * f) };      // a steady yearly rate between the years with figures
    const k = 2 * s.pairs / level(2016); s.count = y => k * level(y); s.n = Math.round(Math.max(...ys.map(s.count)) / s.per); s.live = y => s.count(y) / s.per / s.n;
  } else {
    s.from = 0; s.to = s.steps.length - 1; const at = c => p => { const i = Math.min(s.to - 1, Math.floor(p)); return s.steps[i][c] + (s.steps[i + 1][c] - s.steps[i][c]) * (p - i) }, one = at(1);
    s.n = { beaver: 251, fritillary: 303, lichen: 95 }[id]; const top = Math.max(...s.steps.map(q => q[1])); s.live = p => one(p) / top; if (s.steps[0].length > 2) { const two = at(2), t2 = Math.max(...s.steps.map(q => q[2])); s.n2 = Math.round(t2 * 100); s.live2 = p => two(p) / t2 }
  }
}
const say = n => n >= 1e6 ? (n / 1e6).toPrecision(2) + ' million' : Number(n.toPrecision(n < 1000 ? 1 : 2)).toLocaleString('en-GB');
const times = r => r >= 2 ? `${r >= 10 ? Math.round(r) : +r.toFixed(1)} times as many as` : r >= 1.005 ? `${Math.round((r - 1) * 100)}% more than` : r > .995 ? 'about as many as' : `${Math.round((1 - r) * 100)}% fewer than`;
// the three lines of figures under the picture
export function figures(s, p) {
  if (s.bird) { const y = Math.round(p), n = s.count(y); return [String(y), `about ${say(n)} ${many(s)}`, y === s.from ? 'where the surveys start' : `${times(n / s.count(s.from))} in ${s.from}`] }
  const i = Math.round(p), a = s.steps[i], b = s.steps[0], pc = r => r >= 1 ? `${Math.round((r - 1) * 100)}% more often` : `${Math.round((1 - r) * 100)}% less often`;
  if (s.id === 'beaver') return [a[0], `${a[1]} territories`, i ? `${times(a[1] / b[1])} in 2012` : 'the first full survey'];
  if (s.id === 'lichen') return [a[0], i ? `leafy: found ${pc(a[1] / b[1])}` : 'leafy and crusty lichens', i ? `crusty: found ${pc(a[2] / b[2])}` : 'side by side on bark'];
  return [a[0], i ? `found ${pc(a[1] / b[1])}` : 'found in the most places', i ? 'than in 1970–89' : 'when these records start'];
}
export function howTo(s) {
  const count = s.bird ? `<p><b>The number of birds is an estimate from surveys.</b> It starts from a UK count for 2016 (${s.pairs.toLocaleString('en-GB')} pairs or territories, so ${say(2 * s.pairs)} birds) and applies the change that yearly surveys measured. ${s.note}</p><p><b>The dots on the line</b> mark the years with a survey figure: ${s.years.slice(0, -1).join(', ')} and 2024. Between them the number changes at a steady rate, though the real numbers will have risen and dipped.</p>` : `<p><b>The figures come from surveys and records.</b> ${s.note}</p>`;
  return `${count}<p><b>The scene is made up.</b> ${s.made}</p><p>The old drawing is from ${s.by}.${s.call ? ` The call was recorded by ${s.call}.` : ''}</p><p>Sources: ${s.src.join('; ')}.</p>`;
}
