// Still pictures for the line-up, the leaning rider, and the turntable views.
import * as THREE from 'three';
import { buildBike, buildRider } from './bike.js';
import * as sets from './sets.js';
export const PAINT = {
  danfo: { paint: '#f5b301' }, lagoon: { paint: '#12595d', metal: .3 }, laterite: { paint: '#a32a14' }, harmattan: { paint: '#c4a878', metal: .3 },
  midnight: { paint: '#132341', metal: .45, stripe: '#d9dcdc', word: '#e4e7e7', second: '#d3d7d7', rim: '#b98a2c' }
};
const light = (s, c, k, x, y, z) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .1, far: 16 }); l.shadow.bias = -.0004; l.shadow.normalBias = .006; s.add(l, l.target); return l; };

// one bold set per bike: [body, paint, backdrop, floor, camera, looks at, lens, props]
const SHOTS = {
  eko: { body: 'race', paint: 'danfo', wall: '#0f5a63', floor: '#0c4850', cam: [3.3, .7, 1.75], look: [.12, .74, .02], fov: 25, sun: [2.4, 3.4, 3.2], prop: 'disc', pc: '#ec6a3c' },
  harmattan: { body: 'street', paint: 'harmattan', wall: '#c4502a', floor: '#a9401f', cam: [.35, .72, 4.6], look: [0, .68, 0], fov: 28, sun: [-2.6, 3.6, 3.2], prop: 'steps', pc: '#f3b06a' },
  lagoon: { body: 'tour', paint: 'lagoon', wall: '#efb7a2', floor: '#e3a18b', cam: [-2.7, 1.25, 3.5], look: [0, .68, 0], fov: 29, sun: [2.8, 3.2, 3], prop: 'arch', pc: '#f6d9c6' },
  laterite: { body: 'street', paint: 'laterite', wall: '#a9cbc9', floor: '#93b8b6', cam: [3.2, .95, -1.9], look: [.12, .78, 0], fov: 26, sun: [2.6, 3.4, -3], prop: 'disc', pc: '#f2ead6' },
  midnight: { body: 'race', paint: 'midnight', wall: '#e9e3d3', floor: '#dcd4c0', cam: [2.6, .82, 3.9], look: [.02, .64, 0], fov: 27, sun: [-2.4, 3.2, 3.4], prop: 'stripes', pc: '#f5b301' }
};
export function lineup(film, id, n = 32) {
  const o = SHOTS[id], tallShot = ['eko', 'laterite'].includes(id), [w, h] = tallShot ? [880, 1100] : [1300, 1000], s = new THREE.Scene(), side = Math.sign(o.cam[2]);
  s.environment = sets.studioEnv(film.r, { wall: '#8f9290', floor: o.floor }); s.environmentIntensity = .62; s.background = new THREE.Color(o.wall);
  // seamless backdrop behind the bike
  const g = new THREE.Group(), cam = new THREE.PerspectiveCamera(o.fov, w / h, .1, 60); cam.position.set(...o.cam); cam.lookAt(...o.look); const yaw = Math.atan2(o.cam[0], o.cam[2]); g.rotation.y = yaw; s.add(g);
  const pts = [[8, 0], [-1.6, 0]]; for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push([-1.6 - Math.sin(a) * 1.2, 1.2 - Math.cos(a) * 1.2]); } pts.push([-2.8, 9]);
  const pos = [], idx = []; pts.forEach(p => { for (const x of [-12, 12]) pos.push(x, p[1], p[0]); }); for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals();
  const back = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: o.wall, roughness: 1, side: THREE.DoubleSide, envMapIntensity: .9 })); back.receiveShadow = true; g.add(back);
  const pm = new THREE.MeshStandardMaterial({ color: o.pc, roughness: .9 }), add = (geo, x, y, z) => { const m = new THREE.Mesh(geo, pm); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (o.prop === 'disc') add(new THREE.CylinderGeometry(1.12, 1.12, .14, 96), .1, 1.25, -1.35).rotation.x = Math.PI / 2;
  if (o.prop === 'steps') for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.75, .3 * (i + 1), 1), -1.9 + i * .75, .15 * (i + 1), -1.5);
  if (o.prop === 'arch') { const a = new THREE.Shape(); a.absarc(0, 1.1, 1.25, 0, Math.PI); a.lineTo(-1.25, 0); a.lineTo(-.85, 0); a.absarc(0, 1.1, .85, Math.PI, 0, true); a.lineTo(.85, 0); a.lineTo(1.25, 0); add(new THREE.ExtrudeGeometry(a, { depth: .4, bevelEnabled: false, curveSegments: 60 }), .35, 0, -1.7); }
  if (o.prop === 'stripes') for (const y of [.62, 1.0]) add(new THREE.BoxGeometry(9, .22, .06), 0, y + .35, -2.3).rotation.z = .16;
  const b = buildBike({ kind: o.body, lampsOff: false, ...PAINT[o.paint] }); s.add(b, sets.contact(.8)); b.userData.front.rotation.z = .3; b.userData.rear.rotation.z = 1;
  const sun = light(s, '#fff1dc', 3.3, ...o.sun); s.add(new THREE.HemisphereLight('#ffffff', o.floor, .7));
  film.size(w, h); film.shoot(s, cam, { n, lights: [sun], soft: .16, ex: 1.05, glow: .16, vig: .1 });
}

// rider leaned over on the bridge at dusk, for the picture that grows
export function lean(film, ride, n = 40) {
  const w = 1600, h = 1000; ride.frame(.86, 320, 200, { n: 1 }); const c = ride.cam, base = [2.75, .42, -.95];
  ride.rig.rotation.x = -.62; ride.rider.position.z = -.05; c.aspect = w / h; c.fov = 40; c.position.set(...base); c.lookAt(-.1, .82, -.5); c.updateProjectionMatrix();
  ride.sun.position.set(2.6, 1.7, -4.2); ride.sun.intensity = 4.6; ride.scene.environmentIntensity = 1.6; ride.fill.intensity = 1.5; film.size(w, h);
  const run = ride.w[2].userData.run; film.shoot(ride.scene, c, { n, lights: [ride.sun], soft: .1, ex: 1.25, glow: .4, vig: .28, lift: '#030304', tick: t => { ride.bike.userData.spin(1200 + t * 1.2); run.position.x = -120 - 7 - t * 1.2; } });
}

// turntable: transparent pictures of one bike from all round
let ts = null;
export function turntable(film, body, paint, i, count, n = 9) {
  const key = body + paint, W = 1000, H = 600;
  if (!ts || ts.key !== key) { const s = new THREE.Scene(); s.environment = sets.studioEnv(film.r, { wall: '#7c807f', floor: '#b9bbb6' }); s.environmentIntensity = .85; const spin = new THREE.Group(), b = buildBike({ kind: body, ...PAINT[paint] }); spin.add(b, sets.contact(.85)); s.add(spin);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .2 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); const sun = light(s, '#ffffff', 2.3, .8, 4.4, 2.6); s.add(new THREE.HemisphereLight('#ffffff', '#a9aba6', .7)); const c = new THREE.PerspectiveCamera(19, W / H, .1, 40); c.position.set(0, 1.25, 5); c.lookAt(0, .64, 0); ts = { key, s, spin, sun, c }; film.size(W, H); }
  ts.spin.rotation.y = -.6 + i / count * Math.PI * 2; film.shoot(ts.s, ts.c, { n, lights: [ts.sun], soft: .3, ex: 1.05, glow: 0, vig: 0, cut: true });
}
