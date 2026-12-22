// Renderer that blends many slightly different pictures into one: smooth edges, soft shadows, lens blur and motion blur.
import * as THREE from 'three';
const quad = (frag, uniforms, extra = {}) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra }), s = new THREE.Scene(), k = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); k.frustumCulled = false; s.add(k); return { s, m }; };
const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const halton = (t, b) => { let f = 1, x = 0; while (t > 0) { f /= b; x += f * (t % b); t = Math.floor(t / b); } return x; };

export class Film {
  constructor(w, h) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, alpha: true }); r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; document.body.append(r.domElement);
    const f = { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, hf = { ...f, type: THREE.HalfFloatType };
    r.getContext().getExtension('EXT_float_blend'); r.getContext().getExtension('OES_texture_float_linear');
    this.one = new THREE.WebGLRenderTarget(4, 4, hf); this.sum = new THREE.WebGLRenderTarget(4, 4, { ...f, depthBuffer: false }); this.b = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...hf, depthBuffer: false }));
    this.add = quad('uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,v);c.rgb=min(c.rgb,vec3(9.));gl_FragColor=c*k;}', { t: { value: null }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    this.br = quad('uniform sampler2D t;uniform float a;void main(){vec3 c=texture2D(t,v).rgb;gl_FragColor=vec4(max(c-a,0.),1.);}', { t: { value: null }, a: { value: .95 } });
    this.bl = quad('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);c+=texture2D(t,v+d*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    // filmic curve that keeps strong colours from washing out
    this.out = quad(`uniform sampler2D t,b;uniform float ex,glow,vig;uniform vec3 lift,tint;uniform bool cut;
      vec3 curve(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec4 s=texture2D(t,v);vec3 c=s.rgb+texture2D(b,v).rgb*glow;c*=ex*tint;float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-4);vec3 n=curve(c*.72);vec3 k=clamp(c/l*curve(vec3(l*.72)).x,0.,1.);c=mix(n,k,.22);
      c=mix(lift,vec3(1.),c);vec2 q=(v-.5)*vec2(1.,.9);c*=1.-vig*smoothstep(.25,.75,length(q));
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,cut?clamp(s.a,0.,1.):1.);}`,
      { t: { value: null }, b: { value: null }, ex: { value: 1 }, glow: { value: .5 }, vig: { value: .35 }, lift: { value: new THREE.Color(0, 0, 0) }, tint: { value: new THREE.Color(1, 1, 1) }, cut: { value: false } });
    this.size(w, h);
  }
  size(w, h) { this.w = w; this.h = h; this.r.setSize(w, h); this.one.setSize(w, h); this.sum.setSize(w, h); this.b.forEach(b => b.setSize(w >> 2, h >> 2)); }
  // n = pictures blended; tick(t) moves things while the shutter is open, t from -0.5 to 0.5
  shoot(scene, cam, { n = 24, lens = 0, focus = null, lights = [], soft = .25, tick, ex = 1, glow = .5, vig = .35, cut = false, lift = '#000000', tint = '#ffffff' } = {}) {
    const r = this.r, dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), L = lights.map(l => l.position.clone());
    r.setClearColor(0, 0); r.setRenderTarget(this.sum); r.clear();
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [2, 3, 5, 7].map(q => halton(i + 1, q));
      if (tick) tick((i + .5) / n - .5);
      const pos = cam.position.clone(), quat = cam.quaternion.clone();
      if (lens && focus) { dir.set(0, 0, -1).applyQuaternion(quat); right.set(1, 0, 0).applyQuaternion(quat); up.set(0, 1, 0).applyQuaternion(quat); const dist = focus.clone().sub(pos).dot(dir), rr = Math.sqrt(c) * lens, th = d * 6.283;
        cam.position.addScaledVector(right, Math.cos(th) * rr).addScaledVector(up, Math.sin(th) * rr); cam.up.copy(up); cam.lookAt(pos.clone().addScaledVector(dir, dist)); }
      cam.setViewOffset(this.w, this.h, a - .5, b - .5, this.w, this.h);
      lights.forEach((l, k) => l.position.set(L[k].x + (halton(i + 1 + k * 7, 5) - .5) * soft * 2, L[k].y + (halton(i + 1 + k * 7, 7) - .5) * soft, L[k].z + (halton(i + 1 + k * 7, 3) - .5) * soft * 2));
      r.setRenderTarget(this.one); r.clear(); r.render(scene, cam);
      this.add.m.uniforms.t.value = this.one.texture; this.add.m.uniforms.k.value = 1 / n; r.autoClear = false; r.setRenderTarget(this.sum); r.render(this.add.s, cam2); r.autoClear = true;
      cam.position.copy(pos); cam.quaternion.copy(quat); cam.up.set(0, 1, 0);
    }
    cam.clearViewOffset(); lights.forEach((l, k) => l.position.copy(L[k]));
    const pass = (o, t) => { r.setRenderTarget(t); r.render(o.s, cam2); };
    this.br.m.uniforms.t.value = this.sum.texture; pass(this.br, this.b[0]);
    for (const k of [1, 2.2]) for (const x of [1, 0]) { this.bl.m.uniforms.t.value = this.b[x ? 0 : 1].texture; this.bl.m.uniforms.d.value.set(x * k / (this.w >> 2), (1 - x) * k / (this.h >> 2)); pass(this.bl, this.b[x ? 1 : 0]); }
    const U = this.out.m.uniforms; U.t.value = this.sum.texture; U.b.value = this.b[0].texture; U.ex.value = ex; U.glow.value = glow; U.vig.value = vig; U.cut.value = cut; U.lift.value.set(lift); U.tint.value.set(tint); pass(this.out, null);
  }
  async save(to, quality = .8) { const b = await new Promise(r => this.r.domElement.toBlob(r, 'image/webp', quality)); await fetch('/save?to=' + encodeURIComponent(to), { method: 'POST', body: b }); return b.size; }
}
