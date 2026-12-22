// The Kafmax bike, modelled from scratch. Forward is +x, up is +y, right side is +z. Units are metres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { skin, mirror, lift, loft, tube, rod, plate, spin, weld } from './shapes.js';

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const F = [.715, .302], R = [-.715, .318];
const HEAD = [.425, .945];

export function materials(o = {}) {
  const P = (color, x = {}) => new THREE.MeshPhysicalMaterial({ color, side: THREE.DoubleSide, ...x });
  return {
    paint: P(o.paint ?? '#f5b301', { roughness: .32, metalness: o.metal ?? .15, clearcoat: 1, clearcoatRoughness: .04 }),
    second: P(o.second ?? '#0d0f11', { roughness: .3, metalness: .2, clearcoat: 1, clearcoatRoughness: .06 }),
    stripe: P(o.stripe ?? '#0b0c0e', { roughness: .4, clearcoat: 1, clearcoatRoughness: .08 }),
    carbon: P('#15171a', { roughness: .5, metalness: .3, clearcoat: .5, clearcoatRoughness: .3 }),
    plastic: P('#101214', { roughness: .62 }),
    rubber: P('#0c0c0d', { roughness: .82 }),
    seat: P('#121315', { roughness: .72 }),
    alloy: P('#8c9299', { roughness: .36, metalness: 1 }),
    dark: P('#2a2d31', { roughness: .42, metalness: .9 }),
    engine: P('#474b50', { roughness: .5, metalness: .85 }),
    chrome: P('#e8ecef', { roughness: .12, metalness: 1 }),
    disc: P('#9da2a6', { roughness: .42, metalness: 1 }),
    gold: P(o.fork ?? '#c08a2e', { roughness: .26, metalness: 1 }),
    rim: P(o.rim ?? '#141518', { roughness: .34, metalness: .7, clearcoat: .6 }),
    titanium: P('#9a8f86', { roughness: .28, metalness: 1 }),
    glass: P('#0b0f12', { roughness: .05, metalness: 0, transparent: true, opacity: .42, clearcoat: 1, clearcoatRoughness: .02 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5.4, 6), side: THREE.DoubleSide }),
    lampOff: P('#dfe6ea', { roughness: .1, clearcoat: 1 }),
    tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .25, .12), side: THREE.DoubleSide }),
    caliper: P(o.caliper ?? '#c6281c', { roughness: .4, clearcoat: 1 }),
    leather: P('#17181b', { roughness: .56, clearcoat: .25, clearcoatRoughness: .5 }),
    leather2: P(o.paint ?? '#f5b301', { roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }),
    visor: P('#0a0d10', { roughness: .04, metalness: .6, clearcoat: 1, clearcoatRoughness: .02 }),
  };
}

function wheel(m, r, w, rear) {
  const g = new THREE.Group(), add = (geo, mat) => { const k = new THREE.Mesh(geo, mat); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  const h = w / 2, rr = r - (rear ? .098 : .088), tyre = [];
  for (let i = 0; i <= 28; i++) { const a = -Math.PI * .5 + Math.PI * i / 28; tyre.push([rr + .004 + (r - rr - .004) * Math.max(0, Math.cos(a)) ** .82, h * Math.sin(a) * (1 - .1 * Math.cos(a) ** 6)]); }
  add(spin(tyre, 96), m.rubber);
  add(spin([[rr + .006, -h * .8], [rr + .01, -h * .76], [rr - .012, -h * .66], [rr - .024, -h * .3], [rr - .024, h * .3], [rr - .012, h * .66], [rr + .01, h * .76], [rr + .006, h * .8]], 96), m.rim);
  for (const s of [1, -1]) add(spin([[rr + .012, s * h * .8], [rr + .012, s * h * .83], [rr + .003, s * h * .83]], 96), m.gold);   // pinstripe
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2;
    for (const s of [1, -1]) { const p = t => [Math.cos(a + t), Math.sin(a + t)], q = p(s * .27), c = p(s * .1);
      add(tube([[c[0] * .045, c[1] * .045, s * .004], [c[0] * .12, c[1] * .12, s * .006], [q[0] * (rr - .02), q[1] * (rr - .02), 0]], [.017, .011, .012], { n: 14, s: 10 }), m.rim); } }
  add(rod([0, 0, -h * .8], [0, 0, h * .8], .036), m.rim); add(rod([0, 0, -h - .05], [0, 0, h + .05], .014), m.dark); add(rod([0, 0, -h * .85], [0, 0, h * .85], .024), m.alloy);
  // brake discs with drilled holes
  const disc = (R0, z) => { const holes = []; for (let k = 0; k < 28; k++) for (const [d, o] of [[.026, 0], [.013, .5]]) { const a = (k + o) / 28 * Math.PI * 2; holes.push({ x: Math.cos(a) * (R0 - d), y: Math.sin(a) * (R0 - d), r: .0042 }); } holes.push({ x: 0, y: 0, r: R0 - .038 });
    const o = []; for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2, q = R0 + .0022 * Math.sin(a * 20); o.push([Math.cos(a) * q, Math.sin(a) * q]); }
    add(plate(o, z - .0022, .0044, { bevel: 0, holes }), m.disc);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; add(rod([Math.cos(a) * .05, Math.sin(a) * .05, z], [Math.cos(a) * (R0 - .034), Math.sin(a) * (R0 - .034), z], .0055), m.dark); } };
  if (rear) disc(.11, h * .62); else { disc(.16, h + .012); disc(.16, -h - .012); }
  if (rear) { const t = []; for (let k = 0; k < 172; k++) { const a = k / 172 * Math.PI * 2, q = .105 + (k % 4 < 2 ? .006 : 0); t.push([Math.cos(a) * q, Math.sin(a) * q]); } add(plate(t, -h - .008, .006, { bevel: 0, holes: [0, 1, 2, 3, 4].map(i => ({ x: Math.cos(i * 1.2566) * .068, y: Math.sin(i * 1.2566) * .068, r: .02 })) }), m.gold); }
  return g;
}

