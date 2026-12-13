const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };

let movies = [], view = 'home', cat = '', q = '', cur = null, hls = null, hl = [], si = 0, htimer, sx = null;
let favs = ls('favs', []), hist = ls('hist', []), prog = ls('prog', {}), ce = 0;
let tv = ls('tv', { on: /smart-?tv|tizen|web0s|webos|android tv|aftb|aftm|bravia|hbbtv|netcast|vidaa|viera/i.test(navigator.userAgent), speed: 6 });
const eps = m => m.episodes || [];

const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .06 }) : null;

const card = (m, i = 0) => `<div class="card" data-id="${m.id}" style="--i:${Math.min(i, 12)}"><div class="poster"><img loading="lazy" src="${esc(m.poster)}" alt="">${m.series ? `<span class="sb">زنجیرە • ${eps(m).length} ئەڵقە</span>` : ''}<button class="heart ${favs.includes(m.id) ? 'on' : ''}" data-fav="${m.id}" aria-label="دڵخواز">♥</button><div class="ov"><b dir="auto">${esc(m.title)}</b><span>★ ${esc(m.rating || '-')}</span></div></div></div>`;
const row = (t, ic, l, go) => l.length ? `<section class="rv"><div class="rh"><h2>${ic} ${esc(t)}</h2><button class="more" data-go="${go}">بینینی هەموو <span>‹</span></button></div><div class="row">${l.map(card).join('')}</div></section>` : '';
const grid = (t, l) => `<section class="rv"><div class="rh"><h2>${t}</h2></div>${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : '<p class="msg">هیچ فلمێک نییە</p>'}</section>`;

function hero() {
  const f = movies.filter(m => m.featured);
  hl = (f.length ? f : movies).slice(0, 6);
  if (!hl.length) return '';
  return `<div class="hero" id="hero">${hl.map(m => `<div class="hb" style="background-image:url('${esc(m.backdrop || m.poster)}')"></div>`).join('')}<div class="hin"><div class="ht" id="ht"></div><div class="cf"><div class="cfin" id="cfin">${hl.map((m, i) => `<div class="cfi" data-i="${i}"><img src="${esc(m.poster)}" alt=""></div>`).join('')}</div></div></div><div class="dots">${hl.map((_, i) => `<i data-d="${i}"></i>`).join('')}</div></div>`;
}

function setSlide(i) {
  const n = hl.length; if (!n) return;
  si = (i + n) % n; const m = hl[si], k = innerWidth < 820 ? .62 : 1;
  document.querySelectorAll('.hb').forEach((e, j) => e.classList.toggle('on', j === si));
  document.querySelectorAll('.dots i').forEach((e, j) => e.classList.toggle('on', j === si));
  document.querySelectorAll('.cfi').forEach((e, j) => {
    let d = j - si; if (d > n / 2) d -= n; if (d < -n / 2) d += n; const a = Math.abs(d);
    e.style.transform = `translateX(${-d * 120 * k}px) translateZ(${-a * 150}px) rotateY(${d * 42}deg) scale(${a ? 1 : 1.08})`;
    e.style.opacity = a > 2 ? 0 : 1 - a * .22; e.style.filter = `brightness(${1 - a * .28})`;
    e.style.zIndex = 10 - a; e.style.pointerEvents = a > 2 ? 'none' : 'auto';
  });
  $('#ht').innerHTML = `<span class="badge">★ فلمی تایبەت</span><h1 dir="auto">${esc(m.title)}</h1><div class="meta"><span>📅 ${esc(m.year || '-')}</span><span>${esc(m.category || '')}</span><span>★ ${esc(m.rating || '-')}</span></div><p>${esc(m.desc || '')}</p><div class="btns"><button class="btn" data-play="${m.id}">▶ بینینی فلم</button><button class="btn ghost" data-id="${m.id}">زانیاری زیاتر</button></div>`;
}
const auto = () => { clearInterval(htimer); htimer = setInterval(() => setSlide(si + 1), 6500); };

