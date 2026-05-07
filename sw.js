/* ============================================================
   SERVICE WORKER – Bhumi Handayani Kuis Lingkungan
   Strategi: Cache First → Network Fallback
   Semua aset di-cache saat install sehingga app jalan OFFLINE
============================================================ */

const CACHE_NAME  = 'bhumi-handayani-v1';
const CACHE_URLS  = [
  '/index.html',
  '/manifest.json',
  '/icons/icon-72x72.png',
  '/icons/icon-96x96.png',
  '/icons/icon-128x128.png',
  '/icons/icon-144x144.png',
  '/icons/icon-152x152.png',
  '/icons/icon-192x192.png',
  '/icons/icon-384x384.png',
  '/icons/icon-512x512.png',
];

/* ── Install: cache semua aset utama ── */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

/* ── Activate: hapus cache lama ── */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_NAME)
          .map(k  => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

/* ── Fetch: Cache First, fallback ke network ── */
self.addEventListener('fetch', event => {
  // Skip request non-GET dan request ke Google APIs (fonts, sheets)
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Google Fonts & eksternal: network first, no cache
  if (url.hostname.includes('google') ||
      url.hostname.includes('googleapis') ||
      url.hostname.includes('gstatic') ||
      url.hostname.includes('script.google')) {
    event.respondWith(
      fetch(event.request).catch(() => new Response('', { status: 503 }))
    );
    return;
  }

  // Aset lokal: cache first
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Cache respons valid
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline fallback ke index.html
        return caches.match('/index.html');
      });
    })
  );
});

/* ── Background Sync: kirim log yang gagal saat online lagi ── */
self.addEventListener('sync', event => {
  if (event.tag === 'sync-logs') {
    event.waitUntil(syncPendingLogs());
  }
});

async function syncPendingLogs() {
  // Placeholder untuk sinkronisasi log offline
  console.log('[SW] Syncing pending logs...');
}
