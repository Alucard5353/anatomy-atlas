const APP_CACHE = 'anatomy-atlas-v535';
const MODEL_CACHE = 'anatomy-models-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './app.js',
  './src/i18n.js',
  './src/labels.js',
  './src/overlay_bounds.js',
  './src/layout_assert.js',
  './src/state_snapshot.js',
  './src/slice_quiz.js',
  './src/flow_chart.js',
  './src/cvs_flow.js',
  './src/slice_mode.js',
  './src/scene_focus.js',
  './src/multiselect.js',
  './src/slice_controller.js',
  './src/quiz_engine.js',
  './src/info_card.js',
  './src/pin_editor.js',
  './src/sidebar_ui.js',
  './src/ui.js',
  './src/course_trace.js',
  './src/explore_card.js',
  './src/parent_trees.js',
  './src/region_outlines.js',
  './src/zanatomy_loader.js',
  './src/quiz.js',
  './parts.json',
  './ta_index.json',
  './data/ui_strings.json',
  './data/group_labels.json',
  './data/surgical_regions.json',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) =>
            key !== APP_CACHE &&
            key !== MODEL_CACHE &&
            (key.startsWith('anatomy-atlas-') || key.startsWith('anatomy-models-'))
          )
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isModelOrDecoderAsset(url) {
  const path = url.pathname.toLowerCase();
  return (
    path.endsWith('.glb') ||
    path.endsWith('.gltf') ||
    path.endsWith('.wasm') ||
    path.endsWith('.bin') ||
    path.includes('/draco/') ||
    path.endsWith('/draco_decoder.js') ||
    path.endsWith('/draco_wasm_wrapper.js') ||
    path.endsWith('/draco_decoder.wasm')
  );
}

function isNetworkFirstAppAsset(request, url) {
  if (request.mode === 'navigate') return true;
  const path = url.pathname.toLowerCase();
  return (
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path.endsWith('/app.js') ||
    path.endsWith('/parts.json') ||
    path.includes('/src/') ||
    path.includes('/data/') ||
    path.endsWith('.css') ||
    path.endsWith('/manifest.json')
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isDracoCdn =
    url.origin === 'https://www.gstatic.com' &&
    url.pathname.toLowerCase().includes('/draco/');
  if (url.origin !== self.location.origin && !isDracoCdn) return;

  // Heavy binary .glb assets (e.g. whole_body_draco.glb): stream-safe network-first path
  // WITHOUT response.clone() races or premature aborts, falling back to MODEL_CACHE if offline/transiently failed.
  if (url.pathname.toLowerCase().endsWith('.glb')) {
    event.respondWith(
      fetch(request, { cache: 'default' }).catch(() =>
        caches.open(MODEL_CACHE).then((modelCache) =>
          modelCache.match(request).then((cached) => {
            if (cached) return cached;
            return new Response('Model fetch failed', { status: 503, statusText: 'Service Unavailable' });
          })
        )
      )
    );
    return;
  }

  // Cache-first in MODEL_CACHE for lightweight .wasm / Draco decoder files
  if (isDracoCdn || isModelOrDecoderAsset(url)) {
    event.respondWith(
      caches.open(MODEL_CACHE).then((modelCache) =>
        modelCache.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request).then((networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              modelCache.put(request, networkResponse.clone());
            }
            return networkResponse;
          });
        })
      )
    );
    return;
  }

  // Network-first with APP_CACHE fallback for app-shell assets (HTML, JS, CSS, parts.json, icons, navigations)
  if (isNetworkFirstAppAsset(request, url)) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(() =>
          caches.open(APP_CACHE).then((cache) =>
            cache.match(request).then((cached) => {
              if (cached) return cached;
              if (request.mode === 'navigate') {
                return cache.match('./index.html');
              }
              return undefined;
            })
          )
        )
    );
    return;
  }

  // Default network-first with APP_CACHE fallback for other same-origin files (e.g. icons)
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      })
      .catch(() =>
        caches.open(APP_CACHE).then((cache) => cache.match(request))
      )
  );
});
