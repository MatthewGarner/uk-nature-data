// The things that move: thousands of small folded birds, or a few hundred cut-out cards.
// Each has a fixed random rank and is shown while its rank is inside that year's number.
import * as T from './three.min.js';
import { dice } from './paper.js';

// ---- folded birds. Each corner: along the body, out along the wing, how far it rises on the wingbeat, and which colour (0 body, 1 wing, 2 mark)
const both = w => [...w, ...w.map(t => t.map(([x, y, z, c]) => [x, -y, z, c]))], small = [[[.62, 0, 0, 0], [-.62, .15, 0, 0], [-.62, -.15, 0, 0]], ...both([[[.34, .05, 0, 1], [-.2, 1, 1, 1], [-.2, .05, 0, 1]]])];
export const SHAPES = {
  small,
  finch: [...small, ...both([[[.12, .3, .3, 2], [-.14, .92, .9, 2], [-.1, .3, .3, 2]]])],
  kite: [[[.42, 0, 0, 2], [-.3, .09, 0, 0], [-.3, -.09, 0, 0]], [[-.25, 0, 0, 0], [-.82, .24, 0, 0], [-.6, 0, 0, 0]], [[-.25, 0, 0, 0], [-.6, 0, 0, 0], [-.82, -.24, 0, 0]], ...both([[[.2, .04, 0, 0], [.3, .52, .35, 1], [-.14, .05, 0, 0]], [[.3, .52, .35, 1], [-.08, .55, .35, 1], [-.14, .05, 0, 0]], [[.3, .52, .35, 2], [-.02, 1.12, .8, 1], [-.08, .55, .35, 1]]])],
  swift: [[[.46, 0, 0, 0], [-.4, .08, 0, 0], [-.4, -.08, 0, 0]], [[-.3, .05, 0, 0], [-.68, .13, 0, 0], [-.42, 0, 0, 0]], [[-.3, -.05, 0, 0], [-.42, 0, 0, 0], [-.68, -.13, 0, 0]], ...both([[[.26, .03, 0, 1], [.16, .5, .4, 1], [0, .04, 0, 1]], [[.16, .5, .4, 1], [-.5, 1.12, 1, 1], [-.02, .42, .35, 1]]])],
  curlew: [[[.5, 0, 0, 0], [-.55, .13, 0, 2], [-.55, -.13, 0, 2]], [[.46, .03, 0, 1], [.46, -.03, 0, 1], [1, 0, -.12, 1]], ...both([[[.3, .05, 0, 0], [.14, .6, .5, 1], [-.16, .06, 0, 0]], [[.14, .6, .5, 1], [-.3, 1.15, 1, 1], [-.16, .06, 0, 0]]])],
  dove: [[[.5, 0, 0, 0], [-.4, .13, 0, 0], [-.4, -.13, 0, 0]], [[-.35, 0, 0, 1], [-.85, .26, 0, 2], [-.85, -.26, 0, 2]], ...both([[[.3, .05, 0, 2], [-.12, 1, 1, 1], [-.24, .06, 0, 2]]])]
};
const PATHS = {
  // one great flock: birds stream round inside it, the tail follows the head, one end draws out thin
  flock: `float s=t*.21; vec3 b=q.xyz; b.xz=mat2(cos(s),sin(s),-sin(s),cos(s))*b.xz; float l=t-b.x*1.5, side=sin(t*.13+.6), neck=mix(1.,.34,smoothstep(-.15,1.05,b.x*side));
    p=b*vec3(1.+.16*sin(l*.31),(.62+.24*sin(l*.43+b.x*1.6))*neck,(.8+.15*sin(l*.29))*neck); float a=b.x*1.25*sin(t*.17+.4)+.5*sin(l*.37); p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
    p+=.17*sin(p.yzx*vec3(3.1,2.7,3.3)+l*vec3(.7,.5,.6)); p+=.075*sin(p.zxy*6.6+l*vec3(1.1,.9,1.2)); p+=.028*sin(p.yzx*15.+l*1.7);
    p=(p*mix(1.15,uTight,live)+vec3(.27*sin(.19*l),.2*sin(.27*l+1.),.3*sin(.23*l)))*uExt+uMid;`,
  // each bird circles on its own column of warm air
  soar: `float w=.2+.16*h1(q.w), a=t*w*(h1(q.w+3.)>.35?1.:-1.)+q.w*40., r=.9+1.7*h1(q.w+7.); p=uMid+q.xyz*uExt+vec3(cos(a)*r+.6*sin(t*.07+q.w*9.),.18*r*sin(a+1.)+.5*sin(t*.11+q.w*31.),sin(a)*r); p.y+=(1.-live)*4.;`,
  // small parties tearing round together
  race: `float g=floor(q.w*170.), T=t*(.42+.2*h1(g))+g*7.3; vec3 o=q.xyz*vec3(3.2,1.5,3.); T-=o.x*.05; p=uMid+uExt*vec3(sin(T*.83+g)*.8+.2*sin(T*2.1),(h1(g+5.)*2.-1.)*.72+.24*sin(T*1.31+g*2.),cos(T*.71+g*3.)*.8)+o+.12*sin(t*2.+q.w*vec3(300.,500.,700.));`,
  // long lines crossing slowly
  skein: `float g=floor(q.w*165.), i=fract(q.w*165.)-.5, v=(.5+.35*h1(g+2.))*(h1(g+9.)>.3?1.:-1.), W=uExt.x*2.5, x=mod(h1(g)*W+t*v,W)-W*.5, bend=mix(1.,-1.,step(0.,i)*step(.6,h1(g+4.)));
    p=uMid+vec3(clamp(x,-W*.5,W*.5)*.78-abs(i)*sign(v)*6.*h1(g+1.)-i*2.,(h1(g+5.)*2.-1.)*uExt.y+i*bend*(1.2+1.6*h1(g+6.))+.25*sin(t*.5+x*.4+g),(h1(g+8.)*2.-1.)*uExt.z)+.12*sin(q.w*vec3(900.,700.,500.)+t);`,
  // hopping between perches near a home place
  flit: `float T=t*(.1+.16*h1(q.w))+q.w*50., i=floor(T), f=smoothstep(.72,1.,fract(T)); vec3 A=vec3(h1(q.w+i),h1(q.w*3.+i),h1(q.w*5.+i))-.5, B=vec3(h1(q.w+i+1.),h1(q.w*3.+i+1.),h1(q.w*5.+i+1.))-.5; A*=.45+step(.8,h1(q.w*7.+i))*1.6; i+=1.; B*=.45+step(.8,h1(q.w*7.+i))*1.6;
    p=q.xyz+mix(A,B,f)*uExt; p.y+=(sin(f*3.14159)*.9+.13*sin(f*18.85))*length((B-A)*uExt)*.45; fold=1.-smoothstep(0.,.12,f)*(1.-smoothstep(.88,1.,f)); vec3 D=(1.-live)*vec3((h1(q.w)-.5)*6.,5.,0.); p+=D; fold*=live;`
};
const GL = path => `
  uniform float uT,uLive,uTight,uEdge; uniform vec3 uExt,uMid;
  float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
  float alive(float rank){ return uLive>.9995?1.:1.-smoothstep(uLive-uEdge,uLive+uEdge,rank); }
  vec3 where(vec4 q,float t,float live,out float fold){ vec3 p; fold=0.; ${PATHS[path]} return p; }
  void place(vec4 q,float rank,out vec4 A,out vec4 F){ float live=alive(rank),fold,g; vec3 p=where(q,uT,live,fold),d=where(q,uT+.07,live,g)-p; float L=length(d); vec3 rest=vec3(h1(q.w*9.)>.5?1.:-1.,.35,.1); A=vec4(p,live); F=vec4(L>2e-3?d/L:rest/length(rest),fold); }`;
