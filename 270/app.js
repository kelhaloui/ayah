/* Classic ES5 entry point for television browsers. Arabic is shaped at build time. */
(function () {
  'use strict';
  var data = window.LITTLE_AYAH_TV_DATA;
  function byId(id) { return document.getElementById(id); }
  if (!data || !window.LittleAyahRemote) {
    byId('tv-loading').textContent = 'The cards could not load. Please reload this page while the TV is connected to the Internet.';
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
  var speechTimer = null;
  var speechUtterance = null;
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
  if (sprite && !valid) return '<span class="illustration-art illustration-unavailable" role="img" aria-label="Picture unavailable">Picture unavailable</span>';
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
  function stopSpeech() {
    clearTimeout(speechTimer);
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    speechUtterance = null;
  }
  function renderCard() {
    var word = current();
    colors();
    text('tv-count', 'CARD ' + (state.index + 1) + ' OF ' + words.length);
    show('tv-kind', word.kind === 'name' && wordVisible);
    show('tv-word', wordVisible); show('tv-word-cover', !wordVisible);
    shape('tv-word', wordVisible ? word.arabic : '');
    show('tv-picture', pictureVisible); show('tv-picture-cover', !pictureVisible);
    byId('tv-picture').innerHTML = illustrationHTML(word, word.imageAlt || 'Illustration of ' + word.meaning.toLowerCase(), ASSET_PREFIX, false);
    byId('tv-picture-panel').style.backgroundColor = pictureVisible ? word.theme : '#e6efe5';
    show('tv-meaning', pictureVisible && wordVisible); text('tv-meaning', pictureVisible && wordVisible ? word.meaning : '');
    show('tv-hint', wordVisible && pictureVisible && state.hints); text('tv-hint', wordVisible && pictureVisible && state.hints ? word.hint : '');
    text('tv-picture-toggle', wordVisible ? (pictureVisible ? 'Hide picture' : 'Show picture') : 'Show word');
    byId('tv-picture-toggle').setAttribute('aria-pressed', String(wordVisible && pictureVisible));
    show('tv-hide-word', wordVisible); show('tv-builder-open', wordVisible); show('tv-mastery', wordVisible);
    byId('tv-mastery').setAttribute('aria-pressed', String(isKnown(word.id)));
    text('tv-mastery', isKnown(word.id) ? 'Reading star earned!' : 'I can read this word!');
    byId('tv-previous').disabled = words.length < 2;
    text('tv-next', state.index === words.length - 1 ? 'Start again' : 'Next word');
    text('tv-progress', state.known.length + ' / ' + words.length + ' reading stars');
    text('tv-announcement', 'Card ' + (state.index + 1) + ' of ' + words.length + '. ' + (wordVisible ? word.arabic : 'Choose Show word when you are ready.'));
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
  }
  function renderCategories() {
    var html = '';
    for (var i = 0; i < categories.length; i++) html += '<button class="category-button" data-category="' + escapeHTML(categories[i][0]) + '" data-focus-key="category-' + escapeHTML(categories[i][0]) + '" aria-pressed="' + String(category === categories[i][0]) + '">' + escapeHTML(categories[i][1]) + '</button>';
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
      html += '<button class="collection-card" data-card="' + index + '" data-focus-key="card-' + word.id + '" aria-label="Open card ' + (index + 1) + ', ' + escapeHTML(word.kind === 'name' ? 'name card' : 'picture of ' + word.meaning.toLowerCase()) + '">' + illustrationHTML(word, '', ASSET_PREFIX, false) + '<span class="card-label">Card ' + (index + 1) + (word.kind === 'name' ? ' · Name' : '') + '</span>' + (isKnown(word.id) ? '<span class="card-star" aria-label="Reading star earned">&#9733;</span>' : '') + '</button>';
    }
    renderCategories(); byId('tv-grid').innerHTML = html;
    show('tv-empty', !filtered.length);
    text('tv-page-count', filtered.length ? 'Page ' + (page + 1) + ' of ' + pages + ' · ' + filtered.length + ' cards' : '0 cards');
    byId('tv-page-previous').disabled = pages < 2;
    byId('tv-page-next').disabled = pages < 2;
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
    builtCount = 0; selectedLetter = 0; renderBuilder(); text('tv-watch', 'Pause');
    function step() {
      if (view !== 'builder') { stopBuild(); return; }
      builtCount++; selectedLetter = builtCount - 1; renderBuilder();
      if (builtCount < current().letters.length) buildTimer = setTimeout(step, 1200);
      else stopBuild();
    }
    buildTimer = setTimeout(step, 550);
  }
  function addLetter() {
    stopBuild(); builtCount = builtCount >= current().letters.length ? 1 : builtCount + 1;
    selectedLetter = builtCount - 1; renderBuilder();
  }
  function arabicVoice() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
    var voices = window.speechSynthesis.getVoices();
    for (var i = 0; i < voices.length; i++) if (/^ar(?:[-_]|$)/i.test(voices[i].lang)) return voices[i];
    return null;
  }
  function renderSettings() {
    var names = 0;
    for (var i = 0; i < words.length; i++) if (words[i].kind === 'name') names++;
    text('tv-word-summary', words.length + ' cards: ' + (words.length - names) + ' Qur’anic vocabulary cards and ' + names + ' personal names. These are vowelled teaching forms; verse spellings and endings can differ. Practise Qur’an recitation with a teacher.');
    text('tv-settings-back', settingsReturnView === 'builder' ? 'Back to letters' : settingsReturnView === 'collection' ? 'Back to my words' : 'Back to my card');
    byId('tv-colors').setAttribute('aria-pressed', String(state.colors)); byId('tv-colors').querySelector('strong').textContent = state.colors ? 'On' : 'Off';
    byId('tv-hints').setAttribute('aria-pressed', String(state.hints)); byId('tv-hints').querySelector('strong').textContent = state.hints ? 'On' : 'Off';
    text('tv-voice-note', arabicVoice() ? 'An Arabic device voice is available. It is a synthetic aid, not a Qur’an reciter. Please check its pronunciation.' : 'No Arabic device voice is available here. You can use every card and the letter builder, and read together.');
  }
  function listen() {
    var voice = arabicVoice();
    if (!voice) { toast('No Arabic voice is available on this TV. Read together, or use Help me read.'); return; }
    stopSpeech();
    speechUtterance = new window.SpeechSynthesisUtterance(current().arabic);
    speechUtterance.voice = voice; speechUtterance.lang = voice.lang; speechUtterance.rate = 0.7;
    window.speechSynthesis.speak(speechUtterance);
    speechTimer = setTimeout(stopSpeech, 20000);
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
        button.setAttribute('title', names[i] + ' button or ' + (i + 1));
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
  click('tv-picture-toggle', function () { if (!wordVisible) wordVisible = true; else pictureVisible = !pictureVisible; renderCard(); refresh(byId('tv-picture-toggle')); });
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
    renderBuilder(); refresh(button);
  }, false);
  click('tv-watch', watchBuild); click('tv-add', addLetter);
  click('tv-restart', function () { stopBuild(); builtCount = 0; selectedLetter = 0; renderBuilder(); });
  click('tv-colors', function () { state.colors = !state.colors; colors(); save(); renderSettings(); });
  click('tv-hints', function () { state.hints = !state.hints; save(); renderSettings(); });
  click('tv-listen', listen);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopBuild(); stopSpeech(); } }, false);
  window.addEventListener('pagehide', function () { stopBuild(); stopSpeech(); }, false);
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', function () { if (view === 'settings') renderSettings(); });
  byId('tv-loading').hidden = true;
  if (window.LittleAyahRemoteCheck) remoteCheck = window.LittleAyahRemoteCheck.create({
    document: document,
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
}());
