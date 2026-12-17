// 離線用：看過的頁面和地圖會留在手機裡
const APP = 'paris-app-1', MAP = 'paris-map-1';
const CORE = ['./', 'trip.bin', 'lib/leaflet.js', 'lib/leaflet.css', 'lib/three.min.js', 'icon-192.png', 'icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('paris-') && x !== APP && x !== MAP).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const keep = async (name, req, res, max) => { if (res && (res.ok || res.type === 'opaque')) { const c = await caches.open(name); await c.put(req, res.clone()); if (max) { const k = await c.keys(); if (k.length > max) await Promise.all(k.slice(0, k.length - max + 50).map(x => c.delete(x))); } } return res; };
const netFirst = async req => { const hit = caches.match(req, { ignoreSearch: req.mode === 'navigate' }); try { const net = fetch(req).then(r => keep(APP, req, r)); const slow = new Promise(r => setTimeout(r, 5000)).then(() => hit); return (await Promise.race([net, slow])) || await net; } catch (e) { return (await hit) || Response.error(); } };
const cacheFirst = async (name, req, max) => (await caches.match(req)) || keep(name, req, await fetch(req), max);
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) { if (!u.pathname.startsWith(new URL('./', location).pathname)) return; e.respondWith(u.pathname.includes('/lib/') ? cacheFirst(APP, e.request) : netFirst(e.request)); }
  else if (u.host === 'data.geopf.fr') e.respondWith(cacheFirst(MAP, e.request, 2500));
  else if (u.host.endsWith('gstatic.com') || u.host === 'fonts.googleapis.com') e.respondWith(cacheFirst(APP, e.request));
  else if (u.host === 'cdn.jsdelivr.net') e.respondWith(netFirst(e.request));
});
