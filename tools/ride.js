// The scroll film: one ride from the garage, through the tunnel, out over the lagoon. p runs from 0 to 1.
import * as THREE from 'three';
import { buildBike, buildRider } from './bike.js';
import * as sets from './sets.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// where the camera is: [p, position, looks at, lens angle, phone: looks at (optional)]
const SHOTS = [
  [   // garage and cockpit
    [0, [3.4, .6, 2.3], [-.1, .76, .56], 33, [0, .98, 0]],
    [.07, [3.0, .72, 2.1], [.12, .74, .25], 33, [.1, .84, 0]],
    [.13, [1.95, .84, .95], [.5, .8, .02], 34],
    [.19, [1.5, .5, 1.25], [.52, .42, .02], 34],
    [.255, [.35, .5, 1.45], [.1, .47, 0], 35],
    [.325, [-1.25, .62, 1.35], [-.42, .52, 0], 36],
    [.385, [-1.55, 1.3, .5], [.1, .92, 0], 40],
    [.435, [-.42, 1.4, .02], [.9, .98, 0], 48],
    [.53, [-.2, 1.36, 0], [1.4, 1.03, 0], 52],
  ], [   // tunnel
    [.53, [-3.9, 1.25, 1.1], [1.2, .92, 0], 44],
    [.575, [-2.5, .62, 2.1], [.25, .74, 0], 42],
    [.625, [.15, .55, 3.0], [.05, .74, 0], 40],
    [.68, [3.5, .7, 1.45], [.1, .78, 0], 38],
    [.7, [4.1, .8, 1.1], [.1, .8, 0], 38],
  ], [   // bridge
    [.7, [-4.4, .85, 1.5], [1.6, 1.12, -.35], 42],
    [.755, [-2.6, .7, 2.7], [.3, .95, -.1], 40],
    [.81, [.6, .9, 3.9], [.1, 1.0, 0], 38],
    [.86, [3.3, 1.0, 2.9], [.1, 1.0, 0], 38],
    [.915, [.4, 2.1, 5.6], [.5, 1.25, 0], 40],
    [.96, [-5.2, 2.7, 4.2], [2.2, 1.55, -.6], 42],
    [1, [-8.6, 3.1, 2.7], [5, 2.35, -1.3], 42],
  ]
];
const CUTS = [.53, .7];
const spline = (K, p, pick) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], t = clamp((p - b[0]) / (c[0] - b[0])), P = [a, b, c, d].map(pick);
  // speeds stay even when the shots are unevenly spaced
  const m = (x0, x1, t0, t1) => x1 === x0 ? 0 : (x1 - x0) / (t1 - t0), h = c[0] - b[0]; return P[1].map((_, k) => { const s1 = (i ? m(P[0][k], P[2][k], a[0], c[0]) : 0) * h, s2 = (i < K.length - 2 ? m(P[1][k], P[3][k], b[0], d[0]) : 0) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[1][k] + (t3 - 2 * t2 + t) * s1 + (-2 * t3 + 3 * t2) * P[2][k] + (t3 - t2) * s2; }); };

