// Places the bike is filmed in: studio, garage, tunnel and the bridge at dusk.
import * as THREE from 'three';
import { rod, plate, weld } from './shapes.js';
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const glowBox = (scene, x, y, z, w, h, d, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: C(c, k), side: THREE.DoubleSide, fog: false })); m.position.set(x, y, z); scene.add(m); return m; };
const tex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const grain = (c, w, h, n, a, r = rnd(7)) => { for (let i = 0; i < n; i++) { const v = r() * 255 | 0, s = .6 + r() * 2.2; c.fillStyle = `rgba(${v},${v},${v},${a * r()})`; c.fillRect(r() * w, r() * h, s, s); } };
const cloudy = (c, w, h, n, col, r = rnd(11)) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 150; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } } };

// Light the paint "sees" in its reflections
export function envMap(r, build) { const s = new THREE.Scene(); build(s); const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .012, .1, 600).texture; p.dispose(); return t; }
const shellOf = (s, c) => s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide })));
// soft dark patches where the tyres and the belly meet the ground
export const contact = (k = 1) => { const t = tex(256, 128, (c, w, h) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.translate(w / 2, h / 2); c.scale(2, 1); c.fillStyle = g; c.fillRect(-64, -64, 128, 128); }), g = new THREE.Group(); for (const [x, w, d, a] of [[.715, .46, .2, .95], [-.715, .5, .28, .95], [0, 2.3, .85, .62]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: a * k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, 0); m.renderOrder = 3; g.add(m); } return g; };
export const studioEnv = (r, o = {}) => envMap(r, s => {
  shellOf(s, o.wall ?? '#2b2f33');
  glowBox(s, 0, 7, 0, 9, .1, 1.3, '#ffffff', 9); glowBox(s, 0, 6, 5, 9, .1, .8, '#ffffff', 6); glowBox(s, 0, 6, -5, 9, .1, .8, '#ffffff', 6);
  glowBox(s, 9, 3, 4, .1, 5, 2, '#ffffff', 5); glowBox(s, -9, 3, -4, .1, 5, 2, '#ffffff', 5); glowBox(s, 0, -3, 0, 60, .1, 60, o.floor ?? '#22262a', 1);
});
export const garageEnv = r => envMap(r, s => {
  shellOf(s, '#0b1113'); glowBox(s, 0, 3.4, .9, 7, .05, .22, '#eaf6ff', 34); glowBox(s, 0, 3.4, -1.3, 7, .05, .22, '#eaf6ff', 30);
  glowBox(s, 0, 1.6, -5, 11, 3, .1, '#2d5e66', 1.5); glowBox(s, -6, 1.8, 0, .1, 2.6, 4, '#d98a38', 1.3); glowBox(s, 5, 1.6, 4, .1, 2.6, 1.4, '#cfeef8', 4); glowBox(s, 0, .9, 6, 9, .35, .1, '#cfeef8', 2.6); glowBox(s, 0, -1.2, 0, 40, .1, 40, '#0d1213', 1);
});
export const tunnelEnv = r => envMap(r, s => {
  shellOf(s, '#0f1b1e'); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; for (const z of [2.6, -2.6]) { const m = glowBox(s, Math.cos(a) * 5, Math.sin(a) * 5, z, 1.7, .12, .5, '#e9fbff', 20); m.rotation.z = a + Math.PI / 2; } }
  for (const z of [6, -6]) glowBox(s, 0, .6, z, 40, .5, .1, '#f0a53a', 1.6);
});

const wallMat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: .8, side: THREE.DoubleSide, ...o });

