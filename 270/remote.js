/* Little Ayah TV remote support. ES5 syntax for older VIDAA browser engines. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) root.LittleAyahRemote = api;
}(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /* Same colour order and shortcuts as My apps. No external script is
   * required by the single-file TV edition. */
  var colours = ['red', 'green', 'yellow', 'blue'];
  function colourForEvent(event) {
    var code = event.keyCode || event.which || 0;
    var names = [event.key || '', event.code || ''];
    var i, j, key, name;
    if (code >= 403 && code <= 406) return colours[code - 403];
    if (code >= 49 && code <= 52) return colours[code - 49];
    if (code >= 97 && code <= 100) return colours[code - 97];
    for (j = 0; j < names.length; j += 1) {
      key = String(names[j]).toLowerCase().replace(/[ _-]/g, '');
      for (i = 0; i < colours.length; i += 1) {
        name = colours[i];
        if (key === name || key === 'colorf' + i + name || key === 'color' + name ||
            key === 'colour' + name || key === 'key' + name || key === 'vk' + name ||
            key === name + 'button' || key === 'digit' + (i + 1) ||
            key === 'numpad' + (i + 1) || key === String(i + 1)) return name;
      }
    }
    return '';
  }

  function keyForEvent(event) {
    var key = event.key;
    if (key === 'ArrowLeft' || key === 'Left') return 'left';
    if (key === 'ArrowRight' || key === 'Right') return 'right';
    if (key === 'ArrowUp' || key === 'Up') return 'up';
    if (key === 'ArrowDown' || key === 'Down') return 'down';
    if (key === 'Enter' || key === 'Return' || key === 'OK' || key === 'Select') return 'select';
    if (key === 'Backspace' || key === 'Escape' || key === 'Esc' ||
        key === 'BrowserBack' || key === 'GoBack' || key === 'Back') return 'back';
    switch (event.which || event.keyCode) {
    case 37: return 'left';
    case 38: return 'up';
    case 39: return 'right';
    case 40: return 'down';
    case 13: return 'select';
    case 8:
    case 27:
    case 461:
    case 10009: return 'back';
    default: return colourForEvent(event);
    }
  }

  function edges(rect) {
    var right = typeof rect.right === 'number' ? rect.right : rect.left + rect.width;
    var bottom = typeof rect.bottom === 'number' ? rect.bottom : rect.top + rect.height;
    return {
      left: rect.left, top: rect.top, right: right, bottom: bottom,
      x: (rect.left + right) / 2, y: (rect.top + bottom) / 2
    };
  }

  /* Return the candidate index, or -1 at an edge. A shared row/column takes
   * precedence over diagonal shortcuts; DOM order breaks exact ties. */
  function findNext(current, candidates, direction) {
    var from = edges(current);
    var horizontal = direction === 'left' || direction === 'right';
    var forward = direction === 'right' || direction === 'down';
    var best = -1;
    var bestBeam = 2;
    var bestScore = Infinity;
    var i, to, delta, cross, overlap, gap, beam, score;
    if (direction !== 'left' && direction !== 'right' &&
        direction !== 'up' && direction !== 'down') return -1;
    for (i = 0; i < candidates.length; i += 1) {
      to = edges(candidates[i]);
      delta = horizontal ? to.x - from.x : to.y - from.y;
      if ((!forward && delta >= -1) || (forward && delta <= 1)) continue;
      cross = Math.abs(horizontal ? to.y - from.y : to.x - from.x);
      overlap = horizontal ?
        Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top) :
        Math.min(from.right, to.right) - Math.max(from.left, to.left);
      beam = overlap > 1 ? 0 : 1;
      if (horizontal) gap = forward ? to.left - from.right : from.left - to.right;
      else gap = forward ? to.top - from.bottom : from.top - to.bottom;
      gap = Math.max(0, gap);
      score = gap * gap + cross * cross * 2 + Math.abs(delta) * 0.01;
      if (beam < bestBeam || (beam === bestBeam && score < bestScore)) {
        best = i;
        bestBeam = beam;
        bestScore = score;
      }
    }
    return best;
  }

  function create(options) {
    options = options || {};
    var doc = options.document || (typeof document !== 'undefined' ? document : null);
    if (!doc) throw new Error('TV remote navigation needs a document.');
    var win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
    var selector = 'button:not([disabled]),a[href],input:not([disabled]),summary,[tabindex="0"]';
    var focused = null;
    var focusKey = '';
    var selectDown = false;
    var colourDown = [];
    var backDown = false;
    var backHandled = false;
    var destroyed = false;

    function scope() { return options.getRoot ? options.getRoot() || doc : doc; }
    function keyOf(element) {
      return element && element.getAttribute ?
        element.getAttribute('data-focus-key') || element.id || '' : '';
    }
    function isVisible(element, root) {
      var node = element;
      var style, rect;
      if (!element || element.disabled || typeof element.getBoundingClientRect !== 'function') return false;
      if (root !== element && typeof root.contains === 'function' && !root.contains(element)) return false;
      if (root === doc && doc.documentElement && !doc.documentElement.contains(element)) return false;
      while (node && node.nodeType === 1) {
        if (node.hidden || node.getAttribute('hidden') !== null || node.getAttribute('aria-hidden') === 'true') return false;
        style = win && win.getComputedStyle ? win.getComputedStyle(node) : node.currentStyle;
        if (style && (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse')) return false;
        node = node.parentElement;
      }
      rect = element.getBoundingClientRect();
      return rect.right > rect.left && rect.bottom > rect.top;
    }
    function candidates() {
      var root = scope();
      var nodes = root.querySelectorAll(selector);
      var list = [];
      var i;
      for (i = 0; i < nodes.length; i += 1) {
        if (isVisible(nodes[i], root)) list.push(nodes[i]);
      }
      return list;
    }
    function contains(list, element) {
      var i;
      for (i = 0; i < list.length; i += 1) if (list[i] === element) return true;
      return false;
    }
    function removeMark(element) {
      if (element && typeof element.className === 'string') {
        element.className = element.className.replace(/(^|\s)tv-focused(?=\s|$)/g, ' ').replace(/^\s+|\s+$/g, '');
      }
    }
    function mark(element) {
      var old = doc.querySelectorAll('.tv-focused');
      var i;
      for (i = 0; i < old.length; i += 1) if (old[i] !== element) removeMark(old[i]);
      if (focused !== element) removeMark(focused);
      focused = element;
      focusKey = keyOf(element);
      if (element && !/(^|\s)tv-focused(\s|$)/.test(element.className)) {
        element.className += (element.className ? ' ' : '') + 'tv-focused';
      }
    }
    function focus(element) {
      if (destroyed || !contains(candidates(), element)) return false;
      mark(element);
      /* Native focus also brings a letter tile or settings control into view. */
      if (doc.activeElement !== element) element.focus();
      return true;
    }
    function refresh(preferred) {
      var list, next, i, fallback;
      if (destroyed) return null;
      list = candidates();
      if (contains(list, preferred)) next = preferred;
      else if (contains(list, doc.activeElement)) next = doc.activeElement;
      else if (focusKey) {
        for (i = 0; i < list.length; i += 1) {
          if (keyOf(list[i]) === focusKey) { next = list[i]; break; }
        }
      }
      if (!next && options.getDefault) {
        fallback = options.getDefault();
        if (contains(list, fallback)) next = fallback;
      }
      if (!next) next = list[0] || null;
      if (next) focus(next);
      else { removeMark(focused); focused = null; }
      return next;
    }
    function cancel(event) {
      if (event.preventDefault) event.preventDefault();
      if (event.stopPropagation) event.stopPropagation();
    }
    function keydown(event) {
      var key, colour, list, rectangles, current, next, i;
      if (destroyed || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      key = keyForEvent(event);
      if (!key) return;
      colour = colours.indexOf(key);
      if (colour >= 0) {
        if (typeof options.onColour !== 'function') return;
        cancel(event);
        if (colourDown[colour] || event.repeat) return;
        colourDown[colour] = true;
        options.onColour(colour);
        refresh();
        return;
      }
      if (key === 'back') {
        if (!backDown) {
          backDown = true;
          backHandled = !!(options.onBack && options.onBack());
        }
        if (backHandled) cancel(event);
        return;
      }
      cancel(event);
      current = refresh();
      if (!current) return;
      if (key === 'select') {
        if (selectDown || event.repeat) return;
        selectDown = true;
        if (typeof current.click === 'function') current.click();
        refresh();
        return;
      }
      list = candidates();
      rectangles = [];
      for (i = 0; i < list.length; i += 1) rectangles.push(list[i].getBoundingClientRect());
      next = findNext(current.getBoundingClientRect(), rectangles, key);
      if (next >= 0) focus(list[next]);
    }
    function keyup(event) {
      var key = keyForEvent(event);
      var colour = colours.indexOf(key);
      if (colour >= 0 && colourDown[colour]) {
        colourDown[colour] = false;
        cancel(event);
      }
      if (key === 'select') { selectDown = false; cancel(event); }
      if (key === 'back') {
        if (backHandled) cancel(event);
        backDown = false;
        backHandled = false;
      }
    }
    function resetKeys() { selectDown = false; colourDown = []; backDown = false; backHandled = false; }
    function focusChanged(event) {
      if (!destroyed && contains(candidates(), event.target)) mark(event.target);
    }
    function clicked(event) {
      var target = event.target;
      var list = candidates();
      while (target && target !== doc) {
        if (contains(list, target)) { mark(target); return; }
        target = target.parentElement;
      }
    }
    doc.addEventListener('keydown', keydown, true);
    doc.addEventListener('keyup', keyup, true);
    doc.addEventListener('focus', focusChanged, true);
    doc.addEventListener('click', clicked, true);
    if (win && win.addEventListener) win.addEventListener('blur', resetKeys, false);

    return {
      refresh: refresh,
      focus: focus,
      destroy: function () {
        destroyed = true;
        doc.removeEventListener('keydown', keydown, true);
        doc.removeEventListener('keyup', keyup, true);
        doc.removeEventListener('focus', focusChanged, true);
        doc.removeEventListener('click', clicked, true);
        if (win && win.removeEventListener) win.removeEventListener('blur', resetKeys, false);
        removeMark(focused);
        focused = null;
        resetKeys();
      }
    };
  }

  return { create: create, findNext: findNext, keyForEvent: keyForEvent };
}));
