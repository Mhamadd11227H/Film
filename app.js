import { db } from './firebase-config.js';
import { collection, getDocs, query, orderBy, doc, updateDoc, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };

let movies = [], view = 'home', cat = '', q = '', cur = null, hls = null, timer, slide = 0;
let favs = ls('favs', []), hist = ls('hist', []);

const card = m => `<div class="card" data-id="${m.id}"><div class="poster"><img loading="lazy" src="${esc(m.poster)}" alt=""><button class="heart ${favs.includes(m.id) ? 'on' : ''}" data-fav="${m.id}">♥</button><div class="ov"><b>${esc(m.title)}</b><span>★ ${esc(m.rating || '-')}</span></div></div></div>`;
const row = (t, ic, l, go) => l.length ? `<section><div class="rh"><h2>${ic} ${esc(t)}</h2><button class="more" data-go="${go}">بینینی هەموو ‹</button></div><div class="row">${l.map(card).join('')}</div></section>` : '';
const grid = (t, l) => `<section><div class="rh"><h2>${t}</h2></div>${l.length ? `<div class="grid">${l.map(card).join('')}</div>` : '<p class="msg">هیچ فلمێک نییە</p>'}</section>`;

function hero() {
  const f = movies.filter(m => m.featured), l = (f.length ? f : movies).slice(0, 5);
  if (!l.length) return '';
  return `<div class="hero" id="hero">${l.map((m, i) => `<div class="sl ${i ? '' : 'on'}" style="background-image:url('${esc(m.backdrop || m.poster)}')"><div class="hc"><span class="badge">★ فلمی تایبەت</span><h1>${esc(m.title)}</h1><div class="meta"><span>📅 ${esc(m.year || '')}</span><span>${esc(m.category || '')}</span><span>★ ${esc(m.rating || '-')}</span></div><p>${esc(m.desc || '')}</p><div class="btns"><button class="btn" data-play="${m.id}">▶ بینینی فلم</button><button class="btn ghost" data-id="${m.id}">زانیاری زیاتر</button></div></div></div>`).join('')}<button class="nav l" data-sl="-1">‹</button><button class="nav r" data-sl="1">›</button><div class="dots">${l.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>`;
}

function moveSlide(d) {
  const s = document.querySelectorAll('.sl'), p = document.querySelectorAll('.dots i');
  if (!s.length) return;
  s[slide].classList.remove('on'); p[slide].classList.remove('on');
  slide = (slide + d + s.length) % s.length;
  s[slide].classList.add('on'); p[slide].classList.add('on');
}

