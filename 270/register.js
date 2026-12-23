/* Optional offline cache; unsupported TV browsers keep working online. ES5. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(window.location.protocol)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./service-worker.js', { scope: './' }).then(function () {
      /* A supported browser can save the bundled cards for a later visit. */
    }, function () {
      /* Storage or secure-context restrictions must not block the cards. */
    });
  }, false);
}());
