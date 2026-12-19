// Estrae l'albero interattivo della pagina. Asset fisso: riceve solo dati JSON come argomento.
// Espressione `function(args)`: DomBridge la compone come `(<questo file>)(<args JSON>)`.
// args = { snapshotId: string, maxNodes: number, dpr?: number }
// Ritorna JSON.stringify({ v, url, truncated, root }).
function (args) {
  'use strict';
  var STATE_KEY = '__cip';
  var state = window[STATE_KEY];
  if (!state) {
    state = { counter: 0, ids: new WeakMap(), refs: new Map(), snapshotId: null };
    // Non scrivibile né ridefinibile: una pagina non può sostituire il registro dei ref.
    try {
      Object.defineProperty(window, STATE_KEY, { value: state, writable: false, configurable: false, enumerable: false });
    } catch (e) { /* pagina che ha già bloccato window: si lavora senza registro persistente */ }
  }

  var dpr = args.dpr || window.devicePixelRatio || 1;
  var maxNodes = Math.max(1, args.maxNodes | 0);
  var MAX_LABEL = 160;
  var MAX_VALUE = 200;
  var count = 0;
  var truncated = false;
  var refs = new Map();
  var nodes = [];

  var INTERACTIVE_ROLES = { button: 1, link: 1, checkbox: 1, radio: 1, switch: 1, tab: 1, menuitem: 1, option: 1, textbox: 1, searchbox: 1, combobox: 1, slider: 1 };

  function refFor(el) {
    var id = state.ids.get(el);
    if (!id) { id = 'e' + (++state.counter); state.ids.set(el, id); }
    return id;
  }

  function clip(s, n) {
    s = (s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  function visible(el, rect) {
    if (rect.width <= 0 || rect.height <= 0) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.visibility !== 'collapse' && parseFloat(cs.opacity) !== 0;
  }

  function roleOf(el) {
    var explicit = (el.getAttribute('role') || '').toLowerCase();
    if (explicit && INTERACTIVE_ROLES[explicit]) {
      if (explicit === 'searchbox' || explicit === 'combobox') return 'textbox';
      if (explicit === 'switch' || explicit === 'radio') return 'checkbox';
      if (explicit === 'tab' || explicit === 'menuitem' || explicit === 'option') return 'button';
      return explicit;
    }
    var tag = el.tagName.toLowerCase();
    if (tag === 'a' && el.hasAttribute('href')) return 'link';
    if (tag === 'button' || tag === 'summary') return 'button';
    if (tag === 'select' || tag === 'textarea') return 'textbox';
    if (tag === 'input') {
      var t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t === 'checkbox' || t === 'radio') return 'checkbox';
      if (t === 'button' || t === 'submit' || t === 'reset' || t === 'image') return 'button';
      if (t === 'hidden') return null;
      return 'textbox';
    }
    if (el.isContentEditable && el.getAttribute('contenteditable') !== 'inherit') return 'textbox';
    if (/^h[1-6]$/.test(tag)) return 'heading';
    if (tag === 'img' && (el.getAttribute('alt') || '').trim()) return 'image';
    if (el.hasAttribute('onclick') || el.getAttribute('tabindex') === '0') return 'button';
    return null;
  }

  function labelOf(el, role) {
    var aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return clip(aria, MAX_LABEL);
    var by = el.getAttribute('aria-labelledby');
    if (by) {
      var txt = by.split(/\s+/).map(function (id) { var n = document.getElementById(id); return n ? n.textContent : ''; }).join(' ');
      if (txt.trim()) return clip(txt, MAX_LABEL);
    }
    if (el.labels && el.labels.length) {
      var l = Array.prototype.map.call(el.labels, function (n) { return n.textContent; }).join(' ');
      if (l.trim()) return clip(l, MAX_LABEL);
    }
    var tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      var t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t === 'button' || t === 'submit' || t === 'reset') return clip(el.value || t, MAX_LABEL);
      if (el.placeholder) return clip(el.placeholder, MAX_LABEL);
    }
    if (tag === 'img') return clip(el.getAttribute('alt'), MAX_LABEL);
    if (tag === 'textarea' && el.placeholder) return clip(el.placeholder, MAX_LABEL);
    var text = role === 'textbox' ? '' : el.textContent;
    if (text && text.trim()) return clip(text, MAX_LABEL);
    return clip(el.getAttribute('title') || el.getAttribute('name') || '', MAX_LABEL) || null;
  }

  function flagsOf(el, role) {
    var f = [];
    var tag = el.tagName.toLowerCase();
    var type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : '';
    if (role === 'button' || role === 'link' || role === 'checkbox') f.push('CLICKABLE');
    if (role === 'textbox') { f.push('EDITABLE'); if (!el.readOnly) f.push('CLICKABLE'); }
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
      var ov = window.getComputedStyle(el);
      if (/(auto|scroll)/.test(ov.overflowY + ov.overflowX)) f.push('SCROLLABLE');
    }
    if (document.activeElement === el) f.push('FOCUSED');
    if (type === 'password') f.push('PASSWORD');
    var ac = (el.getAttribute('autocomplete') || '').toLowerCase();
    if (/(^|\s)(cc-|one-time-code|current-password|new-password)/.test(ac)) f.push('SENSITIVE');
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') f.push('DISABLED');
    return f;
  }

  function valueOf(el, role) {
    if (role === 'checkbox') return (el.checked !== undefined ? el.checked : el.getAttribute('aria-checked') === 'true') ? 'checked' : 'unchecked';
    if (role !== 'textbox') return null;
    var type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'password') return null; // la password non esce mai dalla pagina
    var v = el.isContentEditable && el.value === undefined ? el.textContent : el.value;
    return v ? clip(v, MAX_VALUE) : null;
  }

  function visit(root) {
    var walker = [root];
    while (walker.length) {
      var node = walker.shift();
      var children = node.children ? Array.prototype.slice.call(node.children) : [];
      // Shadow DOM aperto: si visita come se i figli fossero diretti.
      if (node.shadowRoot) children = children.concat(Array.prototype.slice.call(node.shadowRoot.children));
      // Visita in profondità nell'ordine del documento.
      walker = children.concat(walker);
      if (node === document.body || node === document.documentElement || node.nodeType !== 1) continue;
      var role = roleOf(node);
      if (!role) continue;
      var rect = node.getBoundingClientRect();
      if (!visible(node, rect)) continue;
      if (count >= maxNodes) { truncated = true; return; }
      count++;
      var ref = refFor(node);
      refs.set(ref, node);
      nodes.push({
        r: ref,
        role: role,
        l: labelOf(node, role),
        v: valueOf(node, role),
        b: [Math.round(rect.left * dpr), Math.round(rect.top * dpr), Math.round(rect.right * dpr), Math.round(rect.bottom * dpr)],
        f: flagsOf(node, role),
        c: []
      });
    }
  }

  visit(document.body || document.documentElement);

  // Il registro dei ref vale solo per questo snapshot: act con un altro id → stale.
  state.refs = refs;
  state.snapshotId = args.snapshotId;
  state.dpr = dpr;

  return JSON.stringify({
    v: 1,
    url: String(location.href),
    truncated: truncated,
    root: {
      r: 'e0',
      role: 'document',
      l: clip(document.title, MAX_LABEL) || null,
      b: [0, 0, Math.round(window.innerWidth * dpr), Math.round(window.innerHeight * dpr)],
      f: [],
      c: nodes
    }
  });
}