export function garage() {
  const g = new THREE.Group(), glow = new THREE.Group(); g.add(glow);
  const floorTex = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#4a5153'; c.fillRect(0, 0, w, h); cloudy(c, w, h, 40, 'rgba(20,26,28,.09)'); cloudy(c, w, h, 30, 'rgba(190,205,205,.05)', rnd(5)); grain(c, w, h, 24000, .12); c.strokeStyle = 'rgba(8,10,11,.85)'; c.lineWidth = 4; c.strokeRect(0, 0, w, h); });
  floorTex.repeat.set(5, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .34, metalness: .1, transparent: true, opacity: .8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  // painted bay
  const bay = new THREE.MeshStandardMaterial({ color: '#d79a10', roughness: .6, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const z of [1.15, -1.15]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .07), bay); l.rotation.x = -Math.PI / 2; l.position.set(0, .003, z); l.receiveShadow = true; g.add(l); }
  { const l = new THREE.Mesh(new THREE.PlaneGeometry(.07, 2.37), bay); l.rotation.x = -Math.PI / 2; l.position.set(-2.3, .003, 0); l.receiveShadow = true; g.add(l); }
  // block walls
  const block = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#39474a'; c.fillRect(0, 0, w, h); const r = rnd(3); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 58 + r() * 14 | 0; c.fillStyle = `rgb(${v - 8},${v + 8},${v + 11})`; c.fillRect(x * 256 + (y % 2 ? 128 : 0) + 3, y * 128 + 3, 250, 122); } cloudy(c, w, h, 14, 'rgba(8,14,16,.1)'); grain(c, w, h, 16000, .08); });
  const wall = (w, h, x, y, z, ry) => { const t = block.clone(); t.repeat.set(w / 2.4, h / 2.4); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat(t)); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); };
  wall(14, 4, -.8, 2, -4, 0); wall(14, 4, -.8, 2, 4.6, Math.PI); wall(8.6, 4, -7, 2, .3, Math.PI / 2); wall(2.4, 4, 6, 2, -3.2, -Math.PI / 2); wall(2.8, 4, 6, 2, 3.4, -Math.PI / 2);
  const dark = new THREE.MeshStandardMaterial({ color: '#15191b', roughness: .6, metalness: .4 }), steel = new THREE.MeshStandardMaterial({ color: '#7d868a', roughness: .35, metalness: 1 }), box = (x, y, z, w, h, d, m = dark, ry = 0) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.rotation.y = ry; k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  { const c = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshStandardMaterial({ color: '#12181a', roughness: 1 })); c.rotation.x = Math.PI / 2; c.position.set(-.8, 4, .3); g.add(c); for (let x = -6; x < 6; x += 2) box(x, 3.86, .3, .14, .26, 8.8); }
  // strip lights
  for (const z of [.9, -1.3]) { glowBox(glow, 0, 3.4, z, 6.6, .05, .1, '#eaf6ff', 7); box(0, 3.46, z, 6.8, .07, .2); }
  // workbench, tool board, drawers, tyres
  box(-1.2, .88, -3.55, 5.2, .07, .75, new THREE.MeshStandardMaterial({ color: '#6d4a2a', roughness: .6 })); for (const x of [-3.6, -1.3, 1.2]) box(x, .43, -3.55, .08, .86, .6);
  box(-1.2, 1.95, -3.94, 5, 1.4, .04, new THREE.MeshStandardMaterial({ color: '#1f5055', roughness: .75 }));
  const r = rnd(42); for (let i = 0; i < 26; i++) { const x = -3.4 + i * .175, L = .18 + r() * .42; box(x, 2.45 - L / 2, -3.89, .028 + r() * .02, L, .025, steel); if (r() > .45) box(x, 2.45 - L, -3.88, .075, .05, .03, steel); if (r() > .6) box(x, 1.6, -3.88, .05, .16 + r() * .12, .035, new THREE.MeshStandardMaterial({ color: '#c98a12', roughness: .5 })); }
  const red = new THREE.MeshPhysicalMaterial({ color: '#8f1d14', roughness: .35, clearcoat: 1 }); box(2.35, .55, -3.45, 1, 1.1, .6, red); for (let i = 0; i < 5; i++) { box(2.35, .17 + i * .2, -3.14, .92, .17, .02, red); box(2.35, .22 + i * .2, -3.12, .7, .02, .03, steel); }
  const tyre = new THREE.TorusGeometry(.24, .085, 18, 48); for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(tyre, new THREE.MeshStandardMaterial({ color: '#0d0e0f', roughness: .85 })); t.rotation.x = Math.PI / 2; t.position.set(4.1 + (i % 2) * .02, .09 + i * .165, -3.3); t.castShadow = t.receiveShadow = true; g.add(t); }
  for (let i = 0; i < 3; i++) box(-5.6, .3 + i * .56, -3.3, .8 - i * .06, .5, .7, new THREE.MeshStandardMaterial({ color: ['#30383b', '#4a3b28', '#263034'][i], roughness: .8 }), i * .08);
  // warm lamp on the bench
  { const p = new THREE.PointLight('#ffae55', 9, 8, 2); p.position.set(-3, 1.5, -3.2); g.add(p); const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), new THREE.MeshBasicMaterial({ color: C('#ffb765', 6) })); b.position.copy(p.position); g.add(b); g.add(new THREE.Mesh(rod([-3, .9, -3.3], [-3, 1.55, -3.3], .012), dark)); const s = new THREE.Mesh(new THREE.ConeGeometry(.13, .14, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#d79a10', side: THREE.DoubleSide, roughness: .5 })); s.position.set(-3, 1.58, -3.2); g.add(s); }
  for (const [x, z, k] of [[-2.4, -2.5, 11], [3.4, -2.3, 11]]) { const p = new THREE.PointLight('#d3efff', k, 9, 1.6); p.position.set(x, 3.3, z); g.add(p); }   // strip light spilling on the walls
  // roller shutter that lifts
  const door = new THREE.Group(), slat = new THREE.MeshStandardMaterial({ color: '#7b8688', roughness: .42, metalness: .75 }); for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, 4, 14, 1, false, Math.PI / 2, Math.PI), slat); s.rotation.x = Math.PI / 2; s.rotation.y = Math.PI; s.scale.x = .55; s.position.set(0, .07 + i * .134, 0); s.castShadow = s.receiveShadow = true; door.add(s); }
  door.position.set(6, 0, 0); g.add(door); box(5.96, 3.75, 0, .5, .55, 4.4); for (const z of [2.05, -2.05]) box(5.95, 1.9, z, .16, 3.8, .12);
  weld(g, [glow, door]); weld(door);
  g.userData = { glow, door, open(t) { door.position.y = t * 3.5; } };
  return g;
}

