/* AA_ELE Licence Control — service worker (installable shell, fast start, offline fallback) */
var CACHE = 'aa-ele-lic-v3';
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
  var req = e.request;
  if (req.method !== 'GET') return;
  // never cache the Apps Script data calls — the page keeps its own small copy of the list
  if (req.url.indexOf('script.google.com') >= 0 || req.url.indexOf('googleusercontent.com') >= 0) return;
  if (new URL(req.url).origin !== self.location.origin) return;
  // app shell: answer from the cache at once, and refresh the cached copy in the background
  // (so a new upload of index.html reaches the phone on the next open, without changing the cache name)
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (resp) {
        if (resp && resp.ok) { try { c.put(req, resp.clone()); } catch (x) {} }
        return resp;
      }).catch(function () { return hit || c.match('./index.html'); });
      return hit || net;
    });
  }));
});
