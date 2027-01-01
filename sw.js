// استودیوی مشاور — کارِ آفلاین. با هر نسخه‌ی تازه، عددِ V را عوض کن.
const V = 'studio-11.7.0';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const fetchP = new WeakMap();
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('studio-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  { const u = new URL(r.url); if (u.hostname === 'api.github.com' || u.pathname.includes('/nezarat/') || /\/sw\.js$/.test(u.pathname)) return; } // فهرست تماس‌ها و گزارش‌ها همیشه تازه از شبکه؛ در حافظه انبار نمی‌شود
  if (new URL(r.url).pathname.includes('/var-e-del/')) return; // اپِ «ورِ دل» سرویس‌ورکر خودش رو داره
  { const p = new URL(r.url).pathname; if (p.includes('/bform/') || /\/form\.html$/.test(p)) return; } // فرمِ دانش‌آموزها جدا است؛ نباید جای صفحه‌ی اپ در حافظه بنشیند
  const page = r.mode === 'navigate';
  // صفحه: اول شبکه (تا نسخه‌ی تازه بیاید)؛ ولی اگر تا ۲/۵ ثانیه جواب نداد (اینترنت ملی، فیلتر، نت ضعیف) همان نسخه‌ی روی گوشی باز می‌شود. بقیه: اول حافظه.
  if (page) { const net = fetch(r).then(x => { if (!x.ok && !x.redirected) return x; const c = x.clone(); return caches.open(V).then(k => k.put('./', c)).then(() => x, () => x); }); fetchP.set(e, net); e.waitUntil(net.catch(() => {})); }
  e.respondWith(page
    ? (async () => { const net = fetchP.get(e), c = (await caches.match('./')) || (await caches.match('index.html')); if (!c) return net; return Promise.race([net.then(x => x.ok ? x : c, () => c), new Promise(f => setTimeout(() => f(c), 2500))]); })()
    : caches.match(r).then(h => h || fetch(r).then(x => { if (x && (x.ok || x.type === 'opaque')) { const c = x.clone(); caches.open(V).then(k => k.put(r, c)); } return x; })));
});

/* v11.4: گزارشِ تماسی که موقع بستنِ اپ نرفته بود، در پس‌زمینه فرستاده می‌شود (گوشی‌هایی که پشتیبانی می‌کنند) */
const wkDb = () => new Promise((ok, no) => { const r = indexedDB.open('bonyad-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const wkTx = (db, m, f) => new Promise((ok, no) => { const t = db.transaction('kv', m); let v; f(t.objectStore('kv'), x => { v = x; }); t.oncomplete = () => ok(v); t.onerror = () => no(t.error); });
const wkGet = (db, k) => wkTx(db, 'readonly', (s, out) => { const q = s.get(k); q.onsuccess = () => out(q.result); });
const wkU8 = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const wkB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const wkB64u = u => wkB64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function wkFlush() {
  const db = await wkDb(), up = await wkGet(db, 'wk_up'), bx = await wkGet(db, 'wk_outbox'); if (!up || !up.gh || !bx) return; let left = 0;
  const k = await crypto.subtle.importKey('raw', wkU8(up.rk), 'AES-GCM', false, ['encrypt']), te = new TextEncoder();
  for (const id of Object.keys(bx)) { const e = bx[id]; if (!e || !e.o || String(e.cid) !== String(up.cid)) continue;
    const iv = crypto.getRandomValues(new Uint8Array(12)), js = JSON.stringify(e.o), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(js)));
    const name = 'r/c' + up.f + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + wkB64u(crypto.getRandomValues(new Uint8Array(4))) + '.json', c = new AbortController(), tm = setTimeout(() => c.abort(), 20000);
    const r = await fetch('https://api.github.com/repos/' + up.gh.repo + '/contents/' + (up.gh.dir || '') + name, { method: 'PUT', signal: c.signal, headers: { Authorization: 'Bearer ' + up.gh.t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'nz: result', content: wkB64(te.encode(JSON.stringify({ v: 1, iv: wkB64u(iv), ct: wkB64u(ct) }))), branch: up.gh.br || 'main' }) }).catch(() => null); clearTimeout(tm);
    if (!r || !r.ok) { left++; continue; }
    await wkTx(db, 'readwrite', s => { const q = s.get('wk_outbox'); q.onsuccess = () => { const B = q.result || {}; if (B[id] && JSON.stringify(B[id].o) === js) { delete B[id]; s.put(B, 'wk_outbox'); const z = s.get('wk_sent'); z.onsuccess = () => { const S = z.result || {}; S[id] = { ts: e.o.ts, n: js.length }; s.put(S, 'wk_sent'); }; } }; }); }
  if (left) throw new Error('left ' + left);
}
self.addEventListener('sync', e => { if (e.tag !== 'wk-out') return; e.waitUntil(navigator.locks ? navigator.locks.request('wk-out', { ifAvailable: true }, l => { if (!l) throw new Error('busy'); return wkFlush(); }) : wkFlush()); });

/* v11.6: روزی یک بار حتی با اپِ بسته (اندرویدِ نصب‌شده): هر گزارشی که داشبورد هنوز ثبتش نکرده دوباره می‌رود */
async function wkDay() {
  await wkFlush().catch(() => {}); const db = await wkDb(), up = await wkGet(db, 'wk_up'), b = await wkGet(db, 'wk_bk'); if (!up || !up.gh || !b || !b.L || !b.L.length || String(b.cid) !== String(up.cid) || Date.now() - (b.t || 0) < 20 * 3600e3) return;
  const k = await crypto.subtle.importKey('raw', wkU8(up.rk), 'AES-GCM', false, ['encrypt']), te = new TextEncoder(), iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, te.encode(JSON.stringify({ v: 1, role: 'c', kind: 'bk', ts: Date.now(), by: b.by || '', L: b.L }))));
  const name = 'r/c' + up.f + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + wkB64u(crypto.getRandomValues(new Uint8Array(4))) + '.bk';
  const r = await fetch('https://api.github.com/repos/' + up.gh.repo + '/contents/' + (up.gh.dir || '') + name, { method: 'PUT', headers: { Authorization: 'Bearer ' + up.gh.t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'nz: result', content: wkB64(te.encode(JSON.stringify({ v: 1, iv: wkB64u(iv), ct: wkB64u(ct) }))), branch: up.gh.br || 'main' }) });
  if (r.ok) { b.t = Date.now(); await wkTx(db, 'readwrite', s => { s.put(b, 'wk_bk'); }); }
}
self.addEventListener('periodicsync', e => { if (e.tag === 'wk-day') e.waitUntil(wkDay()); });
