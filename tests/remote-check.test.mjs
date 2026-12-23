// Diagnostic-only checks: the stand-in records DOM text and event listeners.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function exportsOf(name) {
  const context = { module: { exports: {} } };
  vm.runInNewContext(readFileSync(new URL('../270/' + name, import.meta.url), 'utf8'), context);
  return context.module.exports;
}
const { create } = exportsOf('remote-check.js');
const { keyForEvent } = exportsOf('remote.js');

function boot() {
  let active = false;
  const listeners = new Map();
  const nodes = new Map(['result', 'events', 'count', 'red', 'green', 'yellow', 'blue'].map(name => [
    'tv-remote-' + name,
    { textContent: '', attributes: {}, setAttribute(key, value) { this.attributes[key] = value; } }
  ]));
  const document = {
    getElementById: id => nodes.get(id),
    addEventListener(type, handler, capture) { assert.equal(capture, true); listeners.set(type, handler); },
    removeEventListener(type, handler, capture) {
      assert.equal(capture, true);
      assert.equal(listeners.get(type), handler);
      listeners.delete(type);
    }
  };
  const check = create({ document, isActive: () => active, keyForEvent });
  function dispatch(type, properties = {}) {
    const event = {
      type, prevented: false, stopped: false,
      preventDefault() { this.prevented = true; },
      stopPropagation() { this.stopped = true; },
      ...properties
    };
    listeners.get(type)?.(event);
    assert.equal(event.prevented, false, 'diagnostics must not consume keys');
    assert.equal(event.stopped, false, 'diagnostics must not stop propagation');
    return event;
  }
  return {
    check, dispatch, listeners,
    activate: () => { active = true; },
    deactivate: () => { active = false; },
    node: name => nodes.get('tv-remote-' + name),
    text: name => nodes.get('tv-remote-' + name).textContent
  };
}

test('remote checking records nothing while its screen is inactive', () => {
  const fixture = boot();
  const initial = fixture.text('events');
  for (const type of ['keydown', 'keypress', 'keyup']) fixture.dispatch(type, { keyCode: 403 });
  assert.equal(fixture.text('events'), initial);
  assert.equal(fixture.text('count'), '0 key events received');
  assert.equal(fixture.node('red').attributes['data-received'], 'false');
  fixture.activate();
  fixture.dispatch('keydown', { keyCode: 404 });
  fixture.deactivate();
  const recorded = fixture.text('events');
  fixture.dispatch('keydown', { keyCode: 403 });
  assert.equal(fixture.text('events'), recorded);
  assert.equal(fixture.text('count'), '1 key event received');
});

test('number shortcuts are distinguished from physical colour signals', () => {
  const fixture = boot(); fixture.activate();
  fixture.dispatch('keydown', { key: '1', code: 'Digit1', keyCode: 49, which: 49 });
  assert.match(fixture.text('result'), /Number shortcut received/);
  assert.equal(fixture.text('red'), 'Red: waiting');
  assert.equal(fixture.node('red').attributes['data-received'], 'false');
  fixture.dispatch('keydown', { key: 'ColorF0Red', keyCode: 403, which: 403 });
  assert.equal(fixture.text('red'), 'Red: received');
  assert.equal(fixture.node('red').attributes['data-received'], 'true');
  assert.match(fixture.text('result'), /Red colour-button signal received \(keydown\)/);
  fixture.check.reset();
  assert.equal(fixture.text('count'), '0 key events received');
  assert.equal(fixture.text('red'), 'Red: waiting');
});

test('unknown events retain raw identifiers, event type, repeat and modifier flags', () => {
  const fixture = boot(); fixture.activate();
  fixture.dispatch('keydown', {
    key: 'Unidentified', code: 'Remote500', keyCode: 500, which: 0,
    keyIdentifier: 'U+01F4', repeat: true,
    shiftKey: true, ctrlKey: true, altKey: true, metaKey: true
  });
  assert.match(fixture.text('result'), /colour was not recognised/);
  const log = fixture.text('events');
  for (const expected of ['"keydown"', 'key="Unidentified"', 'code="Remote500"', 'keyCode="500"', 'which="0"',
    'keyIdentifier="U+01F4"', 'repeat=true', 'shift=true', 'ctrl=true', 'alt=true', 'meta=true']) {
    assert.ok(log.includes(expected), expected);
  }
  for (const colour of ['red', 'green', 'yellow', 'blue']) assert.equal(fixture.node(colour).attributes['data-received'], 'false');
});

test('keypress and keyup are observed, with a bounded recent-event display', () => {
  const fixture = boot(); fixture.activate();
  fixture.dispatch('keypress', { keyCode: 500 });
  fixture.dispatch('keyup', { keyCode: 500 });
  assert.match(fixture.text('events'), /"keypress"/);
  assert.match(fixture.text('events'), /"keyup"/);
  assert.equal(fixture.text('count'), '2 key events received');
  for (let code = 501; code <= 506; code++) fixture.dispatch('keydown', { keyCode: code });
  assert.equal(fixture.text('count'), '8 key events received');
  assert.equal(fixture.text('events').split('\n\n').length, 5);
  assert.match(fixture.text('events'), /^8\. /);
  assert.doesNotMatch(fixture.text('events'), /keyCode="500"/);
});

test('destroy removes every diagnostic listener and prevents later recording', () => {
  const fixture = boot(); fixture.activate();
  fixture.dispatch('keydown', { keyCode: 403 });
  const recorded = fixture.text('events');
  assert.equal(fixture.listeners.size, 3);
  fixture.check.destroy();
  assert.equal(fixture.listeners.size, 0);
  for (const type of ['keydown', 'keypress', 'keyup']) fixture.dispatch(type, { keyCode: 404 });
  assert.equal(fixture.text('events'), recorded);
  assert.equal(fixture.text('count'), '1 key event received');
});
