/* Classic ES5 entry point for television browsers. Arabic is shaped at build time. */
(function () {
  'use strict';
  function t(ar, en) { return en; }
  var data = window.LITTLE_AYAH_TV_DATA;
  function byId(id) { return document.getElementById(id); }
  if (!data || !window.LittleAyahRemote) {
    byId('tv-loading').textContent = 'The cards could not load. Please reopen the complete Little Ayah file.';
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
  var storageAvailable = true;
  var settingsReturnView = 'learn';
  var categories = [['all', 'All cards'], ['names', 'Names'], ['nature', 'Nature'], ['animals', 'Animals'], ['food', 'Food'], ['objects', 'Things'], ['body', 'Body']];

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
    catch (error) { if (storageAvailable) toast('This TV cannot save progress. Your stars will last for this visit.'); storageAvailable = false; }
  }
  function show(id, visible) { byId(id).hidden = !visible; }
  function text(id, value) { byId(id).textContent = value; }
  function escapeHTML(value) { return String(value).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function current() { return words[state.index]; }
  function shape(target, value) {
    byId(target).innerHTML = value ? data.shapes[value] || '' : '';
    byId(target).setAttribute('aria-label', value || 'No letters added yet');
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
  var activeAudio = null, autoKey = 'little-ayah-autospeech-v1', automatic = true;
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
    text('tv-voice-note', t('اضغط 5 لسماع الكلمة، و6 لتغيير النطق التلقائي. صوت حامد الآلي من Edge TTS للتدرّب على المفردات. راجع النطق مع معلّم.', 'Press 5 to listen and 6 to toggle automatic speech. Hamed’s Edge TTS recordings are for vocabulary practice. Check pronunciation with a teacher.'));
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
    show('tv-say-built-group', builtCount === current().letters.length);
  }
  function stopSpeech() {
    if (!activeAudio) return;
    var previous = activeAudio;
    activeAudio = null;
    previous.onerror = previous.onended = null;
    previous.pause();
    previous.removeAttribute('src');
    previous.load();
    byId('tv-say').classList.remove('reading');
    byId('tv-say-built').classList.remove('reading');
  }
  function listen(manual) {
    if (!canRead() || (!manual && !automatic)) return;
    stopSpeech();
    var clip = activeAudio = new Audio();
    var button = byId(view === 'learn' ? 'tv-say' : 'tv-say-built');
    clip.onended = function () { if (clip === activeAudio) stopSpeech(); };
    function fail() {
      if (clip !== activeAudio) return;
      stopSpeech();
      if (manual) toast(t('تعذّر تشغيل الصوت. تأكّد من الاتصال ثم اضغط 5.', 'Recording unavailable. Check the connection and press 5 to retry.'));
    }
    clip.onerror = fail;
    clip.src = './words-180/' + ('00' + state.index).slice(-3) + '.mp3';
    button.classList.add('reading');
    try {
      var play = clip.play();
      if (play && play.catch) play.catch(fail);
    } catch (error) { fail(); }
  }
  function toggleAutomatic() {
    automatic = !automatic;
    try { localStorage.setItem(autoKey, automatic ? 'on' : 'off'); } catch (ignore) {}
    stopSpeech(); speechControls();
    toast(automatic ? t('النطق التلقائي مفعّل', 'Automatic speech on') : t('النطق التلقائي متوقّف', 'Automatic speech off'));
    if (automatic && view === 'learn') listen(false);
  }
  function replaySpeech() { listen(true); }
  document.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    if (view !== 'learn' && view !== 'builder' && view !== 'settings') return;
    var code = event.which || event.keyCode, key = event.key || '';
    var k = key === '5' || code === 53 || code === 101 ? 5 : key === '6' || code === 54 || code === 102 ? 6 : 0;
    if (!k || (k === 5 && !canRead())) return;
    event.preventDefault(); event.stopPropagation();
    if (!event.repeat) { if (k === 5) replaySpeech(); else toggleAutomatic(); }
  }, true);
  function renderCard() {
    var word = current();
    colors();
    text('tv-count', 'CARD ' + (state.index + 1) + ' OF ' + words.length);
    show('tv-kind', word.kind === 'name' && wordVisible);
    show('tv-word', wordVisible); show('tv-word-cover', !wordVisible);
    shape('tv-word', wordVisible ? word.arabic : '');
    show('tv-picture', pictureVisible); show('tv-picture-cover', !pictureVisible);
    byId('tv-picture').src = word.image;
    byId('tv-picture').alt = !wordVisible ? 'Picture clue' : word.imageAlt || 'Illustration of ' + word.meaning.toLowerCase();
    byId('tv-picture-panel').style.backgroundColor = pictureVisible ? word.theme : '#e6efe5';
    show('tv-meaning', pictureVisible && wordVisible); text('tv-meaning', pictureVisible && wordVisible ? word.meaning : '');
    show('tv-hint', wordVisible && pictureVisible && state.hints); text('tv-hint', wordVisible && pictureVisible && state.hints ? word.hint : '');
    text('tv-picture-toggle', wordVisible ? (pictureVisible ? 'Hide picture' : 'Show picture') : 'Show word');
    byId('tv-picture-toggle').setAttribute('aria-pressed', String(wordVisible && pictureVisible));
    speechControls();
    show('tv-hide-word', wordVisible); show('tv-builder-open', wordVisible); show('tv-mastery', wordVisible);
    byId('tv-mastery').setAttribute('aria-pressed', String(isKnown(word.id)));
    text('tv-mastery', isKnown(word.id) ? 'Reading star earned!' : 'I can read this word!');
    text('tv-previous', state.index === 0 ? 'Last word' : 'Previous');
    text('tv-next', state.index === words.length - 1 ? 'Start again' : 'Next word');
    text('tv-progress', state.known.length + ' / ' + words.length + ' reading stars');
    text('tv-announcement', 'Card ' + (state.index + 1) + ' of ' + words.length + '. ' + (wordVisible ? word.arabic : 'Choose Show word when you are ready.'));
  }
  function setView(next, focus) {
    if (next !== 'builder') stopBuild();
    stopSpeech();
    view = next;
    show('little-ayah-tv',view !== 'guide');
    show('tv-guide',view === 'guide');
    var views = ['learn', 'collection', 'builder', 'settings'];
    for (var i = 0; i < views.length; i++) show('tv-' + views[i], views[i] === view);
    show('tv-collection-open', view === 'learn');
    show('tv-settings-open', view !== 'settings');
    if (view === 'collection') renderCollection();
    if (view === 'settings') renderSettings();
    refresh(focus || defaultFocus());
  }
  function defaultFocus() {
    if (view === 'guide') return byId('guide-down');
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
    for (var i = 0; i < categories.length; i++) html += '<button class="category-button" data-category="' + categories[i][0] + '" data-focus-key="category-' + categories[i][0] + '" aria-pressed="' + String(category === categories[i][0]) + '">' + categories[i][1] + '</button>';
    byId('tv-categories').innerHTML = html;
  }
  function renderCollection() {
    var filtered = [];
    for (var i = 0; i < words.length; i++) if ((category === 'all' || words[i].category === category) && (!practiceOnly || !isKnown(words[i].id))) filtered.push(i);
    pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page, pages - 1);
    var html = '';
    for (var j = page * pageSize; j < Math.min((page + 1) * pageSize, filtered.length); j++) {
      var index = filtered[j], word = words[index];
      html += '<button class="collection-card" data-card="' + index + '" data-focus-key="card-' + word.id + '" aria-label="Open card ' + (index + 1) + ', ' + escapeHTML(word.kind === 'name' ? 'name card' : 'picture of ' + word.meaning.toLowerCase()) + '"><img src="' + escapeHTML(word.image) + '" alt="" width="160" height="130"><span class="card-label">Card ' + (index + 1) + (word.kind === 'name' ? ' · Name' : '') + '</span>' + (isKnown(word.id) ? '<span class="card-star" aria-label="Reading star earned">&#9733;</span>' : '') + '</button>';
    }
    renderCategories(); byId('tv-grid').innerHTML = html;
    show('tv-empty', !filtered.length);
    text('tv-page-count', filtered.length ? 'Page ' + (page + 1) + ' of ' + pages + ' · ' + filtered.length + ' cards' : '0 cards');
    byId('tv-page-previous').disabled = pages < 2;
    text('tv-page-previous', pages > 1 && page === 0 ? 'Last page' : 'Previous page');
    byId('tv-page-next').disabled = pages < 2;
    text('tv-page-next', pages > 1 && page === pages - 1 ? 'First page' : 'Next page');
    byId('tv-practice').setAttribute('aria-pressed', String(practiceOnly));
    text('tv-practice', practiceOnly ? 'Show all cards' : 'Still practising');
  }
  function stopBuild() { clearTimeout(buildTimer); buildTimer = null; text('tv-watch', 'Watch it grow'); }
  function renderTray() {
    var letters = current().letters, html = '';
    for (var i = 0; i < letters.length; i++) {
      var letter = letters[i];
      html += '<button class="letter-tile' + (i > 0 && letter.sourceIndex > letters[i - 1].sourceIndex + 1 ? ' word-break' : '') + '" data-letter-tile="' + i + '" data-focus-key="letter-' + i + '" aria-pressed="' + String(i === selectedLetter) + '" aria-label="' + escapeHTML(letter.name) + ', letter ' + (i + 1) + ' of ' + letters.length + '"><span class="tile-letter" lang="ar">' + data.shapes[letter.isolated] + '</span><span class="tile-label">' + escapeHTML(letter.name) + '</span>' + (i === 0 ? '<span class="tile-start">START</span>' : '') + '</button>';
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
    else byId('tv-assembly').innerHTML = '<span class="empty-assembly">Let’s add the first letter.</span>';
    byId('tv-assembly').setAttribute('aria-label', step ? step.text : 'No letters added yet');
    text('tv-built-count', builtCount + ' OF ' + total);
    text('tv-add', builtCount === total ? 'Start step by step' : 'Add a letter');
    text('tv-letter-name', letter.name);
    shape('tv-isolated', letter.isolated); shape('tv-contextual', letter.contextual);
    text('tv-context-label', partial ? 'Joined so far' : 'In the word'); text('tv-letter-note', letter.note);
    text('tv-joining-note', word.joining); text('tv-sound-note', word.reading);
    var tiles = byId('tv-letters').querySelectorAll('[data-letter-tile]');
    for (var i = 0; i < tiles.length; i++) tiles[i].setAttribute('aria-pressed', String(i === selectedLetter));
  }
  function openBuilder() {
    if (!wordVisible) return;
    selectedLetter = 0; builtCount = current().letters.length;
    renderTray(); renderBuilder(); setView('builder', byId('tv-watch'));
  }
  function watchBuild() {
    if (buildTimer !== null) { stopBuild(); return; }
    stopSpeech(); builtCount = 0; selectedLetter = 0; renderBuilder(); text('tv-watch', 'Pause');
    function step() {
      if (view !== 'builder') { stopBuild(); return; }
      builtCount++; selectedLetter = builtCount - 1; renderBuilder();
      if (builtCount < current().letters.length) buildTimer = setTimeout(step, 1200);
      else { stopBuild(); listen(false); }
    }
    buildTimer = setTimeout(step, 550);
  }
  function addLetter() {
    stopSpeech(); stopBuild(); builtCount = builtCount >= current().letters.length ? 1 : builtCount + 1;
    selectedLetter = builtCount - 1; renderBuilder();
    if (builtCount === current().letters.length) listen(false);
  }
  function renderSettings() {
    text('tv-settings-back', settingsReturnView === 'builder' ? 'Back to letters' : settingsReturnView === 'collection' ? 'Back to my words' : 'Back to my card');
    byId('tv-colors').setAttribute('aria-pressed', String(state.colors)); byId('tv-colors').querySelector('strong').textContent = state.colors ? 'On' : 'Off';
    byId('tv-hints').setAttribute('aria-pressed', String(state.hints)); byId('tv-hints').querySelector('strong').textContent = state.hints ? 'On' : 'Off';
    speechControls();
  }
  function click(id, fn) { byId(id).addEventListener('click', fn, false); }
  // Use one mapping for the numbered badges and the remote buttons.
  var shortcuts = {
    learn: ['tv-previous', 'tv-next', 'tv-picture-toggle', 'tv-builder-open'],
    builder: ['tv-builder-back', 'tv-add', 'tv-watch', 'tv-restart'],
    collection: ['tv-collection-back', 'tv-choose-hint', 'tv-page-previous', 'tv-page-next'],
    settings: ['tv-settings-back', 'tv-colors', 'tv-hints', 'tv-guide-open'],
    guide: ['guide-settings', 'guide-choose-hint', 'guide-up', 'guide-down']
  };
  function markShortcuts() {
    var names = ['Red', 'Green', 'Yellow', 'Blue'];
    var screen, i, button;
    for (screen in shortcuts) {
      if (!Object.prototype.hasOwnProperty.call(shortcuts, screen)) continue;
      for (i = 0; i < 4; i++) {
        button = byId(shortcuts[screen][i]);
        button.setAttribute('data-remote', String(i + 1));
        button.setAttribute('title', names[i] + ' button or ' + (i + 1));
        button.setAttribute('aria-keyshortcuts', 'ColorF' + i + names[i] + ' ' + (i + 1));
      }
    }
  }
  function useShortcut(index) {
    var id = shortcuts[view][index];
    var button = byId(id);
    if (id === 'tv-choose-hint' || id === 'guide-choose-hint') button = remote.refresh();
    if (button && !button.disabled && !button.hidden && button.click) button.click();
  }
  function scrollGuide(direction) {
    var top = byId('guide-settings').getBoundingClientRect().height + 36;
    window.scrollBy(0, direction * Math.max(80, window.innerHeight - top - 55));
    var cards = byId('tv-guide').querySelectorAll('[data-guide-index]');
    for (var i = 0; i < cards.length; i++) {
      var box = cards[i].getBoundingClientRect();
      if (box.top >= top && box.bottom < window.innerHeight - 8) {
        refresh(cards[i]); return;
      }
    }
    refresh(byId(direction > 0 ? 'guide-down' : 'guide-up'));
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
    if (index === -1) { state.known.push(current().id); toast('A reading star. Well done!'); }
    else { state.known.splice(index, 1); toast('Ready for a little more practice.'); }
    save(); renderCard(); refresh(byId('tv-mastery'));
  });
  click('tv-collection-open', function () { page = 0; setView('collection'); });
  click('tv-settings-open', function () { settingsReturnView = view; setView('settings'); });
  click('tv-settings-back', function () { if (settingsReturnView === 'collection') setView('collection'); else if (settingsReturnView === 'builder') { renderBuilder(); setView('builder'); } else returnToCard(); });
  click('tv-guide-open', function () { setView('guide', byId('guide-down')); window.scrollTo(0,0); });
  click('guide-settings', function () { setView('settings', byId('tv-guide-open')); });
  click('guide-up', function () { scrollGuide(-1); });
  click('guide-down', function () { scrollGuide(1); });
  click('guide-back-end', returnToCard);
  byId('tv-guide').addEventListener('click',function (event) {
    var button=delegatedButton(event, 'data-guide-index', byId('tv-guide'));
    if (button) goTo(Number(button.getAttribute('data-guide-index')));
  },false);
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
    renderBuilder(); refresh(button);
  }, false);
  click('tv-watch', watchBuild); click('tv-add', addLetter);
  click('tv-restart', function () { stopSpeech(); stopBuild(); builtCount = 0; selectedLetter = 0; renderBuilder(); });
  click('tv-colors', function () { state.colors = !state.colors; colors(); save(); renderSettings(); });
  click('tv-hints', function () { state.hints = !state.hints; save(); renderSettings(); });
  click('tv-listen', toggleAutomatic);
  click('tv-say', replaySpeech); click('tv-say-built', replaySpeech);
  click('tv-say-auto', toggleAutomatic); click('tv-say-built-auto', toggleAutomatic);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopBuild(); stopSpeech(); } }, false);
  window.addEventListener('pagehide', function () { stopBuild(); stopSpeech(); }, false);
  byId('tv-loading').hidden = true;
  markShortcuts();
  renderCard(); show('tv-learn', true);
  remote = window.LittleAyahRemote.create({
    getRoot: function () { return byId(view === 'guide' ? 'tv-guide' : 'little-ayah-tv'); },
    getDefault: defaultFocus,
    onColour: useShortcut,
    onBack: function () {
      if (view === 'guide') { setView('settings',byId('tv-guide-open')); return true; }
      if (view === 'settings') { byId('tv-settings-back').click(); return true; }
      if (view !== 'learn') { returnToCard(); return true; }
      if (pictureVisible || !wordVisible) { returnToCard(); return true; }
      return false;
    }
  });
  refresh(byId('tv-picture-toggle'));
  listen(false);
}());
