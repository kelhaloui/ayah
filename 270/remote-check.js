/* On-screen remote diagnostics. ES5. Active-screen only; no storage or network. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.LittleAyahRemoteCheck = api;
}(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var colours = ['red', 'green', 'yellow', 'blue'];
  var labels = ['Red', 'Green', 'Yellow', 'Blue'];
  var eventTypes = ['keydown', 'keypress', 'keyup'];

  function normal(value) {
    return String(value || '').toLowerCase().replace(/[ _-]/g, '');
  }

  /* Number shortcuts must never count as a physical colour-button signal. */
  function numberFallback(event) {
    var codes = [event.keyCode || 0, event.which || 0];
    var names = [normal(event.key), normal(event.code)];
    var i, j, name;
    for (i = 0; i < codes.length; i++) {
      if (codes[i] >= 403 && codes[i] <= 406) return false;
    }
    for (i = 0; i < names.length; i++) {
      for (j = 0; j < colours.length; j++) {
        name = colours[j];
        if (names[i] === name || names[i] === 'colorf' + j + name ||
            names[i] === 'color' + name || names[i] === 'colour' + name ||
            names[i] === 'key' + name || names[i] === 'vk' + name ||
            names[i] === name + 'button') return false;
      }
    }
    for (i = 0; i < codes.length; i++) {
      if ((codes[i] >= 49 && codes[i] <= 52) ||
          (codes[i] >= 97 && codes[i] <= 100)) return true;
    }
    for (i = 0; i < names.length; i++) {
      if (/^(?:digit|numpad)?[1-4]$/.test(names[i])) return true;
    }
    return false;
  }

  function raw(value) {
    if (typeof value === 'undefined' || value === null) return '-';
    return JSON.stringify(String(value).slice(0, 64));
  }

  function create(options) {
    options = options || {};
    var doc = options.document || (typeof document !== 'undefined' ? document : null);
    if (!doc) throw new Error('Remote diagnostics need a document.');
    var t = options.locale ? options.locale.t : function (ar, en) { return en; };
    var arabic = options.locale ? options.locale.colours : [];
    var count = 0;
    var entries = [];
    var destroyed = false;

    function setText(id, text) {
      var element = doc.getElementById(id);
      if (element) element.textContent = text;
    }

    function reset() {
      var i, element;
      count = 0;
      entries = [];
      setText('tv-remote-result', t('اضغط على كلّ زرّ ملوّن مرّة واحدة وأبقِ الشاشة مفتوحة أثناء الاختبار.', 'Press each coloured remote button once. Keep this screen open while testing.'));
      setText('tv-remote-events', t('في انتظار الضغط على زرّ…', 'Waiting for a button press…'));
      setText('tv-remote-count', t('عدد الإشارات المستلمة 0', '0 key events received'));
      for (i = 0; i < colours.length; i++) {
        element = doc.getElementById('tv-remote-' + colours[i]);
        if (element) {
          element.textContent = t('في انتظار ' + arabic[i], labels[i] + ': waiting');
          element.setAttribute('data-received', 'false');
        }
      }
    }

    function observe(event) {
      var action = '', index, element, message;
      if (destroyed || typeof options.isActive !== 'function' || !options.isActive()) return;
      if (typeof options.keyForEvent === 'function') {
        try { action = options.keyForEvent(event); } catch (ignore) { action = ''; }
      }
      count++;
      entries.unshift(
        count + '. ' + raw(event.type) +
        ' key=' + raw(event.key) + ' code=' + raw(event.code) +
        ' keyCode=' + raw(event.keyCode) + ' which=' + raw(event.which) +
        ' keyIdentifier=' + raw(event.keyIdentifier) +
        ' repeat=' + String(!!event.repeat) +
        ' shift=' + String(!!event.shiftKey) + ' ctrl=' + String(!!event.ctrlKey) +
        ' alt=' + String(!!event.altKey) + ' meta=' + String(!!event.metaKey)
      );
      if (entries.length > 5) entries.length = 5;
      setText('tv-remote-events', entries.join('\n\n'));
      setText('tv-remote-count', t('عدد الإشارات المستلمة ' + count, count + (count === 1 ? ' key event received' : ' key events received')));
      index = colours.indexOf(action);
      if (index >= 0 && !numberFallback(event)) {
        element = doc.getElementById('tv-remote-' + colours[index]);
        if (element) {
          element.textContent = t('وصل ' + arabic[index], labels[index] + ': received');
          element.setAttribute('data-received', 'true');
        }
        message = t('وصلت إشارة الزرّ ' + arabic[index] + ' (' + event.type + ').', labels[index] + ' colour-button signal received (' + event.type + ').');
      } else if (index >= 0) {
        message = t('وصلت إشارة زرّ رقمي. اضغط الآن على زرّ ملوّن للتحقّق من إشارته.', 'Number shortcut received. Now press a coloured button to check its own signal.');
      } else if (action) {
        message = t('وصلت إشارة زرّ تنقّل. اضغط الآن على زرّ ملوّن للتحقّق من إشارته.', 'Navigation button received. Press a coloured button to check its signal.');
      } else {
        message = t('وصلت إشارة زرّ وتعذّر تحديد لونه. تظهر تفاصيل الإشارة أدناه.', 'A button signal arrived, but its colour was not recognised. The details below show what the TV sent.');
      }
      setText('tv-remote-result', message);
      /* Observation only: never preventDefault, stop propagation or activate a control. */
    }

    for (var i = 0; i < eventTypes.length; i++) doc.addEventListener(eventTypes[i], observe, true);
    reset();
    return {
      reset: reset,
      destroy: function () {
        destroyed = true;
        for (var j = 0; j < eventTypes.length; j++) doc.removeEventListener(eventTypes[j], observe, true);
        entries = [];
      }
    };
  }

  return { create: create };
}));
