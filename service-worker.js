const CACHE_NAME = 'recipe-planner-v2';

// Assets to cache for offline use
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/pages/about.html',
    '/pages/all-recipes.html',
    '/pages/add-recipe.html',
    '/pages/recipe.html',
    '/pages/buy-list.html',
    '/pages/update-recipe.html',
    '/pages/offline.html',
    '/css/style.css',
    '/js/navbar.js',
    '/js/add-recipe.js',
    '/js/all-recipes.js',
    '/js/recipe.js',
    '/js/buy-list.js',
    '/js/update-recipe.js',
    '/js/service-worker-register.js',
    '/manifest.json',
    '/saved-recipes.json',
    'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/css/materialize.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js',
    'https://fonts.googleapis.com/icon?family=Material+Icons'
];

// INSTALL
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE))
    );
    self.skipWaiting();
});

// ACTIVATE
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.map(key => {
                if (key !== CACHE_NAME) return caches.delete(key);
            }))
        )
    );
    self.clients.claim();
});

// FETCH
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then(cachedRes => {
            if (cachedRes) return cachedRes;

            return fetch(event.request)
                .then(networkRes => {
                    if (event.request.url.endsWith('saved-recipes.json')) {
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, networkRes.clone()));
                    }
                    return networkRes;
                })
                .catch(() => {
                    if (event.request.headers.get('accept')?.includes('text/html')) {
                        return caches.match('/pages/offline.html');
                    }
                    if (event.request.url.endsWith('saved-recipes.json')) {
                        return caches.match(event.request);
                    }
                });
        })
    );
});

// MESSAGE (Offline Recipe Handling)
self.addEventListener('message', async (event) => {
    if (!event.data?.type) return;

    switch(event.data.type) {
        case 'UPDATE_RECIPES':
            console.log('[Service Worker] Received offline update', event.data.recipes);
            try {
                const recipes = event.data.recipes;
                const request = indexedDB.open('recipes-db', 1);

                request.onupgradeneeded = function(e) {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains('recipes')) {
                        db.createObjectStore('recipes', { keyPath: 'id' });
                    }
                };

                request.onsuccess = function(e) {
                    const db = e.target.result;
                    const tx = db.transaction('recipes', 'readwrite');
                    const store = tx.objectStore('recipes');
                    for (let recipe of recipes) {
                        store.put(recipe); // save or update
                    }
                    tx.oncomplete = () => console.log('[Service Worker] Offline recipes stored in IndexedDB');
                    tx.onerror = (err) => console.error('[Service Worker] IndexedDB transaction error', err);
                };

                request.onerror = (err) => console.error('[Service Worker] IndexedDB open error', err);

            } catch (err) {
                console.error('[Service Worker] Failed to store offline recipes', err);
            }
            break;
        default:
            console.log('[Service Worker] Unknown message type:', event.data.type);
    }
});
