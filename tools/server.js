// Local studio: serves this project and saves pictures the render page sends back.   npm run studio
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), port = +process.env.PORT || 5190;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json' };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'); let p = decodeURIComponent(u.pathname);
  if (q.method === 'POST' && p === '/save') {
    const f = path.join(root, u.searchParams.get('to') || '');
    if (!f.startsWith(path.join(root, 'out') + path.sep) && !f.startsWith(path.join(root, 'public') + path.sep)) { r.writeHead(403); return r.end(); }
    fs.mkdirSync(path.dirname(f), { recursive: true });
    return q.pipe(fs.createWriteStream(f)).on('finish', () => r.end('ok'));
  }
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', () => console.log('studio on http://127.0.0.1:' + port));