function render() {
  clearInterval(timer); slide = 0;
  document.querySelectorAll('.nv').forEach(b => b.classList.toggle('on', !q && b.dataset.go === view));
  $('#fc').textContent = favs.length;
  const by = id => movies.find(m => m.id === id), cats = [...new Set(movies.map(m => m.category).filter(Boolean))];
  let h = '';
  if (!movies.length) h = '<p class="msg">هێشتا هیچ فلمێک زیاد نەکراوە</p>';
  else if (q) h = grid('ئەنجامی گەڕان: ' + esc(q), movies.filter(m => m.title.toLowerCase().includes(q.toLowerCase())));
  else if (view === 'home') {
    const pop = [...movies].sort((a, b) => (b.views || 0) - (a.views || 0) || (b.rating || 0) - (a.rating || 0)).slice(0, 14);
    h = hero() + row('زۆرترین بینراو', '🔥', pop, 'all') + row('نوێترین فلمەکان', '✨', movies.slice(0, 14), 'all') +
      cats.map(c => row(c, '🎬', movies.filter(m => m.category === c).slice(0, 14), 'genres')).join('');
  }
  else if (view === 'all') h = grid('هەموو فلمەکان', movies);
  else if (view === 'favs') h = grid('♥ دڵخوازەکان', favs.map(by).filter(Boolean));
  else if (view === 'hist') h = grid('🕘 مێژوو', hist.map(by).filter(Boolean));
  else if (view === 'genres') h = `<div class="chips">${['', ...cats].map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${c ? esc(c) : 'هەموو'}</button>`).join('')}</div>` + grid('جۆرەکان', movies.filter(m => !cat || m.category === cat));
  else if (view === 'set') h = '<section><div class="rh"><h2>⚙ ڕێکخستنەکان</h2></div><div class="btns"><button class="btn ghost" data-clear="hist">سڕینەوەی مێژوو</button><button class="btn ghost" data-clear="favs">سڕینەوەی دڵخوازەکان</button></div></section>';
  $('#main').innerHTML = h;
  if ($('#hero')) timer = setInterval(() => moveSlide(1), 6000);
}

function openM(id, play) {
  const m = movies.find(x => x.id === id); if (!m) return; cur = m;
  $('#mbox').innerHTML = `<button class="x" data-close>✕</button><div class="stage" id="stage" style="background-image:url('${esc(m.backdrop || m.poster)}')"><button class="bigplay" data-start>▶</button></div><div class="mi"><h2>${esc(m.title)}</h2><div class="meta"><span>📅 ${esc(m.year || '-')}</span><span>${esc(m.category || '')}</span><span>★ ${esc(m.rating || '-')}</span><span>👁 ${m.views || 0}</span></div><p>${esc(m.desc || '')}</p><button class="btn ghost heartb ${favs.includes(m.id) ? 'on' : ''}" data-fav="${m.id}">♥ دڵخواز</button></div>`;
  $('#modal').classList.add('on');
  if (play) start();
}

const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : null; };

function start() {
  const s = $('#stage'); if (!s || !cur) return;
  s.style.backgroundImage = 'none';
  const u = cur.video || '', yt = ytId(u);
  if (yt) {
    s.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen style="width:100%;height:100%;border:0"></iframe>`;
  } else {
    s.innerHTML = '<video controls autoplay playsinline></video>';
    const v = s.firstChild;
    if (/\.m3u8/.test(u) && !v.canPlayType('application/vnd.apple.mpegurl') && window.Hls && Hls.isSupported()) { hls = new Hls(); hls.loadSource(u); hls.attachMedia(v); }
    else v.src = u;
    v.onerror = () => s.insertAdjacentHTML('beforeend', '<p class="perr">لینکی ڤیدیۆ کار ناکات</p>');
  }
  hist = [cur.id, ...hist.filter(x => x !== cur.id)].slice(0, 40); sv('hist', hist);
  updateDoc(doc(db, 'movies', cur.id), { views: increment(1) }).catch(() => {});
}

function closeM() {
  const v = $('#modal video'); if (v) v.pause();
  if (hls) { hls.destroy(); hls = null; }
  $('#mbox').innerHTML = ''; $('#modal').classList.remove('on'); cur = null;
}

document.addEventListener('click', e => {
  const t = e.target, g = s => t.closest(s);
  let el;
  if ((el = g('[data-fav]'))) {
    e.stopPropagation(); const id = el.dataset.fav, on = !favs.includes(id);
    favs = on ? [...favs, id] : favs.filter(x => x !== id); sv('favs', favs);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(b => b.classList.toggle('on', on));
    $('#fc').textContent = favs.length; if (view === 'favs' && !$('#modal.on')) render(); return;
  }
  if ((el = g('[data-play]'))) return openM(el.dataset.play, true);
  if (g('[data-start]')) return start();
  if (g('[data-close]') || t.id === 'modal') return closeM();
  if ((el = g('[data-sl]'))) { clearInterval(timer); return moveSlide(+el.dataset.sl); }
  if ((el = g('[data-go]'))) { view = el.dataset.go; q = ''; $('#q').value = ''; cat = ''; render(); return window.scrollTo(0, 0); }
  if ((el = g('[data-cat]'))) { cat = el.dataset.cat; return render(); }
  if ((el = g('[data-clear]'))) { if (el.dataset.clear === 'hist') { hist = []; sv('hist', []) } else { favs = []; sv('favs', []) } return render(); }
  if ((el = g('[data-id]'))) return openM(el.dataset.id);
});
$('#q').addEventListener('input', e => { q = e.target.value.trim(); render(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeM(); });

(async () => {
  try {
    const s = await getDocs(query(collection(db, 'movies'), orderBy('createdAt', 'desc')));
    movies = s.docs.map(d => ({ id: d.id, ...d.data() }));
    favs = favs.filter(id => movies.some(m => m.id === id));
  } catch (e) { console.error(e); $('#main').innerHTML = '<p class="msg">نەتوانرا فلمەکان بهێنرێن. دڵنیابە firebase-config.js ڕێک خراوە.</p>'; return; }
  render();
})();
