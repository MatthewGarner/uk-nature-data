# A small 3D engine of our own (23 December 2026)

`site/3d/three.min.js` is built from `scripts/small_engine.js` instead of three.js (the file keeps its old name, so nothing else had to change). To go back: `git checkout 072af4e -- site/3d/three.min.js`.

| | three.js | small engine |
|---|---|---|
| Sent to the visitor (compressed as Vercel does) | 147 kB | 12 kB |
| Wood moving, slow phone (1.6 Mbit/s, 150 ms, processor slowed 4 times; middle of 6 runs) | 5.2 s | 3.6 s |
| Wood moving, better connection (9 Mbit/s, 60 ms, slowed 2 times; middle of 5) | 2.3 s | 1.8 s |
| Starling page on its own, slow phone (middle of 5) | 4.1 s | 2.4 s |
| Time to draw a picture | | about the same |

On the main site the wood has already fetched the engine, so the Starling scene saves no download there: the gain is in the wood. Moving only the Starlings would send both engines and make the site slower. It is all or nothing.

The two wood rows were timed on the site as of PR 23 (first picture in the page, life in the still picture). Before it they were 4.5 and 3.1 s, and 1.9 and 1.4 s. The Starling row was timed before PR 23, which does not touch that page.

**Pictures.** The same moment drawn by both and compared pixel by pixel: the Starlings five ways (phone, turned, 2024, the lost, wide), the other ten subjects, and the wood in spring, summer, autumn, winter (tall and wide), at night and standing still. At most 0.007% of pixels differ by more than 8 levels in 255 (worst: lichens). A page turn half way through looks the same.

**Behaviour.** Twelve changes of subject, a resize and a walk of 52 weeks leave no growing pile of things on the graphics chip. After the device takes the graphics chip away and gives it back, both scenes draw again. The first version failed that test in the wood; fixed.

**If it fails on a device** (`site/3d/spare.js`). When the engine won't load as code, a shader is refused, or the first drawing leaves the canvas one flat colour, the page notes it (`sf-spare` in localStorage, for a month) and opens once more with three.js (`site/3d/three.full.min.js`, fetched by nobody else). The head of `index.html` reads the note and uses an import map. If three.js fails too, or there is no WebGL 2, the calendar and still pictures show as before. When only the risers and fallers fail, their still picture shows and three.js is used from the next visit, so that nobody loses their place. If the device takes the graphics chip away, the still picture of the wood shows until it comes back. Tried by breaking the engine on purpose in seven ways (`shader`, `blank`, `not code`, `only the second scene`, `both engines`, `no WebGL 2`, `nothing wrong`). To force three.js by hand: `localStorage['sf-spare'] = Date.now() + 864e5`, then reload.

**Where the rest of the time goes.** After the engine, about 1 s is the page itself, then the wood's pictures arrive at about 2.2 s, and the first drawing follows. The papers (0.35 s) are now drawn while the 3D is on its way, and the shaders made ready while the wood is built: slow phone 3.4 to 3.1 s (middle of 5, same day, same machine), no measurable change on the better connection. The pictures drawn are identical, point for point, in the wood (six ways) and the Starlings (four ways).

**Tested on a phone:** the wood and the risers and fallers, on one iPhone. **Not tested:** Android phones, Firefox. The figures above come from Chromium with a software graphics chip. Starting the shaders is likely to cost different time there.

**What it would mean to keep.** About 200 dense lines that are ours to mend. It knows only what the scenes use today: one sun, one sky light, flat matt paper, linear fog, our own shaders. New kinds of light or model would need adding, or three.js back. It leaves out three.js's workarounds for particular phones, and skipping of things out of view.

**Middle way.** three.js with the unused parts cut out at build time: 116 kB, so little gained.

## Smoothness and sharpness (24 December 2026)

What was found on the live site, and what was changed. No real phone was measured: the timings come from Chromium with a software graphics chip.

- **Jagged leaves, flowers and birds.** Cut-outs were either there or not at each point. They now use the four samples per point that were already being drawn (`alphaToCoverage`), in the wood and on the lichens, beavers and butterflies.
- **Speckled shadows.** Five taps turned at random per point became four placed and weighed taps (nine for the risers and fallers, drawn once), so edges are smooth. Shadows thin out at the rim of the shadow picture instead of ending in a line.
- **Twitching shadows.** The sun crept along at every step (1.4 units), moving every shadow at once. It now keeps its place until it is about 3.6 degrees out, then the old shadows melt into the new over 0.9 s. The shadow picture is made over three drawings, half as often, and is smaller (1280 instead of 1536 points on phones).
- **A change of brightness when you stopped walking.** The still picture mixed the haze differently and was 2.9 levels in 255 lighter. Now 0.01.
- **Freezes in mid-walk.** Unpacking a file of drawings held the page up for 40 to 60 ms each (processor slowed 4 times); now 3 to 14 ms, unpacked away from the page (`unpacks` in `site/slowly.js` first checks that the browser does it properly). New stretches of wood go to the graphics chip a piece at a time. Freezes over 50 ms in a 20 s fast walk, two runs: 785 and 966 ms in total before, 138 and 149 ms after.
- **Soft paper close up.** The same strokes are drawn again 2 to 3 times finer, after the wood is up, so nobody waits for them.
- **Slow devices** (`pace` in `site/slowly.js`). Below about 48 pictures a second (it was 25) the drawing size drops a step at a time to 1. If that does not help, as in low power mode, it goes back to full. The wood is always at full size when you stand still. Standing still now runs at 60 a second, or 30 where the walk was slower than 48.

Cost: a whole walk took 128 ms a picture in software against 140 before (two runs of each). Start on a simulated slow phone, middle of 8: 3.4 s before and after. Engine 11.3 to about 12.2 kB as sent.

With three.js as the spare (`ren.fades` is not there) the old edges, haze and shadow steps are kept.

Tried and dropped: a second, finer grain laid over the paper in the shader. It cost about a quarter more per picture for little to see.
