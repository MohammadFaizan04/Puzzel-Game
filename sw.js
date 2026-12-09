const CACHE_VERSION = 'photo-puzzle-v1.3.6';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

const APP_SHELL_FILES = [
    './',
    './index.html',
    './gallery.html',
    './privacy-policy.html',
    './style.css',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './js/app.js',
    './js/puzzle-engine.js',
    './js/db.js',
    './js/storage.js',
    './js/presets.js',
    './js/local-gallery.js',
    './js/daily.js',
    './js/ads.js',
    './js/sound.js',
    './js/confetti.js',
    './gallery-game.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(APP_SHELL_CACHE)
            .then((cache) => cache.addAll(APP_SHELL_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys
                    .filter((key) => key !== APP_SHELL_CACHE && key !== IMAGE_CACHE)
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Same-origin files:
    if (url.origin === self.location.origin) {
        // Static icons & local puzzle images: Cache-first
        if (url.pathname.includes('/icons/') || url.pathname.includes('/images/')) {
            const targetCache = url.pathname.includes('/images/') ? IMAGE_CACHE : APP_SHELL_CACHE;
            event.respondWith(
                caches.match(req).then((cached) => {
                    return cached || fetch(req).then((response) => {
                        if (response && response.ok) {
                            const copy = response.clone();
                            caches.open(targetCache).then((cache) => cache.put(req, copy));
                        }
                        return response;
                    });
                })
            );
            return;
        }

        // App shell HTML/CSS/JS/Modules: Network-first with offline cache + ignoreSearch fallback
        event.respondWith(
            fetch(req).then((response) => {
                if (response && response.ok) {
                    const copy = response.clone();
                    caches.open(APP_SHELL_CACHE).then((cache) => cache.put(req.url.split('?')[0], copy));
                }
                return response;
            }).catch(async () => {
                const cached = await caches.match(req, { ignoreSearch: true });
                if (cached) return cached;
                if (req.mode === 'navigate') {
                    return caches.match('./index.html');
                }
                return Response.error();
            })
        );
        return;
    }

    // External gallery images: Cache once viewed so played photos remain playable offline
    if (req.destination === 'image') {
        event.respondWith(
            caches.open(IMAGE_CACHE).then((cache) => {
                return cache.match(req).then((cachedImg) => {
                    if (cachedImg) return cachedImg;
                    return fetch(req, { mode: 'no-cors' })
                        .then((netRes) => {
                            if (netRes) {
                                cache.put(req, netRes.clone());
                            }
                            return netRes;
                        })
                        .catch(() => cachedImg || Response.error());
                });
            })
        );
    }
});

// Background pre-cache gallery external URLs when online so offline mode has rich artwork ready
self.addEventListener('message', (event) => {
    if (!event.data || event.data.type !== 'CACHE_GALLERY_URLS') return;
    const urls = Array.isArray(event.data.urls) ? event.data.urls : [];
    if (!urls.length) return;

    event.waitUntil((async () => {
        const cache = await caches.open(IMAGE_CACHE);
        for (const url of urls.slice(0, 250)) {
            try {
                const hit = await cache.match(url);
                if (!hit) {
                    const res = await fetch(url, { mode: 'no-cors' });
                    if (res) await cache.put(url, res);
                }
            } catch {
                // Skip unreachable hosts cleanly
            }
        }
    })());
});
