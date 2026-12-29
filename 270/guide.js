/* Optional remote navigation for the bundled reading guide. ES5. */
(function () {
  'use strict';
  var locale = window.LittleAyahLanguages;
  if (!window.LittleAyahRemote || !locale) return;
  var t = locale.t;
  function byId(id) { return document.getElementById(id); }
  var ids = ['guide-back', 'guide-choose-hint', 'guide-up', 'guide-down'];
  var names = ['Red', 'Green', 'Yellow', 'Blue'];
  function renderGuide() {
    var i, link;
    for (i = 0; i < ids.length; i++) {
      byId(ids[i]).setAttribute('data-remote', String(i + 1));
      byId(ids[i]).setAttribute('title', t('الزرّ ' + locale.colours[i] + ' أو ', names[i] + ' button or ') + (i + 1));
      byId(ids[i]).setAttribute('aria-keyshortcuts', 'ColorF' + i + names[i] + ' ' + (i + 1));
    }
    var links = document.querySelectorAll('.sources a');
    for (i = 0; i < links.length; i++) {
      link = links[i];
      if (!link.getAttribute('data-source')) link.setAttribute('data-source', link.textContent);
      var label = link.getAttribute('data-source');
      link.textContent = t(label.replace('Vocabulary source', 'مصدر الكلمة').replace('Example ', 'مثال '), label);
    }
  }
  var meanings = document.querySelectorAll('.sources li > span:nth-child(2)');
  for (var j = 0; j < meanings.length; j++) {
    var gloss = meanings[j], english = gloss.textContent, french = locale.french[english];
    gloss.setAttribute('dir', 'ltr');
    gloss.setAttribute('lang', 'en');
    if (french) {
      var fr = document.createElement('span');
      fr.setAttribute('lang', 'fr');
      fr.textContent = ' · ' + french;
      gloss.appendChild(fr);
    }
  }
  locale.bind(renderGuide);
  renderGuide();
  function scrollGuide(direction) {
    var header = document.querySelector('.guide-top');
    var top = header.getBoundingClientRect().height + 24;
    window.scrollBy(0, direction * Math.max(80, window.innerHeight - top - 45));
    var links = document.querySelectorAll('.guide-section a[href]');
    for (var j = 0; j < links.length; j++) {
      var box = links[j].getBoundingClientRect();
      if (box.top >= top && box.bottom < window.innerHeight - 8) {
        remote.focus(links[j]); return;
      }
    }
    remote.focus(byId(direction > 0 ? 'guide-down' : 'guide-up'));
  }
  byId('guide-up').addEventListener('click', function () { scrollGuide(-1); }, false);
  byId('guide-down').addEventListener('click', function () { scrollGuide(1); }, false);
  var remote = window.LittleAyahRemote.create({
    getRoot: function () { return document.body; },
    getDefault: function () { return byId('guide-back'); },
    onColour: function (index) {
      var button = index === 1 ? remote.refresh() : byId(ids[index]);
      if (button && !button.disabled && !button.hidden && button.click) button.click();
    },
    onBack: function () { window.location.href = './index.html'; return true; }
  });
  remote.refresh(byId('guide-back'));
}());
