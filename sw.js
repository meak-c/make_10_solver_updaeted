const CACHE_NAME = 'make10-cache-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './index.css',
  './app.js',
  './solver.js',
  './manifest.json',
  'https://unpkg.com/lucide@latest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// --- Install Service Worker & Cache Assets ---
self.addEventListener('install', (e) => {
  console.log('[Service Worker] Installing...');
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching app shell...');
      // 個別に追加することで、1つが失敗しても他がキャッシュされるようにする
      return Promise.allSettled(
        ASSETS_TO_CACHE.map(url => {
          return cache.add(url).catch(err => {
            console.error(`[Service Worker] Failed to cache: ${url}`, err);
          });
        })
      );
    }).then(() => self.skipWaiting())
  );
});

// --- Activate & Clean up Old Caches ---
self.addEventListener('activate', (e) => {
  console.log('[Service Worker] Activating...');
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log(`[Service Worker] Removing old cache: ${key}`);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// --- Fetch Strategy: Cache First, fallback to Network ---
self.addEventListener('fetch', (e) => {
  // ブラウザ拡張機能などのリクエスト（chrome-extension://など）は無視する
  if (!e.request.url.startsWith('http')) return;

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        // キャッシュがあればそれを返す（高速起動の鍵）
        // 同時に裏でネットワークから最新版を取得してキャッシュを更新する (Stale-While-Revalidate)
        fetch(e.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, networkResponse);
            });
          }
        }).catch(() => {/* オフライン時はエラーを無視 */});
        
        return cachedResponse;
      }

      // キャッシュになければネットワークから取得
      return fetch(e.request).then((networkResponse) => {
        // 有効なレスポンスであればキャッシュに保存
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(e.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
