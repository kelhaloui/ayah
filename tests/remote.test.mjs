import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../270/remote.js', import.meta.url), 'utf8');
const context = { module: { exports: {} } };
vm.runInNewContext(source, context);
const { findNext, keyForEvent, create } = context.module.exports;

const rect = (left, top, width = 100, height = 60) => ({ left, top, right: left + width, bottom: top + height, width, height });

test('VIDAA keycodes and browser key names share the same actions', () => {
  assert.deepEqual([37, 38, 39, 40, 13, 8, 27].map(keyCode => keyForEvent({ keyCode })),
    ['left', 'up', 'right', 'down', 'select', 'back', 'back']);
  assert.equal(keyForEvent({ key: 'ArrowRight' }), 'right');
  assert.equal(keyForEvent({ key: 'BrowserBack' }), 'back');
  assert.equal(keyForEvent({ key: 'Return' }), 'select');
  assert.equal(keyForEvent({ key: 'OK' }), 'select');
  assert.equal(keyForEvent({ key: 'Select' }), 'select');
  assert.equal(keyForEvent({ key: 'x', keyCode: 88 }), '');
});

test('TV colour names, standard codes and numbers 1 to 4 match the home menu', () => {
  for (const [i, name] of ['Red', 'Green', 'Yellow', 'Blue'].entries()) {
    const values = [name, 'ColorF' + i + name, 'Color' + name, 'Colour' + name,
      'KEY_' + name, 'VK-' + name, name + ' Button', 'Digit' + (i + 1),
      'Numpad' + (i + 1), String(i + 1)];
    for (const value of values) {
      assert.equal(keyForEvent({ key: value }), name.toLowerCase(), value);
      assert.equal(keyForEvent({ code: value }), name.toLowerCase(), value);
    }
    for (const base of [403, 49, 97]) {
      assert.equal(keyForEvent({ keyCode: base + i }), name.toLowerCase());
      assert.equal(keyForEvent({ which: base + i }), name.toLowerCase());
    }
  }
  for (const keyCode of [402, 407, 48, 53, 96, 101]) assert.equal(keyForEvent({ keyCode }), '');
});

test('grid navigation stays in the same row and column', () => {
  const cards = [rect(0, 0), rect(120, 0), rect(240, 0), rect(0, 90), rect(120, 90), rect(240, 90)];
  assert.equal(findNext(cards[1], cards, 'right'), 2);
  assert.equal(findNext(cards[1], cards, 'left'), 0);
  assert.equal(findNext(cards[1], cards, 'down'), 4);
  assert.equal(findNext(cards[4], cards, 'up'), 1);
  assert.equal(findNext(cards[0], cards, 'left'), -1);
  assert.equal(findNext(cards[5], cards, 'down'), -1);
});

test('an aligned control wins over a nearby diagonal control', () => {
  const from = rect(100, 100);
  const options = [rect(220, 170), rect(300, 100)];
  assert.equal(findNext(from, options, 'right'), 1);
});

test('navigation bridges gaps and chooses the nearest diagonal when no row aligns', () => {
  const from = rect(200, 0);
  assert.equal(findNext(from, [rect(0, 100), rect(360, 100)], 'down'), 1);
  assert.equal(findNext(from, [], 'up'), -1);
});

function fakeDocument() {
  const listeners = {};
  const elements = [];
  const doc = {
    nodeType: 9,
    activeElement: null,
    contains: element => elements.includes(element),
    querySelectorAll: selector => selector === '.tv-focused'
      ? elements.filter(element => element.className.includes('tv-focused')) : elements.slice(),
    addEventListener: (name, fn) => { listeners[name] = fn; },
    removeEventListener: name => { delete listeners[name]; },
    defaultView: {
      getComputedStyle: element => element.style,
      addEventListener(name, fn) { listeners[name] = fn; },
      removeEventListener(name) { delete listeners[name]; }
    },
    dispatch(name, keyCode, extra = {}) {
      const event = { keyCode, prevented: false, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...extra };
      if (listeners[name]) listeners[name](event);
      return event;
    },
    add(id, box, attributes = {}) {
      const element = {
        nodeType: 1, id, className: '', disabled: false, hidden: false, parentElement: null,
        style: { display: 'block', visibility: 'visible' }, clicks: 0,
        getAttribute: name => Object.hasOwn(attributes, name) ? attributes[name] : null,
        getBoundingClientRect: () => box,
        focus() { doc.activeElement = this; },
        click() { this.clicks++; }
      };
      elements.push(element);
      return element;
    },
    remove(element) { elements.splice(elements.indexOf(element), 1); }
  };
  doc.documentElement = { contains: doc.contains };
  return doc;
}

