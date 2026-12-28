const C = CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const codes = ['en', 'ar', 'fr'];
let saved; try { saved = localStorage.getItem('lang') } catch {}
let L = Math.max(0, codes.indexOf([saved, C.defaultLang, ...navigator.languages].map(l => (l || '').slice(0, 2)).find(l => codes.includes(l))));
const t = k => C.T[k][L];
// names without an extension are the bundled two-size WebP art
const full = f => 'assets/' + (f.includes('.') ? f : f + '.webp'), thumb = f => 'assets/' + (f.includes('.') ? f : f + '-s.webp');

// particles
const cv = $('#fx'), x = cv.getContext('2d'), P = [], pink = ['#ff5fa2', '#ffc1da', '#e8b84b', '#c9a6ff', '#fff'];
let running = false;
const size = () => { const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r; x.setTransform(r, 0, 0, r, 0, 0) };
addEventListener('resize', size); size();
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
function add(px, py, vx, vy, g, life, ch, s = 18, c = pick(pink)) {
  if (motion.matches || P.length > 450) return;
  P.push({ px, py, vx, vy, g, life, ch, s, c });
  if (!running) { running = true; last = 0; requestAnimationFrame(draw) }
}
let last = 0;
function draw(ts) {
  const k = last ? Math.min(3, (ts - last) / 16.7) : 1; last = ts; // same speed on 60 and 120 Hz
  x.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = P.length; i--;) {
    const p = P[i]; p.px += p.vx * k; p.py += p.vy * k; p.vy += p.g * k;
    x.globalAlpha = Math.min(1, p.life / 30); x.fillStyle = p.c;
    if (p.ch) { x.font = p.s + 'px serif'; x.fillText(p.ch, p.px, p.py) } else x.fillRect(p.px, p.py, 4, 6);
    if ((p.life -= k) < 0) P.splice(i, 1);
  }
  running = P.length > 0; if (running) requestAnimationFrame(draw);
}
const burst = (px = innerWidth / 2, py = innerHeight / 2, n = 90) => { while (n--) add(px, py, rnd(-6, 6), rnd(-10, 3), .18, rnd(60, 130), pick(['♥', '✦', '', '', '🌸']), rnd(12, 24)) };
function firework() {
  const px = rnd(40, innerWidth - 40), py = rnd(60, innerHeight * .55), color = pick(['#ff4f9a', '#f4c45a']);
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, v = rnd(2, 5); add(px, py, Math.cos(a) * v, Math.sin(a) * v, .05, 65, '', 18, color) }
}
// Reduced motion: a still card replaces the particles and stays until closed
function card(key) {
  const box = $('#toast'); box.dataset.key = key; box.textContent = '';
  setTimeout(() => { // filled after a beat so screen readers announce it
    box.innerHTML = `<span aria-hidden="true">🎆🎂💖🎉🎆</span><strong>${t(key)}</strong><button class="btn">${t('close')}</button>`;
    box.lastChild.onclick = () => box.textContent = '';
  }, 50);
}
addEventListener('keydown', e => { if (e.key === 'Escape') $('#toast').textContent = '' });
function celebrate(key = 'yay') {
  if (motion.matches) card(key);
  for (let i = 0; i < 8; i++) setTimeout(firework, i * 400);
  burst();
  for (let i = 0; i < 14; i++) add(rnd(0, innerWidth), innerHeight + rnd(0, 150), rnd(-.4, .4), rnd(-4, -2), 0, 320, '🎈', 34);
}
setInterval(() => { if (!document.hidden) add(rnd(0, innerWidth), -20, rnd(-.6, .6), rnd(.8, 1.8), 0, 500, pick(['🌸', '🌸', '♥', '✦', '🦋']), rnd(12, 20)) }, 900);