export function tunnel(len = 288) {
  const g = new THREE.Group(), glow = new THREE.Group(); g.add(glow);
  const prof = []; for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40; prof.push([Math.cos(a) * 5.4, 1.2 + Math.sin(a) * 4]); } prof.unshift([5.4, 0]); prof.push([-5.4, 0]);
  const t = tex(1024, 1024, (c, w, h) => { c.fillStyle = '#56696c'; c.fillRect(0, 0, w, h); const r = rnd(8); for (let x = 0; x < 4; x++) for (let y = 0; y < 10; y++) { const v = 88 + r() * 16 | 0; c.fillStyle = `rgb(${v - 14},${v + 6},${v + 9})`; c.fillRect(x * 256 + 3, y * 102.4 + 2, 250, 98); } cloudy(c, w, h, 26, 'rgba(10,18,20,.3)'); grain(c, w, h, 14000, .1); for (const y of [.1, .9]) { c.fillStyle = '#d8980f'; c.fillRect(0, h * y - 9, w, 18); } });
  const pos = [], uv = [], idx = [], n = prof.length; let acc = 0; for (let j = 0; j < n; j++) { if (j) acc += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]); for (const x of [0, len]) { pos.push(x, prof[j][1], prof[j][0]); uv.push(x / 8, acc / 16.4); } } for (let j = 0; j < n - 1; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  // the lamps' light on the walls is painted in: brighter bands near every lamp
  const band = tex(256, 8, (c, w) => { for (let x = 0; x < w; x++) { const d = Math.abs(x / w - .5) * 2, v = 60 + 195 * Math.exp(-d * d * 2) | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, 0, 1, 8); } });
  const wall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: C('#cfeef2', .62), lightMap: band, lightMapIntensity: 1.9 })); geo.setAttribute('uv1', geo.attributes.uv); wall.material.lightMap.channel = 0; g.add(wall);
  const ribs = new THREE.InstancedMesh(new THREE.TorusGeometry(5.35, .11, 6, 40, Math.PI), new THREE.MeshBasicMaterial({ color: '#182427' }), len / 8), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)); for (let i = 0; i < len / 8; i++) ribs.setMatrixAt(i, M.compose(new THREE.Vector3(i * 8, 1.2, 0), Q, new THREE.Vector3(1, .745, 1))); g.add(ribs);
  for (const z of [2.7, -2.7]) { const L = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, .07, .3), new THREE.MeshBasicMaterial({ color: C('#e6fbff', 8), fog: false }), len / 8); for (let i = 0; i < len / 8; i++) L.setMatrixAt(i, M.makeTranslation(i * 8 + 4, 4.58, z)); L.frustumCulled = false; glow.add(L); }
  ribs.frustumCulled = false;
  const roadT = roadTex('#2b3133'); roadT.repeat.set(len / 8, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 10.8), new THREE.MeshStandardMaterial({ map: roadT, roughness: .42, transparent: true, opacity: .8, envMapIntensity: .5 })); road.rotation.x = -Math.PI / 2; road.position.set(len / 2, 0, 0); road.receiveShadow = true; g.add(road);
  for (const z of [4.7, -4.7]) { const k = new THREE.Mesh(new THREE.BoxGeometry(len, .22, 1.3), new THREE.MeshStandardMaterial({ color: '#5d6b6d', roughness: .85, envMapIntensity: .7 })); k.position.set(len / 2, .11, z); k.receiveShadow = true; g.add(k); }
  g.userData = { glow, road }; return g;
}
const roadTex = base => tex(1024, 1024, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); cloudy(c, w, h, 30, 'rgba(0,0,0,.18)'); cloudy(c, w, h, 24, 'rgba(210,220,220,.05)', rnd(6)); grain(c, w, h, 52000, .2); c.fillStyle = 'rgba(232,232,222,.88)'; for (const y of [.36, .64]) c.fillRect(w * .1, h * y - 6, w * .42, 12); c.fillStyle = 'rgba(222,160,20,.92)'; for (const y of [.13, .87]) c.fillRect(0, h * y - 6, w, 12); });