function render() {
  clearInterval(htimer); si = 0;
  document.querySelectorAll('.nv').forEach(b => b.classList.toggle('on', !q && b.dataset.go === view));
  $('#fc').textContent = favs.length;
  const by = id => movies.find(m => m.id === id), cats = [...new Set(movies.map(m => m.category).filter(Boolean))];
  let h = '';
  if (!movies.length) h = '<p class="msg">هێشتا هیچ فلمێک زیاد نەکراوە</p>';
  else if (q) h = grid('ئەنجامی گەڕان: ' + esc(q), movies.filter(m => m.title.toLowerCase().includes(q.toLowerCase())));
  else if (view === 'home') {
    const pop = [...movies].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 14);
    h = hero() + row('زۆرترین هەڵسەنگاندن', '🔥', pop, 'all') + row('زنجیرەکان', '📺', movies.filter(m => m.series).slice(0, 14), 'series') + row('نوێترین فلمەکان', '✨', movies.slice(0, 14), 'all') +
      cats.map(c => row(c, '🎬', movies.filter(m => m.category === c).slice(0, 14), 'genres')).join('');
  }
  else if (view === 'all') h = grid('هەموو فلمەکان', movies);
  else if (view === 'series') h = grid('📺 زنجیرەکان', movies.filter(m => m.series));
  else if (view === 'favs') h = grid('♥ دڵخوازەکان', favs.map(by).filter(Boolean));
  else if (view === 'hist') h = grid('🕘 مێژوو', hist.map(by).filter(Boolean));
  else if (view === 'genres') h = `<div class="chips">${['', ...cats].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${c ? esc(c) : 'هەموو'}</button>`).join('')}</div>` + grid('جۆرەکان', movies.filter(m => !cat || m.category === cat));
  else if (view === 'set') h = `<section class="rv"><div class="rh"><h2>⚙ ڕێکخستنەکان</h2></div><div class="btns"><button class="btn ghost" data-clear="hist">سڕینەوەی مێژوو</button><button class="btn ghost" data-clear="favs">سڕینەوەی دڵخوازەکان</button></div>
    <div class="rh" style="margin-top:28px"><h2>📺 حاڵەتی تەلەڤیزیۆن</h2></div>
    <p class="msg" style="padding:0 0 14px;text-align:start">ماوسێکی خێرا (×${tv.speed}) دەردەکەوێت. ماوسەکەت بجوڵێنە یان تیرەکانی ڕیموت بەکاربهێنە، Enter / OK بۆ کلیک.</p>
    <div class="btns"><button class="btn ${tv.on ? '' : 'ghost'}" data-tv>${tv.on ? '✓ چالاکە' : 'چالاک بکە'}</button></div>
    <div class="chips" style="margin-top:14px">${[3, 6, 10, 15].map(n => `<button class="chip ${tv.speed === n ? 'on' : ''}" data-tvs="${n}">خێرایی ×${n}</button>`).join('')}</div></section>`;
  const m = $('#main'); m.innerHTML = h; m.classList.remove('swap'); void m.offsetWidth; m.classList.add('swap');
  m.querySelectorAll('.rv').forEach(el => io ? io.observe(el) : el.classList.add('in'));
  if ($('#hero')) { setSlide(0); auto(); }
}

function openM(id, play) {
  const m = movies.find(x => x.id === id); if (!m) return; cur = m;
  ce = m.series ? Math.min(prog[m.id] || 0, Math.max(eps(m).length - 1, 0)) : 0;
  $('#mbox').innerHTML = `<button class="x" data-close>✕</button><div class="sw" id="sw"><div class="stage" id="stage" style="background-image:url('${esc(m.backdrop || m.poster)}')"><button class="bigplay" data-start>▶</button></div><button class="fs" data-fs aria-label="شاشەی تەواو">⛶</button></div><div class="mh"><img src="${esc(m.poster)}" alt=""><div><h2 dir="auto">${esc(m.title)}</h2><div class="meta"><span>📅 ${esc(m.year || '-')}</span><span>${esc(m.category || '')}</span><span>★ ${esc(m.rating || '-')}</span></div></div></div><div class="mi"><p>${esc(m.desc || '')}</p><div class="btns"><button class="btn" data-start>▶ ${m.series ? 'بینینی ئەڵقە' : 'بینینی فلم'}</button><button class="btn ghost heartb ${favs.includes(m.id) ? 'on' : ''}" data-fav="${m.id}">♥ دڵخواز</button></div>${m.series ? `<h3 class="eh">ئەڵقەکان (${eps(m).length})</h3><div class="eps" id="eps">${epList()}</div>` : ''}</div>`;
  $('#modal').classList.add('on'); document.body.style.overflow = 'hidden';
  if (play) start();
}

const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : null; };

const epList = () => eps(cur).map((e, i) => `<button class="ep ${i === ce ? 'on' : ''}" data-ep="${i}"><i>${i + 1}</i><span dir="auto">${esc(e.title || 'ئەڵقەی ' + (i + 1))}</span><em>▶</em></button>`).join('') || '<p class="msg" style="padding:20px">هێشتا ئەڵقە زیاد نەکراوە</p>';

function start() {
  const s = $('#stage'); if (!s || !cur) return;
  if (hls) { hls.destroy(); hls = null; }
  s.style.backgroundImage = 'none';
  const u = (cur.series ? (eps(cur)[ce] || {}).video : cur.video) || '', yt = ytId(u);
  if (cur.series) { prog[cur.id] = ce; sv('prog', prog); }
  if (!u) s.innerHTML = '<p class="perr">هێشتا ئەڵقە زیاد نەکراوە</p>';
  else if (yt) s.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>`;
  else {
    s.innerHTML = '<video controls autoplay playsinline></video>';
    const v = s.firstChild;
    if (/\.m3u8/.test(u) && !v.canPlayType('application/vnd.apple.mpegurl') && window.Hls && Hls.isSupported()) { hls = new Hls(); hls.loadSource(u); hls.attachMedia(v); }
    else v.src = u;
    v.onerror = () => s.insertAdjacentHTML('beforeend', '<p class="perr">لینکی ڤیدیۆ کار ناکات</p>');
  }
  hist = [cur.id, ...hist.filter(x => x !== cur.id)].slice(0, 40); sv('hist', hist);
  wlOn();
}

