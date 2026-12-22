/* Kafmax Powerbikes. Edit the bikes, colours and WhatsApp number here. */
const PHONE = '2348072470751';
const BODIES = [['race', 'Superbike'], ['street', 'Street'], ['tour', 'Tourer']];
const PAINTS = [['danfo', 'Danfo Yellow', '#f5b301', '#0d0f11'], ['lagoon', 'Lagoon Green', '#1c6d70', '#0d0f11'], ['laterite', 'Laterite Red', '#b3361d', '#0d0f11'], ['harmattan', 'Harmattan Sand', '#cdb389', '#0d0f11'], ['midnight', 'Midnight Blue', '#1c2c4a', '#d9dcdc']];
// figures are samples: engine size, power, weight
const BIKES = [
  { id: 'eko', name: 'Eko 1000', body: 'race', paint: 'danfo', r: .8, fig: ['998 cc', '200 hp', '196 kg'] },
  { id: 'harmattan', name: 'Harmattan 900', body: 'street', paint: 'harmattan', r: 1.3, fig: ['889 cc', '115 hp', '189 kg'] },
  { id: 'lagoon', name: 'Lagoon GT', body: 'tour', paint: 'lagoon', r: 1.3, fig: ['1,050 cc', '140 hp', '238 kg'] },
  { id: 'laterite', name: 'Laterite 650', body: 'street', paint: 'laterite', r: .8, fig: ['649 cc', '95 hp', '178 kg'] },
  { id: 'midnight', name: 'Midnight RR', body: 'race', paint: 'midnight', r: 1.3, fig: ['998 cc', '212 hp', '192 kg'] }
];
const CHAPTERS = [[0, 'The garage'], [.15, 'The machine'], [.36, 'The cockpit'], [.53, 'The tunnel'], [.7, 'The bridge'], [.9, 'The long way']];
const FILM_V = '1';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const still = document.documentElement.classList.contains('still');
const lite = (navigator.deviceMemory || 8) <= 4;   // weaker computers and phones keep fewer pictures ready
const nameOf = (list, id) => list.find(x => x[0] === id)[1];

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

/* ---------- engine sound, made live in the browser ---------- */
const engine = {
  on: false, held: false, rpm: 1100,
  make() {
    const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = A.createGain(), comp = A.createDynamicsCompressor(), low = this.low = A.createBiquadFilter(), drive = A.createWaveShaper();
    out.gain.value = 0; low.type = 'lowpass'; low.Q.value = 1.2; drive.curve = Float32Array.from({ length: 512 }, (_, i) => Math.tanh((i / 256 - 1) * 2.6));
    this.osc = [[.5, 'sawtooth', .34], [1, 'sawtooth', .3], [1.5, 'triangle', .2], [2, 'square', .09], [4, 'sawtooth', .05]].map(([k, type, g]) => { const o = A.createOscillator(), v = A.createGain(); o.type = type; o.detune.value = Math.random() * 12 - 6; v.gain.value = g; o.connect(v).connect(drive); o.start(); return [o, k]; });
    const len = A.sampleRate, b = A.createBuffer(1, len, len), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const n = A.createBufferSource(), nf = A.createBiquadFilter(), ng = this.noise = A.createGain(); n.buffer = b; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .6; ng.gain.value = .04; n.connect(nf).connect(ng).connect(drive); n.start();
    drive.connect(low).connect(out).connect(comp).connect(A.destination);
  },
  set(rpm) { this.rpm = rpm; if (!this.ctx) return; const t = this.ctx.currentTime, f = rpm / 30, k = clamp((rpm - 1000) / 11000); this.osc.forEach(([o, m]) => o.frequency.setTargetAtTime(f * m, t, .03)); this.low.frequency.setTargetAtTime(300 + k * 3600, t, .05); this.noise.gain.setTargetAtTime(.03 + k * .12, t, .05); this.out.gain.setTargetAtTime(this.on || this.held ? .1 + k * .13 : 0, t, .08); },
  wake() { if (!this.ctx) this.make(); this.ctx.resume(); }
};
$('#sound').onclick = e => { engine.on = !engine.on; if (engine.on) engine.wake(); engine.set(engine.rpm); const b = e.currentTarget; b.setAttribute('aria-pressed', engine.on); b.lastElementChild.textContent = engine.on ? 'Sound on' : 'Sound off'; };
document.addEventListener('visibilitychange', () => { if (engine.ctx) document.hidden ? engine.ctx.suspend() : engine.ctx.resume(); });

