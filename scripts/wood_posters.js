// The finished pictures shown first, before the wood comes to life: one for each week of the year, in a tall and a wide shape.
// Run after any change to how the wood looks. Serve site/ first (python3 -m http.server 8123 -d site), then: node scripts/wood_posters.js tall|wide [first week] [last week]
const { chromium } = require('playwright'), fs = require('fs'), [, , shape, a = 0, b = 51] = process.argv, [width, height] = shape === 'wide' ? [1584, 720] : [675, 900];
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width, height } }); let sum = 0; fs.mkdirSync('site/3d/poster', { recursive: true });
  await p.goto('http://localhost:8123/wood.html?test'); await p.waitForFunction('self.wood', null, { timeout: 60000 });
  for (let w = +a; w <= +b; w++) {
    const url = await p.evaluate(async w => { stop(); st.hour = null; st.o = w + .5; st.w = st.to = 0; while (!wood.grow(where()[1], 1e4)); await pictures(true); draw(); return document.querySelector('#host').shadowRoot.querySelector('#scene').toDataURL('image/webp', .45) }, w), f = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(`site/3d/poster/${shape}-${String(w).padStart(2, '0')}.webp`, f); sum += f.length;
  }
  console.log(shape, a, b, 'average kB', Math.round(sum / (b - a + 1) / 1000)); await br.close();
})();