/* شاشە لە کاتی بینین دانامرکێت و قفڵ نابێت */
let wl = null;
const wlOn = async () => { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch {} };
const wlOff = () => { try { if (wl) wl.release(); } catch {} wl = null; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && cur && $('#stage video, #stage iframe')) wlOn(); });

function fs() {
  const sw = $('#sw'); if (!sw) return;
  const fe = document.fullscreenElement || document.webkitFullscreenElement;
  if (fe) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  const rq = sw.requestFullscreen || sw.webkitRequestFullscreen;
  if (rq) Promise.resolve(rq.call(sw)).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch {} }).catch(() => {});
  else { const v = $('#stage video'); if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }
}
const fsChange = () => { if (!(document.fullscreenElement || document.webkitFullscreenElement)) { try { screen.orientation.unlock(); } catch {} } };
document.addEventListener('fullscreenchange', fsChange);
document.addEventListener('webkitfullscreenchange', fsChange);

function closeM() {
  if (document.fullscreenElement || document.webkitFullscreenElement) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch {} }
  const v = $('#modal video'); if (v) v.pause();
  wlOff();
  if (hls) { hls.destroy(); hls = null; }
  $('#mbox').innerHTML = ''; $('#modal').classList.remove('on'); document.body.style.overflow = ''; cur = null;
}

document.addEventListener('click', e => {
  const t = e.target, g = s => t.closest(s); let el;
  if ((el = g('[data-fav]'))) {
    e.stopPropagation(); const id = el.dataset.fav, on = !favs.includes(id);
    favs = on ? [...favs, id] : favs.filter(x => x !== id); sv('favs', favs);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => b.classList.toggle('on', on));
    const fc = $('#fc'); fc.textContent = favs.length; fc.classList.remove('bump'); void fc.offsetWidth; fc.classList.add('bump');
    if (view === 'favs' && !$('#modal.on')) render(); return;
  }
  if ((el = g('[data-tv]'))) { tv.on = !tv.on; sv('tv', tv); tvApply(); return render(); }
  if ((el = g('[data-tvs]'))) { tv.speed = +el.dataset.tvs; sv('tv', tv); return render(); }
  if (g('[data-fs]')) return fs();
  if ((el = g('[data-ep]'))) {
    ce = +el.dataset.ep;
    document.querySelectorAll('.ep').forEach((b, j) => b.classList.toggle('on', j === ce));
    start(); const sw = $('#sw'); if (sw) sw.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return;
  }
  if ((el = g('[data-play]'))) return openM(el.dataset.play, true);
  if (g('[data-start]')) return start();
  if (g('[data-close]') || t.id === 'modal') return closeM();
  if ((el = g('[data-i]'))) { const i = +el.dataset.i; if (i === si) return openM(hl[si].id); setSlide(i); return auto(); }
  if ((el = g('[data-d]'))) { setSlide(+el.dataset.d); return auto(); }
  if ((el = g('[data-go]'))) { view = el.dataset.go; q = ''; $('#q').value = ''; cat = ''; render(); return window.scrollTo({ top: 0 }); }
  if ((el = g('[data-cat]'))) { cat = el.dataset.cat; return render(); }
  if ((el = g('[data-clear]'))) { if (el.dataset.clear === 'hist') { hist = []; sv('hist', []) } else { favs = []; sv('favs', []) } return render(); }
  if ((el = g('[data-id]'))) return openM(el.dataset.id);
});

