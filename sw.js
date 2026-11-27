// Service worker: aplikace a data se ukládají do cache, takže se příště otevřou rychle a fungují i bez internetu.
// Cache se obnovuje na pozadí (stale-while-revalidate): nová verze se projeví při dalším otevření.
// Bezpečnost (audit S3): cachují se jen vlastní soubory a vyjmenované datové adresy;
// cizí neprůhledné (opaque) odpovědi se neukládají, aby otrávená odpověď nemohla přežít opravu zdroje.
var V = 'pgo-v5';
var SHELL = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
// Datové adresy, které smí do cache (JSON načítaný přes fetch s CORS):
// PvPoke (žebříčky, gamemaster, skupiny), pogoapi.net (PvE útoky) a PokeAPI (vývojové řady).
var DATA_PREFIXES = [
  'https://raw.githubusercontent.com/pvpoke/pvpoke/master/src/data/',
  'https://pogoapi.net/api/v1/',
  'https://pokeapi.co/api/v2/'
];
function isCacheable(url) {
  if (url.origin === self.location.origin) return true;
  var href = url.href;
  for (var i = 0; i < DATA_PREFIXES.length; i++) {
    if (href.indexOf(DATA_PREFIXES[i]) === 0) return true;
  }
  return false;
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url;
  try { url = new URL(e.request.url); } catch (err) { return; }
  if (!isCacheable(url)) return;
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(e.request).then(function (hit) {
      var net = fetch(e.request).then(function (r) {
        if (r && r.ok && r.type !== 'opaque') c.put(e.request, r.clone());
        return r;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
