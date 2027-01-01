/* Optional standalone offline cache. ES5. No external requests are intercepted. */
'use strict';
var CACHE_PREFIX = 'little-ayah-tv-app:' + self.registration.scope + ':';
var CACHE = CACHE_PREFIX + 'ec9ff772a110f582';
var FILES = ["./","../phonics-190.js?v=1.9.1","./index.html","./styles.css?v=1.9.1","./remote-controls.css?v=1.9.1","./remote-check.css?v=1.9.1","./remote-check.js?v=1.9.1","./languages.js?v=1.9.1","./app.js?v=1.9.1","./remote.js?v=1.9.1","./data.js","./register.js","./guide.html","./guide.js?v=1.9.1","./manifest.webmanifest","./assets/sun.webp","./assets/moon.webp","./assets/water.webp","./assets/house.webp","./assets/book.webp","./assets/earth.webp","./assets/sky.webp","./assets/day.webp","./assets/fire.webp","./assets/light.webp","./assets/star.webp","./assets/mountain.webp","./assets/sea.webp","./assets/river.webp","./assets/tree.webp","./assets/garden.webp","./assets/door.webp","./assets/birds.webp","./assets/stone.webp","./assets/cloud.webp","./assets/camel.webp","./assets/elephant.webp","./assets/dog.webp","./assets/cow.webp","./assets/donkey.webp","./assets/fish.webp","./assets/bees.webp","./assets/ant.webp","./assets/spider.webp","./assets/fly.webp","./assets/bread.webp","./assets/milk.webp","./assets/honey.webp","./assets/grapes.webp","./assets/figs.webp","./assets/olives.webp","./assets/pomegranates.webp","./assets/dates.webp","./assets/lentils.webp","./assets/onions.webp","./assets/grain.webp","./assets/cucumber.webp","./assets/pen.webp","./assets/ship.webp","./assets/shirt.webp","./assets/lamp.webp","./assets/cup.webp","./assets/jug.webp","./assets/rope.webp","./assets/scales.webp","./assets/pearl.webp","./assets/writing-board.webp","./assets/palm.webp","./assets/leaf.webp","./assets/rain.webp","./assets/wind.webp","./assets/night.webp","./assets/lightning.webp","./assets/thunder.webp","./assets/path.webp","./assets/hand.webp","./assets/eye.webp","./assets/ear.webp","./assets/head.webp","./assets/heart.webp","./assets/name-abdelwadoud.webp","./assets/name-mariam.webp","./assets/name-rajwa.webp","./assets/name-karim.webp","./assets/name-karima.webp","./assets/expansion-200-01.png","./assets/expansion-200-03.png","./assets/expansion-200-05.png","./assets/expansion-200-07.png","./assets/expansion-200-09.png","./assets/expansion-200-11.png","./assets/expansion-200-12.png","./assets/expansion-200-02.png","./assets/expansion-200-04.png","./assets/expansion-200-06.png","./assets/expansion-200-08.png","./assets/expansion-200-10.png","./assets/number-one.svg","./assets/number-two.svg","./assets/number-three.svg","./assets/number-four.svg","./assets/number-five.svg","./assets/number-six.svg","./assets/number-seven.svg","./assets/number-eight.svg","./assets/number-nine.svg","./assets/number-ten.svg","./assets/icon.svg","./assets/icon-180.png","./assets/icon-192.png","./assets/icon-512.png","./fonts/noto-sans-regular.woff2","./fonts/noto-sans-bold.woff2","./fonts/noto-naskh-arabic.woff2"];
var VOICE_FILES = [];
for (var n = 0; n < 270; n++) VOICE_FILES.push('../words-190/' + ('00' + n).slice(-3) + '.mp3?v=1.9.1');
for (var j = 0; j < 304; j++) VOICE_FILES.push('../sounds-190/' + ('00' + j).slice(-3) + '.mp3?v=1.9.1');
var ALLOWED = FILES.concat(VOICE_FILES).map(function (path) { return new URL(path, self.registration.scope).pathname; });
self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return Promise.all(FILES.map(function (path) {
      var url = new URL(path, self.registration.scope);
      return fetch(new Request(url.href, { cache: 'reload', credentials: 'same-origin' })).then(function (response) {
        if (!response.ok || response.redirected) throw new Error('Bundled app file unavailable: ' + path);
        return cache.put(url.origin + url.pathname, response);
      });
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE; }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || ALLOWED.indexOf(url.pathname) === -1) return;
  var canonical = url.origin + url.pathname;
  var contentFile = /\.(?:webp|png|svg|woff2|mp3)$/.test(url.pathname);
  event.respondWith(caches.open(CACHE).then(function (cache) {
    function fromNetwork() {
      if (/\.mp3$/.test(url.pathname) && event.request.headers.has('Range')) return fetch(event.request);
      return fetch(event.request).then(function (response) {
        if (!response.ok || response.redirected) throw new Error('App file unavailable');
        return cache.put(canonical, response.clone()).then(function () {
          return response;
        }, function () {
          // Storage limits must not prevent an available online card loading.
          return response;
        });
      });
    }
    if (contentFile) return cache.match(canonical).then(function (saved) { return saved || fromNetwork(); });
    // HTML and scripts use the network when available so a new deployment is
    // not hidden by an old cache. Offline visits use the complete saved copy.
    return fromNetwork().then(function (response) { return response; }, function () {
      return cache.match(canonical).then(function (saved) {
        if (saved) return saved;
        if (event.request.mode === 'navigate') return cache.match(new URL('./index.html', self.registration.scope).href);
        throw new Error('This app file has not been saved offline yet.');
      });
    });
  }));
});
