/* Kafmax Powerbikes. Edit the bikes and the WhatsApp number here. */
const PHONE = '2348072470751';
// cc = engine size, hp = the maker's power figure (metric horsepower), r = picture shape (width / height)
const BIKES = [
  { id: 'panigale', name: 'Ducati Panigale V4 SP2', r: 1.3, cc: 1103, hp: 215.5, engine: 'V4', fact: 'The 30° Anniversario 916 edition. Ducati numbered 500 of them.' },
  { id: 's1000rr', name: 'BMW S 1000 RR', r: 1.3, cc: 999, hp: 193, engine: 'Inline four', fact: 'The first generation, in yellow, from 2010.' },
  { id: 'h2', name: 'Kawasaki Ninja H2 Carbon', r: 1.3, cc: 998, hp: 231, engine: 'Supercharged four', fact: 'Supercharged from the factory. This one was used in Top Gun: Maverick.' },
  { id: 'fireblade', name: 'Honda CBR1000RR Fireblade SP', r: 1.1, cc: 999, hp: 192, engine: 'Inline four', fact: 'Seen in Jakarta in 2018, on gold wheels.' },
  { id: 'hayabusa', name: 'Suzuki Hayabusa', r: 1.3, cc: 1340, hp: 197, engine: 'Inline four', fact: 'The biggest engine here. Its name is Japanese for peregrine falcon.' },
  { id: 'r1', name: 'Yamaha YZF-R1', r: 1, cc: 998, hp: 200, engine: 'Crossplane four', fact: 'The 2015 model, with a crossplane crankshaft.' }
];
const CHAPTERS = [[0, 'The rider'], [.151, 'The key'], [.302, 'The throttle'], [.459, 'The city'], [.624, 'The tunnel'], [.831, 'The open road']];
const FILM_V = '1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const still = document.documentElement.classList.contains('still');
const lite = (navigator.deviceMemory || 8) <= 4;   // weaker computers and phones keep fewer pictures ready

/* ---------- film files: many pictures in one download, rough ones first so it can play early ---------- */
class Reel {
  constructor(canvas, keep = 26) { this.cv = canvas; this.c = canvas.getContext('2d'); this.keep = keep; this.blobs = []; this.made = new Map(); this.busy = new Set(); this.want = 0; this.shown = -1; this.n = 0; }
  async load(url, tell) {
    this.stop?.abort(); const ctl = this.stop = new AbortController(), r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(r.status + ' ' + url);
    const rd = r.body.getReader(); let buf = new Uint8Array(0), head = null, k = 0, got = 0; const blobs = [];
    const more = async () => { const { done, value } = await rd.read(); if (done) return false; const b = new Uint8Array(buf.length + value.length); b.set(buf); b.set(value, buf.length); buf = b; return true; };
    for (;;) {
      if (!head && buf.length >= 4) { const v = new DataView(buf.buffer, buf.byteOffset), n = v.getUint32(0, true), size = 4 + n * 8; if (buf.length >= size) { head = Array.from({ length: n }, (_, i) => [v.getUint32(4 + i * 8, true), v.getUint32(8 + i * 8, true)]); buf = buf.slice(size); this.reset(n, blobs); } }
      if (head) while (k < head.length && buf.length >= head[k][1]) { blobs[head[k][0]] = new Blob([buf.slice(0, head[k][1])], { type: 'image/webp' }); buf = buf.slice(head[k][1]); k++; got++; tell?.(got / head.length); this.pump(); }
      if (head && k === head.length) break;
      if (!(await more())) break;
    }
  }
  reset(n, blobs) { this.made.forEach(b => b.close?.()); this.made.clear(); this.busy.clear(); this.blobs = blobs; this.n = n; this.shown = -1; }
  near(i, has) { for (let d = 0; d < this.n; d++) { if (has(i - d)) return i - d; if (has(i + d)) return i + d; } return -1; }
  seek(i) { this.want = clamp(Math.round(i), 0, Math.max(0, this.n - 1)); this.pump(); this.draw(); }
  pump() {
    const blobs = this.blobs, dir = Math.sign(this.want - (this.last ?? 0)) || 1; this.last = this.want;
    for (const o of [0, dir, 2 * dir, -dir, 3 * dir, 4 * dir]) { if (this.busy.size > (lite ? 1 : 2)) return; const i = o ? this.want + o : this.near(this.want, j => blobs[j]); if (i < 0 || !blobs[i] || this.made.has(i) || this.busy.has(i)) continue;
      this.busy.add(i); createImageBitmap(blobs[i]).then(b => { if (blobs !== this.blobs) return b.close(); this.busy.delete(i); this.made.set(i, b); if (this.made.size > this.keep) { const far = [...this.made.keys()].sort((x, y) => Math.abs(y - this.want) - Math.abs(x - this.want))[0]; this.made.get(far).close(); this.made.delete(far); } this.draw(); this.pump(); }, () => this.busy.delete(i)); }
  }
  draw() { const i = this.near(this.want, j => this.made.has(j)); if (i < 0 || i === this.shown) return; const b = this.made.get(i); if (this.cv.width !== b.width || this.cv.height !== b.height) { this.cv.width = b.width; this.cv.height = b.height; } this.c.clearRect(0, 0, b.width, b.height); this.c.drawImage(b, 0, 0); this.shown = i; this.onshow?.(); }
}

