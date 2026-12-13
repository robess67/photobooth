// Met l'app en cache pour qu'elle fonctionne sans Internet
// (par ex. quand l'iPad est connecté au Wi-Fi direct de l'imprimante).
const CACHE = 'photobooth-v14';
const FILES = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Réseau d'abord (4 s maximum), sinon la copie en mémoire.
// Pour l'ouverture de l'app, on retombe TOUJOURS sur index.html en mémoire : plus jamais de page blanche hors ligne.
function fromNetwork(req, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('lent')), ms);
    fetch(req).then(r => { clearTimeout(t); resolve(r); }, err => { clearTimeout(t); reject(err); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate';
  e.respondWith((async () => {
    try {
      const r = await fromNetwork(req, isPage ? 4000 : 8000);
      if (r.ok) {
        const copy = r.clone(), copy2 = isPage ? r.clone() : null;
        caches.open(CACHE).then(c => { c.put(req, copy); if (copy2) c.put('./index.html', copy2); }).catch(() => {});
        return r;
      }
      throw new Error('HTTP ' + r.status);
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (isPage) {
        const page = (await caches.match('./index.html')) || (await caches.match('./'));
        if (page) return page;
      }
      return new Response('Hors ligne : ouvrez l’app une fois avec Internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
