/* Classic ES5 entry point for television browsers. Arabic is shaped at build time. */
(function () {
  'use strict';
  var data = window.LITTLE_AYAH_TV_DATA;
  var locale = window.LittleAyahLanguages;
  var t = locale && locale.t;
  function byId(id) { return document.getElementById(id); }
  if (!data || !window.LittleAyahRemote || !locale) {
    byId('tv-loading').textContent = 'تعذّر تحميل البطاقات. تحقّق من اتصالك ثم أعد تحميل الصفحة. / Unable to load cards. Check the connection and reload.';
    return;
  }
  var words = data.words;
  var storageKey = 'little-ayah-v1';
  var state = { index: 0, known: [], colors: true, hints: false, hidePicture: true };
  var view = 'learn';
  var wordVisible = true;
  var pictureVisible = false;
  var category = 'all';
  var practiceOnly = false;
  var page = 0;
  var pageSize = 8;
  var pages = 1;
  var selectedLetter = 0;
  var builtCount = 0;
  var buildTimer = null;
  var toastTimer = null;

  var remote = null;
  var remoteCheck = null;
  var storageAvailable = true;
  var settingsReturnView = 'learn';
  var ASSET_PREFIX = './';
  var categories = categoriesForWords(words, data.pack.categories);

/* illustration-renderer:start */
function illustrationHTML(word, alt, prefix, lazy) {
  function escape(value) { return String(value).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  var src = escape((prefix || '') + word.image);
  var label = alt || '';
  var sprite = word.sprite;
  var valid = sprite && typeof sprite.columns === 'number' && typeof sprite.rows === 'number' &&
    typeof sprite.column === 'number' && typeof sprite.row === 'number' &&
    sprite.columns > 0 && sprite.rows > 0 && sprite.columns % 1 === 0 && sprite.rows % 1 === 0 &&
    sprite.column >= 0 && sprite.row >= 0 && sprite.column % 1 === 0 && sprite.row % 1 === 0 &&
    sprite.column < sprite.columns && sprite.row < sprite.rows;
  if (sprite && !valid) return '<span class="illustration-art illustration-unavailable">' + t('الصورة غير متاحة', 'Picture unavailable') + '</span>';
  if (valid) {
    return '<svg class="illustration-art sprite-illustration" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1 1" preserveAspectRatio="xMidYMid meet" focusable="false"' +
      (label ? ' role="img" aria-label="' + escape(label) + '"' : ' aria-hidden="true"') + '>' +
      '<svg x="0" y="0" width="1" height="1" viewBox="' + sprite.column + ' ' + sprite.row + ' 1 1" preserveAspectRatio="none" overflow="hidden">' +
      '<image x="0" y="0" width="' + sprite.columns + '" height="' + sprite.rows + '" href="' + src + '" xlink:href="' + src + '" preserveAspectRatio="none"/></svg></svg>';
  }
  return '<img class="illustration-art" src="' + src + '" alt="' + escape(label) + '" width="600" height="600"' + (lazy ? ' loading="lazy"' : '') + '>';
}
/* illustration-renderer:end */

/* category-builder:start */
function categoriesForWords(items, configured) {
  var labels = { names: 'Names', nature: 'Nature', animals: 'Animals', food: 'Food', objects: 'Things', body: 'Body', people: 'People', family: 'Family', places: 'Places', time: 'Time', actions: 'Actions', verbs: 'Actions', describing: 'Describing', adjectives: 'Describing', colours: 'Colours', colors: 'Colours', numbers: 'Numbers', smallwords: 'Little words', 'small-words': 'Little words', positions: 'Positions', directions: 'Directions' };
  var result = [['all', 'All cards']], present = {}, added = {};
  var fallback = ['names', 'nature', 'animals', 'food', 'objects', 'body', 'people', 'family', 'places', 'time', 'actions', 'verbs', 'describing', 'adjectives', 'colours', 'colors', 'numbers', 'smallwords', 'small-words', 'positions', 'directions'];
  var i, item, id, label;
  for (i = 0; i < items.length; i++) if (items[i].category) present[items[i].category] = true;
  function add(key, title) {
    if (!key || key === 'all' || !present[key] || added[key]) return;
    var readable = key.replace(/[-_]/g, ' ');
    result.push([key, title || labels[key] || readable.charAt(0).toUpperCase() + readable.slice(1)]);
    added[key] = true;
  }
  if (Object.prototype.toString.call(configured) === '[object Array]') {
    for (i = 0; i < configured.length; i++) {
      item = configured[i];
      id = Object.prototype.toString.call(item) === '[object Array]' ? item[0] : item && item.id;
      label = Object.prototype.toString.call(item) === '[object Array]' ? item[1] : item && item.label;
      add(id, label);
    }
  }
  for (i = 0; i < fallback.length; i++) add(fallback[i]);
  for (i = 0; i < items.length; i++) add(items[i].category);
  return result;
}
/* category-builder:end */

  function hasWord(id) { for (var i = 0; i < words.length; i++) if (words[i].id === id) return true; return false; }
  function isKnown(id) { return state.known.indexOf(id) !== -1; }
  try {
    var saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.index === 'number' && saved.index % 1 === 0 && saved.index >= 0 && saved.index < words.length) state.index = saved.index;
      if (Object.prototype.toString.call(saved.known) === '[object Array]') {
        for (var s = 0; s < saved.known.length; s++) if (hasWord(saved.known[s]) && !isKnown(saved.known[s])) state.known.push(saved.known[s]);
      }
      if (typeof saved.colors === 'boolean') state.colors = saved.colors;
      if (typeof saved.hints === 'boolean') state.hints = saved.hints;
    }
  } catch (error) { storageAvailable = false; }
  function save() {
    state.hidePicture = true;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch (error) { if (storageAvailable) toast(t('تعذّر حفظ التقدّم. ستبقى نجومك حتى تغادر الصفحة.', 'This TV cannot save progress. Your stars will last for this visit.')); storageAvailable = false; }
  }
  function show(id, visible) { byId(id).hidden = !visible; }
  function text(id, value) { byId(id).textContent = value; }
  function escapeHTML(value) { return String(value).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function current() { return words[state.index]; }
  function shape(target, value) {
    byId(target).innerHTML = value ? data.shapes[value] || '' : '';
    byId(target).setAttribute('aria-label', value || t('لم نضف أيّ حرف بعد', 'No letters added yet'));
  }
  function toast(message) {
    clearTimeout(toastTimer); text('tv-toast', message); show('tv-toast', true);
    toastTimer = setTimeout(function () { show('tv-toast', false); }, 4200);
  }
  function refresh(preferred) { if (remote) remote.refresh(preferred || null); }
  function colors() {
    if (state.colors) document.body.classList.remove('no-colors');
    else document.body.classList.add('no-colors');
  }

  // Each recorded example is a complete local MP3, including its vowel ending.
  var autoKey = 'little-ayah-autospeech-v1', automatic = true;
  try { automatic = localStorage.getItem(autoKey) !== 'off'; } catch (ignore) {}
  function canRead() {
    return wordVisible && !document.hidden && (view === 'learn' ||
      (view === 'builder' && builtCount === current().letters.length));
  }
  function speechControls() {
    var suffix = automatic ? t('مفعّل', 'On') : t('متوقّف', 'Off');
    var toggle = byId('tv-listen');
    toggle.setAttribute('aria-pressed', String(automatic));
    toggle.querySelector('strong').textContent = suffix;
    text('tv-auto-label', t('النطق التلقائي', 'Read aloud automatically'));
    text('tv-voice-note', t('5 لِلْكَلِمَةِ، 6 لِلنُّطْقِ التِّلْقَائِيِّ. فِي تَكْوِينِ الْكَلِمَةِ اضْغَطْ 7 لِلصَّوْتِ، 8 لِاسْمِ الْحَرْفِ، 9 لِلشَّرْحِ.', '5 reads the word and 6 changes automatic reading. In Help me read, use 7 for the sound, 8 for the letter name and 9 for an explanation.'));
    var names = ['tv-say','tv-say-built'];
    for (var i = 0; i < names.length; i++) {
      var button = byId(names[i]);
      button.querySelector('span').textContent = t('اِسْتَمِعْ', 'Listen');
      button.setAttribute('aria-label', t('اِسْتَمِعْ إِلَى الْكَلِمَةِ، 5', 'Listen to the word, 5'));
      var mute = byId(names[i] + '-auto');
      var change = automatic ? t('إيقاف النطق التلقائي، 6', 'Turn off automatic speech, 6') : t('تشغيل النطق التلقائي، 6', 'Turn on automatic speech, 6');
      mute.setAttribute('title', change);
      mute.setAttribute('aria-label', change);
      mute.setAttribute('aria-pressed', String(automatic));
    }
    show('tv-say-group', wordVisible);
    show('tv-say-built', builtCount === current().letters.length);
  }
  // One live utterance. Stop the current tile, any network retry and queued
  // syllables together so a late event cannot speak over a different card.
  var utterance = null, context = null, queueTimer = null;
  function stopSpeech() {
    clearTimeout(queueTimer); queueTimer = null;
    if (!utterance) return;
    var old = utterance; utterance = null;
    old.button.classList.remove('reading');
    if (old.cancel) old.cancel();
  }
  function playRecordings(paths, button, manual, done) {
    stopSpeech();
    var job = utterance = { button:button }, at = 0;
    button.classList.add('reading');
    function finish(failed) {
      if (job !== utterance) return;
      stopSpeech();
      if (failed && manual) toast(t('تَعَذَّرَ تَشْغِيلُ الصَّوْتِ. تَحَقَّقْ مِنَ الِاتِّصَالِ وَحَاوِلْ مُجَدَّدًا.', 'Could not play the clip. Check your connection and try again.'));
      if (done) done();
    }
    function next() {
      if (job !== utterance) return;
      if (document.hidden) { stopBuild(); stopSpeech(); return; }
      var path = paths[at++], clip, request, source, watch, retrying = false, complete = false;
      function cancelled() { return job !== utterance || complete; }
      function clean() {
        clearTimeout(watch);
        if (clip) {
          clip.onended = clip.onerror = clip.onplaying = null;
          try { clip.pause(); clip.removeAttribute('src'); clip.load(); } catch (ignore) {}
          clip = null;
        }
        if (request) { request.onload = request.onerror = request.ontimeout = null; request.abort(); request = null; }
        if (source) { source.onended = null; try { source.stop(); source.disconnect(); } catch (ignore2) {} source = null; }
      }
      job.cancel = clean;
      function end() {
        if (cancelled()) return;
        complete = true; clean();
        if (at === paths.length) finish(false);
        else queueTimer = setTimeout(next, 170);
      }
      function fail() { if (!cancelled()) finish(true); }
      // Some TV browsers reject an MP3 media element or never fire 'ended'.
      function retry() {
        if (cancelled() || retrying) return;
        retrying = true; clean();
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || !window.XMLHttpRequest) { fail(); return; }
        try {
          if (!context) context = new AC();
          if (context.state === 'suspended') {
            var resume = context.resume();
            if (resume && resume.catch) resume.catch(fail);
          }
          watch = setTimeout(fail, 7000);
          request = new XMLHttpRequest();
          request.open('GET', path, true); request.responseType = 'arraybuffer';
          request.onerror = request.ontimeout = fail;
          request.onload = function () {
            if (cancelled()) return;
            var bytes = request.response;
            if (request.status >= 400 || !bytes || !bytes.byteLength) { fail(); return; }
            request = null;
            try {
              context.decodeAudioData(bytes, function (decoded) {
                if (cancelled()) return;
                try {
                  source = context.createBufferSource(); source.buffer = decoded;
                  source.connect(context.destination); source.onended = end;
                  clearTimeout(watch); watch = setTimeout(fail, 1750 + decoded.duration * 1000);
                  source.start(0);
                } catch (err) { fail(); }
              }, fail);
            } catch (error) { fail(); }
          };
          request.send();
        } catch (error) { fail(); }
      }
      if (!path) { fail(); return; }
      try {
        clip = new Audio();
        clip.onended = end; clip.onerror = retry;
        clip.onplaying = function () {
          if (cancelled() || retrying) return;
          clearTimeout(watch); watch = setTimeout(retry, (isFinite(clip.duration) ? clip.duration * 1000 : 7000) + 2000);
        };
        watch = setTimeout(retry, 3500);
        clip.src = path;
        var start = clip.play();
        if (start && start.catch) start.catch(retry);
      } catch (e) { retry(); }
    }
    next();
  }
  function listen(manual) {
    if (!canRead() || (!manual && !automatic)) return;
    var file = '../words-190/' + ('00' + state.index).slice(-3) + '.mp3?v=1.9.1';
    playRecordings([file], byId(view === 'learn' ? 'tv-say' : 'tv-say-built'), manual);
  }
  function pronounce(which, manual, done) {
    if (view !== 'builder' || !wordVisible || document.hidden) return;
    if (!manual && !automatic) { if (done) done(); return; }
    var w = current(), i = selectedLetter, bank = window.AyahSounds;
    if (!bank) { if (done) done(); return; }
    var keys = which === 'explain' ? ['name', 'mark', 'sound'] : [which];
    var paths = keys.map(function (key) { return '../' + bank[key](w,i); });
    playRecordings(paths, byId('tv-phon-' + which), manual, done);
  }
  function hearSelection(which) {
    stopBuild(); pronounce(which, true);
  }
  function afterTile() {
    if (builtCount === current().letters.length && automatic) {
      queueTimer = setTimeout(function () { listen(false); }, 360);
    }
  }
  function toggleAutomatic() {
    automatic = !automatic;
    try { localStorage.setItem(autoKey, automatic ? 'on' : 'off'); } catch (ignore) {}
    stopBuild(); stopSpeech(); speechControls();
    toast(automatic ? t('النطق التلقائي مفعّل', 'Automatic speech on') : t('النطق التلقائي متوقّف', 'Automatic speech off'));
    if (automatic && view === 'learn') listen(false);
    if (automatic && view === 'builder') pronounce('sound', false);
  }
  function replaySpeech() { if (canRead()) { stopBuild(); listen(true); } }
  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (view !== 'learn' && view !== 'builder' && view !== 'settings') return;
    var code = event.which || event.keyCode, key = event.key || '';
    var k = /^[5-9]$/.test(key) ? Number(key) :
      code >= 53 && code <= 57 ? code - 48 : code >= 101 && code <= 105 ? code - 96 : 0;
    if (!k || (k === 5 && !canRead()) || (k > 6 && view !== 'builder')) return;
    event.preventDefault(); event.stopPropagation();
    if (event.repeat) return;
    if (k === 5) replaySpeech();
    else if (k === 6) toggleAutomatic();
    else hearSelection(['sound','name','explain'][k - 7]);
  }, true);
  function renderCard() {
    var word = current();
    colors();
    var count = t('البطاقة ' + (state.index + 1) + ' من ' + words.length, 'CARD ' + (state.index + 1) + ' OF ' + words.length);
    text('tv-count', count);
    show('tv-kind', word.kind === 'name' && wordVisible);
    show('tv-word', wordVisible); show('tv-word-cover', !wordVisible);
    shape('tv-word', wordVisible ? word.arabic : '');
    show('tv-picture', pictureVisible); show('tv-picture-cover', !pictureVisible);
    byId('tv-picture').innerHTML = illustrationHTML(word, !wordVisible ? t('صورة للتعرّف على الكلمة', 'Picture clue') : t(word.kind === 'name' ? 'شخصية مرسومة' : 'صورة ' + word.arabic, word.imageAlt || 'Illustration of ' + word.meaning.toLowerCase()), ASSET_PREFIX, false);
    byId('tv-picture-panel').style.backgroundColor = pictureVisible ? word.theme : '#e6efe5';
    var reveal = pictureVisible && wordVisible;
    show('tv-meaning', reveal);
    text('tv-english', reveal ? word.meaning : '');
    text('tv-french', reveal ? locale.french[word.meaning] : '');
    show('tv-hint', wordVisible && pictureVisible && state.hints); text('tv-hint', wordVisible && pictureVisible && state.hints ? word.hint : '');
    text('tv-picture-toggle', wordVisible ? (pictureVisible ? t('أخفِ الصورة', 'Hide picture') : t('أظهر الصورة', 'Show picture')) : t('أظهر الكلمة', 'Show word'));
    byId('tv-picture-toggle').setAttribute('aria-pressed', String(wordVisible && pictureVisible));
    speechControls();
    show('tv-hide-word', wordVisible); show('tv-builder-open', wordVisible); show('tv-mastery', wordVisible);
    byId('tv-mastery').setAttribute('aria-pressed', String(isKnown(word.id)));
    text('tv-mastery', isKnown(word.id) ? t('حصلت على نجمة!', 'Reading star earned!') : t('أستطيع قراءتها!', 'I can read this word!'));
    byId('tv-previous').disabled = words.length < 2;
    text('tv-next', state.index === words.length - 1 ? t('ابدأ من جديد', 'Start again') : t('الكلمة التالية', 'Next word'));
    text('tv-progress', t('نجوم القراءة ' + state.known.length + ' من ' + words.length, state.known.length + ' / ' + words.length + ' reading stars'));
    text('tv-announcement', count + '. ' + (wordVisible ? word.arabic : t('اختر «أظهر الكلمة» عندما تكون مستعدًا.', 'Choose Show word when you are ready.')));
  }
  function setView(next, focus) {
    if (next !== 'builder') stopBuild();
    stopSpeech();
    view = next;
    var views = ['learn', 'collection', 'builder', 'settings', 'remote'];
    for (var i = 0; i < views.length; i++) show('tv-' + views[i], views[i] === view);
    show('tv-collection-open', view === 'learn');
    show('tv-settings-open', view !== 'settings' && view !== 'remote');
    if (view === 'collection') renderCollection();
    if (view === 'settings') renderSettings();
    refresh(focus || defaultFocus());
  }
  function defaultFocus() {
    if (view === 'remote') return byId('tv-remote-back');
    if (view === 'builder') return byId('tv-watch');
    if (view === 'collection') return byId('tv-grid').querySelector('button') || byId('tv-collection-back');
    if (view === 'settings') return byId('tv-colors');
    return byId('tv-picture-toggle');
  }
  function returnToCard() {
    wordVisible = true; pictureVisible = false; renderCard(); setView('learn', byId('tv-picture-toggle'));
  }
  function goTo(index, keepFocus) {
    stopSpeech(); stopBuild();
    state.index = Math.max(0, Math.min(index, words.length - 1));
    wordVisible = true; pictureVisible = false; save(); renderCard();
    if (view !== 'learn') setView('learn', byId('tv-picture-toggle'));
    else refresh(keepFocus);
    listen(false);
  }
  function renderCategories() {
    var html = '';
    for (var i = 0; i < categories.length; i++) html += '<button class="category-button" data-category="' + escapeHTML(categories[i][0]) + '" data-focus-key="category-' + escapeHTML(categories[i][0]) + '" aria-pressed="' + String(category === categories[i][0]) + '">' + escapeHTML(t(locale.categories[categories[i][0]] || categories[i][1], categories[i][1])) + '</button>';
    byId('tv-categories').innerHTML = html;
    if (categories.length > 7) byId('tv-collection').classList.add('expanded-categories');
    else byId('tv-collection').classList.remove('expanded-categories');
    if (categories.length > 14) byId('tv-collection').classList.add('many-categories');
    else byId('tv-collection').classList.remove('many-categories');
  }
  function renderCollection() {
    var filtered = [];
    for (var i = 0; i < words.length; i++) if ((category === 'all' || words[i].category === category) && (!practiceOnly || !isKnown(words[i].id))) filtered.push(i);
    pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page, pages - 1);
    var html = '';
    for (var j = page * pageSize; j < Math.min((page + 1) * pageSize, filtered.length); j++) {
      var index = filtered[j], word = words[index];
      var title = t('البطاقة ', 'Card ') + (index + 1);
      var desc = word.kind === 'name' ? t('بطاقة اسم', 'name card') : t('صورة ' + word.arabic, 'picture of ' + word.meaning.toLowerCase());
      html += '<button class="collection-card" data-card="' + index + '" data-focus-key="card-' + word.id + '" aria-label="' +
        escapeHTML(t('افتح ', 'Open ') + title + ' · ' + desc) + '">' + illustrationHTML(word, '', ASSET_PREFIX, false) +
        '<span class="card-label">' + title + (word.kind === 'name' ? t(' · اسم', ' · Name') : '') + '</span>' +
        (isKnown(word.id) ? '<span class="card-star" aria-label="' + t('حصلت على نجمة', 'Reading star earned') + '">&#9733;</span>' : '') + '</button>';
    }
    renderCategories(); byId('tv-grid').innerHTML = html;
    show('tv-empty', !filtered.length);
    var pageText = t('الصفحة ' + (page + 1) + ' من ' + pages + ' · عدد البطاقات ' + filtered.length,
      'Page ' + (page + 1) + ' of ' + pages + ' · ' + filtered.length + ' cards');
    text('tv-page-count', filtered.length ? pageText : t('لا توجد بطاقات', '0 cards'));
    byId('tv-page-previous').disabled = pages < 2;
    byId('tv-page-next').disabled = pages < 2;
    byId('tv-practice').setAttribute('aria-pressed', String(practiceOnly));
    text('tv-practice', practiceOnly ? t('أظهر كل البطاقات', 'Show all cards') : t('أحتاج إلى تدريب', 'Still practising'));
  }
  function stopBuild() { clearTimeout(buildTimer); buildTimer = null; text('tv-watch', t('شاهد تكوين الكلمة', 'Watch it grow')); }
  function renderTray() {
    var letters = current().letters, html = '';
    for (var i = 0; i < letters.length; i++) {
      var letter = letters[i];
      html += '<button class="letter-tile' + (i > 0 && letter.sourceIndex > letters[i - 1].sourceIndex + 1 ? ' word-break' : '') + '" data-letter-tile="' + i + '" data-focus-key="letter-' + i + '" aria-pressed="' + String(i === selectedLetter) + '" aria-label="' + escapeHTML(locale.letterName(letter)) + t('، الحرف ', ', letter ') + (i + 1) + t(' من ', ' of ') + letters.length + '"><span class="tile-letter" lang="ar">' + data.shapes[letter.isolated] + '</span><span class="tile-label">' + escapeHTML(locale.letterName(letter)) + '</span>' + (i === 0 ? '<span class="tile-start">' + t('ابدأ', 'START') + '</span>' : '') + '</button>';
    }
    byId('tv-letters').innerHTML = html;
  }
  function renderBuilder() {
    speechControls();
    var word = current(), total = word.letters.length;
    var step = builtCount ? word.steps[builtCount - 1] : null;
    var partial = builtCount > 0 && builtCount < total;
    var letter = step && step.letters[selectedLetter] ? step.letters[selectedLetter] : word.letters[selectedLetter];
    if (step) shape('tv-assembly', step.text);
    else byId('tv-assembly').innerHTML = '<span class="empty-assembly">' + t('لنضف الحرف الأوّل.', 'Let’s add the first letter.') + '</span>';
    byId('tv-assembly').setAttribute('aria-label', step ? step.text : t('لم نضف أيّ حرف بعد', 'No letters added yet'));
    text('tv-built-count', builtCount + t(' من ', ' OF ') + total);
    text('tv-add', builtCount === total ? t('ابدأ خطوة خطوة', 'Start step by step') : t('أضف حرفًا', 'Add a letter'));
    text('tv-letter-name', locale.letterName(letter));
    var sample = window.AyahSounds ? window.AyahSounds.label(word, selectedLetter) : letter.grapheme;
    text('tv-unit', sample);
    byId('tv-phon-sound').setAttribute('aria-label', t('صَوْتُ الْحَرْفِ', 'Hear the sound') + ' ' + sample + ' · 7');
    shape('tv-isolated', letter.isolated); shape('tv-contextual', letter.contextual);
    text('tv-context-label', partial ? t('حتى الآن', 'Joined so far') : t('في الكلمة', 'In the word')); text('tv-letter-note', locale.letterNote(letter));
    text('tv-joining-note', locale.joining(word)); text('tv-sound-note', locale.reading(word));
    var tiles = byId('tv-letters').querySelectorAll('[data-letter-tile]');
    for (var i = 0; i < tiles.length; i++) tiles[i].setAttribute('aria-pressed', String(i === selectedLetter));
  }
  function openBuilder() {
    if (!wordVisible) return;
    selectedLetter = 0; builtCount = current().letters.length;
    renderTray(); renderBuilder(); setView('builder', byId('tv-watch'));
    pronounce('sound', false);
  }
  function watchBuild() {
    if (buildTimer !== null) { stopBuild(); stopSpeech(); return; }
    stopSpeech(); builtCount = 0; selectedLetter = 0; renderBuilder(); text('tv-watch', t('توقّف مؤقتًا', 'Pause'));
    function step() {
      if (view !== 'builder' || document.hidden) { stopBuild(); return; }
      builtCount++; selectedLetter = builtCount - 1; renderBuilder();
      var started = Date.now();
      pronounce('sound', false, function () {
        if (builtCount < current().letters.length) {
          buildTimer = setTimeout(step, Math.max(315, 1200 - (Date.now() - started)));
        } else { stopBuild(); afterTile(); }
      });
    }
    buildTimer = setTimeout(step, 450);
  }
  function addLetter() {
    stopSpeech(); stopBuild(); builtCount = builtCount >= current().letters.length ? 1 : builtCount + 1;
    selectedLetter = builtCount - 1; renderBuilder();
    pronounce('sound', false, afterTile);
  }
  function renderSettings() {
    var names = 0;
    for (var i = 0; i < words.length; i++) if (words[i].kind === 'name') names++;
    text('tv-word-summary', t('تضمّ البطاقات ' + (words.length - names) + ' كلمة من مفردات القرآن و' + names + ' أسماء أشخاص. قد يختلف رسم الكلمة أو حركة آخرها في المصحف. تدرّب على التلاوة مع معلّم.',
      words.length + ' cards: ' + (words.length - names) + ' Qur’anic vocabulary cards and ' + names + ' personal names. These are vowelled teaching forms. Verse spellings and endings can differ. Practise Qur’an recitation with a teacher.'));
    text('tv-settings-back', settingsReturnView === 'builder' ? t('العودة إلى الحروف', 'Back to letters') : settingsReturnView === 'collection' ? t('العودة إلى كلماتي', 'Back to my words') : t('العودة إلى بطاقتي', 'Back to my card'));
    byId('tv-colors').setAttribute('aria-pressed', String(state.colors)); byId('tv-colors').querySelector('strong').textContent = state.colors ? t('مفعّل', 'On') : t('معطّل', 'Off');
    byId('tv-hints').setAttribute('aria-pressed', String(state.hints)); byId('tv-hints').querySelector('strong').textContent = state.hints ? t('مفعّل', 'On') : t('معطّل', 'Off');
    speechControls();
  }
  function click(id, fn) { byId(id).addEventListener('click', fn, false); }
  /* One mapping drives both the on-screen badges and colour/number keys. */
  var shortcuts = {
    learn: ['tv-previous', 'tv-next', 'tv-picture-toggle', 'tv-builder-open'],
    builder: ['tv-builder-back', 'tv-add', 'tv-watch', 'tv-restart'],
    collection: ['tv-collection-back', 'tv-choose-hint', 'tv-page-previous', 'tv-page-next'],
    settings: ['tv-settings-back', 'tv-colors', 'tv-hints', 'tv-guide-open']
  };
  function markShortcuts() {
    var names = ['Red', 'Green', 'Yellow', 'Blue'];
    var screen, i, button;
    for (screen in shortcuts) {
      if (!Object.prototype.hasOwnProperty.call(shortcuts, screen)) continue;
      for (i = 0; i < 4; i++) {
        button = byId(shortcuts[screen][i]);
        button.setAttribute('data-remote', String(i + 1));
        button.setAttribute('title', t('الزرّ ' + locale.colours[i] + ' أو ', names[i] + ' button or ') + (i + 1));
        button.setAttribute('aria-keyshortcuts', 'ColorF' + i + names[i] + ' ' + (i + 1));
      }
    }
  }
  function useShortcut(index) {
    if (view === 'remote') return;
    var id = shortcuts[view][index];
    var button = id === 'tv-choose-hint' ? remote.refresh() : byId(id);
    if (button && !button.disabled && !button.hidden && button.click) button.click();
  }
  function delegatedButton(event, attribute, root) {
    var target = event.target;
    while (target && target !== root) {
      if (target.getAttribute && target.getAttribute(attribute) !== null) return target;
      target = target.parentNode;
    }
    return null;
  }
  click('tv-picture-toggle', function () { var reveal = !wordVisible; if (!wordVisible) wordVisible = true; else pictureVisible = !pictureVisible; renderCard(); refresh(byId('tv-picture-toggle')); if (reveal) listen(false); });
  click('tv-hide-word', function () { stopSpeech(); wordVisible = false; pictureVisible = true; renderCard(); refresh(byId('tv-picture-toggle')); });
  click('tv-previous', function () { goTo((state.index + words.length - 1) % words.length, byId('tv-previous')); });
  click('tv-next', function () { goTo((state.index + 1) % words.length, byId('tv-next')); });
  click('tv-builder-open', openBuilder);
  click('tv-mastery', function () {
    var index = state.known.indexOf(current().id);
    if (index === -1) { state.known.push(current().id); toast(t('أحسنت! حصلت على نجمة.', 'A reading star. Well done!')); }
    else { state.known.splice(index, 1); toast(t('لنتدرّب على الكلمة مرّة أخرى.', 'Ready for a little more practice.')); }
    save(); renderCard(); refresh(byId('tv-mastery'));
  });
  click('tv-collection-open', function () { page = 0; setView('collection'); });
  click('tv-settings-open', function () { settingsReturnView = view; setView('settings'); });
  click('tv-settings-back', function () { if (settingsReturnView === 'collection') setView('collection'); else if (settingsReturnView === 'builder') { renderBuilder(); setView('builder'); } else returnToCard(); });
  click('tv-remote-open', function () {
    if (remoteCheck) remoteCheck.reset();
    setView('remote');
  });
  click('tv-remote-back', function () { setView('settings', byId('tv-remote-open')); });
  click('tv-remote-reset', function () { if (remoteCheck) remoteCheck.reset(); });
  click('tv-collection-back', returnToCard); click('tv-builder-back', returnToCard);
  click('tv-page-previous', function () { page = (page + pages - 1) % pages; renderCollection(); refresh(byId('tv-grid').querySelector('button')); });
  click('tv-page-next', function () { page = (page + 1) % pages; renderCollection(); refresh(byId('tv-grid').querySelector('button')); });
  click('tv-practice', function () { practiceOnly = !practiceOnly; page = 0; renderCollection(); refresh(byId('tv-practice')); });
  byId('tv-categories').addEventListener('click', function (event) {
    var button = delegatedButton(event, 'data-category', byId('tv-categories'));
    if (!button) return;
    category = button.getAttribute('data-category'); page = 0; renderCollection();
    refresh(byId('tv-categories').querySelector('[data-category="' + category + '"]'));
  }, false);
  byId('tv-grid').addEventListener('click', function (event) { var button = delegatedButton(event, 'data-card', byId('tv-grid')); if (button) goTo(Number(button.getAttribute('data-card'))); }, false);
  byId('tv-letters').addEventListener('click', function (event) {
    var button = delegatedButton(event, 'data-letter-tile', byId('tv-letters'));
    if (!button) return;
    stopBuild(); selectedLetter = Number(button.getAttribute('data-letter-tile'));
    if (selectedLetter >= builtCount) builtCount = current().letters.length;
    renderBuilder(); refresh(button); hearSelection('sound');
  }, false);
  ['sound','name','explain'].forEach(function (which) {
    click('tv-phon-' + which, function () { hearSelection(which); });
  });
  click('tv-watch', watchBuild); click('tv-add', addLetter);
  click('tv-restart', function () { stopSpeech(); stopBuild(); builtCount = 0; selectedLetter = 0; renderBuilder(); });
  click('tv-colors', function () { state.colors = !state.colors; colors(); save(); renderSettings(); });
  click('tv-hints', function () { state.hints = !state.hints; save(); renderSettings(); });
  click('tv-listen', toggleAutomatic);
  click('tv-say', replaySpeech); click('tv-say-built', replaySpeech);
  click('tv-say-auto', toggleAutomatic); click('tv-say-built-auto', toggleAutomatic);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopBuild(); stopSpeech(); } }, false);
  window.addEventListener('pagehide', function () { stopBuild(); stopSpeech(); }, false);
  locale.bind(function () {
    // Keep the current position, answer visibility and progress when switching languages.
    clearTimeout(toastTimer); show('tv-toast', false);
    markShortcuts(); renderCard();
    if (view === 'collection') renderCollection();
    if (view === 'builder' || (view === 'settings' && settingsReturnView === 'builder')) {
      renderTray(); renderBuilder();
      if (buildTimer !== null) text('tv-watch', t('توقّف مؤقتًا', 'Pause'));
    }
    if (view === 'settings') renderSettings();
    if (view === 'remote' && remoteCheck) remoteCheck.reset();
    refresh(byId('tv-language'));
  });
  byId('tv-loading').hidden = true;
  if (window.LittleAyahRemoteCheck) remoteCheck = window.LittleAyahRemoteCheck.create({
    document: document, locale: locale,
    isActive: function () { return view === 'remote'; },
    keyForEvent: window.LittleAyahRemote.keyForEvent
  });
  markShortcuts();
  renderCard(); show('tv-learn', true);
  remote = window.LittleAyahRemote.create({
    getRoot: function () { return byId('little-ayah-tv'); },
    getDefault: defaultFocus,
    onColour: useShortcut,
    onBack: function () {
      if (view === 'remote') { setView('settings', byId('tv-remote-open')); return true; }
      if (view === 'settings') { byId('tv-settings-back').click(); return true; }
      if (view !== 'learn') { returnToCard(); return true; }
      if (pictureVisible || !wordVisible) { returnToCard(); return true; }
      return false;
    }
  });
  refresh(byId('tv-picture-toggle'));
  listen(false);
}());