/* ---------- engine sound: a real recording, looped, that climbs as you scroll ---------- */
const engine = {
  on: false, rpm: 0,
  async make() {
    const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = A.createGain(); this.out.gain.value = 0; this.low = A.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = 900; this.low.connect(this.out).connect(A.destination);
    const all = await A.decodeAudioData(await (await fetch('film/engine.mp3')).arrayBuffer()), sr = all.sampleRate, from = 1.5 * sr | 0, len = 3.6 * sr | 0, fade = .5 * sr | 0, loop = A.createBuffer(all.numberOfChannels, len, sr);
    for (let c = 0; c < all.numberOfChannels; c++) { const s = all.getChannelData(c), d = loop.getChannelData(c); for (let i = 0; i < len; i++) { const k = i < fade ? i / fade : 1; d[i] = s[from + i] * Math.sqrt(k) + (i < fade ? s[from + len + i] * Math.sqrt(1 - k) : 0); } }   // the end blends into the start
    const n = this.src = A.createBufferSource(); n.buffer = loop; n.loop = true; n.connect(this.low); n.start(); this.set(this.rpm);
  },
  set(k) { this.rpm = k; if (!this.src) return; const t = this.ctx.currentTime; this.src.playbackRate.setTargetAtTime(.95 + k * 1.5, t, .06); this.low.frequency.setTargetAtTime(900 + k * 7000, t, .08); this.out.gain.setTargetAtTime(this.on ? .75 + k * .8 : 0, t, .12); },
  wake() { if (!this.ctx) this.make().catch(() => { }); this.ctx.resume(); }
};
$('#sound').onclick = e => { engine.on = !engine.on; if (engine.on) engine.wake(); engine.set(engine.rpm); const b = e.currentTarget; b.setAttribute('aria-pressed', engine.on); b.lastElementChild.textContent = engine.on ? 'Sound on' : 'Sound off'; };
document.addEventListener('visibilitychange', () => { if (engine.ctx) document.hidden ? engine.ctx.suspend() : engine.ctx.resume(); });

/* ---------- the bikes ---------- */
$('#track').innerHTML = BIKES.map((b, i) => `<article class="bike" style="--r:${b.r}">
  <div class="pic"><img src="img/${b.id}.webp" alt="${b.name}" width="${Math.round(b.r * 1000)}" height="1000" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></div>
  <h3>${b.name}</h3>
  <div class="fig"><span><b>${b.hp} hp</b>Power</span><span><b>${b.cc.toLocaleString('en')} cc</b>Engine</span><span><b>${b.engine}</b>Layout</span></div>
  <button type="button" data-bike="${b.id}">Ask about it</button></article>`).join('');
$('#askbike').innerHTML = BIKES.map(b => `<option value="${b.name}" data-id="${b.id}">${b.name}</option>`).join('') + '<option>I am not sure yet</option>';
$('#track').onclick = e => { const b = e.target.closest('button'); if (!b) return; $(`#askbike [data-id=${b.dataset.bike}]`).selected = true; go('#ask'); };