/* ---------- line-up ---------- */
$('#track').innerHTML = BIKES.map((b, i) => `<article class="bike" style="--r:${b.r}">
  <div class="pic"><img src="img/${b.id}.webp" alt="${b.name}, a ${nameOf(BODIES, b.body).toLowerCase()} in ${nameOf(PAINTS, b.paint)}" width="${b.r < 1 ? 880 : 1300}" height="${b.r < 1 ? 1100 : 1000}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></div>
  <h3>${b.name}</h3><p class="kind">${nameOf(BODIES, b.body)} in ${nameOf(PAINTS, b.paint)}</p>
  <div class="fig">${b.fig.map((f, k) => `<span><b>${f}</b>${['Engine', 'Power', 'Weight'][k]}</span>`).join('')}</div>
  <button type="button" data-body="${b.body}" data-paint="${b.paint}">Make this one yours</button></article>`).join('');

/* ---------- make it yours ---------- */
let body = 'race', paint = 'danfo', angle = 0, spun = 0;
$('#bodies').insertAdjacentHTML('beforeend', BODIES.map(([id, n]) => `<label><input type="radio" name="body" value="${id}"${id === body ? ' checked' : ''}><span>${n}</span></label>`).join(''));
$('#paints').insertAdjacentHTML('beforeend', PAINTS.map(([id, n, c, s]) => `<label title="${n}"><input type="radio" name="paint" value="${id}" aria-label="${n}"${id === paint ? ' checked' : ''}><span style="--c:${c};--s:${s}"></span></label>`).join(''));
$('#askbike').innerHTML = BIKES.map(b => `<option>${b.name}</option>`).join('') + '<option value="" id="own"></option><option>I am not sure yet</option>';
const turn = new Reel($('#bike'), 40); let started = false;
const label = () => `${nameOf(BODIES, body)} in ${nameOf(PAINTS, paint)}`;
function choose(b, p) {
  body = b; paint = p; $(`#bodies [value=${b}]`).checked = true; $(`#paints [value=${p}]`).checked = true;
  $('#mine').textContent = label(); $('#own').textContent = $('#own').value = 'My own: ' + label();
  if (started) turn.load(`film/${b}-${p}.bin?v=${FILM_V}`).catch(() => { });
}
const face = () => { const n = turn.n || 30, a = ((angle % 360) + 360) % 360; turn.want = Math.round(a / 360 * n) % n; turn.pump(); turn.draw(); $('#turn').setAttribute('aria-valuenow', Math.round(a)); };
turn.near = function (i, has) { const n = this.n; for (let d = 0; d <= n / 2; d++) { const a = (i - d + n) % n, b = (i + d) % n; if (has(a)) return a; if (has(b)) return b; } return -1; };   // the turntable wraps round
$('#bodies').onchange = $('#paints').onchange = () => choose($('#bodies :checked').value, $('#paints :checked').value);
choose(body, paint);
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); started = true; choose(body, paint); } }, { rootMargin: '900px' }).observe($('#build'));
{ const t = $('#turn'); let x = null;
  t.onpointerdown = e => { x = e.clientX; spun = 0; t.setPointerCapture(e.pointerId); };
  t.onpointermove = e => { if (x === null) return; const d = (e.clientX - x) * .55; x = e.clientX; spun = d; angle -= d; t.classList.add('used'); face(); };
  t.onpointerup = t.onpointercancel = () => x = null;
  t.onkeydown = e => { const k = { ArrowLeft: 12, ArrowRight: -12 }[e.key]; if (k) { e.preventDefault(); angle += k; t.classList.add('used'); face(); } };
  t.idle = () => { if (x === null && Math.abs(spun) > .15) { spun *= .93; angle -= spun; face(); } }; }