// music: assets/music.mp3, with a built-in synth as fallback
const audio = new Audio(C.music); audio.loop = true;
audio.volume = .5; const fixedVolume = audio.volume !== .5; // iPhone ignores audio.volume
let vol = audio.volume = C.volume, gain;
const N = [7,7,9,7,12,11,7,7,9,7,14,12,7,7,19,16,12,11,9,17,17,16,12,14,12];
const D = [3,1,4,4,4,8,3,1,4,4,4,8,3,1,4,4,4,4,8,3,1,4,4,4,8];
let ctx, timer, note = 0, playing = false, synthOnly = false, failed = false, resumeLater = false;
function status() { $('#status').textContent = failed ? t('err') : '♪ ' + t(playing ? 'on' : 'off'); $('#play').textContent = playing ? '❚❚' : '▶' }
function synth() {
  clearTimeout(timer); if (!playing) return;
  if (!ctx) { failed = true; playing = false; return status() }
  const i = note++ % N.length, d = D[i] * .14, o = ctx.createOscillator(), g = ctx.createGain(), now = ctx.currentTime;
  o.type = 'triangle'; o.frequency.value = 523.25 * 2 ** (N[i] / 12);
  g.gain.setValueAtTime(Math.max(.001, vol * .3), now); g.gain.exponentialRampToValueAtTime(.001, now + d + .3);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(now + d + .3);
  timer = setTimeout(synth, d * 1000 + (i === N.length - 1 ? 1500 : 0));
}
function play() {
  playing = true;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
    if (fixedVolume && !gain && location.protocol !== 'file:') { gain = ctx.createGain(); gain.gain.value = vol; ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination) }
  } catch {}
  if (synthOnly) synth(); else audio.play().catch(e => {
    if (e.name === 'AbortError') return;
    if (e.name === 'NotAllowedError') { playing = false; return status() }
    synthOnly = true; synth();
  });
  status();
}
function pause() { playing = false; clearTimeout(timer); audio.pause(); status() }
$('#play').onclick = () => playing ? pause() : play();
$('#vol').value = vol; $('#vol').oninput = e => { vol = audio.volume = +e.target.value; if (gain) gain.gain.value = vol };
document.addEventListener('visibilitychange', () => { if (document.hidden) { resumeLater = playing; if (playing) pause() } else if (resumeLater) play() });

// countdown (visitor's local time)
const [Y, M, Dd] = C.birthday, target = new Date(Y, M - 1, Dd);
const isToday = () => new Date().toDateString() === target.toDateString();
let opened = false, partied = false;
const put = (s, v) => { if ($(s).textContent !== v) $(s).textContent = v };
function tick() {
  const left = target - new Date(), s = Math.max(0, Math.floor(left / 1000)), state = left > 0 ? 0 : isToday() ? 1 : 2;
  put('#countT', t(['count', 'day', 'after'][state]));
  put('#msg', state ? t(state === 1 ? 'today' : 'wishes') : '');
  $('#clock').style.display = state ? 'none' : 'flex';
  $('#clock').innerHTML = [[s / 86400, 'd'], [s / 3600 % 24, 'h'], [s / 60 % 60, 'm'], [s % 60, 's']].map(([v, k]) => `<div><b>${Math.floor(v)}</b>${t(k)}</div>`).join('');
  if (opened && !partied && state === 1) { partied = true; celebrate() }
}

