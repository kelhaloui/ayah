import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('installing versioned runtime assets makes them available offline by canonical path', async () => {
  const scope = 'https://kelhaloui.github.io/ayah/270/';
  const source = readFileSync(new URL('../270/service-worker.js', import.meta.url), 'utf8');
  const { version } = JSON.parse(readFileSync(new URL('../270/build-info.json', import.meta.url), 'utf8'));
  const handlers = {}, stores = new Map(), requested = [];
  let online = true, activated = false;
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const contents = stores.get(name);
      return {
        async put(url, response) { contents.set(String(url), response.clone()); },
        async match(url) { return contents.get(String(url))?.clone(); }
      };
    }
  };
  const self = {
    registration: { scope }, location: { origin: new URL(scope).origin },
    addEventListener(name, handler) { handlers[name] = handler; },
    async skipWaiting() { activated = true; }
  };
  vm.runInNewContext(source, {
    self, caches, URL, Request,
    async fetch(request) {
      if (!online) throw new Error('Offline');
      assert.equal(request.cache, 'reload', 'installation must bypass a stale HTTP cache');
      requested.push(request.url);
      return new Response('Installed asset: ' + request.url);
    }
  });
  let installed;
  handlers.install({ waitUntil(promise) { installed = promise; } });
  await installed;
  assert.equal(activated, true);
  assert.equal(stores.size, 1);
  const stored = [...stores.values()][0];
  online = false;

  for (const filename of ['styles.css', 'remote-controls.css', 'remote-check.css', 'remote-check.js', 'remote.js', 'languages.js', 'app.js', 'guide.js']) {
    const canonical = new URL(filename, scope).href;
    const versioned = canonical + '?v=' + version;
    assert.ok(requested.includes(versioned), filename + ' was fetched with its release version');
    assert.ok(stored.has(canonical), filename + ' is stored by canonical path');
    assert.equal(stored.has(versioned), false, 'query-string keys must not strand offline assets');
    for (const url of [versioned, canonical]) {
      let result;
      handlers.fetch({ request: new Request(url), respondWith(promise) { result = promise; } });
      assert.ok(result, filename + ' is handled by the worker');
      const response = await result;
      assert.equal(await response.text(), 'Installed asset: ' + versioned,
        filename + ' resolves to the installed runtime asset while offline');
    }
  }
});