// ---- dusk over the lagoon
export const SUN = new THREE.Vector3(.93, .085, -.36).normalize();
const skyGLSL = `
  float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
  vec3 sky(vec3 d,vec3 sun){float y=max(d.y,0.),s=max(dot(d,sun),0.);
    vec3 c=mix(vec3(1.02,.47,.17),vec3(.78,.36,.27),smoothstep(0.,.1,y));c=mix(c,vec3(.19,.24,.3),smoothstep(.06,.36,y));c=mix(c,vec3(.022,.06,.085),smoothstep(.28,.95,y));
    c=mix(c*vec3(.45,.5,.62),c,smoothstep(-.9,.9,dot(normalize(d.xz),normalize(sun.xz))));
    vec2 q=d.xz/(y+.12);float cl=smoothstep(.46,.8,fb(q*vec2(.55,1.5)+3.))*smoothstep(.02,.16,y)*(1.-smoothstep(.5,.95,y));
    c=mix(c,mix(vec3(.2,.17,.21),vec3(1.5,.62,.24),pow(s,3.)*.9+.1),cl*.72);
    c+=vec3(1.3,.55,.16)*pow(s,14.)*.55+vec3(1.6,.95,.45)*pow(s,120.)*.9;c+=vec3(9.,6.2,3.2)*smoothstep(.99955,.9998,s);return c;}`;
export const skyMesh = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: skyGLSL + 'varying vec3 d;uniform vec3 sun;void main(){gl_FragColor=vec4(sky(normalize(d),sun),1.);}' })); m.frustumCulled = false; return m; };
export const duskEnv = r => envMap(r, s => { s.add(skyMesh()); glowBox(s, 0, -8, 0, 400, .1, 400, '#2a2320', .8); });

