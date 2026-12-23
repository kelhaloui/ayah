/* Optional remote navigation for the bundled reading guide. ES5. */
(function () {
  'use strict';
  if (!window.LittleAyahRemote) return;
  var remote = window.LittleAyahRemote.create({
    getRoot: function () { return document.body; },
    getDefault: function () { return document.getElementById('guide-back'); },
    onBack: function () { window.location.href = './index.html'; return true; }
  });
  remote.refresh(document.getElementById('guide-back'));
}());