/* ---------- two side by side ---------- */
const sides = $$('.side'), pair = ['panigale', 'h2'], bike = id => BIKES.find(b => b.id === id);
$('#bars').innerHTML = [['hp', 'Power'], ['cc', 'Engine size']].map(([k, t]) => `<section><h3>${t}</h3><div data-k="${k}"><p class="bar"><i></i><b></b></p><p class="bar"><i></i><b></b></p></div></section>`).join('');
function duel() {
  sides.forEach((s, i) => { const b = bike(pair[i]), img = s.querySelector('img'), src = `img/${b.id}.webp`; if (img.getAttribute('src') !== src) { img.src = src; img.alt = b.name; } s.querySelector('.fact').textContent = b.fact; });
  $$('#bars [data-k]').forEach(row => { const k = row.dataset.k, v = pair.map(id => bike(id)[k]), top = Math.max(...BIKES.map(b => b[k])); [...row.children].forEach((el, i) => { el.style.setProperty('--v', v[i] / top); el.classList.toggle('win', v[i] > v[1 - i]); el.lastElementChild.textContent = v[i].toLocaleString('en') + ' ' + k; }); });
}
sides.forEach((s, i) => { const pick = s.querySelector('select'); pick.innerHTML = BIKES.map(b => `<option value="${b.id}">${b.name}</option>`).join(''); pick.value = pair[i]; pick.onchange = () => { pair[i] = pick.value; duel(); }; }); duel();

/* ---------- ask on WhatsApp ---------- */
$('#form').onsubmit = e => {
  e.preventDefault(); const f = new FormData(e.target), v = k => (f.get(k) || '').trim();
  const text = ['Hello Kafmax, I would like to ask about a powerbike.', 'Bike: ' + v('bike'), 'Name: ' + v('name'), v('area') && 'Where I ride: ' + v('area'), v('more')].filter(Boolean).join('\n');
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
};

/* ---------- links jump past the pinned parts ---------- */
function go(id) { const t = $(id); if (!t) return; const y = id === '#top' ? 0 : t.getBoundingClientRect().top + scrollY; if (still || Math.abs(y - scrollY) > innerHeight * 3) scrollTo(0, y); else scrollTo({ top: y, behavior: 'smooth' }); t.setAttribute('tabindex', t.getAttribute('tabindex') ?? '-1'); t.focus({ preventScroll: true }); }
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); go(a.getAttribute('href')); } });

/* ---------- the ride ---------- */
const says = $$('.say').map(el => [el, +el.dataset.from, +el.dataset.to]), secs = $$('[data-head]'), head = $('#head'), ride = $('#ride'), lineup = $('#lineup'), track = $('#track'), grow = $('#grow'), pic = $('#growpic'), growText = $('#growtext');
if (still) {   // calm version: six pictures, no moving film
  const list = $$('.stage>.say').slice(1); list.forEach((el, i) => el.insertAdjacentHTML('beforebegin', `<img class="shot" src="img/road-${i + 2}.webp" alt="" width="1280" height="720" loading="lazy">`));
}
const bars = 26; $('#revs').innerHTML = Array.from({ length: bars }, (_, i) => `<i style="height:${10 + i * .9}px"></i>`).join(''); const bar = [...$('#revs').children];
const film = new Reel($('#film'), lite ? 12 : innerWidth < 760 ? 18 : 26); film.onshow = () => { film.onshow = null; $('#film').classList.add('on'); $('.stage').classList.add('rolling'); };
const tall = matchMedia('(max-aspect-ratio:4/5)'); let filmed = '';
function getFilm() { const k = tall.matches ? 'tall' : 'wide'; if (still || filmed === k) return; filmed = k; $('#load').classList.remove('off'); film.load(`film/road-${k}.bin?v=${FILM_V}`, d => { $('#load').textContent = 'Loading the ride ' + Math.round(d * 100) + '%'; if (d > .12) $('#load').classList.add('off'); }).catch(() => { $('#load').classList.add('off'); filmed = ''; }); }
if (navigator.connection?.saveData) $('#load').classList.add('off'); else { document.readyState === 'complete' ? getFilm() : addEventListener('load', getFilm); tall.onchange = getFilm; }

