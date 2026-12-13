// Met l'app en cache pour qu'elle fonctionne sans Internet
// (par ex. quand l'iPad est connecté au Wi-Fi direct de l'imprimante).
const CACHE = 'photobooth-v3';
const FILES = [
  './', './index.html', './manifest.json'
];

self.addEventListener('install', e => {
  // fichier par fichier : un fichier manquant n'empêche pas le reste
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Réseau d'abord (pour les mises à jour), cache en secours hors ligne
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
