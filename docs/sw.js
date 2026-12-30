// Anda con cualquier red. Lo fijo sale de lo guardado; los datos se piden a internet y, si tarda o no hay señal, se usa la última copia.
// Lo de tu cuenta (Supabase) nunca se guarda acá.
const C = 'radar-21', BASE = ['./', 'index.html', 'app.js', 'interfaz.js', 'actualizar.js', 'avisos.js', 'fechas.js', 'rueda.js', 'tono.js', 'llevar.js', 'mezclar.js', 'demo.js', 'lugares.js', 'qrcode.js', 'cuenta.js', 'buscar.js', 'icono.svg', 'manifest.webmanifest', 'data/radar.json', 'data/dj.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(BASE.map(u => c.add(u))))) });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const guardado = r => caches.match(r, { ignoreSearch: true });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.json')) return;
  const red = fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(C).then(x => x.put(e.request, c))); } return r; });
  if (/\/letras\/|\.(png|svg)$/.test(u.pathname)) { e.respondWith(guardado(e.request).then(g => { if (g) { red.catch(() => {}); return g } return red })); return }
  e.respondWith((async () => {
    let t; const lento = new Promise(r => { t = setTimeout(r, 5000) });
    try { const r = await Promise.race([red, lento]); clearTimeout(t); if (r) return r; return await guardado(e.request) ?? await red } catch { return await guardado(e.request) ?? Response.error() }
  })());
});
// Avisos: llegan aunque la app esté cerrada.
self.addEventListener('push', e => { let x = {}; try { x = e.data.json() } catch {} e.waitUntil(self.registration.showNotification(String(x.t || 'Radar musical').slice(0, 120), { body: String(x.b || 'Hay novedades.').slice(0, 300), icon: 'icono-192.png', badge: 'icono-192.png', lang: 'es-AR', tag: 'estrenos', renotify: true, data: { u: /^\.\/#[a-z]+$/.test(x.u) ? x.u : './#novedades' } })) });
self.addEventListener('notificationclick', e => { e.notification.close(); const u = new URL(e.notification.data?.u || './', self.registration.scope).href; e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); if (!c) return clients.openWindow(u); await c.focus(); return c.navigate(u).catch(() => {}) })) });