$('#track').onclick = e => { const b = e.target.closest('button'); if (!b) return; choose(b.dataset.body, b.dataset.paint); go('#build'); };
$('#askbuild').addEventListener('click', () => { $('#own').selected = true; });
{ const b = $('#rev'), hold = v => { engine.held = v; if (v) engine.wake(); }; b.onpointerdown = e => { b.setPointerCapture(e.pointerId); hold(true); }; b.onpointerup = b.onpointercancel = b.onblur = () => hold(false); b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } }; b.onkeyup = () => hold(false); b.oncontextmenu = e => e.preventDefault(); }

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
  const list = $$('.stage>.say').slice(1); list.forEach((el, i) => el.insertAdjacentHTML('beforebegin', `<img class="shot" src="img/ride-${i + 2}.webp" alt="" width="1280" height="720" loading="lazy">`));
}
const bars = 26; $('#revs').innerHTML = Array.from({ length: bars }, (_, i) => `<i style="height:${10 + i * .9}px"></i>`).join(''); const bar = [...$('#revs').children];
const film = new Reel($('#film'), lite ? 12 : innerWidth < 760 ? 18 : 26); film.onshow = () => { film.onshow = null; $('#film').classList.add('on'); $('.stage').classList.add('rolling'); };
const tall = matchMedia('(max-aspect-ratio:4/5)'); let filmed = '';
function getFilm() { const k = tall.matches ? 'tall' : 'wide'; if (still || filmed === k) return; filmed = k; $('#load').classList.remove('off'); film.load(`film/ride-${k}.bin?v=${FILM_V}`, d => { $('#load').textContent = 'Warming up ' + Math.round(d * 100) + '%'; if (d > .12) $('#load').classList.add('off'); }).catch(() => { $('#load').classList.add('off'); filmed = ''; }); }
if (navigator.connection?.saveData) $('#load').classList.add('off'); else { document.readyState === 'complete' ? getFilm() : addEventListener('load', getFilm); tall.onchange = getFilm; }

let at = 0, lastY = scrollY, speed = 0, lit = -1, shown = -1, mx = 0, my = 0, px = 0, py = 0, tilt = 0, sizes = null, tx = 0;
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
  // engine follows the scroll, or the button when it is held
  const target = engine.held ? 11800 : inRide ? 1150 + speed / 3.2 * 9800 : 1150; engine.set(engine.rpm + (Math.min(target, 12200) - engine.rpm) * (1 - Math.exp(-dt * (engine.held ? 3.4 : 5))) + (Math.random() - .5) * 26);
  if (!still && inRide) {
    const p = clamp((y - S.rt) / S.rh); at += (p - at) * (1 - Math.exp(-dt * 9)); if (Math.abs(p - at) < .0004) at = p;
    if (film.n) film.seek(at * (film.n - 1));
    px += (mx - px) * .06; py += (my - py) * .06; if (S.W > 860) $('#film').style.transform = `scale(1.035) translate(${(-px * 1.6).toFixed(3)}%,${(-py * 1.6).toFixed(3)}%)`;
    says.forEach(([el, a, b]) => el.classList.toggle('on', at >= a && at <= b));
    const c = CHAPTERS.findLastIndex(k => at >= k[0]); if (c !== chapter) { chapter = c; $('#chapter').textContent = CHAPTERS[c][1]; $('#num').textContent = c + 1; }
    const k = Math.round((engine.rpm - 700) / 11000 * bars); if (k !== lit) { lit = k; bar.forEach((b, i) => b.className = i < k ? i > bars * .78 ? 'on hot' : 'on' : ''); }
    const kmh = Math.round(clamp(speed / 3.2) * 299); if (kmh !== shown) { shown = kmh; $('#kmh').textContent = kmh; const s = still || kmh < 8 ? '' : (1 + kmh / 299 * .16).toFixed(3) + ' 1'; says.forEach(([el]) => { if (el.style.scale !== s && (el.classList.contains('on') || !s)) el.style.scale = s; }); }   // words stretch with speed
  }
  if (S.pinned && y > S.lt - S.H && y < S.lt + S.w + S.H) { const x = clamp((y - S.lt) / (S.w || 1)) * S.w; tilt += (clamp(speed * 1.5, 0, 5) - tilt) * .1; if (Math.abs(x - tx) > .2 || tilt > .05) { tx = x; track.style.transform = `translate3d(${-x}px,0,0) skewX(${(-tilt).toFixed(2)}deg)`; } }
  if (!still && y > S.gt - S.H && y < S.gt + S.gh + S.H) { const p = clamp((y - S.gt + S.H * .25) / (S.gh * .8)), e = p * p * (3 - 2 * p), small = S.W < 760; pic.style.clipPath = `inset(${(small ? 24 : 17) * (1 - e)}% ${(small ? 10 : 29) * (1 - e)}%)`; growText.classList.toggle('on', p > .82); }
  $('#turn').idle(); const nd = clamp((engine.rpm - 600) / 11600); if (Math.abs(nd - (tick.nd || 0)) > .004) { tick.nd = nd; $('#needle').style.transform = `scaleX(${nd.toFixed(3)})`; $('#bike').style.transform = engine.held ? `translate(${(Math.random() - .5) * 2.4}px,${(Math.random() - .5) * 2.4}px)` : ''; }
  paintHead(y);
}
requestAnimationFrame(tick);
