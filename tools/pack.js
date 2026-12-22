// Packs the filmed frames into single files for the site. Rough frames go first, so the film plays before it has all arrived.
// File layout: count, then [frame number, size] for each picture (32-bit), then the pictures themselves.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'public/film'), img = path.join(root, 'public/img');
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(img, { recursive: true });
const order = n => { const seen = new Set(), list = []; for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); list.push(i); } return list; };
function pack(files, name) {
  const pics = files.map(f => fs.readFileSync(f)), list = order(pics.length), head = Buffer.alloc(4 + list.length * 8);
  head.writeUInt32LE(list.length, 0); list.forEach((i, k) => { head.writeUInt32LE(i, 4 + k * 8); head.writeUInt32LE(pics[i].length, 8 + k * 8); });
  const all = Buffer.concat([head, ...list.map(i => pics[i])]); fs.writeFileSync(path.join(out, name + '.bin'), all); console.log(name, pics.length, 'frames', (all.length / 1048576).toFixed(2) + ' MB');
}
for (const k of ['wide', 'tall']) { const d = path.join(root, 'out', k); pack(fs.readdirSync(d).filter(f => f.endsWith('.webp')).sort().map(f => path.join(d, f)), 'ride-' + k); }
const T = path.join(root, 'out/turn');
if (fs.existsSync(T)) for (const b of ['race', 'street', 'tour']) for (const p of ['danfo', 'lagoon', 'laterite', 'harmattan', 'midnight']) {
  const files = Array.from({ length: 30 }, (_, i) => path.join(T, `turn-${b}-${p}-${i}-30.webp`)); if (files.every(f => fs.existsSync(f))) pack(files, `${b}-${p}`); else console.log('not finished:', b, p); }
[0, 37, 66, 90, 115, 144].forEach((f, i) => fs.copyFileSync(path.join(root, 'out/wide', String(f).padStart(3, '0') + '.webp'), path.join(img, `ride-${i + 1}.webp`)));
fs.copyFileSync(path.join(root, 'out/tall/000.webp'), path.join(img, 'ride-tall.webp'));