export function buildBike(opt = {}) {
  const { kind = 'race' } = opt, race = kind !== 'street', tour = kind === 'tour';
  const m = materials(opt), bike = new THREE.Group(), body = new THREE.Group(); bike.add(body);
  const withIndex = g => { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
  const add = (geo, mat, both) => { const mk = g => { const k = new THREE.Mesh(g, m[mat] || mat); k.castShadow = k.receiveShadow = true; body.add(k); return k; }; const a = mk(geo); if (both) mk(mirror(geo.index ? geo : withIndex(geo))); return a; };
  const box = (x, y, z, w, h, d, mat, rot = 0, r = .01, both) => { const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); g.rotateZ(rot); g.translate(x, y, z); return add(g, mat, both); };

  const front = wheel(m, .302, .12, false), rear = wheel(m, .318, .19, true);
  front.position.set(F[0], F[1], 0); rear.position.set(R[0], R[1], 0); bike.add(front, rear);

  // ---- front end
  const ax = (t, z) => [F[0] + (HEAD[0] - F[0]) * t, F[1] + (HEAD[1] - F[1]) * t, z];
  for (const s of [1, -1]) { const z = s * .098;
    add(rod(ax(.02, z), ax(.5, z), .021), 'chrome'); add(rod(ax(.4, z), ax(1.06, z), .0285), 'gold'); add(rod(ax(.385, z), ax(.42, z), .033), 'dark'); add(rod(ax(1.05, z), ax(1.075, z), .031), 'dark');
    add(rod(ax(-.03, z), ax(.12, z), .029, .026), 'dark');
    box(F[0] - .125, F[1] + .105, s * .083, .062, .118, .058, 'caliper', .72, .014); box(F[0] - .118, F[1] + .1, s * .115, .03, .07, .012, 'dark', .72, .004);
    add(tube([[F[0] - .15, F[1] + .15, s * .09], [F[0] - .2, F[1] + .3, s * .1], [HEAD[0] + .03, HEAD[1] - .1, s * .09]], .0045), 'plastic');
  }
  box(ax(.72)[0], ax(.72)[1], 0, .07, .038, .26, 'dark', .41, .012); box(ax(1.03)[0], ax(1.03)[1], 0, .075, .022, .25, 'dark', .41, .01);
  add(rod(ax(.7, 0), ax(1.05, 0), .03), 'dark');
  // front mudguard: a curved skin over the tyre
  { const arc = (r, z, a0, a1) => Array.from({ length: 7 }, (_, i) => { const a = a0 + (a1 - a0) * i / 6; return [F[0] + Math.cos(a) * r, F[1] + Math.sin(a) * r, z]; });
    add(skin([arc(.296, .08, 1.12, 2.45), arc(.318, .075, 1.05, 2.55), arc(.333, .045, .98, 2.62), arc(.339, 0, .95, 2.66), arc(.333, -.045, .98, 2.62), arc(.318, -.075, 1.05, 2.55), arc(.296, -.08, 1.12, 2.45)], { nv: 4 }), 'second');
    add(plate([[F[0] - .13, F[1] + .33], [F[0] - .03, F[1] + .33], [F[0] - .1, F[1] + .1], [F[0] - .16, F[1] + .13]], .082, .006), 'second', true); }

  // ---- frame, swingarm, engine
  const beam = [[.44, .93], [.43, .84], [.3, .77], [.08, .67], [-.08, .56], [-.12, .4], [-.2, .39], [-.215, .5], [-.17, .66], [.05, .8], [.3, .9]];
  add(plate(beam, .125, .03, { bevel: .008 }), race ? 'dark' : 'alloy', true);
  const arm = [[-.12, .45], [-.3, .475], [-.52, .43], [-.76, .355], [-.8, .318], [-.76, .285], [-.5, .32], [-.3, .33], [-.13, .37]];
  add(plate(arm, .118, .028, { bevel: .009, holes: [[[-.3, .43], [-.46, .41], [-.5, .365], [-.32, .37]]] }), 'alloy', true); add(rod([-.16, .41, -.14], [-.16, .41, .14], .03), 'dark'); add(rod([-.715, .318, -.165], [-.715, .318, .165], .018), 'dark');
  box(-.2, .5, 0, .12, .1, .2, 'dark', .3, .02); add(rod([-.21, .47, 0], [-.27, .74, 0], .03), 'dark');
  for (let i = 0; i < 7; i++) { const g = new THREE.TorusGeometry(.038, .006, 8, 24); g.rotateX(Math.PI / 2); g.translate(-.215 - i * .0078, .5 + i * .032, 0); add(g, 'gold'); }
  // crankcase
  add(loft([{ x: .3, y: .43, t: .05, b: .06, w: .13, n: 4 }, { x: .24, y: .42, t: .11, b: .15, w: .16, n: 4 }, { x: .05, y: .41, t: .12, b: .19, w: .175, n: 4.5 }, { x: -.1, y: .41, t: .12, b: .17, w: .165, n: 4.5 }, { x: -.2, y: .42, t: .08, b: .1, w: .13, n: 4 }]), 'engine');
  const cover = (x, y, r, z, d) => { for (const s of [1, -1]) { add(spin([[0, s * (z + d)], [r * .55, s * (z + d)], [r * .82, s * (z + d * .82)], [r, s * (z + d * .3)], [r * 1.03, s * z]], 48).translate(x, y, 0), 'dark'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(rod([x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94, s * z], [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94, s * (z + d * .5)], .006, .006, 6), 'chrome'); } } };
  cover(.14, .39, .088, .168, .04); cover(-.05, .4, .105, .165, .035);
  // cylinder block leaning forward, with fins
  { const place = (b, y) => { b.translate(0, y, 0); b.rotateZ(-.42); b.translate(.17, .53, 0); return b; };
    for (let i = 0; i < 8; i++) add(place(new RoundedBoxGeometry(.19 - i * .002, .0085, .33, 2, .003), i * .0205), 'engine');
    add(place(new RoundedBoxGeometry(.165, .17, .31, 3, .01), .07), 'dark'); add(place(new RoundedBoxGeometry(.2, .07, .33, 4, .02), .19), 'engine'); }
  // radiator
  { const b = new RoundedBoxGeometry(.03, .25, .36, 3, .008); b.rotateZ(.22); b.translate(.385, .56, 0); add(b, 'plastic'); for (let i = 0; i < 17; i++) { const f = new THREE.BoxGeometry(.034, .0035, .34); f.translate(0, -.112 + i * .014, 0); f.rotateZ(.22); f.translate(.386, .56, 0); add(f, 'dark'); } }
  // headers and silencer
  for (let i = 0; i < 4; i++) { const z = -.105 + i * .07; add(tube([[.31, .6, z], [.37, .53, z], [.375, .38, z * .95], [.31, .26, z * .75], [.16, .215, z * .5], [.02, .2, .02 + z * .25]], .0185, { n: 44, s: 14 }), 'titanium'); }
  add(tube([[.04, .2, .02], [-.1, .2, .05], [-.2, .215, .1], [-.3, .27, .15], [-.38, .335, .178]], [.034, .034, .03, .03, .034], { n: 40, s: 20 }), 'titanium');
  add(tube([[-.37, .33, .178], [-.42, .36, .184], [-.55, .44, .2], [-.64, .495, .21], [-.68, .52, .215]], [.036, .054, .06, .058, .046], { n: 40, s: 28 }), 'dark');
  add(tube([[-.655, .505, .212], [-.68, .52, .215], [-.695, .53, .217]], [.049, .049, .044], { n: 8, s: 28 }), 'titanium'); add(rod([-.69, .527, .216], [-.697, .531, .217], .034), 'rubber');
  add(tube([[-.44, .372, .186], [-.455, .381, .188]], .0585, { n: 4, s: 28 }), 'titanium');
  // chain
  for (const [y0, y1] of [[.45, .425], [.305, .214]]) add(tube([[-.13, y0, -.118], [-.4, (y0 + y1) / 2 - .012, -.115], [-.715, y1, -.112]], .0065, { n: 30, s: 6 }), 'gold');
  // footpegs and levers
  for (const s of [1, -1]) { add(rod([-.235, .425, s * .15], [-.235, .425, s * .245], .0125), 'alloy'); add(plate([[-.2, .56], [-.17, .52], [-.215, .4], [-.255, .4], [-.25, .46]], s > 0 ? .15 : -.16, .01), 'dark'); add(tube([[-.225, .405, s * .172], [-.13, .395, s * .185], [-.09, .405, s * .215]], .007), 'alloy'); }

  // ---- tank, seat, tail
  add(loft([{ x: .385, y: .88, t: .035, b: .06, w: .1, n: 2.6 }, { x: .3, y: .885, t: .098, b: .1, w: .158, n: 2.9, k: .9 }, { x: .16, y: .875, t: .122, b: .12, w: .168, n: 2.8, k: .82 }, { x: .02, y: .845, t: .108, b: .11, w: .142, n: 2.5, k: .85 }, { x: -.08, y: .81, t: .075, b: .08, w: .098, n: 2.3 }, { x: -.14, y: .795, t: .04, b: .05, w: .075, n: 2.2 }], { nu: 80, nr: 64 }), 'paint');
  add(spin([[0, .006], [.034, .006], [.04, 0]], 40).rotateX(-Math.PI / 2).rotateZ(-.05).translate(.17, .9985, 0), 'dark');
  add(loft([{ x: .36, y: .8, t: .06, b: .06, w: .13, n: 3 }, { x: .1, y: .77, t: .06, b: .08, w: .135, n: 3 }, { x: -.2, y: .73, t: .06, b: .06, w: .1, n: 3 }]), 'plastic');
  add(loft([{ x: -.07, y: .79, t: .03, b: .03, w: .06, n: 2.2 }, { x: -.13, y: .795, t: .036, b: .05, w: .1, n: 2.6 }, { x: -.26, y: .8, t: .032, b: .05, w: .142, n: 2.8 }, { x: -.37, y: .82, t: .034, b: .05, w: .135, n: 2.8 }, { x: -.42, y: .85, t: .03, b: .05, w: .118, n: 2.6 }]), 'seat');
  add(loft(race
    ? [{ x: -.2, y: .775, t: .018, b: .05, w: .125, n: 2.8 }, { x: -.36, y: .82, t: .026, b: .06, w: .142, n: 3 }, { x: -.47, y: .885, t: .056, b: .072, w: .124, n: 2.7, k: .8 }, { x: -.62, y: .935, t: .056, b: .058, w: .096, n: 2.5, k: .72 }, { x: -.8, y: .985, t: .032, b: .03, w: .06, n: 2.3 }, { x: -.875, y: 1.003, t: .01, b: .008, w: .036, n: 2.2 }]
    : [{ x: -.2, y: .775, t: .018, b: .05, w: .122, n: 2.8 }, { x: -.36, y: .815, t: .026, b: .055, w: .134, n: 3 }, { x: -.5, y: .865, t: .04, b: .055, w: .108, n: 2.7, k: .8 }, { x: -.66, y: .905, t: .036, b: .035, w: .072, n: 2.4 }, { x: -.76, y: .925, t: .012, b: .012, w: .05, n: 2.2 }], { nu: 70, nr: 56 }), 'paint');
  add(loft([{ x: -.43, y: .885, t: .045, b: .03, w: .098, n: 2.6 }, { x: -.5, y: .915, t: .04, b: .03, w: .096, n: 2.8 }, { x: -.6, y: .945, t: .052, b: .03, w: .078, n: 2.6 }, { x: -.66, y: .96, t: .03, b: .02, w: .066, n: 2.4 }]), 'seat');
  const tx = race ? -.868 : -.755, ty = race ? .987 : .915; for (const s of [1, -1]) box(tx + .012, ty, s * .022, .012, .009, .03, 'tail', .25, .003);
  add(plate([[-.5, .82], [-.6, .87], [-.74, .92], [-.79, .95], [-.74, .9], [-.62, .8], [-.5, .75]], .03, .01), 'plastic', true);
  // plate holder and rear hugger
  add(tube([[-.62, .83, 0], [-.76, .78, 0], [-.88, .72, 0]], [.02, .013, .01]), 'plastic'); box(-.9, .68, 0, .008, .11, .15, 'plastic', -.35, .003);
  { const arc = (r, z) => Array.from({ length: 6 }, (_, i) => { const a = 1.25 + .95 * i / 5; return [R[0] + Math.cos(a) * r, R[1] + Math.sin(a) * r, z]; }); add(skin([arc(.3, .11), arc(.338, .1), arc(.35, 0), arc(.338, -.1), arc(.3, -.11)], { nv: 5 }), 'carbon'); }

  // ---- bars, levers, dash
  const wide = !race, by = wide ? HEAD[1] + .1 : tour ? HEAD[1] + .07 : HEAD[1] + .012;
  for (const s of [1, -1]) {
    const a = wide ? [.42, by - .06, s * .05] : [.405, by, s * .12], b = wide ? [.36, by, s * .24] : [.35, by - .02, s * .245], c = wide ? [.325, by - .005, s * .4] : [.3, by - .035, s * .365];
    add(wide ? tube([a, [.4, by - .015, s * .12], b, c], .0125) : rod(a, c, .0125), 'dark'); add(rod(b, c, .0185), 'rubber'); add(rod(c, [c[0] - .006, c[1], c[2] + s * .018], .021), 'alloy');
    box(b[0] + .005, b[1] + .004, b[2] - s * .022, .045, .04, .035, 'plastic', 0, .008);
    add(tube([[b[0] + .03, b[1], b[2] - s * .02], [b[0] + .075, b[1] - .006, b[2] + s * .03], [c[0] + .062, c[1] - .012, c[2] - s * .01]], [.008, .006, .005], { n: 20, s: 8 }), 'alloy');
    box(b[0] + .035, b[1] + .035, b[2] - s * .03, .045, .032, .036, 'plastic', .1, .008);
  }
  const face = on27 => canvasTex(640, 360, (c, w, h) => { c.fillStyle = '#07090b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const on = i < (on27 ? 27 : 4); c.fillStyle = on ? (i > 21 ? '#ff5a36' : '#f5b301') : '#23292e'; const x = 34 + i * 14.4, H = 34 + i * 1.5; c.save(); c.translate(x, 104); c.transform(1, 0, -.25, 1, 0, 0); c.fillRect(0, -H + 20, 10, H); c.restore(); }
    c.fillStyle = '#f4f6f6'; c.font = 'italic 800 158px Arial'; c.textAlign = 'right'; c.fillText(on27 ? '184' : '0', 420, 278); c.font = '700 26px Arial'; c.fillStyle = '#93a0a6'; c.textAlign = 'left'; c.fillText('km/h', 436, 276); c.fillStyle = '#f5b301'; c.font = 'italic 900 92px Arial'; c.fillText(on27 ? '4' : 'N', 520, 214); c.fillStyle = '#93a0a6'; c.font = '700 22px Arial'; c.fillText('KAFMAX', 40, 326); c.fillText(on27 ? '11 420 rpm' : '1 150 rpm', 250, 326); c.fillStyle = '#58d0a4'; c.fillText('TRACK', 510, 326); });
  const dashes = [face(false), face(true)], dashMat = new THREE.MeshBasicMaterial({ map: dashes[0], color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.DoubleSide });
  { const dx = race ? .47 : .44, dy = race ? HEAD[1] + .065 : HEAD[1] + .11, tilt = -.35; box(dx, dy, 0, .018, .115, .19, 'plastic', tilt, .008);
    const g = new THREE.PlaneGeometry(.172, .097); g.rotateY(-Math.PI / 2); g.rotateZ(tilt); g.translate(dx - .0105, dy - .001, 0); add(g, dashMat).castShadow = false; }

  // ---- bodywork
  const decal = (geo, tex, d = .0016) => { const k = new THREE.Mesh(lift(geo, d), new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, roughness: .35, clearcoat: 1, clearcoatRoughness: .05, polygonOffset: true, polygonOffsetFactor: -2 })); k.receiveShadow = true; body.add(k); };
  const word = (flip, col = opt.word ?? '#0b0c0e') => canvasTex(1024, 256, (c, w, h) => { c.translate(w / 2, h / 2); if (flip) c.scale(-1, 1); c.fillStyle = col; c.font = 'italic 900 178px "Arial Black", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KAFMAX', 0, 6, 980); });
  const between = (A, B, t) => A.map((p, i) => p.map((v, k) => v + (B[i][k] - v) * t));

  if (race) {
    const G0 = [[.79, .832, .082], [.66, .895, .15], [.5, .915, .188], [.32, .868, .202], [.14, .79, .194], [-.02, .7, .172]];
    const G1 = [[.8, .8, .09], [.67, .81, .176], [.5, .782, .222], [.32, .735, .24], [.12, .67, .23], [-.06, .605, .19]];
    const G2 = [[.72, .725, .085], [.6, .68, .158], [.46, .635, .205], [.3, .585, .226], [.12, .535, .215], [-.06, .505, .18]];
    add(skin([G0, G1, G2], { nu: 60, nv: 12, hard: true }), 'paint', true);
    for (const [a, b] of [[.52, .66], [.74, .88]]) add(lift(skin([between(G1, G2, a), between(G1, G2, b)], { nu: 60, nv: 3, hard: true }), .0012), 'stripe', true);
    const wd = skin([between(G0, G1, .16), between(G0, G1, .92)], { nu: 40, nv: 6, hard: true, u0: .24, u1: .76 });
    decal(wd, word(true)); decal(mirror(wd), word(false));
    // lower belly, with a gap that shows the engine
    const L0 = [[.5, .585, .125], [.41, .535, .182], [.27, .485, .205], [.1, .44, .2], [-.05, .415, .175]];
    const L1 = [[.455, .45, .12], [.36, .37, .172], [.2, .32, .19], [.02, .3, .182], [-.2, .31, .15]];
    const L2 = [[.41, .36, .07], [.32, .25, .105], [.16, .195, .115], [-.04, .18, .11], [-.27, .2, .085]];
    const L3 = [[.4, .345, 0], [.31, .225, 0], [.15, .165, 0], [-.05, .155, 0], [-.28, .175, 0]];
    add(skin([L0, L1], { nu: 50, nv: 8, hard: true }), 'second', true); add(skin([L1, L2, L3], { nu: 50, nv: 8, hard: true }), 'second', true);
    add(lift(skin([between(L0, L1, .16), between(L0, L1, .3)], { nu: 50, nv: 3, hard: true }), .0012), 'paint', true);
    for (let i = 0; i < 4; i++) { const x = .36 - i * .085, y = .575 - i * .022; add(plate([[x + .03, y + .045], [x + .05, y + .045], [x - .005, y - .07], [x - .03, y - .07]], .188, .008, { bevel: .003 }), 'carbon', true); }
    // nose
    add(loft([{ x: .865, y: .812, t: .008, b: .01, w: .028, n: 2.4 }, { x: .83, y: .825, t: .03, b: .03, w: .066, n: 2.6, k: .8 }, { x: .76, y: .858, t: .056, b: .05, w: .118, n: 2.9, k: .8 }, { x: .66, y: .9, t: .07, b: .06, w: .158, n: 3, k: .9 }, { x: .54, y: .935, t: .05, b: .06, w: .182, n: 3.2 }, { x: .46, y: .945, t: .03, b: .05, w: .186, n: 3.4 }], { nu: 60, nr: 64 }), 'paint');
    // lamps: two narrow blades under the brow and an intake between
    for (const s of [1, -1]) { const L = [[.853, .812, s * .03], [.822, .826, s * .078], [.765, .845, s * .118]], sh = (dx, dy, dz) => L.map(p => [p[0] + dx, p[1] + dy, p[2] + s * dz]);
      add(skin([sh(.008, .013, .008), sh(.016, -.012, .008)], { nu: 20, nv: 2 }), opt.lampsOff ? 'lampOff' : 'lamp');
      add(skin([sh(.008, .028, .006), sh(.02, .012, .009)], { nu: 20, nv: 2 }), 'second'); add(skin([sh(.02, -.012, .009), L.map(p => [p[0] - .01, p[1] - .05, p[2] * .9])], { nu: 20, nv: 3 }), 'second'); }
    box(.842, .785, 0, .03, .03, .062, 'rubber', .5, .008);
    // screen
    const H = tour ? .14 : 0, S = [[.755, .912, 0], [.66, .99 + H * .25, 0], [.55, 1.075 + H * .7, 0], [.44, 1.12 + H, 0]], S1 = [[.735, .908, .066], [.64, .98 + H * .25, .096], [.53, 1.055 + H * .7, .108], [.43, 1.095 + H, .1]], S2 = [[.7, .9, .118], [.6, .955, .15], [.49, .985 + H * .4, .166], [.4, 1.0 + H * .5, .16]], neg = A => A.map(p => [p[0], p[1], -p[2]]);
    add(skin([S2, S1, S, neg(S1), neg(S2)], { nu: 30, nv: 8 }), 'glass').castShadow = false;
    if (!tour) for (const y of [0, 1]) add(wing(.66 - y * .05, .81 - y * .085, .175 + y * .02, .075), 'carbon', true);
    for (const s of [1, -1]) { add(tube([[.6, .985, s * .14], [.6, 1.03, s * .22], [.575, 1.055, s * .285]], [.009, .007, .008]), 'plastic'); const g = new THREE.SphereGeometry(1, 28, 18); g.scale(.026, .034, .066); g.rotateY(s * .22); g.translate(.565, 1.062, s * .315); add(g, 'second'); }
    if (tour) for (const s of [1, -1]) { const g = loft([{ x: -.36, y: .62, t: .1, b: .12, w: .05, n: 4 }, { x: -.45, y: .63, t: .15, b: .17, w: .085, n: 4 }, { x: -.7, y: .66, t: .15, b: .17, w: .085, n: 4 }, { x: -.86, y: .69, t: .1, b: .12, w: .055, n: 4 }]); g.translate(0, .02, s * .235); add(g, 'paint'); const q = loft([{ x: -.4, y: .64, t: .012, b: .012, w: .09, n: 4 }, { x: -.6, y: .665, t: .012, b: .012, w: .096, n: 4 }, { x: -.82, y: .7, t: .012, b: .012, w: .075, n: 4 }]); q.translate(0, 0, s * .235); add(q, 'second'); }
    // tail stripes
    const T = [[-.4, .85, .1355], [-.5, .905, .1225], [-.62, .94, .0985], [-.76, .975, .0715]]; for (const [a, b] of [[0, -.012], [-.02, -.032]]) add(skin([T.map(p => [p[0], p[1] + a, p[2] + .001]), T.map(p => [p[0], p[1] + b, p[2] + .001])], { nu: 24, nv: 1 }), 'stripe', true);
  } else {
    // street: tank shrouds, small face lamp, belly pan
    const G0 = [[.47, .83, .15], [.38, .9, .182], [.24, .885, .19], [.06, .825, .17]], G1 = [[.52, .76, .165], [.39, .79, .225], [.22, .785, .222], [.04, .755, .172]], G2 = [[.45, .67, .16], [.35, .675, .205], [.2, .705, .2], [.05, .725, .165]];
    add(skin([G0, G1, G2], { nu: 40, nv: 10, hard: true }), 'paint', true);
    for (const [a, b] of [[.22, .38], [.5, .66]]) add(lift(skin([between(G1, G2, a), between(G1, G2, b)], { nu: 40, nv: 3, hard: true }), .0012), 'stripe', true);
    const wd = skin([between(G0, G1, .15), between(G0, G1, .9)], { nu: 30, nv: 5, hard: true, u0: .28, u1: .95 }); decal(wd, word(true)); decal(mirror(wd), word(false));
    add(loft([{ x: .655, y: .905, t: .06, b: .07, w: .062, n: 2.6, k: .6 }, { x: .64, y: .91, t: .085, b: .1, w: .1, n: 2.6, k: .6 }, { x: .56, y: .925, t: .085, b: .09, w: .108, n: 2.8, k: .7 }, { x: .5, y: .935, t: .05, b: .05, w: .085, n: 2.8 }]), 'second');
    { const g = new THREE.CapsuleGeometry(.013, .1, 6, 16); g.rotateX(Math.PI / 2); g.translate(.658, .93, 0); add(g, opt.lampsOff ? 'lampOff' : 'lamp'); const q = new THREE.SphereGeometry(.036, 28, 20); q.scale(.4, 1, 1); q.translate(.65, .875, 0); add(q, 'lampOff'); }
    add(skin([[[.63, .99, -.05], [.56, 1.06, -.06], [.5, 1.09, -.055]], [[.64, .995, 0], [.57, 1.075, 0], [.505, 1.105, 0]], [[.63, .99, .05], [.56, 1.06, .06], [.5, 1.09, .055]]], { nu: 16, nv: 6 }), 'glass');
    const L0 = [[.36, .32, .13], [.22, .27, .16], [.02, .25, .155], [-.2, .28, .12]], L1 = [[.35, .25, .07], [.2, .185, .09], [0, .17, .085], [-.22, .22, .06]], L2 = L1.map(p => [p[0], p[1] - .012, 0]); add(skin([L0, L1, L2], { nu: 40, nv: 6, hard: true }), 'second', true);
    for (const s of [1, -1]) { add(tube([[.35, by + .01, s * .25], [.34, by + .09, s * .27], [.33, by + .13, s * .3]], .006), 'plastic'); const g = new THREE.SphereGeometry(1, 24, 16); g.scale(.012, .034, .055); g.translate(.327, by + .15, s * .33); add(g, 'plastic'); }
  }

  [body, front, rear].forEach(g => weld(g));
  bike.userData = { front, rear, body, m, moving(v) { dashMat.map = dashes[+v]; }, spin(d) { front.rotation.z = -d / .302; rear.rotation.z = -d / .318; } };
  return bike;
}

