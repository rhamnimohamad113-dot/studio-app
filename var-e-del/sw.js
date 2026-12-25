// ورِ دل — اول از روی خودِ گوشی باز می‌شه، نسخه‌ی تازه پشتِ صحنه می‌رسه. با هر نسخه، عدد V رو عوض کن.
const V = 'vardel-26', F = 'vardelf-1';
const PAGE = './', CORE = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'apple-touch-icon.png', 'favicon.png'];
const FONTS = ['f/vz-ar.woff2', 'f/vz-la.woff2', 'f/nk-ar.woff2'];
self.addEventListener('install', e => { e.waitUntil((async () => {
  const c = await caches.open(V), old = async u => { for (const k of await caches.keys()) { const h = await (await caches.open(k)).match(u); if (h) return h; } return null; };
  const page = await fetch(new Request(PAGE, { cache: 'reload' })); if (!page.ok) throw new Error('page'); await c.put(PAGE, page);
  await Promise.all(CORE.map(async u => { try { const h = await old(u); await c.put(u, h || await fetch(u)); } catch (x) {} }));
  const f = await caches.open(F); await Promise.all(FONTS.map(async u => { try { if (!await f.match(u)) { const r = await fetch(u); if (r.ok) await f.put(u, r); } } catch (x) {} }));
  await self.skipWaiting(); })()); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('vardel-') || k.startsWith('vardelf-')) && k !== V && k !== F).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'v?' && e.source) e.source.postMessage('v=' + V); });
async function page(e) {
  const c = await caches.open(V), h = await c.match(PAGE);
  const net = fetch(new Request(PAGE, { cache: 'no-cache', credentials: 'same-origin' })).then(async r => { if (!r.ok) return r; const a = h && h.headers.get('etag'), b = r.headers.get('etag'); if (!h || a !== b) { await c.put(PAGE, r.clone()); if (h && a && b) (await self.clients.matchAll()).forEach(k => k.postMessage('vd-new')); } return r; });
  if (h) { e.waitUntil(net.catch(() => {})); return h; }
  return net;
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  const base = new URL('./', self.registration.scope).pathname; if (!u.pathname.startsWith(base)) return;
  if (r.mode === 'navigate') { e.respondWith(page(e)); return; }
  const font = u.pathname.startsWith(base + 'f/');
  e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => { if (x && x.ok) { const c = x.clone(); caches.open(font ? F : V).then(k => k.put(r, c)); } return x; })));
});