let at = 0, lastY = scrollY, speed = 0, lit = -1, mx = 0, my = 0, px = 0, py = 0, tilt = 0, sizes = null, tx = 0;
const measure = () => { const pinned = !still && innerWidth > 860; track.style.transform = ''; lineup.style.height = ''; const w = track.scrollWidth - innerWidth; if (pinned) lineup.style.height = innerHeight + Math.max(0, w) + 'px'; sizes = { pinned, w: Math.max(0, w), rt: ride.offsetTop, rh: ride.offsetHeight - innerHeight, lt: lineup.offsetTop, gt: grow.offsetTop, gh: grow.offsetHeight - innerHeight, W: innerWidth, H: innerHeight, tops: secs.map(k => k.offsetTop) }; tx = -1; };
addEventListener('resize', () => { if (innerWidth !== sizes.W || sizes.pinned) measure(); }); addEventListener('load', measure); document.fonts?.ready.then(measure); measure();
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
let headY = scrollY, chapter = -1;
function paintHead(y) { const s = secs[Math.max(0, sizes.tops.findLastIndex(t => t <= y + 40))]; head.classList.toggle('dark', s.dataset.head === 'dark'); const inRide = y < sizes.rt + sizes.rh; if (Math.abs(y - headY) > 6) { head.classList.toggle('away', y > headY && !inRide && !head.contains(document.activeElement)); headY = y; } if (inRide) head.classList.remove('away'); }

let before = performance.now();
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(250, now - before) / 1000; before = now; const y = scrollY, v = Math.abs(y - lastY) / Math.max(dt, .008) / sizes.H; lastY = y;
  speed += (Math.min(v, 7) - speed) * (1 - Math.exp(-dt * (v > speed ? 9 : 2.6))); if (v === 0) speed = Math.max(0, speed - dt * .12);
  const S = sizes, inRide = y < S.rt + S.rh + S.H;
  // the engine follows the scroll
  engine.set(engine.rpm + (clamp(speed / 3) - engine.rpm) * (1 - Math.exp(-dt * 5)));
  if (!still && inRide) {
    const p = clamp((y - S.rt) / S.rh); at += (p - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(p - at) < .0004) at = p;
    if (film.n) film.seek(at * (film.n - 1));
    px += (mx - px) * .06; py += (my - py) * .06; if (S.W > 860) $('#film').style.transform = `scale(1.035) translate(${(-px * 1.6).toFixed(3)}%,${(-py * 1.6).toFixed(3)}%)`;
    says.forEach(([el, a, b]) => el.classList.toggle('on', at >= a && at <= b));
    const c = CHAPTERS.findLastIndex(k => at >= k[0]); if (c !== chapter) { chapter = c; $('#chapter').textContent = CHAPTERS[c][1]; $('#num').textContent = c + 1; }
    const k = Math.round((.05 + engine.rpm * .95) * bars); if (k !== lit) { lit = k; bar.forEach((b, i) => b.className = i < k ? i > bars * .78 ? 'on hot' : 'on' : ''); }
    const st = engine.rpm < .03 ? '' : (1 + engine.rpm * .12).toFixed(3) + ' 1'; says.forEach(([el]) => { if (el.style.scale !== st && (el.classList.contains('on') || !st)) el.style.scale = st; });   // words stretch with speed
  }
  if (S.pinned && y > S.lt - S.H && y < S.lt + S.w + S.H) { const x = clamp((y - S.lt) / (S.w || 1)) * S.w; tilt += (clamp(speed * 1.5, 0, 5) - tilt) * .1; if (Math.abs(x - tx) > .2 || tilt > .05) { tx = x; track.style.transform = `translate3d(${-x}px,0,0) skewX(${(-tilt).toFixed(2)}deg)`; } }
  if (!still && y > S.gt - S.H && y < S.gt + S.gh + S.H) { const p = clamp((y - S.gt + S.H * .25) / (S.gh * .8)), e = p * p * (3 - 2 * p), small = S.W < 760; pic.style.clipPath = `inset(${(small ? 24 : 17) * (1 - e)}% ${(small ? 10 : 29) * (1 - e)}%)`; growText.classList.toggle('on', p > .82); }
  paintHead(y);
}
requestAnimationFrame(tick);