function wing(x, y, z, len) {
  const o = [[.045, 0], [.02, .008], [-.03, .01], [-.05, .004], [-.02, -.002]], pos = [], idx = [], n = 10, w = o.length;
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - .35 * t; o.forEach(p => pos.push(x + p[0] * s - .02 * t, y + p[1] * s - .012 * Math.sin(t * 3) + (t > .8 ? (t - .8) * -.12 : 0), z + len * t)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const a = i * w + j, b = i * w + (j + 1) % w; idx.push(a, b, a + w, b, b + w, a + w); }
  const e = n * w; idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 3, e + 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// Rider tucked behind the screen
export function buildRider(m, { kind = 'race' } = {}) {
  const g = new THREE.Group(), up = kind === 'street' ? .06 : 0, add = (geo, mat) => { const k = new THREE.Mesh(geo, m[mat]); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
  add(loft([{ x: -.34, y: .93, t: .06, b: .07, w: .11, n: 2.3 }, { x: -.29, y: .96, t: .12, b: .11, w: .165, n: 2.4 }, { x: -.18, y: 1.03, t: .14, b: .11, w: .165, n: 2.4 }, { x: -.02, y: 1.12 + up, t: .135, b: .12, w: .18, n: 2.5 }, { x: .1, y: 1.175 + up, t: .115, b: .12, w: .2, n: 2.5 }, { x: .19, y: 1.19 + up, t: .07, b: .09, w: .16, n: 2.3 }, { x: .23, y: 1.195 + up, t: .04, b: .05, w: .08, n: 2.2 }], { nu: 60, nr: 48 }), 'leather');
  add(loft([{ x: -.12, y: 1.16 + up, t: .02, b: .05, w: .05, n: 2.2 }, { x: 0, y: 1.235 + up, t: .055, b: .06, w: .07, n: 2.4 }, { x: .12, y: 1.28 + up, t: .05, b: .06, w: .062, n: 2.3 }, { x: .17, y: 1.285 + up, t: .02, b: .04, w: .04, n: 2.2 }]), 'leather2');   // back hump
  for (const s of [1, -1]) {
    const f = p => p.map(q => [q[0], q[1], s * q[2]]), ball = (r, sc, x, y, z, mat) => { const e = new THREE.SphereGeometry(r, 24, 18); e.scale(...sc); e.translate(x, y, s * z); add(e, mat); };
    const by = kind === 'street' ? 1.045 : .94, bz = kind === 'street' ? .33 : .3, bx = kind === 'street' ? .345 : .325;
    add(tube(f([[.12, 1.21 + up, .16], [.14, 1.16 + up, .27], [.13, 1.06 + up * .8, .335], [.21, 1.0 + up * .6, .335], [bx, by + .015, bz]]), [.068, .066, .05, .05, .034], { n: 50, s: 20 }), 'leather');
    ball(.052, [1.15, 1, .75], .115, 1.07 + up * .8, .35, 'leather'); ball(.075, [1.05, .9, .8], .12, 1.215 + up, .195, 'leather'); ball(.05, [1, 1.2, .5], .085, .745, .275, 'leather2');
    { const h = new RoundedBoxGeometry(.085, .056, .095, 5, .024); h.rotateZ(-.3); h.translate(bx + .012, by + .004, s * (bz + .005)); add(h, 'leather'); for (let i = 0; i < 4; i++) { const z = bz - .032 + i * .024; add(tube(f([[bx + .035, by + .012, z], [bx + .062, by - .012, z], [bx + .035, by - .03, z]]), .0115, { n: 10, s: 10 }), 'leather'); } }
    add(tube(f([[-.27, .92, .1], [-.13, .865, .185], [.04, .775, .222], [.085, .735, .225]]), [.098, .09, .07, .06], { n: 40, s: 24 }), 'leather');
    add(tube(f([[.085, .745, .225], [.02, .67, .228], [-.12, .55, .222], [-.225, .47, .2]]), [.062, .066, .058, .043], { n: 40, s: 24 }), 'leather');
    const b = loft([{ x: -.3, y: .435, t: .055, b: .045, w: .036, n: 2.6 }, { x: -.24, y: .435, t: .07, b: .048, w: .044, n: 2.6 }, { x: -.16, y: .425, t: .045, b: .04, w: .044, n: 2.6 }, { x: -.08, y: .41, t: .026, b: .03, w: .038, n: 2.5 }, { x: -.05, y: .405, t: .01, b: .015, w: .024, n: 2.4 }]); b.translate(0, .03, s * .205); add(b, 'leather');
  }
  // helmet
  const h = new THREE.Group(), H = (geo, mat) => { const k = new THREE.Mesh(geo, m[mat]); k.castShadow = k.receiveShadow = true; h.add(k); };
  const shell = new THREE.SphereGeometry(1, 56, 40), p = shell.attributes.position, bend = (x, y, z, k = 1) => [(x * .148 + Math.max(0, x) * Math.max(0, -y) * .05 + (x < 0 ? x * .012 : 0)) * k, y * .137 * k, z * (.116 - .02 * Math.max(0, x) ** 2) * k];
  for (let i = 0; i < p.count; i++) { const q = bend(p.getX(i), p.getY(i), p.getZ(i)); if (q[1] < -.1) q[1] = -.1 + (q[1] + .1) * .35; p.setXYZ(i, ...q); }
  shell.computeVertexNormals(); H(shell, 'paint');
  { const pos = [], idx = [], nu = 36, nv = 12; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = (i / nu - .5) * 2.5, e = -.2 + .62 * j / nv, c = Math.cos(e); pos.push(...bend(Math.cos(a) * c, Math.sin(e), Math.sin(a) * c, 1.02)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const v = new THREE.BufferGeometry(); v.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); v.setIndex(idx); v.computeVertexNormals(); H(v, 'visor'); }
  for (const z of [.018, -.018]) { const st = new THREE.TorusGeometry(.139, .006, 8, 60, Math.PI * .95); st.rotateZ(.55); st.translate(-.003, 0, z); H(st, 'stripe'); }
  { const f = new RoundedBoxGeometry(.07, .022, .05, 4, .01); f.rotateZ(.5); f.translate(-.112, .088, 0); H(f, 'stripe'); }
  h.position.set(.3, 1.255 + up, 0); h.rotation.z = kind === 'street' ? .02 : .1; g.add(h); add(tube([[.18, 1.2 + up, 0], [.27, 1.215 + up, 0]], [.07, .06], { n: 6, s: 18 }), 'leather');
  return weld(g);
}
