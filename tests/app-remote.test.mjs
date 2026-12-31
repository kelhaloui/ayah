// Node-only behavioural tests. The document stand-in does not emulate TV layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../270/' + name, import.meta.url), 'utf8');
const markup = read('index.html');
const scripts = ['data.js', '../phonics-190.js', 'remote.js', 'languages.js', 'app.js'].map(read);

function boot(language = 'en') {
  const nodes = new Map();
  let doc;
  function element(id, tag = 'div', attrs = {}) {
    const listeners = {}, children = [];
    let html = '';
    const node = {
      id, tag, attrs, children, nodeType: 1, parentElement: null, parentNode: null,
      className: attrs.class || '', hidden: 'hidden' in attrs, disabled: 'disabled' in attrs,
      style: { display: 'block', visibility: 'visible' }, textContent: '',
      getAttribute(name) { return name === 'hidden' ? (this.hidden ? '' : null) : this.attrs[name] ?? null; },
      setAttribute(name, value) { this.attrs[name] = String(value); },
      addEventListener(name, fn) { (listeners[name] ||= []).push(fn); },
      removeEventListener(name, fn) { listeners[name] = (listeners[name] || []).filter(item => item !== fn); },
      emit(name, event) { for (const fn of listeners[name] || []) fn(event); },
      click(target = this) {
        if (this.disabled) return;
        const event = { target };
        for (let current = this; current; current = current.parentNode) current.emit('click', event);
      },
      focus() { doc.activeElement = this; doc.emit('focus', { target: this }); },
      getBoundingClientRect() { return { left: 0, top: 0, right: 100, bottom: 60, width: 100, height: 60 }; },
      contains(other) { for (let item = other; item; item = item.parentNode) if (item === this) return true; return false; },
      querySelectorAll(selector) {
        const all = [...nodes.values(), ...[...nodes.values()].flatMap(item => item.children)];
        return all.filter(item => item !== this && this.contains(item) && matches(item, selector));
      },
      querySelector(selector) {
        if (selector === 'span') return this.span ||= element(id + '-span','span');
        if (selector === 'strong') return this.strong ||= element(id + '-strong', 'strong');
        return this.querySelectorAll(selector)[0] || null;
      },
      set innerHTML(value) {
        html = value;
        children.length = 0;
        for (const match of value.matchAll(/<button\b([^>]*)>/g)) {
          const child = element('', 'button', attributes(match[1]));
          child.parentElement = child.parentNode = this;
          children.push(child);
        }
      },
      get innerHTML() { return html; }
    };
    node.classList = {
      add(name) { if (!node.className.split(/\s+/).includes(name)) node.className += ' ' + name; },
      remove(name) { node.className = node.className.split(/\s+/).filter(item => item !== name).join(' '); }
    };
    return node;
  }
  function attributes(source) {
    return Object.fromEntries([...source.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(match => [match[1], match[2] ?? '']));
  }
  function matches(node, selector) {
    if (selector === '.tv-focused') return node.className.split(/\s+/).includes('tv-focused');
    if (selector.includes('button:not')) return (node.tag === 'button' || node.tag === 'a') && !node.disabled;
    if (selector === 'button') return node.tag === 'button';
    const attr = selector.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
    return !!attr && node.getAttribute(attr[1]) !== null && (attr[2] === undefined || node.getAttribute(attr[1]) === attr[2]);
  }
  const sectionRanges = [...markup.matchAll(/<section\b[^>]*id="([^"]+)"[\s\S]*?<\/section>/g)];
  const positions = new Map();
  for (const match of markup.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)) {
    nodes.set(match[3], element(match[3], match[1], attributes(match[2])));
    positions.set(match[3], match.index);
  }
  doc = element('document'); doc.nodeType = 9; doc.activeElement = null;
  doc.body = element('body'); doc.body.parentNode = doc; doc.documentElement = doc.body;
  doc.getElementById = id => nodes.get(id) || null;
  const root = nodes.get('little-ayah-tv');
  root.parentElement = root.parentNode = doc.body;
  for (const [id, node] of nodes) {
    if (node === root) continue;
    const section = sectionRanges.find(match => match[1] !== id && positions.get(id) > match.index && positions.get(id) < match.index + match[0].length);
    node.parentElement = node.parentNode = section ? nodes.get(section[1]) : root;
  }
  const saved = language ? { 'little-ayah-interface-v1': language } : {};
  const win = element('window');
  Object.assign(win, { document: doc, location: { href: '' }, getComputedStyle: node => node.style, scrollTo() {}, scrollBy() {} });
  doc.defaultView = win;
  const context = vm.createContext({
    document: doc, window: win,
    localStorage: { getItem: key => saved[key] || null, setItem: (key, value) => { saved[key] = value; } },
    setTimeout() { return 1; }, clearTimeout() {}
  });
  for (const script of scripts) vm.runInContext(script, context);
  const get = id => { assert(nodes.has(id), id); return nodes.get(id); };
  function press(keyCode) {
    const event = { keyCode, prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {} };
    doc.emit('keydown', event); doc.emit('keyup', event);
    return event.prevented;
  }
  return { get, press, saved, doc, win };
}

