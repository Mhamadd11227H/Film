import { db, auth } from './firebase-config.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, getDocs, query, orderBy, addDoc, setDoc, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let movies = [];

function loginView() {
  $('#app').innerHTML = `<div class="login"><div class="logo" style="justify-content:center"><i>▶</i><span>Movie<b>Hub</b></span></div><p style="color:var(--m)">بەشی بەڕێوەبەر</p><input id="em" type="email" placeholder="ئیمەیڵ" dir="ltr"><input id="pw" type="password" placeholder="پاسوۆرد" dir="ltr"><button class="btn" id="go">چوونەژوورەوە</button><p id="err" style="color:#f87171;font-size:13px"></p></div>`;
  $('#go').onclick = async () => {
    try { await signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value); }
    catch { $('#err').textContent = 'ئیمەیڵ یان پاسوۆرد هەڵەیە'; }
  };
}

async function load() {
  const s = await getDocs(query(collection(db, 'movies'), orderBy('createdAt', 'desc')));
  movies = s.docs.map(d => ({ id: d.id, ...d.data() }));
  $('#app').innerHTML = `<header class="top"><div class="logo"><i>▶</i><span>Admin</span></div><div style="flex:1;color:var(--m)">${movies.length} فلم</div><a class="btn ghost" href="index.html" style="padding:8px 16px">ماڵپەڕ</a><button class="btn ghost" id="out" style="padding:8px 16px">دەرچوون</button></header><main style="max-width:760px;margin:auto">${movies.map(m => `<div class="ar"><img src="${esc(m.poster)}" alt=""><div><b>${esc(m.title)}</b><br><small>${esc(m.category || '')} • ${esc(m.year || '')} • 👁 ${m.views || 0}</small></div><button data-edit="${m.id}">دەستکاری</button><button class="del" data-del="${m.id}">سڕینەوە</button></div>`).join('') || '<p class="msg">هێشتا فلم نییە. دوگمەی + دابگرە.</p>'}</main><button class="fab" id="add">+</button>`;
  $('#out').onclick = () => signOut(auth);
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
    try {
      if (m.id) await setDoc(doc(db, 'movies', m.id), d, { merge: true });
      else await addDoc(collection(db, 'movies'), { ...d, views: 0, createdAt: serverTimestamp() });
      $('#modal').classList.remove('on'); load();
    } catch (e) { $('#err').textContent = 'نەتوانرا پاشەکەوت بکرێت: ' + e.code; }
  };
}

document.addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
  if (ed) form(movies.find(m => m.id === ed.dataset.edit));
  if (dl && confirm('دڵنیایت لە سڕینەوە؟')) { await deleteDoc(doc(db, 'movies', dl.dataset.del)); load(); }
  if (e.target.id === 'modal') $('#modal').classList.remove('on');
});

onAuthStateChanged(auth, u => u ? load().catch(() => $('#app').innerHTML = '<p class="msg">هەڵە لە خوێندنەوەی داتا</p>') : loginView());
