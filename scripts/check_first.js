// Lays the first picture drawn inside the page (#first in site/index.html) beside the finished one for the same week, to see that they still line up.
// Serve site/ first (python3 -m http.server 8123 -d site), then: node scripts/check_first.js [out.png] [address of the site]
const { chromium } = require('playwright'), [, , out = 'first.png', at = 'http://localhost:8123/'] = process.argv;
(async () => {
  const b = await chromium.launch(), days = ['01-15', '03-20', '04-25', '07-15', '10-28', '12-05'], shots = [];
  for (const d of days) {
    const p = await b.newPage({ viewport: { width: 390, height: 664 }, ignoreHTTPSErrors: true }); p.on('pageerror', e => console.log(d, e.message)); await p.route(/3d\/walk\.js/, () => { });      // held back, so only the first picture is there
    await p.goto(`${at}?now=2026-${d}T12:00Z`, { waitUntil: 'domcontentloaded' }); shots.push([await p.evaluate(() => document.querySelector('#first').toDataURL('image/jpeg', .9)), `${at}3d/poster/tall-${String(await p.evaluate(() => sfWeek)).padStart(2, '0')}.webp`]); await p.close();
  }
  const p = await b.newPage({ viewport: { width: 260 * days.length, height: 886 }, ignoreHTTPSErrors: true }); await p.goto(at + 'credits.json'); await p.setContent(`<body style="margin:0;display:grid;grid-auto-flow:column;grid-template-rows:443px 443px">${shots.flat().map(s => `<img src="${s}" style="width:260px;height:443px;object-fit:cover">`).join('')}`); await p.waitForLoadState('networkidle'); await p.screenshot({ path: out }); await b.close(); console.log(out);
})();
