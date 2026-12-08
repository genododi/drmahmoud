const CACHE_NAME = "ophtho-emr-community-0d17c646a3e8";
const PRECACHE = [
  "/drmahmoud/emr/app/gate.js",
  "/drmahmoud/emr/app/approval.js",
  "/drmahmoud/emr/app/assets/lab-disease-panels.mjs",
  "/drmahmoud/emr/app/assets/mobile-print.mjs",
  "/drmahmoud/emr/app/assets/print-portal.mjs",
  "/drmahmoud/emr/app/assets/welcome-panel.mjs",
  "/drmahmoud/emr/app/assets/clinical-model.mjs",
  "/drmahmoud/emr/app/assets/clinical-workspace.mjs",
  "/drmahmoud/emr/app/assets/clinical-workspace.css",
  "/drmahmoud/emr/app/assets/print-suite.mjs",
  "/drmahmoud/emr/app/assets/print-layout.mjs",

  "/drmahmoud/emr/app/horus-eye-source-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-precomposed-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-120x120-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-152x152-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-167x167-v5.png",
  "/drmahmoud/emr/app/apple-touch-icon-180x180-v5.png",
  "/drmahmoud/emr/app/icon-192-v5.png",
  "/drmahmoud/emr/app/icon-512-v5.png",
  "/drmahmoud/emr/app/icon-512-maskable-v5.png",
  "/drmahmoud/emr/app/favicon-v5.png",
  "/drmahmoud/emr/app/assets/portal-accounts.mjs",
  "/drmahmoud/emr/app/assets/medication-print.mjs",
  "/drmahmoud/emr/app/assets/release-updates.mjs",
  "/drmahmoud/emr/app/assets/care-workspace.mjs",
  "/drmahmoud/emr/app/assets/care-model.mjs",
  "/drmahmoud/emr/app/assets/care-workspace.css",
  "/drmahmoud/emr/app/",
  "/drmahmoud/emr/app/index.html",
  "/drmahmoud/emr/app/apple-touch-icon-120x120-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon-120x120.png",
  "/drmahmoud/emr/app/apple-touch-icon-152x152-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon-152x152.png",
  "/drmahmoud/emr/app/apple-touch-icon-167x167-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon-167x167.png",
  "/drmahmoud/emr/app/apple-touch-icon-180x180-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon-180x180.png",
  "/drmahmoud/emr/app/apple-touch-icon-precomposed-v2.png",
  "/drmahmoud/emr/app/apple-touch-icon-precomposed-v3.png",
  "/drmahmoud/emr/app/apple-touch-icon-precomposed-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon-precomposed.png",
  "/drmahmoud/emr/app/apple-touch-icon-v2.png",
  "/drmahmoud/emr/app/apple-touch-icon-v3.png",
  "/drmahmoud/emr/app/apple-touch-icon-v4.png",
  "/drmahmoud/emr/app/apple-touch-icon.png",
  "/drmahmoud/emr/app/assets/html2canvas.esm-DXEQVQnt.js",
  "/drmahmoud/emr/app/assets/index-CzH0q5No.js",
  "/drmahmoud/emr/app/assets/index-Df0SHFJS.css",
  "/drmahmoud/emr/app/assets/index-qEfrVXE3.js",
  "/drmahmoud/emr/app/assets/index.es-bOBXTP5V.js",
  "/drmahmoud/emr/app/assets/pdf.worker.min-FHbmGBN0.mjs",
  "/drmahmoud/emr/app/assets/purify.es-Bzr520pe.js",
  "/drmahmoud/emr/app/assets/reportPdfExport-BNFS5_KK.js",
  "/drmahmoud/emr/app/favicon-v2.png",
  "/drmahmoud/emr/app/favicon-v3.png",
  "/drmahmoud/emr/app/favicon-v4.png",
  "/drmahmoud/emr/app/favicon.png",
  "/drmahmoud/emr/app/fb.html",
  "/drmahmoud/emr/app/horus-eye-source.png",
  "/drmahmoud/emr/app/icon-192-v2.png",
  "/drmahmoud/emr/app/icon-192-v3.png",
  "/drmahmoud/emr/app/icon-192-v4.png",
  "/drmahmoud/emr/app/icon-192.png",
  "/drmahmoud/emr/app/icon-512-v2.png",
  "/drmahmoud/emr/app/icon-512-v3.png",
  "/drmahmoud/emr/app/icon-512-v4.png",
  "/drmahmoud/emr/app/icon-512.png",
  "/drmahmoud/emr/app/manifest.webmanifest",
  "/drmahmoud/emr/app/vite.svg"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(PRECACHE.map(async (url) => {
        try {
          await cache.add(new Request(url, {cache: "reload"}));
        } catch (error) {
          // Optional or stale assets must not prevent the app shell from
          // installing for offline use on iOS or macOS.
          if (['/drmahmoud/emr/app/assets/lab-disease-panels.mjs', '/drmahmoud/emr/app/assets/mobile-print.mjs', '/drmahmoud/emr/app/assets/print-portal.mjs', '/drmahmoud/emr/app/assets/welcome-panel.mjs', '/drmahmoud/emr/app/assets/print-layout.mjs', '/drmahmoud/emr/app/assets/clinical-model.mjs', '/drmahmoud/emr/app/assets/clinical-workspace.mjs', '/drmahmoud/emr/app/assets/clinical-workspace.css', '/drmahmoud/emr/app/assets/print-suite.mjs', '/drmahmoud/emr/app/assets/reportPdfExport-BNFS5_KK.js', '/drmahmoud/emr/app/', '/drmahmoud/emr/app/index.html', '/drmahmoud/emr/app/assets/index-CzH0q5No.js', '/drmahmoud/emr/app/assets/index-Df0SHFJS.css', '/drmahmoud/emr/app/assets/care-workspace.mjs', '/drmahmoud/emr/app/assets/care-model.mjs', '/drmahmoud/emr/app/assets/care-workspace.css', '/drmahmoud/emr/app/assets/release-updates.mjs', '/drmahmoud/emr/app/assets/medication-print.mjs', '/drmahmoud/emr/app/assets/portal-accounts.mjs'].includes(url)) throw error;
          console.warn('Could not precache optional asset:', url, error);
        }
      })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("ophtho-emr-community-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url);

  if (event.request.method !== 'GET') return;
  if (requestUrl.origin !== self.location.origin) return;
  if (
    requestUrl.pathname.startsWith('/api/') ||
    requestUrl.pathname.startsWith('/uploads/') ||
    requestUrl.pathname.startsWith('/telexam/signals') ||
    requestUrl.pathname.startsWith('/portal/access-log') ||
    requestUrl.pathname.startsWith('/qr/')
  ) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      caches.match('/drmahmoud/emr/app/index.html').then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/drmahmoud/emr/app/index.html', copy));
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || network;
    })
  );
});
