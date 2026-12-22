// Service worker do Gestor: recebe as notificações, abre o app ao tocar
// e guarda a casca do app pra ele abrir mesmo sem internet.
const SHELL = 'gestor-shell-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  // vídeo dos monstros vai direto pro navegador (o Safari pede pedaços do arquivo)
  if (/\.(mov|webm|mp4)$/.test(u.pathname)) return;
  const nav = r.mode === 'navigate';
  e.respondWith((async () => {
    try {
      const res = await fetch(r);
      if (res.ok && (nav || /\.(js|png|webp|webmanifest)$/.test(u.pathname))) {
        const c = await caches.open(SHELL);
        await c.put(nav ? '/' : r, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await caches.match(nav ? '/' : r);
      return hit || Response.error();
    }
  })());
});

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { title: 'Gestor', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'Gestor', {
    body: m.body || '',
    tag: m.tag || undefined,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: m.url || '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url); } catch { /* ok */ } return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