test('the embedded browser export handles each colour once per press, including after blur', () => {
  const doc = fakeDocument();
  const window = { document: doc };
  vm.runInNewContext(source, { window, document: doc });
  const presses = [];
  const remote = window.LittleAyahRemote.create({ onColour: i => presses.push(i) });
  for (let i = 0; i < 4; i++) {
    assert.equal(doc.dispatch('keydown', 403 + i).prevented, true);
    assert.equal(doc.dispatch('keydown', 403 + i, { repeat: true }).prevented, true);
    doc.dispatch('keydown', 403 + i);
    assert.equal(presses.length, i + 1);
    assert.equal(doc.dispatch('keyup', 403 + i).prevented, true);
  }
  doc.dispatch('keydown', 49);
  doc.dispatch('keydown', 50);
  doc.dispatch('blur');
  doc.dispatch('keydown', 49);
  doc.dispatch('keyup', 49);
  doc.dispatch('keydown', 50, { repeat: true });
  doc.dispatch('keydown', 50);
  assert.deepEqual(presses, [0, 1, 2, 3, 0, 1, 0, 1]);
  remote.destroy();
  assert.equal(doc.dispatch('keydown', 406).prevented, false);
});

test('unbound and modified colour shortcuts stay available to the browser', () => {
  const doc = fakeDocument();
  const plain = create({ document: doc });
  assert.equal(doc.dispatch('keydown', 403).prevented, false);
  assert.equal(doc.dispatch('keyup', 403).prevented, false);
  plain.destroy();
  const remote = create({ document: doc, onColour: () => assert.fail('modified shortcut') });
  for (const modifier of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey']) {
    assert.equal(doc.dispatch('keydown', 49, { [modifier]: true }).prevented, false);
    assert.equal(doc.dispatch('keyup', 49, { [modifier]: true }).prevented, false);
  }
  remote.destroy();
});

test('refresh preserves a replaced button by stable focus key', () => {
  const doc = fakeDocument();
  const first = doc.add('first', rect(0, 0));
  const original = doc.add('', rect(120, 0), { 'data-focus-key': 'word-20' });
  const remote = create({ document: doc, getDefault: () => first });
  assert.equal(remote.refresh(original), original);
  doc.remove(original);
  const replacement = doc.add('', rect(120, 0), { 'data-focus-key': 'word-20' });
  assert.equal(remote.refresh(), replacement);
  assert.equal(doc.activeElement, replacement);
  assert.ok(replacement.className.includes('tv-focused'));
  remote.destroy();
});

test('hidden ancestors, disabled and invisible controls cannot take focus', () => {
  const doc = fakeDocument();
  const valid = doc.add('valid', rect(0, 0));
  const hidden = doc.add('hidden', rect(120, 0));
  hidden.parentElement = { nodeType: 1, hidden: true, getAttribute: () => null };
  const disabled = doc.add('disabled', rect(240, 0));
  disabled.disabled = true;
  const invisible = doc.add('invisible', rect(360, 0));
  invisible.style.visibility = 'hidden';
  const remote = create({ document: doc });
  assert.equal(remote.focus(hidden), false);
  assert.equal(remote.focus(disabled), false);
  assert.equal(remote.focus(invisible), false);
  assert.equal(remote.refresh(), valid);
  doc.dispatch('keydown', 39);
  assert.equal(doc.activeElement, valid);
  remote.destroy();
});

test('one OK press activates once even when keydown repeats; keyup permits another press', () => {
  const doc = fakeDocument();
  const button = doc.add('show-picture', rect(0, 0));
  const remote = create({ document: doc });
  assert.equal(doc.dispatch('keydown', 13).prevented, true);
  doc.dispatch('keydown', 13, { repeat: true });
  doc.dispatch('keydown', 13);
  assert.equal(button.clicks, 1);
  assert.equal(doc.dispatch('keyup', 13).prevented, true);
  doc.dispatch('keydown', 13);
  assert.equal(button.clicks, 2);
  remote.destroy();
});

test('Back only suppresses browser navigation when the app handles it', () => {
  const doc = fakeDocument();
  doc.add('card', rect(0, 0));
  let backCalls = 0;
  let handlesBack = true;
  const remote = create({ document: doc, onBack: () => { backCalls++; return handlesBack; } });
  assert.equal(doc.dispatch('keydown', 8).prevented, true);
  doc.dispatch('keydown', 8, { repeat: true });
  assert.equal(backCalls, 1);
  doc.dispatch('keyup', 8);
  handlesBack = false;
  assert.equal(doc.dispatch('keydown', 8).prevented, false);
  assert.equal(backCalls, 2);
  remote.destroy();
});

test('changing the active section prevents navigation into an old screen', () => {
  const doc = fakeDocument();
  const learn = doc.add('learn', rect(0, 0));
  const builder = doc.add('builder', rect(120, 0));
  let active = [learn];
  const scope = { querySelectorAll: () => active, contains: element => active.includes(element) };
  const remote = create({ document: doc, getRoot: () => scope, getDefault: () => active[0] });
  remote.refresh();
  assert.equal(doc.activeElement, learn);
  active = [builder];
  remote.refresh();
  assert.equal(doc.activeElement, builder);
  assert.equal(learn.className.includes('tv-focused'), false);
  remote.destroy();
  assert.equal(builder.className.includes('tv-focused'), false);
});