for (const keys of [[403, 404, 405, 406], [49, 50, 51, 52]]) {
  test('card and builder controls work with ' + keys.join(', '), () => {
    const { get, press } = boot();
    const [red, green, yellow, blue] = keys;
    assert.equal(get('tv-count').textContent, 'CARD 1 OF 270');
    assert.equal(get('tv-word').hidden, false);
    assert.equal(get('tv-picture').hidden, true);
    press(red); assert.equal(get('tv-count').textContent, 'CARD 270 OF 270');
    press(green); assert.equal(get('tv-count').textContent, 'CARD 1 OF 270');
    press(green); assert.equal(get('tv-count').textContent, 'CARD 2 OF 270');
    press(red); assert.equal(get('tv-count').textContent, 'CARD 1 OF 270');
    press(yellow); assert.equal(get('tv-picture').hidden, false);
    press(yellow); assert.equal(get('tv-picture').hidden, true);
    get('tv-hide-word').click();
    assert.equal(get('tv-builder-open').hidden, true);
    press(blue); assert.equal(get('tv-builder').hidden, true);
    press(yellow); assert.equal(get('tv-word').hidden, false);
    press(blue); assert.equal(get('tv-builder').hidden, false);
    press(blue); assert.match(get('tv-built-count').textContent, /^0 OF /);
    press(green); assert.match(get('tv-built-count').textContent, /^1 OF /);
    press(yellow); assert.equal(get('tv-watch').textContent, 'Pause');
    press(yellow); assert.equal(get('tv-watch').textContent, 'Watch it grow');
    press(red); assert.equal(get('tv-learn').hidden, false);
    assert.equal(get('tv-word').hidden, false);
    assert.equal(get('tv-picture').hidden, true);
  });
}

test('collection wraps pages, chooses the focused card, and disables one-page navigation', () => {
  const { get, press, doc } = boot();
  get('tv-collection-open').click();
  press(405); assert.match(get('tv-page-count').textContent, /^Page 34 of 34/);
  assert.match(get('tv-grid').innerHTML, /data-card="269"/);
  press(406); assert.match(get('tv-page-count').textContent, /^Page 1 of 34/);
  const card = get('tv-grid').children[3];
  card.focus(); assert.equal(doc.activeElement, card);
  press(404); assert.equal(get('tv-count').textContent, 'CARD 4 OF 270');
  assert.equal(get('tv-learn').hidden, false);
  get('tv-collection-open').click();
  get('tv-categories').querySelector('[data-category="names"]').click();
  assert.match(get('tv-page-count').textContent, /^Page 1 of 1/);
  assert.equal(get('tv-page-previous').disabled, true);
  assert.equal(get('tv-page-next').disabled, true);
  press(405); press(406);
  assert.match(get('tv-page-count').textContent, /^Page 1 of 1/);
  press(403); assert.equal(get('tv-learn').hidden, false);
});

test('settings colours and hints persist, and Back restores the originating screen', () => {
  const { get, press, saved } = boot();
  press(406);
  get('tv-settings-open').click();
  press(404); assert.equal(get('tv-colors').getAttribute('aria-pressed'), 'false');
  press(405); assert.equal(get('tv-hints').getAttribute('aria-pressed'), 'true');
  const settings = JSON.parse(saved['little-ayah-v1']);
  assert.equal(settings.colors, false); assert.equal(settings.hints, true);
  press(403); assert.equal(get('tv-builder').hidden, false);
  press(403); get('tv-collection-open').click(); get('tv-settings-open').click();
  press(461); assert.equal(get('tv-collection').hidden, false);
  press(403); assert.equal(get('tv-learn').hidden, false);
});

test('new visits use Arabic and switching the interface keeps progress and both meanings', () => {
  const { get, press, saved, doc } = boot(null);
  assert.equal(doc.documentElement.lang, 'ar');
  assert.equal(doc.documentElement.dir, 'rtl');
  assert.equal(get('tv-count').textContent, 'البطاقة 1 من 270');
  assert.equal(get('tv-language').textContent, 'English');
  press(404); press(405);
  get('tv-mastery').click();
  assert.equal(get('tv-english').textContent, 'Moon');
  assert.equal(get('tv-french').textContent, 'Lune');
  const previous = saved['little-ayah-v1'];
  get('tv-language').click();
  assert.equal(saved['little-ayah-interface-v1'], 'en');
  assert.equal(doc.documentElement.dir, 'ltr');
  assert.equal(get('tv-count').textContent, 'CARD 2 OF 270');
  assert.equal(get('tv-meaning').hidden, false);
  assert.equal(get('tv-french').textContent, 'Lune');
  assert.equal(saved['little-ayah-v1'], previous);
  get('tv-hide-word').click();
  assert.equal(get('tv-meaning').hidden, true);
  assert.equal(get('tv-french').textContent, '');
  press(405); press(406);
  get('tv-language').click();
  assert.equal(doc.documentElement.lang, 'ar');
  assert.equal(get('tv-letter-name').textContent, 'قاف');
  assert.match(get('tv-joining-note').textContent, /تتّصل/);
  assert.equal(get('tv-mastery').getAttribute('aria-pressed'), 'true');
});

test('every illustrated word and name has a French gloss and Arabic teaching notes', () => {
  const { win } = boot(null);
  const locale = win.LittleAyahLanguages;
  const { words } = win.LITTLE_AYAH_TV_DATA;
  assert.equal(words.length, 270);
  assert.equal(Object.keys(locale.french).length, words.length);
  const arabic = /[\u0621-\u064a]/;
  for (const word of words) {
    assert.ok(locale.french[word.meaning]?.trim(), word.meaning);
    assert.match(locale.categories[word.category], arabic);
    assert.match(locale.reading(word), arabic);
    assert.match(locale.joining(word), arabic);
    for (const letter of word.letters) {
      assert.match(locale.letterName(letter), arabic);
      assert.match(locale.letterNote(letter), arabic);
    }
  }
  assert.equal(locale.french['He wrote'], 'Il a écrit');
  assert.equal(locale.french['Light in weight'], 'Léger');
  assert.equal(locale.french['Between'], 'Entre');
});
