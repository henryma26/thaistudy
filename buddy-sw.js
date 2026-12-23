// Minimal network-first Service Worker for ThaiChat PWA
const CACHE_NAME = 'thaichat-pwa-v2';
const APP_SHELL = [
    './buddy-app.html',
    './buddy-app.js',
    './buddy-manifest.json',
    './buddy-icon-192.png',
    './buddy-icon-512.png',
    './thai-tts.js',
    './vocab-bank.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    // Never cache external API calls (DeepSeek, ElevenLabs, GitHub API)
    if (url.origin !== self.location.origin) return;

    // Network-first so GitHub Pages updates always take effect immediately
    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
