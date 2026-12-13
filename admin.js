import { GH } from './config.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h = location.hostname, parts = location.pathname.split('/').filter(Boolean);
const owner = GH.owner || h.split('.')[0];
const repo = GH.repo || (h.endsWith('github.io') ? (parts[0] && !parts[0].endsWith('.html') ? parts[0] : owner + '.github.io') : '');
const branch = GH.branch || 'main';
let token = localStorage.getItem('ghtoken') || '', movies = [];

const api = (path, opt = {}) => fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, {
  ...opt, cache: 'no-store',
  headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
});
const enc = s => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 8000) t += String.fromCharCode(...b.slice(i, i + 8000)); return btoa(t); };
const dec = s => { const t = atob(s.replace(/\n/g, '')); return new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0))); };

async function getFile() {
  const r = await api(`/contents/movies.json?ref=${branch}`);
  if (r.status === 404) return { arr: [], sha: null };
  if (!r.ok) throw new Error(r.status);
  const j = await r.json();
  return { arr: JSON.parse(dec(j.content) || '[]'), sha: j.sha };
}

async function mutate(fn, msg) {
  const { arr, sha } = await getFile();
  const out = fn(arr);
  const r = await api('/contents/movies.json', { method: 'PUT', body: JSON.stringify({ message: msg, content: enc(JSON.stringify(out, null, 1)), sha: sha || undefined, branch }) });
  if (!r.ok) throw new Error(r.status);
  movies = out;
}

function loginView(err = '') {
  $('#app').innerHTML = `<div class="login"><div class="logo" style="justify-content:center"><i>▶</i><span>Movie<b>Hub</b></span></div><p style="color:var(--m)">بەشی بەڕێوەبەر</p><input id="tk" type="password" placeholder="GitHub Token" dir="ltr"><button class="btn" id="go">چوونەژوورەوە</button><p id="err" style="color:#f87171;font-size:13px">${err}</p></div>`;
  $('#go').onclick = async () => {
    token = $('#tk').value.trim();
    if (!repo) return $('#err').textContent = 'config.js ڕێک نەخراوە';
    try {
      const r = await api('');
      if (r.status === 401 || r.status === 403) { token = ''; return $('#err').textContent = 'تۆکن هەڵەیە'; }
      if (r.status === 404) { token = ''; return $('#err').textContent = 'ئەم تۆکنە دەستی بە ڕیپۆکە نییە'; }
      const j = await r.json();
      if (!j.permissions?.push) { token = ''; return $('#err').textContent = 'تۆکنەکە مۆڵەتی نووسینی نییە (Contents: Read and write)'; }
      localStorage.setItem('ghtoken', token); load();
    } catch { $('#err').textContent = 'پەیوەندی نییە'; }
  };
}

async function load(note = '') {
  try { movies = (await getFile()).arr; } catch { localStorage.removeItem('ghtoken'); return loginView('نەتوانرا بچیتە ژوورەوە، تۆکنەکە دووبارە بنووسە'); }
  $('#app').innerHTML = `<header class="top"><div class="logo"><i>▶</i><span>Admin</span></div><div style="flex:1;color:var(--m)">${movies.length} فلم</div><a class="btn ghost" href="index.html" style="padding:8px 16px">ماڵپەڕ</a><button class="btn ghost" id="out" style="padding:8px 16px">دەرچوون</button></header><main style="max-width:760px;margin:auto">${note ? `<p class="msg" style="padding:10px;color:#86efac">${note}</p>` : ''}${movies.map(m => `<div class="ar"><img src="${esc(m.poster)}" alt=""><div><b>${esc(m.title)}</b><br><small>${esc(m.category || '')} • ${esc(m.year || '')}</small></div><button data-edit="${m.id}">دەستکاری</button><button class="del" data-del="${m.id}">سڕینەوە</button></div>`).join('') || '<p class="msg">هێشتا فلم نییە. دوگمەی + دابگرە.</p>'}</main><button class="fab" id="add">+</button>`;
  $('#out').onclick = () => { localStorage.removeItem('ghtoken'); token = ''; loginView(); };
  $('#add').onclick = () => form();
}

function form(m = {}) {
  const cats = [...new Set(movies.map(x => x.category).filter(Boolean))];
  const f = (k, l, t = 'text', ex = '') => `<label>${l}<input id="f_${k}" type="${t}" value="${esc(m[k] ?? '')}" ${ex}></label>`;
  $('#mbox').innerHTML = `<button class="x" id="cl">✕</button><div class="form"><h2>${m.id ? 'دەستکاری فلم' : 'زیادکردنی فلم'}</h2>
    ${f('title', 'ناوی فلم')}${f('video', 'لینکی ڤیدیۆ (.mp4 / .m3u8 / یوتیوب)', 'url', 'dir="ltr"')}${f('poster', 'لینکی پۆستەر', 'url', 'dir="ltr"')}${f('backdrop', 'لینکی وێنەی گەورە (ئارەزووییە)', 'url', 'dir="ltr"')}
    <div class="two">${f('category', 'جۆر (ئەکشن، دراما...)', 'text', 'list="cl"')}<datalist id="cl">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>${f('year', 'ساڵ', 'number')}</div>
    ${f('rating', 'هەڵسەنگاندن (٠ - ١٠)', 'number', 'step="0.1" min="0" max="10"')}
    <label>کورتەی چیرۆک<textarea id="f_desc" rows="3">${esc(m.desc || '')}</textarea></label>
    <label class="chk"><input type="checkbox" id="f_featured" ${m.featured ? 'checked' : ''}> فلمی تایبەت (لە سلایدەری سەرەوە)</label>
    <button class="btn" id="save">پاشەکەوتکردن</button><p id="err" style="color:#f87171;font-size:13px"></p></div>`;
  $('#modal').classList.add('on');
  $('#cl').onclick = () => $('#modal').classList.remove('on');
  $('#save').onclick = async () => {
    const v = k => $('#f_' + k).value.trim();
    const d = { title: v('title'), video: v('video'), poster: v('poster'), backdrop: v('backdrop'), category: v('category'), year: +v('year') || null, rating: +v('rating') || null, desc: v('desc'), featured: $('#f_featured').checked };
    if (!d.title || !d.video || !d.poster) return $('#err').textContent = 'ناو و لینکی ڤیدیۆ و پۆستەر پێویستن';
    $('#save').disabled = true; $('#save').textContent = '...';
    try {
      await mutate(arr => m.id ? arr.map(x => x.id === m.id ? { ...x, ...d } : x) : [{ ...d, id: Date.now().toString(36), createdAt: Date.now() }, ...arr], (m.id ? 'Edit: ' : 'Add: ') + d.title);
      $('#modal').classList.remove('on'); load('پاشەکەوت کرا. دوای نزیکەی ١ خولەک لە ماڵپەڕەکە دەردەکەوێت.');
    } catch (e) { $('#save').disabled = false; $('#save').textContent = 'پاشەکەوتکردن'; $('#err').textContent = 'نەتوانرا پاشەکەوت بکرێت (' + e.message + ')'; }
  };
}

document.addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
  if (ed) form(movies.find(m => m.id === ed.dataset.edit));
  if (dl && confirm('دڵنیایت لە سڕینەوە؟')) {
    try { await mutate(arr => arr.filter(x => x.id !== dl.dataset.del), 'Delete movie'); load('سڕایەوە. دوای نزیکەی ١ خولەک لە ماڵپەڕەکە نامێنێت.'); }
    catch { alert('نەتوانرا بسڕدرێتەوە'); }
  }
  if (e.target.id === 'modal') $('#modal').classList.remove('on');
});

token ? load() : loginView();
