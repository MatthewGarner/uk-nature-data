// Going from one scene to the next: the old scene becomes a page that lifts, curls over and away, with the new scene already underneath.
// When things are to be kept still it fades instead. The old scene is a single copied picture, so this costs little to draw.
import * as T from './three.min.js';

export function pageTurn(W) {
  const u = { old: { value: null }, uA: { value: 1 }, uK: { value: 0 }, uFlip: { value: 0 }, uFade: { value: 0 } }, size = new T.Vector2(), g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform sampler2D old; uniform float uA,uK,uFlip,uFade; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float n1(float x){ float i=floor(x),f=fract(x); f*=f*(3.-2.*f); return mix(h(vec2(i,3.)),h(vec2(i+1.,3.)),f); }
      vec3 pic(vec2 p){ vec2 q=clamp(vec2(p.x/uA,p.y),0.,1.); if(uFlip>.5)q.x=1.-q.x; return texture2D(old,q).rgb; }
      float past(vec2 p){ float e=.007*n1(p.x*38.+p.y*51.)+.003*n1(p.x*131.+p.y*117.); return max(max(p.x-uA,-p.x),max(p.y-1.,-p.y))+e; }      // how far beyond the page's torn edge
      void main(){
        if(uFade>.5){ float a=1.-uK; gl_FragColor=vec4(texture2D(old,v).rgb*a,a); return; }
        vec2 p=vec2((uFlip>.5?1.-v.x:v.x)*uA,v.y), n=normalize(vec2(1.,-.24)); float r=.17*min(1.,uA), hi=uA*n.x, lo=n.y, a=mix(hi+.01,lo-r-.02,uK), s=dot(p,n), d=s-a;
        vec3 cream=vec3(.965,.93,.858); float lift=smoothstep(0.,.08,uK);
        if(d<0.){                                                   // still flat, or under the part that has folded over
          vec2 q=p+n*(3.14159*r-2.*d); float o=past(q);
          if(o<0.){ vec3 c=mix(cream,pic(q),.07)*(1.-.05*h(floor(gl_FragCoord.xy*.5)))*(1.-.1*smoothstep(-.5*r,0.,d)); gl_FragColor=vec4(o>-.004?cream:c,1.); return; }
          gl_FragColor=vec4(pic(p)*(1.-lift*(.34*smoothstep(.09,0.,o)+.1*smoothstep(-r,0.,d))),1.); return; }
        if(d<r){ float t=asin(d/r); vec2 q=p+n*((3.14159-t)*r-d), k=p+n*(t*r-d); float x=d/r;
          if(past(q)<0.){ vec3 c=mix(cream,pic(q),.07)*(1.-.05*h(floor(gl_FragCoord.xy*.5)))*(.9+.13*x*(1.-x)*4.-.42*x*x*x); gl_FragColor=vec4(c,1.); return; }
          if(past(k)<0.){ gl_FragColor=vec4(pic(k)*(1.-.45*x*x),1.); return; } }
        float dark=.42*lift*exp(-max(0.,d-r*.6)/(r*.75)); gl_FragColor=vec4(0.,0.,0.,dark);
      }` }));
  m.frustumCulled = false; m.renderOrder = 20; m.visible = false; W.stage.add(m);
  let tex = null, k = 0, fade = false;
  return {
    get on() { return m.visible },
    // call straight after a drawing, while it is still on the canvas
    keep(dir, still) { W.ren.getDrawingBufferSize(size); tex?.dispose(); tex = new T.FramebufferTexture(size.x, size.y); W.ren.copyFramebufferToTexture(tex); u.old.value = tex; u.uA.value = size.x / size.y; u.uFlip.value = dir < 0 ? 1 : 0; u.uFade.value = still ? 1 : 0; fade = still; k = u.uK.value = 0; m.visible = true },
    step(dt) { k += dt / (fade ? .5 : 1.25); u.uK.value = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); if (k >= 1) this.end() },
    end() { m.visible = false; tex?.dispose(); tex = u.old.value = null }
  };
}
