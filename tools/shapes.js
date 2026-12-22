// Small modelling kit: surfaces drawn through guide lines, lofts, tubes and plates.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
// joins every part that shares a material, so the whole bike draws in a few steps
export function weld(group, keep = []) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), bins = new Map(), gone = [];
  const walk = o => { if (keep.includes(o)) return; if (o.isMesh && !o.isInstancedMesh && !o.material.isShaderMaterial) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {}; g.clearGroups();
    const id = o.material.uuid + o.castShadow; if (!bins.has(id)) bins.set(id, { m: o.material, c: o.castShadow, r: o.receiveShadow, list: [] }); bins.get(id).list.push(g); gone.push(o); } o.children.forEach(walk); };
  walk(group); gone.forEach(o => o.removeFromParent()); for (const b of bins.values()) { const k = new THREE.Mesh(mergeGeometries(b.list), b.m); k.castShadow = b.c; k.receiveShadow = b.r; group.add(k); } return group;
}
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const line = pts => new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
const geo = (pos, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };

// A skin stretched over guide lines (each a list of [x,y,z]). hard=true keeps a crease at every guide.
export function skin(guides, { nu = 48, nv = 8, hard = false, u0 = 0, u1 = 1 } = {}) {
  const curves = guides.map(line), pos = [], uv = [], idx = [], bands = guides.length - 1;
  const rows = Array.from({ length: nu + 1 }, (_, i) => curves.map(c => c.getPoint(u0 + (u1 - u0) * i / nu)));
  const put = (grid, cols) => {
    const base = pos.length / 3, w = cols.length;
    grid.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(i / nu, 1 - cols[j]); }));
    for (let i = 0; i < nu; i++) for (let j = 0; j < w - 1; j++) { const a = base + i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  };
  if (hard) for (let k = 0; k < bands; k++) { const cols = Array.from({ length: nv + 1 }, (_, j) => (k + j / nv) / bands); put(rows.map(r => cols.map((_, j) => r[k].clone().lerp(r[k + 1], j / nv))), cols); }
  else { const n = nv * bands, cols = Array.from({ length: n + 1 }, (_, j) => j / n); put(rows.map(r => { const c = new THREE.CatmullRomCurve3(r, false, 'centripetal'); return cols.map(t => c.getPoint(t)); }), cols); }
  return geo(pos, uv, idx);
}
// copy on the other side of the bike
export function mirror(g) {
  const m = g.clone(), p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
  const id = m.index.array; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i + 1]; id[i + 1] = t; }
  m.computeVertexNormals(); return m;
}
// a layer just above a surface on the right side of the bike (for decals and stripes)
export function lift(g, d) {
  const m = g.clone(), p = m.attributes.position, n = m.attributes.normal; let side = 0, z = 0; for (let i = 0; i < p.count; i++) { side += n.getZ(i); z += p.getZ(i); }
  const s = Math.sign(side) === Math.sign(z) ? d : -d; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * s, p.getY(i) + n.getY(i) * s, p.getZ(i) + n.getZ(i) * s); return m;
}
// Body made of rounded slices along x. slice: {x, y, t(up), b(down), w(half width), n(squareness), k(bottom width share)}
export function loft(slices, { nu = 60, nr = 44 } = {}) {
  const S = slices.map(s => ({ n: 2.4, k: 1, ...s })).sort((a, b) => a.x - b.x), keys = ['y', 't', 'b', 'w', 'n', 'k'];
  const at = t => { const f = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), q = f - i, o = { x: S[i].x + (S[i + 1].x - S[i].x) * q };
    for (const k of keys) { const p0 = S[Math.max(0, i - 1)][k], p1 = S[i][k], p2 = S[i + 1][k], p3 = S[Math.min(S.length - 1, i + 2)][k]; o[k] = .5 * (2 * p1 + (p2 - p0) * q + (2 * p0 - 5 * p1 + 4 * p2 - p3) * q * q + (3 * p1 - p0 - 3 * p2 + p3) * q ** 3); }
    return o; };
  const pos = [], uv = [], idx = [], w = nr + 1;
  for (let i = 0; i <= nu; i++) { const s = at(i / nu), e = 2 / Math.max(1.2, s.n);
    for (let j = 0; j <= nr; j++) { const a = j / nr * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), q = Math.sin(a), ww = Math.max(.0005, s.w) * (1 - Math.max(0, -q) * (1 - s.k));
      pos.push(s.x, s.y + (q > 0 ? s.t : s.b) * Math.sign(q) * Math.abs(q) ** e, ww * Math.sign(c) * Math.abs(c) ** e); uv.push(i / nu, j / nr); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nr; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const r of [0, nu]) { const c = pos.length / 3, s = at(r / nu); pos.push(s.x, s.y, 0); uv.push(r / nu, .5); for (let j = 0; j < nr; j++) r ? idx.push(c, r * w + j + 1, r * w + j) : idx.push(c, r * w + j, r * w + j + 1); }
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  return geo(pos, uv, idx);
}
// limb or pipe whose radius changes along its length
export function tube(pts, r, { n = 40, s = 16 } = {}) {
  const c = line(pts), g = new THREE.TubeGeometry(c, n, 1, s, false), p = g.attributes.position, R = Array.isArray(r) ? r : [r, r], o = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, f = t * (R.length - 1), k = Math.min(R.length - 2, Math.floor(f)), q = f - k, rad = R[k] + (R[k + 1] - R[k]) * q * q * (3 - 2 * q); c.getPointAt(t, o);
    for (let j = 0; j <= s; j++) { const a = i * (s + 1) + j; v.fromBufferAttribute(p, a).sub(o).multiplyScalar(rad).add(o); p.setXYZ(a, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
export const rod = (a, b, r, r2 = r, s = 20) => { const A = V(a), B = V(b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), s, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
// flat plate cut from an outline [[x,y]...] with rounded edges, standing at depth z
export function plate(outline, z, thick, { bevel = .006, holes = [] } = {}) {
  const mk = (C, o) => { const s = new C(); o.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; }, s = mk(THREE.Shape, outline);
  holes.forEach(h => s.holes.push(Array.isArray(h) ? mk(THREE.Path, h) : new THREE.Path().absarc(h.x, h.y, h.r, 0, Math.PI * 2, true)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, z); return g;
}
export const spin = (pts, seg = 72) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); return g; };   // turned part with its axle along z
