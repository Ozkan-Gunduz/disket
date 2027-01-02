// Uygulamayı çevrimdışı açar. Wine paketi ve oyunlar zaten cihazda ayrıca saklanıyor.
const V = 'disket-0.22', CORE = ['./', 'app.js', 'store.js', 'yedek.js', 'ikon.js', 'play.html', 'play.js', 'hizli.html', 'hizli.js', 'opfs-worker.js', 'uyanik.mp4', 'icon-192.png', ...['int', 'jit'].flatMap(d => ['boxedwine.js', 'boxedwine.wasm', 'boxedwine-shell.js', 'fsfs.js'].map(f => 'engine/' + d + '/' + f))];
// Bazı sunucular play.html'yi /play'e yönlendirir; yönlendirilmiş yanıt sayfa olarak kullanılamadığı için temizlenir
const clean = r => r.redirected ? new Response(r.body, { status: r.status, headers: r.headers }) : r;
// Hazır paket oynatıcısı paylaşımlı bellek ister; tarayıcı bunu yalnızca bu başlıklarla gelen sayfaya verir
const yalit = (u, r) => { if (!/\/hizli(\.html)?$/.test(u.pathname) || !r.ok) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); return new Response(r.body, { status: 200, headers: h }); };
const key = u => { const x = new URL(u, registration.scope); x.search = x.hash = ''; x.pathname = x.pathname.replace(/index\.html$/, '').replace(/\.html$/, ''); return x.href; };
oninstall = e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(async p => { const r = await fetch(p, { cache: 'reload' }); if (!r.ok) throw new Error(p); await c.put(key(p), clean(r)); })))); };
onactivate = e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('disket-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim()));
onfetch = e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/system/') || e.request.headers.has('range')) return;
  // Önce ağ, olmazsa önbellek. 'no-cache': sunucuya hep sorulur, yoksa sayfanın yenisiyle kodun eskisi bir arada açılabiliyor
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && r.type === 'basic') { const c = clean(r.clone()); e.waitUntil(caches.open(V).then(x => x.put(key(u.href), c))); } return yalit(u, clean(r)); }).catch(async () => { const r = await caches.match(key(u.href)); return r ? yalit(u, r) : Response.error(); }));
};