// gift intro: a 12-sided hat box built from CSS 3D faces
const intro = $('#intro'), rig = $('#rig'), locked = [$('main'), $('nav')];
const lock = on => { locked.forEach(e => e.inert = on); document.body.style.overflow = on ? 'hidden' : '' };
const gon = [...Array(12)].map((_, i) => { const r = (i * 30 + 15) * Math.PI / 180; return `${50 + 50 * Math.sin(r)}% ${50 + 50 * Math.cos(r)}%` });
const ring = (cls, z) => [...Array(12)].map((_, i) => `<i class="${cls}${i % 2 ? ' alt' : ''}${i % 3 ? '' : ' r'}" style="--sh:${(1 - Math.cos(i * Math.PI / 6)) * .2};transform:rotateY(${i * 30}deg) translateZ(${z}px)"></i>`).join('');
const bow = turn => `<div style="transform:translateY(-64px) rotateY(${turn}deg)"><i class="tail"></i><i class="tail t2"></i><i class="loop"></i><i class="loop l2"></i><i class="knot"></i></div>`;
rig.innerHTML = `<i class="base" style="clip-path:polygon(${gon})"></i>${ring('side', 75)}<div class="lid">${ring('rim', 81)}<i class="top" style="clip-path:polygon(${gon})"></i>${bow(0)}${bow(90)}</div>`;
const STAGES = [0, 700, 1600, 2300, 3700, 4500];
let timers = [], touched = false;
function magic() {
  const r = $('#scene').getBoundingClientRect(), px = r.x + r.width / 2, py = r.y + r.height * .5;
  burst(px, py, 140);
  for (let i = 0; i < 14; i++) add(px, py, rnd(-3, 3), rnd(-6, -2), .02, rnd(140, 220), '🦋', rnd(16, 30));
}
function openGift() {
  if (intro.classList.contains('s1')) return;
  if (!touched) play(); // music starts with her tap, unless she already chose with the player
  rig.style.transform = getComputedStyle(rig).transform; rig.style.animation = 'none'; rig.offsetWidth;
  rig.style.transform = 'rotateX(-24deg) rotateY(0deg)';
  const step = i => { intro.classList.add('s' + (i + 1)); if (i === 2) magic(); if (i === 5) $('#enter').focus({ preventScroll: true }) };
  if (motion.matches) STAGES.forEach((_, i) => step(i)); else timers = STAGES.map((ms, i) => setTimeout(step, ms, i));
}
function wrapGift() { timers.forEach(clearTimeout); intro.className = ''; rig.removeAttribute('style'); $('.page').scrollTop = 0; lock(true) }
function enter() {
  opened = true; intro.classList.add('gone'); lock(false); burst();
  setTimeout(() => { $('#age').style.transform = 'rotateX(90deg)'; setTimeout(() => { $('#age').textContent = '14'; $('#age').style.transform = '' }, 600) }, 1600);
}
function renderCard() {
  const parts = C.letter[L].split('\n\n');
  $('#cardName').textContent = C.name[L];
  $('#cardLines').replaceChildren(...C.card.map((n, i) => { const p = document.createElement('p'); p.className = 'line'; p.textContent = parts[n] || ''; p.style.setProperty('--d', 1.1 + i * .7 + 's'); return p }));
}
lock(true);
$('#openBtn').onclick = $('#scene').onclick = openGift;
$('#enter').onclick = enter; $('#rewrap').onclick = wrapGift;
$('#replay').onclick = () => { scrollTo({ top: 0, behavior: 'instant' }); wrapGift() };
$('#play').addEventListener('click', () => touched = true);
$$('[data-w]').forEach(b => { b.ariaPressed = b.dataset.w === '0'; b.onclick = () => { intro.dataset.wrap = b.dataset.w; $$('[data-w]').forEach(o => o.setAttribute('aria-pressed', o === b)) } });
$$('[data-l]').forEach(b => b.onclick = () => { $('#lang').value = b.dataset.l; $('#lang').onchange({ target: $('#lang') }) });

// letters
const sealed = [$('#letter'), $('#secretS')];
function paper(i) {
  const sec = sealed[i]; sec.querySelector('.paper')?.remove();
  if (!sec.classList.contains('open')) return;
  const div = document.createElement('div'); div.className = 'paper';
  (i ? C.secret : C.letter)[L].split('\n\n').forEach((line, n) => { const p = document.createElement('p'); p.textContent = line; p.style.animationDelay = n * .6 + 's'; div.append(p) });
  sec.append(div);
}
sealed.forEach((sec, i) => sec.querySelector('.env').onclick = e => { sec.classList.toggle('open'); paper(i); e.currentTarget.setAttribute('aria-expanded', sec.classList.contains('open')); burst(e.clientX || undefined, e.clientY || undefined, 40) });