document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !e.target.closest) return;
  const p = e.target.closest('.poster');
  if (p) {
    const r = p.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    p.style.setProperty('--ry', (x - .5) * 18 + 'deg'); p.style.setProperty('--rx', (.5 - y) * 18 + 'deg');
    p.style.setProperty('--mx', x * 100 + '%'); p.style.setProperty('--my', y * 100 + '%');
  }
  const h = e.target.closest('#hero');
  if (h) { const r = h.getBoundingClientRect(), c = $('#cfin'); c.style.setProperty('--px', (e.clientX - r.left) / r.width - .5); c.style.setProperty('--py', (e.clientY - r.top) / r.height - .5); }
});
document.addEventListener('pointerout', e => {
  const p = e.target.closest && e.target.closest('.poster');
  if (p && !p.contains(e.relatedTarget)) { p.style.setProperty('--rx', '0deg'); p.style.setProperty('--ry', '0deg'); }
});
document.addEventListener('pointerdown', e => { sx = e.target.closest && e.target.closest('.cf') ? e.clientX : null; });
document.addEventListener('pointerup', e => {
  if (sx === null) return; const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 45) { setSlide(si + (dx > 0 ? -1 : 1)); auto(); }
});
$('#q').addEventListener('input', e => { q = e.target.value.trim(); render(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });
addEventListener('resize', () => { if ($('#hero')) setSlide(si); });

/* ===== حاڵەتی تەلەڤیزیۆن: ماوسی خێرا ===== */
let vc = null, vx = innerWidth / 2, vy = innerHeight / 2, synth = false, kn = 0, ktm;
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
function tvPos() {
  if (!vc) return;
  vx = Math.max(0, Math.min(innerWidth - 2, vx)); vy = Math.max(0, Math.min(innerHeight - 2, vy));
  vc.style.transform = `translate(${vx}px,${vy}px)`;
  const sc = $('#modal.on .box') || window, k = tv.speed * 4;
  if (vy > innerHeight - 28) sc.scrollBy(0, k); else if (vy < 28) sc.scrollBy(0, -k);
}
function tvApply() {
  document.body.classList.toggle('tv', !!tv.on);
  if (tv.on && !vc) { vc = document.createElement('div'); vc.id = 'vc'; document.body.appendChild(vc); }
  if (vc) { vc.style.display = tv.on ? 'block' : 'none'; tvPos(); }
  if (!tv.on && document.pointerLockElement) document.exitPointerLock();
}
function tvClick() {
  const el = document.elementFromPoint(vx, vy); if (!el) return;
  vc.classList.remove('clk'); void vc.offsetWidth; vc.classList.add('clk');
  if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) return el.focus();
  if (el.tagName === 'VIDEO') return el.paused ? el.play() : el.pause();
  synth = true; try { el.click(); } finally { synth = false; }
}
document.addEventListener('mousemove', e => {
  if (!tv.on) return;
  vx += e.movementX * tv.speed; vy += e.movementY * tv.speed; tvPos();
});
document.addEventListener('mousedown', e => {
  if (tv.on && !document.pointerLockElement && document.body.requestPointerLock) { try { document.body.requestPointerLock(); } catch {} }
});
document.addEventListener('click', e => {
  if (!tv.on || synth || e.pointerType !== 'mouse') return;
  e.preventDefault(); e.stopImmediatePropagation(); tvClick();
}, true);
document.addEventListener('wheel', e => {
  if (!tv.on || !document.pointerLockElement) return;
  const under = document.elementFromPoint(vx, vy), r = under && under.closest('.row'), b = $('#modal.on .box');
  if (r) { r.scrollLeft -= e.deltaY * 2; e.preventDefault(); }
  else if (b) { b.scrollTop += e.deltaY; e.preventDefault(); }
}, { passive: false });
document.addEventListener('keydown', e => {
  if (!tv.on || typing()) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) {
    e.preventDefault(); clearTimeout(ktm); ktm = setTimeout(() => kn = 0, 250);
    const s = (14 + Math.min(kn++, 24) * 5) * tv.speed / 6; vx += d[0] * s; vy += d[1] * s; tvPos();
  } else if ((e.key === 'Enter' || e.key === 'OK') && document.activeElement === document.body) { e.preventDefault(); tvClick(); }
});
tvApply();

(async () => {
  try {
    const r = await fetch('movies.json?t=' + Date.now(), { cache: 'no-store' });
    movies = await r.json();
    favs = favs.filter(id => movies.some(m => m.id === id));
  } catch (e) { console.error(e); $('#main').innerHTML = '<p class="msg">نەتوانرا فلمەکان بهێنرێن.</p>'; return; }
  render();
})();
