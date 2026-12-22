/* Com internet, abre sempre a versão mais nova. Sem internet, usa a última que funcionou. Só guarda arquivos do app, nunca dados. */
const C = 'contrilho-3', A = ['./', 'index.html', 'app.css', 'fonts.css', 'porta.js', 'nativo.js', 'abertura.js', 'tributos.js', 'calc.js', 'banco.js', 'notas.js', 'app.js', 'icone-180.png', 'fonts/figtree-latin-400-normal.woff2', 'fonts/figtree-latin-600-normal.woff2', 'fonts/figtree-latin-800-normal.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(A)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(C); try { const t = new AbortController(), k = setTimeout(() => t.abort(), 6000), r = await fetch(u.href, {cache: 'no-cache', signal: t.signal}); clearTimeout(k); if (r.ok) c.put(u.pathname, r.clone()).catch(() => {}); return r; } catch { return await c.match(u.pathname) || Response.error(); } })());
});