// gallery and lightbox
const lb = $('#lb'), big = lb.querySelector('img'); let at = 0;
const show = i => { at = (i + C.gallery.length) % C.gallery.length; big.className = ''; big.src = full(C.gallery[at]); big.alt = t('pic') + ' ' + (at + 1); if (!lb.open) lb.showModal() };
C.gallery.forEach((f, i) => {
  const b = document.createElement('button'), bundled = !f.includes('.');
  b.innerHTML = `<img src="${thumb(f)}" ${bundled ? `srcset="${thumb(f)} 400w, ${full(f)} 750w" sizes="(max-width:600px) 45vw, 300px"` : ''} alt="" loading="lazy">`;
  b.onclick = () => show(i); b.firstChild.onerror = () => b.hidden = true; $('#grid').append(b);
});
$$('[data-go]').forEach(b => b.onclick = () => +b.dataset.go ? show(at + +b.dataset.go) : lb.close());
big.onclick = e => { big.style.transformOrigin = `${e.offsetX / big.clientWidth * 100}% ${e.offsetY / big.clientHeight * 100}%`; big.classList.toggle('zoom') };
lb.onclick = e => { if (e.target === lb) lb.close() };
lb.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) show(at + (L === 1 ? -d : d)) };
let touchX;
lb.ontouchstart = e => touchX = e.touches[0].clientX;
lb.ontouchend = e => { const d = e.changedTouches[0].clientX - touchX; if (Math.abs(d) > 50 && !big.className) show(at + ((d < 0) !== (L === 1) ? 1 : -1)) };

// cake
let wishKey = '';
$('#candles').innerHTML = '<i></i>'.repeat(14);
const setCake = (lit, key) => { $('#candles').classList.toggle('lit', lit); wishKey = key; $('#wish').textContent = t(key); $('#blow').disabled = !lit };
$('#light').onclick = $('#cakeBox').onclick = () => setCake(true, 'wish');
$('#blow').onclick = () => { setCake(false, 'done'); celebrate('done') };
$('#party').onclick = () => celebrate();

// kitten and gift cards
const img = n => `<img src="${thumb(n)}" alt="">`;
const kittens = ['kitten', 'kitten-sleep.svg', 'kitten-cup.svg', 'kitten-box.svg'].map(img);
function cards(box, faces, inside) {
  faces.forEach((face, i) => {
    const b = document.createElement('button'); b.className = 'card';
    b.draw = () => b.innerHTML = b.classList.contains('open') ? inside(i) : face;
    b.onclick = e => { b.classList.toggle('open'); b.draw(); burst(e.clientX || undefined, e.clientY || undefined, 30) };
    $(box).append(b);
  });
}
cards('#catCards', kittens, i => kittens[i] + t('c' + i));
cards('#giftCards', Array(5).fill('<span class="big">🎁</span>'), i => (i === 1 ? img('rose') : i === 2 ? img('kitten') : '') + t('g' + i));

// navigation and language
const nav = [['count','count','⏳'],['letter','letter','💌'],['secretS','secret','🔐'],['gallery','gallery','🖼️'],['cake','cake','🎂'],['fire','fire','🎆'],['cats','cats','🐱'],['gifts','gifts','🎁']];
$('#links').innerHTML = nav.map(n => `<a href="#${n[0]}" data-k="${n[1]}">${n[2]}</a>`).join('');
function apply() {
  document.documentElement.lang = codes[L]; document.documentElement.dir = L === 1 ? 'rtl' : 'ltr';
  document.title = t('title'); $('#lang').value = L;
  $$('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  $$('[data-k]').forEach(a => { a.title = t(a.dataset.k); a.ariaLabel = a.title });
  $$('.card').forEach(b => b.draw());
  $$('[data-a]').forEach(e => e.setAttribute('aria-label', t(e.dataset.a)));
  $$('[data-alt]').forEach(e => e.alt = t(e.dataset.alt));
  $$('#grid img').forEach((e, i) => e.alt = t('pic') + ' ' + (i + 1));
  lb.setAttribute('aria-label', t('gallery'));
  paper(0); paper(1); renderCard(); $$('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === L)); if (wishKey) $('#wish').textContent = t(wishKey);
  status(); tick();
  if ($('#toast').firstChild) card($('#toast').dataset.key);
}
$('#lang').onchange = e => { L = +e.target.value; try { localStorage.setItem('lang', codes[L]) } catch {} apply() };
const spy = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) $$('#links a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + e.target.id)) }), { rootMargin: '-45% 0px -50%' });
$$('section').forEach(s => spy.observe(s));
apply(); setInterval(tick, 1000);
