/* Service worker Keuangan Pondok Tajalidin.
 * Menyimpan kerangka aplikasi (HTML, JS, CSS, ikon) di cache agar tetap bisa dibuka
 * tanpa internet setelah kunjungan pertama. Data keuangan sendiri disimpan di localStorage. */

const CACHE_NAME = 'keuangan-pondok-tajalidin-v6';

// Batas tunggu jaringan untuk halaman. Bila jaringan lambat atau putus, pakai versi tersimpan.
const NAV_TIMEOUT_MS = 4000;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

// Simpan kerangka aplikasi + berkas JS/CSS ber-hash yang dirujuk index.html.
async function precache() {
  const cache = await caches.open(CACHE_NAME);
  // Simpan satu per satu agar satu berkas yang gagal tidak menggagalkan seluruh pemasangan.
  await Promise.all(
    CORE_ASSETS.map((url) =>
      cache.add(url).catch(() => {
        // Berkas ini akan tersimpan saat pertama kali dimuat lewat handler fetch.
      })
    )
  );
  try {
    const response = await fetch('./index.html', { cache: 'reload' });
    const html = await response.text();
    const assetUrls = Array.from(html.matchAll(/(?:src|href)="\\.\\/(assets\\/[^"]+)"/g)).map(
      (match) => `./${match[1]}`
    );
    if (assetUrls.length > 0) {
      await Promise.all(assetUrls.map((url) => cache.add(url).catch(() => {})));
    }
  } catch (error) {
    // Bila gagal, aset tetap akan tersimpan saat pertama kali dimuat lewat handler fetch.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function cachedPage() {
  return caches.match('./index.html').then((cached) => cached || caches.match('./'));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Halaman: coba jaringan dulu (dengan batas waktu), kalau gagal pakai halaman tersimpan.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetchWithTimeout(request, NAV_TIMEOUT_MS)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
            return response;
          }
          return cachedPage().then((cached) => cached || response);
        })
        .catch(() => cachedPage())
    );
    return;
  }

  // Aset (JS, CSS, ikon): pakai cache dulu, lalu simpan hasil dari jaringan.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
