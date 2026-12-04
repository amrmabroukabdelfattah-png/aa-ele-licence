/* AA_ELE Licence Control — minimal service worker (installable shell, offline fallback) */
var CACHE = 'aa-ele-lic-v1';
var SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var url = e.request.url;
  // never cache the Apps Script data calls — always live
  if (url.indexOf('script.google.com') >= 0) return;
  // app shell: cache-first, fall back to network
  e.respondWith(
    caches.match(e.request).then(function (r) {
      return r || fetch(e.request).then(function (resp) {
        return caches.open(CACHE).then(function (c) { try { c.put(e.request, resp.clone()); } catch (x) {} return resp; });
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