const tri = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g };

export function birds(W, { n, path, shape, size, colours, homes, flap = 1, glide = 0, haze = '#855462', seed = 1970 }) {
  const u = { uT: { value: 0 }, uLive: { value: 1 }, uTight: { value: 1 }, uEdge: { value: .01 }, uGhost: { value: 0 }, uStart: { value: 2 }, uExt: { value: new T.Vector3(1, 1, 1) }, uMid: { value: new T.Vector3() }, uSize: { value: size }, uC: { value: colours.map(c => new T.Color()) }, uHaze: { value: new T.Color() } };
  const raw = c => { const v = parseInt(c.slice(1), 16); return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255] }; u.uC.value.forEach((c, i) => [c.r, c.g, c.b] = raw(colours[i])); [u.uHaze.value.r, u.uHaze.value.g, u.uHaze.value.b] = raw(haze);
  const geo = new T.InstancedBufferGeometry(), v = SHAPES[shape].flat(), r = dice(seed), q = new Float32Array(n * 4), rank = new Float32Array(n);
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(v.flatMap(p => p.slice(0, 3))), 3)); geo.setAttribute('tone', new T.BufferAttribute(new Float32Array(v.map(p => p[3])), 1));
  for (let i = 0; i < n; i++) {
    let a, b, c, d; do { a = r() * 2 - 1; b = r() * 2 - 1; c = r() * 2 - 1; d = a * a + b * b + c * c } while (d > 1 || d < 1e-4);
    if (homes) { const h = homes(r, i); q.set([h[0], h[1], h[2], r()], i * 4) } else if (path === 'soar') q.set([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, r()], i * 4); else { const k = Math.pow(d, .12) * (i % 40 ? 1 : 1 + r() * .22); q.set([a * k, b * k, c * k, r()], i * 4) }
    rank[i] = (i + .5) / n;
  }
  geo.setAttribute('q', new T.InstancedBufferAttribute(q, 4)); geo.setAttribute('rank', new T.InstancedBufferAttribute(rank, 1)); geo.instanceCount = n;
  // Each bird's place is worked out once a frame, one pixel per bird, and its corners look it up.
  // Where a device can't draw to such a picture, every corner works it out for itself: slower, same result.
  const S = Math.ceil(Math.sqrt(n)), once = !!W.ren.extensions.get('EXT_color_buffer_float') && W.ren.capabilities.maxVertexTextures > 1; let sim = () => { }, bin = [];
  if (once) {
    const data = new Float32Array(S * S * 4); data.set(q); const seeds = new T.DataTexture(data, S, S, T.RGBAFormat, T.FloatType); seeds.needsUpdate = true;
    const to = new T.WebGLRenderTarget(S, S, { count: 2, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    const m = new T.Mesh(tri(), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { ...u, seeds: { value: seeds } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D seeds; layout(location=0) out vec4 A; layout(location=1) out vec4 F; ${GL(path)}
        void main(){ ivec2 c=ivec2(gl_FragCoord.xy); place(texelFetch(seeds,c,0),(float(c.y*${S}+c.x)+.5)/${n}.,A,F); }` }));
    m.frustumCulled = false; const s = new T.Scene(); s.add(m); u.tA = { value: to.textures[0] }; u.tF = { value: to.textures[1] }; bin = [seeds, to, m.geometry, m.material];
    sim = () => { W.ren.setRenderTarget(to); W.ren.render(s, W.cam); W.ren.setRenderTarget(null) };
  }
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: u, side: T.DoubleSide, transparent: true, blending: T.NoBlending,
    vertexShader: `uniform float uGhost,uSize,uStart; uniform vec3 uC[3]; attribute vec4 q; attribute float rank,tone; varying float vLit,vGhost,vFar; varying vec3 vC; ${GL(path)} ${once ? 'uniform highp sampler2D tA,tF;' : ''}
      void main(){
        vec4 A,F; ${once ? `ivec2 c=ivec2(gl_InstanceID%${S},gl_InstanceID/${S}); A=texelFetch(tA,c,0); F=texelFetch(tF,c,0);` : 'place(q,rank,A,F);'}
        float live=A.w,fresh=step(uStart,rank)*uGhost,lost=uStart>1.5?uGhost*.92:0.,size=uSize*max(live,lost); vLit=0.;vGhost=0.;vFar=0.;vC=uC[0];
        if(size<uSize*.03){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=F.xyz,r=vec3(-f.z,0.,f.x); float rl=length(r); r=rl>1e-3?r/rl:vec3(0.,0.,1.); vec3 up=cross(r,f);
        float wave=sin(dot(q.xyz,vec3(3.2,1.7,2.1))-uT*1.5), roll=${path === 'flock' ? '1.15*wave*abs(wave)+(q.w-.5)*.7' : path === 'flit' ? 'mix((q.w-.5)*1.6+.6,1.45,F.w)' : '.75+.55*sin(q.w*70.+uT*.4)'};
        vec3 r2=r*cos(roll)+up*sin(roll),u2=up*cos(roll)-r*sin(roll);
        float g=smoothstep(-.3,.5,sin(uT*1.1+q.w*40.)+${(-glide).toFixed(2)}), beat=mix(.3,.2+.6*sin(uT*${(17 * flap).toFixed(1)}+q.w*60.),g)*(1.-F.w), lift=-.13*g*(1.-F.w)*sin(uT*${(17 * flap).toFixed(1)}+q.w*60.);      // the body sinks as the wings rise
        vec3 v=position; v.x-=F.w*abs(v.y)*.35; v.y*=1.-F.w*.8;
        vec3 w=A.xyz+(f*v.x+r2*v.y+u2*(v.z*beat+lift))*size*(.85+.3*q.w); gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
        vec3 k=u2+r2*sign(position.y)*beat*.7; k/=length(k); vLit=abs(k.z)*.5+max(k.y,0.)*.5; vGhost=max(1.-live,fresh); vFar=clamp((uMid.z+uExt.z-A.z)/(uExt.z*2.4),0.,1.);
        vC=tone<.5?uC[0]:tone<1.5?uC[1]:uC[2];
      }`,
    fragmentShader: `uniform vec3 uHaze; varying float vLit,vGhost,vFar; varying vec3 vC;
      void main(){ vec3 c=vC*(.82+.36*vLit)+.09*vLit; c=mix(c,uHaze,vFar*vFar*${path === 'flock' ? '.8' : '.45'}); c=mix(c,vec3(1.,.965,.88)*(.86+.14*vLit),smoothstep(.02,.35,vGhost)); gl_FragColor=vec4(c,1.); }`
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return { mesh, u, step(t, lv, ghost, start) { u.uT.value = t; u.uLive.value = lv; u.uEdge.value = Math.min(.012, Math.max(lv * .06, .6 / n)); u.uTight.value = Math.pow(lv, .22); u.uGhost.value = ghost; u.uStart.value = start ?? 2; geo.instanceCount = ghost > .01 && start == null ? n : Math.min(n, Math.ceil(n * (lv + u.uEdge.value)) + 1); sim() }, free() { [geo, mesh.material, ...bin].forEach(b => b.dispose()) } };
}

// ---- cut-out cards: butterflies, beavers, lichens. homes gives [x, y, z, turn, width] for each
export function cards(W, { n, img, ratio, homes, kind, tint = '#ffffff', seed = 5, wake }) {
  const geo = new T.InstancedBufferGeometry(), r = dice(seed), h = new Float32Array(n * 4), e = new Float32Array(n * 3), base = kind === 'swim' ? 0 : -.5;
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, base, 0, 0, base, 0, 0, base + 1, 0, -.5, base + 1, 0, .5, base, 0, .5, base + 1, 0]), 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, .5, 0, .5, 1, 0, 1, 1, 0, 1, 1]), 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]);
  for (let i = 0; i < n; i++) { const p = homes(r, i, n); h.set(p.slice(0, 4), i * 4); e.set([p[4], (i + .5) / n, r()], i * 3) }
  geo.setAttribute('h', new T.InstancedBufferAttribute(h, 4)); geo.setAttribute('e', new T.InstancedBufferAttribute(e, 3)); geo.instanceCount = n;
  const u = { uT: { value: 0 }, uLive: { value: 1 }, uGhost: { value: 0 }, uStart: { value: 2 }, map: { value: null }, uTint: { value: new T.Vector3(...[1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16) / 255)) } };
  const load = typeof img === 'string' ? new T.TextureLoader().load(img, wake) : img; load.generateMipmaps = true; load.anisotropy = 4; u.map.value = load;
  const make = shade => { const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: !shade, blending: shade ? T.NormalBlending : T.NoBlending, alphaToCoverage: !shade && !!W.ren.fades,
    vertexShader: `uniform float uT,uLive,uGhost,uStart; attribute vec4 h; attribute vec3 e; varying vec2 v; varying float vLit,vGhost;
      void main(){ float live=uLive>.9995?1.:1.-smoothstep(uLive-.02,uLive+.02,e.y),lost=uStart>1.5?uGhost*.9:0.,s=e.x*max(live,lost); v=uv; vLit=1.; vGhost=max(1.-live,step(uStart,e.y)*uGhost); if(s<e.x*.03){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 p=vec3(position.x,position.y*${ratio.toFixed(3)},0.)*s; float a=h.w; vec3 o=h.xyz;
        ${kind === 'flutter' ? `float t=uT*(.5+.3*e.z)+e.z*90.; float rest=smoothstep(.55,.8,sin(t*.7)); float fl=mix(.15+1.05*(.5+.5*sin(uT*(13.+5.*e.z)+e.z*50.)),.25+.2*sin(uT*1.3+e.z*9.),rest); vLit=.72+.28*cos(fl); p=vec3(p.x*cos(fl),p.y,abs(p.x)*sin(fl)); o+=(1.-rest*.6)*vec3(1.5*sin(t*1.1)+.5*sin(t*3.1),.9*abs(sin(t*1.7))+.35*sin(t*4.3),.4*sin(t*.9)); o.y+=(1.-live)*2.5; a+=.5*sin(t*1.3);` : ''}
        ${kind === 'swim' ? `a+=.035*sin(uT*.9+e.z*30.); o.x+=.12*sin(uT*.25+e.z*20.); if(e.z>.5)p.x=-p.x;` : ''}
        p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; ${shade ? 'p.xy+=vec2(.07,-.1)*e.x; p.z-=.012;' : ''} gl_Position=projectionMatrix*viewMatrix*vec4(o+p,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uTint; varying vec2 v; varying float vLit,vGhost; void main(){ vec4 c=texture2D(map,v); float a=clamp((c.a-.4)/max(fwidth(c.a),1e-4)+.5,0.,1.); if(a==0.)discard; ${shade ? 'gl_FragColor=vec4(.12,.06,.05,.34*a);' : `vec3 k=c.rgb*uTint*vLit; float g=dot(k,vec3(.3,.6,.1)); k=mix(k,vec3(1.,.965,.88)*(.72+.28*g),smoothstep(.05,.5,vGhost)*.85); gl_FragColor=vec4(k,${W.ren.fades ? 'a' : '1.'});`} }` }));
    m.frustumCulled = false; m.renderOrder = shade ? 4 : 5; return m };
  const g = new T.Group(); if (kind === 'still') g.add(make(true)); g.add(make(false));
  return { mesh: g, u, step(t, lv, ghost, start) { u.uT.value = t; u.uLive.value = lv; u.uGhost.value = ghost; u.uStart.value = start ?? 2 }, free() { geo.dispose(); g.children.forEach(m => m.material.dispose()); load.dispose() } };
}
