// The finished pictures shown first, before the wood comes to life: one for each week of the year, in a tall and a wide shape.
// Run after any change to how the wood looks. Serve site/ first (python3 -m http.server 8123 -d site), then: node scripts/wood_posters.js tall|wide [first week] [last week]
// node scripts/wood_posters.js kite makes the two for the opening of the risers and fallers
const { chromium } = require('playwright'), fs = require('fs'), [, , shape, a = 0, b = 51] = process.argv, [width, height] = shape === 'wide' ? [1584, 720] : [675, 900];
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width, height } }); let sum = 0; fs.mkdirSync('site/3d/poster', { recursive: true });
  if (shape === 'kite') for (const [name, width, height, deviceScaleFactor] of [['tall', 390, 860, 1.8], ['wide', 1440, 810, 1]]) {
    const q = await br.newPage({ viewport: { width, height }, deviceScaleFactor }); await q.goto('http://localhost:8123/flocks.html?test'); await q.waitForFunction('self.flocks', null, { timeout: 60000 }); await q.waitForTimeout(800);
    const [url, panel] = await q.evaluate(() => { flocks.stop(); flocks.st.t = 40; flocks.draw(); return [flocks.root.querySelector('#scene').toDataURL('image/webp', .5), flocks.panel] }), f = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(`site/3d/poster/kite-${name}.webp`, f); console.log(name, f.length, 'panel', panel, '(PANEL in flocks.js for the tall one)');
  }
  if (shape === 'kite') return br.close();
  await p.goto('http://localhost:8123/wood.html?test'); await p.waitForFunction('self.wood', null, { timeout: 60000 }); await p.evaluate(() => st.fine);
  for (let w = +a; w <= +b; w++) {
    const url = await p.evaluate(async w => { stop(); st.hour = null; st.o = w + .5; st.w = st.to = 0; while (!wood.grow(where()[1], 1e4)); await pictures(true); draw(); return document.querySelector('#host').shadowRoot.querySelector('#scene').toDataURL('image/webp', .45) }, w), f = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(`site/3d/poster/${shape}-${String(w).padStart(2, '0')}.webp`, f); sum += f.length;
  }
  console.log(shape, a, b, 'average kB', Math.round(sum / (b - a + 1) / 1000)); await br.close();
})();
