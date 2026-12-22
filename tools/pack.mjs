// Packs the film frames in out/rwide and out/rtall into single files. Rough frames go first, so the film plays before it has all arrived.
// File layout: count, then [frame number, size] for each picture (32-bit), then the pictures themselves.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'public/film'); fs.mkdirSync(out, { recursive: true });
const order = n => { const seen = new Set(), list = []; for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!seen.has(i)) { seen.add(i); list.push(i); } return list; };
for (const k of ['wide', 'tall']) {
  const d = path.join(root, 'out/r' + k), pics = fs.readdirSync(d).filter(f => f.endsWith('.webp')).sort().map(f => fs.readFileSync(path.join(d, f))), list = order(pics.length), head = Buffer.alloc(4 + list.length * 8);
  head.writeUInt32LE(list.length, 0); list.forEach((i, n) => { head.writeUInt32LE(i, 4 + n * 8); head.writeUInt32LE(pics[i].length, 8 + n * 8); });
  const all = Buffer.concat([head, ...list.map(i => pics[i])]); fs.writeFileSync(path.join(out, `road-${k}.bin`), all); console.log(k, pics.length, 'frames', (all.length / 1048576).toFixed(2) + ' MB');
}