export function bridge(len = 336) {
  const g = new THREE.Group(), run = new THREE.Group(), far = new THREE.Group(); g.add(run, far); far.add(skyMesh());
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.ShaderMaterial({ uniforms: { sun: { value: SUN }, off: { value: 0 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: skyGLSL + `varying vec3 w;uniform vec3 sun;uniform float off;void main(){vec3 v=normalize(w-cameraPosition);float D=length(w-cameraPosition);vec2 p=vec2(w.x+off,w.z);float f=1./(1.+D*.012);
      vec2 n=(vec2(fb(p*vec2(.35,.9)),fb(p*vec2(.35,.9)+31.))-.48)*.34*f+(vec2(ns(p*vec2(1.6,3.)),ns(p*vec2(1.6,3.)+9.))-.5)*.12*f;vec3 N=normalize(vec3(n.x,1.,n.y));vec3 r=reflect(v,N);r.y=abs(r.y);float F=.05+.95*pow(1.-max(dot(-v,N),0.),4.);
      vec3 c=mix(vec3(.012,.045,.052),sky(r,sun)*.82,F);c=mix(c,vec3(.8,.4,.22),smoothstep(120.,470.,D)*.5*smoothstep(-.4,1.,dot(normalize(v.xz),normalize(sun.xz))));gl_FragColor=vec4(c,1.);}` })); water.rotation.x = -Math.PI / 2; water.position.y = -7; far.add(water);
  // city across the water
  const r = rnd(77), city = new THREE.Group(), win = tex(128, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const q = rnd(4); for (let y = 10; y < h; y += 16) for (let x = 8; x < w; x += 16) if (q() > .8) { c.fillStyle = q() > .3 ? '#ffc06a' : '#cfe6ea'; c.globalAlpha = .35 + q() * .65; c.fillRect(x, y, 6, 5); } c.globalAlpha = 1; });
  const tower = (x, z, w, h, haze) => { const t = win.clone(); t.repeat.set(Math.max(1, Math.round(w / 14)), Math.max(1, Math.round(h / 28))); const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * (.6 + r() * .6)), new THREE.MeshBasicMaterial({ color: C('#1d2430').lerp(C('#8d5a50'), haze), fog: false })); k.position.set(x, h / 2 - 7, z); k.rotation.y = r() * .6; city.add(k); const L = new THREE.Mesh(k.geometry, new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: .7, polygonOffset: true, polygonOffsetFactor: -1, fog: false })); L.position.copy(k.position); L.rotation.copy(k.rotation); L.scale.setScalar(1.002); city.add(L); if (h > 60) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .4, 14, 6), k.material); m.position.set(x, h, z); city.add(m); glowBox(city, x, h + 7, z, 1, 1, 1, '#ff3a20', 4); } };
  for (let i = 0; i < 66; i++) { const a = -Math.PI * .97 + (i + r() * .7) / 66 * Math.PI * .9, layer = i % 3, d = 330 + layer * 45 + r() * 20, near = Math.exp(-(((i - 27) / 9) ** 2)) + .6 * Math.exp(-(((i - 46) / 5) ** 2)); tower(Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 12, 7 + r() * 13 + near * (10 + r() * r() * 88), .22 + layer * .2); }
  for (let i = 0; i < 40; i++) { const a = .1 + i / 40 * Math.PI * .85, d = 400 + r() * 50; tower(Math.cos(a) * d, Math.sin(a) * d, 12 + r() * 20, 6 + r() * 16, .35); }
  far.add(city);
  // fishing canoes
  const ink = new THREE.MeshBasicMaterial({ color: '#17141a' }); for (const [x, z, s] of [[60, -52, 1], [24, -88, 1.2], [105, -95, 1.2], [-46, -70, 1], [70, -140, 1.3]]) { const b = new THREE.Group(), hull = new THREE.Mesh(plate([[-3.4, .75], [-2.4, .1], [2.4, .1], [3.6, .95], [2.2, .5], [-2.2, .45]], -.45, .9, { bevel: 0 }), ink), man = new THREE.Mesh(new THREE.CapsuleGeometry(.24, 1.1, 4, 10), ink); man.position.set(-1.7, 1.3, 0); const hd = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), ink); hd.position.set(-1.7, 2.15, 0); b.add(hull, man, hd, new THREE.Mesh(rod([-2.6, -.6, .2], [-1, 3.6, -.3], .035), ink)); b.position.set(x, -7, z); b.scale.setScalar(s); b.rotation.y = r() - .5; far.add(b); }
  // the deck
  const roadT = roadTex('#3a3b3d'); roadT.repeat.set(len / 8, 1); const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 10.8), new THREE.MeshStandardMaterial({ map: roadT, roughness: .74 })); road.rotation.x = -Math.PI / 2; road.position.set(len / 2, 0, 0); road.receiveShadow = true; run.add(road);
  const conc = new THREE.MeshStandardMaterial({ color: '#8d857c', roughness: .85 }), iron = new THREE.MeshStandardMaterial({ color: '#2a3033', roughness: .5, metalness: .6 });
  for (const s of [1, -1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(len, .34, .5), conc); k.position.set(len / 2, .17, s * 5.55); k.castShadow = k.receiveShadow = true; run.add(k); const b = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, .4), conc); b.position.set(len / 2, -.6, s * 5.7); run.add(b); for (const y of [.66, .98]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, len, 10), iron); q.rotation.z = Math.PI / 2; q.position.set(len / 2, y, s * 5.55); q.castShadow = true; run.add(q); } }
  const inst = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.castShadow = true; m.frustumCulled = false; run.add(m); return m; }, each = (step, f) => { const o = []; for (let x = 0; x < len; x += step) for (const s of [1, -1]) o.push(f(x, s)); return o; };
  inst(new THREE.BoxGeometry(.1, .72, .12), iron, each(2, (x, s) => [x, .68, s * 5.55])); inst(new THREE.CylinderGeometry(.06, .1, 7.4, 12), iron, each(24, (x, s) => [x, 3.7, s * 5.75])); inst(new THREE.BoxGeometry(.1, .08, 1.7), iron, each(24, (x, s) => [x, 7.35, s * 5])); inst(new THREE.BoxGeometry(.5, .07, .26), new THREE.MeshBasicMaterial({ color: C('#ffd9a0', 7), fog: false }), each(24, (x, s) => [x, 7.29, s * 4.3])).castShadow = false;
  g.userData = { run, water, city, period: 24 }; return g;
}
