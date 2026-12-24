// The renderer for the wood. While you move, everything is drawn. When you stand still the wood is drawn once into a picture that remembers
// how far away each thing is, and after that only the birds, butterflies and falling leaves are drawn, in front of that picture or behind it.
import * as T from './three.min.js';
import { path, WALK } from './wood.js';

export function makeStage(canvas) {
  const ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.shadowMap.autoUpdate = false; ren.autoClear = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .25, 95), hemi = new T.HemisphereLight('#fff', '#aaa', 2), sun = new T.DirectionalLight('#fff', 2.1), s = sun.shadow; sun.castShadow = true;
  const q = Math.min(innerWidth, innerHeight) < 600 ? 1280 : 1792; s.mapSize.set(q, q); Object.assign(s.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 85 }); s.radius = 3; s.bias = -.0006; s.normalBias = .03; hemi.layers.enableAll(); sun.layers.enableAll(); scene.add(hemi, sun, sun.target);
  let held = null, quad = null, fresh = false, w = 0, h = 0; const v = new T.Vector3(), px = new T.Vector2();
  const hold = () => {
    if (held) return;
    const seen = !!ren.fades;      // our own engine can keep the picture just as the canvas shows it, so nothing changes in brightness when you stop
    held = new T.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: seen ? '' : T.SRGBColorSpace, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(4, 4) }); held.asSeen = seen;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    quad = new T.Scene(); const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { t: { value: held.texture }, d: { value: held.depthTexture } }, depthFunc: 1, blending: T.NoBlending, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D t; uniform highp sampler2D d; varying vec2 v; void main(){ vec3 k=texture2D(t,v).rgb; ${seen ? '' : `k=mix(k*12.92,1.055*pow(k,vec3(1./2.4))-.055,step(.0031308,k));`} gl_FragColor=vec4(k,1.); gl_FragDepth=texture2D(d,v).r; }` })); m.frustumCulled = false; quad.add(m);
  };
  const W = {
    ren, scene, cam, hemi, sun, back: new T.Color('#fff'),
    size(a, b, ratio) { w = a; h = b; fresh = false; ren.setPixelRatio(Math.min(ratio, Math.sqrt(3.6e6 / (w * h)))); ren.setSize(w, h, false); const A = w / h; cam.aspect = A; cam.fov = A < 1 ? 58 : 44; cam.updateProjectionMatrix() },
    aim(z, look, sway) { const x = path(z); cam.position.set(x, 1.55 + sway, z); cam.lookAt(path(z - 8) + Math.sin(look) * 8, 1.55 + (cam.aspect < 1 ? .55 : .75), z - Math.cos(look) * 8) },
    at(n) { v.set(n.x, n.y, n.z).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] },
    full() { fresh = false; cam.layers.enableAll(); ren.setClearColor(W.back, 1); ren.clear(); ren.render(scene, cam) },
    stale() { fresh = false },
    async compile() { hold(); cam.layers.enableAll(); const a = ren.compileAsync(scene, cam); ren.setRenderTarget(held); const b = ren.compileAsync(scene, cam); ren.setRenderTarget(null); const c = ren.compileAsync(quad, cam); await a; await b; await c },      // both kinds of drawing need their own shaders; get them ready without holding up the page
    // the still wood with its moving things on top
    idle() {
      if (!fresh) {
        hold();
        ren.getDrawingBufferSize(px); if (held.width !== px.x || held.height !== px.y) held.setSize(px.x, px.y);
        ren.setRenderTarget(held); ren.setClearColor(W.back, 1); ren.clear(); cam.layers.set(0); ren.render(scene, cam); ren.setRenderTarget(null); fresh = true;
      }
      ren.clear(); cam.layers.enableAll(); ren.render(quad, cam); cam.layers.set(WALK); ren.render(scene, cam); cam.layers.enableAll();
    }
  };
  return W;
}