export class Ride {
  constructor(film) {
    this.film = film; const s = this.scene = new THREE.Scene(), r = film.r; this.cam = new THREE.PerspectiveCamera(40, 16 / 9, .06, 1200);
    this.env = [sets.garageEnv(r), sets.tunnelEnv(r), sets.duskEnv(r)];
    this.rig = new THREE.Group(); this.bike = buildBike({ kind: 'race' }); this.rider = buildRider(this.bike.userData.m); this.rig.add(this.bike, this.rider); s.add(this.rig);
    // upside-down copy under the shiny floor makes the reflection
    this.twin = new THREE.Group(); this.twinBike = this.bike.clone(true); this.twinRider = this.rider.clone(true); this.twin.add(this.twinBike, this.twinRider); this.twin.traverse(o => { o.castShadow = o.receiveShadow = false; }); s.add(this.twin);
    this.w = [sets.garage(), sets.tunnel(), sets.bridge()]; this.w.forEach(w => s.add(w));
    this.glowTwin = [0, 1].map(i => { const k = this.w[i].userData.glow.clone(true); k.scale.y = -1; this.w[i].add(k); return k; });
    const sun = this.sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: .1, far: 14 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .006; s.add(sun, sun.target);
    this.fill = new THREE.HemisphereLight('#fff', '#000', 1); s.add(this.fill);
    this.beam = new THREE.SpotLight('#eaf4ff', 0, 40, .42, .8, 1.6); this.beam.position.set(.86, .84, 0); this.beam.target.position.set(6, .1, 0); s.add(this.beam, this.beam.target);
    this.exit = new THREE.DirectionalLight('#ffb36a', 0); this.exit.position.set(6, 1.4, .6); s.add(this.exit);
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffba74').multiplyScalar(5), fog: false })); this.hole.rotation.y = -Math.PI / 2; this.hole.position.y = 1; s.add(this.hole);
    s.add(sets.contact()); this.m = this.bike.userData.m;
  }
  frame(p, w, h, { n = 16, wide = w > h } = {}) {
    const act = p < CUTS[0] ? 0 : p < CUTS[1] ? 1 : 2, K = SHOTS[act], cam = this.cam, S = this.scene;
    const pos = spline(K, p, k => k[1]), look = spline(K, p, k => (!wide && k[4]) || k[2]), fov = spline(K, p, k => [k[3]])[0];
    cam.aspect = w / h; if (wide) cam.fov = fov; else { const hf = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.05); cam.fov = 2 * Math.atan(Math.tan(hf / 2) / cam.aspect) * 180 / Math.PI; cam.fov = Math.min(cam.fov, 74); }
    cam.position.set(...pos); cam.lookAt(...look); cam.updateProjectionMatrix();
    // the ride: how far we have gone, how fast, how much we lean
    const go = act === 0 ? step(.468, .56, p) * 60 : act === 1 ? 60 + (p - .53) * 900 : 300 + (p - .7) * 1300, speed = act === 0 ? step(.47, .53, p) * 1.1 : act === 1 ? 1.7 : 1.5 - step(.9, 1, p) * .6;
    const lean = act === 1 ? Math.sin((p - .53) * 22) * .12 : act === 2 ? Math.sin((p - .7) * 21 + .5) * .3 * (1 - step(.88, .97, p) * .7) : 0;
    this.rig.rotation.x = lean; this.rider.visible = this.twinRider.visible = act > 0; this.twin.rotation.x = -lean; this.twin.visible = act < 2;
    this.w.forEach((k, i) => k.visible = i === act || (i === 1 && act === 0 && p > .405));
    const lamps = step(.055, .075, p); this.m.lamp.color.setRGB(.25 + 5 * lamps, .27 + 5.4 * lamps, .3 + 6 * lamps); this.beam.intensity = act === 2 ? 6 : 60 * lamps * (act ? .7 : .5);
    this.bike.userData.moving(p > .485);
    let o = {};
    if (act === 0) {
      S.environment = this.env[0]; S.environmentIntensity = .7 + .4 * step(0, .09, p); S.environmentRotation.set(0, 0, 0); S.fog = null;
      this.sun.position.set(.6, 3.3, .9); this.sun.color.set('#e6f4ff'); this.sun.intensity = 2.3; this.fill.color.set('#a9ced6'); this.fill.groundColor.set('#2a2118'); this.fill.intensity = .6; this.exit.intensity = 0; this.hole.visible = false;
      this.w[0].userData.open(step(.41, .468, p)); o = { ex: mix(1.12, 1.25, step(0, .1, p)) * (1 - step(.52, .53, p)), glow: .45, vig: .42, lift: '#010203' };
    } else if (act === 1) {
      S.environment = this.env[1]; S.environmentIntensity = .85; S.fog = new THREE.Fog('#28484c', 14, 120);
      this.sun.position.set(0, 4.4, .8); this.sun.color.set('#e2f8ff'); this.sun.intensity = 1.25; this.fill.color.set('#a8d3d8'); this.fill.groundColor.set('#33291a'); this.fill.intensity = .5;
      const near = step(.6, .7, p); this.exit.intensity = near * 6; this.hole.visible = true; this.hole.position.x = mix(150, 9, step(.53, .7, p)); o = { ex: 1.12 * step(.529, .536, p) + step(.685, .7, p) * 1.6, glow: .28 + near * .5, vig: .36, lift: '#010304', tint: '#' + new THREE.Color('#ffffff').lerp(new THREE.Color('#ffe2c2'), near).getHexString() };
    } else {
      S.environment = this.env[2]; S.environmentIntensity = 1.3; S.environmentRotation.set(0, 0, 0); S.fog = new THREE.Fog('#a5603f', 60, 420);
      this.sun.position.copy(sets.SUN).multiplyScalar(6).add(new THREE.Vector3(0, .9, 0)); this.sun.color.set('#ffb273'); this.sun.intensity = 4.2; this.fill.color.set('#8aa6b8'); this.fill.groundColor.set('#6a4a38'); this.fill.intensity = 1.25; this.exit.intensity = 0; this.hole.visible = false;
      o = { ex: 1.0 + (1 - step(.7, .73, p)) * 3, glow: .4, vig: .3, lift: '#030304' };
    }
    const lay = d => { this.bike.userData.spin(d); [0, 1].forEach(i => this.twinBike.children[i + 1].rotation.copy([this.bike.userData.front, this.bike.userData.rear][i].rotation));
      if (act === 0) { this.w[0].position.x = -Math.min(d, 60); this.w[1].position.x = 6 - d; } else if (act === 1) { this.w[1].position.x = -88 - (d % 8); S.environmentRotation.z = d * .085; } else { this.w[2].userData.run.position.x = -120 - (d % 24); this.w[2].userData.water.material.uniforms.off.value = d; this.w[2].userData.city.rotation.y = (p - .7) * -.12; } };
    const base = new THREE.Vector3(...pos), shake = act === 0 ? speed * .004 : .006;
    let i = 0; this.film.shoot(S, cam, { n, soft: act === 2 ? .12 : .35, lights: [this.sun], lens: act === 0 && p < .4 ? .012 : 0, focus: new THREE.Vector3(...(act === 0 && p > .1 ? look : [.45, .75, .1])), ...o,
      tick: t => { lay(go + t * speed); cam.position.copy(base).add(new THREE.Vector3(0, Math.sin(p * 900) * shake, Math.cos(p * 700) * shake)); this.twin.scale.y = -1; this.twin.position.y = -((i * .618) % 1) * .014; this.glowTwin.forEach(k => k.position.y = -((i * .382) % 1) * .1); i++; } });
  }
}
