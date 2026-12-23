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

**Tested on a phone:** the wood, once, on an iPhone (looked at in stills from a screen recording: nothing missing). **Not tested:** the risers and fallers on an iPhone, Android phones, Firefox. The figures above come from Chromium with a software graphics chip. Starting the shaders is likely to cost different time there.

**What it would mean to keep.** About 200 dense lines that are ours to mend. It knows only what the scenes use today: one sun, one sky light, flat matt paper, linear fog, our own shaders. New kinds of light or model would need adding, or three.js back. It leaves out three.js's workarounds for particular phones, and skipping of things out of view.

**Middle way.** three.js with the unused parts cut out at build time: 116 kB, so little gained.
